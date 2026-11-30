import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { WAVE4_PVP_SCANNER_SWEEP_ID, WAVE4_PVP_TURRET_DEFINITIONS } from './support/wave4-pvp-scoped-table-v1.mjs';
import { wave4SourceDomain } from './support/wave4-pvp-ability-witness-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { createOfficialUnitLifecycleFamilyAdapterV1 } from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import { allowsOfficialSpawnRoundSpecialAbilityV1 } from '../packages/rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidence = 'docs/development/wave4/evidence/pvp-added-tactics-release-selection-web.public.json';
const read = async file => JSON.parse(await fs.readFile(path.resolve(root, file), 'utf8'));
const original = await read(evidence);
const originalDirectory = path.resolve(root, original.directoryRef, 'rooms', original.roomId);
const stage = await fs.mkdtemp(path.resolve(root, 'build/wave4-web/tactics-set-native-'));
console.log(JSON.stringify({ directoryRef: path.relative(root, stage) }));
const [inputs, authority, scope] = await Promise.all([
  compileWave4PvpDataCandidate(root), read(path.join(originalDirectory, 'authority.json')),
  read(path.join(originalDirectory, 'scope.json')),
]);
const source = await bindWave4TurretRoom({ inputs, ...scope, state: authority.state, directory: path.join(stage, 'source-binding') });
const readOnly = source.open({ directory: originalDirectory, readOnly: true });
const openingRevision = 5;
let opening;
try {
  await readOnly.restoreDependencies(original.roomId, authority);
  const { initialEnvelope, privateJournal } = await readOnly.store.loadReplayBundle(original.roomId);
  const journal = privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt).filter(row => row.postStateRevision <= openingRevision);
  assert.equal(journal.length, openingRevision);
  assert.ok(journal.every(row => row.confirmationProofHash && row.refereeSignature));
  const replay = readOnly.engine.replay({ initialEnvelope, journal });
  assert.equal(replay.ok, true);
  opening = replay.envelope;
  assert.equal(opening.stateHash, journal.at(-1).postStateHash);
} finally { readOnly.close(); }

const { state, matchBinding } = opening;
assert.equal(state.officialSpatialAuraScope, 'battlefield_only_v1');
assert.equal(state.officialDetectionHiddenLossPolicy.includeBattlefieldDetectionIndicators, true);
assert.equal(state.activeSideKey, 'player2');
const domainFor = (branch, world, binding, definitionId) => branch.runtime.enumerate(world, { matchBinding: binding })
  .parameterDomains.find(domain => domain.definitionId === definitionId);
const setId = WAVE4_PVP_TURRET_DEFINITIONS.set;
const coordinate = { xMilliInches: 8100, yMilliInches: 5400 };
const setParameters = domain => {
  const schema = wave4SourceDomain(domain).parameterSchema;
  return { ...timingParameters({ parameterSchema: { ...schema, required: schema.required.filter(key => key !== 'coordinate') } }), coordinate };
};
const initialSet = domainFor(source, state, matchBinding, setId);
assert.ok(initialSet);
const placement = createOfficialUnitLifecycleFamilyAdapterV1(state.officialUnitLifecycleFamilySourceBundle);
const params = setParameters(initialSet);
assert.equal(placement.preview(state, { domain: wave4SourceDomain(initialSet), parameters: params }).ok, true);
assert.throws(() => placement.preview(state, {
  domain: wave4SourceDomain(initialSet), parameters: { ...params, coordinate: { ...coordinate, xMilliInches: -1000 } },
}), /^Error: MODEL_BASE_GEOMETRY_PLACEMENT_OUTSIDE_BATTLEFIELD(:|$)/);

const roomId = 'wave4-v19-scanner-and-turret';
const bound = await bindWave4TurretRoom({ inputs, ...scope, state, directory: stage,
  scenario: { ...scope.scenario, kind: 'wave4_tactics_set_signed_prefix', sourceRoomId: original.roomId,
    sourceStateHash: opening.stateHash, sourcePrefixReceipts: openingRevision } });
const native = bound.open();
let final;
try {
  const seats = await native.create(roomId, bound.authority);
  const before = await native.store.loadRoom(roomId);
  const scan = domainFor(bound, before.envelope.state, before.envelope.matchBinding, WAVE4_PVP_SCANNER_SWEEP_ID);
  assert.ok(scan);
  const scanParameters = {
    activeUnitId: scan.pieceId, coordinate,
    paymentCardInstanceIds: wave4SourceDomain(scan).parameterSchema.paymentCardInstanceIdsByChoice.default[0],
  };
  await native.commit({ roomId, credential: seats.player2, operationKey: 'scanner-sweep',
    select: row => row.domainId === scan.domainId, parameters: () => scanParameters });
  const scanned = await native.store.loadRoom(roomId);
  assert.ok(scanned.envelope.state.officialBattlefieldAssetBindings.some(row =>
    row.sourceDefinitionId === WAVE4_PVP_SCANNER_SWEEP_ID && row.assetKind === 'detection_aura'));
  const set = domainFor(bound, scanned.envelope.state, scanned.envelope.matchBinding, setId);
  assert.ok(set, 'WAVE4_V19_SCANNER_MUST_LEAVE_HOSTILE_INCUBATION_AVAILABLE');
  await native.commit({ roomId, credential: seats.player2, operationKey: 'hostile-incubation',
    select: row => row.domainId === set.domainId, parameters: () => setParameters(set) });
  final = await native.store.loadRoom(roomId);
} finally { native.close(); }

const cold = bound.open({ readOnly: true });
try {
  await cold.restoreDependencies(roomId, bound.authority);
  const { initialEnvelope, privateJournal } = await cold.store.loadReplayBundle(roomId);
  const journal = privateJournal.filter(row => row.payload.type === 'accepted_transition')
    .map(row => row.payload.payload.receipt);
  assert.equal(journal.length, 2);
  assert.ok(journal.every(row => row.applyingSeatKey === 'player2' && row.refereeSignature && row.confirmationProofHash));
  const replay = cold.engine.replay({ initialEnvelope, journal });
  assert.equal(replay.ok, true);
  assert.equal(replay.envelope.stateHash, final.envelope.stateHash);
  const world = replay.envelope.state;
  const spawn = journal.at(-1).events.find(event => event.type === 'spawn_round_ability_lock_bound' && event.sourceDefinitionId === setId);
  const turret = world.pieces.find(row => row.id === spawn?.pieceId);
  assert.ok(turret?.isOnField && turret.officialUnitRecordKey === 'army_units:infested_missile_turret');
  const [model] = turret.models;
  assert.deepEqual([model.xInches, model.yInches], [coordinate.xMilliInches / 1000, coordinate.yMilliInches / 1000]);
  assert.equal(allowsOfficialSpawnRoundSpecialAbilityV1(world, turret, 'Detection'), false);
  assert.equal(allowsOfficialSpawnRoundSpecialAbilityV1(world, turret, 'Ocular Overwatch'), false);
  const proof = {
    schema: 'starcraft_tmg_wave4_pvp_tactics_set_native_v1', status: 'passed_scoped_native',
    roomId, directoryRef: path.relative(root, stage), sourceOpeningRoomId: original.roomId,
    sourceOpeningRevision: openingRevision, sourceOpeningStateHash: opening.stateHash,
    preScannerPlacementPreviewPassed: true, outOfBoundsRejected: true,
    scannerRevision: 1, turretRevision: 2, coordinate, turretId: turret.id, turretBaseMillimetres: 80,
    spawnRoundLocksVerified: true, readOnlyColdReplay: true,
    stateHash: final.envelope.stateHash, sourceHeldDefinitions: 39, newGameAtoms: 0, fullMatchAdmission: false, modelCalls: 0,
  };
  await atomicWrite(path.join(stage, 'pvp-tactics-set-native.public.json'), JSON.stringify(proof, null, 2) + '\n');
  console.log(JSON.stringify(proof));
} finally { cold.close(); }
