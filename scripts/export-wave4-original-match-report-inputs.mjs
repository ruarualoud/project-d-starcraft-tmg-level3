import {classifyRecordedBattleDecisionV1,auditOrdinaryDeploymentEnemyZonesV1,assertOrdinaryDeploymentReportEligibleV1} from './support/battle-report-integrity-v1.mjs';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored');
const restart=process.argv.includes('--restart-r0');
assert.ok(process.argv.slice(2).every(a=>['--terminal','--restart-r0'].includes(a)),'REPORT_ARGUMENT_INVALID');
const matchRoot=restart?path.join(base,'restarts/r0-official-zone-20261203'):base;
const launch=restart?JSON.parse(await fs.readFile(path.join(matchRoot,'launch.public.json'),'utf8')):null;
const roomId=launch?.roomId||'authored-2e06ce5dea965b596e78ba81c980e78957d044ed',directory=path.join(matchRoot,'rooms',roomId);
assert.match(roomId,/^authored-[a-f0-9]{40}$/);
if(restart)assert.equal(launch.sourceRoomId,'authored-2e06ce5dea965b596e78ba81c980e78957d044ed');
const terminalRequired=process.argv.includes('--terminal'),destination=path.join(matchRoot,'report-inputs');
const privateRecord=JSON.parse(await fs.readFile(path.join(directory,'host.private.json'),'utf8'));
assert.equal(privateRecord.roomId,roomId);
const codec=createStarcraftTmgPrivatePayloadCodec({key:privateRecord.storeKey,keyId:roomId+'-store'});
const database=new DatabaseSync(path.join(directory,'room.sqlite'),{readOnly:true});
database.exec('BEGIN');
const row=database.prepare('SELECT aggregate_cipher,initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(roomId);
const aggregate=codec.decode(row.aggregate_cipher,'room:'+roomId+':aggregate');
const initial=codec.decode(row.initial_envelope_cipher,'room:'+roomId+':initial-envelope');
const journal=database.prepare('SELECT sequence,payload_json FROM sc_public_journal ORDER BY sequence').all().map(row=>JSON.parse(row.payload_json));
database.exec('COMMIT');database.close();
const state=aggregate.envelope.state,binding=aggregate.envelope.matchBinding;
if(restart)assert.equal(binding.releaseBinding.manifestHash,launch.release.manifestHash);
else assert.equal(binding.bindingHash,'df8033f0b84119d8a51a993731229f2737cbd10468c08ae3b11fd4d93d248a9b');
const journalDatabase=new DatabaseSync(path.join(directory,'hosted-decisions.sqlite'),{readOnly:true});
const records=journalDatabase.prepare('SELECT record_json FROM sc_match_decision_journal ORDER BY occurred_at,sequence').all().map(row=>JSON.parse(row.record_json));journalDatabase.close();
const intents=new Map(records.filter(row=>row.kind==='action_intent').map(row=>[row.payload.intentId,row]));
const outcomes=new Map(records.filter(row=>row.kind==='decision_outcome').map(row=>[row.payload.receiptHash,row]));
const choices=[];
for(const seat of ['player1','player2']){
 const db=new DatabaseSync(path.join(directory,seat,'live-decisions.sqlite'),{readOnly:true});
 const rows=db.prepare('SELECT record_json FROM sc_live_decision_records').all();db.close();
 for(const row of rows){let session=JSON.parse(row.record_json);if(session.encoding==='gzip-base64')session=JSON.parse(gunzipSync(Buffer.from(session.payload,'base64')));
  if(session.scope?.roomId!==roomId)continue;
  for(const choice of Object.values(session.decisions||{}))if(choice.completedDecision)choices.push({seat,choice});
 }
}
await fs.mkdir(path.join(destination,'views'),{recursive:true});
const receipts=[],actions=[];
for(const entry of journal.filter(row=>row.type==='accepted_transition')){
 const receipt=entry.payload,outcome=outcomes.get(receipt.journalHash);
 if(!outcome){if(terminalRequired)throw Error('REPORT_REPLAYED_OUTCOME_MISSING:'+receipt.postStateRevision);break;}
 assert.equal(outcome.authority.stateHash,receipt.postStateHash);assert.equal(outcome.payload.status,'applied_and_replay_verified');
 const intent=intents.get(outcome.payload.intentId);assert.ok(intent);assert.equal(intent.authority.stateHash,receipt.preStateHash);
 const before=outcome.payload.preActionAuthority;assert.equal(before.stateRevision,receipt.preStateRevision);assert.equal(before.stateHash,receipt.preStateHash);
 const matches=choices.filter(row=>row.seat===before.seatKey&&row.choice.authority.stateHash===receipt.preStateHash);
 assert.ok(matches.length<=1,'REPORT_AMBIGUOUS_MODEL_DECISION');
 const selected=matches[0],choice=selected?.choice;
 const decisionProvenance=classifyRecordedBattleDecisionV1(choice);
 const viewFile=path.join(destination,'views','view-'+String(receipt.preStateRevision).padStart(4,'0')+'.public.json');
 const promptRefs=[];
 if(choice)for(const key of choice.attemptKeys){const attempt=choice.attempts[key];if(attempt?.status!=='completed'||!attempt.promptArtifactHash)continue;
  const filename=path.join(directory,selected.seat,attempt.promptArtifactHash+'.prompt.json');
  const prompt=JSON.parse(await fs.readFile(filename,'utf8'));assert.equal(prompt.promptArtifactHash,attempt.promptArtifactHash);
  const projection=prompt.nodes?.find(node=>node.nodeId==='player-room-projection');
  if(projection)assert.ok(JSON.stringify(projection.content).includes(receipt.preStateHash),'REPORT_PROMPT_STATE_BINDING');
  promptRefs.push({ref:path.relative(root,filename),promptArtifactHash:attempt.promptArtifactHash,attemptKey:key,stage:attempt.stage,startedAt:attempt.startedAt});
 }
 const view={schemaVersion:'wave4_saved_pre_action_model_materials_v1',roomId,seatKey:before.seatKey,
  authority:before,sourceKind:decisionProvenance.modelDecision?'recorded_model_inputs':decisionProvenance.decisionSource,
  originalPromptRefs:promptRefs,actionIntentRef:{recordId:intent.recordId,recordHash:intent.recordHash,createdAt:intent.occurredAt},
  ...(choice?{legalMenu:choice.actionIndex,queryReceipts:choice.queryReceipts,currentPlan:choice.currentPlan}:{}),
  selectedActionOutcomeIncluded:false,mutationAuthority:false,trainingTruth:false};
 await fs.writeFile(viewFile,JSON.stringify(view,null,2));
 const decision=choice?.completedDecision||{intent:intent.payload,plan:null,publicDecisionSummary:{plan:intent.payload.currentGoal,purpose:intent.payload.purpose,calculations:[],reasoningPolicy:'recorded_host_intent_not_model_reasoning'}};
 actions.push({...decision,...decisionProvenance,originalPromptRefCount:promptRefs.length,
  receiptHash:receipt.journalHash,postStateHash:receipt.postStateHash,postStateRevision:receipt.postStateRevision,
  playerViewRef:path.relative(root,viewFile),playerViewAuthority:decisionProvenance.modelDecision?'saved_pre_action_model_request_and_legal_menu':choice?'saved_pre_action_rules_context_and_legal_menu':'saved_pre_action_host_intent',
  observationHash:before.spatialObservationHash,legalSpaceHash:before.legalSpaceHash,
  preGameClock:{round:before.round,phase:before.phase},postGameClock:{round:outcome.authority.round,phase:outcome.authority.phase},
  recordedOutcomeRef:{recordId:outcome.recordId,recordHash:outcome.recordHash},resourcesSpent:outcome.payload.resourcesSpent});
 receipts.push({...receipt,preGameClock:{round:before.round,phase:before.phase},postGameClock:{round:outcome.authority.round,phase:outcome.authority.phase}});
}
let result=null;
const ordinaryDeploymentZoneAudit=auditOrdinaryDeploymentEnemyZonesV1(initial.state,receipts);
if(terminalRequired){
 assertOrdinaryDeploymentReportEligibleV1(ordinaryDeploymentZoneAudit);
 assert.equal(Boolean(state.terminal||state.gameOver),true,'REPORT_REQUIRES_REAL_TERMINAL');
 result=JSON.parse(await fs.readFile(path.join(matchRoot,'result.public.json'),'utf8'));
 assert.equal(result.roomId,roomId);assert.equal(result.stateHash,aggregate.envelope.stateHash);assert.equal(result.revision,aggregate.stateRevision);
 assert.equal(result.seats.player1.replayMatchesCurrent,true);assert.equal(result.seats.player2.replayMatchesCurrent,true);
 assert.equal(result.coldReplay.bothSeats,true);assert.equal(result.coldReplay.stateHash,result.stateHash);
 assert.equal(receipts.length,result.revision);
 const fullR0Replay=JSON.parse(await fs.readFile(path.join(matchRoot,'watch/r0-cold-replay-terminal.public.json'),'utf8'));
 assert.equal(fullR0Replay.schemaVersion,'wave4_original_full_r0_cold_replay_v1');
 assert.equal(fullR0Replay.roomId,roomId);assert.equal(fullR0Replay.bindingHash,binding.bindingHash);
 assert.equal(fullR0Replay.rulesRuntimeHash,binding.rulesRuntimeBinding.runtimeHash);
 assert.equal(fullR0Replay.revision,result.revision);assert.equal(fullR0Replay.stateHash,result.stateHash);
 assert.equal(fullR0Replay.complete,true);assert.equal(fullR0Replay.preflightOnly,false);
 assert.equal(fullR0Replay.nativeTerminal,true);assert.equal(fullR0Replay.fromRevision,0);
 assert.equal(fullR0Replay.freshEnginePerSeat,true);assert.equal(fullR0Replay.readOnlyDatabase,true);
 assert.equal(fullR0Replay.providerCalls,0);assert.equal(fullR0Replay.roomMutationCalls,0);
 for(const seat of ['player1','player2']){
  const replay=fullR0Replay.seats[seat];assert.equal(replay.authenticated,true);
  assert.equal(replay.fromRevision,0);assert.equal(replay.checkpointUsed,false);
  assert.equal(replay.replayedReceiptCount,result.revision);assert.equal(replay.revision,result.revision);
  assert.equal(replay.stateHash,result.stateHash);assert.equal(replay.matchesCurrent,true);
 }
 result={...result,fullR0Replay};
}
const units=initial.state.pieces.map(piece=>Object.fromEntries(['id','name','unitId','sideKey','officialUnitRecordKey','formationSize','maxModels','currentModels','currentSupply','selectedUpgradeNames','compositionKind','isStructure','officialRosterUnitResultHash'].filter(key=>piece[key]!==undefined).map(key=>[key,piece[key]])));
const output={schemaVersion:'wave4_original_match_report_inputs_v1',roomId,complete:terminalRequired,
 ordinaryDeploymentZoneAudit,knownOfficialRulesViolation:!ordinaryDeploymentZoneAudit.passed,
 acceptedReplayedPrefix:receipts.length,prefixStateHash:receipts.at(-1)?.postStateHash??initial.stateHash,
 restartLineage:launch?.identity?.restartLineage??null,
 frozenBinding:{bindingHash:binding.bindingHash,releaseBinding:binding.releaseBinding,rulesRuntimeBinding:binding.rulesRuntimeBinding},
 deployment:{id:initial.state.board.deploymentId,name:initial.state.board.deploymentName,map:initial.state.board.battlefieldMapManifest},
 mission:initial.state.mission,selectedMission:initial.state.selectedMission,
 rosters:{units,audits:initial.state.armyCompositionUpgradeAuditsBySide,budgets:initial.state.armyResourceBudgetsBySide},
 pregamePlansBySeat:Object.fromEntries(['player1','player2'].map(seat=>[seat,{plan:privateRecord.plans[seat].plan,originHash:privateRecord.plans[seat].originHash}])),
 receipts,actions,terminal:terminalRequired?result:null,trainingTruth:false};
const text=JSON.stringify(output,null,2);
assert.doesNotMatch(text, /"(?:seatToken|recoveryToken|apiKey|hmacSecret|privateKey|authorization)"\s*:/i);
const filename=path.join(destination,terminalRequired?'report-input.public.json':'report-input-prefix.public.json');await fs.writeFile(filename,text);
console.log(JSON.stringify({roomId,complete:terminalRequired,acceptedReplayedPrefix:receipts.length,modelDecisions:actions.filter(action=>action.modelDecision).length,hostDecisions:actions.filter(action=>!action.modelDecision).length,filename,originalPromptRefCount:actions.reduce((sum,action)=>sum+action.originalPromptRefCount,0),rulesForcedContinuations:actions.filter(action=>action.decisionSource==='rules_forced_singleton').length,knownOfficialRulesViolation:!ordinaryDeploymentZoneAudit.passed}));
