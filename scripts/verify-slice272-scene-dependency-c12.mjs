// C12 actual A: a scene-relative query ran on root while its placement waited.
// Test the product compiler/executor with saved inputs, never edit the live run.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1,createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const methodRef='048d44389aff39e5ce99a447147cecbeadebdd7815894613f01c4cc1ba790f91';
const method=await get(methodRef),owner=state.work.find(w=>w.resultRef===methodRef);
// The product projects the immutable proposal to its selected purpose before
// calling the role/compiler. Use that ACTUALLY delivered input, not raw inputRef.
const request=await get(owner.operationState.calls.at(-1).requestRef);
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const order=method.value.workOrders[0],options={order,scope:assignment.scope,namespace:owner.id+':proof',
  evidenceDirectory:state.evidence,comparisonPurpose:assignment.inputs.comparisonPurpose};
const selectedFailure=(await get('7a4b87046f51196627f0f29428e86e6e934849703c65e497100da94bbbb0009a')).value;
const solver=(await get('b406f37cc04f21838e5baac3324570248b81e32429c65b1c674a013a60e7d369')).value;
const out=await fs.mkdtemp(root+'build/slice272-scene-dependency-c12-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
async function check(name,run){try{await run();report.checks.push({name,pass:true});}catch(e){report.checks.push({name,pass:false,error:e.message});process.exitCode=1;}}
await check('actual missing scene edge rejected before enqueue, no root fallback',()=>{
  assert.throws(()=>compileRosterWorkflowExperimentV1(options),e=>e.code==='ROSTER_WORKFLOW_SCENE_SELECTION_REQUIRED'
    &&e.detail.stepId==='s-control-forward2');
  const fixed=structuredClone(order);
  fixed.steps[2].bindings=[{argumentPointer:'/stateRef',fromStepId:'s-apply-forward2',fromEvidenceNumber:0,resultPointer:'/stateRef'}];
  const jobs=compileRosterWorkflowExperimentV1({...options,order:fixed});
  assert.ok(Object.values(jobs[2].inputs).some(i=>i.source==='work'&&i.id===jobs[1].id&&i.pointer==='/value/stateRef'));
  const rootQuery=structuredClone(order);rootQuery.steps[2].argumentsJson=JSON.stringify({queryKind:'mission_marker_control',arguments:{},base:{kind:'source'}});
  assert.doesNotThrow(()=>compileRosterWorkflowExperimentV1({...options,order:rootQuery}),'explicit root query remains permitted');
  const separated={...order,steps:[order.steps[2]],completionStepId:order.steps[2].stepId};
  separated.experimentScope=structuredClone(order.experimentScope);
  separated.experimentScope.comparisonBinding.observationStepIds=[order.steps[2].stepId];
  assert.throws(()=>compileRosterWorkflowExperimentV1({...options,order:separated,
    priorSteps:[{stepId:'s-apply-forward2',workId:'earlier:placement',operation:'formation_scene'}]}),
    e=>e.code==='ROSTER_WORKFLOW_SCENE_SELECTION_REQUIRED');
  assert.doesNotThrow(()=>compileRosterWorkflowExperimentV1({...options,order:separated}), 'initial standalone root query remains permitted');
  assert.deepEqual(compileRosterWorkflowExperimentV1({...options,order:fixed,retainedWork:jobs}),jobs,'retain accepted dependency graph unchanged');
});
if(!process.argv.includes('--edge-only'))await check('selected saved formation carries its exact parent through product executor',async()=>{
  let observedBase,received=0;
  const descriptor={...solver.receipt};
  const laboratory={labDescriptor:()=>descriptor,
    readParticipantConfigurations:args=>{observedBase=args.base;received++;throw Object.assign(Error('PROBE_BOUNDARY'),{code:'PROBE_BOUNDARY'});},
    runFormationSelectionBranch:args=>{observedBase=args.base;received++;throw Object.assign(Error('PROBE_BOUNDARY'),{code:'PROBE_BOUNDARY'});}};
  const execute=createRosterWorkflowLaboratoryExecutorV1({laboratory,store:{get,load:async()=>structuredClone(state),put:async()=>{throw Error('NO_WRITES');}}});
  const request={operation:'formation_scene',args:structuredClone(selectedFailure.submittedArguments),
    experimentScope:structuredClone(selectedFailure.request.executionScope),bindings:[],guards:[]};
  const result=await execute.execute({workId:'c12-selected-parent-proof',scope:assignment.scope,inputs:{request:{value:request}}},
    {checkpointOperation:async()=>{}});
  assert.equal(received,1,'must reach the source validation boundary once');
  assert.deepEqual(observedBase,{kind:'source'},'parent of selected solver receipt must be transported, not omitted');
  assert.equal(result.value.code,'PROBE_BOUNDARY','injected stop before Native; not a claimed geometry success');
  assert.ok(result.value.inputBindings.some(b=>b.normalization==='selected_static_formation_parent_v1'
    &&b.value.stateHash===solver.receipt.baseStateHash));
  assert.deepEqual(result.value.submittedArguments,selectedFailure.submittedArguments,'original model choice preserved');
});
assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
report.status=report.checks.every(c=>c.pass)?'passed':'failed';
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
