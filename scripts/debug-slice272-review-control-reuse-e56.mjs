// E57: saved C r19 reproduces mistaken navigation dependencies and repeated static subreviews.
// Explicit injected model replies below are engineering fixtures, never production results.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-review-dependency-reuse-e57-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedCalls:0};
let stop=true,injectWork=null;
let state=copy(original);
const resumeReport=process.argv[2]?JSON.parse(await fs.readFile(process.argv[2],'utf8')):null;
if(resumeReport){assert.equal(resumeReport.sourceSnapshotHash,createHash('sha256').update(bytes).digest('hex'));report.checks.push(...resumeReport.checks);report.engineeringReconstruction='Previous failed fixture did not save the two passed-stage state; reconstruct setup once, do not reassert passed gates.';}
const checkpoint=process.argv[3]?JSON.parse(gunzipSync(await fs.readFile(process.argv[3]))):null;
if(checkpoint){
  state=copy(checkpoint.state);for(const [ref,body]of checkpoint.artifacts)memory.set(ref,body);
  // The failed injected receipt was a fixture, never a production response.
  // Preserve its original failed checkpoint; restore ONLY that fixture slot
  // from the original unissued work so it can receive a correctly signed fixture.
  for(const w of state.work.filter(w=>w.draftRevision===19&&w.failure?.code==='ROSTER_WORKFLOW_REPLY_IDENTITY_MISMATCH')){
    const sourceWork=original.work.find(x=>x.id===w.id);assert.equal(sourceWork.status,'ready');
    state.work[state.work.indexOf(w)]=copy(sourceWork);
  }
  report.engineeringReconstruction='Resume saved isolated checkpoint; replace only failed injected-receipt fixture with original unissued slot. No production work/counters touched.';
}
const savePoint=async phase=>fs.writeFile(out+'/checkpoint-'+phase+'.json.gz',gzipSync(JSON.stringify({phase,state,artifacts:[...memory],report})));

try{
  assert.equal(state.draftRevision,19);
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
  const deny=()=>{report.nativeCalls++;assert.fail('No Native or draft mutation');};
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    captureComparisonSnapshot:deny,
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e57-review-dependency-reuse',shouldStopReadQuery:()=>stop,laboratory,
    builderPort:{evaluateRosterCandidate:deny,enumerateArmyBuildingChoices:deny},createDraftContext:deny,createCandidateLaboratory:deny,
    onReply:()=>{stop=true;},
    deliberation:{deliberate:async request=>{
      const node=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
      assert.equal(node?.workId,injectWork,'Only the named not-yet-reviewed engineering child');
      const item=state.work.find(w=>w.id===injectWork),evidenceNumbers=Object.values(node.inputs)
        .filter(i=>i.source==='evidence'&&i.status==='read').map(i=>state.evidence.findIndex(e=>e.id===i.evidenceId)+1).filter(n=>n>0);
      assert.ok(evidenceNumbers.length);report.injectedCalls++;
      const output={action:'finish',publicReason:'Explicit E57 engineering injection; not a live strategic judgment.',reads:[],catalogueQueries:[],
        checks:item.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',publicReason:'Engineering fan-in fixture only.',
          evidenceNumbers:[evidenceNumbers[0]],conditions:['Engineering fixture; no actual model/strategy proof.'],dataQuestions:[]}))};
      return {output,receipt:{sessionId:request.sessionId,roundKind:request.roundKind,roundIndex:request.roundIndex,
        contextHash:request.contextHash,outputHash:hash(output),
        outputContractRef:request.responseFormat.outputContractRef,injectedEngineeringFixture:true}};
    }}});
  let run=await make();const selected=checkpoint?{reused:state.work.filter(w=>w.draftRevision===19&&w.reviewDependencyReuse).map(w=>({reviewDomain:w.reviewDomain??w.inputs.reviewScope.value.domainId})),reviewReuseInvalidations:resumeReport.selection.invalidated}:await run.requestFinalReviews();
  report.selection={reused:selected.reused.map(r=>r.reviewDomain),invalidated:selected.reviewReuseInvalidations};
  const score=state.work.find(w=>w.id==='final-review:r19:scoring_and_timing'),parentId='final-review:r19:component_choices';
  if(!resumeReport){
  const domains=selected.reused.map(r=>r.reviewDomain);
  assert.ok(domains.includes('scoring_and_timing'),'Unchanged score domain must reuse its actual passed review, not repeat it for a control return');
  assert.ok(domains.includes('map_and_arrival'),'Unchanged map domain must reuse its actual passed review');
  assert.ok(!domains.includes('opponent_and_counters'));
  assert.ok(!domains.includes('combat_and_losses'));
  assert.equal(score.status,'evidence_ready');
  assert.equal(score.resultRef,state.work.find(w=>w.id==='final-review:r18:scoring_and_timing').resultRef);
  assert.equal(score.reviewDependencyReuse.originWorkId,'final-review:r18:scoring_and_timing');
  assert.ok(score.reviewDependencyReuse.navigationReferences.length>=2);
  for(const n of [1,2,3,4]){
    const w=state.work.find(w=>w.id===parentId+':check:'+n);
    assert.equal(w.status,'evidence_ready','unchanged atomic check '+n);
    assert.equal(w.reviewDependencyReuse.originWorkId,'final-review:r18:component_choices:check:'+n);
    assert.equal(w.operationState,undefined);assert.equal(w.attempt,undefined);
  }
  for(const n of [0,5])assert.equal(state.work.find(w=>w.id===parentId+':check:'+n).status,'ready');
  report.checks.push('同Product复用计分/地图和四个静态子项；改变的组件策略/火力/连续性继续待审，未改原结论');
  run=await make();const assessment=await run.finalAssessment();
  assert.ok(assessment.reviewRefs.some(r=>r.appliesToWorkId===score.id&&r.reuseProof.originRevision===18));
  assert.ok(!assessment.semanticIssues.some(i=>i.workId===score.id));
  assert.equal(assessment.readyForRelease,false);
  report.checks.push('冷恢复最终评估保留原审核来源；未完成域仍阻塞最终准出');
  }
  await savePoint('before_changed_child_fanin');
  // Drive the two genuinely changed child slots through the same real request/
  // reply interface. Their answers are explicitly injected, not claimed valid.
  for(const n of [0,5]){
    injectWork=parentId+':check:'+n;stop=false;run=await make();
    await run.advance({concurrency:1,priorityComparisonPurposeWorkId:injectWork});
    const child=state.work.find(w=>w.id===injectWork);assert.equal(child.status,'evidence_ready');
    assert.equal(child.reviewDependencyReuse,undefined);await savePoint('after_changed_child_'+n);
  }
  injectWork=null;stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:parentId});stop=true;
  const parent=state.work.find(w=>w.id===parentId),aggregate=await get(parent.resultRef);
  assert.equal(parent.status,'evidence_ready');assert.equal(report.injectedCalls,2);
  assert.equal(aggregate.value.checks.length,6);
  assert.equal(aggregate.value.atomicReviewAggregation.members.filter(m=>m.reuseProof).length,4);
  assert.equal(parent.operationState?.calls?.length??0,0);
  await savePoint('after_parent_fanin');
  const aggregated=copy(state);run=await make();const cold=await run.finalAssessment();
  assert.ok(cold.reviewRefs.some(r=>r.workId===parentId&&r.resultRef===parent.resultRef));
  report.checks.push('两个改变子项以标注注入走真实角色入口；四个旧子项原件汇入同Product父级，冷恢复无重复模型');
  for(const variant of ['new_fact','independent_interpretation','actual_navigation_read','inflight','newer_failed_child']){
    state=copy(aggregated);
    if(variant==='new_fact')state.evidence.push({id:'tool:e57-new-fact',kind:'tool_receipt',artifactRef:await store.put({fixture:true}),bindings:state.scope,availability:'available'});
    if(variant==='independent_interpretation'){
      const control=state.work.find(w=>w.id==='review-resolution:r18:round2:opponent_and_counters');
      control.operationState.calls=[{requestRef:'engineering-injected-new-model-interpretation'}];
    }
    if(variant==='actual_navigation_read')state.reads.push({consumer:'final-review:r18:scoring_and_timing',
      evidenceId:score.reviewDependencyReuse.navigationReferences[0].evidenceId,pointer:'/entries'});
    if(variant==='inflight'){
      const current=state.work.find(w=>w.id===score.id);delete current.reviewDependencyReuse;current.resultRef=null;
      current.status='running';current.operationState={pending:{requestRef:'engineering-injected-pending'}};
    }
    if(variant==='newer_failed_child'){
      const previous=copy(state.work.find(w=>w.id==='final-review:r18:component_choices:check:1'));
      previous.id+=':engineering-failed-round';previous.reviewRound=2;
      previous.resultRef=await store.put({value:{checks:[{checkId:'component_facts:selected_inventory',verdict:'contradicted'}]}});
      state.work.push(previous);
    }
    run=await make();const selection=await run.requestFinalReviews();
    const affected=variant==='newer_failed_child'?parentId+':check:1':score.id;
    assert.ok(!selection.reused.some(r=>r.appliesToWorkId===affected),variant);
    const current=state.work.find(w=>w.id===affected);
    if(variant!=='inflight'){assert.ok(['ready','waiting_dependency'].includes(current.status));assert.equal(current.reviewDependencyReuse,undefined);assert.equal(current.resultRef,null);}
    else assert.equal(current.operationState.pending.requestRef,'engineering-injected-pending');
    if(['new_fact','independent_interpretation','newer_failed_child'].includes(variant)){
      const p=state.work.find(w=>w.id===parentId);assert.equal(p.resultRef,null);assert.equal(p.status,'waiting_dependency');
      assert.ok(p.reviewAggregationHistory.some(h=>h.resultRef===parent.resultRef));
      run=await make();assert.ok((await run.finalAssessment()).semanticIssues.some(i=>i.workId===parentId));
    }
  }
  report.checks.push('新事实/实际解释/实际目录读取/新版失败撤销相关复用和父聚合；在途请求不覆盖；失效冷恢复未冒通过');
  for(const old of original.work.filter(w=>w.draftRevision===18&&w.resultRef))
    assert.deepEqual(state.work.find(w=>w.id===old.id).resultRef,old.resultRef);
  report.status='passed';
}catch(error){report.status='failed';report.failedWork=state.work.filter(w=>w.draftRevision===19&&w.failure).map(w=>({id:w.id,status:w.status,failure:w.failure}));await savePoint('failed');report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
// The live workflow may have progressed while the isolated test ran. No writes
// to source are made here; unchanged draft and saved old artifacts are asserted
// through the memory store, not by racing the live controller's checkpoint.
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes,'original C workflow bytes preserved');
report.sourceSnapshotHash=createHash('sha256').update(bytes).digest('hex');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
