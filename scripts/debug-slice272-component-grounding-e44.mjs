// Concrete C false approval: selected equipment and asserted purchase
// restrictions were treated as a conditional strategy judgment.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {rosterReviewCheckPassedV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
import {createRosterWorkflowReviewAssignmentsV1,assessRosterWorkflowFinalReviewsV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-component-grounding-e44-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
let state=copy(original),captured,stop=false;
try{
  assert.equal(state.draftRevision,16,'Use the exact current faulty draft');
  const prior=state.work.find(w=>w.id==='final-review:r16:component_choices');
  assert.equal(prior.resultRef,'954a5d7d8adeca16b53c521b849e8600e2dcb3379ed42c131937b6a087f1457b');
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder or draft mutation');};
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e44-component-grounding',shouldStopReadQuery:()=>stop,laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}},
    onRequest:request=>{captured=copy(request);stop=true;}});
  const run=await make(),resolution=await run.resolveFinalReviews();
  const id='final-review:r16:component_choices:round2';
  assert.deepEqual(resolution.scheduled,[id],
    'A broad old conditional approval must not substitute for missing static fact checks');
  const job=(await run.inspect()).work.find(w=>w.id===id);
  assert.equal(job.reviewRound,2);assert.equal(job.inputs.review.value.componentGroundingVersion,1);
  const expected=['component_facts:selected_inventory','component_facts:purchase_constraints'];
  for(const checkId of expected)assert.ok(job.inputs.review.value.obligations.some(o=>o.checkId===checkId));
  for(const obligation of prior.inputs.review.value.obligations)
    assert.ok(job.inputs.review.value.obligations.some(o=>o.checkId===obligation.checkId));
  assert.deepEqual((await run.inspect()).work.find(w=>w.id===prior.id),prior);
  report.checks.push('同产品只追加组件第二轮，新增静态事实义务；原四项/旧审核/其它领域保留');
  const readiness=await run.readiness();
  for(const kind of ['pending','three_round_stop']){
    const guarded=copy(original),w=guarded.work.find(w=>w.id===prior.id);
    if(kind==='pending')w.operationState={...w.operationState,pending:{requestRef:'existing-in-flight'}};
    else w.reviewRound=3;
    const selected=createRosterWorkflowReviewAssignmentsV1({state:guarded,readiness}).find(j=>j.reviewDomain==='component_choices');
    assert.equal(selected.id,prior.id,kind+' must not enqueue another review');
    const assessment=assessRosterWorkflowFinalReviewsV1({state:guarded,readiness,reviews:[{
      workId:prior.id,resultRef:prior.resultRef,value:(await get(prior.resultRef)).value}]});
    assert.ok(assessment.semanticIssues.some(i=>i.code==='review_grounding_contract_missing'));
    assert.equal(assessment.readyForRelease,false);
  }
  report.checks.push('旧在途请求不改写，三轮停止不清零/自动追加，缺事实合同不冒通过');
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  assert.ok(captured,'Actual next product request captured');
  const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment.workId,id);
  const facts=captured.promptNodes.find(n=>n.kind==='builder_audit_numeric_facts');
  const unit=facts?.audits.flatMap(a=>a.units??[]).find(u=>u.unitInstanceId==='player1-branch-1a15f2f25a04');
  assert.ok(unit,'Current unit identity must be delivered');assert.deepEqual(unit.upgrades,[]);
  const handles=captured.roleCommunication?.reviewHandles??[];
  for(const checkId of expected)assert.ok(handles.some(h=>h.checkId===checkId)
    ||assignment.inputs.review.value.obligations.some(o=>o.checkId===checkId));
  await fs.writeFile(out+'/next-review-request.json',JSON.stringify(captured)+'\n');
  report.checks.push('实际请求含当前无升级Marine及两项具名事实检查，未伪造模型判断');
  for(const checkId of expected){
    assert.equal(rosterReviewCheckPassedV1({checkId,verdict:'conditional',requiredData:[],requiredDecisions:[]}),false);
    assert.equal(rosterReviewCheckPassedV1({checkId,verdict:'supported',requiredData:[],requiredDecisions:[]}),true);
  }
  assert.equal(rosterReviewCheckPassedV1({checkId:'component_choices',verdict:'conditional',requiredData:[],requiredDecisions:[]}),true);
  report.checks.push('静态事实不能用conditional通过；原战略条件判断不受影响');
  const cold=await make();assert.deepEqual((await cold.resolveFinalReviews()).scheduled,[]);
  const after=await cold.inspect();assert.equal(after.work.filter(w=>w.id===id).length,1);
  assert.equal(after.draftRef,original.draftRef);
  for(const w of original.work)assert.deepEqual(after.work.find(x=>x.id===w.id)?.operationState?.calls,w.operationState?.calls);
  assert.equal((await cold.finalAssessment()).readyForRelease,false);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('冷恢复不重复排队；原草案/调用/费用不变，未批准Plan');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
