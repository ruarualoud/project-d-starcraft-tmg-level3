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
const attack = process.argv.includes('--attack');
const only = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
const cases = (attack ? ['ranged'] : ['ranged', 'melee']).filter(kind => !only || kind === only);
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
  if (attack) scene.runtimeOptions.includeFirebatFlamerAttack = true;
  scene.roundControl = false;
  const caseDirectory = path.join(directory, kind);
  const roomId = 'wave4-firebat-flamer-' + kind + '-' + path.basename(directory);
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory: caseDirectory });
  const native = bound.open();
  let before, request, proof, final, attackProof;
  try {
    const seats = await native.create(roomId, bound.authority);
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
    if (attack) {
      const entry = menu.parameterDomains.find(row => row.actionType === 'firebat_flamer_attack');
      assert.ok(entry);
      const parameters = { primaryTargetUnitId: target.id, shots: request.shots };
      assert.throws(() => bound.runtime.instantiate(world, entry, { ...parameters, shots: [] }),
        /FIREBAT_FLAMER_DECLARATION_INVALID/u);
      await native.commit({ roomId, credential: seats.player1, operationKey: 'declare',
        select: row => row.domainId === entry.domainId, parameters: () => parameters });
      let current = await native.store.loadRoom(roomId);
      assert.deepEqual(current.envelope.state.pieces, before.envelope.state.pieces);
      const batchPlans = [];
      for (let step = 0; current.envelope.state.pendingOfficialBlastTemplateAttack; step++) {
        assert.ok(step < 35);
        const state = current.envelope.state;
        const options = { matchBinding: current.envelope.matchBinding };
        const continuations = bound.runtime.enumerate(state, options);
        assert.ok(continuations.candidates.every(row => row.actionType === 'resolve_blast_template_batch')
          && continuations.parameterDomains.every(row => row.actionType === 'choose_blast_template_casualties'));
        const next = batchPlans.length === 0 ? continuations.candidates.find(row =>
          row.sourceAction?.selectedBatchId === proof.result.shots[0].attackerModelId + '::ally') : continuations.candidates[0];
        const action = next?.sourceAction;
        if (action?.rangedPlan) {
          const context = bound.runtime.templateAttack.inspectContext(state, action);
          const { profileForBatch, mechanicalPlan, geometry } = context;
          const template = geometry.templateBatch;
          assert.ok(profileForBatch.instant);
          assert.equal(mechanicalPlan.chance.layout.surge, template ? 0 : 1);
          if (template) {
            assert.equal(profileForBatch.hitDice.length, template.affectedModelIds.length);
            assert.equal(profileForBatch.surge?.fixedResult ?? 0, template.mainTarget ? template.affectedModelIds.length : 0);
          } else {
            assert.ok(profileForBatch.hitDice.length > 0);
            assert.deepEqual([...new Set(profileForBatch.hitDice.map(row => row.attackerModelId))].sort(),
              proof.result.substitution.numericModelIds);
          }
          batchPlans.push({ batchId: action.selectedBatchId, ownerSide: next.sideKey, targetId: action.targetId,
            template: Boolean(template), mainTarget: template?.mainTarget ?? true, dice: mechanicalPlan.chance.layout,
            fixedSurge: profileForBatch.surge?.fixedResult ?? null });
        }
        const choice = continuations.parameterDomains[0];
        if (choice) {
          const owner = state.pieces.find(piece => piece.id === state.pendingOfficialBlastTemplateAttack.currentAction.targetId);
          assert.equal(choice.sideKey, owner.sideKey);
          const raw = choice.sourceDomain || choice;
          const selection = raw.constraints.legalSelections[0];
          assert.ok(selection);
          await native.commit({ roomId, credential: seats[choice.sideKey], operationKey: 'casualty-' + step,
            select: row => row.domainId === choice.domainId,
            parameters: () => raw.parameterSchema.required.includes('casualtyModelIds')
              ? { casualtyModelIds: selection.casualtyModelIds } : { casualtySelectionHash: selection.selectionHash } });
        } else {
          assert.ok(next);
          await native.commit({ roomId, credential: seats[next.sideKey], operationKey: 'batch-' + step, kind: 'finite',
            select: row => row.action.sourceAction?.selectedBatchId === action.selectedBatchId });
        }
        current = await native.store.loadRoom(roomId);
      }
      final = current;
      const { privateJournal } = await native.store.loadReplayBundle(roomId);
      const journal = privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
      const events = journal.flatMap(row => row.events);
      const attacks = events.filter(row => row.type === 'ranged_attack');
      assert.equal(attacks.filter(row => row.firebatBatchKind === 'numeric').length, 1);
      assert.ok(attacks.some(row => row.templateBatch?.mainTarget));
      assert.ok(attacks.some(row => row.targetId === 'ally' && row.firebatBatchKind === 'flamer'));
      assert.ok(attacks.some(row => row.casualtyModelIds.length || row.postDamageMarker > 0));
      assert.equal(events.filter(row => row.type === 'ranged_weapon_completed').length, 1);
      assert.equal(final.envelope.state.pieces.find(piece => piece.id === actor.id).activatedPhases.assault, true);
      attackProof = { signedActions: journal.length, terminalStateHash: final.envelope.stateHash, batchPlans,
        settlements: attacks.map(row => ({ batchId: row.firebatBatchId, targetId: row.targetId,
          hitDice: row.stages.hit.dice, surgeRolls: row.stages.effects.surgeRolls, surgeResults: row.stages.effects.surgeResults,
          casualtyModelIds: row.casualtyModelIds, postDamageMarker: row.postDamageMarker })), weaponCompletions: 1 };
    }
  } finally { native.close(); }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const saved = await cold.store.loadReplayBundle(roomId);
    const state = saved.initialEnvelope.state;
    assert.deepEqual(bound.runtime.query(state, request), proof);
    if (attack) {
      const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
      const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
      assert.equal(replay.ok, true);
      assert.deepEqual(replay.envelope, final.envelope);
      attackProof.coldReplay = true;
    }
  } finally { cold.close(); }
  results.push({ kind, roomId, directoryRef: path.relative(root, caseDirectory), stateHash: before.envelope.stateHash,
    sourceProfileHash: proof.sourceProfileHash, coverageRuntimeHash: proof.coverageRuntimeHash,
    queryReceiptHash: proof.queryReceiptHash, shots: proof.result.shots.map(shot =>
      ({ attackerModelId: shot.attackerModelId, batches: shot.batches })),
    numericModelIds: proof.result.substitution.numericModelIds, unchangedSignedRevision: before.stateRevision,
    coldCoverageMatches: true, actualDamageResolved: attack, ...(attack ? { attack: attackProof } : {}) });
  console.log(JSON.stringify({ kind, templates: proof.result.shots.length, numeric: proof.result.substitution.numericModelIds.length }));
}
const report = { schema: attack ? 'starcraft_tmg_wave4_firebat_flamer_attack_v1' : 'starcraft_tmg_wave4_firebat_flamer_coverage_v1',
  status: attack ? 'passed_scoped_native_ranged' : 'passed_scoped_query',
  geometryMillimetres: [190, 60], engineeringOnly: true, results, sourceHeldDefinitions: 39,
  newCompleteAtoms: 0, fullMatchAdmission: false, modelCalls: 0, trainingTruth: false };
await atomicWrite(only ? path.join(directory, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence', attack ? 'firebat-flamer-attack.public.json' : 'firebat-flamer-coverage.public.json'),
JSON.stringify(report, null, 2) + '\n');
