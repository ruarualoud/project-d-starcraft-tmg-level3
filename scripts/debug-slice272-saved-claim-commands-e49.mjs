// Two concrete E48 paid outputs: unit/roster model-count spelling and omitted
// inactive command field. Reuse immutable replies through the product pipeline.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectRosterInventoryClaimsV1} from '../packages/roster-strategist/roster-inventory-claims-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dirs={C:root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',
  D:root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3'};
const out=await fs.mkdtemp(root+'/build/slice272-saved-claim-commands-e49-');
const report={status:'running',checks:[],failures:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const get=(arm,ref)=>fs.readFile(dirs[arm]+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const cq=await get('C','05d828c9b0a8d6554297a101ab49ba0fbe34c90176d5be06691f41a058a44ce1'),cr=await get('C','eb9abf762b969094c5600a2a7aec3a978a1360618ff32de3c488edfb86891000');
const dq=await get('D','253266758feb66b9cd1e1701484ddec20689cf4d2c472491ba730eb7e9683cfb'),dr=await get('D','0a6243cb84ca03b39e88ba7a1b4af7587734a562cdd759dfa7a678c723f92f54');
try{
  if(!process.argv.includes('--product-only')){
  const c=projectRosterInventoryClaimsV1({request:cq,output:cr.output});
  const count=c.verification?.comparisons.find(v=>v.unitInstanceId==='player1-marine-1'&&v.field==='startingModelCount');
  if(count?.status!=='contradiction'||count.actual!==6||count.expected!==9)report.failures.push('C 已知单单位模型数误判数据缺失');
  const d=projectRosterStrategyRepairOutputV1({request:dq,output:dr.output});
  if(d.errors.length)report.failures.push({D:'authorize_inquiry无关null字段导致已付费回复不可用',errors:d.errors});
  assert.equal(report.failures.length,0);
  report.checks.push('保存的 C 9模型主张被判6/9矛盾；D明示查询命令无需补写无关null');
  const noAuthorization=copy(dr.output);delete noAuthorization.inquiryAuthorization;
  assert.ok(projectRosterStrategyRepairOutputV1({request:dq,output:noAuthorization}).errors.length);
  const badReplacement=copy(dr.output);badReplacement.replacementDecision={};
  assert.ok(projectRosterStrategyRepairOutputV1({request:dq,output:badReplacement}).errors.length);
  const missing=copy(cq);delete missing.inventoryVerificationState.values.unit5.startingModels;
  assert.ok(projectRosterInventoryClaimsV1({request:missing,output:cr.output}).verification.comparisons.some(v=>v.field==='startingModelCount'&&v.status==='unavailable'));
  report.checks.push('不补真实必需授权，不丢非空冲突命令，缺原生数值仍未知');
  }
  for(const arm of ['C','D']){
    const bytes=await fs.readFile(dirs[arm]+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();let state=copy(original);
    const read=async ref=>memory.has(ref)?copy(memory.get(ref)):get(arm,ref);
    const store={load:async()=>copy(state),save:async value=>{state=copy(value);},get:read,put:async value=>{
      const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
    const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
    const participants=await read(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
    const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native');},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
    const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),
      readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
      restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
    const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e49-'+arm,laboratory,
      builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('Paid reply must not be sent again');}}});
    let run=await make();const target=arm==='C'?state.work.find(w=>w.id.endsWith(':inventory-extraction:v1')):
      state.work.findLast(w=>w.failure?.code==='ROSTER_WORKFLOW_ROLE_CORRECTION_NOT_CONVERGED');
    const beforeCalls=copy(target.operationState.calls),beforeResult=target.resultRef;
    if(arm==='C')await run.reinterpretInventoryClaims({workId:target.id,expectedResultRef:target.resultRef,
      expectedReplyRef:target.operationState.calls.at(-1).replyRef,reason:'E49 engineering-only model count field interpretation, no new extraction'});
    else await run.revalidateRoleReply({workId:target.id,reason:'E49 inactive-field projection of exact paid inquiry command; no new Provider'});
    run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
    const after=state.work.find(w=>w.id===target.id),result=after.resultRef?await read(after.resultRef):null;
    await fs.writeFile(out+'/'+arm+'-step.json',JSON.stringify({work:after,result},null,2));
    assert.equal(after.status,'evidence_ready',arm+' exact saved reply must complete the product role');
    assert.deepEqual(after.operationState.calls,beforeCalls);assert.equal(state.draftRef,original.draftRef);
    if(arm==='C'){assert.notEqual(after.resultRef,beforeResult);assert.equal(result.value.checks[0].requiredData.length,0);}
    else {assert.equal(result.value.decisions[0].disposition,'investigate');assert.ok(result.value.decisions[0].nextInvestigation.proofContract.obligations[0].spatialScope);}
    assert.deepEqual(await fs.readFile(dirs[arm]+'/workflow.json'),bytes);
    report.checks.push(arm+' 原已付费回复经冷恢复同Product解释完成，原调用/草案/生产字节不变');
  }
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
