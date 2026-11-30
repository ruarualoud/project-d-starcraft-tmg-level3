import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {createWave4TurretRoundScene} from './support/wave4-turret-round-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {createOfficialReleaseRosterStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {getOfficialReleaseModelBaseGeometryBundleV2} from '../packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {OFFICIAL_REAVER_PARENT_CAPACITY_ATOM,OFFICIAL_REAVER_SUMMON_IDS,OFFICIAL_REAVER_SCARAB_DEFINITION_ID,
  OFFICIAL_REAVER_MICROFACTORY_DEFINITION_ID,OFFICIAL_REAVER_ROUND_OVERRIDE_ATOM} from '../packages/source-data/official-reaver-summon-source-v1.mjs';
import {OFFICIAL_SCARAB_TIMED_LIFE_DEFINITION_IDS} from '../packages/source-data/official-holo-round-end-source-v1.mjs';
import {assertOfficialParentScopedSummonCapacityV1} from '../packages/rule-atoms/official-summon-rules-kernel-v1.mjs';
import {hasOfficialRoundOnceGameOverrideV1} from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import {createOfficialRelocationFamilyAdapterV1, OFFICIAL_REAVER_SIEGE_TRIANGULATION_DEFINITION_ID,
  OFFICIAL_REAVER_CHILD_CONTINUATION_ATOM} from '../packages/product-composition/official-relocation-family-adapter-v1.mjs';
import {describeNativeActionFormV1,compileNativeActionFormValuesV1} from '../packages/client-domain/native-action-form-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4ReaverInputs(root,{includeScarabGeometry:true});
assert.equal(inputs.scarabGeometryEstimates.length,3);
assert.throws(() => getOfficialReleaseModelBaseGeometryBundleV2({...inputs.context,allowEngineeringEstimatedGeometry:false}),
  /ENGINEERING_IMAGE_GEOMETRY_NOT_ADMITTED/);
const largeId = 'unit:reaver/large-any-phase@1';
const capacityId = 'unit:reaver/limited-artificial-intelligence-any-phase@1';
const microfactory = process.argv.includes('--microfactory');
const siegeTriangulation = process.argv.includes('--siege-triangulation');
assert.ok(!microfactory || !siegeTriangulation);
const timedLife = microfactory || siegeTriangulation || process.argv.includes('--timed-life');
const siegeId = OFFICIAL_REAVER_SIEGE_TRIANGULATION_DEFINITION_ID;
const roundEndIds = timedLife ? OFFICIAL_SCARAB_TIMED_LIFE_DEFINITION_IDS : [];
const lifecycleIds = microfactory
  ? [...OFFICIAL_REAVER_SUMMON_IDS,OFFICIAL_REAVER_MICROFACTORY_DEFINITION_ID] : OFFICIAL_REAVER_SUMMON_IDS;
const ids = [largeId, capacityId, ...lifecycleIds, ...roundEndIds, ...(siegeTriangulation ? [siegeId] : [])];
const unit = (id, key, upgradeNames = []) => ({
  unitInstanceId: id, recordKey: 'army_units:' + key, compositionKind: 'small',
  upgrades: upgradeNames.map(upgradeName => ({upgradeName})),
});
const built = createOfficialReleaseRosterStateV2({
  context: inputs.context, sourceDefinitionIds: ids, characteristicDefinitionIds: [largeId],
  unitLifecycleDefinitionIds: lifecycleIds, includeMelee: true, includeAbilitySourcePhases: true,
  ...(timedLife ? {unitRoundEndDefinitionIds:roundEndIds} : {}),
  ...(siegeTriangulation ? {relocationDefinitionIds:[siegeId]} : {}),
  canonicalResourceTypes: true,
  candidatesBySide: {
    player1: {sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:nerazim', tacticalCardRecordKeys: microfactory
        ? ['tactical_cards:gateway','tactical_cards:nexus'] : ['tactical_cards:gateway'],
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
const mode = microfactory ? 'microfactory' : siegeTriangulation ? 'siege' : timedLife ? 'timed-life' : 'summon';
const runPrefix = path.join(root, 'build/wave4-web/reaver', mode + '-');
const base = resume ? path.resolve(root,resume) : await fs.mkdtemp(runPrefix);
assert.ok(base.startsWith(runPrefix));
const results = [];
const prior = resume ? await fs.readFile(path.join(base,'selected-case.public.json'),'utf8')
  .then(JSON.parse).catch(error=>{if(error.code==='ENOENT')return null;throw error;}) : null;
const selection = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const variants = microfactory ? [OFFICIAL_REAVER_SCARAB_DEFINITION_ID] : selection
  ? OFFICIAL_REAVER_SUMMON_IDS.filter(id => id.endsWith('/'+selection+'-movement-phase@1')) : OFFICIAL_REAVER_SUMMON_IDS;
assert.ok(variants.length);
console.log(JSON.stringify({directoryRef:path.relative(root,base)}));
for (const definitionId of variants) {
  const variant = definitionId.split('/')[1].split('-movement')[0];
  const roomId = 'wave4-reaver-'+mode+'-'+variant, directory = path.join(base,variant);
  const bound = await bindWave4TurretRoom({
    inputs, state, directory, sourceDefinitionIds: ids, characteristicRuntimeDefinitionIds:[largeId],
    roundDefinitionIds: ids, roundControl: true,
    runtimeOptions: {includeRanged:true,includeMelee:true,includeReleasePhaseControl:true},
    scenario: {kind:microfactory ? 'wave4_reaver_microfactory' : siegeTriangulation ? 'wave4_reaver_siege_triangulation'
      : timedLife ? 'wave4_reaver_timed_life_round' : 'wave4_reaver_summon_engineering_pose',
      variant,estimatedScarabDiameterMillimetres:50,fullMatchAdmission:false},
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
  let native = bound.open(), final, childId, roundEnd, override, siege;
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
    let summonHead;
    if (timedLife && head.stateRevision >= 4) {
      const replayBundle = await native.store.loadReplayBundle(roomId);
      const journal = replayBundle.privateJournal.filter(row=>row.payload.type==='accepted_transition')
        .map(row=>row.payload.payload.receipt);
      assert.equal(journal.length,head.stateRevision);
      const prefix = native.engine.replay({initialEnvelope:replayBundle.initialEnvelope,journal:journal.slice(0,4)});
      assert.equal(prefix.ok,true);
      summonHead = {envelope:prefix.envelope};
      childId = prefix.envelope.state.pieces.find(row=>row.summonSourceDefinitionId===definitionId)?.id;
      assert.ok(childId);
      actions.push(...journal.map(row=>row.action.actionType));
      console.log(JSON.stringify({variant,resumedFromRevision:head.stateRevision}));
    } else {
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
      summonHead = head;
    }
    const after = summonHead.envelope.state;
    const child = after.pieces.find(row=>row.id===childId);
    assert.equal(child.models[0].xInches,declined ? 15.938 : 16.938);
    assert.equal(child.activatedPhases.movement,true);
    assert.equal(after.selectedRosterActivationWindow.pieceId,'parent');
    assert.equal(after.pendingOfficialSummonedAction,undefined);
    const alternateSummonId = OFFICIAL_REAVER_SUMMON_IDS.find(id=>id!==definitionId);
    assert.ok(!getMenu(summonHead).parameterDomains.some(row=>row.definitionId===alternateSummonId && row.pieceId==='parent'));
    const parent = after.pieces.find(row=>row.id==='parent');
    const source = after.officialSummonDataBundle.currentDeploymentDefinitions.find(row=>row.sourceDefinitionId===alternateSummonId);
    assert.throws(()=>assertOfficialParentScopedSummonCapacityV1(after,parent,source),/SUMMON_PARENT_CAPACITY_EXHAUSTED/);
    if (timedLife) {
      const removalDefinitionId = 'unit:'+variant.replaceAll('-','_')+'/timed-life-any-phase@1';
      for (let step = 0; step < 36; step++) {
        const world = head.envelope.state;
        if (world.round === 2 && world.phase === 'movement') break;
        const menu = getMenu(head);
        if (siegeTriangulation && world.phase==='assault' && world.activeSideKey==='player1'
          && !world.activeAbilityUseHistory?.some(row=>row.routeId===siegeId&&row.pieceId==='parent')) {
          const domain = menu.parameterDomains.find(row=>row.definitionId===siegeId&&row.pieceId==='parent');
          if (domain) {
            assert.ok(bound.runtime.descriptor.executableRuleAtomIds.includes(OFFICIAL_REAVER_CHILD_CONTINUATION_ATOM));
            let raw = domain;
            while (raw.sourceDomain) raw=raw.sourceDomain;
            const moving = world.pieces.find(row=>row.id===childId);
            assert.equal(raw.constraints.movingChildPieceId,childId);
            assert.equal(raw.constraints.maxDistanceMilliInches,5000);
            const resolution = createOfficialRelocationFamilyAdapterV1(world.officialRelocationFamilySourceBundle);
            const unrelated = {...world,pieces:world.pieces.map(row=>row.id===childId?{...row,summonParentPieceId:'other-reaver'}:row)};
            assert.ok(!resolution.legalSpace(unrelated).parameterDomains.some(row=>row.definitionId===siegeId));
            const model = moving.models[0], start = Math.round(model.xInches*1000);
            const move = distance => {
              const end={xMilliInches:start+distance,yMilliInches:12000,elevation:'ground',supportTerrainIds:[]};
              return {leadingModelId:model.id,path:[end],placements:[{modelId:model.id,...end,rotationDegrees:0}],
                paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.enum[0]};
            };
            assert.throws(()=>bound.runtime.instantiate(world,domain,move(5002)),/RELOCATION_PATH_EXCEEDS_DISTANCE/);
            head=await commit({domain,parameters:move(5000)});
            const moved=head.envelope.state.pieces.find(row=>row.id===childId);
            assert.equal(Math.round(moved.models[0].xInches*1000)-start,5000);
            assert.deepEqual(moved.activatedPhases,moving.activatedPhases);
            assert.equal(head.envelope.state.selectedRosterActivationWindow.pieceId,'parent');
            assert.ok(!getMenu(head).parameterDomains.some(row=>row.definitionId===siegeId));
            continue;
          }
        }
        const finish = menu.parameterDomains.find(row => row.actionType === 'finish_activation');
        if (finish) {
          head = await commit({domain:finish,parameters:timingParameters(finish)});
          continue;
        }
        if (siegeTriangulation && world.pendingOfficialSummonedAction?.purpose==='linked_activation') {
          const run=menu.parameterDomains.find(row=>row.actionType==='run'&&row.pieceId===childId);
          assert.ok(run,'WAVE4_SCARAB_LINKED_RUN_REQUIRED');
          const model=world.pieces.find(row=>row.id===childId).models[0];
          head=await commit({domain:run,parameters:{leadingModelId:model.id,placements:[],
            path:[{xMilliInches:Math.round(model.xInches*1000)+1000,yMilliInches:12000,elevation:'ground',supportTerrainIds:[]}]}});
          continue;
        }
        const finite = menu.candidates.find(row=>row.actionType==='choose_first_actor' &&
          row.sourceAction.chosenFirstActorSideKey==='player1')
          || menu.candidates.find(row=>row.actionType==='pass') || menu.candidates[0];
        assert.ok(finite,'WAVE4_SCARAB_ROUND_SUCCESSOR_REQUIRED');
        if (finite.actionType === 'resolve_unit_timed_life') {
          assert.equal(finite.sourceAction.definitionId,removalDefinitionId);
          assert.equal(finite.sourceAction.pieceId,childId);
          assert.equal(finite.sideKey,child.sideKey);
          assert.equal(world.currentProductMatchLifecycle.step,'round_end_choices');
          assert.ok(world.pieces.find(row=>row.id===childId).isOnField);
        }
        head = await commit({finite});
      }
      const world = head.envelope.state;
      assert.equal(world.phase,'movement');
      assert.equal(world.round,2);
      assert.equal(world.officialMissionRuntimeState.scoringHistory.length,1);
      const removed = world.pieces.find(row=>row.id===childId);
      assert.ok(removed.isDestroyed && removed.isRemoved && !removed.isOnField);
      assert.equal(removed.currentSupply,0);
      assert.equal(removed.currentModels,0);
      assert.deepEqual(removed.destroyedModelIds,removed.models.map(row=>row.id));
      const expectedRemoval = world.officialUnitRoundEndHistory.filter(row=>row.pieceId===childId);
      assert.equal(expectedRemoval.length,1);
      assert.equal(expectedRemoval[0].outcome,'timed_life_removed');
      assert.equal(expectedRemoval[0].definitionId,removalDefinitionId);
      assert.doesNotThrow(()=>assertOfficialParentScopedSummonCapacityV1(world,world.pieces.find(row=>row.id==='parent'),source));
      roundEnd = {definitionId:removalDefinitionId,removedOnce:true,noSupplyLoss:true,capacityReleased:true,round:2,phase:'movement'};
    }
    if (microfactory) {
      assert.ok(bound.runtime.descriptor.executableRuleAtomIds.includes(OFFICIAL_REAVER_ROUND_OVERRIDE_ATOM));
      const initiative = getMenu(head).candidates.find(row=>row.actionType==='choose_first_actor'
        && row.sourceAction.chosenFirstActorSideKey==='player1');
      if (initiative) head = await commit({finite:initiative});
      const grantId = OFFICIAL_REAVER_MICROFACTORY_DEFINITION_ID;
      const firstUse = head.envelope.state.unitLifecycleUseHistory.find(row=>row.definitionId===definitionId);
      assert.equal(firstUse.round,1);
      const existingGrant = head.envelope.state.unitLifecycleUseHistory.some(row=>row.definitionId===grantId&&row.round===2);
      if (!existingGrant) {
        const grant = getMenu(head).parameterDomains.find(row=>row.definitionId===grantId&&row.pieceId==='parent');
        assert.ok(grant,'REAVER_MICROFACTORY_WITH_LEGAL_PE_REQUIRED');
        assert.ok(!getMenu(head).parameterDomains.some(row=>row.definitionId===definitionId));
        head = await commit({domain:grant,parameters:timingParameters(grant)});
      }
      const grantedState = head.envelope.state;
      const bundle = grantedState.officialUnitLifecycleFamilySourceBundle;
      const basic = bundle.routes.find(row=>row.definitionId===definitionId);
      assert.equal(hasOfficialRoundOnceGameOverrideV1(grantedState,basic,'parent',bundle),true);
      assert.equal(hasOfficialRoundOnceGameOverrideV1(grantedState,basic,'other-reaver',bundle),false);
      assert.equal(hasOfficialRoundOnceGameOverrideV1({...grantedState,round:3},basic,'parent',bundle),false);
      const variants = bundle.routes.filter(row=>OFFICIAL_REAVER_SUMMON_IDS.includes(row.definitionId)&&row.definitionId!==definitionId);
      assert.ok(variants.every(row=>!hasOfficialRoundOnceGameOverrideV1(grantedState,row,'parent',bundle)));
      if (!grantedState.unitLifecycleUseHistory.some(row=>row.definitionId===definitionId&&row.round===2)) {
        const summon = getMenu(head).parameterDomains.find(row=>row.definitionId===definitionId&&row.pieceId==='parent');
        assert.ok(summon,'REAVER_BASE_SCARAB_REUSE_REQUIRED');
        let raw = summon;
        while (raw.sourceDomain) raw = raw.sourceDomain;
        const placement = raw.constraints.summonPlacement;
        assert.notEqual(placement.createdPieceId,childId);
        head = await commit({domain:summon,parameters:{activeUnitId:'parent',paymentCardInstanceIds:[],
          parentContactModelId:placement.parentContactModelIds[0],placementPlan:{leadingModelId:placement.modelIds[0],placements:[
            {modelId:placement.modelIds[0],xMilliInches:15938,yMilliInches:12000,rotationDegrees:0},
          ]}}});
      }
      if (head.envelope.state.pendingOfficialSummonedAction) {
        head = await commit({finite:getMenu(head).candidates.find(row=>row.actionType==='decline_summoned_move')});
      }
      const history = head.envelope.state.unitLifecycleUseHistory.filter(row=>row.definitionId===definitionId);
      assert.deepEqual(history.map(row=>row.round),[1,2]);
      assert.deepEqual(history[0],firstUse);
      assert.ok(!getMenu(head).parameterDomains.some(row=>row.definitionId===grantId||row.definitionId===definitionId));
      override = {definitionId:grantId,reusedDefinitionId:definitionId,originalUsePreserved:true,
        consumedRound:2,variantAndOtherParentExcluded:true,grantExpiresAfterRound:true,roundNamedUseStillEnforced:true};
    }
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
    if (roundEnd) {
      const events = journal.flatMap(row=>row.events);
      const removal = events.filter(event=>event.type==='unit_timed_life_removed'&&event.pieceId===childId);
      assert.equal(removal.length,1);
      assert.equal(removal[0].opponentKillAttribution,false);
      assert.ok(!events.some(event=>event.type.includes('supply_loss')&&event.pieceId===childId));
      roundEnd.noOpponentKillAttribution = true;
    }
    if (override) {
      const grant = journal.find(receipt=>receipt.events.some(event=>event.type==='named_round_once_game_override_granted'));
      assert.ok(grant);
      const paid = grant.events.find(event=>event.type==='ability_resource_paid');
      assert.equal(paid.resourceType,'PE');
      assert.equal(paid.resourceCost,2);
      const beforeGrant = native.engine.replay({initialEnvelope:replay.initialEnvelope,journal:journal.slice(0,grant.postStateRevision-1)});
      assert.equal(beforeGrant.ok,true);
      assert.ok(bound.runtime.enumerate(beforeGrant.envelope.state,{matchBinding:beforeGrant.envelope.matchBinding})
        .parameterDomains.some(row=>row.definitionId===OFFICIAL_REAVER_MICROFACTORY_DEFINITION_ID));
      assert.ok(!bound.runtime.enumerate(beforeGrant.envelope.state,{matchBinding:beforeGrant.envelope.matchBinding})
        .parameterDomains.some(row=>row.definitionId===definitionId));
      assert.equal(new Set(journal.flatMap(row=>row.events).filter(event=>event.type==='summoned_unit_deployed')
        .map(event=>event.pieceId)).size,2);
      override.actualPaidPsionicEnergy = paid.resourceCost;
    }
    if(siegeTriangulation) {
      const moves=journal.filter(receipt=>receipt.events.some(event=>event.definitionId===siegeId&&event.type==='relocation_ability_resolved'));
      assert.equal(moves.length,1);
      const moved=moves[0].events.find(event=>event.type==='relocation_ability_resolved'&&event.definitionId===siegeId);
      assert.equal(moved.pieceId,childId);
      assert.equal(moved.parentPieceId,'parent');
      assert.equal(moved.actionLimitConsumed,false);
      const payment=moves[0].events.find(event=>event.type==='relocation_resource_paid');
      assert.equal(payment.resourceType,'PE');
      assert.equal(payment.resourceCost,1);
      siege={definitionId:siegeId,childPieceId:childId,actualPaidPsionicEnergy:1,actualDistanceMilliInches:5000,
        otherParentExcluded:true,parentActivationRestored:true,childActionLimitPreserved:true};
    }
  } finally { native.close(); }
  results.push({variant,definitionId,roomId,childId,directoryRef:path.relative(root,directory),
    signedActions:final.stateRevision,stateHash:final.envelope.stateHash,actions,declined,
    capacityConsumerVerified:true,formFromNativeDomainVerified:true,
    zeroSupplyAndSummonPhaseLockPreserved:true,readOnlyColdReplay:true,...(roundEnd ? {roundEnd} : {}),
    ...(override ? {override} : {}),...(siege ? {siege} : {})});
  console.log(JSON.stringify({variant,signedActions:final.stateRevision,declined}));
}
const proof = {schema:microfactory ? 'starcraft_tmg_wave4_reaver_microfactory_v1'
  : siegeTriangulation ? 'starcraft_tmg_wave4_reaver_siege_triangulation_v1'
    : timedLife ? 'starcraft_tmg_wave4_scarab_timed_life_v1' : 'starcraft_tmg_wave4_reaver_summon_v1',
  status:'passed_scoped',results,sourceHeldDefinitions:39,
  engineeringScarabGeometry:inputs.scarabGeometryEstimates,fullMatchAdmission:false,modelCalls:0,trainingTruth:false};
const file = selection ? path.join(base,'selected-case.public.json') : path.join(root,'docs/development/wave4/evidence',
  microfactory ? 'reaver-microfactory.public.json' : siegeTriangulation ? 'reaver-siege-triangulation.public.json'
    : timedLife ? 'scarab-timed-life.public.json' : 'reaver-summon.public.json');
await atomicWrite(file,JSON.stringify(proof,null,2)+'\n');
