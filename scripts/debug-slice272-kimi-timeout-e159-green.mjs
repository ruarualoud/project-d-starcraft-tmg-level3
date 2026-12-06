import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {isExplicitlyRecoverableProviderDispatchV1,isExplicitlyRecoverableProviderFailureV1} from '../packages/secure-provider-runtime/provider-dispatch-recovery-v1.mjs';
import {createKimiCodeShadowDeliberationV1} from '../packages/roster-planning-workspace/kimi-code-shadow-deliberation-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-provider-convergence-e158-zB9Dje/kimi';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',source=base+'/workspace/decision-workflows/'+id;
const old=JSON.parse(await fs.readFile(base+'/report.json')),turn=old.turns[0],failure=turn.after.failure,dispatch=failure.providerDispatch,workId=turn.workId;
const out=await fs.mkdtemp(root+'/build/slice272-kimi-timeout-e159-'),workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const report={out,status:'running',checks:[],realProviderCalls:0,nativeCalls:0,injectedAcpTimeouts:0,originalWrites:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
await fs.writeFile(root+'/build/e159-current.json',JSON.stringify({out,phase:'green',pid:process.pid},null,2));
let adapter,product,run;
try{
 assert(isExplicitlyRecoverableProviderDispatchV1(dispatch));assert(isExplicitlyRecoverableProviderFailureV1(failure));
 for(const change of [{failure:'KIMI_SHADOW_INCOMPLETE_OR_TOOL_USE'},{failure:'KIMI_ACP_TIMEOUT:session/new'},
  {providerKind:'another_provider'},{costStatus:'known'}]){
  const d={...dispatch,...change};assert.equal(isExplicitlyRecoverableProviderDispatchV1(d),false);
  assert.equal(isExplicitlyRecoverableProviderFailureV1({...failure,providerDispatch:d}),false);
 }
 await mark('actual-legacy-timeout-classified-with-content-and-identity-exclusions');
 const executable=out+'/fake-kimi';
 await fs.writeFile(executable,'#!'+process.execPath+'\nawait import('+JSON.stringify(new URL('../scripts/fixture-slice272-kimi-acp-e152.mjs',import.meta.url).href)+');\n',{mode:0o755});
 await fs.writeFile(out+'/fake-timeout','intentional offline timeout');
 const request=await read(source+'/artifacts/'+turn.after.pending.requestRef+'.json'),events=[];
 adapter=await createKimiCodeShadowDeliberationV1({directory:out+'/acp',instructions:'Offline transport test. No model or external tools.',executable,maxCalls:1,timeoutMs:20});
 const worker=await adapter.factory.createForRun({sessionId:request.sessionId,runKind:'teach-framework',planHash:'unplanned',onEvent:e=>events.push(e)});
 await assert.rejects(worker.deliberate(request),{code:'ROSTER_WORKSPACE_AMBIGUOUS_DISPATCH_STOP'});
 const produced=events.filter(e=>e.type==='provider_dispatch').at(-1).dispatch;
 assert.equal(produced.status,'ambiguous');assert.equal(produced.costStatus,'unknown');
 assert.equal(produced.transportFailure.completeResponseReceived,false);
 assert(isExplicitlyRecoverableProviderDispatchV1(produced));report.injectedAcpTimeouts=1;
 await fs.writeFile(out+'/new-source-dispatch.json',JSON.stringify(produced,null,2));
 await adapter.close();adapter=null;
 await mark('actual-kimi-adapter-offline-acp-timeout-emits-shared-ambiguous-state');
 const original=await fs.readFile(source+'/workflow.json');
 const state=JSON.parse(original),before=state.work.find(w=>w.id===workId),beforeCalls=before.operationState.calls;
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 async function links(from,to,re){await fs.mkdir(to,{recursive:true});const names=(await fs.readdir(from)).filter(n=>re.test(n));for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(from+'/'+n,to+'/'+n)));}
 await links(source+'/artifacts',isolated+'/artifacts',/^[a-f0-9]{64}\.json$/);
 await links(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources',/^[a-f0-9]{64}\.json\.gz$/);
 await fs.writeFile(isolated+'/workflow.json',original);
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes});
  run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput});};
 await open();
 const command={workId,dispatch,allowUnknownCharge:true,authorizationId:'e159-offline-explicit-recovery',
  providerHandoff:{providerKind:'kimi_code_cli_acp_shadow',modelVersion:'k3'},reason:'Offline product gate only; no Provider dispatch or counter reset.'};
 await assert.rejects(run.retryProviderDispatch({...command,dispatch:{...dispatch,contextHash:'wrong-context'}}));
 const accepted=await run.retryProviderDispatch(command);await fs.writeFile(out+'/recovery-result.json',JSON.stringify(accepted,null,2));
 let after=(await run.inspect()).work.find(w=>w.id===workId);
 assert.deepEqual(after.operationState.pending,before.operationState.pending);
 assert.deepEqual(after.operationState.calls,beforeCalls);
 assert.equal(after.operationState.retryProviderDispatch.requestId,dispatch.requestId);
 assert(after.failureHistory.some(h=>h.failure.code===failure.code));
 await fs.writeFile(out+'/recovered-work.json',JSON.stringify(after,null,2));
 await mark('same-product-exact-recovery-preserves-pending-history-and-counters');
 await product.closeDecisionWorkflows();product=null;await open();
 const cold=(await run.inspect()).work.find(w=>w.id===workId);
 assert.deepEqual(cold,after);assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(original));
 await mark('cold-product-recovery-identical-original-kimi-workflow-unchanged');report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message.slice(0,8000)};process.exitCode=1;}
finally{await adapter?.close();await product?.closeDecisionWorkflows();await save();console.log(JSON.stringify(report));}
