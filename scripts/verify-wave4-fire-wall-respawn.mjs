import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID as wallDefinitionId } from '../packages/source-data/official-firebat-source-v1.mjs';
import { OFFICIAL_SWARMLING_RECONSTITUTION_DEFINITION_ID, OFFICIAL_VILELING_RECONSTITUTION_DEFINITION_ID }
  from '../packages/source-data/official-respawn-morph-data-bundle-v1.mjs';
import { inspectOfficialMultiModelCasualtySelectionV1 } from '../packages/rule-atoms/official-multi-model-casualty-resolution-kernel-v1.mjs';
import { resolveOfficialCurrentSupplyValueV1 } from '../packages/rule-atoms/official-unit-card-supply-rules-kernel-v1.mjs';
import { loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { createWave4FirebatScene } from './support/wave4-firebat-room-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prefix = await fs.mkdtemp(path.join(root, 'build/wave4-web/firebat/fire-wall-respawn-'));
const cocoon = 'card:cocoon/spawn-larva-any@1';
const cases = [
  { id: 'cocoon-wall', unitKey: 'zergling', definitionId: cocoon },
  { id: 'cocoon-clear', unitKey: 'zergling', definitionId: cocoon, clear: true },
  { id: 'cocoon-destroyed', unitKey: 'zergling', definitionId: cocoon, destroyed: true },
  { id: 'vileling-replan', unitKey: 'vileling__zergling_', definitionId: OFFICIAL_VILELING_RECONSTITUTION_DEFINITION_ID, replan: true },
  { id: 'swarmling-wall', unitKey: 'swarmling__zergling_', definitionId: OFFICIAL_SWARMLING_RECONSTITUTION_DEFINITION_ID },
];
const selected = process.argv.find(arg => arg.startsWith('--case='))?.slice(7);
assert.ok(!selected || cases.some(spec => spec.id === selected));
const inputs = await loadWave4FirebatInputs(root);
const actor = state => state.pieces.find(piece => piece.id === 'enemy');
const isAlive = model => model.isOnField && !model.isDestroyed;
const wallThreat = action => action && (action.fireWallThreat || wallThreat(action.sourceAction));
const results = [];

function makeScene(spec) {
  const scene = createWave4FirebatScene(inputs, { fireWallPlacement: true, opponentRecordKey: spec.unitKey,
    opponentFaction: 'zagara_s_swarm', opponentCards: spec.definitionId === cocoon ? ['reactive_creep', 'cocoon'] : ['reactive_creep'],
    opponentStartsInReserves: true, unitLifecycleDefinitionIds: [spec.definitionId],
    upgrades: [{ upgradeName: 'Incinerator Gauntlets' }] });
  const unit = actor(scene.state);
  const survivors = spec.destroyed ? 1 : 7;
  Object.assign(unit, { isOnField: true, isInReserves: false, deploymentStatus: 'deployed',
    leadingModelId: unit.models[0].id, currentModels: survivors });
  const base = unit.models[0].baseWidthInches;
  const offsets = [[0, 0], [0, -1], [0, 1], [0, 2], [-1, 0], [-1, -1], [-1, 1]];
  for (const [index, model] of unit.models.entries()) {
    if (index < survivors) {
      const [x, y] = offsets[index];
      Object.assign(model, { isOnField: true, isDestroyed: false, damage: 0, remainingWounds: 1,
        xInches: 2.09 + x * base, yInches: 12 + y * base, elevation: 'ground_level' });
    } else Object.assign(model, { isOnField: false, isDestroyed: true, damage: 1, remainingWounds: 0, xInches: null, yInches: null });
  }
  unit.destroyedModelIds = unit.models.filter(model => model.isDestroyed).map(model => model.id);
  unit.currentSupply = resolveOfficialCurrentSupplyValueV1({ unitCardSupplyDataBundle: scene.state.officialUnitCardSupplyDataBundle,
    recordKey: unit.officialUnitRecordKey, currentModels: survivors,
    isDestroyed: false, rulesOwnedCurrentModelCountRequested: true }).currentSupplyValue;
  for (const model of scene.state.pieces.find(piece => piece.id === 'firebat').models) model.xInches -= 2;
  declareWave3EngineeringCoherencyV1(scene.state, { planIdPrefix: 'fire-wall-respawn-' + spec.id });
  Object.assign(scene.runtimeOptions, { includeFireWallPlacementOnly: false, includeFireWallMovement: true,
    includeFireWallRespawnSet: true, includeHits: true });
  scene.roundDefinitionIds = scene.sourceDefinitionIds;
  Object.assign(scene.scenario, { kind: 'wave4_fire_wall_respawn', caseId: spec.id, fireWallPlacementOnly: false });
  return scene;
}

function intent(returned, contact, direction = 'right') {
  const x = contact.xInches + (direction === 'right' ? returned.baseWidthInches : 0);
  const y = contact.yInches + (direction === 'up' ? returned.baseDepthInches : 0);
  return { leadingModelId: returned.id, placements: [{ modelId: returned.id, contactModelId: contact.id,
    xMilliInches: Math.round(x * 1000), yMilliInches: Math.round(y * 1000), rotationDegrees: 0 }] };
}

for (const spec of cases.filter(row => !selected || row.id === selected)) {
  const roomId = 'wave4-' + spec.id + '-' + path.basename(prefix);
  const directory = path.join(prefix, spec.id);
  const scene = makeScene(spec);
  const bound = await bindWave4TurretRoom({ inputs, ...scene, directory });
  const native = bound.open();
  let head, boundaryRevision, replacementContactModelId, returnedId, originalContactModelId, casualtyIds, noTriggerProof;
  try {
    const seats = await native.create(roomId, bound.authority);
    const load = () => native.store.loadRoom(roomId);
    const menu = (room, sideKey = room.envelope.state.activeSideKey) => bound.runtime.enumerate(room.envelope.state,
      { sideKey, matchBinding: room.envelope.matchBinding });
    const finite = async actionType => {
      const room = await load(), state = room.envelope.state;
      return native.commit({ roomId, credential: seats[state.activeSideKey || state.firstPlayerSideKey],
        operationKey: 'finite-' + room.stateRevision, kind: 'finite',
        select: row => row.action.actionType === actionType && (actionType !== 'choose_first_actor'
          || row.action.sourceAction.chosenFirstActorSideKey === 'player1') });
    };
    const apply = async (domain, parameters) => native.commit({ roomId, credential: seats[domain.sideKey],
      operationKey: 'intent-' + (await load()).stateRevision, select: row => row.domainId === domain.domainId, parameters: () => parameters });
    await finite('resolve_mission_start_of_round');
    await finite('choose_first_actor');
    const wall = menu(await load()).parameterDomains.find(row => row.definitionId === wallDefinitionId);
    assert.ok(wall);
    await apply(wall, { activeUnitId: 'firebat',
      paymentCardInstanceIds: wall.parameterSchema.paymentCardInstanceIds.enum.find(ids => ids.length === 1),
      positions: [{ xMilliInches: 5000, yMilliInches: 12000, rotationDegrees: 90 }] });
    const finish = menu(await load()).parameterDomains.find(row => row.actionType === 'finish_activation');
    await apply(finish, {});
    const before = await load(), state = before.envelope.state, unit = actor(state);
    const respawn = menu(before).parameterDomains.find(row => row.definitionId === spec.definitionId && row.pieceId === unit.id);
    assert.ok(respawn, 'RESPAWN_DOMAIN_REQUIRED:' + spec.id);
    const payment = respawn.parameterSchema.paymentCardInstanceIds.enum[0];
    const returned = unit.models.find(model => model.isDestroyed);
    const original = unit.models[0];
    returnedId = returned.id;
    originalContactModelId = original.id;
    const normal = { activeUnitId: unit.id, paymentCardInstanceIds: payment,
      placementPlan: intent(returned, original) };
    const threat = wallThreat(bound.runtime.instantiate(state, respawn, normal).action);
    assert.ok(threat && threat.leadingPathSegment === null && threat.endpointModelIds.includes(returned.id));
    assert.throws(() => bound.runtime.instantiate(state, respawn, { ...normal, placementPlan: {
      ...normal.placementPlan, placements: normal.placementPlan.placements.map(row => ({ ...row, contactModelId: returnedId })),
    } }), /RESPAWN_EXISTING_MODEL_CONTACT_REQUIRED/);
    const clear = { ...normal, placementPlan: intent(returned, unit.models[3] || original, 'up') };
    if (!spec.destroyed) {
      assert.equal(Boolean(wallThreat(bound.runtime.instantiate(state, respawn, clear).action)), false);
      noTriggerProof = true;
    }
    await apply(respawn, spec.clear ? clear : normal);
    const held = await load(), waiting = held.envelope.state;
    boundaryRevision = held.stateRevision;
    if (!spec.clear) {
      assert.equal(waiting.pendingOfficialFireWallMovement?.stage, 'damage');
      assert.deepEqual(waiting.pendingOfficialAutomaticHits.automaticHits.targetUnitIds, [unit.id]);
      assert.deepEqual(actor(waiting).models, unit.models);
      assert.equal(actor(waiting).currentSupply, unit.currentSupply);
      assert.equal(menu(held, 'player1').parameterDomains.length + menu(held, 'player1').candidates.length, 0);
      for (let i = 0; i < 9; i++) {
        const snapshot = await load(), middle = snapshot.envelope.state;
        if (middle.pendingOfficialFireWallMovement?.stage !== 'damage') break;
        assert.ok(actor(middle).models.find(model => model.id === returnedId).isDestroyed);
        const { candidates, parameterDomains: domains } = menu(snapshot);
        assert.equal(candidates.length + domains.length, 1);
        const [domain] = domains;
        if (!domain) await finite(candidates[0].actionType);
        else if (domain.actionType === 'choose_automatic_hits_casualties') {
          const casualty = middle.pendingOfficialAutomaticHits.casualtyDomain;
          const otherRight = unit.models[1]?.id;
          const prefer = ids => ids.includes(originalContactModelId) === Boolean(spec.replan) && !ids.includes(otherRight);
          if (casualty.selectionMode === 'explicit_model_ids') {
            const ids = [];
            while (ids.length < casualty.selectionContract.casualtyCount) {
              const guidance = inspectOfficialMultiModelCasualtySelectionV1({ targetPieceId: unit.id,
                selectionContract: casualty.selectionContract, casualtyModelIds: ids, complete: false });
              assert.ok(guidance.valid && guidance.legalNextModelIds.length);
              const next = spec.replan && !ids.length && guidance.legalNextModelIds.includes(originalContactModelId)
                ? originalContactModelId : guidance.legalNextModelIds.find(id => id !== originalContactModelId && id !== otherRight);
              ids.push(next || guidance.legalNextModelIds[0]);
            }
            await apply(domain, { casualtyModelIds: ids });
          } else {
            const row = casualty.legalSelections.find(choice => prefer(choice.casualtyModelIds))
              ?? casualty.legalSelections.find(choice => choice.casualtyModelIds.includes(originalContactModelId) === Boolean(spec.replan));
            assert.ok(row, 'LEGAL_RESPAWN_CASUALTY_PATH_REQUIRED');
            await apply(domain, { casualtySelectionHash: row.selectionHash });
          }
        } else await apply(domain, timingParameters(domain.sourceDomain || domain));
      }
    }
    const afterHits = await load(), current = afterHits.envelope.state;
    if (spec.replan) {
      assert.equal(current.pendingOfficialFireWallMovement?.stage, 'set');
      assert.equal(actor(current).models.find(model => model.id === originalContactModelId).isDestroyed, true);
      const [continuation] = menu(afterHits).parameterDomains;
      assert.ok(continuation?.constraints.placementCostCommitted);
      assert.deepEqual(continuation.parameterSchema.required, ['placementPlan']);
      const eligible = continuation.parameterSchema.placementPlan.properties.placements.items.properties.contactModelId.enum;
      assert.ok(!eligible.includes(originalContactModelId));
      const nextContact = actor(current).models.find(model => eligible.includes(model.id) && model.xInches === original.xInches);
      assert.ok(nextContact);
      replacementContactModelId = nextContact.id;
      assert.throws(() => bound.runtime.instantiate(current, continuation, normal), /COMMITTED_RESPAWN_PARAMETERS_INVALID/);
      const revised = intent(returned, nextContact);
      assert.throws(() => bound.runtime.instantiate(current, continuation, { placementPlan: {
        ...revised, placements: revised.placements.map(row => ({ ...row, modelId: originalContactModelId })),
      } }), /COMMITTED_RESPAWN_MODEL_CHANGED/);
      assert.equal(bound.runtime.instantiate(current, continuation, { placementPlan: {
        leadingModelId: returned.id, placements: [],
      } }).action.fireWallThreat, undefined);
      await apply(continuation, { placementPlan: revised });
    }
    head = await load();
    const final = head.envelope.state;
    assert.equal(final.pendingOfficialFireWallMovement?.stage, undefined);
    const returnedModel = actor(final).models.find(model => model.id === returnedId);
    assert.equal(actor(final).isDestroyed, Boolean(spec.destroyed));
    assert.equal(Boolean(returnedModel.isOnField && !returnedModel.isDestroyed), !spec.destroyed);
    assert.equal(final.unitLifecycleUseHistory.filter(row => row.definitionId === spec.definitionId).length, 1);
    if (!spec.destroyed) assert.equal(final.selectedRosterActivationWindow.pieceId, unit.id);
  } finally { native.close(); }
  const cold = bound.open({ readOnly: true });
  try {
    await cold.restoreDependencies(roomId, bound.authority);
    const saved = await cold.store.loadReplayBundle(roomId);
    const journal = saved.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
    const events = journal.flatMap(row => row.events);
    const paymentIndex = events.findIndex(row => row.type === (spec.definitionId === cocoon ? 'tactical_card_exhausted' : 'ability_resource_paid'));
    const trigger = events.findIndex(row => row.type === 'fire_wall_triggered_before_movement');
    const damage = events.findIndex(row => row.type === 'automatic_hits_damage');
    const place = events.findIndex(row => row.type === 'models_respawned');
    const sourceUse = events.filter(row => row.type === 'special_ability_resolved' && row.effectKeyword === 'RESPAWN');
    assert.equal(sourceUse.length, 1);
    assert.ok(paymentIndex >= 0);
    if (spec.clear) assert.ok(trigger === -1 && damage === -1 && place > paymentIndex);
    else {
      assert.ok(trigger > paymentIndex && damage > trigger);
      assert.equal(events[trigger].respawnDefinitionId, spec.definitionId);
      assert.equal(events[damage].targetId, 'enemy');
      assert.equal(events[damage].stages.armourRolls.length, 5);
      casualtyIds = events[damage].casualtyModelIds;
      assert.ok(!casualtyIds.includes(returnedId));
      assert.ok(spec.destroyed ? place === -1 : place > damage);
    }
    if (spec.replan) {
      assert.ok(casualtyIds.includes(originalContactModelId));
      assert.ok(events.some(row => row.type === 'fire_wall_set_replan_required'));
    }
    if (!spec.destroyed) assert.deepEqual(events[place].returnedModelIds, [returnedId]);
    const replay = cold.engine.replay({ initialEnvelope: saved.initialEnvelope, journal });
    assert.ok(replay.ok);
    assert.deepEqual(replay.envelope, head.envelope);
    const result = { id: spec.id, definitionId: spec.definitionId, roomId, directoryRef: path.relative(root, directory),
      boundaryRevision, signedActions: journal.length, withWall: !spec.clear, paidWith: spec.definitionId === cocoon ? 'source_card' : 'BM',
      ...(damage === -1 ? {} : { actualDamage: events[damage].stages.totalDamage, casualtyModelIds: casualtyIds }),
      returnedId, originalContactModelId, ...(replacementContactModelId ? { replacementContactModelId } : {}),
      destroyedBeforePlacement: Boolean(spec.destroyed), placementResumed: !spec.destroyed,
      noTriggerControlVerified: Boolean(noTriggerProof), coldReplay: true, stateHash: head.envelope.stateHash };
    results.push(result);
    console.log(JSON.stringify(result));
  } finally { cold.close(); }
}

const proof = { schema: 'starcraft_tmg_wave4_fire_wall_respawn_v1', status: 'passed_scoped', definitionId: wallDefinitionId,
  results, sourceHeldDefinitions: 39, fullAtomAdmission: false, fullMatchAdmission: false, modelCalls: 0 };
await atomicWrite(selected ? path.join(prefix, 'result.public.json')
  : path.join(root, 'docs/development/wave4/evidence/fire-wall-respawn.public.json'), JSON.stringify(proof, null, 2) + '\n');
