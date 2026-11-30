import { isDeepStrictEqual } from 'node:util';
import { hashStarcraftTmgContract as hash } from '../authoritative-engine/referee-crypto-v1.mjs';
import { compileOfficialCardBuildPaymentProfilesV2, verifyOfficialCardBuildPaymentDataBundleV1 }
  from '../source-data/official-card-build-payment-data-bundle-v1.mjs';
import { evaluateOfficialWithinWhollyWithinV1 }
  from '../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import { allowsOfficialSpawnRoundSpecialAbilityV1 } from '../rule-atoms/official-spawn-round-ability-lock-v1.mjs';

const runtimeId = 'starcraft-tmg-ranged-card-refresh-v1';
const actionType = 'resolve_ranged_card_refresh';
const pendingKey = 'pendingOfficialRangedCardRefresh';
const historyKey = 'officialRangedCardRefreshHistory';
const atomId = 'rule-atom:source-ranged-outcome-optional-card-refresh-v1';
const seal = (body, field) => ({ ...body, [field]: hash(body) });
const onField = piece => piece?.isOnField === true && piece.isDestroyed !== true && piece.currentModels > 0;

export function listOfficialNonUniqueExhaustedTacticalCardIdsV1(state, sideKey, profileForRecordKey,
  bindingError = 'RANGED_CARD_REFRESH_CARD_BINDING_INVALID') {
  return listOfficialExhaustedTacticalCardIdsV1(state, sideKey, profileForRecordKey, { bindingError, includeUnique: false });
}

export function listOfficialExhaustedTacticalCardIdsV1(state, sideKey, profileForRecordKey,
  { bindingError = 'TACTICAL_CARD_REFRESH_CARD_BINDING_INVALID', includeUnique = true } = {}) {
  return (state.cardResources?.[sideKey] || []).filter(card => {
    const profile = profileForRecordKey(card.officialCardRecordKey);
    if (!profile || profile.sourceRecordHash !== card.sourceRecordHash
      || profile.payloadHash !== card.officialPayloadHash || card.sideKey !== sideKey) {
      throw Error(bindingError);
    }
    return profile.cardKind === 'tactical' && (includeUnique || profile.isUnique === false) && card.readiness === 'exhausted';
  }).map(card => card.cardInstanceId).sort();
}

export function createOfficialRangedCardRefreshRuntimeV1({ context, bundle, state: initial, hasUnsettledAction }) {
  const routes = bundle.routes.filter(route => ['ranged_card_refresh', 'supply_loss_card_refresh'].includes(route.effectKind));
  if (routes.length !== 1 || typeof hasUnsettledAction !== 'function') {
    throw Error('RANGED_CARD_REFRESH_SOURCE_OR_CONSUMERS_REQUIRED');
  }
  const route = routes[0];
  const supplyLoss = route.effectKind === 'supply_loss_card_refresh';
  const triggerKey = supplyLoss ? 'supplyLossTriggerHash' : 'attackResolutionHash';
  const compiled = compileOfficialCardBuildPaymentProfilesV2(context.dataset, null);
  const cards = initial.officialCardBuildPaymentDataBundle;
  const selected = supplyLoss && cards?.catalogueSelection?.selectedRecordKeys;
  if (supplyLoss) verifyOfficialCardBuildPaymentDataBundleV1(cards);
  const approvedProfiles = selected ? compiled.profiles.filter(profile => selected.includes(profile.recordKey)) : compiled.profiles;
  if (!isDeepStrictEqual(approvedProfiles, cards?.cardProfiles)) {
    throw Error('RANGED_CARD_REFRESH_CARD_SOURCE_MISMATCH');
  }
  const profiles = new Map(approvedProfiles.map(profile => [profile.recordKey, profile]));
  const descriptor = seal({ runtimeId, runtimeVersion: '1.0.0', actions: [actionType], ruleAtomIds: [atomId],
    definitionId: route.definitionId, sourceFeatureHash: route.sourceFeatureHash,
    sourceBundleHash: bundle.bundleHash, cardProfileIndexHash: initial.officialCardBuildPaymentDataBundle.cardProfileIndexHash,
    optionalControllerChoice: !supplyLoss, deduplicatedBy: supplyLoss ? 'entryHashAndSourcePiece' : 'attackResolutionHash',
    trainingTruth: false }, 'runtimeHash');

  function pending(state) {
    const value = state[pendingKey];
    if (value === undefined) return null;
    const { parentHash, ...body } = value;
    if (parentHash !== hash(body) || value.definitionId !== route.definitionId
      || value.sourceFeatureHash !== route.sourceFeatureHash || value.round !== Number(state.round)
      || value.phase !== state.phase || !Array.isArray(value.eligibleCardInstanceIds)
      || state[historyKey]?.some(entry => entry[triggerKey] === value[triggerKey])) {
      throw Error('RANGED_CARD_REFRESH_PARENT_INVALID');
    }
    return value;
  }
  function eligibleCards(state, sideKey) {
    return listOfficialNonUniqueExhaustedTacticalCardIdsV1(state, sideKey, key => profiles.get(key));
  }

  function advanceSupplyLoss(state, queue, resumeSideKey, events) {
    for (let i = 0; i < queue.length; i++) {
      const opportunity = queue[i];
      const source = state.pieces.find(piece => piece.id === opportunity.pieceId);
      if (!onField(source)) continue;
      const eligibleCardInstanceIds = eligibleCards(state, source.sideKey);
      if (eligibleCardInstanceIds.length === 0) continue;
      const body = { ...opportunity, sideKey: source.sideKey, definitionId: route.definitionId,
        sourceFeatureHash: route.sourceFeatureHash, round: Number(state.round), phase: state.phase,
        resumeSideKey, eligibleCardInstanceIds, queued: queue.slice(i + 1), trainingTruth: false };
      state[pendingKey] = seal(body, 'parentHash');
      events.push({ type: 'supply_loss_card_refresh_offered', ...body });
      return;
    }
    delete state[pendingKey];
  }

  function observeSupplyLoss(before, state, events) {
    const entries = (state.supplyLossLedger?.entries || []).slice(before.supplyLossLedger?.entries.length || 0);
    if (!entries.length) return state;
    const sources = state.pieces.filter(piece => onField(piece) && piece.officialUnitRecordKey === route.recordKey
      && allowsOfficialSpawnRoundSpecialAbilityV1(state, piece, route.abilityName));
    const queue = [];
    for (const entry of entries.filter(row => row.supplyDelta > 0)) {
      const prior = before.pieces.find(piece => piece.id === entry.unitId);
      const target = state.pieces.find(piece => piece.id === entry.unitId);
      if (!onField(prior) || !target || Number(target.currentSupply) !== entry.currentSupplyAfter) continue;
      const measured = onField(target) ? state : { ...state,
        pieces: state.pieces.map(piece => piece.id === target.id ? prior : piece) };
      for (const source of sources) {
        if (!source.models.some(model => model.isOnField !== false && model.isDestroyed !== true
          && evaluateOfficialWithinWhollyWithinV1({ state: measured, dataBundle: state.officialModelBaseGeometryDataBundle,
            source: { kind: 'model', unitId: source.id, modelId: model.id }, targetUnitId: target.id,
            rangeMilliInches: route.rangeMilliInches }).unitWithin)) continue;
        queue.push({ pieceId: source.id, targetPieceId: target.id, supplyLossEntryHash: entry.entryHash,
          supplyLossTriggerHash: hash({ pieceId: source.id, supplyLossEntryHash: entry.entryHash }) });
      }
    }
    if (queue.length === 0) return state;
    const next = structuredClone(state), parent = pending(next);
    if (parent) {
      const { parentHash, ...body } = parent;
      next[pendingKey] = seal({ ...body, queued: [...body.queued, ...queue] }, 'parentHash');
    } else advanceSupplyLoss(next, queue, next.activeSideKey, events);
    return next;
  }

  function observe(result, before) {
    let next = result.state;
    const events = [...result.events];
    if (supplyLoss) next = observeSupplyLoss(before, next, events);
    for (const event of supplyLoss ? [] : result.events) {
      if (event.type !== 'ranged_attack' || event.weaponName !== route.weaponName) continue;
      const actor = next.pieces.find(piece => piece.id === event.pieceId);
      if (actor?.officialUnitRecordKey !== route.recordKey || !actor.isOnField || actor.isDestroyed
        || next.phase !== route.phase) continue;
      const target = next.pieces.find(piece => piece.id === event.targetId);
      const profileKey = actor.officialUnitRecordKey + '::assault::' + route.weaponName;
      const profile = next.officialAttackProfileCatalogue.profilesByProfileKey[profileKey];
      if (!target || target.sideKey === actor.sideKey || event.sideKey !== actor.sideKey
        || event.stages?.declaration?.profileKey !== profileKey || event.sourceProfileHash !== profile?.profileHash
        || !/^[a-f0-9]{64}$/.test(event.attackResolutionHash)
        || !Number.isFinite(event.currentSupplyBefore) || !Number.isFinite(event.currentSupplyAfter)) {
        throw Error('RANGED_CARD_REFRESH_ATTACK_BINDING_INVALID');
      }
      if (!event.targetDestroyed && event.currentSupplyAfter >= event.currentSupplyBefore) continue;
      if (pending(next)?.attackResolutionHash === event.attackResolutionHash
        || next[historyKey]?.some(entry => entry.attackResolutionHash === event.attackResolutionHash)) continue;
      if (pending(next)) throw Error('RANGED_CARD_REFRESH_PREVIOUS_CHOICE_REQUIRED');
      next = structuredClone(next);
      const eligibleCardInstanceIds = eligibleCards(next, actor.sideKey);
      const body = { definitionId: route.definitionId, sourceFeatureHash: route.sourceFeatureHash,
        attackResolutionHash: event.attackResolutionHash, pieceId: actor.id, sideKey: actor.sideKey,
        round: Number(next.round), phase: next.phase, resumeSideKey: next.activeSideKey,
        eligibleCardInstanceIds, trainingTruth: false };
      if (eligibleCardInstanceIds.length) {
        next[pendingKey] = seal(body, 'parentHash');
        events.push({ type: 'ranged_card_refresh_offered', ...body });
      } else {
        next[historyKey] = [...(next[historyKey] || []), { ...body, decision: 'no_eligible_card', cardInstanceId: null }];
      }
    }
    let parent = pending(next);
    if (supplyLoss && parent && !hasUnsettledAction(next)
      && !eligibleCards(next, parent.sideKey).some(id => parent.eligibleCardInstanceIds.includes(id))) {
      next = structuredClone(next);
      next.activeSideKey = parent.resumeSideKey;
      advanceSupplyLoss(next, parent.queued, parent.resumeSideKey, events);
      parent = pending(next);
    }
    if (parent && !hasUnsettledAction(next) && next.activeSideKey !== parent.sideKey) {
      next = structuredClone(next); next.activeSideKey = parent.sideKey;
    }
    return { ...result, state: next, events };
  }
  function enumerate(state, options = {}) {
    const parent = pending(state);
    if (!parent || hasUnsettledAction(state) || (options.sideKey || state.activeSideKey) !== parent.sideKey) {
      return { candidates: [], parameterDomains: [] };
    }
    const available = eligibleCards(state, parent.sideKey).filter(id => parent.eligibleCardInstanceIds.includes(id));
    const domain = seal({ schemaVersion: 'starcraft_tmg_official_parameter_domain_v1',
      parameterKind: 'official_ranged_card_refresh_v1', actionType, sideKey: parent.sideKey, phase: state.phase,
      pieceId: parent.pieceId, abilityName: route.abilityName, executorId: runtimeId, executorVersion: '1.0.0',
      ruleAtomIds: [atomId], parameterSchema: { type: 'object', required: ['cardInstanceId'],
        cardInstanceId: { enum: supplyLoss ? available : [null, ...available] } },
      constraints: { parentHash: parent.parentHash, stateHash: hash(state), nullMeansDecline: !supplyLoss,
        sourceDefinitionId: route.definitionId, sourceFeatureHash: route.sourceFeatureHash }, trainingTruth: false }, 'domainId');
    return { candidates: [], parameterDomains: [domain] };
  }
  function instantiate(state, domain, parameters) {
    const current = enumerate(state, { sideKey: domain.sideKey }).parameterDomains[0];
    if (!current || !isDeepStrictEqual(current, domain) || !parameters || Array.isArray(parameters)
      || Object.keys(parameters).length !== 1 || !Object.hasOwn(parameters, 'cardInstanceId')
      || !current.parameterSchema.cardInstanceId.enum.includes(parameters.cardInstanceId)) {
      throw Error('RANGED_CARD_REFRESH_CHOICE_STALE_OR_INVALID');
    }
    const canonicalParameters = structuredClone(parameters);
    return { canonicalParameters, action: { actionType, sideKey: domain.sideKey, pieceId: domain.pieceId,
      phase: state.phase, abilityName: route.abilityName, executorId: runtimeId, executorVersion: '1.0.0',
      ruleAtomIds: [atomId], refreshPlan: { domainId: domain.domainId, stateHash: hash(state), canonicalParameters } } };
  }
  function apply(state, action) {
    const domain = enumerate(state, { sideKey: action.sideKey }).parameterDomains[0];
    if (!domain || !isDeepStrictEqual(instantiate(state, domain, action.refreshPlan?.canonicalParameters).action, action)) {
      throw Error('RANGED_CARD_REFRESH_ACTION_STALE');
    }
    const parent = pending(state), next = structuredClone(state);
    const cardInstanceId = action.refreshPlan.canonicalParameters.cardInstanceId;
    if (cardInstanceId !== null) next.cardResources[parent.sideKey].find(card => card.cardInstanceId === cardInstanceId).readiness = 'ready';
    const record = { ...parent, decision: cardInstanceId === null ? 'declined' : 'refreshed', cardInstanceId };
    next[historyKey] = [...(next[historyKey] || []), record];
    delete next[pendingKey]; next.activeSideKey = parent.resumeSideKey;
    const events = [{ type: supplyLoss ? 'supply_loss_card_refresh_resolved' : 'ranged_card_refresh_resolved', ...record }];
    if (supplyLoss) {
      advanceSupplyLoss(next, parent.queued, parent.resumeSideKey, events);
      if (next[pendingKey]) next.activeSideKey = next[pendingKey].sideKey;
    }
    next.log = [...(next.log || []), { round: Number(next.round), phase: next.phase, action, events }];
    return { ok: true, state: next, action, events, trainingTruth: false };
  }
  return Object.freeze({ descriptor, pending, eligibleCards, afterTransition: observe, enumerate, instantiate, apply,
    ownsWindow: state => Boolean(pending(state) && !hasUnsettledAction(state)) });
}
