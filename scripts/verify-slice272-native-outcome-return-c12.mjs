import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {parsePregameNativeActionInputV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {projectRosterWorkflowToolRepairV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterWorkflowToolReturnWorkV1} from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(path.join(base,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const read=ref=>fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const original=await read('4c12330f7af40965f18c56dd128be058fc9fbc99163164493b8e63103be5ceba'),failure=original.value;
const work=state.work.find(w=>w.resultRef==='4c12330f7af40965f18c56dd128be058fc9fbc99163164493b8e63103be5ceba');
const out=await fs.mkdtemp(path.join(root,'build/slice272-native-outcome-return-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  assert.throws(()=>parsePregameNativeActionInputV1(failure.request),e=>e.code==='PREGAME_LAB_NATIVE_ACTION_OUTCOME_INVALID'
    &&e.queryRepair?.correctable===true,'Actual {kind:d6,value:4} must be diagnosed by source input validation, not fall through to Native execution');
  const repair=projectRosterWorkflowToolRepairV1(failure);
  assert.equal(repair.sourceContract,'pregame_native_action_input_v1');assert.equal(repair.originalQueryNotAnswered,true);
  const next=createRosterWorkflowToolReturnWorkV1({state,work,failure,queryRepair:repair,toolDescriptor:{},sourceInputs:{}});
  assert.equal(next.repairOf,work.id);assert.equal(next.role,'roster_workflow_experiment_planner');
  assert.deepEqual(next.inputs.task.value.failure.request,failure.request);
  assert.equal(next.inputs.task.value.failure.queryRepair.reasonCode,'PREGAME_LAB_NATIVE_ACTION_OUTCOME_INVALID');
  assert.equal(next.inputs.task.value.failure.nativeSuccess,false);
  assert.equal(createRosterWorkflowToolReturnWorkV1({state:{...state,work:[...state.work,next]},work,failure,queryRepair:repair,toolDescriptor:{},sourceInputs:{}}),null);
  report.checks.push('actual B stopped request produces a typed source correction and one existing owner-linked repair job; original parent/domain/parameters/roll proposal retained, not automatically rewritten or replayed');
  const args=JSON.parse(failure.request.argumentsJson);
  for(const valid of [[4],[{faces:6,outcome:4}],[]]){
    const request={...failure.request,argumentsJson:JSON.stringify({...args,outcome:{chanceReveals:valid}})};
    assert.deepEqual(parsePregameNativeActionInputV1(request).outcome.chanceReveals,valid);
  }
  for(const invalid of [[{kind:'d6',value:4}],[null],['4'],[2.5],[{faces:6}],[{faces:6,outcome:'4'}]]){
    const request={...failure.request,argumentsJson:JSON.stringify({...args,outcome:{chanceReveals:invalid}})};
    assert.throws(()=>parsePregameNativeActionInputV1(request),e=>e.code==='PREGAME_LAB_NATIVE_ACTION_OUTCOME_INVALID');
  }
  const validRequest={...failure.request,argumentsJson:JSON.stringify({...args,outcome:{chanceReveals:[4]}})};
  assert.equal(projectRosterWorkflowToolRepairV1({...failure,request:validRequest,code:'PREGAME_LAB_NATIVE_ACTION_REJECTED',detail:'UNRELATED_RUNTIME_FAILURE'}),null);
  assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
  assert.deepEqual(await read(work.resultRef),original);
  report.checks.push('integer and Native faces/outcome representations preserved; malformed elements rejected; empty vector/count/range remain action-specific Native duties; unrelated runtime failure not reclassified; original state unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
