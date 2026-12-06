// Concrete failure: the saved 18-model formation is geometrically legal, but
// not the design's eight-inch/unengaged entry. Restore only; no action replay.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {projectStaticFormationPlacementV1} from '../packages/online-agent-session/static-formation-relationships-v1.mjs';
const root=process.cwd(),run=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=run+'/workspace/decision-workflows/native-design-owner-c12';
const out=await fs.mkdtemp(root+'/build/slice272-scene-entry-c12-');
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const report={providerCalls:0,nativeActionsReplayed:0,newNativeActions:0,originalWrites:0,checks:[]};
try{
  const original=await fs.readFile(directory+'/workflow.json'),state=JSON.parse(original);
  let authority;
  for(const file of await fs.readdir(run+'/workspace/laboratory-sources')){
    if(!file.endsWith('.json.gz'))continue;
    const saved=JSON.parse(gunzipSync(await fs.readFile(run+'/workspace/laboratory-sources/'+file)));
    if(hash(saved.authority.state)===state.scope.source){authority=saved.authority;break;}
  }
  assert(authority,'frozen real authority must exist');
  const config=await read(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
  const lab=createPregameSceneLaboratoryV1({laboratoryId:'ticket27-s271-roster-workspace-lab',
    sourceRoomRef:{roomId:'ticket27-slice-271-roster-workspace-isolated-lab',stateRevision:0},
    sourceState:authority.state,matchBinding:authority.matchBinding,armyBuilderPort:builder,
    rulesRuntime:createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(authority.state)})})});
  const parent=(await read(directory+'/artifacts/a49af4db7d21e79a3a6ca37c5ce605c910b44701ec19070bcba5b292bbf1834b.json')).value;
  lab.restoreHypotheticalBranch({receipt:parent.receipt,base:parent.request.base,spec:parent.request.spec});
  const sourceRef='29e3dfe0f94856f84ce1866b49d97709442ce5ec0090e5ac9bd26d509ee27657';
  const source=await read(directory+'/artifacts/'+sourceRef+'.json');
  assert(source.value.receipt.hypotheticalPlacementAssessment.units.every(u=>u.resultStatus==='ok'));
  const work=state.work.find(w=>w.resultRef===sourceRef),selected=structuredClone(work.inputs.request.value);
  const requirements={relationshipConstraints:{baseEdgeDistances:[{unitId:'player2-raptor',targetUnitId:'marine-1',
    minimumMilliInches:8000,maximumMilliInches:8000}],unengagedUnitIds:['player2-raptor']},preserveSourceUnitIds:['goliath-1','medic-1']};
  const binding={...selected.comparisonBinding,schema:'roster_comparison_observation_binding_v1',
    purposeSource:{artifactRef:'injected-design-condition-not-production',evidenceNumber:829},arm:'shared',
    sceneRequirementsContractVersion:1,sceneRequirements:requirements};
  selected.comparisonBinding=binding;
  const saved=new Map(),store={load:async()=>structuredClone(state),get:async ref=>saved.has(ref)?structuredClone(saved.get(ref)):read(directory+'/artifacts/'+ref+'.json'),
    put:async value=>{const ref=hash(value);saved.set(ref,structuredClone(value));return ref;}};
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store,builderPort:builder});
  const result=await executor.execute({workId:work.id,scope:work.bindings,inputs:{request:{value:selected}}},
    {operationState:{completedRef:sourceRef},checkpointOperation:async()=>{}});
  assert.equal(result.value.comparisonSceneReadiness?.status,'not_ready',
    'restored legal formation must not bypass Native assessment of the declared entry conditions');
  assert.equal(result.value.status,'returned_to_model');
  assert.equal(result.value.comparisonSceneReadiness.strategyComparisonProven,false);
  report.invalidNativeAssessment=result.value.comparisonSceneReadiness;
  report.checks.push('actual_saved_legal_formation_rejected_as_wrong_comparison_entry_after_cold_restore');

  const {createRosterComparisonSceneGateV1}=await import('../packages/roster-strategist/roster-comparison-scene-entry-v1.mjs');
  const gate=createRosterComparisonSceneGateV1();
  const base={kind:'branch',branchStateHash:source.value.receipt.branchStateHash};
  assert.throws(()=>gate.enter({binding,laboratory:lab,base,contextRef:null}),e=>e.code==='ROSTER_COMPARISON_ENTRY_CONDITIONS_UNMET');
  let nativeQueries=0;
  const guarded=createRosterWorkflowLaboratoryExecutorV1({laboratory:{...lab,querySpatial:async args=>{
    nativeQueries++;return lab.querySpatial(args);}},store,builderPort:builder});
  const attempted=await guarded.execute({workId:'injected-observation-from-actual-wrong-scene',scope:work.bindings,
    inputs:{request:{value:{operation:'spatial',args:{base,queryKind:'attack_probability',argumentsJson:JSON.stringify({attackerUnitId:'player2-raptor',targetUnitId:'marine-1'})},
      experimentScope:selected.experimentScope,comparisonBinding:{...binding,role:'observation_candidate'},
      bindings:[],guards:[],resultGuards:[]}}}}, {operationState:{},checkpointOperation:async()=>{}});
  assert.equal(attempted.value.code,'ROSTER_COMPARISON_ENTRY_CONDITIONS_UNMET');
  assert.equal(attempted.value.executed,false);assert.equal(nativeQueries,0);
  report.checks.push('actual_executor_refuses_observation_on_wrong_entry_before_Native_dispatch');
  // Reuse the exact whole candidate previously measured by Native. This is an
  // explicit test projection, NOT another returned model choice or game move.
  const native=await read(root+'/build/slice272-scene-relationships-c12-RRUHZP/result.json');
  const parentSnapshot=lab.captureComparisonSnapshot({base:{kind:'branch',branchStateHash:parent.receipt.branchStateHash}});
  const projected=projectStaticFormationPlacementV1(parentSnapshot.state,native.actual_conditional_region.result.formationOptions[0].canonicalPlacement);
  const snapshot={...structuredClone(parentSnapshot),state:projected,baseStateHash:hash(projected)};
  const snapshots=new Map([[snapshot.baseStateHash,snapshot]]);
  const projectionLab={captureComparisonSnapshot:({base})=>structuredClone(snapshots.get(base.branchStateHash))};
  const validBase={kind:'branch',branchStateHash:snapshot.baseStateHash};
  const entry=gate.enter({binding,laboratory:projectionLab,base:validBase,contextRef:null});
  assert.equal(entry.assessment.status,'ready');
  assert.equal(entry.assessment.relationshipAssessment.baseEdgeDistances[0].distanceMilliInches,8000);
  assert(gate.sourcesMatch({...binding,sceneRequirementsByArm:{current:requirements,alternative:requirements}},[
    {arm:'current',value:{status:'completed',contextRef:null,comparisonSceneEntry:entry}},
    {arm:'alternative',value:{status:'completed',contextRef:null,comparisonSceneEntry:entry}}]));
  assert.equal(gate.sourcesMatch(binding,[{arm:'current',value:{status:'completed'}}]),false);
  report.checks.push('same_Native_kernel_verifies_saved_eight_inch_whole_formation');
  // Transport-only injected transition: after the action geometry may change.
  // Initial requirements must not be re-imposed on a settled charge endpoint.
  const badSnapshot=lab.captureComparisonSnapshot({base});snapshots.set(badSnapshot.baseStateHash,badSnapshot);
  const receipt={resultStatus:'ok',sourceStateHash:snapshot.sourceStateHash,parentStateHash:snapshot.baseStateHash,branchStateHash:badSnapshot.baseStateHash};
  const inherited=gate.advance({binding,entry,receipt,contextRef:null});
  assert.equal(inherited.entryStateHash,snapshot.baseStateHash);
  assert.equal(gate.enter({binding,laboratory:projectionLab,base,contextRef:null}).entryStateHash,snapshot.baseStateHash);
  const cold=createRosterComparisonSceneGateV1();
  assert.equal(cold.restoreNative({binding,entry:inherited,receipt,laboratory:projectionLab,contextRef:null}),true);
  assert.equal(cold.enter({binding,laboratory:projectionLab,base,contextRef:null}).entryStateHash,snapshot.baseStateHash);
  assert.throws(()=>cold.enter({binding:{...binding,purposeSource:{...binding.purposeSource,artifactRef:'other-design'}},
    laboratory:projectionLab,base,contextRef:null}),e=>e.code==='ROSTER_COMPARISON_ENTRY_CONDITIONS_UNMET');
  const reset=cold.constructed({binding,laboratory:projectionLab,base,parentBase:validBase,contextRef:null});
  assert.equal(reset.status,'not_ready');
  assert.throws(()=>cold.enter({binding,laboratory:projectionLab,base,contextRef:null}),e=>e.code==='ROSTER_COMPARISON_ENTRY_CONDITIONS_UNMET');
  report.checks.push('injected_native_continuation_and_cold_restore_keep_entry_not_reimpose_it;another_design_or_geometry_reconstruction_cannot_reuse_witness');
  assert.deepEqual(await fs.readFile(directory+'/workflow.json'),original);
  assert.deepEqual(await read(directory+'/artifacts/'+sourceRef+'.json'),source);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error}));
