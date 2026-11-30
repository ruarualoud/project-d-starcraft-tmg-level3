import { isDeepStrictEqual } from 'node:util';
import { hashStarcraftTmgContract as hash } from '../authoritative-engine/referee-crypto-v1.mjs';
import { deriveOfficialEngagementGraphV2 } from '../rule-atoms/official-engagement-graph-v2.mjs';
import { canonicalOfficialSelectedRosterAttackAllocationsV1 } from './official-selected-roster-attack-allocation-contract-v1.mjs';
import { createOfficialFirebatMeleeBatchActionV1, prepareOfficialFirebatMeleeFightV1,
  projectOfficialSelectedRosterCloseRanksMovementV1, readOfficialFirebatMeleeAttackV1,
  stageOfficialFirebatMeleeAttackV1 } from './official-selected-roster-melee-action-runtime-v1.mjs';

const runtimeId = 'starcraft-tmg-official-firebat-melee-attack-v1';
const runtimeVersion = '1.0.0';
const actionType = 'firebat_flamer_fight';
const movementKeys = ['closeRanksMode', 'leadingModelId', 'path', 'placements',
  'elevationTransitions', 'gapMouths', 'coherencyGapMouths'];
const profileKey = 'army_units:firebat::combat::Flame Strike';
const seal = (body, key) => ({ ...body, [key]: hash(body) });

export function createOfficialFirebatMeleeAttackRuntimeV1({ coverage, melee, validateMovement }) {
  const descriptor = Object.freeze(seal({ runtimeId, runtimeVersion, actions: [actionType],
    coverageRuntimeHash: coverage.descriptor.runtimeHash, meleeRuntimeHash: melee.descriptor.runtimeHash,
    productionRoomEligible: false, trainingTruth: false }, 'runtimeHash'));

  function nativeDomains(state, options) {
    if (state.phase !== 'combat' || readOfficialFirebatMeleeAttackV1(state)) return [];
    return melee.enumerate(state, options).parameterDomains.filter(row => row.actionType === 'fight'
      && row.profileKey === profileKey && state.pieces.find(piece => piece.id === row.pieceId)
        ?.selectedUpgradeNames?.some(name => name.toLowerCase() === 'need a light?'));
  }

  function declarations(state, options) {
    return nativeDomains(state, options).map(domain => {
      const { properties, conditionalRequiredFields } = domain.parameterSchema;
      const targetUnitIds = domain.constraints.targetUnitIds;
      const targetModelIds = state.pieces.filter(piece => targetUnitIds.includes(piece.id))
        .flatMap(piece => piece.models.filter(model => model.isOnField !== false && !model.isDestroyed).map(model => model.id));
      const fields = Object.fromEntries(Object.entries(properties).filter(([key]) => movementKeys.includes(key)));
      return seal({ schemaVersion: domain.schemaVersion, parameterKind: 'official_firebat_flamer_fight_v1',
        actionType, sideKey: domain.sideKey, phase: domain.phase, pieceId: domain.pieceId, profileKey, weaponName: domain.weaponName,
        abilityName: 'Need A Light?', executorId: runtimeId, executorVersion: runtimeVersion, ruleAtomIds: domain.ruleAtomIds,
        parameterSchema: { type: 'object', required: ['closeRanksMode', 'primaryTargetUnitId', 'attackerModelId', 'targetModelId', 'allocations'],
          conditionalRequiredFields, properties: {
            ...fields, primaryTargetUnitId: { enum: targetUnitIds, title: '模板主目标' },
            attackerModelId: { enum: properties.leadingModelId.enum, title: '模板攻击模型' },
            targetModelId: { enum: targetModelIds, title: '模板瞄准模型' },
            allocations: { ...properties.allocations, minItems: 0, title: '其余模型的攻击骰' },
            surgeTargetUnitId: { enum: [...targetUnitIds, null], title: '普通骰 Surge 目标' },
            criticalTargetUnitId: { enum: [...targetUnitIds, null], title: '普通骰 Critical Hit 目标' },
          } },
        constraints: domain.constraints, nativeFightDomainId: domain.domainId,
        confirmationClass: domain.confirmationClass, trainingTruth: false }, 'domainId');
    });
  }

  function prepare(state, pieceId, parameters, applying = false) {
    const domain = nativeDomains(state).find(row => row.pieceId === pieceId);
    if (!domain || !parameters || Object.keys(parameters).some(key => ![...movementKeys, 'primaryTargetUnitId',
      'attackerModelId', 'targetModelId', 'allocations', 'surgeTargetUnitId', 'criticalTargetUnitId'].includes(key))) {
      throw Error('FIREBAT_FLAMER_FIGHT_PARAMETERS_INVALID');
    }
    const movement = Object.fromEntries(Object.entries(parameters).filter(([key]) => movementKeys.includes(key)));
    const { primaryTargetUnitId, attackerModelId, targetModelId } = parameters;
    const nativeFight = prepareOfficialFirebatMeleeFightV1(state, domain, movement, primaryTargetUnitId);
    validateMovement?.(state, nativeFight, applying);
    const baseParams = nativeFight.meleePlan.canonicalParameters;
    const proof = coverage.query(state, { queryKind: coverage.descriptor.queryKind, pieceId, primaryTargetUnitId,
      shots: [{ attackerModelId, targetModelId }], fightParameters: baseParams });
    const attackState = nativeFight.meleePlan.closeRanksGeometry
      ? projectOfficialSelectedRosterCloseRanksMovementV1(state, nativeFight) : state;
    const { substitution, shots } = proof.result;
    const attackDice = substitution.numericModelIds.length * nativeFight.meleePlan.effectiveRateOfAttack;
    const engaged = deriveOfficialEngagementGraphV2(attackState).modelEdges
      .flatMap(edge => edge.leftUnitId === pieceId ? [edge.rightUnitId] : edge.rightUnitId === pieceId ? [edge.leftUnitId] : []);
    const targets = domain.constraints.targetUnitIds.filter(id => engaged.includes(id));
    const allocations = attackDice === 0 && Array.isArray(parameters.allocations) && parameters.allocations.length === 0 ? []
      : canonicalOfficialSelectedRosterAttackAllocationsV1(parameters.allocations, targets, attackDice, 'FIREBAT_MELEE_NUMERIC_ALLOCATION_INVALID');
    const selectedTargets = allocations.map(row => row.targetUnitId);
    const effectTarget = (key, fallback) => {
      const selected = parameters[key] || (selectedTargets.includes(primaryTargetUnitId) ? primaryTargetUnitId : selectedTargets[0]);
      if (!fallback || !selectedTargets.length) {
        if (parameters[key]) throw Error('FIREBAT_MELEE_NUMERIC_EFFECT_TARGET_INVALID');
        return null;
      }
      if (!selectedTargets.includes(selected)) throw Error('FIREBAT_MELEE_NUMERIC_EFFECT_TARGET_INVALID');
      return selected;
    };
    const surgeTargetUnitId = effectTarget('surgeTargetUnitId', baseParams.surgeTargetUnitId);
    const criticalTargetUnitId = effectTarget('criticalTargetUnitId', baseParams.criticalTargetUnitId);
    const batches = allocations.length ? [{ id: 'numeric', allocations, surgeTargetUnitId, criticalTargetUnitId,
      contributingModelIds: substitution.numericModelIds }] : [];
    for (const template of shots[0].batches) batches.push({ id: attackerModelId + '::' + template.unitId, template, attackerModelId });
    const canonicalParameters = {
      ...Object.fromEntries(Object.entries(baseParams).filter(([key]) => movementKeys.includes(key))),
      primaryTargetUnitId, attackerModelId, targetModelId, allocations, surgeTargetUnitId, criticalTargetUnitId,
    };
    const action = { actionType, sideKey: domain.sideKey, phase: domain.phase, pieceId,
      weaponName: domain.weaponName, abilityName: 'Need A Light?', canonicalParameters,
      coverageReceiptHash: proof.queryReceiptHash, numericModelIds: substitution.numericModelIds, batchIds: batches.map(batch => batch.id),
      executorId: runtimeId, executorVersion: runtimeVersion, ruleAtomIds: domain.ruleAtomIds };
    return { action, canonicalParameters, nativeFight, batches };
  }

  return Object.freeze({ descriptor, declarations, pending: readOfficialFirebatMeleeAttackV1,
    enumerateBatches(state, options = {}) {
      const parent = readOfficialFirebatMeleeAttackV1(state);
      const sideKey = options.sideKey || state.activeSideKey;
      const candidates = parent?.action.sideKey === sideKey && sideKey === state.activeSideKey
        ? parent.pendingBatches.map(batch => ({ ...createOfficialFirebatMeleeBatchActionV1(state, batch.id), isEnabled: true })) : [];
      return { candidates, parameterDomains: [] };
    },
    instantiate(state, domain, parameters) {
      const current = declarations(state, { sideKey: domain.sideKey }).find(row => row.domainId === domain.domainId);
      if (!isDeepStrictEqual(current, domain)) throw Error('FIREBAT_MELEE_DOMAIN_STALE');
      const { action, canonicalParameters, nativeFight } = prepare(state, domain.pieceId, parameters);
      return { action, canonicalParameters, nativeFight };
    },
    apply(state, action, options) {
      const prepared = prepare(state, action.pieceId, action.canonicalParameters, true);
      if (!isDeepStrictEqual(prepared.action, action)) throw Error('FIREBAT_MELEE_DECLARATION_STALE');
      const { state: next, events } = stageOfficialFirebatMeleeAttackV1(state, prepared.nativeFight, prepared.batches);
      events.push({ type: 'firebat_flamer_fight_declared', pieceId: action.pieceId, weaponName: action.weaponName,
        coverageReceiptHash: action.coverageReceiptHash, templateModelId: action.canonicalParameters.attackerModelId,
        numericModelIds: action.numericModelIds, batchIds: action.batchIds });
      next.log ||= [];
      next.log.push({ id: 'log-' + (next.log.length + 1), round: Number(next.round), phase: next.phase, action, events });
      return { ok: true, state: next, events, action, postRevision: Number(options?.postRevision || 0), trainingTruth: false };
    },
  });
}
