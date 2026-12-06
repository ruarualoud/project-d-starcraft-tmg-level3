import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash}from'node:crypto';
import{verifyRosterNativeFactsV1,refreshRosterNativeFactNavigationV1,projectRosterDiagnosticFeedbackRecoveryV1}from'../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
import{createRosterDecisionWorkspaceRunV1}from'../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import{hashStarcraftTmgContract as hash}from'../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=new URL('../',import.meta.url).pathname,source=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const id='review-resolution:r24:plan_continuity:method:d9cb9dc7f0128c02',paidRef='a785a7924df9c9c1c433a6551dc97bbf31d6bdbd24b50157bc6537d0c855d5f8',copy=structuredClone;
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-missing-fact-path-e105-'),memory=new Map();
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedReplies:0};report.status='running';delete report.error;let state,captured,bytes;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const save=async()=>{if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,value]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));};const mark=async name=>{report.checks.push(name);await save();console.log(name)};
try{
 bytes=await fs.readFile(source+'/workflow.json');const original=JSON.parse(bytes),paid=await get(paidRef);state=process.argv[2]?JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')):copy(original);
 if(process.argv[2])for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 const directory=original.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings??{}).every(([k,v])=>original.scope[k]===v)?'current':'stale'}));
 const lookup=n=>directory[n-1],lookupById=id=>directory.find(e=>e.id===id),conclusion=paid.output.command.conclusion;
 const check=async(selected,read=()=>false)=>verifyRosterNativeFactsV1({conclusion:selected,lookup,lookupById,readArtifact:get,isRead:read,currentScope:original.scope});
 if(!report.checks.includes('missing-path-before-delivery-and-negative-boundaries')){
  const probe=copy(conclusion);probe.nativeFacts=[probe.nativeFacts[0]];const result=await check(probe);
  assert.equal(result.errors[0]?.code,'native_fact_json_observation_unavailable','A nonexistent receipt path is falsely reported as unread');assert.equal(result.facts.length,0);assert.equal(result.errors[0].sourceNavigation.kind,'native_fact_missing_path');
  assert.ok(result.errors[0].sourceNavigation.pathNavigation.availableKeys.includes('disabledActions'));
  const actual=copy(probe);actual.nativeFacts[0].pointer='/receipt/actionSpace/finiteActions';assert.equal((await check(actual)).errors[0]?.code,'evidence_not_read');assert.equal((await check(actual,()=>true)).errors.length,0);
  const fabricated=copy(actual);fabricated.nativeFacts[0]={...fabricated.nativeFacts[0],kind:'assert_value',expectedValueJson:'[]'};assert.equal((await check(fabricated,()=>true)).errors[0]?.code,'native_fact_value_mismatch');
  const missing=copy(probe);missing.nativeFacts[0].evidenceNumber=1967;missing.evidenceNumbers.push(1967);assert.equal((await check(missing)).errors[0]?.code,'native_fact_json_observation_unavailable');
  const old=original.work.find(w=>w.id===id),call=old.operationState.calls.findLast(c=>c.replyRef===old.operationState.correction.originalReplyRef),request=await get(call.requestRef),reply=await get(call.replyRef);
  const recover=await projectRosterDiagnosticFeedbackRecoveryV1({state:original,work:old,request,reply,readArtifact:get});assert.equal(recover?.repairKind,'native_missing_path_feedback');assert.equal(recover.additionalInvalidResultLimit,1);
  const delivered=copy(request);delivered.promptNodes.push({kind:'local_contract_feedback',errors:result.errors});assert.equal(await projectRosterDiagnosticFeedbackRecoveryV1({state:original,work:old,request:delivered,reply,readArtifact:get}),null);
  await mark('missing-path-before-delivery-and-negative-boundaries');
 }
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async value=>{state=copy(value)},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};let stop=false,mode='capture';
 const corrected=copy(paid.output);corrected.command.conclusion.nativeFacts[0].pointer='/receipt/actionSpace/finiteActions';
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e105-missing-path',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(mode==='capture')stop=true;},onReply:()=>{stop=true},deliberation:{deliberate:async r=>{assert.equal(mode,'inject');report.injectedReplies++;return {output:copy(corrected),receipt:{providerKind:'offline_synthetic_pointer_correction',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(corrected),outputContractRef:r.responseFormat.outputContractRef}};}}});let run=await make();
 if(!report.checks.includes('product-recovery-current-diagnostic-and-exact-read')){
  await run.resumeRoleCorrection({workId:id,reason:'E105 isolated concrete missing-path diagnostic gate; one additional result, retain history'});await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
  const errors=captured.promptNodes.find(n=>n.kind==='local_contract_feedback').errors;assert.ok(errors.some(e=>e.code==='native_fact_json_observation_unavailable'&&e.sourceNavigation?.kind==='native_fact_missing_path'));assert.equal(state.work.find(w=>w.id===id).operationState.calls.length,original.work.find(w=>w.id===id).operationState.calls.length);
  mode='inject';stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});const w=state.work.find(w=>w.id===id),r=await get(w.resultRef);assert.equal(r.value.status,'evidence_reads_pending_recheck',JSON.stringify(r.value));assert.ok(w.operationState.reads.some(r=>r.pointer==='/receipt/actionSpace/finiteActions'));assert.equal(state.draftRef,original.draftRef);await mark('product-recovery-current-diagnostic-and-exact-read');
 }
 if(!report.checks.includes('cold-confirmation-original-records-and-no-approval')){
  state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();mode='inject';stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});const w=state.work.find(w=>w.id===id),r=await get(w.resultRef);assert.equal(w.status,'evidence_ready',JSON.stringify(r.value));assert.ok(w.operationState.verifiedNativeFacts.some(f=>f.pointer==='/receipt/actionSpace/finiteActions'));assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);assert.equal(report.injectedReplies,2);assert.deepEqual(await get(paidRef),paid);await mark('cold-confirmation-original-records-and-no-approval');
 }
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,7)};process.exitCode=1;}if(bytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({directory:out,...report}));
