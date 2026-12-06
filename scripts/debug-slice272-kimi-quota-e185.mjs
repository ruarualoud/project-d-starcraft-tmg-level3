import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createKimiCodeShadowDeliberationV1} from '../packages/roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
import {projectRosterProviderInstructionsV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {isExplicitlyRecoverableProviderFailureV1,isExplicitlyRecoverableProviderDispatchV1} from '../packages/secure-provider-runtime/provider-dispatch-recovery-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-provider-convergence-e158-zB9Dje/kimi',id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',out=process.argv[2],workspace=out+'/workspace',source=base+'/workspace/decision-workflows/'+id,dir=workspace+'/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');let product,adapter,run;
const report={status:'running',out,checks:[],realProviderCalls:0,nativeCalls:0,injectedCalls:0};const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)),mark=async s=>{report.checks.push(s);await save();console.log(s);};
try{
const bytes=await fs.readFile(source+'/workflow.json'),state=JSON.parse(bytes),works=state.work.filter(w=>w.failure?.code==='ROSTER_WORKSPACE_KIMI_TURN_FAILED'),work=works.find(w=>w.id.endsWith(':order0:summary')),workId=work.id,dispatch=work.failure.providerDispatch,request=await read(source+'/artifacts/'+work.operationState.pending.requestRef+'.json');
assert.equal(works.length,2);report.originalHash=hash(bytes);report.workId=workId;
assert(isExplicitlyRecoverableProviderFailureV1(work.failure));assert(isExplicitlyRecoverableProviderDispatchV1(dispatch));
for(const change of [{providerKind:'other'},{failure:'KIMI_SHADOW_INCOMPLETE_OR_TOOL_USE'},{failure:'ROSTER_WORKSPACE_OUTPUT_UNPARSEABLE'},{failure:'ROSTER_WORKSPACE_KIMI_TURN_FAILED:permission_denied'}])assert.equal(isExplicitlyRecoverableProviderDispatchV1({...dispatch,...change}),false);
await mark('exact saved Kimi API failure recoverable by explicit consent; content/permission/foreign provider excluded');
async function linkDir(a,b){await fs.mkdir(b,{recursive:true});const names=await fs.readdir(a);for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(a+'/'+n,b+'/'+n)));}
await linkDir(source+'/artifacts',dir+'/artifacts');await fs.writeFile(dir+'/workflow.json',bytes);
await linkDir(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');await fs.mkdir(workspace+'/decision-product-journeys/'+id,{recursive:true});await fs.writeFile(workspace+'/decision-product-journeys/'+id+'/journey.json',JSON.stringify(job));
const open=factory=>createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,...(factory?{deliberationFactory:factory}:{})});
product=await open();const recovered=await product.handle({method:'POST',pathname:prefix+'/workflows/'+id+'/recover-provider',body:{allowUnknownCharge:true,authorizationId:'e185-offline-exact-quota-recovery'}});
assert.equal(recovered.response.ok,true,JSON.stringify(recovered.response));
run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput});const resumed=await run.inspect(),current=resumed.work.find(w=>w.id===workId),retry=current.operationState.retryProviderDispatch;
assert.equal(retry.requestId,dispatch.requestId);assert.equal(retry.explicitSingleRetry,true);assert.equal(retry.providerHandoff,undefined);
for(const w of works){const a=resumed.work.find(x=>x.id===w.id);assert.deepEqual(a.operationState.pending,w.operationState.pending);assert.deepEqual(a.operationState.calls,w.operationState.calls);assert.equal(a.failureHistory.at(-1).dispatch.costStatus,'unknown');}
await mark('actual Product HTTP recovery authorizes two exact pending requests; original fees and counters retained');
await product.closeDecisionWorkflows();product=null;
const executable=out+'/fake-kimi';await fs.writeFile(executable,'#!'+process.execPath+'\n'+await fs.readFile(root+'/scripts/fixture-slice272-kimi-acp-e152.mjs','utf8'),{mode:0o700});
await fs.writeFile(out+'/fake-output.json',JSON.stringify({action:'read',publicReason:'Offline injected read of saved local comparison only.',reads:[{evidenceNumber:2848,pointer:''}],findings:[]}));
adapter=await createKimiCodeShadowDeliberationV1({directory:out+'/acp',executable,maxCalls:1,timeoutMs:10000,instructions:projectRosterProviderInstructionsV1({request,runKind:'teach-framework'})});
const wrong=await adapter.factory.createForRun({sessionId:id,runKind:'teach-framework',planHash:'unplanned',retryDispatch:{...retry,requestBodyHash:'wrong-body'}});
await assert.rejects(wrong.deliberate(request),/KIMI_PROVIDER_HANDOFF_INVALID/);assert.equal(adapter.metadata().logicalCalls,0);
const events=[];let stop=false;product=await open(adapter.factory);run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,onRequest:actual=>assert.deepEqual(actual,request),onReply:()=>{stop=true},shouldStopReadQuery:()=>stop,onEvent:e=>events.push(e),onTool(){report.nativeCalls++;throw Error('NO_NATIVE')}});
const advanced=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});report.advanced=advanced.ran.map(w=>({id:w.id,status:w.status,failure:w.failure?.code}));
const after=await run.inspect(),a=after.work.find(w=>w.id===workId);await fs.writeFile(out+'/after-summary.json',JSON.stringify({status:a.status,failure:a.failure,resultRef:a.resultRef},null,2));
assert.equal(a.status,'needs_model_choice',JSON.stringify(a.failure));assert.equal(a.operationState.pending,null);assert.deepEqual(a.operationState.calls.slice(0,-1),work.operationState.calls);assert.equal(a.operationState.calls.length,work.operationState.calls.length+1);
const completed=events.filter(e=>e.type==='provider_dispatch').at(-1).dispatch;
assert.equal(completed.status,'completed');assert.equal(completed.retryOfRequestId,dispatch.requestId);assert.equal(completed.requestBodyHash,dispatch.requestBodyHash);assert.equal(completed.providerRetry.wireBodyPreserved,true);assert.equal(completed.providerRetry.originalCostStatus,'unknown');assert.equal(adapter.metadata().logicalCalls,1);report.injectedCalls=1;
await mark('real Kimi adapter with injected ACP retries identical wire once; Product delivers saved evidence with no Native/model call');
const stable={resultRef:a.resultRef,calls:a.operationState.calls,pending:a.operationState.pending,draftRef:after.draftRef};await fs.writeFile(out+'/cold-checkpoint.json',JSON.stringify(stable));await product.closeDecisionWorkflows();product=null;await adapter.close();adapter=null;
product=await open();run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput});const cold=await run.inspect(),cw=cold.work.find(w=>w.id===workId);
assert.equal(cw.resultRef,stable.resultRef);assert.deepEqual(cw.operationState.calls,stable.calls);assert.equal(cold.draftRef,stable.draftRef);assert.equal(cw.failureHistory.at(-1).dispatch.costStatus,'unknown');assert.equal(hash(await fs.readFile(source+'/workflow.json')),report.originalHash);assert.equal(report.nativeCalls,0);await mark('cold Product preserves resumed result and unknown original charge; original D unchanged');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}finally{await product?.closeDecisionWorkflows();await adapter?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
