// Concrete C bug: a completed, independently reviewed retention leaves an
// older unissued history-delivery author active and blocks final-review fan-in.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-comparison-navigation-e43-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
let state=copy(original),captured,stop=false;
try{
  const old=state.work.find(w=>w.status==='ready'&&w.inputs?.comparisonProgress?.value?.version===1);
  assert.ok(old,'Concrete unissued comparison navigation exists');
  const cycleId=old.inputs.comparisonProgress.value.cycleId;
  const review=state.work.findLast(w=>w.initialRetentionCycleId===cycleId&&w.status==='evidence_ready');
  assert.ok(review,'Real retention review must already have completed');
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
    sessionId:'e43-comparison-navigation',shouldStopReadQuery:()=>stop,laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}},
    onRequest:request=>{captured=copy(request);stop=true;}});
  const run=await make(),resolution=await run.resolveFinalReviews();
  assert.deepEqual(resolution.scheduled.slice().sort(),[
    'review-resolution:r15:combat_and_losses','review-resolution:r15:component_choices'],
  'The reviewed retention must release old navigation so actual final-review findings can reach their owners');
  let after=await run.inspect(),retired=after.work.find(w=>w.id===old.id);
  assert.equal(retired.status,'superseded');
  assert.equal(createRosterWorkflowGraphV1(after).canRun(old.id),false);
  assert.deepEqual(retired.inputs,old.inputs);
  assert.equal(retired.supersededByWorkId,review.initialRetentionOf);
  assert.equal(retired.comparisonNavigationSettlement.reviewResultRef,review.resultRef);
  assert.equal(resolution.assessment.readyForRelease,false,'Unresolved strategic reasons still block release');
  assert.equal(resolution.assessment.activeWork.some(w=>w.id===old.id),false);
  report.checks.push('真实Product汇合只退役过期导航，两个未过领域正常回交，未批准Plan');
  // Both findings are already typed as author obligations. The real product
  // routes them back without any model request, then joins them at one author.
  for(const id of resolution.scheduled){
    const advanced=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
    await fs.writeFile(out+'/'+id.split(':').at(-1)+'-handoff.json',JSON.stringify(advanced.ran)+'\n');
    const work=(await run.inspect()).work.find(w=>w.id===id);
    assert.equal(work.status,'evidence_ready');
    assert.equal((await get(work.resultRef)).value.coordination.kind,'author_decision_return');
  }
  assert.equal(captured,undefined,'No model call is needed to reclassify explicit author work');
  const author=(await run.inspect()).work.find(w=>w.id==='review-resolution:r15:decision');
  assert.ok(author,'The existing product must join both domains at one strategic author');
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:author.id});
  const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment.workId,author.id);
  assert.ok(JSON.stringify(assignment.inputs).includes('resource_allocation:opportunity_cost'));
  assert.ok(JSON.stringify(assignment.inputs).includes('3/6/9'));
  await fs.writeFile(out+'/next-role-request.json',JSON.stringify(captured)+'\n');
  report.checks.push('两个领域零模型确定性回交；实际联合作者请求保留55气/组件和3/6/9损失阈值义务，不重跑已过领域');
  const {projectRosterCompletedComparisonNavigationV1}=await import('../packages/roster-strategist/roster-comparison-navigation-settlement-v1.mjs');
  for(const [label,edit] of [
    ['未完成复审',s=>{s.work.find(w=>w.id===review.id).status='ready';}],
    ['已派发旧导航',s=>{s.work.find(w=>w.id===old.id).operationState={calls:[{requestRef:'already-issued'}]};}],
    ['运行中旧导航',s=>{s.work.find(w=>w.id===old.id).status='running';}],
    ['不同周期',s=>{s.work.find(w=>w.id===old.id).inputs.comparisonProgress.value.cycleId='other-cycle';}],
    ['较新作者未结束',s=>{const a=copy(s.work.find(w=>w.id===review.initialRetentionOf));a.id+=':newer';a.status='ready';delete a.resultRef;delete a.draftOutcomeRef;s.work.push(a);}],
  ]){
    const negative=copy(original);edit(negative);
    assert.equal((await projectRosterCompletedComparisonNavigationV1({state:negative,readArtifact:get})).length,0,label);
  }
  report.checks.push('未审/已派发/运行中/跨周期/新作者未结束均不退役');
  const cold=await make();
  assert.deepEqual((await cold.resolveFinalReviews()).scheduled,[]);
  after=await cold.inspect();
  assert.equal(after.events.filter(e=>e.type==='comparison_navigation_settled').length,1);
  assert.equal(after.draftRef,original.draftRef);
  assert.equal(after.acceptanceGranted,original.acceptanceGranted);
  for(const w of original.work)assert.deepEqual(after.work.find(x=>x.id===w.id)?.operationState?.calls,w.operationState?.calls);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('冷恢复不重复退役/排队，原调用/费用/草案不变');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
