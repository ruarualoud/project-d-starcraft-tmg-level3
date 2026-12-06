// Actual A1453: non-budget coordinate bindings were reported as missing bounds.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {prepareRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const load=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const work=state.work.find(w=>w.status==='needs_repair'&&w.operationState?.correction?.errors?.some(e=>
  e.repeatedFailure?.error?.code==='ROSTER_WORKFLOW_TEMPORAL_BOUNDS_MUST_BE_EXPLICIT'));
assert.ok(work,'Actual unissued A temporal failure required');
const order=work.operationState.correction.errors[0].repeatedFailure.order;
const call=work.operationState.calls.at(-1),request=await load(call.requestRef),reply=await load(call.replyRef);
const checks=[];
try{
  let rejected;
  try{compileRosterWorkflowExperimentV1({order,scope:state.scope,namespace:work.id+':offline',evidenceDirectory:state.evidence});}
  catch(error){rejected=error;}
  assert.equal(rejected?.code,'ROSTER_WORKFLOW_TEMPORAL_BINDING_ARGUMENT_INVALID');
  assert.equal(rejected.dispatchOutcome,'not_dispatched');
  assert.deepEqual(rejected.detail.invalidArgumentPointers,[
    '/formationIntent/preferredAnchor/xMilliInches','/formationIntent/preferredAnchor/yMilliInches']);
  assert.equal(rejected.detail.stepId,'s1-temporal-marker5-goliath');
  assert.equal(rejected.detail.inputContract.argumentsShape.maximumStates.startsWith('required'),true);
  const raw={...request,responseFormat:request.strategyRepairState.originalResponseFormat,
    promptNodes:request.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};
  const current=prepareRosterWorkOrderEditCommandV1(raw),command=current.promptNodes.find(n=>n.kind==='work_order_edit_command');
  assert.equal(command.temporalBindingContractVersion,1);
  assert.deepEqual(command.currentOperationInterfaces.bounded_unit_temporal.bindingContract.allowedArgumentPointers,
    ['/base','/stateRef','/contextRef','/start/entrySegmentId']);
  assert.deepEqual(command.currentTemporalBindingProblems[0].invalidArgumentPointers,rejected.detail.invalidArgumentPointers);
  assert.deepEqual(command.retainedOrder,request.strategyRepairState.failedOrder);
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request})?.repairKind,'temporal_binding_feedback');
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request:current}),null);
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:{...work,operationState:{...work.operationState,pending:{requestRef:'in-flight'}}},reply,request}),null);
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'actual_temporal_rejection_has_exact_current_feedback_and_one_recovery',pass:true});
}catch(e){checks.push({name:'actual_temporal_rejection_has_exact_current_feedback_and_one_recovery',pass:false,message:e.message,code:e.code});}
const out=await fs.mkdtemp(path.resolve('build/slice272-temporal-binding-feedback-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
