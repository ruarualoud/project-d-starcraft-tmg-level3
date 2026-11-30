import { hashStarcraftTmgContract as hash } from '../authoritative-engine/referee-crypto-v1.mjs';
import { isDeepStrictEqual } from 'node:util';
import { verifyOfficialBattlefieldTokenV1 } from '../rule-atoms/official-battlefield-token-marker-rules-kernel-v1.mjs';
import {
  createOfficialBattlefieldTokenPhysicalFootprintV1, createOfficialModelBaseFootprintV1,
  evaluateOfficialPhysicalFootprintRelationV1, evaluateOfficialSweptPhysicalFootprintCollisionV1,
} from '../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import { removeOfficialBattlefieldAssetV1 } from './official-battlefield-asset-family-adapter-v1.mjs';
import { createOfficialFireWallPlacementProfileV1 } from './official-firebat-fire-wall-v1.mjs';
import { getOfficialDisplacementMovementGeometryV1 } from '../rule-atoms/official-displacement-movement-geometry-v1.mjs';
import { resolveOfficialArmourRollActivationIdV1 } from '../rule-atoms/official-armour-roll-ordinal-v1.mjs';

const pendingKey = 'pendingOfficialFireWallMovement';
const seal = (body, key) => ({ ...body, [key]: hash(body) });
const without = (value, key) => Object.fromEntries(Object.entries(value).filter(([field]) => field !== key));
const motionTypes = ['move', 'run'];
const sourceChoiceAction = 'choose_fire_wall_source';

export function createOfficialFireWallOverlapPolicyV1(dataset) {
  const advanced = dataset?.recordsByKey?.['rules_sections:H3Fn8YSvEvpJZpT57qw1'];
  const glossary = dataset?.recordsByKey?.['rules_sections:FuahgilWtc8nccVSp2Vv'];
  const sameName = advanced?.payload?.items?.find(row => row.title === '10.1 Special Abilities');
  const controller = glossary?.payload?.items?.[0]?.subItems?.find(row => row.title === 'CONTROLLING PLAYER');
  if (!sameName?.content?.[0]?.value.includes('same name simultaneously, their effects do not stack')
    || !sameName.content[0].value.includes('only one instance of that ability at any given time')
    || !controller?.content?.[0]?.value.includes('commands a specific Unit, model, or Token')
    || !controller.content[0].value.includes('They make all decisions')) {
    throw Error('FIRE_WALL_OVERLAP_SOURCE_REQUIRED');
  }
  return Object.freeze(seal({ sameNameSourceHash: advanced.payloadHash, controllerSourceHash: glossary.payloadHash,
    appliesPerDeclaredAction: true, choiceOwner: 'affected_unit_controlling_player', consumesChosenTokenOnly: true }, 'policyHash'));
}
const activeModel = model => model.isOnField !== false && !model.isDestroyed;

function triggeredWalls(state, actor, plan, route, excludedTokenIds) {
  const tokens = (state.board.tokens || []).filter(token => token.tokenKind === route.tokenKind
    && !excludedTokenIds.includes(token.tokenId));
  if (!tokens.length) return [];
  const profile = createOfficialFireWallPlacementProfileV1(state, route);
  const modelById = new Map(actor.models.map(model => [model.id, model]));
  const footprintAt = ({ modelId, ...position }) => createOfficialModelBaseFootprintV1({
    piece: actor, model: modelById.get(modelId), position, dataBundle: state.officialModelBaseGeometryDataBundle,
  });
  const destinations = plan.finalModelPositions.map(footprintAt);
  const leadingPath = (plan.pathIgnoredForPlaceEffects ? [] : plan.canonicalPath.points).map(point =>
    footprintAt({ modelId: plan.leadingModelId, ...point }));
  return tokens.flatMap(token => {
    verifyOfficialBattlefieldTokenV1(token, state.officialBattlefieldTokenMarkerRegistry);
    const binding = state.officialBattlefieldAssetBindings?.find(row => row.assetId === token.tokenId);
    if (!binding || binding.consumed !== false || binding.bindingHash !== hash(without(binding, 'bindingHash'))
      || binding.assetHash !== token.tokenHash || binding.sourceDefinitionId !== route.definitionId
      || binding.sourceFeatureHash !== route.sourceFeatureHash || binding.sourcePieceId !== token.createdByPieceId
      || binding.assetKind !== route.tokenKind || token.baseShape !== profile.baseShape
      || token.baseWidthMm !== profile.baseWidthMm || token.baseDepthMm !== profile.baseDepthMm) {
      throw Error('FIRE_WALL_MOVEMENT_TOKEN_BINDING_INVALID');
    }
    const blocker = createOfficialBattlefieldTokenPhysicalFootprintV1(token);
    const segment = leadingPath.findIndex((from, index) => leadingPath[index + 1]
      && evaluateOfficialSweptPhysicalFootprintCollisionV1({ movingStart: from,
        movingEnd: leadingPath[index + 1], blocker }).collides);
    const endpointModelIds = destinations.filter(left =>
      evaluateOfficialPhysicalFootprintRelationV1({ left, right: blocker }).minimumSeparationMilliInches
        <= route.endpointRangeMilliInches).map(base => base.objectId);
    if (segment < 0 && !endpointModelIds.length) return [];
    return [{ token, binding, segment, endpointModelIds }];
  });
}

export function createOfficialFireWallMovementRuntimeV1(route, {
  includeCharge = false, includeDeployAndDisengage = false, includeCloseRanks = false, includeRelocationSet = false,
  summonSet = null, multiModelSummonSet = null, specialUnitSet = null, morphSet = null,
  includeWarpGateSet = false, includeRespawnSet = false, phasePrismSet = null, overlapPolicy = null,
  includeCasualtyReactionContext = false, includeTokenRoundEndSet = false,
} = {}) {
  const spatialMotionTypes = includeDeployAndDisengage ? [...motionTypes, 'deploy', 'disengage'] : motionTypes;
  const descriptor = { sourceRouteHash: route.routeHash,
    motionTypes: [...spatialMotionTypes, ...(includeCharge ? ['resolve_charge'] : []),
      ...(includeCloseRanks ? ['close_ranks'] : []), ...(includeRelocationSet ? ['resolve_relocation_ability'] : []),
      ...(summonSet ? ['summon_single_model'] : []), ...(specialUnitSet ? ['set_special_unit'] : []),
      ...(multiModelSummonSet ? ['summon_formation'] : []),
      ...(morphSet ? ['morph_model'] : []), ...(includeWarpGateSet ? ['resolve_protoss_unique_ability'] : []),
      ...(includeRespawnSet ? ['respawn_models'] : []), ...(phasePrismSet ? ['phase_prism_swap'] : []),
      ...(includeTokenRoundEndSet ? ['choose_psionic_transfer_round_end'] : [])],
    damageBeforeMovement: true, endpointRangeMilliInches: route.endpointRangeMilliInches,
    ...(includeDeployAndDisengage ? { damageAgainstPendingReserveDeployment: true } : {}),
    ...(includeCharge ? { suppressChargeImpact: route.suppressChargeImpact } : {}),
    ...(includeCloseRanks ? { closeRanksBeforeFightChance: true } : {}),
    ...(includeRelocationSet ? { placementEndpointsOnly: true, placementPaymentBeforeHits: true } : {}),
    ...(summonSet ? { summonedModelOffBoardAndOutsideReservesDuringHits: true } : {}),
    ...(multiModelSummonSet ? { summonedFormationSetAfterHits: true } : {}),
    ...(morphSet ? { morphedModelPlacedAfterDamageAndBeforeSourceRemoval: true } : {}),
    ...(specialUnitSet ? { specialSetInitialCostBeforeHits: true } : {}),
    ...(includeWarpGateSet ? { warpGateDeploymentBeforePlacement: true } : {}),
    ...(includeRespawnSet ? { respawnHitsAgainstExistingModels: true } : {}),
    ...(phasePrismSet ? { phasePrismSwapAfterReserveDamage: true } : {}),
    ...(overlapPolicy ? { overlapPolicy, choiceAction: sourceChoiceAction } : {}) };
  const chargeMotion = (action, kind) => includeCharge && kind === 'melee' && action.actionType === 'resolve_charge';
  const closeRanksMotion = (action, kind) => includeCloseRanks && kind === 'melee'
    && action.actionType === 'fight' && Boolean(action.meleePlan?.closeRanksGeometry);
  const warpGateMotion = (action, kind) => includeWarpGateSet && kind === 'khalai_activation'
    && action.effectKind === 'non_entry_edge_ground_deploy' && action.protossUniquePlan?.geometryPlan?.pieceId === action.pieceId;
  const respawnMotion = (action, kind) => Boolean(includeRespawnSet && kind === 'unit_lifecycle'
    && action.effectKind === 'respawn_models' && action.unitLifecyclePlan?.canonicalParameters.placementPlan?.placements.length);
  const setMotion = (action, kind) => warpGateMotion(action, kind) || respawnMotion(action, kind) || includeRelocationSet && kind === 'relocation'
    && action.actionType === 'resolve_relocation_ability'
    && action.relocationPlan?.geometryPlan?.pathIgnoredForPlaceEffects === true
    && action.relocationPlan.geometryPlan.pieceId === action.pieceId;
  const summonMotion = (action, kind) => Boolean(summonSet && kind === 'unit_lifecycle' && action.effectKind === 'summon_unit'
    && action.unitLifecyclePlan?.canonicalParameters.summonResolution?.mutation.piecePatches[0]?.set.models.length === 1);
  const multiSummonMotion = (action, kind) => Boolean(multiModelSummonSet && kind === 'unit_lifecycle'
    && action.effectKind === 'summon_unit' && action.definitionId === multiModelSummonSet.definitionId
    && action.unitLifecyclePlan?.canonicalParameters.summonResolution?.mutation.piecePatches[0]?.set.models.length > 1);
  const specialSetMotion = (action, kind) => specialUnitSet && kind === 'unit_lifecycle' && action.effectKind === 'set_special_unit';
  const morphMotion = (action, kind) => morphSet && kind === 'unit_lifecycle' && action.effectKind === 'morph_model';
  const phasePrismMotion = (action, kind) => Boolean(phasePrismSet && kind === 'unit_lifecycle'
    && action.effectKind === 'phase_prism_swap');
  const tokenRoundEndMotion = (action, kind) => includeTokenRoundEndSet && kind === 'psionic_round_end'
    && action.actionType === 'choose_psionic_transfer_round_end' && action.canonicalParameters.choice === 'place';
  const tokenRoundEndParent = state => {
    const parent = pending(state);
    return parent && tokenRoundEndMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind) ? parent : null;
  };
  const generatedIdentity = value => value.generatedSetPieceId ? { generatedSetPieceId: value.generatedSetPieceId }
    : value.summonedPieceId ? { summonedPieceId: value.summonedPieceId } : {};
  const generatedId = parent => parent.generatedSetPieceId ?? parent.summonedPieceId;
  const targetId = parent => generatedId(parent) ?? parent.action.pieceId;
  function pending(state) {
    const parent = state[pendingKey];
    if (parent && (parent.movementHash !== hash(without(parent, 'movementHash'))
      || parent.round !== Number(state.round) || parent.phase !== state.phase || parent.routeHash !== route.routeHash
      || !['damage', 'replan', ...(includeCloseRanks ? ['fight'] : []), ...(overlapPolicy ? ['choose'] : []),
        ...(includeRelocationSet || includeWarpGateSet || includeRespawnSet || multiModelSummonSet ? ['set'] : [])].includes(parent.stage)
      || parent.stage === 'choose' && (!(parent.action.fireWallThreat?.options?.length >= 2)
        || state.activeSideKey !== parent.action.sideKey || state.pendingOfficialAutomaticHits !== undefined)
      || parent.stage === 'fight' && !closeRanksMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind)
      || parent.stage === 'set' && !(setMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind)
        || multiSummonMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind)))) {
      throw Error('FIRE_WALL_MOVEMENT_PARENT_INVALID');
    }
    return parent;
  }
  function matchesMovement(action, parent) {
    return action.sourceRuntimeKind === parent.action.sourceRuntimeKind && action.actionType === parent.action.actionType
      && action.pieceId === parent.action.pieceId && action.sideKey === parent.action.sideKey;
  }
  function acceptsReplan(action, parent) {
    return parent?.stage === 'replan' && matchesMovement(action, parent);
  }
  function inspectMotion(state, action, kind, excludedTokenIds = []) {
    const summoning = multiSummonMotion(action, kind) ? multiModelSummonSet : summonMotion(action, kind) ? summonSet : null;
    const creatingSpecial = specialSetMotion(action, kind);
    const morphing = morphMotion(action, kind);
    const phasePrism = phasePrismMotion(action, kind);
    const tokenRoundEnd = tokenRoundEndMotion(action, kind);
    if (!(kind === 'spatial' && spatialMotionTypes.includes(action.actionType))
      && !chargeMotion(action, kind) && !closeRanksMotion(action, kind) && !setMotion(action, kind)
      && !summoning && !creatingSpecial && !morphing && !phasePrism && !tokenRoundEnd) return null;
    const subject = summoning ? summoning.subject(state, action) : creatingSpecial ? specialUnitSet.subject(state, action)
      : morphing ? morphSet.subject(state, action) : null;
    const geometry = warpGateMotion(action, kind)
      ? { ...action.protossUniquePlan.geometryPlan, pathIgnoredForPlaceEffects: true }
      : tokenRoundEnd ? { pathIgnoredForPlaceEffects: true, finalModelPositions: action.canonicalParameters.placementPlan.placements }
      : respawnMotion(action, kind) || phasePrism ? { pathIgnoredForPlaceEffects: true,
        finalModelPositions: action.unitLifecyclePlan.canonicalParameters.placementPlan.placements }
        : subject?.geometry || getOfficialDisplacementMovementGeometryV1(action);
    if (!geometry || (action.actionType === 'disengage' && geometry.removal?.leadingFailure)) return null;
    const actor = subject?.piece || state.pieces.find(piece => piece.id === action.pieceId);
    const triggers = triggeredWalls(state, actor, geometry, route, excludedTokenIds);
    if (!triggers.length) return null;
    const identity = summoning ? { summonedPieceId: actor.id }
      : creatingSpecial || morphing ? { generatedSetPieceId: actor.id } : {};
    const options = triggers.map(({ token, binding, segment, endpointModelIds }) => ({
      tokenId: token.tokenId, sourcePieceId: binding.sourcePieceId, sourceSideKey: binding.sideKey,
      leadingPathSegment: segment < 0 ? null : segment, endpointModelIds,
      hits: route.automaticHits, damagePerHit: route.damagePerHit,
      ...identity,
    }));
    if (options.length === 1) return options[0];
    if (!overlapPolicy) throw Error('FIRE_WALL_SIMULTANEOUS_ORDER_NOT_ADMITTED');
    return { options: options.sort((a, b) => a.tokenId.localeCompare(b.tokenId)),
      ...identity };
  }
  function open(state, action, commitSet, excludedTokenIds = []) {
    const threat = inspectMotion(state, action.sourceAction, action.sourceRuntimeKind, excludedTokenIds);
    if (!isDeepStrictEqual(threat ?? undefined, action.fireWallThreat)) throw Error('FIRE_WALL_MOVEMENT_THREAT_STALE');
    if (!threat) return null;
    const generatedSet = morphMotion(action.sourceAction, action.sourceRuntimeKind) ? morphSet : specialUnitSet;
    const summon = multiSummonMotion(action.sourceAction, action.sourceRuntimeKind) ? multiModelSummonSet : summonSet;
    const committedGenerated = threat.summonedPieceId ? summon.commit(state, action.sourceAction)
      : threat.generatedSetPieceId ? generatedSet.commit(state, action.sourceAction) : null;
    const respawning = respawnMotion(action.sourceAction, action.sourceRuntimeKind);
    const committedSet = setMotion(action.sourceAction, action.sourceRuntimeKind)
      ? commitSet(state, action.sourceAction) : null;
    const committedPhasePrism = phasePrismMotion(action.sourceAction, action.sourceRuntimeKind)
      ? phasePrismSet.commit(state, action.sourceAction) : null;
    const priorLifecycle = committedGenerated || committedPhasePrism || (respawning ? committedSet : null);
    const next = priorLifecycle ? structuredClone(priorLifecycle.state) : committedSet?.state ?? structuredClone(state);
    const initialEvents = priorLifecycle?.events || committedSet?.events || [];
    let events;
    if (threat.options) {
      const parent = seal({ round: Number(state.round), phase: state.phase, stage: 'choose',
        routeHash: route.routeHash, action: structuredClone(action),
        ...(excludedTokenIds.length ? { suppressedTokenIds: [...excludedTokenIds] } : {}),
        ...generatedIdentity(threat), trainingTruth: false }, 'movementHash');
      next[pendingKey] = parent;
      events = [...initialEvents, { type: 'fire_wall_source_choice_opened', pieceId: targetId(parent),
        choiceSideKey: action.sideKey, tokenIds: threat.options.map(row => row.tokenId),
        movementHash: parent.movementHash, trainingTruth: false }];
    } else {
      events = [...initialEvents, startDamage(next, action, threat, excludedTokenIds)];
    }
    if (priorLifecycle) Object.assign(next.log.at(-1), { action, events });
    else next.log.push({ id: 'log-' + (next.log.length + 1), round: state.round, phase: state.phase, action, events });
    return { ok: true, state: next, action, events };
  }

  function startDamage(next, action, threat, suppressedTokenIds, choiceParentHash) {
    removeOfficialBattlefieldAssetV1(next, threat.tokenId);
    const parent = seal({ round: Number(next.round), phase: next.phase, stage: 'damage',
      routeHash: route.routeHash, action: structuredClone(action), tokenId: threat.tokenId,
      ...generatedIdentity(threat),
      ...(suppressedTokenIds.length ? { suppressedTokenIds: [...suppressedTokenIds] } : {}),
      ...(choiceParentHash ? { choiceParentHash } : {}),
      sourcePieceId: threat.sourcePieceId, sourceSideKey: threat.sourceSideKey, trainingTruth: false }, 'movementHash');
    next[pendingKey] = parent;
    next.pendingOfficialAutomaticHits = seal({ schema: 'starcraft_tmg_automatic_hits_source_checkpoint_v1',
      round: parent.round, phase: parent.phase, sideKey: action.sideKey, sourceSideKey: threat.sourceSideKey,
      pieceId: threat.sourcePieceId, definitionId: route.definitionId, sourceFeatureHash: route.sourceFeatureHash,
      sourceRouteHash: route.routeHash, sourcePlanHash: parent.movementHash, abilityName: 'Fire Wall',
      automaticHits: { targetUnitIds: [targetId(parent)], hits: route.automaticHits, damagePerHit: route.damagePerHit },
      stage: 'ready', trainingTruth: false }, 'parentHash');
    const { spatialPlan, chargeResolutionPlan, meleePlan, relocationPlan, unitLifecyclePlan, protossUniquePlan } = action.sourceAction;
    const respawning = respawnMotion(action.sourceAction, action.sourceRuntimeKind);
    return { type: 'fire_wall_triggered_before_movement', tokenId: threat.tokenId, pieceId: targetId(parent),
      movementHash: parent.movementHash,
      ...(chargeResolutionPlan ? { chargeResolutionPlanHash: chargeResolutionPlan.chargeResolutionPlanHash }
        : meleePlan ? { fightPlanHash: meleePlan.fightPlanHash }
        : relocationPlan ? { relocationPlanHash: relocationPlan.planHash, relocationDefinitionId: relocationPlan.definitionId }
        : protossUniquePlan ? { protossPlanHash: protossUniquePlan.planHash, protossDefinitionId: protossUniquePlan.definitionId }
        : respawning ? { respawnPlanHash: unitLifecyclePlan.planHash, respawnDefinitionId: unitLifecyclePlan.definitionId }
        : morphMotion(action.sourceAction, action.sourceRuntimeKind)
          ? { morphPlanHash: unitLifecyclePlan.planHash, morphDefinitionId: unitLifecyclePlan.definitionId }
        : phasePrismMotion(action.sourceAction, action.sourceRuntimeKind)
          ? { phasePrismPlanHash: unitLifecyclePlan.planHash, phasePrismDefinitionId: unitLifecyclePlan.definitionId }
        : tokenRoundEndMotion(action.sourceAction, action.sourceRuntimeKind)
          ? { tokenRoundEndParentHash: action.sourceAction.parentHash, tokenRoundEndEffectHash: action.sourceAction.effectHash }
        : threat.generatedSetPieceId ? { specialSetPlanHash: unitLifecyclePlan.planHash, specialSetDefinitionId: unitLifecyclePlan.definitionId }
        : unitLifecyclePlan ? { summonPlanHash: unitLifecyclePlan.planHash, summonDefinitionId: unitLifecyclePlan.definitionId }
        : { spatialPlanHash: spatialPlan.spatialPlanHash }),
      leadingPathSegment: threat.leadingPathSegment, endpointModelIds: threat.endpointModelIds, trainingTruth: false };
  }

  function choiceDomain(state, options = {}) {
    const parent = pending(state);
    if (parent?.stage !== 'choose' || (options.sideKey ?? state.activeSideKey) !== parent.action.sideKey) return null;
    const values = parent.action.fireWallThreat.options.map(row => row.tokenId);
    return seal({ schemaVersion: 'starcraft_tmg_official_parameter_domain_v1',
      parameterKind: 'official_fire_wall_source_choice_v1', actionType: sourceChoiceAction, abilityName: 'Choose Fire Wall', sideKey: parent.action.sideKey,
      phase: state.phase, pieceId: targetId(parent),
      constraints: { choiceParentHash: parent.movementHash, sourceOverlapPolicyHash: overlapPolicy.policyHash },
      parameterSchema: { type: 'object', required: ['fireWallTokenId'],
        fireWallTokenId: { type: 'string', title: '选择触发的火墙', enum: values } },
      confirmationClass: 'explicit_human', trainingTruth: false }, 'domainId');
  }

  function instantiateChoice(state, domain, parameters) {
    if (!domain || !isDeepStrictEqual(choiceDomain(state), domain)
      || !parameters || Object.keys(parameters).length !== 1
      || !domain.parameterSchema.fireWallTokenId.enum.includes(parameters.fireWallTokenId)) {
      throw Error('FIRE_WALL_SOURCE_CHOICE_INVALID');
    }
    return { canonicalParameters: { fireWallTokenId: parameters.fireWallTokenId },
      action: { actionType: sourceChoiceAction, abilityName: domain.abilityName, pieceId: domain.pieceId,
        sideKey: domain.sideKey, phase: domain.phase, choiceParentHash: domain.constraints.choiceParentHash,
        fireWallTokenId: parameters.fireWallTokenId } };
  }

  function applyChoice(state, action, options) {
    const expected = instantiateChoice(state, choiceDomain(state), { fireWallTokenId: action.fireWallTokenId }).action;
    if (options?.chanceReveals?.length || !isDeepStrictEqual(expected, action)) throw Error('FIRE_WALL_SOURCE_CHOICE_INVALID');
    const parent = pending(state), next = structuredClone(state);
    const threats = parent.action.fireWallThreat.options;
    if (threats.some(threat => !next.board.tokens.some(token => token.tokenId === threat.tokenId)
      || !next.officialBattlefieldAssetBindings.some(binding => binding.assetId === threat.tokenId && !binding.consumed))) {
      throw Error('FIRE_WALL_SOURCE_CHOICE_STALE');
    }
    const chosen = threats.find(row => row.tokenId === action.fireWallTokenId);
    const deferredTokens = threats.filter(row => row !== chosen).map(row => row.tokenId);
    const suppressed = [...new Set([...(parent.suppressedTokenIds || []), ...deferredTokens])];
    const trigger = startDamage(next, parent.action, chosen, suppressed, parent.movementHash);
    const events = [{ type: 'fire_wall_source_chosen', chosenTokenId: chosen.tokenId,
      retainedTokenIds: deferredTokens, chosenBySideKey: action.sideKey, pieceId: targetId(parent),
      choiceParentHash: parent.movementHash, trainingTruth: false }, trigger];
    next.log.push({ id: 'log-' + (next.log.length + 1), round: state.round, phase: state.phase, action, events });
    return { ok: true, state: next, action, events };
  }
  const sourceAuthority = Object.freeze({
    schema: 'starcraft_tmg_automatic_hits_source_authority_v1',
    sourceBundleHash: route.routeHash, reactionTiming: includeCasualtyReactionContext ? 'inside_activation' : 'in_activation',
    ...(includeTokenRoundEndSet ? { timingFor: hits => hits.phase === 'cleanup' ? 'outside_activation'
      : includeCasualtyReactionContext ? 'inside_activation' : 'in_activation' } : {}),
    owns: parent => parent?.definitionId === route.definitionId,
    damageSourceSideKeyFor: parent => parent.sourceSideKey,
    ...(includeCasualtyReactionContext ? {
      reactionContextFor(state, hits) {
        if (includeTokenRoundEndSet && hits.phase === 'cleanup') return { activeSideKey: hits.sideKey, activationId: null };
        const target = hits.automaticHits.targetUnitIds[0];
        return { activeSideKey: hits.sideKey, activationId: resolveOfficialArmourRollActivationIdV1(state, target) };
      },
    } : {}),
    ...(includeDeployAndDisengage || includeRelocationSet || includeWarpGateSet || phasePrismSet ? {
      reserveTargetUnitIdFor(state, hits) {
        const parent = pending(state);
        return parent?.stage === 'damage' && parent.movementHash === hits.sourcePlanHash
          && (parent.action.actionType === 'deploy' || setMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind)
            || phasePrismMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind))
          ? parent.action.pieceId : undefined;
      },
    } : {}),
    ...(summonSet || multiModelSummonSet || specialUnitSet || morphSet ? {
      generatedTargetUnitIdFor(state, hits) {
        const parent = pending(state);
        return parent?.stage === 'damage' && parent.movementHash === hits.sourcePlanHash
          ? generatedId(parent) : undefined;
      },
    } : {}),
    validate(state, hits) {
      const parent = pending(state);
      return parent?.stage === 'damage' && hits.sourcePlanHash === parent.movementHash
        && hits.sourceRouteHash === route.routeHash && hits.sourceFeatureHash === route.sourceFeatureHash
        && hits.pieceId === parent.sourcePieceId && hits.sourceSideKey === parent.sourceSideKey
        && hits.sideKey === parent.action.sideKey && hits.automaticHits?.hits === route.automaticHits
        && hits.automaticHits?.damagePerHit === route.damagePerHit && hits.automaticHits?.targetUnitIds?.length === 1
        && hits.automaticHits.targetUnitIds[0] === targetId(parent)
        && !state.board.tokens.some(token => token.tokenId === parent.tokenId)
        && state.officialBattlefieldAssetBindings.some(binding => binding.assetId === parent.tokenId && binding.consumed);
    },
  });
  function release(state) {
    const next = { ...state };
    delete next[pendingKey];
    return next;
  }
  function holdFight(state, parent, closeRanksCommitted) {
    return { ...state, [pendingKey]: seal({ ...without(parent, 'movementHash'), stage: 'fight',
      closeRanksCommitted }, 'movementHash') };
  }
  function holdSet(state, parent) {
    return { ...state, [pendingKey]: seal({ ...without(parent, 'movementHash'), stage: 'set' }, 'movementHash') };
  }
  function holdReplan(state, parent) {
    return { ...state, [pendingKey]: seal({ ...without(parent, 'movementHash'), stage: 'replan' }, 'movementHash') };
  }
  function afterHits(result, resume, finishDestroyed, resumeCloseRanks, resumeSet, resumeGenerated, resumeTokenRoundEnd) {
    const parent = pending(result.state);
    if (parent?.stage !== 'damage' || !result.events.some(event =>
      event.type === 'automatic_hits_complete' && event.sourcePlanHash === parent.movementHash)) return result;
    const state = release(result.state);
    if (tokenRoundEndMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind)) {
      return resumeTokenRoundEnd(result, state, parent);
    }
    if (generatedId(parent) || phasePrismMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind)) {
      return resumeGenerated(result, state, parent);
    }
    const actor = state.pieces.find(piece => piece.id === parent.action.pieceId);
    const setting = setMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind);
    const deploying = parent.action.actionType === 'deploy' || setting && actor.isInReserves;
    const survivors = new Set(actor.models
      .filter(model => deploying ? model.isDestroyed !== true : activeModel(model)).map(model => model.id));
    if (actor.isDestroyed || !survivors.size) return finishDestroyed(result, state, parent, actor);
    if (setting) return resumeSet(result, state, parent, actor, survivors);
    if (closeRanksMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind)) {
      return resumeCloseRanks(result, state, parent, actor, survivors);
    }
    const { chargeResolutionPlan, spatialPlan } = parent.action.sourceAction;
    const original = (chargeResolutionPlan || spatialPlan).canonicalParameters;
    const leaderId = chargeResolutionPlan?.geometry.leadingModelId ?? original.leadingModelId;
    if (chargeResolutionPlan && !survivors.has(leaderId)) {
      return finishDestroyed(result, state, parent, actor, 'fire_wall_declared_charge_leader_destroyed');
    }
    if (survivors.has(leaderId)) {
      const resumed = resume(state, parent, { ...original,
        placements: original.placements.filter(position => survivors.has(position.modelId)) });
      if (resumed) {
        const event = { type: 'fire_wall_movement_resumed', movementHash: parent.movementHash,
          pieceId: actor.id, trainingTruth: false };
        const next = structuredClone(resumed.state);
        next.log.at(-1).events.push(event);
        return { ...result, state: next, events: [...result.events, ...resumed.events, event] };
      }
    }
    const next = holdReplan(state, parent);
    const event = { type: 'fire_wall_movement_replan_required', movementHash: next[pendingKey].movementHash,
      pieceId: actor.id, trainingTruth: false };
    next.log = structuredClone(next.log);
    next.log.at(-1).events.push(event);
    return { ...result, state: next, events: [...result.events, event] };
  }
  function chargeImpactSuppression(parent) {
    return parent && route.suppressChargeImpact && chargeMotion(parent.action, parent.action.sourceRuntimeKind)
      ? parent.movementHash : undefined;
  }
  return Object.freeze({ descriptor, pending, sourceAuthority, inspectMotion, open, choiceDomain, instantiateChoice, applyChoice, afterHits, acceptsReplan, release,
    ...(includeTokenRoundEndSet ? { tokenRoundEndParent, holdReplan } : {}),
    chargeImpactSuppression, closeRanksMotion, holdFight, setMotion, holdSet, multiSummonMotion });
}
