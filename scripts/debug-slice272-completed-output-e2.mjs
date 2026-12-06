// C's actual three paid malformed replies. Exercise the product core -> role
// -> immutable store -> cold core path. No new Provider or Native operation.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {normalizeProviderJsonDocumentV1} from '../packages/secure-provider-runtime/provider-response-outcome-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {recoverRosterFailedProviderOutputV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const source=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const output=await fs.mkdtemp(root+'build/slice272-completed-output-e2-');
const report={checks:[],steps:[],providerCalls:0,nativeCalls:0,productionWrites:0,
  gateScope:'C paid syntax failure through product core, role and cold restore; no full Plan acceptance',liveReleaseGranted:false};
const bytes=await fs.readFile(source+'/workflow.json','utf8');
const getSource=ref=>fs.readFile(source+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
if(process.argv.includes('--completion-policy-only')){
  try{
    const reply=await getSource('e804d5ba384e98cbf3cc4e82d6214803806b80c9f779fbc8e64adca8bd3a86b0');
    const raw=reply.providerFailure.rawText;
    assert.equal(normalizeProviderJsonDocumentV1(raw).kind,'none','Unknown completion state must not enable the new suffix recovery');
    const normalized=normalizeProviderJsonDocumentV1(raw,{allowOuterContainerSuffix:true});
    assert.equal(normalized.kind,'outer_container_suffix_v1');
    const recovered=recoverRosterFailedProviderOutputV1(reply.providerFailure);
    assert.deepEqual(recovered.sanitizedOutput,JSON.parse(normalized.text));
    assert.equal(recoverRosterFailedProviderOutputV1({...reply.providerFailure,
      schema:'starcraft_tmg_roster_incomplete_provider_output_v1',eligibleForCompletedReplyRecovery:false}),null);
    report.checks.push('New suffix recovery requires explicit completed-output policy; completed roster adapter uses the same result; incomplete record stays ineligible');
    report.status='passed';
  }catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
  await fs.writeFile(output+'/result.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify({output,...report}));
}else{
try{
  let saved=JSON.parse(bytes);
  const id='final-review:r14:scoring_and_timing',work=saved.work.find(w=>w.id===id),calls=structuredClone(work.operationState.calls);
  const originalDraft=saved.draftRef,originalOtherWork=saved.work.filter(w=>w.id!==id).map(w=>({id:w.id,status:w.status,resultRef:w.resultRef}));
  const syntax=[];
  for(const call of calls.slice(1)){
    const reply=await getSource(call.replyRef),raw=reply.providerFailure.rawText;
    const result=normalizeProviderJsonDocumentV1(raw,{allowOuterContainerSuffix:true});
    assert.equal(result.kind,'outer_container_suffix_v1','Completed nested role output is repeatedly repurchased instead of decoded');
    assert(result.text.startsWith(raw));assert.equal(result.text.slice(raw.length),']}');
    assert.deepEqual(JSON.parse(result.text),JSON.parse(raw+']}'));
    syntax.push({requestRef:call.requestRef,replyRef:call.replyRef,normalization:result.evidence});
  }
  report.steps.push({step:1,label:'实际三份已付费输出，保留正文，只补根容器后缀',syntax});
  const refused=['{"checks":[{"publicReason":"unfinished',
    '{"checks":[{"checkId":"q1"},',
    '{"checks":[{"a":1 "b":2}]}',
    '{"checks":[{"a":1]]}'];
  for(const raw of refused)assert.throws(()=>JSON.parse(normalizeProviderJsonDocumentV1(raw,{allowOuterContainerSuffix:true}).text));
  const valid='{"checks":[],"publicReason":"brace } in scalar is not structure"}';
  assert.equal(normalizeProviderJsonDocumentV1(valid).text,valid);
  assert.deepEqual(JSON.parse(normalizeProviderJsonDocumentV1('{"checks":[{}',{allowOuterContainerSuffix:true}).text),{checks:[{}]});
  report.checks.push('All three actual failures normalize without scalar changes; incomplete strings/values and internal errors remain invalid; normalization adds no obligation fields');
  const artifacts=new Map();
  const store={load:async()=>structuredClone(saved),save:async value=>{saved=structuredClone(value);},
    get:async ref=>artifacts.has(ref)?structuredClone(artifacts.get(ref)):getSource(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,structuredClone(value));return ref;}};
  const make=async()=>{
    const role=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'e2-offline',
      deliberation:{deliberate(){report.providerCalls++;assert.fail('Live request forbidden');},retry(){report.providerCalls++;assert.fail('Provider retry forbidden');}},
      onRequest(){assert.fail('Saved reply must be consumed without preparing another paid turn');}});
    return createRosterDecisionWorkflowV1({store,execute:role});
  };
  let core=await make();
  await core.dispatch({type:'revalidate_role_reply',workId:id,reason:'E2 offline engineering: shared decoder now preserves the completed nested JSON body'});
  report.steps.push({step:2,label:'产品core对原件开启一次隔离重验；保留旧失败与费用，不发新请求',workId:id});
  const outcome=await core.dispatch({type:'run_ready',workIds:[id],concurrency:1});
  const state=await core.inspect(),after=state.work.find(w=>w.id===id);
  assert.equal(report.providerCalls,0);assert.equal(after.failure,null,JSON.stringify(outcome));
  assert.deepEqual(after.operationState.calls,calls,'A grammar repair cannot alter or repurchase any paid call');
  const result=await store.get(after.resultRef);
  assert(result.value.outputProjection.some(p=>p.rule==='completed_json_syntax_projection_v1'&&p.normalizationKind==='outer_container_suffix_v1'));
  assert.equal(state.draftRef,originalDraft);assert.equal(state.acceptanceGranted,false);
  assert.deepEqual(state.work.filter(w=>w.id!==id).map(w=>({id:w.id,status:w.status,resultRef:w.resultRef})),originalOtherWork);
  assert(after.failureHistory.some(h=>h.operationState.consecutiveCorrections===3));
  report.steps.push({step:3,label:'原回复经实际角色校验与持久化；不改军表/Plan，不关闭其他审核',
    status:after.status,resultRef:after.resultRef,projection:result.value.outputProjection,
    remainingCorrection:after.operationState.correction,checks:result.value.checks??null});
  report.checks.push('Product core consumes the bound saved reply without provider/native calls; old calls, 3 failures, draft and other jobs retained');
  core=await make();
  const cold=await core.inspect();assert.equal(cold.work.find(w=>w.id===id).resultRef,after.resultRef);
  assert.deepEqual(cold.work.find(w=>w.id===id).operationState.calls,calls);
  // Inspection does not resume an incomplete semantic decision or any sibling.
  assert.equal(cold.acceptanceGranted,false);
  report.steps.push({step:4,label:'冷重建core仍保留同一结果与原费用；未调用advance，未放行整个Plan'});
  assert.equal(await fs.readFile(source+'/workflow.json','utf8'),bytes);
  const originalReply=await getSource(calls.at(-1).replyRef);
  assert.equal(originalReply.failureCode,'ROSTER_WORKSPACE_OUTPUT_UNPARSEABLE');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(output+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({output,status:report.status,checks:report.checks,providerCalls:report.providerCalls,
  nativeCalls:report.nativeCalls,productionWrites:report.productionWrites,error:report.error}));
}
