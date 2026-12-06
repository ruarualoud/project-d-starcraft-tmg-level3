// Concrete E45 false approval, replayed through the product Run with an
// explicitly injected extractor. No real Provider, rule execution or writes
// to the production workflow. Does not prove semantic extraction by an LLM.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {expandRosterAtomicReviewJobsV1} from '../packages/roster-strategist/roster-atomic-review-v1.mjs';
import {rosterPendingQuestionWorkV1,rosterReviewCheckPassedV1} from '../packages/roster-strategist/roster-review-data-questions-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const originalBytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(originalBytes);
const out=await fs.mkdtemp(root+'/build/slice272-inventory-claims-e46-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedCalls:0};
let state=copy(original);const memory=new Map(),requests=[];
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,
  put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
let mode='missing_coverage',capturedOutput,stop=false;
try{
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native/Builder call');};
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const fixtureOutput=request=>{
    const node=request.promptNodes.find(n=>n.kind==='inventory_claim_extraction');
    const summary=node.passages.find(p=>p.source.evidenceId.endsWith(':publicSummaryText'));
    const purpose=node.passages.find(p=>p.boundSubject&&p.text.includes('9 models'));
    const marine=node.subjects.find(s=>s.kind==='all_units_of_type'&&s.recordKey==='army_units:marine');
    const expected=node.upgrades.map(u=>u.handle).filter(h=>{
      const n=node.upgrades.find(u=>u.handle===h).name;
      return !['Ares','Haywire','Scatter','Stabilizer','A-13','Advanced'].some(prefix=>n.startsWith(prefix));
    });
    const claims=[{passageId:summary.id,quote:summary.text,subject:marine.handle,field:'upgrades',operator:'includes_all',expectedValueJson:JSON.stringify(expected)},
      {passageId:purpose.id,quote:purpose.text,subject:purpose.boundSubject,field:'startingModels',operator:'equals',expectedValueJson:'9'}];
    const coverage=node.passages.map(p=>({passageId:p.id,status:claims.some(c=>c.passageId===p.id)?'claims':'no_claim',
      publicReason:'INJECTED transport fixture, not an exhaustive semantic reading'}));
    return {action:'finish',publicReason:'INJECTED C inventory assertions, never a model verdict',claims,coverage};
  };
  const deliberate=async request=>{
    requests.push(copy(request));report.injectedCalls++;
    const node=request.promptNodes.find(n=>n.kind==='inventory_claim_extraction');
    assert.ok(node,'E45 still asks the model to approve contradictory inventory instead of extracting claims');
    assert.ok(!Object.hasOwn(request.responseFormat.schema.properties,'checks'));
    assert.ok(!request.promptNodes.some(n=>n.kind==='builder_audit_numeric_facts'));
    assert.ok(!JSON.stringify(node.subjects).includes('startingModels'));
    const output=fixtureOutput(request);capturedOutput=copy(output);
    if(mode==='missing_coverage')output.coverage.pop();
    else assert.ok(node.repair?.errors.some(e=>e.code==='inventory_passage_coverage'),'Correction stays in the extractor protocol');
    return {output,receipt:{sessionId:request.sessionId,roundKind:request.roundKind,roundIndex:request.roundIndex,
      contextHash:request.contextHash,outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,injectedEngineeringFixture:true}};
  };
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e46-inventory-product-injection',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    deliberation:{deliberate},shouldStopReadQuery:()=>stop,onRequest:request=>{if(mode==='capture_author'){requests.push(copy(request));stop=true;}}});
  let run=await make();
  if(process.argv.includes('--author-tail')){
    const retained=JSON.parse(await fs.readFile(root+'/build/slice272-inventory-claims-e46-91c1Wp/result-check.json','utf8'));
    await run.publishEvidence({id:'engineering-e46:retained-check',title:'Previously passed injected inventory comparison; not a new model result',
      kind:'interpretation',bindings:copy(state.scope),conditions:['Engineering injection; no strategic approval'],value:retained});
    mode='capture_author';await run.requestDecision({id:'engineering-e46:author-tail',question:'Correct only the supplied inventory contradictions, preserving unrelated strategy.',
      inputs:{inventoryReview:{source:'evidence',id:'engineering-e46:retained-check',pointer:'/value'}}});
    await run.advance({concurrency:1,priorityComparisonPurposeWorkId:'engineering-e46:author-tail'});
    const request=requests.at(-1);assert.equal(request.roleCommunication.workId,'engineering-e46:author-tail');
    await fs.writeFile(out+'/author-request.json',JSON.stringify(request)+'\n');
    for(const q of retained.value.checks[0].dataQuestions)
      assert.ok(JSON.stringify(request.promptNodes).includes(JSON.stringify(q.question).slice(1,-1)),'Exact contradiction delivered to author');
    assert.equal(report.injectedCalls,0);assert.equal(state.draftRef,original.draftRef);
    report.checks.push('只续未通过作者送达尾段：复用已保存核对结果，全部原句/单位/实际值交付，0模型/Native/前缀重跑');
    report.status='passed';
  }else{
  const template=state.work.find(w=>w.id==='final-review:r16:component_choices:round3');
  const inputs=copy(template.inputs);delete inputs.atomicReviewAggregate;
  for(const key of Object.keys(inputs))if(key.startsWith('atomicResult'))delete inputs[key];
  inputs.review.value.obligations=inputs.review.value.obligations.filter(o=>o.checkId==='component_facts:selected_inventory');
  inputs.reviewScope.value.obligations=copy(inputs.review.value.obligations);
  const parentId='engineering-e46:inventory',childId=parentId+':check:0';
  await run.enqueue(expandRosterAtomicReviewJobsV1([{id:parentId,role:template.role,bindings:copy(state.scope),
    draftRevision:state.draftRevision,reviewRound:1,inputs}]));
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:childId});
  assert.ok(requests[0]?.promptNodes.some(n=>n.kind==='inventory_claim_extraction'),
    'Actual product request still asks the model for a verdict; no inventory extraction boundary');
  const first=state.work.find(w=>w.id===childId);
  assert.ok(first.operationState.correction.errors.some(e=>e.code==='inventory_passage_coverage'));
  assert.equal(state.work.find(w=>w.id===parentId).status,'waiting_dependency');
  report.checks.push('实际产品入口缺段落返回保持同角色纠错，父级没有获批');
  mode='valid';run=await make();
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:childId});
  const child=state.work.find(w=>w.id===childId);assert.equal(child.status,'evidence_ready');
  const childResult=await get(child.resultRef),check=childResult.value.checks[0];
  assert.equal(check.verdict,'requires_revision');assert.equal(rosterReviewCheckPassedV1(check),false);
  assert.equal(rosterPendingQuestionWorkV1(check).facts.length,0);
  assert.ok(rosterPendingQuestionWorkV1(check).authorDecisions.length>=2);
  const verification=childResult.value.inventoryVerification;
  assert.ok(verification.comparisons.some(c=>c.unitInstanceId==='player1-branch-1a15f2f25a04'&&c.field==='upgrades'&&c.status==='contradiction'));
  assert.ok(verification.comparisons.some(c=>c.unitInstanceId==='player1-marine-1'&&c.field==='startingModels'&&c.actual===6&&c.expected===9));
  assert.equal(verification.newRulesExecution,false);
  assert.deepEqual((await get(childResult.value.originalReplyRef)).output,capturedOutput);
  await fs.writeFile(out+'/request.json',JSON.stringify(requests.at(-1))+'\n');
  await fs.writeFile(out+'/result-check.json',JSON.stringify(childResult,null,2)+'\n');
  report.checks.push('具名集体装备/单单位数量矛盾由代码核对，原回复不改，交作者而非再次查询');
  run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:parentId});
  const parent=state.work.find(w=>w.id===parentId);assert.equal(parent.status,'evidence_ready');
  assert.deepEqual((await get(parent.resultRef)).value.checks,[check]);assert.equal(report.injectedCalls,2);
  run=await make();assert.equal((await run.inspect()).work.find(w=>w.id===childId).resultRef,child.resultRef);
  report.checks.push('现有父级零调用汇合保持失败，冷恢复保持结果和原审核轮次');
  const {projectRosterInventoryClaimsV1}=await import('../packages/roster-strategist/roster-inventory-claims-v1.mjs');
  const request=requests.at(-1),good=copy(capturedOutput),project=output=>projectRosterInventoryClaimsV1({request,output});
  const positive=copy(good);positive.claims=positive.claims.filter(c=>c.field!=='upgrades');positive.claims[0].expectedValueJson='6';
  positive.coverage=positive.coverage.map(c=>({...c,status:positive.claims.some(a=>a.passageId===c.passageId)?'claims':'no_claim'}));
  assert.equal(project(positive).output.checks[0].verdict,'supported');
  for(const kind of ['unknown_subject','wrong_bound_subject','invalid_value','missing_coverage','unknown_passage']){
    const bad=copy(good);
    if(kind==='unknown_subject')bad.claims[0].subject='invented';
    if(kind==='wrong_bound_subject')bad.claims[1].subject=bad.claims[0].subject;
    if(kind==='invalid_value')bad.claims[1].expectedValueJson='"nine"';
    if(kind==='missing_coverage')bad.coverage.pop();
    if(kind==='unknown_passage')bad.claims[0].passageId='not-the-current-plan';
    assert.ok(project(bad).errors.length,kind);
  }
  const ambiguous=copy(good);ambiguous.coverage[0].status='ambiguous';ambiguous.claims=ambiguous.claims.filter(c=>c.passageId!==ambiguous.coverage[0].passageId);
  assert.equal(project(ambiguous).output.checks[0].verdict,'requires_revision');
  report.checks.push('精确相符可通过，缺覆盖/错身份/错类型拒绝，不明原句交作者且不凭空补事实');
  mode='capture_author';await run.requestDecision({id:'engineering-e46:author',question:'Correct only the current inventory claims identified by the bound review. Preserve unrelated strategy.',
    inputs:{inventoryReview:{source:'work',id:parentId,pointer:'/value'}}});
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:'engineering-e46:author'});
  const authorRequest=requests.at(-1);
  assert.equal(authorRequest.roleCommunication.workId,'engineering-e46:author');
  assert.ok(JSON.stringify(authorRequest.promptNodes).includes('player1-branch-1a15f2f25a04'));
  await fs.writeFile(out+'/author-request.json',JSON.stringify(authorRequest)+'\n');
  assert.ok(JSON.stringify(authorRequest.promptNodes).includes(JSON.stringify(check.dataQuestions[0].question).slice(1,-1)));
  report.checks.push('同Product作者入口收到精确矛盾及原Plan；在派发前暂停，未注入作者修订或伪称收敛');
  assert.equal(state.draftRef,original.draftRef);
  for(const work of original.work)assert.deepEqual(state.work.find(w=>w.id===work.id)?.operationState?.calls,work.operationState?.calls);
  report.status='passed';
  }
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),originalBytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
