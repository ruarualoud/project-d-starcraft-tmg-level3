import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {freeze} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/skill-production/common.mjs';
import {hashStarcraftTmgContract as hash} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/authoritative-engine/referee-crypto-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/room-store/room-store-v1.mjs';
import {publishWave4DualAuthoredSimulation} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-dual-authored-simulation-release.mjs';
import {bindOfficialReleaseRulesRuntimeV2} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/source-data/official-release-context-v2.mjs';
import {createStarcraftTmgRoomBackedSpatialRulesQueryAdapterV1 as adapter} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/room-backed-spatial-rules-query-adapter-v1.mjs';
import {createStarcraftTmgSpatialActionQueryRuntimeV1 as queryRuntime} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/spatial-action-query-runtime-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as decodeGeometry} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode,createSqliteStarcraftTmgLiveDecisionStoreV1 as store} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgLiveOpponentProviderStackV1 as createStack} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/live-opponent-provider-stack-v1.mjs';
import {wave4OriginalBattleProfile} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-development-keychain.mjs';
import {validateOpeningPassComparisonV1} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {boundDeploymentSurvey,deploymentSurveyPlan,collectDeploymentSurvey} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/deployment-comparison-v1.mjs';
import {createStarcraftTmgMatchDecisionContinuityV1 as createContinuity} from 'file:///Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/match-decision-continuity-v1.mjs';
const [room,frozen,out,seat]=process.argv.slice(2);
assert.ok(['player1','player2'].includes(seat));const rev=seat==='player1'?17:15;
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
await fs.mkdir(out,{recursive:true,mode:0o700});
const put=(name,value)=>fs.writeFile(path.join(out,name),JSON.stringify(value,null,2),{mode:0o600,flag:'wx'});
const host=await read(path.join(room,'host.private.json')),opening=await read(path.join(room,'opening.public.json'));
const db=new DatabaseSync(path.join(room,'room.sqlite'),{readOnly:true,timeout:20000});
const head=()=>hash(db.prepare('SELECT state_revision,aggregate_cipher FROM sc_rooms WHERE room_id=?').get(host.roomId));
const original=head();
function readSeat(file){const d=new DatabaseSync(file,{readOnly:true,timeout:20000});try{return decode(d.prepare('SELECT record_json FROM sc_live_decision_records LIMIT 1').get().record_json)}finally{d.close()}}
const r=readSeat(path.join(room,seat,'live-decisions.sqlite'));
const c=Object.values(r.decisions).find(c=>c.authority.stateRevision===rev);
const prompt=await read(path.join(room,seat,c.attempts[c.attemptKeys[0]].promptArtifactHash+'.prompt.json'));
const n=Object.fromEntries(prompt.nodes.map(n=>[n.nodeId,n.content]));
const codec=createStarcraftTmgPrivatePayloadCodec({key:host.storeKey,keyId:host.roomId+'-store'});
function checkpoint(rev){return codec.decode(db.prepare('SELECT checkpoint_cipher FROM sc_checkpoints WHERE room_id=? AND state_revision=?').get(host.roomId,rev).checkpoint_cipher,'room:'+host.roomId+':checkpoint:'+rev)}
const state=freeze(checkpoint(rev).state);
const binding=n['player-room-projection'].matchBinding;
assert.equal(hash(state),c.authority.stateHash);
const signed=db.prepare("SELECT payload_json FROM sc_public_journal WHERE room_id=? AND json_extract(payload_json,'$.type')='accepted_transition' AND json_extract(payload_json,'$.payload.postStateRevision')=?").get(host.roomId,rev);
assert.equal(JSON.parse(signed.payload_json).payload.postStateHash,hash(state));
const release=await publishWave4DualAuthoredSimulation({root:frozen,directory:await fs.mkdtemp(path.join(out,'release-'))});
try{
assert.equal(release.manifest.manifestHash,opening.identity.release.manifestHash);
const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
const rt=bindOfficialReleaseRulesRuntimeV2({context,runtime:context.resources.rulesRuntime.create({state:checkpoint(0).state})});
assert.equal(rt.descriptor.runtimeHash,binding.rulesRuntimeBinding.runtimeHash);
const exact=rt.enumerate(state,{matchBinding:binding,sideKey:seat,includeDisabled:true});
const finite=c.actionIndex.filter(x=>x.kind==='finite').map(x=>({candidateId:x.id,action:x.action}));
const obs=n['current-spatial-observation'];
const input={scope:r.scope,roomProjection:n['player-room-projection'],legalSpace:{...n['current-legal-space'],parameterDomains:exact.parameterDomains,finiteActions:finite},
 spatialObservation:{...obs,...obs.authority,terrain:decodeGeometry(obs.terrain)},
 spatialActionSpace:{authority:n['current-action-index'].authority,actionSpaceHash:c.authority.spatialActionSpaceHash,finiteActions:finite,parameterDomains:c.actionIndex.filter(x=>x.kind==='parameterized').map(x=>x.action)},
 matchMemory:n['same-match-memory'],planState:n['turn-plan-state'],preexecutionSearch:n['asynchronous-preexecution']};
const agg={stateRevision:rev,envelope:{stateRevision:rev,state,stateHash:c.authority.stateHash,matchBinding:binding,matchBindingHash:binding.bindingHash}};
const native=adapter({roomStore:{loadRoom:async id=>id===host.roomId?agg:null},rulesRuntime:rt,seatKey:seat});
const port=queryRuntime({rulesQuery:native.query,rulesQueryBatch:native.queryBatch,seatKey:seat,rulesRuntime:rt});

const maxNewCalls=5;
const firstTwo=c.attemptKeys.slice(0,2);
const prefixAttempts=firstTwo.map(k=>c.attempts[k]);
assert.equal(new Set(prefixAttempts.map(a=>a.safeOutput.providerTurn.toolCalls[0].name)).size,2);
assert.ok(prefixAttempts.every(a=>a.status==='completed'&&a.stage==='planning'&&a.safeOutput.providerTurn.toolCalls.every(t=>['query_spatial_rules','retrieve_strategy_skill'].includes(t.name))));
const nextPrompt=await read(path.join(room,seat,c.attempts[c.attemptKeys[2]].promptArtifactHash+'.prompt.json'));
const keys=nextPrompt.receipt.queryReceiptHashes;
const oldReceipts=keys.map(k=>c.queryReceipts.find(q=>q.queryReceiptHash===k));
assert.equal(keys.length,2);assert.ok(oldReceipts.every(Boolean));assert.ok(oldReceipts.every(q=>!q.queryKind||q.queryKind==='mission_marker_control'));
const prefix=nextPrompt.agentLoop.continuationMessages;
assert.equal(prefix.filter(v=>v.role==='tool').length,2);
const surveyQueries=[];
const checked={...port,async query(v){
 const receipt=await port.query(v);
 if(v.request?.requestId?.startsWith('reserve-')){
  for(const option of receipt.result?.formationOptions||[]){
   const d=exact.parameterDomains.find(d=>d.domainId===v.request.arguments.domainId);
   assert.equal(hash(rt.instantiate(state,d,option.canonicalParameters,{matchBinding:binding}).action),option.actionHash);
  }
  surveyQueries.push({id:v.request.requestId,status:receipt.status,reason:receipt.reason});
  console.log('survey',surveyQueries.length,receipt.status);
 }
 return receipt;
}};
const prior=path.join(process.argv[6],seat);
const priorChecks=await read(path.join(prior,'input-checks.json'));
const survey=await read(path.join(prior,'survey.public.json'));
const firstStored=JSON.parse((await fs.readFile(path.join(prior,'sample.public.json'),'utf8'))).prompts[0].hash;
const priorPrompt=await read(path.join(prior,'live',firstStored+'.prompt.json'));
assert.equal(priorPrompt.promptArtifactHash,firstStored);
assert.equal(priorPrompt.receipt.stateHash,c.authority.stateHash);
const earlierRows=priorPrompt.nodes.find(n=>n.nodeId==='reserve-entry-coverage').content.rows;
assert.deepEqual(earlierRows.map(v=>[v.unit,v.entry,v.evidenceRef,v.actionHash]),survey.rows.map(v=>[v.unit,v.entry,v.evidenceRef,v.actionHash]));
assert.equal(priorChecks.measured,survey.rows.filter(v=>v.status==='exact').length);
assert.ok(boundDeploymentSurvey({...input,deploymentComparison:survey}));
assert.equal(survey.authority.stateHash,c.authority.stateHash);
const measured=survey.rows.filter(row=>row.status==='exact');
assert.equal(new Set(measured.map(row=>row.actualEntry)).size,2);
assert.deepEqual([...new Set(measured.map(row=>row.cost))].sort(),[1,2]);
await put('survey.public.json',survey);
const live=path.join(out,'live');await fs.mkdir(live,{mode:0o700});
const seed=structuredClone({...r,revision:0,lifecycle:'open',decisions:{},issues:[],closedAt:null});
seed.usage={providerCalls:2,inputUnits:0,outputUnits:0,totalUnits:0,estimatedCostCnyMicros:0,nextNotificationCnyMicros:seed.budget.notificationStepCnyMicros,notificationThresholdsCrossed:[]};
for(const a of prefixAttempts)for(const unit of ['inputUnits','outputUnits','totalUnits'])seed.usage[unit]+=a.usage?.[unit]||0;
seed.budget.maxProviderCalls=2+maxNewCalls;
seed.decisions[c.choiceKey]={choiceKey:c.choiceKey,authority:c.authority,currentPlan:input.planState.plan,actionIndex:c.actionIndex,
 status:'generating',stage:'planning',plannerResult:null,deploymentComparison:survey,deploymentComparisonPolicy:survey.version,
 movementOpportunityPolicy:c.movementOpportunityPolicy,attemptKeys:firstTwo,attempts:Object.fromEntries(firstTwo.map(k=>[k,c.attempts[k]])),
 processedAttemptKeys:firstTwo,providerContinuationMessages:prefix,queryReceipts:oldReceipts,
 queryRounds:2,stageQueryRounds:2,proposalValidationRounds:0,semanticCorrectionRounds:0,stageCorrectionRounds:0,
 repeatedSemanticFailureCount:0,unavailableCandidateIds:[],warnings:[],completedDecision:null};
const sqlite=path.join(live,'live-decisions.sqlite'),st=store({filename:sqlite});
try{assert.ok((await st.commit(seed.scope.scopeKey,null,seed)).ok)}finally{st.close()}
 const snapshot=r.strategySkillSnapshot;
 const entries=snapshot.skills.map((skill,i)=>({role:snapshot.skillRefs[i].role,skill,factionRecordKey:snapshot.ownFaction,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction}));
 const cutoff=n['same-match-memory'].eventLog.latestSequence;
 const histDb=new DatabaseSync(path.join(room,'hosted-decisions.sqlite'),{readOnly:true,timeout:20000});
 let retained;try{
 retained=histDb.prepare('SELECT sequence,record_json,record_hash FROM sc_match_decision_journal WHERE scope_key=? AND sequence<=? ORDER BY sequence').all(r.scope.scopeKey,cutoff)
   .map((row,i)=>{const record=JSON.parse(row.record_json);const {recordHash,...body}=record;assert.equal(recordHash,hash(body));assert.equal(row.record_hash,recordHash);assert.equal(row.sequence,i+1);return record});
 }finally{histDb.close()}
 assert.equal(retained.length,n['same-match-memory'].eventLog.retainedRecordCount);
 const continuity=createContinuity({journal:{read:async s=>({ok:true,records:s.scopeKey===r.scope.scopeKey?retained:[]}),append:()=>{throw Error('READ_ONLY_FROZEN_MEMORY')}}});
 const memoryQueryPort={query:q=>continuity.query({...q,scope:r.scope})};
 const remembered=await memoryQueryPort.query({query:{limit:1,order:'newest_first'}});
 assert.equal(remembered.records[0].sequence,cutoff);
 console.log('Frozen same-seat memory',retained.length,cutoff);

const prompts=[];let stack,result,localError;
try{
 stack=await createStack({roomId:host.roomId,seatKey:seat,matchBinding:binding,dataDirectory:live,ownFaction:snapshot.ownFaction,opponentFaction:snapshot.opponentFaction,strategyEntries:entries,
 providerProfiles:[wave4OriginalBattleProfile],providerInteractionMode:'native_tools',matchMode:'agent_vs_agent',maxProviderCalls:seed.budget.maxProviderCalls,
 requestOutputLimit:wave4OriginalBattleProfile.outputBudget,credentialIngress:async()=>({credentialBytes:await readWave4DevelopmentCredential()}),
 transportTimeoutMs:120000,maxPlanningQueryRounds:2,spatialQueryPort:checked,memoryQueryPort,
 onPromptArtifact:async p=>{
  if(prompts.length>=maxNewCalls)throw Error('SAMPLE_CAP');
  if(!prompts.length){
   const nodes=Object.fromEntries(p.nodes.map(n=>[n.nodeId,n.content]));
   assert.equal(p.receipt.stateHash,c.authority.stateHash);
   assert.equal(p.receipt.strategySkillSetHash,prompt.receipt.strategySkillSetHash);
   assert.deepEqual(nodes['strategy-skill-snapshot'].snapshot.skillRefs.map(r=>r.role),['general','faction','matchup']);
   const menu=nodes['reserve-entry-coverage'],memory=nodes['same-match-memory'].workingMemory,plan=nodes['turn-plan-state'];
   assert.equal(menu.currentPhasePass.nextOrdinaryDeployment.round,2);assert.equal(menu.currentPhasePass.nextOrdinaryDeployment.seat,seat);assert.equal(menu.currentPhasePass.unitFinishActivationAvailable,false);assert.ok(menu.currentPhasePass.candidateId);
   assert.equal(plan.lastAssessment.priorSuggestedFocus.sourceRevision,seat==='player1'?14:12);
   assert.equal(memory.priorSuggestedFocus.sourceRevision,plan.lastAssessment.priorSuggestedFocus.sourceRevision);
   assert.equal(memory.nextDecisionFocus,undefined);
   const props=p.agentLoop.tools.find(t=>t.function.name==='submit_planning').function.parameters.properties;
   const reserveForm=props.reserveComparison.anyOf[0].properties;
assert.ok(reserveForm.laterUse.anyOf[0].properties.currentPlacementRef);
assert.ok(!reserveForm.immediatePassBenefit.anyOf.some(v=>v.properties?.basis.enum.includes('last_ordinary_window')));
assert.ok(props.reserveComparison?.anyOf);assert.equal(props.actionSelection.anyOf.find(q=>q.properties.kind.enum[0]==='measured').properties.ref.enum.length,measured.length);
   assert.equal(hash(p.agentLoop.continuationMessages),hash(prefix));
   assert.ok(!nodes['seat-strategy-comparison']);
   await put('input-checks.json',{rev,seat,skillRoles:nodes['strategy-skill-snapshot'].snapshot.skillRefs.map(x=>x.role),memoryCutoff:cutoff,preDecisionReceiptHashes:keys,oldFocus:memory.priorSuggestedFocus,available:menu.units[0].available,units:menu.units.length,measured:measured.length,entries:[...new Set(measured.map(row=>row.entry))],hasWeightedScorecard:false});
  }
  prompts.push({hash:p.promptArtifactHash,stage:p.receipt.stage});
  await fs.writeFile(path.join(live,p.promptArtifactHash+'.prompt.json'),JSON.stringify(p),{mode:0o600});
  console.log('dispatch',prompts.length,p.receipt.stage);
 },
 observeLocalDecisionFailure:({error})=>console.log('local',error?.code,error?.message?.slice(0,190))});
 result=await stack.decisionPort.decide(input);
}catch(error){localError={code:error.code||null,reason:error.message};console.log('sample error',error.code,error.message?.slice(0,240));}
finally{await stack?.close()}
const final=readSeat(sqlite).decisions[c.choiceKey],next=final.completedDecision;
const attempts=final.attemptKeys.filter(k=>!firstTwo.includes(k)).map(k=>{
 const a=final.attempts[k],t=a.safeOutput?.providerTurn?.toolCalls?.[0],v=t?.arguments||{};
 return {stage:a.stage,status:a.status,tool:t?.name,selection:v.actionSelection||v.candidateId||v.recommendedCandidateId,reason:v.plan?.currentGoal||v.intent?.currentGoal||v.selectedReason||v.publicPlanSummary?.purpose||null,comparisons:v.candidateComparisons?.map(q=>({id:q.candidateId,refs:q.reserveEntryRefs})),failure:a.failure,transport:a.providerTransportProgress&&{phase:a.providerTransportProgress.phase,code:a.providerTransportProgress.diagnostics?.networkErrorCode,bytes:a.providerTransportProgress.responseBody?.receivedBytes},usage:a.usage};
});
assert.ok(attempts.length<=maxNewCalls);
let branch=null;
if(next){
 const p=next.proposal;
 let actual;
 if(p.kind==='finite'){actual=finite.find(f=>f.candidateId===next.candidateId).action;}
 else {
  const d=exact.parameterDomains.find(d=>d.domainId===p.domainId);
  actual=rt.instantiate(state,d,p.parameters,{matchBinding:binding}).action;
  assert.ok(final.queryReceipts.some(q=>q.queryKind==='instantiate_parameterized_action'&&q.status==='exact'&&q.authority?.stateHash===hash(state)&&q.result?.actionHash===hash(actual)));
 }
 const witness=final.plannerResult?.formationIntentSource;
 if(witness?.kind==='model_selected_measured_deployment')assert.equal(hash(actual),witness.actionHash);
 const step=()=>rt.apply(structuredClone(state),actual,{matchBinding:binding,postRevision:rev+1}).state;
 const successor=step();assert.equal(hash(successor),hash(step()));
 const row=witness?.evidenceRef?survey.rows.find(q=>q.evidenceRef===witness.evidenceRef):survey.rows.find(q=>q.actionHash===hash(actual));
 branch={replayed:true,actionType:actual.actionType,unit:row?.unit||next.selectedActionIdentity?.pieceId||actual.pieceId,entry:row?.actualEntry,marker:row?.target,unitGap:row?.unitGap,before:row?survey.baseline[row.target]?.gap:null,cost:row?.cost,actionHash:hash(actual),pre:hash(state),post:hash(successor),free:successor.officialRoundSupplyState.availableSupplyBySide[seat],phase:successor.phase,passed:!!successor.players[seat].passedPhases[successor.phase],actor:successor.activeSideKey,scores:successor.scores};
 await put('fork-action.json',{action:actual,...branch});
}
const safe={seat,rev,step:rev+1,branch,attempts,prompts,plannerAccepted:!!final.plannerResult,status:final.status,resultReason:result?.reason??result?.ok,localError,chosenReason:next?.selectedReason,plannerGoal:final.plannerResult?.plan?.currentGoal,plannerSummary:final.plannerResult?.publicPlanSummary,corrections:final.semanticCorrectionFeedbackHistory?.map(h=>({code:h.correction,issues:h.issues?.map(i=>i.code)})),roomHeadUnchanged:head()===original};
assert.ok(safe.roomHeadUnchanged);
await put('sample.public.json',safe);console.log('RESULT',seat,safe.status,safe.branch?.actionType,attempts.length);
}finally{release.close();db.close()}
