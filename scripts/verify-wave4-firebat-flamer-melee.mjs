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
import { applyOfficialFireWallPlacementV1 } from '../packages/product-composition/official-firebat-fire-wall-v1.mjs';
import { OFFICIAL_BEFORE_CASUALTY_COMBINED_POLICY_V1 as policy } from '../packages/rule-atoms/official-before-casualty-batch-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const combined = process.argv.includes('--combined-reactions');
const instinctive = 'card:zagara_s_swarm/instinctive-reaction-any@1';
const closeRanks = combined || process.argv.includes('--close-ranks');
const inputs = await loadWave4FirebatInputs(root);
const existing = process.argv.find(arg => arg.startsWith('--read-room='))?.slice('--read-room='.length);
if (existing) assert.match(existing, /^flamer-melee-[a-zA-Z0-9]{6}$/u);
const prefix = path.join(root, 'build/wave4-web/firebat/flamer-melee-');
const directory = existing ? path.join(path.dirname(prefix), existing) : await fs.mkdtemp(prefix);
const roomId = 'wave4-firebat-flamer-melee-' + path.basename(directory);
const scene = createWave4FirebatScene(inputs, { kind: 'melee', stimpack: false,
  ...(combined ? { fireWallPlacement: true, extraSourceDefinitionIds: OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS, opponentRecordKey: 'roach', opponentFaction: 'zagara_s_swarm',
    opponentCards: ['accelerating_creep'], reactionDefinitionIds: [...policy.sourceDefinitionIds, instinctive],
    beforeCasualtyPolicyVersion: policy.version } : {}),
  upgrades: [{ upgradeName: 'Need A Light?' }], alliedRecordKey: 'marine' });
const { state } = scene;
Object.assign(state, { phase: 'combat', stage: 'activation_phases',
  phaseFirstActorByRound: { '1:combat': { round: 1, phase: 'combat', chosenFirstActorSideKey: 'player1' } } });
const ally = state.pieces.find(row => row.id === 'ally');
for (const model of ally.models) model.xInches -= combined ? 12.5 : 14.5;
if (combined) {
  const enemy = state.pieces.find(piece => piece.id === 'enemy');
  const facing = state.pieces.find(piece => piece.id === 'firebat').models[1];
  const gap = facing.xInches + (facing.baseWidthInches + enemy.models[0].baseWidthInches) / 2 + 0.35 - enemy.models[0].xInches;
  for (const model of enemy.models) model.xInches += gap;
}
declareWave3EngineeringCoherencyV1(state, { planIdPrefix: 'wave4-flamer-melee' });
if (!combined) scene.sourceDefinitionIds.push(...OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS);
scene.runtimeOptions.includeFirebatFlamerAttack = true;
scene.runtimeOptions.includeFirebatFlamerFight = true;
scene.roundControl = false;
if (combined) {
  Object.assign(scene.runtimeOptions, { includeHits: true, includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallCloseRanks: true, includeFireWallCharge: true, includeFireWallDeployAndDisengage: true,
    includeArmourReactions: true, includeTargetReactions: true, includeReleaseZergTargetReactions: true });
  const actor = state.pieces.find(piece => piece.id === 'firebat');
  const route = state.officialCharacteristicStatusFamilySourceBundle.routes.find(row => row.effectKind === 'pre_movement_fire_wall');
  // Start immediately before the Fight with a source-bound wall already on the battlefield.
  applyOfficialFireWallPlacementV1(state, route, { sideKey: actor.sideKey, characteristicStatusPlan: {
    sourceInstanceId: actor.id, canonicalParameters: { positions: [{ xMilliInches: 13100, yMilliInches: 9900, rotationDegrees: 0 }] } } }, actor, []);
}
const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
const native = bound.open({ readOnly: Boolean(existing) });
let final, startingHash;
const trace = [];
if (existing) {
  try { final = await native.store.loadRoom(roomId); } finally { native.close(); }
} else try {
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
  if (combined) {
    assert.equal(current.envelope.state.pendingOfficialFireWallMovement.stage, 'damage');
    assert.equal(current.envelope.state.pendingOfficialFirebatMeleeAttack, undefined);
    for (let step = 0; current.envelope.state.pendingOfficialFireWallMovement?.stage === 'damage'; step++) {
      assert.ok(step < 10);
      const space = menu(), choice = space.parameterDomains[0], item = choice || space.candidates[0];
      await native.commit({ roomId, credential: seats[item.sideKey], operationKey: 'wall-' + step,
        ...(choice ? { select: row => row.domainId === item.domainId, parameters: () => timingParameters(item) }
          : { kind: 'finite', select: row => row.action.actionType === item.actionType }) });
      current = await native.store.loadRoom(roomId);
    }
    const follow = menu().parameterDomains.find(row => row.actionType === 'firebat_flamer_fight');
    assert.ok(follow);
    assert.deepEqual(follow.parameterSchema.properties.closeRanksMode.enum, ['decline']);
    const remainingDice = (follow.constraints.declineCloseRanksContributingModelIds.length - 1)
      * follow.constraints.declineCloseRanksEffectiveRateOfAttack;
    const resumed = { closeRanksMode: 'decline', primaryTargetUnitId: target.id,
      attackerModelId: follow.constraints.declineCloseRanksFightingModelIds[0], targetModelId: target.models[0].id,
      allocations: remainingDice ? [{ targetUnitId: target.id, dice: remainingDice }] : [] };
    await native.commit({ roomId, credential: seats[follow.sideKey], operationKey: 'resume-flamer',
      select: row => row.domainId === follow.domainId, parameters: () => resumed });
    current = await native.store.loadRoom(roomId);
  }
  const committedActor = current.envelope.state.pieces.find(row => row.id === 'firebat');
  for (const model of actor.models.filter(model => !committedActor.models.find(row => row.id === model.id).isDestroyed)) assert.equal(Math.round(committedActor.models.find(row => row.id === model.id).xInches * 1000),
    Math.round(model.xInches * 1000) + (closeRanks ? 200 : 0));
  for (let step = 0; current.envelope.state.pendingOfficialFirebatMeleeAttack; step++) {
    assert.ok(step < 30);
    const space = menu();
    const continuation = space.parameterDomains.find(row => row.definitionId === instinctive) || space.parameterDomains[0];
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
  startingHash = saved.initialEnvelope.stateHash;
  if (existing) for (const row of journal) trace.push({ revision: row.postStateRevision, actionType: row.action.actionType, sideKey: row.action.sideKey });
  const events = journal.flatMap(row => row.events);
  const attacks = events.filter(row => row.type === 'close_combat_attack');
  const declaration = events.find(row => row.type === 'firebat_flamer_fight_declared');
  assert.ok(declaration.numericModelIds.length && !declaration.numericModelIds.includes(declaration.templateModelId));
  if (combined) assert.ok(final.envelope.state.officialReactionHistory.some(row => row.definitionId === instinctive));
  assert.equal(attacks.filter(row => !row.templateBatch).length, 1);
  assert.ok(attacks.some(row => row.templateBatch?.mainTarget && row.stages.surgeRolls.length === 0));
  assert.ok(attacks.some(row => row.targetId === 'ally' && row.templateBatch?.mainTarget === false
    && row.stages.surgeRolls.length === 0 && row.stages.surgeResult === 0));
  if (combined) {
    const wallRevision = journal.findIndex(row => row.action.fireWallThreat || row.events.some(event => event.type.startsWith('fire_wall_')));
    const flamerRevision = journal.findIndex(row => row.events.includes(declaration));
    assert.ok(wallRevision >= 0 && wallRevision < flamerRevision);
    assert.ok(attacks.every(row => row.stages.hitRolls.length > 0));
  } else assert.ok(attacks.some(row => row.casualtyModelIds.length || row.postDamageMarker > 0));
  assert.equal(events.filter(row => row.type === 'firebat_melee_weapon_completed').length, 1);
  assert.equal(final.envelope.state.pieces.find(row => row.id === 'firebat').activatedPhases.combat, true);
  results = { roomId, directoryRef: path.relative(root, directory), signedActions: journal.length,
    startingHash, finalStateHash: final.envelope.stateHash, selectedModelId: declaration.templateModelId, closeRanks,
    ...(combined ? { initialWallFromNativePlacement: true, interruptedCloseRanks: true, targetReactionId: instinctive } : {}),
    numericModelIds: declaration.numericModelIds, nativeColdReplay: true, weaponCompletions: 1, trace,
    batches: attacks.map(row => ({ batchId: row.firebatBatchId, targetId: row.targetId,
      template: row.templateBatch?.mainTarget === undefined ? null : row.templateBatch.mainTarget ? 'main' : 'spillover',
      hitDice: row.stages.hitRolls.length, surgeDice: row.stages.surgeRolls.length, surgeResult: row.stages.surgeResult,
      casualties: row.casualtyModelIds, postDamageMarker: row.postDamageMarker })) };
} finally { cold.close(); }
await atomicWrite(path.join(root, 'docs/development/wave4/evidence',
  combined ? 'firebat-flamer-melee-combined.public.json' : closeRanks ? 'firebat-flamer-melee-close-ranks.public.json' : 'firebat-flamer-melee.public.json'), JSON.stringify({
  schema: 'starcraft_tmg_wave4_firebat_flamer_melee_v1', status: 'passed_scoped_native_melee',
  results: [results], geometryMillimetres: [190, 60], sourceHeldDefinitions: 39,
  fullMatchAdmission: false, modelCalls: 0, trainingTruth: false,
}, null, 2) + '\n');
