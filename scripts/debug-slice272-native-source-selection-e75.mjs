// Concrete E75: D copied an incomplete 91KiB menu into a model-owned expected value.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {verifyRosterNativeFactsV1} from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone,source=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-native-source-selection-e75-'),resume=process.argv[2]??null,bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();
let state=resume?JSON.parse(await fs.readFile(resume+'/after-read-checkpoint.json')):copy(original),stop=false,mode='read',captured;
const id='review-resolution:r24:map_and_arrival:method:7ecee55db6041226',number=1780,fetchedPointer='/receipt/actionSpace',pointer='/receipt/actionSpace/actionAvailability';
const report={status:'running',checks:[],injectedReplies:0,providerCalls:0,nativeCalls:0,productionWrites:0};
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile((resume&&await fs.stat(resume+'/artifacts/'+ref+'.json').catch(()=>null)?resume:source)+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref}};
const selected={kind:'source_value',evidenceNumber:number,pointer,purpose:'ENGINEERING FIXTURE: bind exact delivered successor actionAvailability, not the whole fetched actionSpace or derived display.'};
const conclusion={status:'answered',answer:'ENGINEERING FIXTURE: select the delivered successor actionAvailability field as an observation; no control, scoring or whole-Plan approval.',evidenceNumbers:[number],nativeFacts:[selected],conditions:['Only this existing conditional branch. Independent source/coverage review remains required.'],hypothesisAssessments:[]};
try{
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef),deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native/Builder')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e75-source-selection',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r)},onReply:()=>{stop=true},deliberation:{deliberate:async r=>{
  report.injectedReplies++;const output={publicReason:'ENGINEERING FIXTURE: source-owned value, not invented model data.',unresolvedQuestions:[],command:mode==='read'?{kind:'read',reads:[{evidenceNumber:number,pointer:fetchedPointer}],catalogueQueries:[]}:{kind:'conclude',conclusion:copy(conclusion)}};
  return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef}};
 }}});
 let run=await make();
 if(!resume){await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});const after=state.work.find(w=>w.id===id);assert.equal(after.status,'needs_model_choice');assert.ok(after.operationState.reads.some(r=>r.evidenceId===state.evidence[number-1].id&&r.pointer===fetchedPointer),'actual product source fetch missing');await fs.writeFile(out+'/after-read-checkpoint.json',JSON.stringify(state));report.checks.push('同Product已取得原件actionSpace；正文送达必须另验，未执行Native');}
 else report.reusedPassedEvidence={directory:resume,notRerun:['actual source fetch; not a complete-parent delivery grant']};
 mode='conclude';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 const after=state.work.find(w=>w.id===id);assert.equal(after.status,'evidence_ready',JSON.stringify({status:after.status,correction:after.operationState.correction,failure:after.failure}));
 const result=await get(after.resultRef),observed=after.operationState.verifiedNativeFacts;assert.equal(observed.length,1);assert.equal(observed[0].valueAcquisition,'host_selected_source');
 const view=await get(state.evidence[number-1].artifactRef),origin=state.evidence.find(e=>e.id===view.evidenceId),raw=await get(origin.artifactRef);const body=raw.kind==='tool_receipt'?raw.value:raw;assert.deepEqual(observed[0].observedValue,body.receipt.actionSpace.actionAvailability);const delivered=captured.promptNodes.find(n=>n.kind==='exact_read_results').groups.flatMap(g=>g.children.map(c=>({...g.common,...c})));assert.ok(delivered.some(r=>r.evidenceNumber===number&&r.pointer===pointer&&r.status==='read'));assert.ok(!delivered.some(r=>r.evidenceNumber===number&&r.pointer===fetchedPointer));assert.equal(observed[0].questionCoverageApproved,false);
 assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);assert.ok(captured.promptNodes.some(n=>n.nativeFactSelectionVersion===1));assert.ok(JSON.stringify(captured.responseFormat.schema).includes('source_value'));
 report.checks.push('同Product来源选择→原值绑定→结果保存，不复制模型数组，不自动覆盖问题或批准Plan');
 const saved=copy(after);run=await make();assert.deepEqual((await run.inspect()).work.find(w=>w.id===id),saved);report.checks.push('冷恢复保留精确原件绑定、原失败/费用/草案');
 const directory=state.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings??{}).every(([k,v])=>state.scope[k]===v)?'current':'stale'})),lookup=n=>directory[n-1];
 const verify=(c=conclusion,extra={})=>verifyRosterNativeFactsV1({conclusion:c,required:true,lookup,lookupById:id=>directory.find(e=>e.id===id),readArtifact:get,isRead:()=>true,currentScope:state.scope,...extra});
 const wrong=copy(conclusion);wrong.nativeFacts=[{evidenceNumber:number,pointer,expectedValueJson:'{}',purpose:'ENGINEERING WRONG ASSERTION'}];assert.ok((await verify(wrong)).errors.some(e=>e.code==='native_fact_value_mismatch'));
 const mixed=copy(conclusion);mixed.nativeFacts[0].expectedValueJson='{}';assert.ok((await verify(mixed)).errors.length);
 assert.ok((await verify(conclusion,{isRead:()=>false})).errors.some(e=>e.code==='evidence_not_read'));
 assert.ok((await verify(conclusion,{lookup:n=>({...lookup(n),validity:'stale'})})).errors.length);
 const display=copy(conclusion);display.nativeFacts[0].pointer='/actionEligibility/actions';assert.ok((await verify(display)).errors.some(e=>e.code==='native_fact_receipt_view_metadata'));
 const missing=copy(conclusion);missing.nativeFacts[0].evidenceNumber=999999;assert.ok((await verify(missing)).errors.length);
 const unknown=async ref=>{const a=copy(await get(ref));if(ref===origin.artifactRef)(a.kind==='tool_receipt'?a.value:a).receipt.actionSpace.actionAvailability={status:'unknown'};return a;};assert.ok((await verify(conclusion,{readArtifact:unknown})).errors.some(e=>e.code==='native_fact_json_observation_unavailable'));
 report.checks.push('错误断言/混用模式/未读/过期/展示层/缺来源/unknown七类均拒绝');
 report.status='passed';await fs.writeFile(out+'/role-result.json',JSON.stringify(result));
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.mkdir(out+'/artifacts',{recursive:true});for(const [ref,value]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
