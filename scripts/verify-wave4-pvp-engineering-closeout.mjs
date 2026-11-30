import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { atomicWrite } from './lib/development-context.mjs';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidence = 'docs/development/wave4/evidence';
const read = async relative => JSON.parse(await fs.readFile(path.join(root, relative), 'utf8'));
const ref = name => evidence + '/' + name + '.public.json';
const candidate = await read(ref('pvp-data-candidate-token-round-end'));
const builder = await read(ref('pvp-builder-media-web-v28'));
const battlefield = await read(ref('pvp-battlefield-media-web-v28'));
const coverage = await read(ref('firebat-flamer-coverage'));
const fight = await read(ref('firebat-flamer-melee-web'));
const siege = await read(ref('pvp-siege-template-v28-terminal-audit'));
const progress = await read('coordination/wave4/ability-wiring-progress.json');
const heldIds = new Set(progress.sourceHeldDefinitions.map(row => row.definitionId));
const { releaseId, manifestHash: sourceHash, selectedRecords, excludedHeldRecords } = candidate;
const { abilityScope } = builder;
const atomSnapshot = progress.atomAdmissionScope.byAbilityScope[abilityScope];
const firebatTemplateMillimetres = [190, 60];

assert.equal(heldIds.size, 39);
assert.equal(selectedRecords + excludedHeldRecords.length, candidate.sourceRecordCount);
assert.equal(battlefield.abilityScope, abilityScope);
assert.equal(builder.sourceHash, sourceHash);
assert.equal(battlefield.sourceHash, sourceHash);
assert.equal(battlefield.builderUnitMediaStatusMatched, true);
assert.equal(builder.mediaBindings.length, 21);
assert.equal(battlefield.newUnitMediaSources, 11);
assert.equal(battlefield.views.length, 2);
assert.ok(battlefield.views.every(view => view.firebatPhotoLoaded && view.stateHashUnchanged && view.replayMatchesCurrent));
assert.equal(coverage.engineeringOnly, true);
assert.deepEqual(coverage.geometryMillimetres, firebatTemplateMillimetres);
assert.ok(fight.results.some(row => row.twoSeatsVerified && row.bothSeatsReplayVerified && row.weaponCompletions === 1));
assert.equal(siege.verifiedDistinctShots, 3);
assert.equal(siege.results[0].signedShotBatches.flatMap(([, , revisions]) => revisions).length, 7);
assert.deepEqual(siege.results[0].firebatBatchRevisions, [80, 83]);

const results = [];
for (const [scale, budget, suffix, matchSuffix, coldSuffix] of [
  ['Skirmish', 500, 'skirmish', 'match-skirmish', 'terminal-replay-skirmish'],
  ['Standard', 2000, 'standard', 'full-budget-match-standard', 'full-budget-terminal-replay-standard'],
]) {
  const selectionRef = ref(`pvp-token-round-end-fire-wall-${suffix}-release-selection-web`);
  const matchRef = ref('pvp-engineering-web-token-round-end-fire-wall-' + matchSuffix);
  const coldRef = ref('pvp-engineering-web-token-round-end-fire-wall-' + coldSuffix);
  const selection = await read(selectionRef);
  const match = await read(matchRef);
  const replay = await read(coldRef);
  const [end] = match.results;
  const [{ newSignedActions, ...cold }] = replay.results;
  assert.equal(newSignedActions, 0);
  assert.deepEqual(cold, end);
  assert.equal(end.scale, scale);
  assert.equal(end.round, 5);
  assert.ok(end.terminal && end.recoveredBothSeats);
  assert.equal(end.roomId, selection.roomId);
  assert.equal(selection.releaseId, releaseId);
  assert.equal(selection.chosenAbilityScope, abilityScope);
  assert.ok(selection.sameScopeAfterServerRestart && selection.roomColdRecoveryBothSeats
    && selection.rosterExportImportRoundTrip && selection.mapBinding?.missionRecordKey);
  for (const proof of [selection, match, replay]) assert.equal(proof.sourceHash, sourceHash);
  for (const proof of [match, replay]) assert.equal(proof.abilityScope, abilityScope);

  const directory = path.join(match.directoryRef, 'rooms', end.roomId);
  const { scenario, sourceDefinitionIds, roundDefinitionIds, characteristicRuntimeDefinitionIds } =
    await read(path.join(directory, 'scope.json'));
  assert.equal(scenario.abilityScope, abilityScope);
  assert.deepEqual(scenario.firebatTemplateEngineeringMillimetres, firebatTemplateMillimetres);
  assert.equal(scenario.shockCannonTemplateDiameterMillimetres, 127);
  assert.equal(scenario.infestedMissileTurretEngineeringMillimetres, 80);
  const allDefinitions = new Set([...sourceDefinitionIds, ...roundDefinitionIds, ...characteristicRuntimeDefinitionIds]);
  assert.ok([...heldIds].every(id => !allDefinitions.has(id)));
  const store = openWave3EngineeringStoreV1({ directory: path.join(root, directory), filename: 'room.sqlite', readOnly: true });
  try {
    const { stateRevision, envelope } = await store.loadRoom(end.roomId);
    assert.equal(stateRevision, end.revision);
    assert.equal(envelope.stateHash, end.stateHash);
    assert.equal(envelope.matchBinding.releaseBinding.releaseId, releaseId);
    assert.equal(envelope.matchBinding.productionReady, false);
    const rosters = envelope.state.authoritativeArmyRostersBySide;
    for (const side of ['player1', 'player2']) {
      assert.equal(rosters[side].mineralBudget, budget);
      assert.equal(rosters[side].mineralSpent, budget);
    }
    results.push({ scale, budget, roomId: end.roomId, revision: stateRevision, round: end.round,
      scores: end.scores, stateHash: end.stateHash, newSignedActions, selectionRef, matchRef, coldRef });
  } finally {
    store.close();
  }
}
assert.equal(battlefield.roomId, results[0].roomId);
assert.equal(siege.results[0].roomId, results[1].roomId);
assert.equal(siege.results[0].stateHash, results[1].stateHash);

const result = {
  schema: 'starcraft_tmg_wave4_pvp_engineering_closeout_v1',
  status: 'passed_existing_engineering_candidate',
  releaseId, sourceHash, abilityScope, selectedRecords, sourceHeldDefinitions: heldIds.size,
  excludedHeldRecords, results,
  firebatTemplate: { dimensionsMillimetres: firebatTemplateMillimetres, engineeringOnly: true,
    coverageRef: ref('firebat-flamer-coverage'), fightRef: ref('firebat-flamer-melee-web') },
  media: { builderRef: ref('pvp-builder-media-web-v28'), battlefieldRef: ref('pvp-battlefield-media-web-v28') },
  siegeAuditRef: ref('pvp-siege-template-v28-terminal-audit'),
  completedNonHeldAtoms: atomSnapshot.implementedCumulativeAtoms,
  remainingFullAdmissionAtomIds: atomSnapshot.remainingNonHeldAtomIds,
  fullMatchAdmission: false, productionReady: false, modelCalls: 0,
};
const output = ref('pvp-engineering-closeout');
await atomicWrite(path.join(root, output), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, output, newSignedActions: 0 }));
