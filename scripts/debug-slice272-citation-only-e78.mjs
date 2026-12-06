// Concrete C b713b443: only reason and citation numbers changed, but a new value review remained eligible.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map(),out=await fs.mkdtemp(root+'build/slice272-citation-only-e78-');let state=copy(original),stop=false,captured;
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0},id='product:strategy-hypothesis:v1:ee1d04857658b4815c06:decision-value:4f31379b21971395e0e2:decision';
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref}};
try{
 const prior=copy(state.work.find(w=>w.id===id)),call=prior.operationState.calls.at(-1),request=await get(call.requestRef),result=await get(prior.resultRef),contract=request.promptNodes.find(n=>n.kind==='comparison_redesign_contract'),draft=await get(state.draftRef);
 const decision={...result.value.decisions[0],workflowBlocker:null,comparisonClosureRequest:null};
 assert.ok(rosterComparisonRedesignErrorsV1({contract,decision,plan:draft.plan}).some(e=>e.code==='comparison_rejected_subject_unchanged'),'Citation-only actual reply must not commission another value review');
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef),deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e78-citation-only',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true},deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('No Provider')}}});
 let run=await make();await run.revalidateRoleReply({workId:id,reason:'OFFLINE E78 confirmed citation-only recovery; no model or original mutation'});
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 const repaired=state.work.find(w=>w.id===id);assert.equal(repaired.status,'needs_model_choice',JSON.stringify(repaired.failure));
 assert.ok(repaired.operationState.correction.errors.some(e=>e.code==='comparison_rejected_subject_unchanged'));
 assert.deepEqual(repaired.operationState.calls,prior.operationState.calls);
 assert.equal(repaired.comparisonProgressHistory.at(-1).resultRef,prior.resultRef);
 assert.equal(repaired.comparisonProgressHistory.at(-1).draftOutcomeRef,prior.draftOutcomeRef);
 assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 report.checks.push('原paid引用编号变化精确拒绝；同Product零调用重检→当前作者纠错，旧结果/retain回执/账不改');
 // Reconstruct the actual next request, then stop before Provider.
 stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});assert.equal(captured.roleCommunication.workId,id);
 assert.ok(JSON.stringify(captured.promptNodes).includes('comparison_rejected_subject_unchanged'));
 const saved=copy(state.work.find(w=>w.id===id));run=await make();assert.deepEqual((await run.inspect()).work.find(w=>w.id===id),saved);
 assert.ok(!state.work.some(w=>w.comparisonValueAuthorWorkId===id));
 for(const old of original.work.filter(w=>w.comparisonValueReviewCycleId))assert.deepEqual(state.work.find(w=>w.id===old.id),old);
 report.checks.push('实际新纠错请求/保存/冷恢复，无新价值审、旧四审及原授权不清零');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,code:e.code,stack:e.stack?.split(String.fromCharCode(10)).slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const [ref,value]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
