// Replay the real D r7 product scheduling boundary. Provider/Native ports are
// deliberately absent: this checks which task is scheduled, not its strategy.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {assessRosterWorkflowReadinessV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import {rosterProductHypothesisCycleIdV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const source=root+'build/slice272-product-generation-v645-SHfF8N/workspace';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',base=source+'/decision-workflows/'+id;
const out=await fs.mkdtemp(root+'build/slice272-construction-priority-c17-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,productJobPortsStubbed:true};
let journey;
try{
  const bytes=await fs.readFile(base+'/workflow.json','utf8'),original=JSON.parse(bytes);
  const read=ref=>fs.readFile(base+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
  const draft=await read(original.draftRef),verdict=await read(draft.builderVerdictRef);
  assert.equal(draft.revision,7);assert.equal(verdict.summary.mineralSpent,830);
  // Isolate the pre-broad-Teach boundary at this actual draft. Do not remove any
  // early challenge/evidence, author choice, unfinished inquiry or old failure.
  const broadId=`product:teach:r${draft.revision}:subject-v1`;
  const state=structuredClone(original);state.work=state.work.filter(w=>w.id!==broadId);
  const earlyId=rosterProductHypothesisCycleIdV1(state,draft)+':teach';
  assert.ok(state.work.some(w=>w.id===earlyId&&w.resultRef));
  const decisions=[],teaches=[];let resolveBoundary;
  let boundary=new Promise(resolve=>{resolveBoundary=resolve;});
  const ready=()=>assessRosterWorkflowReadinessV1({draft,verdict,state});
  assert.equal(ready().activeWork.length,0);
  const enqueue=(input,role)=>state.work.push({id:input.id,role,status:'ready',bindings:state.scope,
    draftRevision:state.draftRevision,inputs:input.inputs});
  const run={inspect:async()=>structuredClone(state),currentDraft:async()=>structuredClone(draft),readArtifact:read,
    initializeDraft:async()=>{},prepareStrategyResources:async()=>{},prepareContext:async()=>{},
    reconsiderParticipantConfiguration:async()=>({scheduled:[]}),readiness:async()=>ready(),
    requestTeach:async input=>{teaches.push(input);enqueue(input,'roster_workflow_local_teach');},
    requestDecision:async input=>{decisions.push(input);enqueue(input,'roster_workflow_strategy_decision');},
    requestFinalReviews:async()=>{throw Error('INCOMPLETE_DRAFT_CANNOT_FINAL_REVIEW');},
    advance:async()=>{resolveBoundary();return {state:structuredClone(state),ran:[]};},
    finalAssessment:async()=>({...ready(),stoppedReviewDomains:[],readyForRelease:false})};
  const directory=out+'/jobs';await fs.mkdir(directory+'/'+id,{recursive:true});
  await fs.copyFile(source+'/decision-product-journeys/'+id+'/journey.json',directory+'/'+id+'/journey.json');
  journey=await createRosterDecisionProductJourneyV1({directory,openWorkflow:async()=>run,
    prepareSeed:async()=>{throw Error('NO_NEW_RUN');},liveAvailable:()=>true});
  const step=async()=>{await journey.start(id);let timer;try{await Promise.race([boundary,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('PRODUCT_BOUNDARY_NOT_REACHED')),10000);})]);}finally{clearTimeout(timer);await journey.close();}};
  await step();
  assert.equal(teaches.length,0,'a partial draft must not buy another broad Teach before construction');
  assert.equal(decisions.length,1,'the actual incomplete draft needs one construction owner');
  assert.ok(decisions[0].id.startsWith('product:complete:r7:'));
  assert.deepEqual(decisions[0].inputs.completionObligations.value.mechanicalBlockers,ready().mechanicalBlockers);
  assert.equal(decisions[0].inputs.earlyTeach.id,'role:'+earlyId);
  assert.equal(decisions[0].inputs.completionObligations.value.requestedMineralBudget,2000);
  report.checks.push('real product start selects construction owner before broad Teach; original early Teach and exact budget/Plan remain');
  boundary=new Promise(resolve=>{resolveBoundary=resolve;});await step();
  assert.equal(decisions.length,1);assert.equal(teaches.length,0);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.draftRevision,original.draftRevision);
  assert.equal(await fs.readFile(base+'/workflow.json','utf8'),bytes);
  report.checks.push('pending writer is not preempted or duplicated on restart; no draft/source mutation, approval, Provider or Native execution');
  report.status='passed';report.scheduled=decisions[0];
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
finally{await journey?.close();}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
