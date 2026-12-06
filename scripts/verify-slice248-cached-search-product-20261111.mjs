import {createInMemoryStarcraftTmgPromptArtifactStoreV1} from '../packages/online-agent-session/prompt-artifact-store-v1.mjs';
import {OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createSqliteStarcraftTmgRoomStore} from '../packages/room-store/sqlite-room-store-v1.mjs';
import {createStarcraftTmgRefereeCrypto} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createTicket20AgentAgentDemoFixtureV1} from './support/ticket20-human-agent-demo-fixture-v1.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {selectStarcraftTmgPlannerLocalReplayAttemptV1,createInMemoryStarcraftTmgLiveDecisionStoreV1,createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createStarcraftTmgPlayerSpatialObservationV1} from '../packages/online-agent-session/player-spatial-observation-v1.mjs';
const [roomPath,environmentPath,out]=process.argv.slice(2),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=s=>createHash('sha256').update(s).digest('hex');
const report={status:'running',checks:[],modelCalls:0,newQueries:0,originalRoomWrites:0,trainingTruth:false};
const save=()=>fs.writeFile(out,JSON.stringify(report,null,2));
const stage=async name=>{report.stage=name;await save();console.log(JSON.stringify({stage:name}));};
let original,liveDb,memoryDb,roomStore;
try{
 const priv=await read(roomPath+'/runner-private.json'),env=await read(environmentPath),snap=await read(roomPath+'/decision-pregame-snapshot.json');
 const fork=await read(roomPath+'/fork-receipt.json');const fp=await read(roomPath+'/fork-private.json');const runId=roomPath.split('/').at(-1),roomId=priv.roomId;
 original=new DatabaseSync(roomPath+'/room.sqlite',{readOnly:true});
 const sourceRow=original.prepare('SELECT * FROM sc_rooms WHERE room_id=?').get(roomId),sourceHash=hash(sourceRow.aggregate_cipher);
 assert.equal(sourceRow.state_revision,2);
 liveDb=new DatabaseSync(roomPath+'/seats/player2/provider/live-decisions.sqlite',{readOnly:true});
 const liveRow=liveDb.prepare('SELECT * FROM sc_live_decision_records').get(),liveHash=hash(liveRow.record_json),record=decodeStarcraftTmgLiveDecisionRecordV1(liveRow.record_json);
 const key='choice-e94972d3373c9641a0d12e86c731c74e41740562423c32bf4810563f9fd3df5f',choice=record.decisions[key];assert(choice);
 const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:JSON.parse(sourceRow.aggregate_cipher).keyId,trustLevel:'development_persistent'});
 memoryDb=new DatabaseSync(':memory:');roomStore=createSqliteStarcraftTmgRoomStore({database:memoryDb,privatePayloadCodec:codec});
 const cols=Object.keys(sourceRow);memoryDb.prepare('INSERT INTO sc_rooms ('+cols.join(',')+') VALUES ('+cols.map(()=>'?').join(',')+')').run(...cols.map(k=>sourceRow[k]));
 await stage('original_current_snapshot_loaded_in_memory');
 const refereeCrypto=createStarcraftTmgRefereeCrypto({privateKey:priv.refereePrivateKeyPem,publicKey:priv.refereePublicKeyPem,hmacSecret:priv.refereeHmacSecret,keyId:'ticket23-slice248-referee-'+fp.sourceDirectory.split('/').at(-1),trustLevel:'development_persistent'});
 const fixture=await createTicket20AgentAgentDemoFixtureV1({root:env.fixtureRoot,roomId,setupRoomId:fork.sourceRoomId,roomProfile:'standard_2000_live',currentProductRuntimeVariant:fork.targetRulesRuntimeVariant,
 armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY,mapConfiguration:priv.mapConfiguration,standard2000Recipes:{...priv.referenceArmyRecipes,player1:snap.recipe},
 roomStore,refereeCrypto,resumeRoom:true,resumeCredentials:priv.resumeCredentials,attachBot:false,autoDrive:false,enableSpatialPreexecution:true});
 const room=fixture.roomRuntime,seatToken=priv.resumeCredentials.bot.seatToken;
 const observed=await room.readRoom({roomId,seatToken});assert(observed.ok,observed.reason);
 const roomProjection=observed.projection,legal=await room.legalSpace({roomId,seatToken});assert(legal.ok,legal.reason);
 const legalSpace=legal.legalSpace,spatialObservation=createStarcraftTmgPlayerSpatialObservationV1({roomProjection,legalSpace});
 const spatialActionSpace=fixture.spatialRuntime.actionSpace({roomProjection,legalSpace,spatialObservation});
 assert.equal(legalSpace.legalSpaceHash,choice.authority.legalSpaceHash);assert.equal(spatialActionSpace.actionSpaceHash,choice.authority.spatialActionSpaceHash);
 report.checks.push('Actual Room player projection, Native LegalSpace and spatial action hash match the original paid choice.');await stage('original_authority_matched');

 const input={scope:record.scope,roomProjection,legalSpace,spatialObservation,spatialActionSpace,planState:{plan:choice.currentPlan},retryApproved:true};
 await fs.writeFile(out.replace('.json','-input.json'),JSON.stringify(input));
 const upgraded=structuredClone(choice);delete upgraded.attempts[upgraded.attemptKeys.at(-1)].localPlannerSemanticReplayVersion;
 assert.equal(selectStarcraftTmgPlannerLocalReplayAttemptV1(upgraded,input),null);report.checks.push('Format upgrade never replays an already-consumed cache hit.');
 const store=createInMemoryStarcraftTmgLiveDecisionStoreV1();assert((await store.commit(record.scope.scopeKey,null,record)).ok);
 const chosen=spatialActionSpace.finiteActions.find(x=>x.action.actionType==='decline_current_product_round_end_opportunity');assert(chosen);
 const note='工程注入：选择当前合法放弃机会；有限摆放未找到结果，不等于全域不合法，不宣称策略更好。';
 const planning=structuredClone(choice.attempts[choice.attemptKeys.at(-1)].safeOutput);
 planning.recommendedCandidateId=chosen.candidateId;planning.plan.currentGoal=note;planning.planUpdateMode='field_delta_v1';planning.informationNeeds=[];planning.candidateComparisons=[{candidateId:chosen.candidateId,evaluation:note}];planning.formationSearchRequested=false;planning.formationObjectives=[];planning.formationTacticalPurpose='';planning.assetPlacementSearchRequested=false;planning.assetTacticalPurpose='';
 planning.assessment={verdict:'continue',health:'at_risk',continuitySummary:note,evidenceFor:[note],evidenceAgainst:[note],changedAssumptions:[],opponentModelUpdates:[],unresolvedRisks:[note],nextDecisionFocus:note};
 const lifecycle={currentPhase:'cleanup',acknowledgesForfeitedCurrentActions:true,forfeitedCurrentActionTypes:['resolve_unit_lifecycle_consumer'],plannedFollowUpActions:[],successorEvidenceRef:'',opportunityCostSummary:note};planning.lifecycleAssessment=lifecycle;
 const pub={visibleFacts:[note],plan:note,purpose:note,calculations:[],risk:note,reviseIf:[note]};planning.publicPlanSummary=pub;
 const previous=Object.values(record.decisions).find(c=>c.authority.stateRevision===1);const action=structuredClone(previous.attempts[previous.attemptKeys.at(-1)].safeOutput);
 for(const k of ['selectedReason','scoreOrPositionValue','risk','speech'])action[k]=note;action.candidateId=chosen.candidateId;action.rejectedAlternatives=[];
 action.intent={currentGoal:note,purpose:note,decisionSummary:note,planContinuity:note,expectedOwnOutcome:note,expectedEffects:[note],predictedOpponentResponses:[{responseId:'engineering',actionClass:'pass',opponentAction:note,likelyActorUnitId:'',likelyTargetUnitId:'',horizon:{kind:'next_opponent_action',count:1},confidence:0.5,basis:[note],evidenceRefs:[],invalidationCriteria:[note],counterResponse:note,counterPurpose:note,replanIf:note,probabilityEvidenceRef:''}],tradeoffs:[{benefit:note,cost:note,acceptanceReason:note}],risks:[note],fallbacks:[note],stopOrReplanTriggers:[note],nextDecisionFocus:note,unitIds:[],skillsUsed:[],abilitiesIntended:[],resourcesIntended:[]};
 action.lifecycleAssessment=lifecycle;action.publicDecisionSummary=pub;action.selection={kind:'finite',optionId:'',slotAssignments:[],paymentCardInstanceIds:[],parametersJson:'{}',publicReason:note};
 const artifacts=createInMemoryStarcraftTmgPromptArtifactStoreV1({maxArtifacts:8,maxArtifactBytes:8*1024*1024});
 let calls=0;const port=createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:record.providerInteractionMode,profileCandidates:[record.selectedProfile],
 providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{calls++;if(calls>2)throw Error('EXTRA_ENGINEERING_REPLY_FORBIDDEN');return {ok:true,output:calls===1?planning:action,usageReceipt:{inputUnits:0,outputUnits:0,totalUnits:0}};}},
 promptArtifactStore:{put:async(v)=>{await fs.writeFile(out.replace('.json','-prompt-'+(calls+1)+'.json'),JSON.stringify(v.artifact));return artifacts.put(v);},release:v=>artifacts.release(v)},profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},spatialQueryPort:{query:async()=>{report.newQueries++;throw Error('CACHED_SEARCH_MUST_NOT_RECOMPUTE');}}});
 const decision=await port.decide(input);await fs.writeFile(out.replace('.json','-decision.json'),JSON.stringify(decision));const updated=await store.load(record.scope.scopeKey);await fs.writeFile(out.replace('.json','-checkpoint.json'),JSON.stringify(updated));assert(decision.ok,decision.reason);assert.equal(calls,2);assert.equal(report.newQueries,0);assert.equal(decision.proposal.actionKey,chosen.candidateId);
 assert.equal(updated.decisions[key].semanticCorrectionRounds,choice.semanticCorrectionRounds);assert.deepEqual(updated.decisions[key].placementSearchFailures,choice.placementSearchFailures);
 for(const k of choice.attemptKeys)assert.deepEqual(updated.decisions[key].attempts[k].safeOutput,choice.attempts[k].safeOutput);
 const coldStore=createInMemoryStarcraftTmgLiveDecisionStoreV1();assert((await coldStore.commit(updated.scope.scopeKey,null,updated)).ok);assert.deepEqual(await coldStore.load(updated.scope.scopeKey),updated);
 report.checks.push('Actual decide reaches Planner→Action completion with no cache recomputation, retained failed/paid records and correction counts; serialized cold read matches.');report.providerInjections=calls;
 const binding={roomId,seatToken,expectedMatchBindingHash:choice.authority.matchBindingHash,expectedLegalSpaceHash:legalSpace.legalSpaceHash,expectedStateRevision:2,expectedStateHash:choice.authority.stateHash};
 const preview=await room.previewAction({...binding,proposal:decision.proposal,candidateId:decision.candidateId});assert(preview.ok,preview.reason);
 const confirmed=await room.confirmPreview({roomId,seatToken,previewId:preview.preview.previewId,previewToken:preview.preview.previewToken,previewContentHash:preview.preview.previewSeal.contentHash});assert(confirmed.ok,confirmed.reason);
 const control=await room.claimControl({roomId,seatToken,sessionId:'r3-paid-action-isolated-proof'});assert(control.ok,control.reason);
 const applied=await room.applyAction({...binding,previewId:preview.preview.previewId,confirmationId:confirmed.confirmation.confirmationId,leaseId:control.controlLease.leaseId,leaseFence:control.controlLease.leaseFence,idempotencyKey:'r3-isolated-paid-action'});assert(applied.ok,applied.reason);
 const after=await roomStore.loadRoom(roomId);assert.equal(after.stateRevision,3);report.after={stateRevision:after.stateRevision,stateHash:after.envelope.stateHash,phase:after.envelope.state.phase};
 report.checks.push('Same Room preview → confirm → apply reaches r3 in memory; original room is not advanced.');
 assert.equal(hash(original.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher),sourceHash);assert.equal(hash(liveDb.prepare('SELECT record_json FROM sc_live_decision_records WHERE scope_key=?').get(liveRow.scope_key).record_json),liveHash);
 report.checks.push('Original authority and paid decision rows remain byte-identical.');report.status='passed';
}catch(e){report.status='failed';report.error={code:e.code,message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}
finally{original?.close();liveDb?.close();roomStore?.close?.();await save();console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
