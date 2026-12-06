import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifyRosterNativeFactsV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-native-root-e92-'),bytes=await fs.readFile(dir+'/workflow.json');
const original=JSON.parse(bytes),copy=structuredClone,memory=new Map();
let state=copy(original),stop=false;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
  put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const mark=async s=>{report.checks.push(s);await fs.writeFile(out+'/progress.json',JSON.stringify(report));console.log(s);};
try{
  const id='review-resolution:r24:combat_and_losses:method:df868c88d381eaf7';
  const work=original.work.find(w=>w.id===id),reply=await get(work.operationState.calls.at(-1).replyRef);
  const conclusion=reply.output.command.conclusion;
  const directory=state.evidence.map((e,i)=>({...e,number:i+1,
    validity:Object.entries(e.bindings??{}).every(([k,v])=>state.scope[k]===v)?'current':'stale'}));
  const lookup=n=>directory[n-1],lookupById=id=>directory.find(e=>e.id===id);
  const verify=(c=conclusion,extra={})=>verifyRosterNativeFactsV1({
    conclusion:c,required:true,lookup,lookupById,readArtifact:get,isRead:()=>true,currentScope:state.scope,...extra});
  const observed=await verify();
  assert.deepEqual(observed.errors,[],'Published whole /receipt selection must not fail child-only prefix check');
  assert.equal(observed.facts.length,2);
  for(const f of observed.facts){
    const source=await get(f.sourceResolution.sourceArtifactRef);
    assert.equal(f.sourceResolution.sourcePointer,'/receipt');
    assert.deepEqual(f.observedValue,source.receipt);
    assert.equal(f.valueAcquisition,'host_selected_source');assert.equal(f.questionCoverageApproved,false);
  }
  assert.ok((await verify(conclusion,{isRead:()=>false})).errors.every(e=>e.code==='evidence_not_read'));
  assert.ok((await verify(conclusion,{lookup:n=>({...lookup(n),validity:'stale'})})).errors.length);
  const originalNumbers=observed.facts.map(f=>f.sourceResolution.sourceEvidenceNumber);
  for(const pointer of ['','/request','/receipt_fake']){
    const bad=copy(conclusion);bad.evidenceNumbers.push(...originalNumbers);
    bad.nativeFacts=bad.nativeFacts.map((f,i)=>({...f,evidenceNumber:originalNumbers[i],pointer}));
    assert.ok((await verify(bad)).errors.length,'non-receipt pointer remains invalid: '+pointer);
  }
  const unknown=async ref=>{
    const v=copy(await get(ref));
    if(observed.facts.some(f=>f.sourceResolution.sourceArtifactRef===ref))v.receipt.resultStatus='unknown';
    return v;
  };
  assert.ok((await verify(conclusion,{readArtifact:unknown})).errors.some(e=>e.code==='native_fact_json_observation_unavailable'));
  await mark('实际根回执误拒已修；Host绑定完整原值，来源/读取/unknown/非receipt边界仍保留');
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e92-saved-reply',
    laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,
    deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider replay');}}});
  let run=await make();
  await run.revalidateRoleReply({workId:id,reason:'E92 engineering-only same paid response root Native receipt boundary repair; preserve calls, original values and unresolved parent scope.'});
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const after=state.work.find(w=>w.id===id);
  assert.equal(after.status,'evidence_ready',JSON.stringify({status:after.status,correction:after.operationState?.correction,failure:after.failure}));
  assert.deepEqual(after.operationState.calls,work.operationState.calls);
  assert.equal(after.operationState.verifiedNativeFacts.length,2);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  await mark('同Product复验原paid回复通过，原调用/费用保留；只证明来源值，未批准损耗推断或Plan');
  await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts');
  for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));
  state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));memory.clear();
  for(const file of await fs.readdir(out+'/artifacts'))memory.set(file.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+file,'utf8')));
  run=await make();
  const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===id),after);assert.equal(cold.draftRef,original.draftRef);
  await mark('保存冷恢复保留源值与paid历史，0模型/Native/原D写');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
await fs.writeFile(out+'/last-checkpoint.json',JSON.stringify(state));
console.log(JSON.stringify({directory:out,...report}));
