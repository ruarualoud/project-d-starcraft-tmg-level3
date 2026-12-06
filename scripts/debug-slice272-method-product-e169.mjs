// Same-product regression: DS saved-scene selection or K3 authored candidate.
// Isolated data, recorded/injected provider replies, real existing Native ports.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3',lane=process.argv[2];
assert(['deepseek','kimi'].includes(lane));
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/'+lane,source=base+'/workspace/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[3]??await fs.mkdtemp(root+'/build/slice272-method-product-e169-'+lane+'-');
const report=process.argv[3]?await read(out+'/result.json'):{out,lane,status:'running',checks:[],realProviderCalls:0,injectedCalls:0,nativeQueries:0};
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true,captured;
try{
 const live=await read(base+'/report.json'),turn=live.turns.find(t=>t.index===(lane==='deepseek'?41:39));assert(turn);
 // K3's process died after the paid reply; its turn has no `after` snapshot.
 // Use the exact persisted/recovered originals, never invent a completed turn.
 const requestRef=lane==='kimi'?'6b05e6508ccdbe2e9740902dbf466905cf4e67c8233a9084ee4c397245cbb7cd':turn.after.lastCall.requestRef;
 const replyRef=lane==='kimi'?'76f9955731da3f189478b198221193833c85237892460802fb2640650c4b9ec3':turn.after.lastCall.replyRef;
 const saved=await read(source+'/artifacts/'+requestRef+'.json');assert.equal(saved.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,turn.workId);
 const reply=(await read(source+'/artifacts/'+replyRef+'.json')).output;
 const expected=lane==='deepseek'?await read(root+'/build/slice272-inspect-scene-e166-nAeX0w/expected-state-ref.json'):null;
 const operation=lane==='deepseek'?'inspect':'candidate_context';
 const originalHash=hash(await fs.readFile(source+'/workflow.json')),workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await fs.mkdir(isolated+'/artifacts',{recursive:true});
  const names=(await fs.readdir(source+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
  for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n)));
  await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
  for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 }
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const target=turn.workId+':offline-e169';
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e169-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e169'}),close:async()=>{},send:async()=>{
   assert(report.injectedCalls<2,'Only one proposal and normal source confirmation');
   const output=structuredClone(reply),node=captured.promptNodes.find(n=>n.kind==='experiment_operation_command');assert.equal(node.savedSceneChoiceVersion,3);
   const order=output.command.workOrders[0],first=order.steps[0];
   output.publicReason='OFFLINE E169 exact source/author choice; Native still determines legality. No strategy approval.';
   if(lane==='deepseek'){
    const scene=node.savedSceneChoices.find(s=>s.stateRef.stateHash===expected.stateHash);assert(scene);
    order.steps=[{...first,kind:'scene_inspection',sceneSource:{kind:'saved_scene',sceneId:scene.sceneId},argumentsJson:'{}',bindings:[]}];
   }else{
    const choice=node.comparisonCandidateChoices.find(c=>c.choiceId==='comparison-alternative');assert(choice);
    order.steps=[{stepId:first.stepId,kind:'comparison_candidate',operation:'candidate_context',candidateChoiceId:choice.choiceId,guards:[],publicReason:output.publicReason}];
    await fs.writeFile(out+'/expected-candidate.json',JSON.stringify(choice.candidateInput));
   }
   order.completionStepId='';
   await fs.writeFile(out+'/step-'+report.injectedCalls+'-request.json',JSON.stringify(captured));await fs.writeFile(out+'/step-'+report.injectedCalls+'-reply.json',JSON.stringify(output));report.injectedCalls++;
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r},onReply:()=>{stop=true},onTool:()=>{report.nativeQueries++;stop=true}});}
 const advance=async focus=>{stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:focus});}finally{stop=true;}return run.inspect();};
 await open();let state=await run.inspect();
 if(!state.work.some(w=>w.id===target)){
  const actual=state.work.find(w=>w.id===turn.workId);assert(actual);
  const fixture=Object.fromEntries(['role','bindings','repairOf','repairGeneration','inputs'].filter(k=>actual[k]!==undefined).map(k=>[k,structuredClone(actual[k])]));
  await run.enqueue([{...fixture,id:target}]);
 }
 if(!report.checks.includes('product-compiles-selected-input-and-queues-parent')){
  state=await advance(target);let work=state.work.find(w=>w.id===target),result=work.resultRef?await run.readArtifact(work.resultRef):null;
  if(result?.value?.status==='evidence_reads_pending_recheck'){state=await advance(target);work=state.work.find(w=>w.id===target);result=await run.readArtifact(work.resultRef);}
  await fs.writeFile(out+'/compiled-result.json',JSON.stringify(result));await fs.writeFile(out+'/compiled-work.json',JSON.stringify(work));
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));assert.equal(result.value.failedWorkOrders.length,0,JSON.stringify(result.value.failedWorkOrders));
  const tool=state.work.find(w=>w.id.startsWith(target+':order')&&w.role==='roster_workflow_tool');assert(tool);assert.equal(tool.inputs.request.value.operation,operation);
  if(expected)assert.deepEqual(tool.inputs.request.value.args.stateRef,expected);
  else assert.deepEqual(tool.inputs.request.value.args.candidateInput,await read(out+'/expected-candidate.json'));
  const parent=state.work.find(w=>w.id.startsWith(target+':order')&&w.role==='roster_workflow_fact_summary');assert.equal(parent.status,'waiting_dependency');
  report.toolId=tool.id;report.summaryId=parent.id;await mark('product-compiles-selected-input-and-queues-parent');
 }
 if(!report.checks.includes('native-result-returns-to-exact-parent')){
  state=await advance(report.toolId);const tool=state.work.find(w=>w.id===report.toolId),result=await run.readArtifact(tool.resultRef);await fs.writeFile(out+'/native-result.json',JSON.stringify(result));
  assert.equal(tool.status,'evidence_ready',JSON.stringify(tool.failure));
  if(expected){assert.deepEqual(result.value.stateRef,expected);assert.equal(result.value.receipt.phase,'assault');}
  else {assert.equal(result.value.receipt.resultStatus,'ok');assert.equal(result.value.receipt.audit.status,'legal');assert.deepEqual(result.value.receipt.candidateInput,await read(out+'/expected-candidate.json'));assert.equal(result.value.receipt.mutatesFormalDraft,false);assert(result.value.stateRef.contextRef);}
  assert.equal(state.work.find(w=>w.id===report.summaryId).status,'ready');await mark('native-result-returns-to-exact-parent');
 }
 if(!report.checks.includes('cold-recovery-preserves-results-draft-and-original')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const workId of [target,report.toolId,report.summaryId])assert.deepEqual(cold.work.find(w=>w.id===workId),before.work.find(w=>w.id===workId));
  assert.equal(cold.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  await mark('cold-recovery-preserves-results-draft-and-original');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify(report));}
