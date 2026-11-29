import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { wave4ReaverMatchIntent } from './support/wave4-pvp-ability-witness-v1.mjs';
import { openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialEngineeringScopedRoundRuntimeV1 } from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import { createOfficialHumanConfirmedRuntimeV2 } from '../packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import { OFFICIAL_REAVER_SIEGE_TRIANGULATION_DEFINITION_ID as triangulation } from '../packages/product-composition/official-relocation-family-adapter-v1.mjs';
import { bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const testV22 = process.argv.includes('--v22-standard');
const checkpointName = testV22 ? 'pvp-engineering-web-roachling-full-budget-combat-standard.public.json'
  : 'pvp-engineering-web-cocoon-full-budget-reaver-standard.public.json';
const revision = testV22 ? 77 : 68;
const checkpoint = await read('docs/development/wave4/evidence/' + checkpointName);
const { roomId } = checkpoint.results[0];
const room = path.join(checkpoint.directoryRef, 'rooms', roomId);
const [scope, authority, descriptor, inputs] = await Promise.all([
  read(room + '/scope.json'), read(room + '/authority.json'), read(room + '/runtime.json'),
  compileWave4PvpDataCandidate(root, { includeBattlefieldAssets: true }),
]);
const context = inputs.context;
const nativeActions = createOfficialCharacteristicStatusComponentRuntimeV2({
  context, spatialState: authority.state, definitionIds: scope.characteristicRuntimeDefinitionIds,
  sourceDefinitionIds: scope.sourceDefinitionIds, ...scope.runtimeOptions,
});
const round = createOfficialEngineeringScopedRoundRuntimeV1({
  context, state: authority.state, nativeActions, definitionIds: scope.roundDefinitionIds,
});
const runtime = createOfficialHumanConfirmedRuntimeV2(round);
assert.deepEqual(runtime.descriptor, descriptor);
const manifest = authority.dependencies.dataSnapshot.content.releaseManifest;
const database = openWave3EngineeringRoomV1({ directory: path.join(root, room), filename: 'room.sqlite',
  readOnly: true, rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context: { ...context, manifest }, runtime }) });
try {
  await database.restoreDependencies(roomId, authority);
  const { envelope, stateRevision } = await database.store.loadRoom(roomId);
  assert.ok(stateRevision >= revision);
  const replay = stateRevision === revision ? null : await database.store.loadReplayBundle(roomId);
  const journal = replay ? replay.privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt) : [];
  const prefix = replay ? replayPrefix(replay.initialEnvelope, journal.slice(0, revision)) : envelope;
  const state = prefix.state;
  assert.equal(state.phase, 'assault');
  assert.ok(nativeActions.postPlaceReactions);
  const domains = nativeActions.enumerate(state, { sideKey: 'player1', matchBinding: prefix.matchBinding }).parameterDomains;
  const enemy = state.pieces.find(piece => piece.isOnField && !piece.isDestroyed && piece.sideKey === 'player2');
  const { domain, parameters } = wave4ReaverMatchIntent(state, domains, enemy);
  assert.equal(domain.definitionId, triangulation);
  const { action } = nativeActions.instantiate(state, domain, parameters);
  const movement = action.sourceAction;
  const childId = movement.relocationPlan.geometryPlan.pieceId;
  assert.equal(movement.relocationPlan.effectKind, 'extra_move');
  assert.notEqual(childId, movement.pieceId);
  const result = nativeActions.apply(state, action, { postRevision: revision + 1 });
  const resolved = result.events.find(event => event.type === 'relocation_ability_resolved' && event.definitionId === triangulation);
  assert.equal(resolved.effectKind, 'extra_move');
  assert.equal(resolved.pieceId, childId);
  assert.equal(resolved.parentPieceId, movement.pieceId);
  assert.equal(result.state.pieces.find(piece => piece.id === childId).lastRelocationAbilityPlanHash, movement.relocationPlan.planHash);
  assert.equal(result.state.selectedRosterActivationWindow?.pieceId, movement.pieceId);
  assert.ok(!result.state.pendingOfficialPostPlaceReaction);
  assert.ok(result.events.every(event => event.triggerKind !== 'after_place'));
  const receipt = journal[revision];
  if (replay) {
    assert.ok(receipt);
    assert.equal(receipt.postStateRevision, revision + 1);
    assert.equal(receipt.preStateHash, prefix.stateHash);
    assert.ok(receipt.refereeSignature && receipt.confirmationProofHash);
    assert.deepEqual(receipt.events.find(event => event.type === 'relocation_ability_resolved'), resolved);
    assert.ok(receipt.events.every(event => event.triggerKind !== 'after_place'));
  }
  console.log(JSON.stringify({ roomId, revision, prefixStateHash: prefix.stateHash, definitionId: triangulation,
    parentPieceId: movement.pieceId, childPieceId: childId, descriptorUnchanged: true, openedAfterPlace: false,
    ...(receipt ? { signedSuccessor: { revision: receipt.postStateRevision, stateHash: receipt.postStateHash,
      explicitConfirmation: true, sealedPrefixVerified: true, resolvedEventMatched: true } } : {}) }));
} finally {
  database.close();
}

function replayPrefix(initialEnvelope, journal) {
  const result = database.engine.replay({ initialEnvelope, journal });
  assert.equal(result.ok, true, result.reason);
  assert.equal(result.envelope.stateHash, journal.at(-1).postStateHash);
  return result.envelope;
}
