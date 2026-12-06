import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
const [out,mode='green']=process.argv.slice(2);
const decode=async p=>JSON.parse(gunzipSync(await fs.readFile(p)));
const original=await decode(out+'/original-record.json.gz');
const input=await decode(out+'/product-input.json.gz');
const key=Object.keys(original.decisions).find(k=>original.decisions[k].authority.stateRevision===input.roomProjection.room.stateRevision), old=original.decisions[key];
assert.equal(old.authority.stateRevision,24);
const report={mode,status:'running',externalModelCalls:0,originalWrites:0,checks:[]};
let store;
async function probe(label,reply){
 const filename=out+'/'+mode+'-source-'+label+'.sqlite';
 store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});
 const db=new DatabaseSync(filename);db.prepare('INSERT INTO sc_live_decision_records(scope_key,revision,record_json,updated_at) VALUES(?,?,?,?)').run(original.scope.scopeKey,original.revision,JSON.stringify(original),original.updatedAt);db.close();
 let calls=0,queries=0;const prompts=[];
 const port=createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:original.providerInteractionMode,profileCandidates:[original.selectedProfile],
 providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{calls++;if(calls===1&&reply)return {ok:true,output:reply,usageReceipt:{inputUnits:0,outputUnits:0,totalUnits:0}};return {ok:false,reason:'ENGINEERING_SUCCESSOR_BOUNDARY',issue:{code:'ENGINEERING_SUCCESSOR_BOUNDARY',severity:'Medium'}};}},
 promptArtifactStore:{put:({artifact})=>{prompts.push(artifact);return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'placement-handoff-proof',hash:artifact.promptArtifactHash}};},release:()=>{}},
 profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},
 spatialQueryPort:{query:async()=>{queries++;throw Error('UNEXPECTED_QUERY_RECOMPUTATION');}}});
 const result=await port.decide(input),saved=await store.load(original.scope.scopeKey);
 store.close();store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});assert.deepEqual(await store.load(original.scope.scopeKey),saved);store.close();store=null;
 const next=saved.decisions[key];
 for(const k of old.attemptKeys)assert.deepEqual(next.attempts[k].safeOutput,old.attempts[k].safeOutput);
 assert.deepEqual(next.placementSearchFailures,old.placementSearchFailures);
 for(const k of ['estimatedCostCnyMicros','inputUnits','outputUnits','totalUnits'])assert.equal(saved.usage[k],original.usage[k]);
 report[label]={reason:result.reason,calls,queries,stage:next.stage,status:next.status,semantic:next.semanticCorrectionRounds};
 await fs.writeFile(out+'/'+mode+'-'+label+'-prompts.json',JSON.stringify(prompts),{mode:0o600});
 return {result,next,prompts,calls,queries};
}
try{
 if(mode==='successor'){
  assert.equal(JSON.parse(await fs.readFile(out+'/green-result.json','utf8')).status,'passed');
  const chosen=input.spatialActionSpace.finiteActions.find(x=>x.action.actionType==='pass');
  const reply=structuredClone(old.attempts[old.attemptKeys.at(-1)].safeOutput);
  reply.recommendedCandidateId=chosen.candidateId;
  reply.plan.currentGoal='Reassess deployment next round; accept the uncertainty of the bounded searches.';
  reply.assessment={verdict:'continue',health:'at_risk',continuitySummary:'Engineering injection: previous placements were not executed.',evidenceFor:['Current action index contains this finite action.'],evidenceAgainst:['Reserve deployments remain unproven.'],changedAssumptions:[],opponentModelUpdates:[],unresolvedRisks:['The finite searches do not prove every placement impossible.'],nextDecisionFocus:'Reassess reserves at the next legal decision.'};
  reply.informationNeeds=[];
  reply.candidateComparisons=[{candidateId:chosen.candidateId,evaluation:'Engineering injection: accept unproven deployment opportunities as the cost of ending movement.'}];
  reply.formationSearchRequested=false;reply.formationObjectives=[];reply.formationTacticalPurpose='';
  reply.lifecycleAssessment={currentPhase:'movement',acknowledgesForfeitedCurrentActions:true,forfeitedCurrentActionTypes:['deploy'],plannedFollowUpActions:[],successorEvidenceRef:'',opportunityCostSummary:'Remaining reserve deployment opportunities this phase are forgone; not declared illegal.'};
  reply.publicPlanSummary='Engineering injection only: intentionally select the current finite action while preserving search uncertainty.';
  const p=await probe('selected-finite-action',reply);
  assert.equal(p.calls,2);assert.equal(p.queries,0);assert.equal(p.next.stage,'action');
  assert.equal(p.next.plannerResult.recommendedCandidateId,chosen.candidateId);
  assert.equal(p.next.semanticCorrectionRounds,old.semanticCorrectionRounds);
  assert.equal(p.next.placementHandoffRecoveries.length,(old.placementHandoffRecoveries?.length||0)+1);
  report.checks.push('Injected legitimate different decision -> normalized Planner -> next Action request and cold read, no forced Host decision.');
 }else{
 const first=await probe('handoff');
 if(mode==='red'){
  assert.equal(first.calls,0);assert(['LIVE_DECISION_PLACEMENT_SEARCH_DID_NOT_CONVERGE','LIVE_DECISION_SEMANTIC_CORRECTION_LIMIT_REACHED'].includes(first.result.reason));
  report.checks.push('Original product decide stops before delivering source-bound failed-query handoff.');
 }else{
  assert.equal(first.calls,1);assert.equal(first.queries,0);
  const text=JSON.stringify(first.prompts[0]);
  assert(text.includes('placement_search_handoff_v1'));
  const node=first.prompts[0].nodes.find(n=>n.nodeId==='latest-placement-search-handoff'||n.id==='latest-placement-search-handoff');
  const ledger=first.next.latestPlacementSearchHandoff.queryLedger;
  assert(ledger && ledger.candidates.length===4);
  assert.equal(ledger.originalSearchRecords,old.placementSearchFailures.length);
  assert(ledger.candidates.find(x=>x.pieceId==='player2-hydralisk').requests.some(x=>x.arguments.preferredAnchor.xMilliInches===6000&&x.arguments.preferredAnchor.yMilliInches===3000));
  assert(ledger.candidates.find(x=>x.pieceId==='player2-queen').requests.some(x=>x.arguments.preferredAnchor.xMilliInches===3000));
  assert(JSON.stringify(node).includes('placement_search_ledger_v1'));
  report.ledgerBytes=Buffer.byteLength(JSON.stringify(ledger));
  report.historicalFailureBytes=Buffer.byteLength(JSON.stringify(old.placementSearchFailures));assert(text.includes('3000'));assert(text.includes('18072'));
  assert(text.includes('actionWasExecuted'));assert(text.includes('noExhaustiveSearchRequiredForFiniteAction'));
  assert.equal(first.next.semanticCorrectionRounds,old.semanticCorrectionRounds);
  assert.equal(first.next.placementSearchRepeatCount,old.placementSearchRepeatCount);
  report.checks.push('Original stopped record -> source-bound next Planner; counters, paid replies, receipts, cost and cold state retained.');
  const repeated=await probe('same-request',structuredClone(old.attempts[old.attemptKeys.at(-1)].safeOutput));
  assert.equal(repeated.calls,1);assert.equal(repeated.queries,0);assert.equal(repeated.next.status,'provider_output_invalid');
  assert.equal(repeated.next.placementSearchRepeatCount,old.placementSearchRepeatCount+1);
  const feedback=repeated.next.semanticCorrectionFeedbackHistory.at(-1);
  assert(JSON.stringify(feedback.issues).includes('placement_search_handoff_v1'));
  assert(JSON.stringify(feedback.issues).includes('3000'));
  assert.equal(repeated.next.placementHandoffRecoveries.length,(old.placementHandoffRecoveries?.length||0)+1);
  report.checks.push('Injected same request consumes cached evidence, supplies precise correction and stops once; no extra paid loop or solver call.');
 }
 }
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,6).join('\n')};}
finally{store?.close();await fs.writeFile(out+'/'+mode+'-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
process.exitCode=report.status==='passed'?0:1;
