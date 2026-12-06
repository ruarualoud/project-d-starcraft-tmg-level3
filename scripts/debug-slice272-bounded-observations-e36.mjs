// Exact D failure: a completed bounded search could not report its own bounds
// and individually measured candidates because its aggregate outcome is unknown.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyRosterNativeFactsV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const originalBytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(originalBytes);
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const replyRef='d3790a6010d18ec0776542f4a0ff04b0aa5e76d74dff2b2b6b4cdf85ca3fa67c',reply=await get(replyRef),replyBefore=copy(reply);
const conclusion=reply.output.command.conclusion;
const directory=original.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings??{}).every(([k,v])=>original.scope[k]===v)?'current':'stale'}));
const target=original.work.find(w=>w.operationState?.correction?.originalReplyRef===replyRef);assert(target);
const out=await fs.mkdtemp(root+'/build/slice272-bounded-observations-e36-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
let state=copy(original),stop=false,captured=null;
const summaryTail=process.argv.includes('--summary-tail');
if(summaryTail){const saved=JSON.parse(await fs.readFile(root+'/build/slice272-bounded-observations-e36-jEA0uj/checkpoint.json','utf8'));
 state=saved.state;for(const [ref,value]of saved.artifacts)memory.set(ref,value);}
try{
 if(summaryTail){report.reusedPassedEvidence='build/slice272-bounded-observations-e36-jEA0uj/result.json';}
 else if(process.argv.includes('--product-tail')){
  const prior=JSON.parse(await fs.readFile(root+'/build/slice272-bounded-observations-e36-Nefqfh/result.json','utf8'));
  assert.equal(prior.checks.length,2);assert.equal(prior.error.message,'selectedLaboratory.restoreHypotheticalBranch is not a function');
  report.reusedPassedEvidence='build/slice272-bounded-observations-e36-Nefqfh/result.json';
 }else{
 const check=(c,readArtifact=get)=>verifyRosterNativeFactsV1({conclusion:c,required:true,lookup:n=>directory[n-1],
  lookupById:id=>directory.find(e=>e.id===id),readArtifact,isRead:()=>true,currentScope:state.scope});
 const verified=await check(conclusion);
 assert.deepEqual(verified.errors,[],'Bounded non-witness must retain its measured candidate values and explicit search limits');
 assert.equal(verified.facts.length,26);
 assert(verified.facts.every(f=>f.observationKind==='bounded_search_observation'&&f.provesNoRoute===false&&f.questionCoverageApproved===false));
 report.checks.push('原26项精确值可记录，仍只证明有限候选和执行边界，不把unknown写成无路或策略通过');
 const forged=copy(conclusion);forged.nativeFacts[5].expectedValueJson='true';
 assert((await check(forged)).errors.some(e=>e.code==='native_fact_value_mismatch'));
 const source=directory[1532],raw=await get(source.artifactRef);
 for(const change of [r=>r.outcome='incomplete_native_result',r=>r.allReturnedCandidatesEvaluated=false]){
  const altered=copy(raw);change((altered.value??altered).receipt);
  assert((await check(conclusion,ref=>ref===source.artifactRef?Promise.resolve(altered):get(ref))).errors.length);
 }
 const whole=copy(conclusion);whole.nativeFacts=[{...whole.nativeFacts[0],pointer:'/receipt',expectedValueJson:JSON.stringify((raw.value??raw).receipt)}];
 assert((await check(whole)).errors.length,'Cannot bless the whole unknown result as a fully known measurement');
 report.checks.push('值造假、Native未完整返回、未评估完候选及整个unknown根对象仍拒绝');
 }

 const put=async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;};
 const store={load:async()=>copy(state),save:async next=>{state=copy(next);if(!summaryTail&&state.work.find(w=>w.id===target.id)?.status==='evidence_ready')stop=true;},get,put};
 const descriptor=copy(target.inputs.tools.value);
 const ps=state.evidence.findLast(e=>e.id.startsWith('participant-source:')),participants=await get(ps.artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No replay of a Native query/Builder');};
 // Only the workflow is under test. Re-register saved branch identities in
 // this isolated port; no geometry, Native action or result is recreated.
 const restoreSavedBranch=async ({receipt})=>{assert.equal(typeof receipt.branchStateHash,'string');
  report.restoredSavedBranches=(report.restoredSavedBranches??0)+1;};
 const lab={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
  restoreHypotheticalBranch:restoreSavedBranch,restoreNativeActionBranch:restoreSavedBranch,
  restoreFormationSelectionBranch:restoreSavedBranch,restoreProjectedScenarioBranch:restoreSavedBranch,
  labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
  describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries)};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e36-saved-bounded-observation',
  laboratory:lab,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
  deliberation:{deliberate(){report.providerCalls++;assert.fail('Reuse the actual saved reply; no Provider');}}});
 const before=copy(target.operationState),draft=state.draftRef;
 const run=await make();
 if(summaryTail){
  const summary=state.work.findLast(w=>w.role==='roster_workflow_fact_summary'&&w.id.endsWith(':returned-summary'));
  assert(summary);await run.advance({concurrency:1,priorityComparisonPurposeWorkId:summary.id});
  await fs.writeFile(out+'/next-request.json',JSON.stringify(captured));
  const assignment=captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment');assert.equal(assignment?.workId,summary.id);
  assert(assignment.inputs.branchReturn);assert(assignment.inputs.returnScope);
  report.checks.push('下一实际摘要请求承接已保存局部返回和原问题范围，Provider前停止');
 }else{
 await run.revalidateRoleReply({workId:target.id,reason:'E36 typed completed bounded-search observations; preserve actual source, scope and unknown aggregate outcome.'});
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 const current=state.work.find(w=>w.id===target.id);assert.equal(current.status,'evidence_ready',JSON.stringify(current.operationState?.correction).slice(0,1500));
 const actual=await get(current.resultRef),answer=actual.value.experimentConclusion;
 assert.equal(answer.status,'answered');assert.equal(answer.verifiedNativeFacts.length,26);
 assert.equal(actual.value.acceptanceGranted,false);assert.deepEqual(current.operationState.calls,before.calls);
 assert(current.failureHistory.some(h=>h.operationState.correction.originalReplyRef===replyRef));
 assert.equal(state.draftRef,draft);
 report.checks.push('同Product重验已付费原回复，来源值及局部范围保留、原错误入历史；无新模型/查询/改稿');
 }
 const cold=await make();assert.deepEqual((await cold.inspect()).work,state.work);
 assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
 report.checks.push('真实Product父级同步后冷读取一致，不额外发起修复或批准Plan');
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
await fs.writeFile(out+'/checkpoint.json',JSON.stringify({state,artifacts:[...memory],captured}));
assert.deepEqual(await fs.readFile(dir+'/workflow.json'),originalBytes);assert.deepEqual(reply,replyBefore);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
