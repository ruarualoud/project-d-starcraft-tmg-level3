// Actual purpose154 has no typed enemy invariant, while its bound method changes
// 12 ordinary Zerglings to the source's 18-model Raptor. Test identity ownership,
// not a strategic winner. Typed alternatives below are explicit test injections.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as comparison from '../packages/roster-strategist/roster-comparison-observation-v1.mjs';
import {rosterComparisonPurposeFromProposalV1,ROSTER_COMPARISON_PURPOSE_SCHEMA_V1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {serializeRosterWorkOrderFailureV1,isRosterWorkOrderCapabilityReturnV1,createRosterWorkOrderCapabilityReturnV1} from '../packages/roster-strategist/roster-workflow-order-failure-v1.mjs';
import {createRosterWorkflowToolReturnWorkV1} from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const run=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(path.join(run,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const read=ref=>fs.readFile(path.join(run,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const savedSource=await read(state.evidence[153].artifactRef);
const original={value:savedSource.value??savedSource},purpose=original.value.proposals[0].comparisonPurpose;
const result=(await read('a1c1dd2842e953514772c4827342533e1a8c8bb7ce666d4edadd8d55e3c81b98')).value;
const order={experimentScope:{...structuredClone(result.experimentOrigin),comparisonBinding:{
  purposeEvidenceNumber:154,arm:'current',stage:'baseline',measurementNumbers:[2],observationStepIds:['impact']}},
  steps:[{stepId:'impact',operation:'native_action',argumentsJson:JSON.stringify(result.submittedArguments)}]};
const args={order,scope:state.scope,evidenceDirectory:state.evidence.map((e,i)=>({...e,number:i+1})),
  comparisonPurpose:{status:'read',evidenceNumber:154,evidenceId:state.evidence[153].id,value:purpose}};
const out=await fs.mkdtemp(path.join(root,'build/slice272-purpose-participants-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  assert.throws(()=>comparison.resolveRosterComparisonBindingV1(args),e=>e.detail?.reason==='purpose_participants_required',
    'an executed method must not invent the missing participant contract of its original purpose');
  let compilerError;try{comparison.resolveRosterComparisonBindingV1(args);}catch(error){compilerError=error;}
  const compilerFailure={order,error:serializeRosterWorkOrderFailureV1(compilerError)};
  assert.equal(isRosterWorkOrderCapabilityReturnV1(compilerFailure),true,'missing design is not a parameter-retry loop');
  assert.match(compilerFailure.error.detail.instruction,/DESIGN author/);
  assert.deepEqual(rosterComparisonPurposeFromProposalV1(original),purpose,'old source remains readable, never silently upgraded');
  assert.ok(ROSTER_COMPARISON_PURPOSE_SCHEMA_V1.required.includes('participantConfigurationsByArm'));
  const current=[...order.experimentScope.participantConfigurations,{unitInstanceId:'player2-raptor',
    recordKey:'army_units:raptor__zergling_',compositionKind:'large',upgrades:[]}];
  const alternative=current.map(unit=>unit.unitInstanceId==='marauder-1'?{...unit,upgrades:[{upgradeName:'Concussive Shells'}]}:unit);
  const declaredPurpose={...purpose,participantConfigurationsByArm:{current,alternative}};
  const goodOrder={...order,experimentScope:{...order.experimentScope,participantConfigurations:current}};
  const goodArgs={...args,order:goodOrder,comparisonPurpose:{...args.comparisonPurpose,value:declaredPurpose}};
  const bound=comparison.resolveRosterComparisonBindingV1(goodArgs);
  assert.deepEqual(bound.controlledParticipantConfigurations,current);
  assert.equal(bound.participantContractVersion,2);
  assert.equal(bound.sourceApproved,false,'matching typed conditions is not a valid design or strategy approval');
  const bad=current.map(unit=>unit.unitInstanceId==='player2-raptor'?{...unit,compositionKind:'small'}:unit);
  assert.throws(()=>comparison.resolveRosterComparisonBindingV1({...goodArgs,order:{...goodOrder,
    experimentScope:{...goodOrder.experimentScope,participantConfigurations:bad}}}),
    e=>e.detail?.reason==='purpose_participant_configuration_mismatch');
  const altOrder={...goodOrder,experimentScope:{...goodOrder.experimentScope,participantConfigurations:alternative,
    comparisonBinding:{...goodOrder.experimentScope.comparisonBinding,arm:'alternative'}}};
  assert.deepEqual(comparison.resolveRosterComparisonBindingV1({...goodArgs,order:altOrder}).controlledParticipantConfigurations,alternative);
  assert.throws(()=>comparison.assertRosterBoundParticipantPurposeV2({binding:result.experimentOrigin.comparisonBinding,
    scope:result.experimentOrigin,participantSource:{schema:'test-source',sceneUnits:[{unitId:'player2-raptor',livingModelCount:18}]}}),
    e=>e.queryRepair?.controlReturn===true&&e.code==='ROSTER_EXPERIMENT_PURPOSE_PARTICIPANTS_REQUIRED');
  comparison.assertRosterBoundParticipantPurposeV2({binding:bound,scope:goodOrder.experimentScope});
  const changed=structuredClone(bound);changed.participantConfigurations=bad;
  assert.throws(()=>comparison.assertRosterBoundParticipantPurposeV2({binding:changed,scope:{...goodOrder.experimentScope,participantConfigurations:bad}}),
    e=>e.code==='ROSTER_EXPERIMENT_PURPOSE_PARTICIPANTS_MISMATCH');
  let sourceError;try{comparison.assertRosterBoundParticipantPurposeV2({binding:result.experimentOrigin.comparisonBinding,
    scope:result.experimentOrigin});}catch(error){sourceError=error;}
  const stopped={id:'test-retained-method',role:'roster_workflow_tool',status:'needs_model_choice',resultRef:'test-ref',
    repairGeneration:9,bindings:state.scope,inputs:{request:{source:'literal',value:{operation:'native_action',args:result.submittedArguments}}}};
  const failure={code:sourceError.code,detail:sourceError.detail,executed:false,queryRepair:sourceError.queryRepair};
  const child=createRosterWorkflowToolReturnWorkV1({state:{...state,work:[stopped]},work:stopped,failure,
    queryRepair:sourceError.queryRepair,sourceInputs:{},toolDescriptor:{}});
  assert.equal(child.repairGeneration,9,'return preserves the existing attempt history');
  const returned=createRosterWorkOrderCapabilityReturnV1({assignment:{...child,workId:child.id},directory:[{
    id:'tool-attempt:test-retained-method:test-ref',number:1,artifactRef:'test-ref'}]});
  assert.equal(returned.value.experimentConclusion.status,'strategy_required');
  assert.equal(returned.value.coordination.kind,'work_order_design_return');
  assert.equal(returned.value.coordination.nativeRetryAuthorized,false);
  assert.deepEqual(returned.value.experimentConclusion.evidenceNumbers,[1]);
  assert.deepEqual(returned.value.coordination.failure.originalRequest,stopped.inputs.request.value);
  assert.equal(createRosterWorkflowToolReturnWorkV1({state:{...state,work:[stopped,child]},work:stopped,failure,
    queryRepair:sourceError.queryRepair,sourceInputs:{},toolDescriptor:{}}),null,'no repeated control child');
  assert.equal(await fs.readFile(path.join(run,'workflow.json'),'utf8'),bytes);
  report.checks.push('missing original invariant returns to design; both arm selections stay distinct; changed method rejected before Native; old evidence unchanged and not auto-approved',
    'compiler and retained tool route the same design limitation without Provider/Native retry; original request and counters retained; idempotent control child');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
