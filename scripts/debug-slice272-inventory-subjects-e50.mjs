// Concrete C r17 false contradiction: a two-squad quote expanded to all Marines.
// Inject only extraction parameters; no Provider, Rules, Plan or production write.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterInventoryClaimsV1} from '../packages/roster-strategist/roster-inventory-claims-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const out=await fs.mkdtemp(root+'/build/slice272-inventory-subjects-e50-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedCalls:0};
const readOriginal=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const request=await readOriginal('96ebc4aabb56a30a3d2b3326ffb59f91b284b666ae580070dfd994bf55fa5489');
const reply=await readOriginal('08097180f71ca7cdf667c40f2432633e0d53659a2fd32d27e1d83d2536ca4411');
try{
  const bad=projectRosterInventoryClaimsV1({request,output:reply.output});
  assert.ok(bad.errors.some(e=>e.code==='inventory_explicit_subject_required'),
    'Two specified squads must not silently become ALL units of that type');
  assert.equal(bad.verification,null,'Invalid referent must return to extraction, not accuse the Plan');
  assert.ok(bad.errors.some(e=>e.code==='inventory_empty_set_operator'),
    'Empty excludes_all is vacuously true, not proof of no upgrades');
  report.checks.push('实际已付费错误提取被退回参数纠错，不再输出假库存矛盾；空集合否定不能蒙混过关');

  const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();let state=copy(original),stop=false,mode='revalidate';
  const get=async ref=>memory.has(ref)?copy(memory.get(ref)):readOriginal(ref);
  const store={load:async()=>copy(state),save:async value=>{state=copy(value);},get,put:async value=>{
    const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native call');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),
    readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  let captured;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e50-subject-binding',laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,
    onRequest:q=>{captured=copy(q);if(mode==='capture')stop=true;},
    deliberation:{deliberate:async q=>{
      assert.equal(mode,'inject');report.injectedCalls++;
      const output=copy(reply.output),oldSubjects=request.inventoryVerificationState.subjects;
      output.claims=output.claims.flatMap(claim=>{
        const subject=oldSubjects.find(s=>s.handle===claim.subject);
        const members=subject.kind==='all_units_of_type'
          ?claim.quote.startsWith('one small and one large Marine squad')?['unit5','unit6']:subject.members:[claim.subject];
        // Fixture has exact saved prose; it is not a production text heuristic.
        return members.map(subject=>({...claim,subject,
          operator:claim.field==='upgrades'&&claim.expectedValueJson==='[]'?'equals':claim.operator}));
      });
      assert.ok(output.claims.some(c=>c.subject==='unit5'));
      return {output,receipt:{sessionId:q.sessionId,roundKind:q.roundKind,roundIndex:q.roundIndex,contextHash:q.contextHash,
        outputHash:hash(output),outputContractRef:q.responseFormat.outputContractRef,injectedEngineeringFixture:true}};
    }}});
  let run=await make();const id='final-review:r17:component_choices:check:1',target=state.work.find(w=>w.id===id);
  const oldCalls=copy(target.operationState.calls),oldResult=target.resultRef;
  await run.reinterpretInventoryClaims({workId:id,expectedResultRef:oldResult,
    expectedReplyRef:target.operationState.calls.at(-1).replyRef,reason:'E50 engineering: saved ambiguous group binding must return to extractor'});
  run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const returned=state.work.find(w=>w.id===id);
  assert.equal(returned.status,'needs_model_choice');assert.ok(returned.operationState.correction);
  assert.deepEqual(returned.operationState.calls,oldCalls);assert.equal(state.draftRef,original.draftRef);
  report.checks.push('同产品冷恢复重解释→参数纠错，不创建作者、不改Plan、不增加模型调用');
  mode='capture';run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  assert.ok(captured);await fs.writeFile(out+'/correction-request.json',JSON.stringify(captured));
  const node=captured.promptNodes.find(n=>n.kind==='inventory_claim_extraction');
  assert.ok(node.subjects.every(s=>s.kind!=='all_units_of_type'));
  assert.ok(node.repair.errors.some(e=>e.code==='inventory_explicit_subject_required'));
  assert.ok(!JSON.stringify(captured.promptNodes).includes('"values":'),'Host inventory values remain local');
  report.checks.push('实际下一提取请求只给具名主体，保留原句与拒绝原因，数值比较仍由Host执行');
  mode='inject';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const after=state.work.find(w=>w.id===id),result=await get(after.resultRef);
  await fs.writeFile(out+'/corrected-result.json',JSON.stringify(result,null,2));
  assert.equal(after.status,'evidence_ready');assert.equal(result.value.checks[0].verdict,'supported');
  assert.equal(result.value.inventoryVerification.comparisonVersion,3);
  assert.equal(after.operationState.calls.length,oldCalls.length+1);assert.deepEqual(after.operationState.calls.slice(0,-1),oldCalls);
  assert.equal(state.draftRef,original.draftRef);assert.equal(report.injectedCalls,1);
  const validOutput=(await get(after.operationState.calls.at(-1).replyRef)).output;
  const falseNone=copy(captured);falseNone.inventoryVerificationState.values.unit0.upgrades=[{upgradeName:request.inventoryVerificationState.upgrades[0].name}];
  assert.ok(projectRosterInventoryClaimsV1({request:falseNone,output:validOutput}).verification.comparisons.some(c=>c.unitInstanceId==='player1-branch-1a15f2f25a04'&&c.status==='contradiction'));
  const falseCount=copy(validOutput);falseCount.claims.find(c=>c.subject==='unit5'&&c.field==='startingModels').expectedValueJson='9';
  assert.ok(projectRosterInventoryClaimsV1({request:captured,output:falseCount}).verification.comparisons.some(c=>c.actual===6&&c.expected===9&&c.status==='contradiction'));
  assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);await make();
  report.checks.push('注入明确单位修正后同产品核对完成/冷恢复，假空升级与9对6仍拒绝；原生产字节和旧付费记录不变');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
