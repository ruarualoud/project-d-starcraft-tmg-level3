// Reproduce recovery of C's false completed check / D's stopped author.
// Same Product Run, in-memory checkpoint overlay, real source artifacts read-only.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {rosterStrategyOriginalResponseFormatV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const out=await fs.mkdtemp(root+'/build/slice272-cd-contract-recovery-e48-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const source=arm=>root+'/build/slice272-product-generation-v645-'+(arm==='C'?'4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2':'SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
async function prepare(arm){
  const directory=source(arm),bytes=await fs.readFile(directory+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();
  let state=copy(original),stop=false;const requests=[];
  const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(directory+'/artifacts/'+ref+'.json','utf8'));
  const store={load:async()=>copy(state),save:async value=>{state=copy(value);},get,
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native call');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e48-'+arm,
    laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('Unexpected Provider');}},
    shouldStopReadQuery:()=>stop,onRequest:request=>{requests.push(copy(request));stop=true;}});
  return {make,original,requests,get,state:()=>state,
    unchanged:async()=>assert.deepEqual(await fs.readFile(directory+'/workflow.json'),bytes)};
}
try{
  let run;
  if(!process.argv.includes('--D-only')){
  const c=await prepare('C');run=await c.make();
  const old=c.original.work.find(w=>w.id==='final-review:r16:component_choices:round3:check:1');
  const input={workId:old.id,expectedResultRef:old.resultRef,expectedRequestRef:old.operationState.calls.at(-1).requestRef,
    authorizationId:'e48-engineering-only',reason:'Explicit reported E45 false approval; new extractor contract, preserve old round and all paid evidence.'};
  assert.equal(typeof run.recheckInventoryClaims,'function','Completed false inventory check has no safe contract-recheck transition');
  await assert.rejects(()=>run.recheckInventoryClaims({...input,expectedResultRef:'wrong-result'}));
  const result=await run.recheckInventoryClaims(input),state=c.state();
  assert.deepEqual(state.work.find(w=>w.id===old.id),old);
  const child=state.work.find(w=>w.id===result.workId),parent=state.work.find(w=>w.id===old.atomicReviewParentId);
  assert.equal(child.reviewRound,3);assert.equal(child.operationState.correctionLimit,1);
  assert.equal(parent.inputs.atomicResult1.id,child.id);
  assert.equal(parent.inputs.atomicReviewAggregate.value.members[1].workId,child.id);
  assert.equal(parent.status,'waiting_dependency');assert.equal(state.draftRef,c.original.draftRef);
  for(const sibling of c.original.work.filter(w=>w.atomicReviewParentId===parent.id&&w.id!==old.id))
    assert.deepEqual(state.work.find(w=>w.id===sibling.id),sibling);
  const count=state.work.length;assert.equal((await run.recheckInventoryClaims(input)).alreadyScheduled,true);
  assert.equal(c.state().work.length,count);
  report.checks.push('C 原子切换单一父依赖，原第三轮/旧原件/兄弟保持，漂移拒绝、重复幂等');
  run=await c.make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:child.id});
  const request=c.requests.at(-1);assert.equal(request.roleCommunication.workId,child.id);
  assert.ok(request.inventoryVerificationState);assert.ok(request.promptNodes.some(n=>n.kind==='inventory_claim_extraction'));
  await fs.writeFile(out+'/C-request.json',JSON.stringify(request));await c.unchanged();
  report.checks.push('C 原停点迁移后冷恢复进入同Product提取请求，0真实调用');
  }
  const d=await prepare('D');run=await d.make();
  const target=d.original.work.findLast(w=>w.failure?.code==='ROSTER_WORKFLOW_ROLE_CORRECTION_NOT_CONVERGED');
  await run.resumeRoleCorrection({workId:target.id,reason:'E47 engineering-only proof-scope repair; one additional invalid result, old calls retained.'});
  assert.deepEqual(d.state().work.find(w=>w.id===target.id).operationState.calls,target.operationState.calls);
  run=await d.make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
  const dr=d.requests.at(-1);assert.equal(dr.roleCommunication.workId,target.id);
  await fs.writeFile(out+'/D-request.json',JSON.stringify(dr));
  const canonical=rosterStrategyOriginalResponseFormatV1(dr);
  assert.deepEqual(canonical.schema.properties.decisions.items.properties.nextInvestigation.anyOf[0].properties.proofContract.properties.version.enum,[2]);
  assert.equal(dr.promptNodes.find(n=>n.kind==='investigation_capability_contract')?.spatialScopeVersion,1);
  await d.unchanged();
  report.checks.push('D 原停止工作/原旧回复通过现有恢复入口收到 v2 范围合同，冷恢复无丢失，无新任务绕过计数');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
