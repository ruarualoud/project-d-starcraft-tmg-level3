// Actual B: missing-outcome advice did not describe product nesting or dice
// representation. Verify the same source contract on fresh/saved corrections.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterWorkflowToolRepairV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterWorkflowToolReturnWorkV1} from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
import * as native from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(path.join(base,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const read=ref=>fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const missing=(await read('32b9e0b1f0c2825c05893e1c765155973c49f3be43156c5fe1f1e24d7f3c4c3c')).value;
const outer=(await read('36ff2930d19b99168aa304e4915d7bca1e5a4c86cfec98529dbba65cedfca356')).value;
const work=state.work.find(w=>w.resultRef==='36ff2930d19b99168aa304e4915d7bca1e5a4c86cfec98529dbba65cedfca356');
const out=await fs.mkdtemp(path.join(root,'build/slice272-chance-envelope-contract-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const repair=projectRosterWorkflowToolRepairV1(missing);
  assert.equal(repair.chanceInputContractVersion,2,'missing chance advice must specify the product outcome envelope and actual array shape');
  assert.deepEqual(repair.workflowOutcomePaths,['/action/outcome','/selection/outcome']);
  assert.equal(repair.nativeChanceContract.count,12);
  assert.equal(repair.outcomeInputContract.schema.properties.chanceReveals.type,'array');
  const fresh=native.describePregameNativeChanceOutcomeInputV1(missing.queryRepair.nativeChanceContract);
  assert.deepEqual(repair.outcomeInputContract,fresh);
  const correction=projectRosterWorkflowToolRepairV1(outer);
  assert.equal(correction.chanceInputContractVersion,2);
  assert.deepEqual(correction.workflowOutcomePaths,repair.workflowOutcomePaths);
  const next=createRosterWorkflowToolReturnWorkV1({state,work,failure:outer,queryRepair:correction,toolDescriptor:{},sourceInputs:{}});
  assert.ok(next,'this exact exhausted old transport contract gets one source-version correction, not a counter reset');
  assert.equal(next.controlledRecovery.engineeringChangeId,'native_chance_envelope_v2');
  assert.deepEqual(next.inputs.task.value.failure.submittedArguments,outer.submittedArguments);
  assert.equal(createRosterWorkflowToolReturnWorkV1({state:{...state,work:[...state.work,next]},work,
    failure:outer,queryRepair:correction,toolDescriptor:{},sourceInputs:{}}),null);
  const already=structuredClone(state);already.work.find(w=>w.id===work.id).controlledRecovery=next.controlledRecovery;
  assert.equal(createRosterWorkflowToolReturnWorkV1({state:already,work:already.work.find(w=>w.id===work.id),
    failure:outer,queryRepair:correction,toolDescriptor:{},sourceInputs:{}}),null);
  report.checks.push('fresh and retained advice share exact shape; one versioned correction preserves failed reply and does not reset history');
  const action=outer.submittedArguments.action,chosen=outer.submittedArguments.outcome.chanceReveals.rolls;
  // Labelled transport injection of the model's already chosen values, NOT a
  // production rewrite, roll selection, Native result or strategy approval.
  const request={...missing.request,argumentsJson:JSON.stringify({...action,outcome:{chanceReveals:chosen}})};
  assert.deepEqual(native.parsePregameNativeActionInputV1(request).outcome.chanceReveals,chosen);
  assert.throws(()=>native.parsePregameNativeActionInputV1({...request,argumentsJson:JSON.stringify({...action,
    outcome:outer.submittedArguments.outcome})}),e=>e.code==='PREGAME_LAB_NATIVE_ACTION_OUTCOME_INVALID'
      &&e.queryRepair.outcomeInputContract.schema.properties.chanceReveals.type==='array');
  assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
  report.checks.push('actual wrong contract object remains rejected; explicitly corrected model-chosen array parses unchanged; source checkpoint untouched');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
