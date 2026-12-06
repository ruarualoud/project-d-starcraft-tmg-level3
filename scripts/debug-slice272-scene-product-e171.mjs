// E171: real saved menu -> shared wire -> compiler -> product Native -> parent,
// then cold recovery. Reuses E169 inspect; never reruns it or a Provider.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const reused=root+'/build/slice272-method-product-e169-deepseek-1VXl5f';
const source=reused+'/workspace/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[2]??await fs.mkdtemp(root+'/build/slice272-scene-product-e171-');
const report=process.argv[2]?await read(out+'/result.json'):{out,checks:[],realProviderCalls:0,nativeQueries:0};
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true;
try{
 const originalHash=hash(await fs.readFile(source+'/workflow.json'));
 const originalProductionHash=hash(await fs.readFile(base+'/workspace/decision-workflows/'+id+'/workflow.json'));
 const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await fs.mkdir(isolated+'/artifacts',{recursive:true});
  const names=(await fs.readdir(source+'/artifacts')).filter(n=>/^[a-f0-9]{64}\.json$/.test(n));
  for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n)));
  await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
  for(const n of await fs.readdir(reused+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(reused+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 }
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e171-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e171'}),close:async()=>{},send:async()=>{assert.fail('No model may run in E171 engineering');}})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onTool:()=>{report.nativeQueries++;stop=true}});}
 await open();let state=await run.inspect();
 const reusedStatus=await read(reused+'/result.json'),menuWork=state.work.find(w=>w.id===reusedStatus.toolId);assert(menuWork);
 const menu=(await run.readArtifact(menuWork.resultRef)).value;
 const sourceNumber=state.evidence.findIndex(e=>e.id==='tool:'+menuWork.id)+1;assert(sourceNumber>0);
 const domain=menu.receipt.actionSpace.parameterDomains.find(d=>d.actionType==='ranged_attack');assert(domain);
 report.expected={stateRef:menu.stateRef,domainId:domain.domainId,targetUnitId:'player2-stalker-2'};
 const targets=['offline-e171-selected-domain','offline-e171-explicit-scene'];
 if(!report.checks.includes('wire-compiler-parent-ownership')){
  const saved=await read(reused+'/step-0-request.json'),raw={...saved,responseFormat:saved.strategyRepairState.originalResponseFormat,promptNodes:saved.promptNodes.filter(n=>n.kind!=='experiment_operation_command')};delete raw.strategyRepairState;
  const fresh=prepareRosterExperimentOperationCommandV1(raw),sceneNode=fresh.promptNodes.find(n=>n.kind==='experiment_operation_command');
  const scene=sceneNode.savedSceneChoices.find(s=>s.stateRef.stateHash===menu.stateRef.stateHash);assert(scene);
  const canonical=[];
  for(const [index,operation] of ['spatial','compare_scenes'].entries()){
   const output=await read(reused+'/step-0-reply.json'),order=output.command.workOrders[0];
   order.steps=[{stepId:'query',operation,kind:index?'scene_tool':'spatial_query',
    sceneSource:index?{kind:'saved_scene',sceneId:scene.sceneId}:{kind:'action_selection'},
    argumentsJson:JSON.stringify(index?{referenceStateRef:menu.stateRef}:{queryKind:'action_specific_threat',
      selection:{sourceEvidenceNumber:sourceNumber,kind:'domain',match:{domainId:domain.domainId}},queryArguments:{parameters:{targetUnitId:report.expected.targetUnitId}}}),
    bindings:[],guards:[],publicReason:'OFFLINE E171 source ownership probe; no comparative strategy conclusion.'}];
   order.completionStepId='';const mapped=projectRosterExperimentOperationCommandV1({request:fresh,output});assert.deepEqual(mapped.errors,[]);
   const compiledOrder=mapped.output.workOrders[0];
   // Diagnostic-only method, not a new comparison arm or a replacement result.
   compiledOrder.experimentScope.comparisonBinding=null;
   const compiled=compileRosterWorkflowExperimentV1({order:compiledOrder,scope:state.scope,namespace:targets[index],evidenceDirectory:state.evidence});
   assert.equal(compiled.length,1);canonical.push(compiled[0]);
   const parent=state.work.find(w=>w.id===reusedStatus.summaryId);assert(parent);
   await run.enqueue([compiled[0],{id:targets[index]+':summary',role:parent.role,bindings:structuredClone(parent.bindings),inputs:{
    question:{source:'literal',value:{question:'OFFLINE source ownership probe only; report exact query scope, no comparative winner.'}},
    receipt0:{source:'work',id:compiled[0].id,pointer:'/value'}}}]);
  }
  report.toolIds=canonical.map(w=>w.id);await fs.writeFile(out+'/compiled-work.json',JSON.stringify(canonical));await mark('wire-compiler-parent-ownership');
 }
 for(const [index,toolId] of report.toolIds.entries()){
  const check=index?'explicit-scene-comparison-through-native':'selected-menu-through-native';if(report.checks.includes(check))continue;
  // The previous Native result may already be saved even if a later assertion
  // failed. Resume inspection only; never re-execute an accepted calculation.
  if((await run.inspect()).work.find(w=>w.id===toolId).status!=='evidence_ready'){
   stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:toolId});}finally{stop=true;}
  }
  state=await run.inspect();const work=state.work.find(w=>w.id===toolId);assert(work.resultRef,JSON.stringify(work.failure));
  const result=await run.readArtifact(work.resultRef);await fs.writeFile(out+'/native-result-'+index+'.json',JSON.stringify(result));
  assert.equal(work.status,'evidence_ready',JSON.stringify(result));assert.deepEqual(result.value.stateRef,menu.stateRef);
  if(index){assert.equal(result.value.receipt.resultStatus,'ok');assert.equal(result.value.receipt.comparison.complete,true);assert.deepEqual(result.value.receipt.comparison.differences,[]);}
  else {const q=result.value.receipt.queryReceipt;assert.equal(q.ok,true,JSON.stringify(q));assert.equal(q.status,'exact',JSON.stringify(q));assert(q.result);}
  assert.equal(state.work.find(w=>w.id===targets[index]+':summary').status,'ready');await mark(check);
 }
 if(!report.checks.includes('cold-recovery-and-source-preservation')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const workId of [...report.toolIds,...targets.map(x=>x+':summary')])assert.deepEqual(cold.work.find(w=>w.id===workId),before.work.find(w=>w.id===workId));
  assert.equal(cold.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  assert.equal(hash(await fs.readFile(base+'/workspace/decision-workflows/'+id+'/workflow.json')),originalProductionHash);
  await mark('cold-recovery-and-source-preservation');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify(report));}
