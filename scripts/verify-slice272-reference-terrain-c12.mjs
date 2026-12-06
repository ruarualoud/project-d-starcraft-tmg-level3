// Reproduce B's real clear-terrain reference -> unchanged candidate map failure.
// Frozen sources and Native Rules only; no Provider, room or workflow writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {compilePregameSceneProjectionV1} from '../packages/roster-strategist/pregame-scene-projection-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1,compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=process.cwd(),run=path.join(root,'build/slice272-product-generation-v645-UqljZ4');
const dir=path.join(run,'workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),temporary=new Map();
const get=async ref=>temporary.get(ref)??JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const report={providerCalls:0,productionWrites:0,source:'B real 5a672f6a / 5a29a76f / 3bece944',status:'running'};
try{
  const failure=(await get('5a29a76fe695ab6a1a7421cbb53b679800c55704f2339407833ab8643589f69f')).value;
  const method=(await get('5a672f6aa3769488e21ebe6863590ac598644164454a9c1d192d632c2bbbe462')).value.workOrders[0];
  const baseline=(await get('3bece9446b6baf3adb7f8a23373a5f06d0ebd44cab80fa2607b03d41fb7547e5')).value;
  const candidate=failure.detail.candidateReceipt,originalArgs=JSON.parse(method.steps[0].argumentsJson);
  const sources=new Map();
  for(const file of await fs.readdir(run+'/workspace/laboratory-sources'))if(file.endsWith('.json.gz')){
    const s=JSON.parse(gunzipSync(await fs.readFile(run+'/workspace/laboratory-sources/'+file)));
    sources.set(hash(s.authority.state),s.authority);
  }
  const {fixtureRoot}=JSON.parse(await fs.readFile(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json','utf8'));
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:fixtureRoot});
  const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
  const makeLab=d=>{const authority=sources.get(d.sourceStateHash);assert(authority,'Saved real source required');
    return createPregameSceneLaboratoryV1({laboratoryId:d.laboratoryId,sourceRoomRef:d.sourceRoomRef,
      sourceState:authority.state,matchBinding:authority.matchBinding,armyBuilderPort:builder,
      rulesRuntime:createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(authority.state)})})});};
  const reference=makeLab(baseline.receipt),target=makeLab(candidate.laboratory),saved=new Map();
  for(const event of state.events.filter(e=>e.type==='result_saved')){
    if(state.work.find(w=>w.id===event.workId)?.role!=='roster_workflow_tool')continue;
    const v=(await get(event.resultRef)).value;
    if(v?.contextRef==null&&v.receipt?.branchStateHash&&v.receipt.sourceStateHash===baseline.receipt.sourceStateHash)
      saved.set(v.receipt.branchStateHash,v);
  }
  const restored=new Set();
  async function restoreBranch(h){if(restored.has(h))return;const v=saved.get(h);assert(v,'Missing original branch '+h);
    if(v.request.base?.kind==='branch')await restoreBranch(v.request.base.branchStateHash);
    if(v.operation==='formation_scene')reference.restoreFormationSelectionBranch({receipt:v.receipt,base:v.request.base});
    else if(v.operation==='native_action')reference.restoreNativeActionBranch({receipt:v.receipt,base:v.request.base});
    else if(v.operation==='project_scene')reference.restoreProjectedScenarioBranch({receipt:v.receipt,base:v.request.base});
    else reference.restoreHypotheticalBranch({receipt:v.receipt,spec:v.request.spec,base:v.request.base});
    restored.add(h);
  }
  await restoreBranch(originalArgs.comparisonScene.referenceStateRef.stateHash);
  const store={get,load:async()=>state,put:async v=>{const ref=hash(v);temporary.set(ref,structuredClone(v));return ref;}};
  const draft=await get(state.draftRef);
  // The actual draft's candidate field is authoritative, not a reconstructed list.
  const input=draft.candidateInput??draft.draft?.candidateInput;assert(input,'Current draft input required');
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:reference,store,builderPort:builder,
    getCandidateInput:async()=>input,createCandidateLaboratory:async c=>{assert.equal(hash(c),candidate.candidateInputHash);return target;}});
  const execute=async(id,operation,args)=>{
    const order={...structuredClone(method),orderId:id,steps:[{stepId:'tool',operation,argumentsJson:JSON.stringify(args),bindings:[],guards:[],publicReason:'Reproduce the saved explicit controlled-comparison request'}],completionStepId:'tool'};
    order.experimentScope.comparisonBinding=null; // isolated gate, no production measurement admission
    const [job]=compileRosterWorkflowExperimentV1({scope:state.scope,namespace:id,evidenceDirectory:state.evidence,order});
    return executor.execute({...job,workId:job.id,scope:structuredClone(state.scope)},{checkpointOperation:async()=>{}});
  };
  const rejected=await execute('original-environment','candidate_context',originalArgs);
  assert.equal(rejected.value.code,'PREGAME_LAB_SCENE_PROJECTION_ENVIRONMENT_MISMATCH');
  report.originalFailureReproduced=true;
  const selectedArgs=structuredClone(originalArgs);selectedArgs.comparisonScene.terrainPolicy='copy_reference';
  const projected=await execute('explicit-reference-terrain','candidate_context',selectedArgs);
  assert.equal(projected.value.status,'completed',JSON.stringify({code:projected.value.code,detail:projected.value.detail}));
  const receipt=projected.value.receipt.sceneProjectionReceipt,base={kind:'branch',branchStateHash:receipt.branchStateHash};
  const before=reference.captureSceneLayout({base:baseline.request.base}),after=target.captureSceneLayout({base});
  assert.equal(after.boardHash,before.boardHash);assert.notEqual(after.boardHash,target.captureSceneLayout().boardHash);
  for(const u of before.units.filter(u=>u.onTable))assert.deepEqual(after.units.find(v=>v.unitId===u.unitId).modelPositions,u.modelPositions);
  assert(receipt.hypotheticalPlacementAssessment.units.every(u=>u.resultStatus==='ok'));
  assert.equal(receipt.sceneProjection.terrainPreserved,false);
  assert.equal(receipt.sceneProjection.globalRosterSuperiorityProven,false);
  const beforeState=reference.captureComparisonSnapshot({base:baseline.request.base}).state;
  const afterState=target.captureComparisonSnapshot({base}).state;
  const sourceState=target.captureComparisonSnapshot().state;
  assert.deepEqual(afterState.board,beforeState.board);
  for(const side of Object.keys(sourceState.players))assert.deepEqual(afterState.players[side],
    {...sourceState.players[side],passedPhases:afterState.players[side].passedPhases},'No source resources/history transferred');
  assert.notDeepEqual(afterState.pieces.find(p=>p.id==='marauder-1'),beforeState.pieces.find(p=>p.id==='marauder-1'));
  const rebuilt=makeLab(candidate.laboratory);rebuilt.restoreProjectedScenarioBranch({receipt,base:{kind:'source'}});
  assert.deepEqual(rebuilt.captureComparisonSnapshot({base}).state,afterState,'Cold restore exact state');
  assert.throws(()=>compilePregameSceneProjectionV1({reference:before,target:{...target.captureSceneLayout(),round:9},
    changedUnits:[],unlistedUnits:'off_table',terrainPolicy:'copy_reference'}),/ENVIRONMENT_MISMATCH/);
  const differentMap=structuredClone(target.captureSceneLayout());differentMap.terrainEnvironment.nonTerrainHash='different-map';
  assert.throws(()=>compilePregameSceneProjectionV1({reference:before,target:differentMap,
    changedUnits:[],unlistedUnits:'off_table',terrainPolicy:'copy_reference'}),/ENVIRONMENT_MISMATCH/);
  assert.throws(()=>compilePregameSceneProjectionV1({reference:before,target:target.captureSceneLayout(),
    changedUnits:[],unlistedUnits:'off_table',terrainPolicy:'ignore'}),/INPUT_INVALID/);
  report.coldRestore=true;report.exactPositions=true;report.referenceTerrainExplicit=true;
  report.projectionReceipt=receipt;
  const inspected=await execute('paired-inspect','inspect',{stateRef:projected.value.stateRef});
  const domain=inspected.value.receipt.actionSpace.parameterDomains.find(d=>d.actionType==='fight'
    &&d.pieceId===baseline.request.attackerUnitId&&d.weaponName==='Claws');assert(domain);
  const check=await execute('paired-survival','probability',{stateRef:projected.value.stateRef,
    attackerUnitId:baseline.request.attackerUnitId,targetUnitId:baseline.request.targetUnitId,
    domainId:domain.domainId,parameters:baseline.request.parameters});
  assert.equal(check.value.status,'completed',JSON.stringify({code:check.value.code,detail:check.value.detail}));
  assert.equal(check.value.receipt.resultStatus,'ok');
  report.alternativeEstimate=check.value.receipt.estimate;report.baselineEstimate=baseline.receipt.estimate;
  assert.equal(reference.proveMutationZero().sourceStateMutationCount,0);assert.equal(target.proveMutationZero().sourceStateMutationCount,0);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'/build/slice272-reference-terrain-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
