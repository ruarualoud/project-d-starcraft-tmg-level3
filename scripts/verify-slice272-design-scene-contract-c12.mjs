// Actual121 changed the declared distance and omitted its selected source.
// Exercise the product compiler, then inject explicit author contracts to test
// transport. Injected choices are test data, never edits to the paid reply.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1,createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=process.cwd(),run=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=run+'/workspace/decision-workflows/native-design-owner-c12';
const bytes=await fs.readFile(directory+'/workflow.json'),state=JSON.parse(bytes);
const request=JSON.parse(await fs.readFile(run+'/request-121.json','utf8')).request;
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const reply=JSON.parse(await fs.readFile(run+'/reply-121.json','utf8')).output;
const order=reply.command.workOrders[0],original=structuredClone(order);
const evidenceDirectory=state.evidence.map((e,i)=>({...e,number:i+1}));
const compile=(input,purpose=assignment.inputs.comparisonPurpose)=>compileRosterWorkflowExperimentV1({
  order:input,scope:assignment.scope,namespace:assignment.workId+':scene-contract-proof',evidenceDirectory,comparisonPurpose:purpose});
const out=await fs.mkdtemp(root+'/build/slice272-design-scene-contract-c12-');
const report={actualRequest:121,providerCalls:0,nativeCalls:0,originalWrites:0,
  injectedDesignIsProductionEvidence:false,checks:[]};
try{
  let failure;try{compile(order);}catch(error){failure=error;}
  assert.equal(failure?.code,'ROSTER_COMPARISON_SCENE_DESIGN_REQUIRED',
    'actual121 must not execute with prose-only design conditions and an implicit root source');
  assert.equal(failure.queryRepair?.resolutionRequired,'comparison_design_decision');
  const handoff=await import('../packages/roster-strategist/roster-workflow-order-failure-v1.mjs');
  assert.equal(handoff.isRosterWorkOrderCapabilityReturnV1({order,error:handoff.serializeRosterWorkOrderFailureV1(failure)}),true,
    'design-owned omissions must use the product owner-return lane, not create another parameter correction');
  report.checks.push('actual121_returns_to_design_owner_before_dispatch');

  const api=await import('../packages/roster-strategist/roster-comparison-scene-contract-v1.mjs');
  const purpose=structuredClone(assignment.inputs.comparisonPurpose);
  const relationships={baseEdgeDistances:[{unitId:'player2-raptor',targetUnitId:'marine-1',minimumMilliInches:8000,maximumMilliInches:8000},
    {unitId:'marauder-1',targetUnitId:'marine-1',minimumMilliInches:0,maximumMilliInches:8000}],unengagedUnitIds:['player2-raptor']};
  const conditions={relationshipConstraints:relationships,preserveSourceUnitIds:['goliath-1','medic-1']};
  purpose.value.version=3;
  purpose.value.sceneRequirementsByArm={current:structuredClone(conditions),alternative:structuredClone(conditions)};
  const design=await import('../packages/roster-strategist/roster-comparison-purpose-v1.mjs');
  const raw=Object.fromEntries(Object.keys(design.ROSTER_COMPARISON_PURPOSE_SCHEMA_V1.properties).map(k=>[k,purpose.value[k]]));
  assert(design.rosterComparisonPurposeFromProposalV1({value:{proposals:[{comparisonPurpose:raw}]}}),
    'new authored scene conditions must be accepted by the actual design reader');
  const legacy=structuredClone(raw);legacy.version=2;delete legacy.sceneRequirementsByArm;
  assert(design.rosterComparisonPurposeFromProposalV1({value:{proposals:[{comparisonPurpose:legacy}]}}),
    'old purpose stays readable without gaining a scene contract');
  const corrected=structuredClone(order),step=corrected.steps[0];
  let args=JSON.parse(step.argumentsJson);
  args.arguments.jointUnits=args.arguments.jointUnits.filter(u=>!conditions.preserveSourceUnitIds.includes(u.unitId));
  delete args.arguments.relationshipConstraints;
  const set=()=>{step.argumentsJson=JSON.stringify(args);};set();
  assert.throws(()=>compile(corrected,purpose),e=>e.code==='ROSTER_COMPARISON_SCENE_SOURCE_REQUIRED');
  args.base={kind:'branch',branchStateHash:'572efb191cc751705b21ee09d302c7fe554b616bb399fea3e4a4d1a444b4cc76'};set();
  const jobs=compile(corrected,purpose),selected=jobs[0].inputs.request.value;
  assert.deepEqual(selected.args.arguments.relationshipConstraints,relationships);
  assert(selected.argumentProjection.some(p=>p.rule==='design_owned_scene_requirements_v1'));
  assert.equal(selected.comparisonBinding.sceneRequirementsContractVersion,1);
  assert.deepEqual(selected.comparisonBinding.sceneRequirements,conditions);
  const conflicting=structuredClone(corrected),badArgs=JSON.parse(conflicting.steps[0].argumentsJson);
  badArgs.arguments.relationshipConstraints=JSON.parse(order.steps[0].argumentsJson).arguments.relationshipConstraints;
  conflicting.steps[0].argumentsJson=JSON.stringify(badArgs);
  assert.throws(()=>compile(conflicting,purpose),e=>e.code==='ROSTER_COMPARISON_SCENE_CONDITION_DRIFT');
  const moved=structuredClone(corrected),movedArgs=JSON.parse(moved.steps[0].argumentsJson);
  movedArgs.arguments.jointUnits.push(JSON.parse(order.steps[0].argumentsJson).arguments.jointUnits.find(u=>u.unitId==='goliath-1'));
  moved.steps[0].argumentsJson=JSON.stringify(movedArgs);
  assert.throws(()=>compile(moved,purpose),e=>e.code==='ROSTER_COMPARISON_SCENE_PRESERVED_UNIT_MOVED');
  report.checks.push('explicit_source_and_author_conditions_transported_without_retyping;weakened_distance_and_fixed_unit_repacking_rejected');

  const bound=structuredClone(selected.args);
  bound.arguments.relationshipConstraints.baseEdgeDistances[0].minimumMilliInches=0;
  assert.throws(()=>api.bindRosterComparisonSceneArgumentsV1({operation:'spatial',args:bound,binding:selected.comparisonBinding}),
    e=>e.code==='ROSTER_COMPARISON_SCENE_CONDITION_DRIFT');
  let nativeDispatches=0;
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:{labDescriptor:()=>({sourceStateHash:assignment.scope.source}),
    querySpatial:()=>{nativeDispatches++;throw Error('must stop before Native');}},store:{}});
  const injected=structuredClone(selected);
  injected.bindings=[{name:'injectedMinimum',pointer:'/arguments/relationshipConstraints/baseEdgeDistances/0/minimumMilliInches'}];
  const rejected=await executor.execute({workId:'actual121-runtime-injection',scope:assignment.scope,
    inputs:{request:{value:injected},injectedMinimum:{value:0,workId:'synthetic-binding-input',resultRef:'not-production'}}},
    {operationState:{},checkpointOperation:()=>{throw Error('must stop before pending Native');}});
  assert.equal(rejected.value.code,'ROSTER_COMPARISON_SCENE_CONDITION_DRIFT');
  assert.equal(rejected.value.executed,false);assert.equal(nativeDispatches,0);
  const native=JSON.parse(await fs.readFile(root+'/build/slice272-scene-relationships-c12-RRUHZP/result.json','utf8'));
  const result=native.actual_conditional_region.result,one=structuredClone(conditions);
  one.relationshipConstraints.baseEdgeDistances=one.relationshipConstraints.baseEdgeDistances.slice(0,1);
  const check=api.assessRosterComparisonSceneResultV1({operation:'spatial',queryKind:'space.solve_static_formation',
    binding:{...selected.comparisonBinding,sceneRequirements:one},receipt:{queryReceipt:{result}}});
  assert.equal(check.status,'conditions_witnessed');
  assert.equal(check.strategyComparisonProven,false);
  const malformed=structuredClone(result);malformed.formationOptions[0].relationshipAssessment.baseEdgeDistances[0].distanceMilliInches=1000;
  assert.equal(api.assessRosterComparisonSceneResultV1({operation:'spatial',queryKind:'space.solve_static_formation',
    binding:{...selected.comparisonBinding,sceneRequirements:one},receipt:{queryReceipt:{result:malformed}}}).status,'condition_mismatch');
  const empty=api.assessRosterComparisonSceneResultV1({operation:'spatial',queryKind:'space.solve_static_formation',
    binding:selected.comparisonBinding,receipt:{queryReceipt:{result:{optionCount:0,formationOptions:[]}}}});
  assert.equal(empty.status,'no_witness');assert.equal(empty.impossibilityProven,false);
  report.checks.push('runtime_recheck_rejects_bound_drift;saved_real_Native_witness_checked;false_pass_and_empty_search_not_comparison_success');
  assert.deepEqual(order,original);assert.deepEqual(await fs.readFile(directory+'/workflow.json'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
