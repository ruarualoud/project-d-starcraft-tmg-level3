import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS } from '../packages/source-data/official-firebat-source-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const closeRanks = process.argv.includes('--close-ranks');
const inputs = await loadWave4FirebatInputs(root);
const directory = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/flamer-melee-'));
const roomId = 'wave4-firebat-flamer-melee-' + path.basename(directory);
const scene = createWave4FirebatScene(inputs, { kind: 'melee', stimpack: false,
  upgrades: [{ upgradeName: 'Need A Light?' }], alliedRecordKey: 'marine' });
const { state } = scene;
Object.assign(state, { phase: 'combat', stage: 'activation_phases',
  phaseFirstActorByRound: { '1:combat': { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' } } });
const ally = state.pieces.find(row => row.id === 'ally');
for (const model of ally.models) model.xInches -= 14.5;
declareWave3EngineeringCoherencyV1(state, { planIdPrefix: 'wave4-flamer-melee' });
scene.sourceDefinitionIds.push(...OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS);
scene.runtimeOptions.includeFirebatFlamerAttack = true;
scene.runtimeOptions.includeFirebatFlamerFight = true;
scene.roundControl = false;
const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
const native = bound.open();
let final, startingHash;
const trace = [];
try {
  const seats = await native.create(roomId, bound.authority);
  let current = await native.store.loadRoom(roomId);
  startingHash = current.envelope.stateHash;
  const menu = () => bound.runtime.enumerate(current.envelope.state, { matchBinding: current.envelope.matchBinding });
  const domain = menu().parameterDomains.find(row => row.actionType === 'firebat_flamer_fight');
  assert.ok(domain);
  const raw = domain.sourceDomain || domain;
  const target = current.envelope.state.pieces.find(row => row.id === 'enemy');
  const { declineCloseRanksContributingModelIds, declineCloseRanksEffectiveRateOfAttack } = raw.constraints;
  const [attackerModelId] = raw.constraints.declineCloseRanksFightingModelIds;
  const dice = (declineCloseRanksContributingModelIds.length - 1) * declineCloseRanksEffectiveRateOfAttack;
  assert.ok(dice > 0);
  const actor = current.envelope.state.pieces.find(row => row.id === 'firebat');
  const shift = model => ({ xMilliInches: Math.round(model.xInches * 1000) + 200,
    yMilliInches: Math.round(model.yInches * 1000), elevation: 'ground', supportTerrainIds: [] });
  const parameters = { closeRanksMode: closeRanks ? 'move' : 'decline', primaryTargetUnitId: target.id, attackerModelId,
    ...(closeRanks ? { leadingModelId: attackerModelId, path: [shift(actor.models.find(model => model.id === attackerModelId))],
      placements: actor.models.filter(model => model.id !== attackerModelId)
        .map(model => ({ modelId: model.id, ...shift(model), rotationDegrees: model.baseRotationDegrees || 0 })) } : {}),
    targetModelId: target.models[0].id, allocations: [{ targetUnitId: target.id, dice }] };
  assert.throws(() => bound.runtime.instantiate(current.envelope.state, domain,
    { ...parameters, allocations: [{ targetUnitId: target.id, dice: dice + declineCloseRanksEffectiveRateOfAttack }] }),
  /FIREBAT_MELEE_NUMERIC_ALLOCATION_INVALID/u);
  await native.commit({ roomId, credential: seats.player1, operationKey: 'declare',
    select: row => row.domainId === domain.domainId, parameters: () => parameters });
  current = await native.store.loadRoom(roomId);
  const committedActor = current.envelope.state.pieces.find(row => row.id === 'firebat');
  for (const model of actor.models) assert.equal(Math.round(committedActor.models.find(row => row.id === model.id).xInches * 1000),
    Math.round(model.xInches * 1000) + (closeRanks ? 200 : 0));
  for (let step = 0; current.envelope.state.pendingOfficialFirebatMeleeAttack; step++) {
    assert.ok(step < 30);
    const space = menu();
    const continuation = space.parameterDomains[0];
    const candidate = space.candidates[0];
    const item = continuation || candidate;
    assert.ok(item, 'FIREBAT_FLAMER_FIGHT_SUCCESSOR_REQUIRED');
    const actionType = item.actionType;
    const owner = current.envelope.state.activeSideKey;
    assert.equal(item.sideKey, owner);
    const request = { roomId, credential: seats[owner], operationKey: 'step-' + step };
    if (continuation) Object.assign(request, { select: row => row.domainId === item.domainId,
      parameters: () => timingParameters(item) });
    else {
      const batchId = item.sourceAction?.attackAction?.meleePlan?.firebatBatchId;
      Object.assign(request, { kind: 'finite', select: row => row.action.actionType === actionType
        && (!batchId || row.action.sourceAction?.attackAction?.meleePlan?.firebatBatchId === batchId) });
    }
    await native.commit(request);
    current = await native.store.loadRoom(roomId);
    trace.push({ revision: current.stateRevision, actionType, sideKey: owner });
    console.log(JSON.stringify(trace.at(-1)));
  }
  final = current;
} finally { native.close(); }

const cold = bound.open({ readOnly: true });
let results;
try {
  await cold.restoreDependencies(roomId, bound.authority);
  const saved = await cold.store.loadReplayBundle(roomId);
  const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
  const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
  assert.equal(replay.ok, true);
  assert.deepEqual(replay.envelope, final.envelope);
  const events = journal.flatMap(row => row.events);
  const attacks = events.filter(row => row.type === 'close_combat_attack');
  const declaration = events.find(row => row.type === 'firebat_flamer_fight_declared');
  assert.ok(declaration.numericModelIds.length && !declaration.numericModelIds.includes(declaration.templateModelId));
  assert.equal(attacks.filter(row => !row.templateBatch).length, 1);
  assert.ok(attacks.some(row => row.templateBatch?.mainTarget && row.stages.surgeRolls.length === 0));
  assert.ok(attacks.some(row => row.targetId === 'ally' && row.templateBatch?.mainTarget === false
    && row.stages.surgeRolls.length === 0 && row.stages.surgeResult === 0));
  assert.ok(attacks.some(row => row.casualtyModelIds.length || row.postDamageMarker > 0));
  assert.equal(events.filter(row => row.type === 'firebat_melee_weapon_completed').length, 1);
  assert.equal(final.envelope.state.pieces.find(row => row.id === 'firebat').activatedPhases.combat, true);
  results = { roomId, directoryRef: path.relative(root, directory), signedActions: journal.length,
    startingHash, finalStateHash: final.envelope.stateHash, selectedModelId: declaration.templateModelId, closeRanks,
    numericModelIds: declaration.numericModelIds, nativeColdReplay: true, weaponCompletions: 1, trace,
    batches: attacks.map(row => ({ batchId: row.firebatBatchId, targetId: row.targetId,
      template: row.templateBatch?.mainTarget === undefined ? null : row.templateBatch.mainTarget ? 'main' : 'spillover',
      hitDice: row.stages.hitRolls.length, surgeDice: row.stages.surgeRolls.length, surgeResult: row.stages.surgeResult,
      casualties: row.casualtyModelIds, postDamageMarker: row.postDamageMarker })) };
} finally { cold.close(); }
await atomicWrite(path.join(root, 'docs/development/wave4/evidence',
  closeRanks ? 'firebat-flamer-melee-close-ranks.public.json' : 'firebat-flamer-melee.public.json'), JSON.stringify({
  schema: 'starcraft_tmg_wave4_firebat_flamer_melee_v1', status: 'passed_scoped_native_melee',
  results: [results], geometryMillimetres: [190, 60], sourceHeldDefinitions: 39,
  fullMatchAdmission: false, modelCalls: 0, trainingTruth: false,
}, null, 2) + '\n');
