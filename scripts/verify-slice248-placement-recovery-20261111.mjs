import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
const [out,mode='green']=process.argv.slice(2);
const original=JSON.parse(gunzipSync(await fs.readFile(out+'/original-record.json.gz')));
const input=JSON.parse(gunzipSync(await fs.readFile(out+'/product-input.json.gz')));
const key=Object.keys(original.decisions)[0],old=original.decisions[key];
const report={status:'running',mode,checks:[],cases:{},externalModelCalls:0,originalWrites:0};
const clone=structuredClone;
function beforeRepeat(){const r=clone(original),c=r.decisions[key];c.status='generating';c.semanticCorrectionRounds=0;c.stageCorrectionRounds=0;c.placementSearchRepeatCount=0;c.repeatedSemanticFailureCount=0;c.lastSemanticFailureSignature=null;c.semanticCorrectionFeedbackHistory=[];c.providerContinuationMessages=[];c.processedAttemptKeys=c.processedAttemptKeys.filter(k=>k!==c.attemptKeys.at(-1));c.placementSearchConsumptions=c.placementSearchConsumptions.slice(0,1);return r;}
async function probe(label,record,replies=[],query){
 const filename=out+'/'+mode+'-'+label+'.sqlite';const store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});
 const db=new DatabaseSync(filename);db.prepare('insert into sc_live_decision_records(scope_key,revision,record_json,updated_at) values(?,?,?,?)').run(record.scope.scopeKey,record.revision,JSON.stringify(record),record.updatedAt);db.close();
 let calls=0,queries=0;const prompts=[];
 const port=createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:record.providerInteractionMode,profileCandidates:[record.selectedProfile],
 providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{const reply=replies[calls++];return reply?{ok:true,output:reply,usageReceipt:{inputUnits:0,outputUnits:0,totalUnits:0}}:{ok:false,reason:'ENGINEERING_SUCCESSOR_BOUNDARY',issue:{code:'ENGINEERING_SUCCESSOR_BOUNDARY',severity:'Medium'}};}},
 promptArtifactStore:{put:({artifact})=>{prompts.push(artifact);return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'placement-recovery-proof',hash:artifact.promptArtifactHash}};},release(){}},
 profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},spatialQueryPort:{query:async q=>{queries++;if(query)return query(q);throw Error('UNEXPECTED_QUERY_RECOMPUTATION');}}});
 let result,saved;try{result=await port.decide(input);saved=await store.load(record.scope.scopeKey);}finally{store.close();}
 const cold=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});assert.deepEqual(await cold.load(record.scope.scopeKey),saved);cold.close();
 for(const k of old.attemptKeys)assert.deepEqual(saved.decisions[key].attempts[k].safeOutput,record.decisions[key].attempts[k].safeOutput);
 for(const k of ['estimatedCostCnyMicros','inputUnits','outputUnits','totalUnits'])assert.equal(saved.usage[k],original.usage[k]);
 const next=saved.decisions[key];report.cases[label]={reason:result.reason,calls,queries,stage:next.stage,status:next.status,semantic:next.semanticCorrectionRounds};
 await fs.writeFile(out+'/'+mode+'-'+label+'-prompts.json',JSON.stringify(prompts));
 return {result,saved,next,prompts,calls,queries};
}
try{
 if(mode==='query-boundaries'){
   const changed=beforeRepeat();const draft=changed.decisions[key].attempts[old.attemptKeys.at(-1)].safeOutput;
   draft.formationPreferredX+=1000;
   const oldReceipt=old.placementSearchFailures[0].receipt;
   const miss=await probe('changed-intent',changed,[],async q=>({...clone(oldReceipt),queryReceiptHash:'1'.repeat(64)}));
   assert.equal(miss.queries,1);assert.equal(miss.calls,1);assert.equal(miss.next.semanticCorrectionRounds,0);assert.equal(miss.next.placementSearchFailures.length,2);
   report.checks.push('Changed computational intent queries once and delivers the bounded miss to a new decision.');
   const fault=await probe('tool-fault',changed,[],async q=>({...clone(oldReceipt),queryReceiptHash:'2'.repeat(64),repairContext:null,reason:'INJECTED_SOLVER_INTERNAL_FAILURE',findingSeverity:'High'}));
   assert.equal(fault.queries,1);assert.equal(fault.calls,0);assert.equal(fault.result.reason,'LIVE_DECISION_PLACEMENT_TOOL_FAILED');assert.equal(fault.next.semanticCorrectionRounds,0);assert.equal(fault.next.placementSearchFailures.length,1);assert.equal(fault.next.placementToolFailure.reason,'INJECTED_SOLVER_INTERNAL_FAILURE');
   report.checks.push('Tool fault retains engineering diagnosis, is not cached as an empty search, and buys no model correction.');
   report.status='passed';
 }else{
 const first=await probe('first-repeat',beforeRepeat());
 if(mode==='red'){
  assert.equal(first.calls,0);assert.equal(first.next.status,'provider_output_invalid');assert.equal(first.next.semanticCorrectionRounds,1);assert.equal(first.queries,0);
  report.checks.push('Reproduced: first repeated computational request terminally blocks before corrective Planner call.');
 }else{
  assert.equal(first.calls,1);assert.equal(first.queries,0);assert.equal(first.next.semanticCorrectionRounds,1);
  const handoff=first.prompts[0].nodes.find(n=>n.nodeId==='latest-placement-search-handoff').content;
  assert.equal(handoff.finiteAlternatives.length,2);assert(handoff.finiteAlternatives.every(a=>a.effect.kind==='decline_optional_round_end_opportunity'));assert.equal(handoff.provesNoLegalAction,false);
  report.checks.push('First repeat uses cached evidence and reaches corrective Planner with native finite alternatives; no extra solver call.');
  const chosen=input.spatialActionSpace.finiteActions.at(-1),reply=clone(old.attempts[old.attemptKeys.at(-1)].safeOutput);
  reply.recommendedCandidateId=chosen.candidateId;reply.informationNeeds=[];reply.candidateComparisons=[{candidateId:chosen.candidateId,evaluation:'Engineering injection: decline optional teleport, retain current unit positions.'}];reply.formationSearchRequested=false;reply.formationObjectives=[];reply.formationTacticalPurpose='';reply.assetPlacementSearchRequested=false;reply.lifecycleAssessment={currentPhase:'cleanup',acknowledgesForfeitedCurrentActions:true,forfeitedCurrentActionTypes:['resolve_unit_lifecycle_consumer'],plannedFollowUpActions:[],successorEvidenceRef:'',opportunityCostSummary:'Forgo this optional Shade placement; do not declare the domain impossible.'};reply.publicPlanSummary='Engineering injection only: choose current legal decline after bounded search.';
  const successor=await probe('saved-stop-to-finite',clone(original),[reply]);assert.equal(successor.queries,0);assert.equal(successor.next.stage,'action');assert.equal(successor.next.plannerResult.recommendedCandidateId,chosen.candidateId);assert.equal(successor.next.semanticCorrectionRounds,old.semanticCorrectionRounds);assert.equal(successor.next.placementSearchPolicyRepairs.length,1);
  report.checks.push('Old saved early-stop automatically migrates once; model-selected finite action reaches Action; original counts, replies, costs and cold state retained.');
  const repeated=await probe('bounded-repeat',beforeRepeat(),[clone(old.attempts[old.attemptKeys.at(-1)].safeOutput),clone(old.attempts[old.attemptKeys.at(-1)].safeOutput)]);assert.equal(repeated.next.status,'provider_output_invalid');assert.equal(repeated.queries,0);assert(repeated.calls<=2);assert(repeated.next.semanticCorrectionRounds>=2);report.checks.push('Continued identical decisions remain bounded, never requery or force an action.');
 }
 report.status='passed';
 }
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};}finally{await fs.writeFile(out+'/'+mode+'-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
process.exitCode=report.status==='passed'?0:1;
