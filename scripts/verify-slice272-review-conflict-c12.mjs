// Actual A: source-fidelity says necessary; coverage says optional with a
// saved author choice. The union must not silently commission another experiment.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {rosterSourceReviewRepairStageV1 as stageFor} from '../packages/roster-strategist/roster-experiment-source-repair-v1.mjs';
import {projectRosterWorkflowQuestionRouteV1 as routeFor} from '../packages/roster-strategist/roster-workflow-question-routing-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=state.work.find(w=>w.id==='review-resolution:r3:map_and_arrival:source-revision');
const assignment=await get(work.inputRef),original=JSON.stringify(assignment);
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const stage=stageFor(assignment.inputs);
  if(!process.argv.includes('--necessary-only')){
  assert.equal(stage.phase,'review_classification_conflict','Conflicting reviews incorrectly become mandatory new measurements');
  assert.equal(stage.classificationConflicts.length,3,'Both exposures and the already-authored choice must be retained');
  assert.equal(stage.necessaryQuestions.length,2,'Do not silently waive either declared fact');
  assert.equal(stage.authorDecisions.length,1,'Do not silently author a choice');
  assert.equal(routeFor(assignment.inputs).kind,'review_conflict');
  let checkpoint;const operation={version:1,turn:0,reads:[],calls:[],correction:null,consecutiveCorrections:0};
  const execute=createRosterWorkflowReadRoleExecutorV1({store:{load:async()=>state,get,put:async()=>assert.fail('No artifact write before control return')},sessionId:'c12-review-conflict',deliberation:{},onRequest:async()=>{report.providerCalls++;assert.fail('Review classification conflict must not buy another factual method');}});
  const result=await execute(assignment,{operationState:operation,checkpointOperation:async v=>{checkpoint=structuredClone(v);}});
  assert.equal(result.value.coordination.kind,'source_interpretation_challenge');
  assert.equal(result.value.coordination.diagnostic.code,'conflicting_review_classifications');
  assert.equal(result.value.experimentConclusion.status,'strategy_required');assert.deepEqual(result.value.workOrders,[]);
  assert.equal(result.value.coordination.nativeRetryAuthorized,false);assert.equal(result.value.coordination.factApprovalGranted,false);
  assert.equal(result.value.coordination.planApprovalGranted,false);assert.equal(checkpoint.turn,operation.turn);
  assert.equal(result.value.unresolvedQuestions.length,3);assert.equal(report.providerCalls,0);
  report.checks.push('Actual A conflict returns to strategic owner without another Provider/Native operation; all questions retained');
  }else report.previouslyPassedNotRerun='9BvXpn: actual conflict and zero-Provider executor handoff';
  // Removing only the coverage source did not make the two atomic reviewers
  // agree. This negative fixture explicitly keeps ONE necessary declaration.
  const single={sourceReview:{source:'evidence',evidenceId:'controlled-undisputed-review',value:{checks:[{
    checkId:'source_fidelity',verdict:'needs_evidence',dataQuestions:[structuredClone(stage.necessaryQuestions[0])]
  }]}}};
  assert.equal(stageFor(single).phase,'missing_fact_investigation','A single undisputed missing fact is still a factual inquiry');
  report.checks.push('Uncontested necessary facts are not downgraded');
  assert.equal(JSON.stringify(assignment),original);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.conflicts=stage.classificationConflicts;
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-review-conflict-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error}));
