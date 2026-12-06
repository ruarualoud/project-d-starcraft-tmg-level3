// Actual C r18: card slot prose was treated as card startingSupply=1.
// Only isolated memory store and explicitly injected extraction; no live calls.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterInventoryClaimsV1} from '../packages/roster-strategist/roster-inventory-claims-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const out=await fs.mkdtemp(root+'/build/slice272-inventory-domains-e53-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedCalls:0};
const readOriginal=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const request=await readOriginal('f7eb75e9a6f110fa91b5af54ccc60af20a4bec9b87ecf27c9eac23a07f504fc6');
const reply=await readOriginal('aaa60db6ffd47a9bcce9c990e7b15f209b807d21a5dbbc4d38fb06cba2f1408f');
try{
  const bad=projectRosterInventoryClaimsV1({request,output:reply.output});
  assert.ok(bad.errors.some(e=>e.code==='inventory_subject_field'),
    'A card cannot have unit Supply; reject extraction instead of inventing a new necessary fact');
  assert.equal(bad.verification,null);
  const good=copy(reply.output);good.claims=good.claims.filter(c=>!(c.subject==='card0'&&c.field==='startingSupply'));
  assert.equal(projectRosterInventoryClaimsV1({request,output:good}).output.checks[0].verdict,'supported');
  for(const [subject,field]of [['roster','compositionKind'],['unit5','mineralBudget'],['card0','upgrades']]){
    const invalid=copy(good),source=good.claims.find(c=>c.passageId==='passage0');
    invalid.claims.push({...source,subject,field,expectedValueJson:field==='upgrades'?'[]':field==='compositionKind'?'"small"':'0'});
    assert.ok(projectRosterInventoryClaimsV1({request,output:invalid}).errors.some(e=>e.code==='inventory_subject_field'));
  }
  const missing=copy(request);delete missing.inventoryVerificationState.values.unit5.startingModels;
  assert.equal(projectRosterInventoryClaimsV1({request:missing,output:good}).output.checks[0].verdict,'needs_evidence');
  report.checks.push('实际卡牌人口误提取与三类跨域字段回提取器；真正缺失的合法字段仍要求证据');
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
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e53-field-domains',laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,
    onRequest:q=>{captured=copy(q);if(mode==='capture')stop=true;},
    deliberation:{deliberate:async q=>{assert.equal(mode,'inject');report.injectedCalls++;const output=copy(good);
      return {output,receipt:{sessionId:q.sessionId,roundKind:q.roundKind,roundIndex:q.roundIndex,contextHash:q.contextHash,
        outputHash:hash(output),outputContractRef:q.responseFormat.outputContractRef,injectedEngineeringFixture:true}};}}});
  let run=await make();const id='final-review:r18:component_choices:check:1',target=state.work.find(w=>w.id===id),oldCalls=copy(target.operationState.calls);
  await run.reinterpretInventoryClaims({workId:id,expectedResultRef:target.resultRef,
    expectedReplyRef:target.operationState.calls.at(-1).replyRef,reason:'E53 exact paid wrong-domain extraction recovery'});
  run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  assert.equal(state.work.find(w=>w.id===id).status,'needs_model_choice');
  assert.deepEqual(state.work.find(w=>w.id===id).operationState.calls,oldCalls);
  mode='capture';run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const node=captured.promptNodes.find(n=>n.kind==='inventory_claim_extraction');
  assert.deepEqual(node.subjects.find(s=>s.handle==='card0').allowedFields,['vespeneGasCost']);
  assert.ok(node.repair.errors.some(e=>e.code==='inventory_subject_field'));
  assert.ok(!JSON.stringify(captured.promptNodes).includes('"values":'));
  await fs.writeFile(out+'/correction-request.json',JSON.stringify(captured));
  mode='inject';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const after=state.work.find(w=>w.id===id),result=await get(after.resultRef);
  assert.equal(after.status,'evidence_ready');assert.equal(result.value.checks[0].verdict,'supported');
  assert.equal(result.value.inventoryVerification.comparisonVersion,4);
  assert.equal(after.operationState.calls.length,oldCalls.length+1);assert.deepEqual(after.operationState.calls.slice(0,-1),oldCalls);
  assert.equal(state.draftRef,original.draftRef);assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);await make();
  await fs.writeFile(out+'/corrected-result.json',JSON.stringify(result,null,2));
  report.checks.push('同Product付费回复重解释→具名字段修复请求→一次注入→Host核对/冷恢复；旧原件/Plan/生产不变');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
