import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { selectWave4SourceArmourFixtureIdentity } from './support/wave4-fixture-match-identity-v1.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../packages/source-data/official-firebat-source-v1.mjs';
import { OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID as definitionId } from '../packages/source-data/official-summon-data-bundle-v1.mjs';
import { inspectOfficialMultiModelCasualtySelectionV1 } from '../packages/rule-atoms/official-multi-model-casualty-resolution-kernel-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FirebatInputs(root);
const output = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-roachling-'));
const results = [];
const cases = [
  { id: 'retained-leader', armourSixes: 3, keep: 0 },
  { id: 'replacement-leader', armourSixes: 3, keep: 2 },
  { id: 'destroyed', armourSixes: 0 },
];
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
assert.ok(!selected || cases.some(row => row.id === selected));
console.log(JSON.stringify({ directoryRef: path.relative(root, output), cases: cases.map(row => row.id) }));

for (const { id, armourSixes, keep } of cases.filter(row => !selected || row.id === selected)) {
  const roomId = 'wave4-roachling-' + id + '-' + path.basename(output);
  const directory = path.join(output, id);
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true, opponentRecordKey: 'corpser__roach_',
    opponentFaction: 'zerg_swarm', opponentCards: ['accelerating_creep', 'hatchery'],
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }], unitLifecycleDefinitionIds: [definitionId] });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallMultiModelSummon: true, includeHits: true });
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_roachling', caseId: id, fireWallPlacementOnly: false });
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const modelCount = 3;
  const makeRoom = (native, seats) => {
    const head = () => native.store.loadRoom(roomId);
    const menu = (h, sideKey = h.envelope.state.activeSideKey) => bound.runtime.enumerate(h.envelope.state,
      { sideKey, matchBinding: h.envelope.matchBinding });
    const apply = async (domain, parameters) => native.commit({ roomId, credential: seats[domain.sideKey],
      operationKey: 'action-' + (await head()).stateRevision, select: row => row.domainId === domain.domainId,
      parameters: () => parameters });
    const finite = async type => {
      const h = await head(), state = h.envelope.state;
      return native.commit({ roomId, credential: seats[state.activeSideKey || state.firstPlayerSideKey],
        operationKey: 'finite-' + h.stateRevision, kind: 'finite', select: row => row.action.actionType === type
          && (type !== 'choose_first_actor' || row.action.sourceAction.chosenFirstActorSideKey === 'player1') });
    };
    async function summon() {
      await finite('resolve_mission_start_of_round');
      await finite('choose_first_actor');
      const wall = menu(await head()).parameterDomains.find(row => row.definitionId === OFFICIAL_INCINERATOR_GAUNTLETS_ID);
      assert.ok(wall);
      await apply(wall, { activeUnitId: 'firebat',
        paymentCardInstanceIds: wall.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
        positions: [{ xMilliInches: 17800, yMilliInches: 12000, rotationDegrees: 0 }] });
      const finish = menu(await head()).parameterDomains.find(row => row.actionType === 'finish_activation');
      await apply(finish, {});
      const before = await head();
      const domain = menu(before).parameterDomains.find(row => row.definitionId === definitionId);
      assert.ok(domain);
      const { createdPieceId, modelIds, parentContactModelIds } = domain.constraints.summonPlacement;
      assert.equal(modelIds.length, modelCount);
      const placements = modelIds.map((modelId, index) => ({ modelId, xMilliInches: index === 0 ? 19385 : 18075,
        yMilliInches: [12000, 11345, 12655][index], rotationDegrees: 0 }));
      const paymentCardInstanceIds = domain.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 2);
      assert.ok(paymentCardInstanceIds);
      const parentContactModelId = parentContactModelIds[0];
      await apply(domain, { activeUnitId: 'enemy', paymentCardInstanceIds, parentContactModelId,
        placementPlan: { leadingModelId: modelIds[0], placements } });
      const held = await head(), state = held.envelope.state;
      const child = state.pieces.find(row => row.id === createdPieceId);
      assert.ok(!child.isOnField && !child.isInReserves);
      assert.ok(child.models.every(model => model.isOnField === false && model.xInches === undefined));
      assert.deepEqual(state.pendingOfficialAutomaticHits.automaticHits.targetUnitIds, [child.id]);
      assert.equal(state.pendingOfficialFireWallMovement.stage, 'damage');
      assert.equal(state.unitLifecycleUseHistory.filter(row => row.definitionId === definitionId).length, 1);
      assert.deepEqual(state.officialRoundSupplyState.onTableSupplyBySide, before.envelope.state.officialRoundSupplyState.onTableSupplyBySide);
      return { held, childId: child.id, modelIds, placements, parentContactModelId };
    }
    return { head, menu, apply, finite, summon };
  };

  const probeDirectory = path.join(directory, 'identity-probe');
  await fs.mkdir(probeDirectory);
  const probe = bound.open({ filename: ':memory:', directory: probeDirectory });
  let identitySelection;
  try {
    const seats = await probe.create(roomId, bound.authority, { matchId: 'wave4-roachling-prefix' });
    const { held } = await makeRoom(probe, seats).summon();
    const space = probe.engine.legalSpace(held.envelope, { internalServerAuthority: true, sideKey: 'player2' });
    const finite = space.finiteActions.find(row => row.action.actionType === 'roll_automatic_hits_armour_pool');
    assert.ok(finite, 'FIRE_WALL_ROACHLING_ARMOUR_ACTION_REQUIRED');
    identitySelection = selectWave4SourceArmourFixtureIdentity({ native: probe, head: held, finite,
      matchIdPrefix: 'wave4-roachling-' + id + '-', expectedArmourSixes: armourSixes });
  } finally { probe.close(); }

  const native = bound.open();
  let final, childId, replanRevision;
  try {
    const seats = await native.create(roomId, bound.authority, { matchId: identitySelection.matchId });
    const play = makeRoom(native, seats);
    const declared = await play.summon();
    childId = declared.childId;
    assert.equal(declared.held.envelope.matchBindingHash, identitySelection.bindingHash);
    assert.equal(declared.held.envelope.stateHash, identitySelection.prefixStateHash);
    await play.finite('roll_automatic_hits_armour_pool');
    await play.finite('resolve_automatic_hits_evade_pool');
    const casualty = await play.head();
    const domain = play.menu(casualty).parameterDomains.find(row => row.actionType === 'choose_automatic_hits_casualties');
    if (domain) {
      const pending = casualty.envelope.state.pendingOfficialAutomaticHits;
      const casualtyModelIds = declared.modelIds.filter((_, index) => index !== keep);
      const checked = inspectOfficialMultiModelCasualtySelectionV1({ targetPieceId: childId,
        selectionContract: pending.casualtyDomain.selectionContract, casualtyModelIds, complete: true });
      assert.ok(checked.valid);
      let parameters = { casualtyModelIds };
      if (domain.parameterSchema.required.includes('casualtySelectionHash')) {
        const selection = pending.casualtyDomain.legalSelections.find(row => row.casualtyModelIds.length === casualtyModelIds.length
          && row.casualtyModelIds.every(modelId => casualtyModelIds.includes(modelId)));
        assert.ok(selection);
        parameters = { casualtySelectionHash: selection.selectionHash };
      }
      await play.apply(domain, parameters);
    }
    const afterHits = await play.head();
    if (keep === 2) {
      const state = afterHits.envelope.state;
      assert.equal(state.pendingOfficialFireWallMovement.stage, 'set');
      const child = state.pieces.find(row => row.id === childId);
      assert.equal(child.isOnField, false);
      assert.equal(child.currentModels, 1);
      const legal = play.menu(afterHits);
      assert.equal(legal.parameterDomains.length, 1);
      assert.equal(legal.candidates.length, 0);
      assert.equal(play.menu(afterHits, 'player1').parameterDomains.length, 0);
      const [domain] = legal.parameterDomains;
      assert.deepEqual(domain.constraints.summonPlacement.modelIds, [declared.modelIds[keep]]);
      assert.deepEqual(domain.parameterSchema.required, ['parentContactModelId', 'placementPlan']);
      const replan = { parentContactModelId: declared.parentContactModelId,
        placementPlan: { leadingModelId: declared.modelIds[keep],
          placements: [{ ...declared.placements[0], modelId: declared.modelIds[keep] }] } };
      assert.throws(() => bound.runtime.instantiate(state, domain, { ...replan,
        placementPlan: { leadingModelId: declared.modelIds[0], placements: [declared.placements[0]] } }),
      /^Error: MODEL_BASE_GEOMETRY_/u);
      await play.apply(domain, replan);
      replanRevision = (await play.head()).stateRevision;
    }
    final = await play.head();
    const state = final.envelope.state;
    const child = state.pieces.find(row => row.id === childId);
    assert.equal(child.currentModels, keep === undefined ? 0 : 1);
    assert.equal(child.models.length, modelCount);
    assert.equal(child.currentSupply, 0);
    assert.deepEqual(child.models.filter(row => row.isOnField).map(row => row.id),
      keep === undefined ? [] : [declared.modelIds[keep]]);
    assert.equal(child.isDestroyed, keep === undefined);
    assert.equal(child.isInReserves, false);
    if (keep !== undefined) {
      assert.equal(child.summonParentPieceId, 'enemy');
      assert.equal(child.lastLeadingModelId, declared.modelIds[keep]);
      assert.deepEqual(child.summonActivationLock, { round: state.round, phase: state.phase });
    }
    assert.equal(state.pendingOfficialFireWallMovement, undefined);
    assert.equal(state.pendingOfficialAutomaticHits, undefined);
    assert.equal(state.unitLifecycleUseHistory.filter(row => row.definitionId === definitionId).length, 1);
    assert.ok(!play.menu(final).parameterDomains.some(row => row.definitionId === definitionId));
  } finally { native.close(); }

  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const bundle = await cold.store.loadReplayBundle(roomId);
    const journal = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(row => row.events);
    const damage = events.filter(event => event.type === 'automatic_hits_damage' && event.targetId === childId);
    assert.equal(damage.length, 1);
    assert.deepEqual(damage[0].stages.armourRolls, identitySelection.predictedFirstArmourRolls);
    const summonDeclaration = journal.find(row => row.events.some(event => event.type === 'fire_wall_triggered_before_movement'));
    assert.equal(summonDeclaration.applyingSeatKey, 'player2');
    const payments = events.filter(event => event.type === 'ability_resource_paid' && event.resourceType === 'BM');
    assert.equal(payments.length, 1);
    assert.ok(summonDeclaration.events.includes(payments[0]));
    assert.equal(payments[0].resourceCost, 2);
    assert.equal(payments[0].exhaustedCardInstanceIds.length, 2);
    if (replanRevision) assert.ok(!journal[replanRevision - 1].chanceReveal);
    assert.equal(events.filter(event => event.type === 'summoned_unit_deployed').length, keep === undefined ? 0 : 1);
    const replay = cold.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal });
    assert.equal(replay.ok, true);
    assert.deepEqual(replay.envelope, final.envelope);
    results.push({ id, roomId, directoryRef: path.relative(root, directory), childId,
      boundaryRevision: summonDeclaration.postStateRevision, signedActions: journal.length, replanRevision,
      survivingModels: keep === undefined ? 0 : 1, paidBiomass: 2, paidOnce: true, armourDiceUnchanged: true,
      coldReplay: true, stateHash: final.envelope.stateHash });
    console.log(JSON.stringify(results.at(-1)));
  } finally { cold.close(); }
}
const report = { schema: 'starcraft_tmg_wave4_fire_wall_roachling_v1', status: 'passed_scoped', definitionId,
  results, sourceHeldDefinitions: 39, newGameAtoms: 0, fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(selected ? path.join(output, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-roachling-native.public.json'), JSON.stringify(report, null, 2) + '\n');
