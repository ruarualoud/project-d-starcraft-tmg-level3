// Concrete DS41/42 regression: prose selected a scene, inspect({}) read root.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',source=base+'/workspace/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[3]??await fs.mkdtemp(root+'/build/slice272-inspect-scene-e166-');
const report=process.argv[3]?await read(out+'/result.json'):{status:'running',out,checks:[],realProviderCalls:0,nativeInspections:0,injectedCalls:0};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async s=>{report.checks.push(s);await save();console.log(s);};
let product,secure,run,stop=true,captured,expected;
try{
 const live=await read(base+'/report.json');assert.equal(live.status,'closed');
 const turn=live.turns.find(t=>t.index===41),saved=await read(source+'/artifacts/'+turn.after.lastCall.requestRef+'.json');
 const reply=(await read(source+'/artifacts/'+turn.after.lastCall.replyRef+'.json')).output;
 const raw={...saved,responseFormat:saved.strategyRepairState.originalResponseFormat,promptNodes:saved.promptNodes.filter(n=>n.kind!=='experiment_operation_command')};delete raw.strategyRepairState;
 const fresh=prepareRosterExperimentOperationCommandV1(raw);
 if(!report.checks.length){
 assert(projectRosterExperimentOperationCommandV1({request:fresh,output:reply}).errors.length,'DS41 inspect({}) must require an explicit scene selection in the new contract');
 assert.equal(process.argv[2],'green','RED unexpectedly passed');
 assert.deepEqual(projectRosterExperimentOperationCommandV1({request:saved,output:reply}).errors,[],'Saved paid v1.5 request retains original meaning');
 function wire(req){const n=req.promptNodes.find(n=>n.savedSceneChoiceVersion===2),scene=n.savedSceneChoices.find(s=>s.stateRef.stateHash.startsWith('f7334fce'));assert(scene);expected=scene.stateRef;
 const r=structuredClone(reply);r.publicReason='OFFLINE E166: explicitly inspect the saved branch; no strategic verdict.';
 r.command.workOrders[0].steps[0]={...r.command.workOrders[0].steps[0],kind:'scene_inspection',sceneSource:{kind:'saved_scene',sceneId:scene.sceneId}};return r;}
 const good=wire(fresh),mapped=projectRosterExperimentOperationCommandV1({request:fresh,output:good});assert.deepEqual(mapped.errors,[]);
 assert.deepEqual(JSON.parse(mapped.output.workOrders[0].steps[0].argumentsJson).stateRef,expected);
 for(const mutation of [s=>s.sceneSource.sceneId='invented',s=>s.argumentsJson=JSON.stringify({base:{kind:'source'}}),s=>s.bindings.push({argumentPointer:'/stateRef',fromStepId:'',fromEvidenceNumber:0,resultPointer:'/stateRef'})]){
 const bad=structuredClone(good);mutation(bad.command.workOrders[0].steps[0]);assert(projectRosterExperimentOperationCommandV1({request:fresh,output:bad}).errors.length);}
 const explicitRoot=structuredClone(good);explicitRoot.command.workOrders[0].steps[0].sceneSource={kind:'authored_arguments'};
 assert.equal(projectRosterExperimentOperationCommandV1({request:fresh,output:explicitRoot}).output.workOrders[0].steps[0].argumentsJson,'{}');
 await fs.writeFile(out+'/expected-state-ref.json',JSON.stringify(expected));await mark('actual-request-required-choice-legacy-and-conflict-boundaries');
 // A labelled compile-error injection uses the actual retained inspect order.
 const editorRaw=structuredClone(raw),assignment=editorRaw.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assignment.inputs.task.value={failedOrder:projectRosterExperimentOperationCommandV1({request:saved,output:reply}).output.workOrders[0],error:{code:'OFFLINE_E166_SOURCE_REQUIRED',dispatchOutcome:'not_dispatched'}};
 editorRaw.promptNodes=editorRaw.promptNodes.filter(n=>n.kind!=='evidence_delivery_handoff');
 const editor=prepareRosterWorkOrderEditCommandV1(editorRaw);assert(editor);const node=editor.promptNodes.find(n=>n.kind==='work_order_edit_command');
 const e=projectRosterWorkOrderEditCommandV1({request:editor,output:{publicReason:'OFFLINE scene-only edit retains the observed method.',command:{kind:'select_saved_scene',sceneStepId:node.retainedOrder.steps[0].stepId,sceneId:node.savedSceneChoices.find(s=>s.stateRef.stateHash===expected.stateHash).sceneId}}});
 assert.deepEqual(e.errors,[]);assert.deepEqual(JSON.parse(e.output.workOrders[0].steps[0].argumentsJson).stateRef,expected);
 assert.deepEqual(e.output.workOrders[0].steps[0].guards,node.retainedOrder.steps[0].guards);await mark('retained-inspect-editor-same-source-selection');
 }
 expected=await read(out+'/expected-state-ref.json');
 const originalHash=hash(await fs.readFile(source+'/workflow.json')),workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
 await fs.mkdir(isolated+'/artifacts',{recursive:true});const names=(await fs.readdir(source+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
 for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n)));
 await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 }
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const target=turn.workId+':offline-e166';
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e166-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
 readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
 createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
 createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e166'}),close:async()=>{},send:async()=>{
 assert(report.injectedCalls<2,'Only labelled selection and normal confirmation');
 const output=structuredClone(reply);const n=captured.promptNodes.find(n=>n.savedSceneChoiceVersion===2);assert(n);
 const scene=n.savedSceneChoices.find(s=>s.stateRef.stateHash===expected.stateHash);assert(scene);
 output.publicReason='OFFLINE E166 explicit saved-scene menu read; no combat measurement or strategy approval.';
 output.command.workOrders[0].steps[0]={...output.command.workOrders[0].steps[0],kind:'scene_inspection',sceneSource:{kind:'saved_scene',sceneId:scene.sceneId}};
 await fs.writeFile(out+'/step-'+report.injectedCalls+'-request.json',JSON.stringify(captured));await fs.writeFile(out+'/step-'+report.injectedCalls+'-reply.json',JSON.stringify(output));report.injectedCalls++;
 return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
 }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r},onReply:()=>{stop=true},onTool:()=>{report.nativeInspections++;stop=true}});}
 const advance=async focus=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:focus});}finally{stop=true;}return run.inspect();};
 await open();let state=await run.inspect();
 if(!state.work.some(w=>w.id===target)){
 const actual=state.work.find(w=>w.id===turn.workId);assert(actual);const fixture=Object.fromEntries(['role','bindings','repairOf','repairGeneration','inputs'].map(k=>[k,structuredClone(actual[k])]));
 await run.enqueue([{...fixture,id:target}]); // Isolated, explicitly labelled regression injection; original work/counters retained.
 }
 if(!report.checks.includes('same-product-inspect-compiled-source-and-parent')){
 state=await advance(target);let work=state.work.find(w=>w.id===target),result=work.resultRef?await run.readArtifact(work.resultRef):null;
 if(result?.value?.status==='evidence_reads_pending_recheck'){state=await advance(target);work=state.work.find(w=>w.id===target);result=await run.readArtifact(work.resultRef);}
 await fs.writeFile(out+'/compiled-result.json',JSON.stringify(result));await fs.writeFile(out+'/compiled-work.json',JSON.stringify(work));
 assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));assert.equal(result.value.failedWorkOrders.length,0,JSON.stringify(result.value.failedWorkOrders));
 const tool=state.work.find(w=>w.id.startsWith(target+':order')&&w.role==='roster_workflow_tool');assert(tool);assert.equal(tool.inputs.request.value.operation,'inspect');
 assert.deepEqual(tool.inputs.request.value.args.stateRef,expected);await fs.writeFile(out+'/tool-id.json',JSON.stringify(tool.id));
 assert(state.work.some(w=>w.id.startsWith(target+':order')&&w.role==='roster_workflow_fact_summary'&&w.status==='waiting_dependency'));
 await mark('same-product-inspect-compiled-source-and-parent');
 }
 const toolId=await read(out+'/tool-id.json');
 if(!report.checks.includes('native-inspect-selected-scene-and-parent-delivery')){
 state=await advance(toolId);const tool=state.work.find(w=>w.id===toolId),result=await run.readArtifact(tool.resultRef);await fs.writeFile(out+'/native-inspect-result.json',JSON.stringify(result));
 assert.equal(tool.status,'evidence_ready',JSON.stringify(tool.failure));assert.deepEqual(result.value.stateRef,expected);
 assert.equal(result.value.submittedArguments.stateRef.stateHash,expected.stateHash);
 const summary=state.work.find(w=>w.id.startsWith(target+':order')&&w.role==='roster_workflow_fact_summary');assert.equal(summary.status,'ready');
 report.toolId=toolId;report.summaryId=summary.id;await mark('native-inspect-selected-scene-and-parent-delivery');
 }
 const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 for(const workId of [target,report.toolId,report.summaryId])assert.deepEqual(cold.work.find(w=>w.id===workId),before.work.find(w=>w.id===workId));
 assert.equal(cold.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 await mark('cold-recovery-retains-same-scene-and-original-production');report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();await fs.writeFile(root+'/build/e166-current.json',JSON.stringify({out,pid:process.pid,status:report.status},null,2));console.log(JSON.stringify(report));}
