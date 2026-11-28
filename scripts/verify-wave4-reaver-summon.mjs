import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {createWave4TurretRoundScene} from './support/wave4-turret-round-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {createOfficialReleaseRosterStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {getOfficialReleaseModelBaseGeometryBundleV2} from '../packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {OFFICIAL_REAVER_PARENT_CAPACITY_ATOM,OFFICIAL_REAVER_SUMMON_IDS} from '../packages/source-data/official-reaver-summon-source-v1.mjs';
import {assertOfficialParentScopedSummonCapacityV1} from '../packages/rule-atoms/official-summon-rules-kernel-v1.mjs';
import {describeNativeActionFormV1,compileNativeActionFormValuesV1} from '../packages/client-domain/native-action-form-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4ReaverInputs(root,{includeScarabGeometry:true});
assert.equal(inputs.scarabGeometryEstimates.length,3);
assert.throws(() => getOfficialReleaseModelBaseGeometryBundleV2({...inputs.context,allowEngineeringEstimatedGeometry:false}),
  /ENGINEERING_IMAGE_GEOMETRY_NOT_ADMITTED/);
const largeId = 'unit:reaver/large-any-phase@1';
const capacityId = 'unit:reaver/limited-artificial-intelligence-any-phase@1';
const ids = [largeId, capacityId, ...OFFICIAL_REAVER_SUMMON_IDS];
const unit = (id, key, upgradeNames = []) => ({
  unitInstanceId: id, recordKey: 'army_units:' + key, compositionKind: 'small',
  upgrades: upgradeNames.map(upgradeName => ({upgradeName})),
});
const built = createOfficialReleaseRosterStateV2({
  context: inputs.context, sourceDefinitionIds: ids, characteristicDefinitionIds: [largeId],
  unitLifecycleDefinitionIds: OFFICIAL_REAVER_SUMMON_IDS, includeMelee: true, includeAbilitySourcePhases: true,
  canonicalResourceTypes: true,
  candidatesBySide: {
    player1: {sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: ['tactical_cards:gateway'],
      units: [unit('parent','reaver',['Solarite Scarab','Phasing Scarab']), unit('core','zealot')]},
    player2: {sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:terran_armed_forces', tacticalCardRecordKeys: ['tactical_cards:armory'],
      units: [unit('enemy','marine')]},
  },
});
assert.equal(built.state.officialSummonDataBundle.currentDeploymentDefinitions.length,3);
assert.equal(built.state.officialGeneratedUnitDataBundle.profiles.length,3);
const {state: template} = createWave4TurretRoundScene(inputs);
const boardFacts = [
  'round','firstPassSideByPhase','scores','gameOver','terminal',
  'engagementScale','armyBuildingEngagementScale','board','officialModelGapTransitPolicy',
  'officialMissionRuntimeDescriptor','officialMissionSupplyProfile','supplyLossLedger',
  'officialMissionRuntimeState','officialMissionDeploymentDraftDataBundle','officialMissionEffectCatalogue',
  'officialFactionArmyEligibilityDataBundle',
];
const state = {
  ...Object.fromEntries(boardFacts.map(key=>[key,structuredClone(template[key])])), ...built.state,
  phase: 'start_of_round', stage: 'mission_start_of_round',
  activeSideKey: 'player1', firstPlayerSideKey: 'player1', phaseFirstActorByRound: {}, log: [],
  officialDeploymentGeometryBinding: structuredClone(inputs.seed.state.officialDeploymentGeometryBinding),
};
for (const piece of state.pieces) {
  const [x,y] = {parent:[12,12], core:[10,22], enemy:[29,14]}[piece.id];
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  piece.models.forEach((model,index) => {
    const spacing = model.baseWidthInches + 0.05;
    const slot = piece.models.length === 6 ? [1,0,2,3,4,5][index] : index;
    const triangle = piece.models.length === 3;
    const dx = triangle && index === 2 ? spacing / 2 : slot % 3 * spacing;
    const dy = triangle && index === 2 ? spacing * Math.sqrt(3)/2 : Math.floor(slot/3)*spacing;
    Object.assign(model,{isOnField:true,elevation:'ground_level',xInches:x+dx,yInches:y+dy});
  });
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-reaver-summon'});
const resume = process.argv.find(arg => arg.startsWith('--resume='))?.slice(9);
const base = resume ? path.resolve(root,resume) : await fs.mkdtemp(path.join(root,'build/wave4-web/reaver/summon-'));
assert.ok(base.startsWith(path.join(root,'build/wave4-web/reaver/summon-')));
const results = [];
const prior = resume ? await fs.readFile(path.join(base,'selected-case.public.json'),'utf8')
  .then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return null;throw error;}) : null;
const selection = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const variants = selection ? OFFICIAL_REAVER_SUMMON_IDS.filter(id => id.endsWith('/'+selection+'-movement-phase@1')) : OFFICIAL_REAVER_SUMMON_IDS;
assert.ok(variants.length);
console.log(JSON.stringify({directoryRef:path.relative(root,base)}));
for (const definitionId of variants) {
  const variant = definitionId.split('/')[1].split('-movement')[0];
  const roomId = 'wave4-reaver-summon-'+variant, directory = path.join(base,variant);
  const bound = await bindWave4TurretRoom({
    inputs, state, directory, sourceDefinitionIds: ids, characteristicRuntimeDefinitionIds:[largeId],
    roundDefinitionIds: ids, roundControl: true,
    runtimeOptions: {includeRanged:true,includeMelee:true,includeReleasePhaseControl:true},
    scenario: {kind:'wave4_reaver_summon_engineering_pose',variant,estimatedScarabDiameterMillimetres:50,fullMatchAdmission:false},
  });
  assert.ok(bound.runtime.descriptor.executableRuleAtomIds.includes(OFFICIAL_REAVER_PARENT_CAPACITY_ATOM));
  const completed = prior?.results.find(row=>row.definitionId===definitionId);
  if (completed) {
    const native = bound.open({readOnly:true});
    try {
      await native.restoreDependencies(roomId,bound.authority);
      const head = await native.store.loadRoom(roomId);
      assert.equal(head.envelope.stateHash,completed.stateHash);
      assert.equal(head.stateRevision,completed.signedActions);
      assert.ok(completed.readOnlyColdReplay && completed.capacityConsumerVerified);
      results.push(completed);
      console.log(JSON.stringify({variant,stateRevision:head.stateRevision,resumedFromCompletedProof:true}));
    } finally { native.close(); }
    continue;
  }
  const declined = variant === 'solarite-scarab';
  let native = bound.open(), final, childId;
  const actions = [];
  try {
    const seats = await native.create(roomId,bound.authority);
    const commit = async ({domain,parameters,finite}) => {
      const head = await native.store.loadRoom(roomId);
      const action = domain || finite;
      const accepted = await native.commit({roomId,credential:seats[action.sideKey || head.envelope.state.activeSideKey],
        operationKey:'step-'+head.stateRevision,
        ...(domain ? {select:row=>row.domainId===domain.domainId,parameters:()=>parameters}
          : {kind:'finite',select:row=>row.action.actionType===finite.actionType &&
            (finite.actionType!=='choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey==='player1')}),
      });
      assert.equal(accepted.idempotentReplayVerified,true);
      actions.push(action.actionType);
      return native.store.loadRoom(roomId);
    };
    const getMenu = head => bound.runtime.enumerate(head.envelope.state,{matchBinding:head.envelope.matchBinding});
    let head = await native.store.loadRoom(roomId);
    if (head.stateRevision === 0) {
      head = await commit({finite:getMenu(head).candidates.find(row=>row.actionType==='resolve_mission_start_of_round')});
    } else actions.push('resolve_mission_start_of_round');
    if (head.stateRevision === 1) {
      head = await commit({finite:getMenu(head).candidates.find(row=>row.actionType==='choose_first_actor' && row.sourceAction.chosenFirstActorSideKey==='player1')});
    } else actions.push('choose_first_actor');
    assert.equal(head.stateRevision,2);
    const domain = getMenu(head).parameterDomains.find(row=>row.definitionId===definitionId && row.pieceId==='parent');
    assert.ok(domain,'REAVER_SUMMON_DOMAIN_MISSING:'+definitionId);
    let unwrapped = domain;
    while (unwrapped.sourceDomain) unwrapped = unwrapped.sourceDomain;
    const placement = unwrapped.constraints.summonPlacement;
    assert.equal(placement.modelIds.length,1);
    const parameters = {activeUnitId:'parent',paymentCardInstanceIds:[],
      parentContactModelId:placement.parentContactModelIds[0],
      placementPlan:{leadingModelId:placement.modelIds[0],placements:[
        {modelId:placement.modelIds[0],xMilliInches:15938,yMilliInches:12000,rotationDegrees:0},
      ]}};
    const form = describeNativeActionFormV1(domain);
    assert.equal(form.supported,true,JSON.stringify(form.missing));
    const compiled = compileNativeActionFormValuesV1(form,parameters);
    assert.equal(compiled.complete,true);
    assert.deepEqual(compiled.parameters,parameters);
    const invalid = structuredClone(parameters);
    invalid.placementPlan.leadingModelId = 'alien-model';
    assert.equal(compileNativeActionFormValuesV1(form,invalid).complete,false);
    head = await commit({domain,parameters});
    childId = placement.createdPieceId;
    const deployed = head.envelope.state.pieces.find(row=>row.id===childId);
    assert.ok(deployed.isSummoned && deployed.isOnField && !deployed.isInReserves);
    assert.equal(deployed.currentSupply,0);
    assert.equal(deployed.summonParentPieceId,'parent');
    assert.equal(deployed.models[0].baseWidthInches,1.969);
    assert.equal(head.envelope.state.pendingOfficialSummonedAction.purpose,'immediate_move');
    const moveMenu = getMenu(head);
    if (declined) head = await commit({finite:moveMenu.candidates.find(row=>row.actionType==='decline_summoned_move')});
    else {
      const move = moveMenu.parameterDomains.find(row=>row.actionType==='move' && row.pieceId===childId);
      assert.ok(move);
      head = await commit({domain:move,parameters:{leadingModelId:deployed.models[0].id,
        path:[{xMilliInches:16938,yMilliInches:12000,elevation:'ground',supportTerrainIds:[]}],placements:[]}});
    }
    const after = head.envelope.state;
    const child = after.pieces.find(row=>row.id===childId);
    assert.equal(child.models[0].xInches,declined ? 15.938 : 16.938);
    assert.equal(child.activatedPhases.movement,true);
    assert.equal(after.selectedRosterActivationWindow.pieceId,'parent');
    assert.equal(after.pendingOfficialSummonedAction,undefined);
    const alternateSummonId = OFFICIAL_REAVER_SUMMON_IDS.find(id=>id!==definitionId);
    assert.ok(!getMenu(head).parameterDomains.some(row=>row.definitionId===alternateSummonId && row.pieceId==='parent'));
    const parent = after.pieces.find(row=>row.id==='parent');
    const source = after.officialSummonDataBundle.currentDeploymentDefinitions.find(row=>row.sourceDefinitionId===alternateSummonId);
    assert.throws(()=>assertOfficialParentScopedSummonCapacityV1(after,parent,source),/SUMMON_PARENT_CAPACITY_EXHAUSTED/);
    final = head;
  } finally { native.close(); }
  native = bound.open({readOnly:true});
  try {
    await native.restoreDependencies(roomId,bound.authority);
    const replay = await native.store.loadReplayBundle(roomId);
    const journal = replay.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const verification = native.engine.replay({initialEnvelope:replay.initialEnvelope,journal});
    assert.equal(verification.ok,true);
    assert.deepEqual(verification.envelope,final.envelope);
  } finally { native.close(); }
  results.push({variant,definitionId,roomId,childId,directoryRef:path.relative(root,directory),
    signedActions:final.stateRevision,stateHash:final.envelope.stateHash,actions,declined,
    capacityConsumerVerified:true,formFromNativeDomainVerified:true,
    zeroSupplyAndSummonPhaseLockPreserved:true,readOnlyColdReplay:true});
  console.log(JSON.stringify({variant,signedActions:final.stateRevision,declined}));
}
const proof = {schema:'starcraft_tmg_wave4_reaver_summon_v1',status:'passed_scoped',results,sourceHeldDefinitions:39,
  engineeringScarabGeometry:inputs.scarabGeometryEstimates,fullMatchAdmission:false,modelCalls:0,trainingTruth:false};
const file = selection ? path.join(base,'selected-case.public.json') : path.join(root,'docs/development/wave4/evidence/reaver-summon.public.json');
await atomicWrite(file,JSON.stringify(proof,null,2)+'\n');
