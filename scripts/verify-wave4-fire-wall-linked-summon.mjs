import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialEngineeringScopedRoundRuntimeV1 } from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import { createOfficialHumanConfirmedRuntimeV2 } from '../packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import { bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const checkpoint = await read('docs/development/wave4/evidence/pvp-engineering-web-roachling-combat-skirmish.public.json');
const { roomId } = checkpoint.results[0];
const room = path.join(checkpoint.directoryRef, 'rooms', roomId);
const [scope, authority, descriptor, inputs] = await Promise.all([
  read(room + '/scope.json'), read(room + '/authority.json'), read(room + '/runtime.json'),
  compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true }),
]);
const { context } = inputs;
const native = createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: authority.state, definitionIds: scope.characteristicRuntimeDefinitionIds,
  sourceDefinitionIds: scope.sourceDefinitionIds, ...scope.runtimeOptions,
});
const round = createOfficialEngineeringScopedRoundRuntimeV1({
  context, state: authority.state, nativeActions: native, definitionIds: scope.roundDefinitionIds,
});
const runtime = createOfficialHumanConfirmedRuntimeV2(round);
assert.deepEqual(runtime.descriptor, descriptor);
const manifest = authority.dependencies.dataSnapshot.content.releaseManifest;
const database = openWave3EngineeringRoomV1({
  directory: path.join(root, room), filename: 'room.sqlite', readOnly: true,
  rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context: { ...context, manifest }, runtime }),
});
try {
  await database.restoreDependencies(roomId, authority);
  const { envelope, stateRevision } = await database.store.loadRoom(roomId);
  const revision = 97;
  const prefix = stateRevision === revision ? envelope : await replayPrefix(revision);
  assert.equal(prefix.stateHash, '71c4a6bace3c8237d766069cafafb2e3fb8cf13347695df9896c8d1e6201c2ab');
  const state = prefix.state;
  const sideKey = 'player2';
  const parent = native.summonedActions.pending(state);
  const wall = state.pendingOfficialFireWallMovement;
  const automaticHits = state.pendingOfficialAutomaticHits;
  const childId = 'summoned:1:roachling';
  assert.equal(parent.purpose, 'linked_activation');
  assert.deepEqual(parent.childPieceIds, [childId]);
  assert.equal(wall.action.pieceId, childId);
  assert.equal(automaticHits.sourcePlanHash, wall.movementHash);
  assert.equal(automaticHits.sideKey, sideKey);
  assert.deepEqual(automaticHits.automaticHits.targetUnitIds, [childId]);
  const prepareType = 'prepare_automatic_hits_armour_pool';
  const hitMenu = native.hits.enumerate(state, { sideKey });
  const { isEnabled, disabledReason, ...damage } = hitMenu.candidates[0];
  const nativeRoll = native.hitsChoices.intercept(state, damage);
  assert.equal(nativeRoll?.actionType, prepareType);
  assert.equal(nativeRoll.pieceId, wall.sourcePieceId);
  const other = database.engine.legalSpace(prefix, { internalServerAuthority: true, sideKey: 'player1' });
  assert.equal(other.finiteActions.length + other.parameterDomains.length, 0);
  const legal = database.engine.legalSpace(prefix, { internalServerAuthority: true, sideKey });
  assert.deepEqual(legal.finiteActions.map(row => row.action.actionType), [prepareType],
    'Linked Roachling movement must expose the bound Fire Wall armour roll to the moving seat');
  assert.equal(legal.parameterDomains.length, 0);
  const failedArmour = settleDamage(state, prefix.matchBinding, revision, 1);
  const savedArmour = settleDamage(state, prefix.matchBinding, revision, 6);
  const destroyed = failedArmour.state.pieces.find(piece => piece.id === childId);
  assert.equal(destroyed.isDestroyed, true);
  assert.equal(failedArmour.state.pendingOfficialSummonedAction, undefined);
  assert.equal(failedArmour.events.filter(event => event.type === 'unit_activation_finished'
    && event.pieceId === childId && event.reason === 'fire_wall_mover_destroyed').length, 1);
  const live = savedArmour.state.pieces.find(piece => piece.id === childId);
  assert.equal(live.currentModels, state.pieces.find(piece => piece.id === childId).currentModels);
  assert.deepEqual(native.summonedActions.pending(savedArmour.state)?.childPieceIds, [childId]);
  assert.equal(savedArmour.events.filter(event => event.type === 'fire_wall_movement_resumed' && event.pieceId === childId).length, 1);
  assert.ok(native.enumerate(savedArmour.state, { sideKey, matchBinding: prefix.matchBinding }).parameterDomains
    .some(domain => domain.actionType === 'finish_activation' && domain.pieceId === childId));
  for (const result of [failedArmour, savedArmour]) {
    assert.equal(result.events.filter(event => event.type === 'automatic_hits_damage'
      && event.targetId === childId && event.sourcePlanHash === wall.movementHash).length, 1);
    assert.ok(result.events.every(event => event.type !== 'supply_loss_recorded'));
  }
  console.log(JSON.stringify({ roomId, revision, stateHash: prefix.stateHash, sideKey, childId,
    damageSourcePieceId: wall.sourcePieceId, armourAction: prepareType, descriptorUnchanged: true,
    destroyedChildActivationEnded: true, survivingChildResumedAndCanFinish: true, newSignedActions: 0 }));
} finally {
  database.close();
}

async function replayPrefix(revision) {
  const { initialEnvelope, privateJournal } = await database.store.loadReplayBundle(roomId);
  const journal = privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt).slice(0, revision);
  const result = database.engine.replay({ initialEnvelope, journal });
  assert.equal(result.ok, true, result.reason);
  assert.equal(result.envelope.stateHash, journal.at(-1).postStateHash);
  return result.envelope;
}

function settleDamage(initial, matchBinding, revision, die) {
  let state = initial;
  const events = [];
  for (let step = 0; step < 8 && state.pendingOfficialFireWallMovement?.stage === 'damage'; step++) {
    const menu = native.enumerate(state, { sideKey: state.activeSideKey, matchBinding });
    const candidate = menu.candidates.find(row => row.actionType === 'pass_reaction_family_window')
      ?? menu.candidates[0];
    const domain = menu.parameterDomains.find(row => row.actionType === 'pass_reaction_family_window')
      ?? menu.parameterDomains[0];
    assert.ok(candidate || domain, 'Fire Wall damage step should own a legal successor');
    const action = candidate
      ? Object.fromEntries(Object.entries(candidate).filter(([key]) => !['isEnabled', 'disabledReason'].includes(key)))
      : native.instantiate(state, domain, timingParameters(domain)).action;
    const result = native.apply(state, action, {
      postRevision: revision + step + 1, chanceReveals: Array(action.chance?.count ?? 0).fill(die),
    });
    events.push(...result.events);
    state = result.state;
  }
  assert.equal(state.pendingOfficialFireWallMovement, undefined);
  assert.equal(state.pendingOfficialAutomaticHits, undefined);
  return { state, events };
}
