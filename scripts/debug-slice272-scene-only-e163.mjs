// Concrete E162 turn12: a parent-only repair retyped and corrupted query JSON.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {replaceRosterStepSceneV1} from '../packages/roster-strategist/roster-saved-scene-choice-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const out=await fs.mkdtemp(root+'/build/slice272-scene-only-e163-');
const report={mode:process.argv[2],status:'running',out,checks:[],realProviderCalls:0,nativeCalls:0};
const hash=b=>createHash('sha256').update(b).digest('hex');
let product,secure,run,captured,stop=true,calls=0;
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify({...report,injectedCalls:calls},null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const turn=(await read(base+'/report.json')).turns.find(t=>t.index===12);
 const request=await read(base+'/workspace/decision-workflows/'+id+'/artifacts/'+turn.after.lastCall.requestRef+'.json');
 const reply=await read(base+'/workspace/decision-workflows/'+id+'/artifacts/'+turn.after.lastCall.replyRef+'.json');
 assert.throws(()=>JSON.parse(reply.output.command.stepEdits.upsert[0].step.argumentsJson));
 const raw={...request,responseFormat:request.strategyRepairState.originalResponseFormat,promptNodes:request.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};delete raw.strategyRepairState;
 const prepared=prepareRosterWorkOrderEditCommandV1(raw);
 const choices=prepared.responseFormat.schema.properties.command.anyOf;
 assert(choices.some(c=>c.properties.kind.enum.includes('select_saved_scene')),'A source-only repair must not require retyping unchanged query JSON');
 assert.equal(report.mode,'green','RED unexpectedly passed');
 function select(req){
  const n=req.promptNodes.find(n=>n.kind==='work_order_edit_command');
  const scene=n.savedSceneChoices.find(s=>s.staticGeometryRepairParent);assert(scene);
  return {publicReason:'Offline explicit parent-only selection. Retain all original query parameters; do not repair or replay the last malformed rewrite.',command:{kind:'select_saved_scene',sceneStepId:n.sceneEditableSteps[0].stepId,sceneId:scene.sceneId}};
 }
 const wire=select(prepared),mapped=projectRosterWorkOrderEditCommandV1({request:prepared,output:wire});assert.deepEqual(mapped.errors,[]);
 const retained=prepared.strategyRepairState.preparation?.order??prepared.strategyRepairState.failedOrder;
 const old=retained.steps.find(s=>s.stepId===wire.command.sceneStepId),changed=mapped.output.workOrders[0].steps.find(s=>s.stepId===old.stepId);
 const stripSource=s=>{const a=JSON.parse(s.argumentsJson);for(const k of ['stateRef','contextRef','base'])delete a[k];return a;};
 assert.deepEqual(stripSource(changed),stripSource(old));
 assert.deepEqual(changed.guards,old.guards);assert.equal(changed.publicReason,old.publicReason);
 assert.deepEqual(mapped.output.workOrders[0].steps.map(s=>s.stepId),retained.steps.map(s=>s.stepId));
 assert.equal(mapped.output.workOrders[0].completionStepId,retained.completionStepId);
 const sceneNode=prepared.promptNodes.find(n=>n.kind==='work_order_edit_command');
 assert.deepEqual(JSON.parse(changed.argumentsJson).stateRef,sceneNode.savedSceneChoices.find(s=>s.sceneId===wire.command.sceneId).stateRef);
 for(const bad of [{...wire.command,sceneStepId:'invented'},{...wire.command,sceneId:null},{...wire.command,sceneId:'invented'}])assert(projectRosterWorkOrderEditCommandV1({request:prepared,output:{...wire,command:bad}}).errors.length);
 const corrupt=structuredClone(retained);corrupt.steps.find(s=>s.stepId===old.stepId).argumentsJson='{broken';
 assert.equal(replaceRosterStepSceneV1({order:corrupt,stepId:old.stepId,sceneId:wire.command.sceneId,choices:sceneNode.savedSceneChoices}).errors[0].code,'retained_spatial_step_unavailable');
 assert(projectRosterWorkOrderEditCommandV1({request,output:wire}).errors.length,'Old paid contract cannot accept a new command');
 await mark('source-only-selection-preserves-parameters-and-rejects-invalid-or-legacy-use');
 const source=base+'/workspace/decision-workflows/'+id,original=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/'+id;
 const sourceHash=hash(await fs.readFile(source+'/workflow.json')),originalHash=hash(await fs.readFile(original+'/workflow.json'));
 const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
 await fs.mkdir(isolated+'/artifacts',{recursive:true});
 const names=(await fs.readdir(source+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
 for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n)));
 await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const target=turn.workId;
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e163-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e163'}),close:async()=>{},send:async()=>{
   assert(calls<2,'Only initial selection and optional normal confirmation');
   const output=calls===0?select(captured):{publicReason:'Offline confirmation of the exact retained source-only proposal.',command:{kind:'confirm'}};
   await fs.writeFile(out+'/step-'+calls+'-request.json',JSON.stringify(captured));await fs.writeFile(out+'/step-'+calls+'-reply.json',JSON.stringify(output));calls++;
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r},onReply:()=>{stop=true},onTool:()=>{report.nativeCalls++;assert.fail('No Native call authorized');}});}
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
 const tool=jobs.filter(w=>w.role==='roster_workflow_tool');assert.equal(tool.length,1);
 assert.equal(tool[0].inputs.request.value.comparisonBinding.stage,'prerequisite');assert(jobs.some(w=>w.role==='roster_workflow_fact_summary'&&w.status==='waiting_dependency'));
 await mark('same-product-repair-compiled-and-parent-queue-preserved');
 await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 assert.deepEqual(cold.work.filter(w=>w.id.startsWith(target+':order')&&w.id!==target),jobs);assert.equal(cold.draftRef,state.draftRef);assert.equal(cold.events.length,state.events.length);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),sourceHash);assert.equal(hash(await fs.readFile(original+'/workflow.json')),originalHash);
 await mark('cold-recovery-and-original-unchanged');report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code??null,message:e.message};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();await fs.writeFile(root+'/build/e163-current.json',JSON.stringify({out,pid:process.pid},null,2));console.log(JSON.stringify({...report,injectedCalls:calls}));}
