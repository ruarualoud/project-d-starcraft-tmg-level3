// Actual off-table query and saved Native inspection through the temporal and
// ordinary role seams. No model calls, Native actions or original-state writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {evaluateSingleUnitTemporal,assertSingleUnitTemporalInput,SINGLE_UNIT_TEMPORAL_INPUT} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
import * as repair from '../packages/roster-strategist/pregame-query-repair-contract-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=process.cwd(),base=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const bytes=await fs.readFile(path.join(base,'workflow.json')),state=JSON.parse(bytes);
const read=async ref=>JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const work=state.work.find(w=>w.id.includes('method:5c0884b76c14b2d9:strategy-frontier:investigation:order-repair0')&&w.id.endsWith('step-arrival:input-repair'));
assert.ok(work);
const original=structuredClone(work.inputs),failure=original.task.value.failure;
const inspection=(await read('53105d35817bb8b9305a46ea6860d681910ab703eccc4406ccbc6c13b5f34dd2')).value.receipt;
const out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-start-repair-c12-'));
const checks=[];
try{
  let error;try{await evaluateSingleUnitTemporal({query:failure.request,ports:{inspect:async()=>structuredClone(inspection)}});}catch(e){error=e;}
  assert.equal(error?.detail?.reason,'unit_not_on_table');checks.push('actual_off_table_failure_reproduced');
  assert.equal(error.queryRepair.inputContract.reserveEntrySource?.operation,'map_deployment',
    'Actual start repair must name the existing source-owned deployment query, not leave the model to repeat inspect/accessPoints.');
  assert.equal(error.queryRepair.inputContract.reserveEntrySource?.terrainAccessPointsAreEntrySegments,false);
  assert.deepEqual(error.queryRepair.inputContract.formationIntentShape.preferredAnchor,
    {xMilliInches:'required safe integer',yMilliInches:'required safe integer'});
  checks.push('source_owned_navigation_and_coordinate_units');
  const project=repair.projectPregameQueryRepairInputsV1??repair.projectPregameProbabilityRepairInputsV1;
  const projected=project(work.inputs);
  assert.equal(projected.task.value.failure.queryRepair.inputContract.reserveEntrySource.operation,'map_deployment');
  assert.deepEqual(projected.task.value.failure.request,failure.request);
  assert.deepEqual(projected.task.value.failure.submittedArguments,failure.submittedArguments);
  assert.deepEqual(work.inputs,original);checks.push('cold_saved_failure_refreshed_without_rewriting_original');
  const wrongUnits=structuredClone(failure.request);
  wrongUnits.formationIntent.preferredAnchor={xInches:12,yInches:24};
  assert.throws(()=>assertSingleUnitTemporalInput(wrongUnits),e=>e.code==='PREGAME_TEMPORAL_INPUT_INVALID'
    &&e.detail.field==='formationIntent.preferredAnchor'&&e.detail.reason==='safe_integer_milli_inches_required');
  assertSingleUnitTemporalInput(failure.request);checks.push('coordinate_mistake_is_precise_not_silently_converted');
  const memory=new Map(),store={load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  const call=work.operationState.calls.at(-1),request=await read(call.requestRef);
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  let captured,providerCalls=0;
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'temporal-start-contract-proof',
    onRequest:async r=>{captured=r;throw Error('CAPTURE_ONLY_NO_PROVIDER');},
    deliberation:{deliberate:async()=>{providerCalls++;throw Error('UNAUTHORIZED_PROVIDER');}}});
  try{await execute({...assignment,evidenceDirectory:state.evidence},{operationState:{...structuredClone(work.operationState),pending:null},
    checkpointOperation:async()=>{},readEvidence:async()=>{throw Error('UNEXPECTED_READ');}});}catch(e){assert.equal(e.message,'CAPTURE_ONLY_NO_PROVIDER');}
  assert.ok(captured);
  assert.ok(JSON.stringify(captured.promptNodes).includes('terrainAccessPointsAreEntrySegments'));
  assert.equal(providerCalls,0);checks.push('real_role_request_receives_updated_contract');
  assert.deepEqual(await fs.readFile(path.join(base,'workflow.json')),bytes);
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify({status:'passed',checks,providerCalls:0,nativeActions:0,
    savedNativeInspectionUsed:true,productionWrites:0,originalUnchanged:true,strategicImprovementProven:false},null,2));
  console.log(JSON.stringify({status:'passed',out,checks}));
}catch(e){await fs.writeFile(path.join(out,'result.json'),JSON.stringify({status:'failed',checks,error:e.message},null,2));
  console.log(JSON.stringify({status:'failed',out,checks,error:e.message}));process.exitCode=1;}
