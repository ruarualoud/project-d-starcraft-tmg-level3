// Concrete E74: C source-only correction has exact deferred wholeDraft, but coordinator ignores it.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone,source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',out=await fs.mkdtemp(root+'/build/slice272-deferred-author-context-e74-');
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();let state=copy(original),stop=false,captured;
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref}};
try{
 const draft=await get(state.draftRef),cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
 const bound=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:get});
 assert.ok(bound,'C saved current author decision is invisible to coordinator after exact wholeDraft deferral');
 assert.equal(bound.authorWorkId,cycle.id+':question:decision');assert.equal(bound.authorReplyRef,'557618630b30abe7e38989b0cf1165e4781077ac212ad116088ec3613dd63539');
 const author=state.work.find(w=>w.id===bound.authorWorkId),result=await get(author.resultRef);assert.deepEqual(bound.request,result.value.decisions[0].comparisonDesignRequest);
 report.checks.push('当前局部修复保留的同源比较授权可解析；不改原提案/Plan/旧账');
 const req=await get(bound.authorRequestRef),assignment=req.promptNodes.find(n=>n.kind==='workflow_role_assignment'),deferred=assignment.inputs.wholeDraft,entry=req.roleCommunication.evidenceNumbers.find(e=>e.number===deferred.evidenceNumber),background=await get(entry.artifactRef);
 for(const kind of ['wrong_scope','wrong_work','missing_pointer','stale_plan']){
   const broken=copy(background),a=broken.promptNodes.find(n=>n.kind==='workflow_role_assignment');
   if(kind==='wrong_scope')a.scope.army='other-army';if(kind==='wrong_work')a.workId='other-author';if(kind==='missing_pointer')delete a.inputs.wholeDraft;if(kind==='stale_plan')a.inputs.wholeDraft.value.plan.planHash='stale-plan';
   const reader=ref=>ref===entry.artifactRef?Promise.resolve(copy(broken)):get(ref);
   assert.equal(await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:reader}),null,kind);
 }
 report.checks.push('错作者/作用域/指针/旧Plan注入不能用于比较授权');
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native/Builder')},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e74-deferred',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true},deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('Unexpected Provider')}}});
 let run=await make();const progress=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});assert.equal(progress.scheduled.length,1,JSON.stringify(progress));
 report.scheduled=progress.scheduled;await fs.writeFile(out+'/queued-checkpoint.json',JSON.stringify(state));
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:progress.scheduled[0]});assert.equal(captured?.roleCommunication?.workId,progress.scheduled[0]);
 assert.ok(JSON.stringify(captured.promptNodes).includes(bound.authorResultRef),'actual next role retains exact current author result');assert.equal(state.draftRef,original.draftRef);
 await fs.writeFile(out+'/after-request-checkpoint.json',JSON.stringify(state));const saved=copy(state.work.find(w=>w.id===progress.scheduled[0]));run=await make();assert.deepEqual((await run.inspect()).work.find(w=>w.id===progress.scheduled[0]),saved);
 report.checks.push('同Product协调器→正式Run后继入队→实际请求→保存/冷恢复；无模型或策略自动批准');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const [ref,value]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
