// Concrete paid-order failure: a source-bound reserve entry was validated as
// an already-resolved literal. Uses the real compiler and binding executor;
// Native boundary is a labelled throwing probe, never a fabricated receipt.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {compileRosterWorkflowExperimentV1,createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {assertSingleUnitTemporalInput} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
const root=process.cwd(),base=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const bytes=await fs.readFile(path.join(base,'workflow.json')),state=JSON.parse(bytes);
const read=async ref=>JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const saved=await read('982f7a86fceadbab29a6a59dc3736c19196434921ee856916d47446483bedfd5');
const order=saved.value.failedWorkOrders[0].order;
const out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-entry-binding-c12-'));
const checks=[];
const executionOnly=process.argv.includes('--execution-only');
try{
  const compile=o=>compileRosterWorkflowExperimentV1({order:o,scope:state.scope,namespace:'entry-binding-proof',evidenceDirectory:state.evidence});
  const jobs=compile(order),job=jobs.find(w=>w.inputs.request.value.operation==='bounded_unit_temporal');
  if(!executionOnly){assert.ok(job);checks.push('actual_paid_order_compiles_with_explicit_source_dependency');}
  const selected=job.inputs.request.value,entryBinding=selected.bindings.find(b=>b.pointer==='/start/entrySegmentId');
  if(!executionOnly){
  assert.ok(entryBinding);assert.equal(job.inputs[entryBinding.name].source,'work');
  assert.ok(job.inputs[entryBinding.name].id.endsWith(':step-map-deployment'));
  // Compilation does NOT claim the guessed future source address exists.
  assert.match(job.inputs[entryBinding.name].pointer,/officialDeploymentGeometry\/player1\/entrySegmentId$/);
  const literal=structuredClone(order);literal.steps[1].bindings=literal.steps[1].bindings.filter(b=>b.argumentPointer!=='/start/entrySegmentId');
  assert.throws(()=>compile(literal),e=>e.code==='PREGAME_TEMPORAL_INPUT_INVALID');
  const broadened=structuredClone(order);broadened.steps[1].bindings.push({argumentPointer:'/maximumStates',fromStepId:'step-map-deployment',fromEvidenceNumber:0,resultPointer:'/someValue'});
  assert.throws(()=>compile(broadened),e=>e.code==='ROSTER_WORKFLOW_TEMPORAL_BOUNDS_MUST_BE_EXPLICIT');
  checks.push('empty_literal_and_dynamic_search_scope_still_rejected');
  }
  const inputs=Object.fromEntries(Object.entries(job.inputs).map(([k,v])=>[k,{value:structuredClone(v.value)}]));
  const oldFailure=state.work.find(w=>w.id.includes('method:5c0884b76c14b2d9:strategy-frontier:investigation:order-repair0')&&w.id.endsWith('step-arrival:input-repair')).inputs.task.value.failure;
  for(const b of selected.bindings)inputs[b.name]={value:b.pointer==='/stateRef'?oldFailure.submittedArguments.stateRef:'injected-test-entry'};
  let seen,entered=0;
  const memory=new Map();
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:{
    labDescriptor:()=>({laboratoryId:'labelled-boundary-probe',laboratoryVersion:'probe',
      sourceStateHash:oldFailure.submittedArguments.stateRef.sourceStateHash,rulesRuntimeHash:state.scope.rules}),
    querySingleUnitTemporal:async query=>{
    assertSingleUnitTemporalInput(query);seen=structuredClone(query);entered++;throw Object.assign(Error('BOUNDARY_PROBE_ONLY'),{code:'BOUNDARY_PROBE_ONLY'});
  }},store:{load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}}});
  let operation;
  const control={get operationState(){return operation;},checkpointOperation:async value=>{operation=structuredClone(value);}};
  await executor.execute({workId:job.id,scope:state.scope,inputs},control);
  assert.equal(seen?.start.entrySegmentId,'injected-test-entry');assert.equal(entered,1);
  assert.equal(seen.maximumStates,400);assert.equal(seen.unitId,'marine-1');
  assert.equal(seen.base.branchStateHash,oldFailure.request.base.branchStateHash);
  checks.push('real_executor_binds_exact_value_before_strict_tool_validation');
  const missing=structuredClone(inputs);delete missing[entryBinding.name];operation=null;seen=null;
  let absent;try{absent=await executor.execute({workId:job.id,scope:state.scope,inputs:missing},control);}
  catch(e){absent={value:{code:e.code}};}
  assert.equal(entered,1);assert.equal(absent.value.code,'ROSTER_WORKFLOW_TOOL_BINDING_SOURCE_MISSING');
  assert.throws(()=>assertSingleUnitTemporalInput({...oldFailure.request,start:{kind:'reserve_entry',entrySegmentId:''}}),e=>e.code==='PREGAME_TEMPORAL_INPUT_INVALID');
  checks.push('missing_source_never_reaches_native_and_runtime_remains_strict');
  assert.deepEqual(await fs.readFile(path.join(base,'workflow.json')),bytes);
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify({status:'passed',checks,providerCalls:0,nativeActions:0,
    boundaryProbeUsesInjectedEntry:true,productionWrites:0,originalUnchanged:true,arrivalNotProven:true,
    previousCompilerChecks:executionOnly?'slice272-temporal-entry-binding-c12-iisx7M/result.json':null},null,2));
  console.log(JSON.stringify({status:'passed',out,checks}));
}catch(e){await fs.writeFile(path.join(out,'result.json'),JSON.stringify({status:'failed',checks,error:e.message,code:e.code},null,2));
  console.log(JSON.stringify({status:'failed',out,checks,error:e.message,code:e.code}));process.exitCode=1;}
