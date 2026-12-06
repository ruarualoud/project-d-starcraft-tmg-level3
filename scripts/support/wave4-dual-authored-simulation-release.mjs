import {fingerprintNativeCodeV1} from './wave4-native-implementation-fingerprint-v1.mjs';
import path from 'node:path';
import {readFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createOfficialReleaseManifestV2,createOfficialReleaseResolverV2} from '../../packages/source-data/official-release-context-v2.mjs';
import {createSqliteOfficialReleaseStoreV1} from '../../packages/source-data/sqlite-official-release-store-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialHumanConfirmedRuntimeV2} from '../../packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../../packages/product-composition/wave3-human-match-v1.mjs';
import {loadWave4AgentMatchInputsV1} from './wave4-agent-match-host-v1.mjs';
import {loadStukovTaldarimSimulationSkills} from './wave4-stukov-taldarim-simulation-skills.mjs';
import {createWave4PvpScopedTableV1,WAVE4_ALARAK_SCOPE} from './wave4-pvp-scoped-table-v1.mjs';
import {createWave4ScopedNativeRuntime} from './wave4-turret-room-v1.mjs';
import {createWave3ComponentEngineeringAuthorityV1} from './wave3-room-boundary-fixture-v1.mjs';
import {createWave4PvpRosterCandidates} from '../compile-wave4-pvp-data-candidate.mjs';
import {candidateRoomRecipe} from '../../packages/product-composition/roster-planning-product-module-v1.mjs';
import {atomicWrite} from '../lib/development-context.mjs';

const sides=['player1','player2'];
const mission='faction_cards:mission_hold_position';
function candidate(sideKey,recipe) {
  if(recipe.nativeCandidateInput)return structuredClone(recipe.nativeCandidateInput);
  return {...recipe,sideKey,scaleId:'Standard',mineralBudget:2000,units:recipe.units.map(({upgradeNames,...unit})=>({
    ...unit,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))};
}
export function describeSimulationGeometry(state) {
  const profiles=new Map(state.officialModelBaseGeometryDataBundle.profiles.map(p=>[p.recordKey,p]));
  return state.pieces.map(piece=>{
    const p=profiles.get(piece.officialUnitRecordKey);
    if(!p)throw Error('SIMULATION_MODEL_GEOMETRY_UNBOUND:'+piece.officialUnitRecordKey);
    return {seatKey:piece.sideKey,unitInstanceId:piece.id,recordKey:p.recordKey,printedBase:p.printedBase,
      widthMillimetres:p.baseWidthMillimetres,depthMillimetres:p.baseDepthMillimetres,
      estimate:p.engineeringImageEstimate??null,sourceRecordHash:p.sourceRecordHash,
      models:piece.models.map(m=>({modelId:m.id,shape:m.baseShape,widthInches:m.baseWidthInches,depthInches:m.baseDepthInches}))};
  });
}

export async function publishWave4DualAuthoredSimulation({root,directory}) {
  const inputs=await loadWave4AgentMatchInputsV1(root);
  const source=inputs.context.manifest,pack=await loadStukovTaldarimSimulationSkills(root,source);
  const setup=(await loadWave3HumanMatchSetupsV1(root)).find(row=>row.scale==='Standard');
  const map=wave3HumanMapConfiguration(setup);
  const refs=Object.fromEntries(Object.entries(source.components).filter(([key,ref])=>ref&&inputs.artifacts[key])
    .map(([key,component])=>[component.ref,inputs.artifacts[key]]));
  const components={...source.components};
  function register(key,version,field,value) {
    const ref='simulation/'+key+'/'+value[field];
    refs[ref]=value;components[key]={ref,version,integrity:{field,value:value[field]}};
  }
  const implementation={};
  for(const file of ['scripts/support/wave4-dual-authored-simulation-release.mjs','scripts/support/wave4-pvp-scoped-table-v1.mjs',
    'scripts/support/wave4-turret-room-v1.mjs','packages/roster-strategist/pregame-scene-laboratory-v1.mjs','packages/product-composition/official-human-confirmed-runtime-v1.mjs',
    'packages/product-composition/official-current-product-match-runtime-v1.mjs','packages/product-composition/official-characteristic-status-component-runtime-v2.mjs']) {
    implementation[file]=createHash('sha256').update(await readFile(path.join(root,file))).digest('hex');
  }
  const nativeImplementation=await fingerprintNativeCodeV1(root,[
    'packages/authoritative-engine','packages/rule-atoms','packages/product-composition','packages/source-data',
    'scripts/support/wave4-turret-room-v1.mjs','scripts/support/wave4-pvp-scoped-table-v1.mjs',
    'scripts/support/wave4-dual-authored-simulation-release.mjs',
    'scripts/support/wave4-native-implementation-fingerprint-v1.mjs',
  ]);
  implementation.nativeCodeTree=nativeImplementation.implementationHash;
  await mkdir(directory,{recursive:true});
  await atomicWrite(path.join(directory,'native-implementation-'+nativeImplementation.implementationHash+'.public.json'),
    JSON.stringify(nativeImplementation,null,2)+'\n');
  const policy={purpose:'dual_authored_simulation',sourceManifestHash:source.manifestHash,datasetHash:inputs.dataset.datasetHash,
    geometryBundleHash:source.components.geometry.integrity.value,abilityScope:WAVE4_ALARAK_SCOPE,
    missionRecordKey:mission,deploymentRecordKey:setup.deploymentRecordKey,mapHash:hash(map),scale:'Standard',
    estimatedBasesAllowed:true,officialCompetitiveEligible:false,trainingTruth:false,implementation};
  const admission={...policy,admissionHash:hash(policy)};
  register('simulationAdmission','1.0.0','admissionHash',admission);
  register('strategySkills','1.0.0','hash',pack.manifest);
  const referenceArmyRecipes=Object.fromEntries(createWave4PvpRosterCandidates({talDarimStandard:true}).slice(2).reverse()
    .map((c,i)=>[sides[i],candidateRoomRecipe({...c,sideKey:sides[i]})]));
  function buildScene(roomId,recipes) {
    const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
      roomId,recipes,mapConfiguration:map,deploymentRecordKey:setup.deploymentRecordKey,missionRecordKey:mission,
      armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
    return createWave4PvpScopedTableV1({inputs,opening,candidates:sides.map(s=>candidate(s,recipes[s])),abilityScope:WAVE4_ALARAK_SCOPE});
  }
  const reference=buildScene('simulation-release-reference',referenceArmyRecipes);
  const missions=reference.state.officialMissionRuntimeDescriptor;
  if(!missions.supportedMissionRecordKeys.includes(mission))throw Error('SIMULATION_MISSION_UNAVAILABLE');
  register('missions',missions.version,'runtimeHash',missions);
  const owned=new WeakSet();
  function runtimeFor(state) {
    const spec=state.simulationRuntimeInputs;
    if(spec?.admissionHash!==admission.admissionHash)throw Error('SIMULATION_NATIVE_INPUTS_UNBOUND');
    const runtime=createOfficialHumanConfirmedRuntimeV2(createWave4ScopedNativeRuntime({inputs,runtimeInitialState:state,...spec.native}));
    owned.add(runtime);return runtime;
  }
  function bindScene(scene) {
    const {state,scenario,...native}=scene;
    return {...state,simulationRuntimeInputs:{admissionHash:admission.admissionHash,native}};
  }
  const referenceRuntime=runtimeFor(bindScene(reference));
  const factoryHash=hash({admission:admission.admissionHash,implementation,referenceRuntime:referenceRuntime.descriptor.runtimeHash});
  const runtimeFactory={factoryHash,create:({state})=>runtimeFor(state),owns:runtime=>owned.has(runtime)};
  register('rulesRuntime',referenceRuntime.descriptor.runtimeVersion,'factoryHash',runtimeFactory);
  const roomFactory={factoryHash:hash({factoryHash,mapHash:hash(map),mission}),
    verifyAuthority(value){
      const {receiptHash,...body}=value;
      const binding=body.dependencies?.dataSnapshot?.content?.releaseManifest;
      const state=body.state;
      if(!binding||binding.manifestHash!==body.releaseManifestHash||binding.components.simulationAdmission?.integrity.value!==admission.admissionHash
        ||body.conditionalEngineeringScenario?.admissionHash!==admission.admissionHash
        ||state.simulationRuntimeInputs.admissionHash!==admission.admissionHash||receiptHash!==hash(body)
        ||state.officialModelBaseGeometryDataBundle.bundleHash!==admission.geometryBundleHash
        ||hash(describeSimulationGeometry(state))!==hash(body.conditionalEngineeringScenario.geometry))
        throw Error('SIMULATION_LAB_AUTHORITY_INVALID');
      return true;
    },
    loadVerifiedSkills(manifest){if(manifest.hash!==pack.manifest.hash)throw Error('SIMULATION_SKILLS_UNBOUND');return structuredClone(pack);},
    create({roomId,recipes,mapConfiguration=map,missionRecordKey=mission,deploymentRecordKey=setup.deploymentRecordKey,
      releaseContext,serverSeatPlan}){
      if(hash(mapConfiguration)!==policy.mapHash||missionRecordKey!==mission||deploymentRecordKey!==setup.deploymentRecordKey||
        releaseContext.resources.simulationAdmission.admissionHash!==admission.admissionHash)throw Error('SIMULATION_SETUP_UNBOUND');
      const scene=buildScene(roomId,recipes),state=bindScene(scene);
      const geometry=describeSimulationGeometry(state);
      const {receiptHash,...body}=createWave3ComponentEngineeringAuthorityV1({context:releaseContext,state,
        scenario:{...scene.scenario,admissionHash:admission.admissionHash,geometry}});
      const result={...body,serverSeatPlan:serverSeatPlan??body.serverSeatPlan,compositionEvidence:{selectedMissionRecordKey:mission,
        selectedDeploymentRecordKey:setup.deploymentRecordKey,battlefieldMapManifestHash:state.board.battlefieldMapManifest.manifestHash}};
      return {...result,receiptHash:hash(result)};
    }};
  register('roomFactory','1.0.0','factoryHash',roomFactory);
  const manifest=createOfficialReleaseManifestV2({releaseId:source.releaseId+'-authored-simulation-'+admission.admissionHash.slice(0,12),
    dataset:inputs.dataset,snapshot:inputs.snapshot,sourceRevision:await inputs.read(source.source.sourceRevisionRef),
    snapshotRef:source.source.snapshotRef,datasetRef:source.source.datasetRef,sourceRevisionRef:source.source.sourceRevisionRef,
    sourcePolicy:source.source.policy,referenceSources:source.source.references,components});
  await mkdir(directory,{recursive:true});
  const store=createSqliteOfficialReleaseStoreV1({filename:path.join(directory,'releases.sqlite')});
  try{
    const resolver=createOfficialReleaseResolverV2({store,loadArtifact:ref=>Object.hasOwn(refs,ref)?refs[ref]:inputs.read(ref)});
    resolver.register(manifest);
    for(const purpose of ['simulation_planning','simulation_battle'])await resolver.resolve({releaseId:manifest.releaseId,purpose});
    await atomicWrite(path.join(directory,'admission.public.json'),JSON.stringify({manifest,admission},null,2)+'\n');
    return {resolver,manifest,admission,referenceArmyRecipes,map,pack,close:()=>store.close()};
  }catch(err){store.close();throw err;}
}
