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

const pendingKey = 'pendingOfficialFireWallMovement';
const seal = (body, key) => ({ ...body, [key]: hash(body) });
const without = (value, key) => Object.fromEntries(Object.entries(value).filter(([field]) => field !== key));
const motionTypes = ['move', 'run'];
const activeModel = model => model.isOnField !== false && !model.isDestroyed;

function triggeredWalls(state, actor, plan, route) {
  const tokens = (state.board.tokens || []).filter(token => token.tokenKind === route.tokenKind);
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
  summonSet = null, includeWarpGateSet = false, includeRespawnSet = false,
} = {}) {
  const spatialMotionTypes = includeDeployAndDisengage ? [...motionTypes, 'deploy', 'disengage'] : motionTypes;
  const descriptor = { sourceRouteHash: route.routeHash,
    motionTypes: [...spatialMotionTypes, ...(includeCharge ? ['resolve_charge'] : []),
      ...(includeCloseRanks ? ['close_ranks'] : []), ...(includeRelocationSet ? ['resolve_relocation_ability'] : []),
      ...(summonSet ? ['summon_single_model'] : []), ...(includeWarpGateSet ? ['resolve_protoss_unique_ability'] : []),
      ...(includeRespawnSet ? ['respawn_models'] : [])],
    damageBeforeMovement: true, endpointRangeMilliInches: route.endpointRangeMilliInches,
    ...(includeDeployAndDisengage ? { damageAgainstPendingReserveDeployment: true } : {}),
    ...(includeCharge ? { suppressChargeImpact: route.suppressChargeImpact } : {}),
    ...(includeCloseRanks ? { closeRanksBeforeFightChance: true } : {}),
    ...(includeRelocationSet ? { placementEndpointsOnly: true, placementPaymentBeforeHits: true } : {}),
    ...(summonSet ? { summonedModelOffBoardAndOutsideReservesDuringHits: true } : {}),
    ...(includeWarpGateSet ? { warpGateDeploymentBeforePlacement: true } : {}),
    ...(includeRespawnSet ? { respawnHitsAgainstExistingModels: true } : {}) };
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
  const targetId = parent => parent.summonedPieceId ?? parent.action.pieceId;
  function pending(state) {
    const parent = state[pendingKey];
    if (parent && (parent.movementHash !== hash(without(parent, 'movementHash'))
      || parent.round !== Number(state.round) || parent.phase !== state.phase || parent.routeHash !== route.routeHash
      || !['damage', 'replan', ...(includeCloseRanks ? ['fight'] : []), ...(includeRelocationSet || includeWarpGateSet || includeRespawnSet ? ['set'] : [])].includes(parent.stage)
      || parent.stage === 'fight' && !closeRanksMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind)
      || parent.stage === 'set' && !setMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind))) {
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
  function inspectMotion(state, action, kind) {
    const summoning = summonMotion(action, kind);
    if (!(kind === 'spatial' && spatialMotionTypes.includes(action.actionType))
      && !chargeMotion(action, kind) && !closeRanksMotion(action, kind) && !setMotion(action, kind) && !summoning) return null;
    const subject = summoning ? summonSet.subject(state, action) : null;
    const geometry = warpGateMotion(action, kind)
      ? { ...action.protossUniquePlan.geometryPlan, pathIgnoredForPlaceEffects: true }
      : respawnMotion(action, kind) ? { pathIgnoredForPlaceEffects: true,
        finalModelPositions: action.unitLifecyclePlan.canonicalParameters.placementPlan.placements }
        : subject?.geometry || getOfficialDisplacementMovementGeometryV1(action);
    if (!geometry || (action.actionType === 'disengage' && geometry.removal?.leadingFailure)) return null;
    const actor = subject?.piece || state.pieces.find(piece => piece.id === action.pieceId);
    const triggers = triggeredWalls(state, actor, geometry, route);
    if (!triggers.length) return null;
    if (triggers.length !== 1) throw Error('FIRE_WALL_SIMULTANEOUS_ORDER_NOT_ADMITTED');
    const [{ token, binding, segment, endpointModelIds }] = triggers;
    return { tokenId: token.tokenId, sourcePieceId: binding.sourcePieceId, sourceSideKey: binding.sideKey,
      leadingPathSegment: segment < 0 ? null : segment, endpointModelIds,
      hits: route.automaticHits, damagePerHit: route.damagePerHit,
      ...(summoning ? { summonedPieceId: actor.id } : {}) };
  }
  function open(state, action, commitSet) {
    const threat = inspectMotion(state, action.sourceAction, action.sourceRuntimeKind);
    if (!isDeepStrictEqual(threat ?? undefined, action.fireWallThreat)) throw Error('FIRE_WALL_MOVEMENT_THREAT_STALE');
    if (!threat) return null;
    const { spatialPlan, chargeResolutionPlan, meleePlan, relocationPlan, unitLifecyclePlan, protossUniquePlan } = action.sourceAction;
    const committedSummon = threat.summonedPieceId ? summonSet.commit(state, action.sourceAction) : null;
    const respawning = respawnMotion(action.sourceAction, action.sourceRuntimeKind);
    const committedSet = setMotion(action.sourceAction, action.sourceRuntimeKind)
      ? commitSet(state, action.sourceAction) : null;
    const priorLifecycle = committedSummon || (respawning ? committedSet : null);
    const next = priorLifecycle ? structuredClone(priorLifecycle.state) : committedSet?.state ?? structuredClone(state);
    removeOfficialBattlefieldAssetV1(next, threat.tokenId);
    const parent = seal({ round: Number(state.round), phase: state.phase, stage: 'damage',
      routeHash: route.routeHash, action: structuredClone(action), tokenId: threat.tokenId,
      ...(threat.summonedPieceId ? { summonedPieceId: threat.summonedPieceId } : {}),
      sourcePieceId: threat.sourcePieceId, sourceSideKey: threat.sourceSideKey, trainingTruth: false }, 'movementHash');
    next[pendingKey] = parent;
    next.pendingOfficialAutomaticHits = seal({ schema: 'starcraft_tmg_automatic_hits_source_checkpoint_v1',
      round: parent.round, phase: parent.phase, sideKey: action.sideKey, sourceSideKey: threat.sourceSideKey,
      pieceId: threat.sourcePieceId, definitionId: route.definitionId, sourceFeatureHash: route.sourceFeatureHash,
      sourceRouteHash: route.routeHash, sourcePlanHash: parent.movementHash, abilityName: 'Fire Wall',
      automaticHits: { targetUnitIds: [targetId(parent)], hits: route.automaticHits, damagePerHit: route.damagePerHit },
      stage: 'ready', trainingTruth: false }, 'parentHash');
    const events = [...(committedSummon?.events || committedSet?.events || []),
      { type: 'fire_wall_triggered_before_movement', tokenId: threat.tokenId, pieceId: targetId(parent),
      movementHash: parent.movementHash,
      ...(chargeResolutionPlan ? { chargeResolutionPlanHash: chargeResolutionPlan.chargeResolutionPlanHash }
        : meleePlan ? { fightPlanHash: meleePlan.fightPlanHash }
        : relocationPlan ? { relocationPlanHash: relocationPlan.planHash, relocationDefinitionId: relocationPlan.definitionId }
        : protossUniquePlan ? { protossPlanHash: protossUniquePlan.planHash, protossDefinitionId: protossUniquePlan.definitionId }
        : respawning ? { respawnPlanHash: unitLifecyclePlan.planHash, respawnDefinitionId: unitLifecyclePlan.definitionId }
        : unitLifecyclePlan ? { summonPlanHash: unitLifecyclePlan.planHash, summonDefinitionId: unitLifecyclePlan.definitionId }
        : { spatialPlanHash: spatialPlan.spatialPlanHash }),
      leadingPathSegment: threat.leadingPathSegment, endpointModelIds: threat.endpointModelIds, trainingTruth: false }];
    if (priorLifecycle) Object.assign(next.log.at(-1), { action, events });
    else next.log.push({ id: 'log-' + (next.log.length + 1), round: state.round, phase: state.phase, action, events });
    return { ok: true, state: next, action, events };
  }
  const sourceAuthority = Object.freeze({
    schema: 'starcraft_tmg_automatic_hits_source_authority_v1',
    sourceBundleHash: route.routeHash, reactionTiming: 'in_activation',
    owns: parent => parent?.definitionId === route.definitionId,
    damageSourceSideKeyFor: parent => parent.sourceSideKey,
    ...(includeDeployAndDisengage || includeRelocationSet || includeWarpGateSet ? {
      reserveTargetUnitIdFor(state, hits) {
        const parent = pending(state);
        return parent?.stage === 'damage' && parent.movementHash === hits.sourcePlanHash
          && (parent.action.actionType === 'deploy' || setMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind))
          ? parent.action.pieceId : undefined;
      },
    } : {}),
    ...(summonSet ? {
      generatedTargetUnitIdFor(state, hits) {
        const parent = pending(state);
        return parent?.stage === 'damage' && parent.movementHash === hits.sourcePlanHash
          ? parent.summonedPieceId : undefined;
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
  function afterHits(result, resume, finishDestroyed, resumeCloseRanks, resumeSet, resumeSummon) {
    const parent = pending(result.state);
    if (parent?.stage !== 'damage' || !result.events.some(event =>
      event.type === 'automatic_hits_complete' && event.sourcePlanHash === parent.movementHash)) return result;
    const state = release(result.state);
    if (parent.summonedPieceId) return resumeSummon(result, state, parent);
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
    state[pendingKey] = seal({ ...without(parent, 'movementHash'), stage: 'replan' }, 'movementHash');
    const event = { type: 'fire_wall_movement_replan_required', movementHash: state[pendingKey].movementHash,
      pieceId: actor.id, trainingTruth: false };
    state.log = structuredClone(state.log);
    state.log.at(-1).events.push(event);
    return { ...result, state, events: [...result.events, event] };
  }
  function chargeImpactSuppression(parent) {
    return parent && route.suppressChargeImpact && chargeMotion(parent.action, parent.action.sourceRuntimeKind)
      ? parent.movementHash : undefined;
  }
  return Object.freeze({ descriptor, pending, sourceAuthority, inspectMotion, open, afterHits, acceptsReplan, release,
    chargeImpactSuppression, closeRanksMotion, holdFight, setMotion, holdSet });
}
