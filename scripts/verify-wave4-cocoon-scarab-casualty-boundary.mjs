import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { resolveOfficialEffectiveCombatProfileV1 } from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { applyOfficialSelectedRosterResolvedDamageV1, createOfficialCurrentProductCasualtyDomainV1,
  resolveOfficialCurrentProductCasualtyDomainV1 } from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import { createOfficialEngineeringScopedRoundRuntimeV1 } from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import { createOfficialHumanConfirmedRuntimeV2 } from '../packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import { deriveOfficialEngagementGraphV2 } from '../packages/rule-atoms/official-engagement-graph-v2.mjs';
import { bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const proof = await read('docs/development/wave4/evidence/pvp-engineering-web-cocoon-full-budget-reaver-standard.public.json');
const { roomId } = proof.results[0];
const room = path.join(proof.directoryRef, 'rooms', roomId);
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
  const revision = 110;
  assert.ok(stateRevision >= revision);
  const bundle = await database.store.loadReplayBundle(roomId);
  const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt);
  const prefix = stateRevision === revision ? envelope : replayPrefix(bundle.initialEnvelope, receipts.slice(0, revision));
  assert.equal(prefix.stateHash, '23cd8aa71faffbeb79233e7532f560b9ea4de316cd19d9638be84db3491f1d2a');
  const state = prefix.state;
  const target = state.pieces.find(piece => piece.id === 'player2-unit-1');
  assert.equal(target.officialUnitRecordKey, 'army_units:roach');
  assert.equal(target.currentModels, 2);
  assert.deepEqual(target.destroyedModelIds, []);
  const morph = receipts.slice(0, revision).flatMap(receipt => receipt.events)
    .find(event => event.type === 'model_morphed' && event.pieceId === target.id);
  assert.deepEqual(target.morphedModelIds, [morph.sourceModelId]);
  assert.equal(morph.enemyKillCredit, 0);
  const selected = native.enumerate(state, { sideKey: 'player1', matchBinding: prefix.matchBinding }).candidates
    .find(row => row.actionType === 'resolve_melee_attack_evade_pool');
  assert.ok(selected);
  const { isEnabled, disabledReason, ...action } = selected;
  const result = native.apply(state, action, {
    postRevision: revision + 1, chanceReveals: Array(action.chance?.count ?? 0).fill(1),
  });
  assert.ok(result.ok);
  const visibleModelIds = target.models.filter(model => model.isOnField).map(model => model.id);
  const targetProfile = resolveOfficialEffectiveCombatProfileV1(state, target);
  const casualtyInput = {
    state, targetPiece: target, targetProfile, visibleModelIds,
    incomingDamage: targetProfile.hitPoints - target.damageMarker,
    engagementGraph: deriveOfficialEngagementGraphV2(state),
    attackResolutionHash: receipts[revision - 1].postStateHash,
    rulesRuntimeHash: state.officialMissionRuntimeDescriptor.runtimeHash,
  };
  const casualty = createOfficialCurrentProductCasualtyDomainV1(casualtyInput);
  assert.equal(casualty.casualtyCount, 1);
  assert.deepEqual(casualty.baseDomain.targetLedger.morphedModelIds, [morph.sourceModelId]);
  assert.ok(casualty.legalSelections.every(selection => !selection.casualtyModelIds.includes(morph.sourceModelId)));
  for (const invalid of [{ ...target, morphedModelIds: [] },
    { ...target, destroyedModelIds: [morph.sourceModelId] }]) {
    assert.throws(() => createOfficialCurrentProductCasualtyDomainV1({ ...casualtyInput, targetPiece: invalid }),
      /MULTI_MODEL_CASUALTY_TARGET_LEDGER_INVALID/u);
  }
  const projected = structuredClone(state);
  const projectedTarget = projected.pieces.find(piece => piece.id === target.id);
  const choice = resolveOfficialCurrentProductCasualtyDomainV1(casualty, casualty.legalSelections[0].selectionHash);
  applyOfficialSelectedRosterResolvedDamageV1(projected, projectedTarget, targetProfile, choice);
  assert.deepEqual(projectedTarget.destroyedModelIds, choice.casualtyModelIds);
  assert.deepEqual(projectedTarget.morphedModelIds, [morph.sourceModelId]);
  assert.equal(projectedTarget.currentModels, 1);
  assert.equal(createOfficialCurrentProductCasualtyDomainV1({ ...casualtyInput, state: projected, targetPiece: projectedTarget,
    incomingDamage: 0, visibleModelIds: choice.remainingModelIds, engagementGraph: deriveOfficialEngagementGraphV2(projected),
  }).baseDomain.targetLedger.currentModels, 1);
  console.log(JSON.stringify({ roomId, revision, stateHash: prefix.stateHash, morphedModelId: morph.sourceModelId,
    targetPieceId: target.id, descriptorUnchanged: true, events: result.events.map(event => event.type),
    duplicateLedgerRejected: true, subsequentLegalCasualtyRecordedSeparately: true, newSignedActions: 0 }));
} finally {
  database.close();
}

function replayPrefix(initialEnvelope, journal) {
  const result = database.engine.replay({ initialEnvelope, journal });
  assert.equal(result.ok, true, result.reason);
  assert.equal(result.envelope.stateHash, journal.at(-1).postStateHash);
  return result.envelope;
}
