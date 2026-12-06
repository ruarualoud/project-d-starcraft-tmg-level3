// Reproduce the product repair adapter dropping a design-owner return because
// correctable=false. Original C12 data is read only; no Provider or Native call.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assertRosterBoundParticipantPurposeV2} from '../packages/roster-strategist/roster-comparison-observation-v1.mjs';
import {projectRosterWorkflowToolRepairV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterWorkflowToolReturnWorkV1} from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
import {createRosterWorkOrderCapabilityReturnV1} from '../packages/roster-strategist/roster-workflow-order-failure-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const run=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const before=await fs.readFile(path.join(run,'workflow.json'),'utf8'),state=JSON.parse(before);
const original=JSON.parse(await fs.readFile(path.join(run,'artifacts/a1c1dd2842e953514772c4827342533e1a8c8bb7ce666d4edadd8d55e3c81b98.json'),'utf8')).value;
const out=await fs.mkdtemp(path.join(root,'build/slice272-design-return-transport-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  let failure;
  try{assertRosterBoundParticipantPurposeV2({scope:original.experimentOrigin,binding:original.experimentOrigin.comparisonBinding});}
  catch(error){failure={operation:'native_action',contextRef:null,status:'returned_to_model',executed:false,nativeSuccess:false,
    request:original.submittedArguments,code:error.code,detail:error.detail,queryRepair:error.queryRepair};}
  assert.ok(failure,'actual old purpose must not authorize new measurements');
  const projected=projectRosterWorkflowToolRepairV1(failure);
  assert.deepEqual(projected,failure.queryRepair,'product transport must not drop or reclassify a non-parameter design return');
  const work={id:'test-actual-purpose',role:'roster_workflow_tool',status:'needs_model_choice',resultRef:'test-result',
    repairGeneration:9,bindings:state.scope,inputs:{request:{source:'literal',value:{operation:'native_action',args:original.submittedArguments}}}};
  const job=createRosterWorkflowToolReturnWorkV1({state:{...state,work:[work]},work,failure,queryRepair:projected,sourceInputs:{},toolDescriptor:{}});
  const returned=createRosterWorkOrderCapabilityReturnV1({assignment:{...job,workId:job.id},directory:[{
    id:'tool-attempt:test-actual-purpose:test-result',artifactRef:'test-result',number:1}]});
  assert.equal(returned.value.experimentConclusion.status,'strategy_required');
  assert.equal(returned.value.coordination.nativeRetryAuthorized,false);
  assert.equal(job.repairGeneration,9);
  assert.equal(await fs.readFile(path.join(run,'workflow.json'),'utf8'),before);
  report.checks.push('actual old binding -> pre-Native refusal -> product repair projection -> deterministic owner return; no parameter retry, unchanged counters and original checkpoint');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
