// E44's real counterexample: one broad reviewer knows the inventory yet
// approves contradictory prose. Exercise independent product work and fan-in;
// injected judgments below test transport, NOT model semantic correctness.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const inputOnly=process.argv.includes('--input-only');
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-atomic-review-e45-');
const report={status:'running',checks:[],providerCalls:0,injectedCalls:0,nativeCalls:0,productionWrites:0};
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
let state=copy(original),expectedWorkId=null,stopBeforeProvider=false;
const requests=[];
const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,
  put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
try{
  assert.equal(original.draftRevision,16);
  const prior=original.work.find(w=>w.id==='final-review:r16:component_choices:round2');
  assert.equal(prior.resultRef,'812cbcf58e4848f941ae8250ac9d821ddb5951d9cfa7e46c4a27a1eabbbd865b');
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder/mutation in this transport regression');};
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const deliberate=async request=>{
    assert.equal(request.roleCommunication.workId,expectedWorkId,'Only the named product step may call the injected adapter');
    requests.push(copy(request));report.injectedCalls++;
    const entries=request.roleCommunication.reviewHandles;
    assert.equal(entries.length,1,'Each actual request owns exactly one original check');
    const entry=entries[0],assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    const inventory=entry.checkId==='component_facts:selected_inventory';
    if(inventory){
      assert.equal(assignment.inputs.review.value.obligations.length,1);
      const facts=request.promptNodes.find(n=>n.kind==='builder_audit_numeric_facts');
      assert.deepEqual(facts.audits.flatMap(a=>a.units).find(u=>u.unitInstanceId==='player1-branch-1a15f2f25a04').upgrades,[]);
      assert.ok(JSON.stringify(request.promptNodes).includes('all with the full AGG-12'));
      assert.ok(!request.promptNodes.some(n=>n.kind==='resource_allocation_decision_contract'));
      assert.ok(!assignment.inputs.previousReview&&!assignment.inputs.revisionReviewContext);
    }
    const evidenceNumbers=['draft:r16:builder','draft:r16:plan:publicSummaryText'].map(id=>{
      const row=request.roleCommunication.evidenceNumbers.find(e=>e.id===id);assert.ok(row,id);return row.number;
    });
    const output={action:'finish',publicReason:'INJECTED engineering response; not a model validation',reads:[],checks:[{
      checkId:entry.handle,verdict:inventory?'requires_revision':'supported',
      publicReason:inventory?'INJECTED: summary says all full upgrades; the third Marine has none.':'INJECTED per-check result, transport only.',
      evidenceNumbers,conditions:[],dataQuestions:[]}],
      ...(request.responseFormat.schema.properties.catalogueQueries?{catalogueQueries:[]}:{} )};
    return {output,receipt:{sessionId:request.sessionId,roundKind:request.roundKind,roundIndex:request.roundIndex,
      contextHash:request.contextHash,outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,
      injectedEngineeringFixture:true}};
  };
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e45-atomic-product-injection',laboratory,builderPort:{evaluateRosterCandidate:deny},
    createDraftContext:deny,deliberation:{deliberate},shouldStopReadQuery:()=>stopBeforeProvider,
    onRequest:request=>{if(inputOnly){requests.push(copy(request));stopBeforeProvider=true;}}});
  let run=await make();
  const resolution=await run.resolveFinalReviews(),parentId='final-review:r16:component_choices:round3';
  if(inputOnly){
    const item=(await run.inspect()).work.find(w=>w.atomicReviewParentId===parentId
      &&w.inputs.atomicReviewItem.value.checkId==='component_facts:selected_inventory');
    await run.advance({concurrency:1,priorityComparisonPurposeWorkId:item.id});
    const request=requests[0];assert.ok(request,'Capture the actual product request before dispatch');
    const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    assert.equal(assignment.inputs.currentBuilder.pointer,'/summary',
      'Full Native audit duplicates the already-delivered exact numeric/inventory projection');
    assert.equal(assignment.inputs.currentCards.pointer,'/audit/armyResourceBudgetResult/tacticalCardRows');
    const old=JSON.parse(await fs.readFile(root+'/build/slice272-atomic-review-e45-VyssxR/inventory-request.json','utf8'));
    const before=old.promptNodes.find(n=>n.kind==='builder_audit_numeric_facts');
    const after=request.promptNodes.find(n=>n.kind==='builder_audit_numeric_facts');
    assert.deepEqual(after,before,'Every unit, upgrade, count, full price and source address remains identical');
    assert.equal(after.fullOriginalReadGranted,false);
    const oldAssignment=old.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    assert.deepEqual(assignment.inputs.currentCards.value,oldAssignment.inputs.currentBuilder.value.audit.armyResourceBudgetResult.tacticalCardRows);
    assert.deepEqual(assignment.inputs.intent,oldAssignment.inputs.intent);
    const beforeChars=JSON.stringify(old.promptNodes).length,afterChars=JSON.stringify(request.promptNodes).length;
    assert.ok(afterChars<beforeChars);
    await fs.writeFile(out+'/inventory-request.json',JSON.stringify(request)+'\n');
    report.checks.push('实际产品请求按原生字段交付，完整数值投影/所有选中卡/原句与来源逐值保持；未授予整审计已读');
    report.inputSize={beforeChars,afterChars};report.status='passed';
  }else{
  assert.deepEqual(resolution.scheduled,[parentId],
    'Current false approval must be replaced by a distinct scoped review batch, preserving the two spent rounds');
  let current=await run.inspect();
  const parent=current.work.find(w=>w.id===parentId),children=current.work.filter(w=>w.atomicReviewParentId===parentId);
  assert.equal(children.length,6,'Six original obligations require six independent requests, not six fields in one request');
  assert.equal(parent.reviewRound,3);
  assert.deepEqual(current.work.find(w=>w.id===prior.id),prior);
  assert.ok(children.every(w=>w.reviewRound===3&&!w.reviewDomain));
  assert.equal(parent.status,'waiting_dependency');
  report.checks.push('同Product将原六义务拆成六子工作；父级等依赖，旧两轮和其它五域不改');
  const first=children.find(w=>w.inputs.atomicReviewItem.value.checkId==='component_facts:selected_inventory');
  expectedWorkId=first.id;
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:first.id});
  current=await run.inspect();
  assert.equal(current.work.find(w=>w.id===first.id).status,'evidence_ready');
  assert.equal(report.injectedCalls,1,'Inventory fact check should not request already assigned source bodies');
  assert.equal(current.work.find(w=>w.id===parentId).status,'waiting_dependency');
  const firstResult=current.work.find(w=>w.id===first.id).resultRef;
  await fs.writeFile(out+'/inventory-request.json',JSON.stringify(requests[0])+'\n');
  run=await make();
  assert.deepEqual((await run.resolveFinalReviews()).scheduled,[]);
  assert.equal((await run.inspect()).work.find(w=>w.id===first.id).resultRef,firstResult);
  report.checks.push('首个实际子请求仅核库存，包含完整当前装备及原句；失败原样保存，冷恢复不重买');
  for(const child of children.filter(w=>w.id!==first.id)){
    expectedWorkId=child.id;
    await run.advance({concurrency:1,priorityComparisonPurposeWorkId:child.id});
    assert.equal((await run.inspect()).work.find(w=>w.id===child.id).status,'evidence_ready');
  }
  expectedWorkId=null;
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:parentId});
  current=await run.inspect();
  const completed=current.work.find(w=>w.id===parentId),result=await get(completed.resultRef);
  assert.equal(completed.status,'evidence_ready');assert.equal(report.injectedCalls,6);
  for(const child of children){
    const actual=current.work.find(w=>w.id===child.id),body=await get(actual.resultRef);
    assert.deepEqual(result.value.checks.find(c=>c.checkId===child.inputs.atomicReviewItem.value.checkId),body.value.checks[0]);
  }
  assert.equal(result.value.atomicReviewAggregation.members.length,6);
  const assessment=await run.finalAssessment();
  assert.ok(assessment.semanticIssues.some(i=>i.workId===parentId&&i.checkId==='component_facts:selected_inventory'&&i.code==='requires_revision'));
  assert.equal(assessment.readyForRelease,false);
  assert.ok(assessment.stoppedReviewDomains.some(d=>d.domain==='component_choices'&&d.round===3));
  report.checks.push('父级零模型调用逐条聚合真实子结果；静态失败不被其它支持掩盖，原三轮止点有效');
  const {aggregateRosterAtomicReviewV1}=await import('../packages/roster-strategist/roster-atomic-review-v1.mjs');
  const assignment=await get(completed.inputRef);
  for(const kind of ['wrong_check','missing_check','wrong_source','wrong_revision']){
    const bad=copy(assignment);
    const key=Object.keys(bad.inputs).find(k=>k.startsWith('atomicResult'));
    if(kind==='wrong_check')bad.inputs[key].value.checks[0].checkId='unassigned';
    if(kind==='missing_check')bad.inputs[key].value.checks=[];
    if(kind==='wrong_source')bad.inputs[key].resultRef='incorrect-artifact';
    if(kind==='wrong_revision')bad.bindings.plan='another-plan';
    await assert.rejects(()=>aggregateRosterAtomicReviewV1({assignment:bad,state:current,readArtifact:get}),/ROSTER_ATOMIC_REVIEW/);
  }
  report.checks.push('同聚合入口拒绝错义务、缺项、错原件及跨稿来源，不制造审核结论');
  const afterCalls=report.injectedCalls;run=await make();
  assert.deepEqual((await run.resolveFinalReviews()).scheduled,[]);
  assert.equal(report.injectedCalls,afterCalls);
  const after=await run.inspect();assert.equal(after.draftRef,original.draftRef);
  for(const w of original.work)assert.deepEqual(after.work.find(x=>x.id===w.id)?.operationState?.calls,w.operationState?.calls);
  assert.equal(report.nativeCalls,0);
  report.checks.push('聚合后冷恢复保持失败和费用历史，不追加第四轮、不改军表/Plan');
  report.requestCharacters=requests.map(r=>({workId:r.roleCommunication.workId,characters:JSON.stringify(r.promptNodes).length}));
  report.status='passed';
  }
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
