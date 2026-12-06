import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import * as scene from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-scenario-preflight-e94-');
const bytes=await fs.readFile(dir+'/workflow.json'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map();
let state=copy(original);
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/progress.json','utf8')):
  {status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
if(process.argv[2]){
  state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));
  for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
}
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
  put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};
const save=async()=>{await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.writeFile(out+'/progress.json',JSON.stringify(report));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
  const parentId='review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision';
  const toolId=parentId+':order0:scene-reduced-1';
  const parent=original.work.find(w=>w.id===parentId),input=await get(parent.inputRef);
  const order=(await get(parent.resultRef)).value.workOrders[0];
  const options={order,scope:input.scope,namespace:parentId+':order0',evidenceDirectory:input.evidenceDirectory};
  let failure;
  try{compileRosterWorkflowExperimentV1(options);}catch(error){failure=error;}
  if(!report.checks.includes('source-and-compiler')){
    assert.equal(failure?.code,'PREGAME_LAB_BRANCH_PLACEMENTS_REQUIRED','Empty phase scene must fail before enqueue, not be accepted as an executable loss experiment');
    assert.equal(failure.dispatchOutcome,'not_dispatched');
    assert.equal(failure.detail.stepId,'scene-reduced-1');
    let sourceError;try{scene.assertPregameScenarioIntentV1(JSON.parse(order.steps[0].argumentsJson).spec);}catch(error){sourceError=error;}
    assert.deepEqual(failure.queryRepair,sourceError.queryRepair);
    assert.equal(failure.queryRepair.currentInputContract.capabilityContracts.modelLosses.directModelCountOverride,false);
    scene.assertPregameScenarioIntentV1({kind:'hypothetical_geometry',preservePositions:true,phase:'assault',activeSideKey:'player1',placements:[]});
    scene.assertPregameScenarioIntentV1({kind:'hypothetical_geometry',phase:'assault',activeSideKey:'player1',placements:[{pieceId:'player1-marine-1',xInches:10,yInches:10}]});
    assert.throws(()=>scene.assertPregameScenarioIntentV1({kind:'hypothetical_geometry',modelLosses:6}),e=>e.code==='PREGAME_LAB_BRANCH_FIELDS_UNSUPPORTED');
    // Dynamic placement values are deferred, never invented by the compiler.
    const dynamic=copy(order);dynamic.steps[0].bindings.push({
      argumentPointer:'/spec/placements',fromStepId:'prior-placement',fromEvidenceNumber:0,resultPointer:'/placements'});
    compileRosterWorkflowExperimentV1({...options,order:dynamic,priorSteps:[{stepId:'prior-placement',workId:'offline-prior-placement',operation:'inspect'}]});
    await mark('source-and-compiler');
  }
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder authorized');};
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  let stop=false,capture=false,captured;
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e94-preflight',
    laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    shouldStopReadQuery:()=>stop,onTool:()=>{stop=true},
    onRequest:r=>{captured=copy(r);if(capture)stop=true;},
    deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider authorized');}}});
  let run=await make();
  if(!report.checks.includes('product')){
    await run.advance({concurrency:1,priorityComparisonPurposeWorkId:toolId});
    await save();
    const after=state.work.find(w=>w.id===toolId);
    assert.equal(after.status,'needs_model_choice');
    const result=(await get(after.resultRef)).value;
    assert.equal(result.code,failure.code);assert.equal(result.executed,false);
    assert.equal(result.dispatchOutcome,'not_dispatched');
    assert.deepEqual(result.queryRepair,failure.queryRepair);
    assert.equal(report.nativeCalls,0);assert.equal(report.providerCalls,0);
    stop=true;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:toolId});
    const repair=state.work.find(w=>w.id===toolId+':input-repair');
    assert.ok(repair,'Product must route its exact invalid parameter back to the method owner');
    assert.equal(repair.repairOf,toolId);
    assert.deepEqual(repair.inputs.task.value.failure.queryRepair,failure.queryRepair);
    for(const id of ['inspect-reduced-1','marker-control-reduced-1','supply-reduced-1','summary'])
      assert.equal(state.work.find(w=>w.id===parentId+':order0:'+id).status,'waiting_dependency');
    assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
    await mark('product');
  }
  if(!report.checks.includes('cold-request')){
    await save();state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));memory.clear();
    for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
    run=await make();stop=false;capture=true;
    const id=toolId+':input-repair';await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
    assert.equal(captured?.roleCommunication?.workId,id);
    const task=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task.value;
    assert.deepEqual(task.failure.queryRepair,failure.queryRepair);
    assert.equal(task.originalWork.args.spec.placements.length,0);
    assert.equal(state.work.filter(w=>w.id===id).length,1);
    assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
    await fs.writeFile(out+'/request.json',JSON.stringify(captured));
    await mark('cold-request');
  }
  report.status='passed';delete report.error;
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(dir+'/workflow.json'),bytes);
await save();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({directory:out,...report}));
