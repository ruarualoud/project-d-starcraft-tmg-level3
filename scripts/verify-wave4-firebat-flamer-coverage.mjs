import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS } from '../packages/source-data/official-firebat-source-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await loadWave4FirebatInputs(root);
const directory = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/flamer-coverage-'));
const results = [];
const only = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const cases = ['ranged', 'melee'].filter(kind => !only || kind === only);
assert.ok(cases.length);
for (const kind of cases) {
  const ranged = kind === 'ranged';
  const scene = createWave4FirebatScene(inputs, {
    kind, stimpack: false, compositionKind: ranged ? 'large' : 'small',
    upgrades: ranged ? [] : [{ upgradeName: 'Need A Light?' }],
    ...(ranged ? { alliedRecordKey: 'marine' } : {}),
  });
  const { state } = scene;
  const phase = ranged ? 'assault' : 'combat';
  Object.assign(state, { phase, stage: 'activation_phases',
    phaseFirstActorByRound: { ['1:' + phase]: { round: 1, phase, chosenFirstActorSideKey: 'player1' } } });
  if (ranged) {
    for (const [pieceId, x] of [['enemy', 18.3], ['ally', 22.1]]) {
      for (const [index, model] of state.pieces.find(piece => piece.id === pieceId).models.entries()) {
        const slot = [2, 0, 1, 3, 4, 5][index];
        Object.assign(model, { xInches: x + (slot % 2) * 1.35, yInches: 10.65 + Math.floor(slot / 2) * 1.35 });
      }
    }
    declareWave3EngineeringCoherencyV1(state, { planIdPrefix: 'wave4-flamer-coverage' });
  }
  scene.sourceDefinitionIds.push(...OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS);
  scene.runtimeOptions.includeFirebatFlamerCoverage = true;
  scene.roundControl = false;
  const caseDirectory = path.join(directory, kind);
  const roomId = 'wave4-firebat-flamer-' + kind + '-' + path.basename(directory);
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory: caseDirectory });
  const native = bound.open();
  let before, request, proof;
  try {
    await native.create(roomId, bound.authority);
    before = await native.store.loadRoom(roomId);
    const world = before.envelope.state;
    const actor = world.pieces.find(piece => piece.id === 'firebat');
    const target = world.pieces.find(piece => piece.id === 'enemy');
    const weapon = ranged ? 'Perdition Flamethrower' : 'Flame Strike';
    const menu = bound.runtime.enumerate(world, { matchBinding: before.envelope.matchBinding, includeDisabled: true });
    const domain = menu.parameterDomains.find(row => row.pieceId === actor.id && row.weaponName === weapon);
    assert.ok(domain, 'FIREBAT_ORDINARY_WEAPON_DOMAIN_REQUIRED:' + kind + ':'
      + JSON.stringify(menu.candidates.filter(row => row.pieceId === actor.id).map(row => row.disabledReason)));
    const [targetModel] = target.models;
    request = { queryKind: 'firebat_flamer_coverage', pieceId: actor.id,
      primaryTargetUnitId: target.id, shots: [] };
    if (!ranged) {
      const ranks = domain.constraints;
      request.fightParameters = { closeRanksMode: 'decline',
        allocations: [{ targetUnitId: target.id, dice: ranks.declineCloseRanksAttackDice }],
        surgeTargetUnitId: target.id };
    }
    const numeric = bound.runtime.query(world, request);
    assert.ok(numeric.ok && !numeric.mutationAuthority);
    assert.equal(numeric.stateHash, hash(world));
    assert.deepEqual(numeric.result.shots, []);
    const selected = ranged ? actor.models.filter(model => model.yInches === 12)
      .sort((a, b) => b.xInches - a.xInches).slice(0, 2).map(model => model.id)
      : domain.constraints.declineCloseRanksFightingModelIds.slice(0, 1);
    request.shots = selected.map(attackerModelId => ({ attackerModelId, targetModelId: targetModel.id }));
    proof = bound.runtime.query(world, request);
    assert.ok(proof.ok && !proof.mutationAuthority && !proof.result.completeAttackResolution);
    assert.deepEqual(proof.result.substitution.templateModelIds, [...selected].sort());
    assert.deepEqual(proof.result.substitution.numericModelIds,
      numeric.result.substitution.numericModelIds.filter(id => !selected.includes(id)));
    for (const shot of proof.result.shots) {
      const primary = shot.batches[0];
      assert.ok(primary.mainTarget && primary.affectedModelIds.includes(targetModel.id));
      assert.equal(primary.fixedSurgeResult, primary.affectedModelIds.length);
      assert.ok(shot.batches.every(batch => batch.surgeDice === 0 && batch.baseAttackDice === batch.affectedModelIds.length));
      assert.ok(shot.batches.slice(1).every(batch => batch.fixedSurgeResult === 0 && !batch.appliesRateOfAttackModifiers));
    }
    if (ranged) assert.ok(proof.result.shots.every(shot => shot.batches.some(batch => batch.unitId === 'ally' && !batch.mainTarget)));
    assert.throws(() => bound.runtime.query(world, { ...request, shots: [request.shots[0], request.shots[0]] }),
      /FIREBAT_SUBSTITUTION_MODEL_SELECTION_INVALID/u);
    assert.throws(() => bound.runtime.query(world, { ...request, shots: [{ attackerModelId: targetModel.id, targetModelId: targetModel.id }] }),
      /FIREBAT_SUBSTITUTION_MODEL_SELECTION_INVALID/u);
    assert.deepEqual(await native.store.loadRoom(roomId), before);
  } finally { native.close(); }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const state = (await cold.store.loadRoom(roomId)).envelope.state;
    assert.deepEqual(bound.runtime.query(state, request), proof);
  } finally { cold.close(); }
  results.push({ kind, roomId, directoryRef: path.relative(root, caseDirectory), stateHash: before.envelope.stateHash,
    sourceProfileHash: proof.sourceProfileHash, coverageRuntimeHash: proof.coverageRuntimeHash,
    queryReceiptHash: proof.queryReceiptHash, shots: proof.result.shots.map(shot =>
      ({ attackerModelId: shot.attackerModelId, batches: shot.batches })),
    numericModelIds: proof.result.substitution.numericModelIds, unchangedSignedRevision: before.stateRevision,
    coldCoverageMatches: true, actualDamageResolved: false });
  console.log(JSON.stringify({ kind, templates: proof.result.shots.length, numeric: proof.result.substitution.numericModelIds.length }));
}
const report = { schema: 'starcraft_tmg_wave4_firebat_flamer_coverage_v1', status: 'passed_scoped_query',
  geometryMillimetres: [190, 60], engineeringOnly: true, results, sourceHeldDefinitions: 39,
  newCompleteAtoms: 0, fullMatchAdmission: false, modelCalls: 0, trainingTruth: false };
await atomicWrite(only ? path.join(directory, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/firebat-flamer-coverage.public.json'),
JSON.stringify(report, null, 2) + '\n');
