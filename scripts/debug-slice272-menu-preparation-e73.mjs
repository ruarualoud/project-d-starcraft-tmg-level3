// Concrete E73 regression: exact paid D work-order edit; zero Provider/Native/original writes.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {rosterWorkflowMenuPreparationIssuesV1} from '../packages/roster-strategist/roster-workflow-menu-preparation-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone,source=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'/build/slice272-menu-preparation-e73-'),bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),memory=new Map();const resumeDir=process.argv[2]??null;let state=resumeDir?JSON.parse(await fs.readFile(resumeDir+'/accepted-checkpoint.json','utf8')):copy(original),stop=false;
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile((resumeDir&&await fs.stat(resumeDir+'/artifacts/'+ref+'.json').catch(()=>null)?resumeDir:source)+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref}};
const id='review-resolution:r24:map_and_arrival:order-repair0:order-repair0',target=state.work.find(w=>w.id===id);
const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native/Builder')};
try{
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e73-menu',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onReply:()=>{stop=true},onTool:()=>{stop=true},deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('Unexpected Provider')}}});
 let after,result,order;
 if(!resumeDir){let run=await make();await run.revalidateRoleReply({workId:id,reason:'E73 concrete menu-preparation scheduling bug; exact saved reply; engineering copy only'});
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 after=state.work.find(w=>w.id===id);result=after.resultRef?await get(after.resultRef):null;
 await fs.writeFile(out+'/role-result.json',JSON.stringify(result));
 assert.equal(after.status,'evidence_ready',JSON.stringify({status:after.status,failure:after.failure,correction:after.operationState.correction}));
 assert.equal(result.value.failedWorkOrders?.length??0,0,JSON.stringify(result.value.failedWorkOrders));assert.equal(result.value.workOrders.length,1);
 order=result.value.workOrders[0];assert.deepEqual(order.steps.map(s=>s.stepId),['read-inspect-0100d6e0','deploy-marine-1','inspect-post-deploy']);assert.equal(order.completionStepId,'inspect-post-deploy');
 assert.equal(state.draftRef,original.draftRef);assert.equal(after.operationState.calls.length,target.operationState.calls.length);
 report.checks.push('原付费三步工作单经同Product重解释完整接受，无新调用/原文修改/Native执行');
 await fs.writeFile(out+'/accepted-checkpoint.json',JSON.stringify(state));
 run=await make();assert.deepEqual((await run.inspect()).work.find(w=>w.id===id),after);
 report.checks.push('同Product冷恢复保留三步、原完成点、旧调用与草案');
 }else{after=state.work.find(w=>w.id===id);result=await get(after.resultRef);order=result.value.workOrders[0];report.reusedPassedEvidence=resumeDir;report.notRerun=['saved-reply revalidation','persistence/cold recovery'];}
 const jobs=state.work.filter(w=>w.role==='roster_workflow_tool'&&w.id.startsWith(id+':order0:'));assert.equal(jobs.length,3,'product synchronization retains all tool steps');
 const menuIssue=target.operationState.choiceMenuReadRequirement.issues;
 const gate=jobs[1].inputs.request.value.modelChoiceSources;assert.equal(gate.length,1);assert.equal(jobs[1].inputs[gate[0].name].id,jobs[0].id);
 assert.ok(Object.values(jobs[2].inputs).some(i=>i.source==='work'&&i.id===jobs[1].id));
 assert.equal(rosterWorkflowMenuPreparationIssuesV1({orders:[{order,jobs}],issues:menuIssue}).length,0);
 const bypass=copy(jobs);delete bypass[1].inputs.request.value.modelChoiceSources;
 assert.ok(rosterWorkflowMenuPreparationIssuesV1({orders:[{order,jobs:bypass}],issues:menuIssue}).some(e=>e.stepIds.includes('deploy-marine-1')));
 assert.ok(rosterWorkflowMenuPreparationIssuesV1({orders:[{order:{...order,completionStepId:order.steps[0].stepId},jobs}],issues:menuIssue}).some(e=>e.earlyCompletion));
 const independent=copy(jobs[1]);independent.id+=':unbound';independent.inputs={request:copy(independent.inputs.request)};delete independent.inputs.request.value.modelChoiceSources;
 const extraOrder={...order,steps:[...order.steps,{...order.steps[1],stepId:'unbound'}]};
 assert.ok(rosterWorkflowMenuPreparationIssuesV1({orders:[{order:extraOrder,jobs:[...jobs,independent]}],issues:menuIssue}).some(e=>e.stepIds.includes('unbound')));
 const producerOnly={...order,steps:[order.steps[0]],completionStepId:''};assert.equal(rosterWorkflowMenuPreparationIssuesV1({orders:[{order:producerOnly,jobs:[jobs[0]]}],issues:menuIssue}).length,0);
 assert.ok(jobs.every(j=>!j.resultRef));report.checks.push('正式编译的菜单边/待选择动作/后续依赖均保留；绕开选择、独立动作、提前完成负例被拒；尚无工具执行');
 await fs.writeFile(out+'/compiled-jobs.json',JSON.stringify(jobs));
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const [ref,value]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(value));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
