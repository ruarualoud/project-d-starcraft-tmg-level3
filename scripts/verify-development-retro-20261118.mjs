import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { inspectDevelopmentContext, inspectDevelopmentStatus } from './inspect-development-context.mjs';
import { atomicWrite, readJson } from './lib/development-context.mjs';
import { productBoundaryError, runProductBoundaryCheck, summarizeProductBoundary } from './lib/product-boundary-check.mjs';
import { openWave3EngineeringRoomV1, createWave3ComponentEngineeringAuthorityV1, declareWave3EngineeringCoherencyV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { bindOfficialReleaseRulesRuntimeV2, createOfficialReleaseResolverV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';

const worktree = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const savedDefiler = 'build/ticket-28-zerg-wave3-20261118-v1/defiler-sidearm/stop/';
const read = file => readJson(path.join(worktree, file), 32 * 1024 * 1024);
const digest = async file => createHash('sha256').update(await fs.readFile(path.join(worktree, file))).digest('hex');

async function checkRoomPreview() {
  const [sourceAuthority, stop, descriptor] = await Promise.all([
    read(savedDefiler + 'authority.json'), read(savedDefiler + 'checkpoint-r3.json'), read(savedDefiler + 'runtime.json'),
  ]);
  const releases = createSqliteOfficialReleaseStoreV1({ filename: ':memory:' });
  const rooms = [];
  try {
    const resolver = createOfficialReleaseResolverV2({ store: releases, loadArtifact: read });
    resolver.register(sourceAuthority.dependencies.dataSnapshot.content.releaseManifest);
    const context = await resolver.resolve({ releaseId: sourceAuthority.releaseId, purpose: 'area_ability_component' });
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: sourceAuthority.state,
      definitionIds: [], includeMelee: true, includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true });
    assert.deepEqual(runtime.descriptor, descriptor);
    const bound = bindOfficialReleaseRulesRuntimeV2({ context, runtime });
    const open = rulesRuntime => {
      const native = openWave3EngineeringRoomV1({ directory: worktree, filename: ':memory:', rulesRuntime });
      rooms.push(native);
      return native;
    };
    const existing = structuredClone(sourceAuthority.state);
    const beforeCoherency = existing.pieces.map(piece => piece.coherencyStatus);
    declareWave3EngineeringCoherencyV1(existing, { planIdPrefix: 'hologram-declared-' });
    assert.deepEqual(existing.pieces.map(piece => piece.coherencyStatus), beforeCoherency);
    const outsideBoard = structuredClone(existing);
    outsideBoard.pieces.find(piece => piece.id === 'defiler').models[0].xInches = 0;
    assert.throws(() => declareWave3EngineeringCoherencyV1(outsideBoard, { planIdPrefix: 'hologram-declared-' }),
      error => error.failureKind === 'fixture' && error.failureStage === 'scene_geometry'
        && error.code === 'MODEL_BASE_GEOMETRY_PLACEMENT_OUTSIDE_BATTLEFIELD');

    const phaseEnd = createWave3ComponentEngineeringAuthorityV1({ context, state: stop.envelope.state,
      scenario: { source: 'saved_engineering_checkpoint', scope: 'preview_only', trainingTruth: false } });
    const native = open(bound);
    const finishRequest = { roomId: 'retro-preflight-finite', kind: 'finite',
      choice: { actionType: 'finish_melee_attack_sequence', pieceId: 'defiler' } };
    const finiteSeats = await native.create(finishRequest.roomId, phaseEnd);
    const finite = await native.preflight({ ...finishRequest, credential: finiteSeats.player1 });
    assert.equal(finite.action.actionType, 'finish_melee_attack_sequence');
    assert.equal(finite.stateRevision, 0);
    const fightRoom = 'retro-preflight-parameterized';
    const fightSeats = await native.create(fightRoom, sourceAuthority);
    const fight = await native.preflight({ roomId: fightRoom, credential: fightSeats.player1,
      choice: { actionType: 'fight', pieceId: 'defiler', weaponName: 'Claws' },
      parameters: () => ({ closeRanksMode: 'decline', allocations: [{ targetUnitId: 'goliath', dice: 4 }],
        surgeTargetUnitId: null, criticalTargetUnitId: null }) });
    assert.equal(fight.domain.weaponName, 'Claws');
    assert.equal(fight.stateRevision, 0);
    await assert.rejects(native.preflight({ ...finishRequest, credential: finiteSeats.player1,
      choice: { ...finishRequest.choice, domainId: 'invalid' } }),
    error => error.code === 'ENGINEERING_CHOICE_INVALID' && error.failureKind === 'fixture');

    const invalid = open({ ...bound, apply(...args) {
      const { ok, ...missingAcceptanceFlag } = bound.apply(...args);
      return missingAcceptanceFlag;
    } });
    const invalidSeats = await invalid.create(finishRequest.roomId, phaseEnd);
    await assert.rejects(invalid.preflight({ ...finishRequest, credential: invalidSeats.player1 }),
      error => error.code === 'RULE_RUNTIME_INVALID' && error.failureKind === 'product' && error.failureStage === 'preview');
    assert.equal((await invalid.store.loadRoom(finishRequest.roomId)).stateRevision, 0);
    return { finite: finite.action.actionType, parameterized: fight.domain.weaponName,
      savedCoherencyExact: true, outOfBoundsFixtureRejected: true, malformedChoiceRejected: true,
      missingAcceptanceFlagCaught: true, nativeActionsCommitted: 0 };
  } finally {
    for (const room of rooms) room.close();
    releases.close();
  }
}

async function checkBoundaryRecovery(directory) {
  const identity = { factoryModule: 'scripts/lib/product-boundary-check.mjs',
    factoryExport: 'runProductBoundaryCheck', sourceRef: savedDefiler, contractVersion: 'retro-contract-check-v1' };
  let compileCalls = 0;
  const openProduct = async () => ({});
  const pass = checkpointRef => ({ evidenceRef: checkpointRef, checkpointRef });
  const compile = { name: 'compile', openProduct, check: async () => { compileCalls++; return pass('saved-compile'); } };
  const failure = { name: 'consume', openProduct, check: async (_product, _passed, { saveCheckpoint }) => {
    await saveCheckpoint('saved-r2', 'first branch');
    throw productBoundaryError('Injected acceptance error', {
      code: 'RULE_RUNTIME_INVALID', kind: 'product', stage: 'preview', basis: 'Injected product error',
    });
  } };
  await assert.rejects(runProductBoundaryCheck({ directory, identity, steps: [compile, failure] }), /Injected acceptance error/u);
  const stopped = await readJson(path.join(directory, 'boundary.json'));
  assert.deepEqual(summarizeProductBoundary(stopped).checkpoint, { step: 'consume', checkpointRef: 'saved-r2', label: 'first branch' });
  assert.deepEqual(summarizeProductBoundary(stopped).failure, { step: 'consume', kind: 'product',
    code: 'RULE_RUNTIME_INVALID', stage: 'preview', repairRef: null });
  assert.equal(stopped.failures[0].classificationBasis, 'Injected product error');
  await assert.rejects(runProductBoundaryCheck({ directory, identity, steps: [compile, failure] }), /BOUNDARY_REPAIR_REFERENCE_REQUIRED/u);
  const repair = { ...failure, repairRef: 'fixture-repair', check: async () => pass('saved-r3') };
  const result = await runProductBoundaryCheck({ directory, identity, steps: [compile, repair] });
  assert.equal(compileCalls, 1);
  assert.deepEqual(result.failures, stopped.failures);
  assert.deepEqual(summarizeProductBoundary(result).checkpoint, { step: 'consume', checkpointRef: 'saved-r3' });
  return { compileCalls, failurePreserved: true, checkpointPreserved: true, retryWithoutRepairRejected: true };
}

export async function verifyDevelopmentRetro20261118() {
  const status = await inspectDevelopmentStatus({ goalId: 'T27/S272' });
  const context = await inspectDevelopmentContext();
  assert.equal(status.activeWorkId, 'T28-W3-09');
  assert.equal(status.goal.relation, 'different_work');
  assert.equal((await inspectDevelopmentStatus({ goalId: status.activeWorkId })).goal.relation, 'matches');
  assert(context.sources.some(source => source.authoritative && source.generatedMarkdownMatches));
  const protectedFiles = [status.boundaryRef, savedDefiler + 'checkpoint-r3.json'];
  const before = await Promise.all(protectedFiles.map(digest));
  const reportDir = await fs.mkdtemp(path.join(worktree, 'build/development-retro-20261118-'));
  const room = await checkRoomPreview();
  const recovery = await checkBoundaryRecovery(path.join(reportDir, 'isolated-boundary'));
  assert.deepEqual(await Promise.all(protectedFiles.map(digest)), before);
  const result = { status: 'passed', room, recovery, protectedArtifactsUnchanged: true,
    routing: { current: status.activeWorkId, other: status.goal, bytes: Buffer.byteLength(JSON.stringify(status, null, 2)) },
    modelCalls: 0 };
  const reportRef = path.join(reportDir, 'result.json');
  await atomicWrite(reportRef, JSON.stringify(result, null, 2) + '\n');
  return { ...result, reportRef };
}
