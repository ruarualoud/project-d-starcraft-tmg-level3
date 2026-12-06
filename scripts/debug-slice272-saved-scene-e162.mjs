// Reproduce the real E158 source-binding failure; no live Provider or Native.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const out=await fs.mkdtemp(root+'/build/slice272-saved-scene-e162-');
const result={mode:process.argv[2],status:'running',out,checks:[],realProviderCalls:0,nativeCalls:0};
const hash=b=>createHash('sha256').update(b).digest('hex');
let product,secure,run,captured,stop=true,injected=0;
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify({...result,injectedCalls:injected},null,2));
const mark=async name=>{result.checks.push(name);await save();console.log(name);};
try{
 const turn=(await read(base+'/report.json')).turns.find(t=>t.index===10);
 const saved=await read(base+'/workspace/decision-workflows/'+id+'/artifacts/'+turn.after.lastCall.requestRef+'.json');
 const request=saved.value??saved;
 const raw={...request,responseFormat:request.strategyRepairState.originalResponseFormat,
  promptNodes:request.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};
 delete raw.strategyRepairState;
 const prepared=prepareRosterWorkOrderEditCommandV1(raw);
 assert(prepared,'Actual retained failed method must use its original editor');
 const node=prepared.promptNodes.find(n=>n.kind==='work_order_edit_command');
 assert(node.savedSceneChoices?.length,'Saved scene identities must have selectable Host-owned handles instead of requiring a guessed evidence number');
 assert.equal(result.mode,'green','RED unexpectedly passed');
 function chooseStep(step,req){
  const command=req.promptNodes.find(n=>n.savedSceneChoiceVersion===1);
  const selected=command.savedSceneChoices.find(c=>c.staticGeometryRepairParent);
  assert(selected,'Use the actual retained failed Native branch, never a synthetic scene');
  const args=JSON.parse(step.argumentsJson);delete args.stateRef;delete args.base;delete args.contextRef;
  return {...structuredClone(step),kind:'spatial_query',sceneSource:{kind:'saved_scene',sceneId:selected.sceneId},argumentsJson:JSON.stringify(args),
   bindings:step.bindings.filter(b=>!['/stateRef','/base','/contextRef'].some(p=>b.argumentPointer===p||b.argumentPointer?.startsWith(p+'/')))};
 }
 function patchFor(req){
  const variant=req.responseFormat.schema.properties.command.anyOf.find(v=>v.properties.kind.enum.includes('patch'));
  const fields=Object.fromEntries(Object.keys(variant.properties).map(k=>[k,['reads','catalogueQueries'].includes(k)?[]:null]));
  const original=req.strategyRepairState.preparation?.order??req.strategyRepairState.failedOrder;
  return {publicReason:'Offline labelled choice of the actual failed Native branch, with unchanged query regions. Host resolves only its exact state reference.',command:{...fields,kind:'patch',stepEdits:{upsert:original.steps.map(step=>({step:chooseStep(step,req),beforeStepId:null})),remove:[]}}};
 }
 const wire=patchFor(prepared),projected=projectRosterWorkOrderEditCommandV1({request:prepared,output:wire});
 assert.deepEqual(projected.errors,[]);
 const expected=node.savedSceneChoices.find(c=>c.staticGeometryRepairParent).stateRef;
 assert.deepEqual(JSON.parse(projected.output.workOrders[0].steps[0].argumentsJson).stateRef,expected);
 assert(!('sceneSource' in projected.output.workOrders[0].steps[0]));
 const bad=structuredClone(wire);bad.command.stepEdits.upsert[0].step.sceneSource.sceneId='invented';
 assert(projectRosterWorkOrderEditCommandV1({request:prepared,output:bad}).errors.length);
 const conflict=structuredClone(wire);conflict.command.stepEdits.upsert[0].step.bindings.push({argumentPointer:'/stateRef',fromStepId:'',fromEvidenceNumber:0,resultPointer:'/stateRef'});
 assert.equal(projectRosterWorkOrderEditCommandV1({request:prepared,output:conflict}).errors[0].code,'saved_scene_source_conflict');
 const oldReply=await read(base+'/workspace/decision-workflows/'+id+'/artifacts/'+turn.after.lastCall.replyRef+'.json');
 assert.deepEqual(projectRosterWorkOrderEditCommandV1({request,output:(oldReply.value??oldReply).output}).errors,[],'Saved paid editor contract retains its old projection');
 await mark('editor-selected-scene-boundaries-and-legacy-request');
 const methodTurn=(await read(base+'/report.json')).turns.find(t=>t.index===8);
 const methodSaved=await read(base+'/workspace/decision-workflows/'+id+'/artifacts/'+methodTurn.after.lastCall.requestRef+'.json');
 const methodRequest=methodSaved.value??methodSaved;
 const methodRaw={...methodRequest,responseFormat:methodRequest.strategyRepairState.originalResponseFormat,promptNodes:methodRequest.promptNodes.filter(n=>n.kind!=='experiment_operation_command')};delete methodRaw.strategyRepairState;
 const method=prepareRosterExperimentOperationCommandV1(methodRaw);
 const methodReply=await read(base+'/workspace/decision-workflows/'+id+'/artifacts/'+methodTurn.after.lastCall.replyRef+'.json');
 const methodWire=structuredClone((methodReply.value??methodReply).output);
 for(const order of methodWire.command.workOrders)order.steps=order.steps.map(step=>chooseStep(step,method));
 const mp=projectRosterExperimentOperationCommandV1({request:method,output:methodWire});assert.deepEqual(mp.errors,[]);
 assert.deepEqual(JSON.parse(mp.output.workOrders[0].steps[0].argumentsJson).stateRef,expected);
 await mark('method-selected-scene-projection');
 const source=base+'/workspace/decision-workflows/'+id;
 const original=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/'+id;
 const sourceHash=hash(await fs.readFile(source+'/workflow.json')),originalHash=hash(await fs.readFile(original+'/workflow.json'));
 const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
 await fs.mkdir(isolated+'/artifacts',{recursive:true});
 const names=(await fs.readdir(source+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
 for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n)));
 await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
 await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 const report=await read(base+'/report.json');
 const target=report.current.focus.find(w=>w.id.endsWith('current-scene:input-repair:order-repair0:order-repair0')&&w.status==='ready')?.id;
 assert(target,'Use the actual unstarted failed-binding repair child');
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e162-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e162'}),close:async()=>{},send:async()=>{
   assert(injected<2,'At most patch and normal source confirmation');
   const output=injected===0?patchFor(captured):{publicReason:'Offline explicit confirmation after saved immutable source delivery.',command:{kind:'confirm'}};
   await fs.writeFile(out+'/step-'+injected+'-request.json',JSON.stringify(captured));await fs.writeFile(out+'/step-'+injected+'-reply.json',JSON.stringify(output));injected++;
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r},onReply:()=>{stop=true},onTool:()=>{result.nativeCalls++;assert.fail('No Native execution authorized');}});}
 await open();stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});stop=true;
 let state=await run.inspect(),work=state.work.find(w=>w.id===target),artifact=await run.readArtifact(work.resultRef);
 await fs.writeFile(out+'/first-work.json',JSON.stringify(work));await fs.writeFile(out+'/first-result.json',JSON.stringify(artifact));
 if(artifact.value.status==='evidence_reads_pending_recheck'){
  assert.equal(work.operationState.correction,null);await product.closeDecisionWorkflows();product=null;await open();
  stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});stop=true;
  state=await run.inspect();work=state.work.find(w=>w.id===target);artifact=await run.readArtifact(work.resultRef);
 }
 await fs.writeFile(out+'/final-work.json',JSON.stringify(work));await fs.writeFile(out+'/final-result.json',JSON.stringify(artifact));
 assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));
 assert.equal(artifact.value.failedWorkOrders.length,0,JSON.stringify(artifact.value.failedWorkOrders.map(f=>f.error)));
 const jobs=state.work.filter(w=>w.id.startsWith(target+':order')&&w.id!==target);
 const tools=jobs.filter(w=>w.role==='roster_workflow_tool');assert.equal(tools.length,1);
 assert.equal(tools[0].inputs.request.value.comparisonBinding.stage,'prerequisite');
 assert(jobs.some(w=>w.role==='roster_workflow_fact_summary'&&w.status==='waiting_dependency'));
 await mark('same-product-compiled-and-parent-queue-preserved');
 await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 assert.deepEqual(cold.work.filter(w=>w.id.startsWith(target+':order')&&w.id!==target),jobs);
 assert.equal(cold.draftRef,state.draftRef);assert.equal(cold.events.length,state.events.length);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),sourceHash);assert.equal(hash(await fs.readFile(original+'/workflow.json')),originalHash);
 await mark('cold-recovery-without-source-or-original-writes');result.status='passed';
}catch(error){result.status='failed';result.failure={code:error.code??null,message:error.message};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();await fs.writeFile(root+'/build/e162-current.json',JSON.stringify({out,pid:process.pid},null,2));console.log(JSON.stringify({...result,injectedCalls:injected}));}
