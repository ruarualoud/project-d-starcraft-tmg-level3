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
  const leadingPath = plan.canonicalPath.points.map(point =>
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
  includeCharge = false, includeDeployAndDisengage = false, includeCloseRanks = false,
} = {}) {
  const spatialMotionTypes = includeDeployAndDisengage ? [...motionTypes, 'deploy', 'disengage'] : motionTypes;
  const descriptor = { sourceRouteHash: route.routeHash,
    motionTypes: [...spatialMotionTypes, ...(includeCharge ? ['resolve_charge'] : []),
      ...(includeCloseRanks ? ['close_ranks'] : [])],
    damageBeforeMovement: true, endpointRangeMilliInches: route.endpointRangeMilliInches,
    ...(includeDeployAndDisengage ? { damageAgainstPendingReserveDeployment: true } : {}),
    ...(includeCharge ? { suppressChargeImpact: route.suppressChargeImpact } : {}),
    ...(includeCloseRanks ? { closeRanksBeforeFightChance: true } : {}) };
  const chargeMotion = (action, kind) => includeCharge && kind === 'melee' && action.actionType === 'resolve_charge';
  const closeRanksMotion = (action, kind) => includeCloseRanks && kind === 'melee'
    && action.actionType === 'fight' && Boolean(action.meleePlan?.closeRanksGeometry);
  function pending(state) {
    const parent = state[pendingKey];
    if (parent && (parent.movementHash !== hash(without(parent, 'movementHash'))
      || parent.round !== Number(state.round) || parent.phase !== state.phase || parent.routeHash !== route.routeHash
      || !['damage', 'replan', ...(includeCloseRanks ? ['fight'] : [])].includes(parent.stage)
      || parent.stage === 'fight' && !closeRanksMotion(parent.action.sourceAction, parent.action.sourceRuntimeKind))) {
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
    if (!(kind === 'spatial' && spatialMotionTypes.includes(action.actionType))
      && !chargeMotion(action, kind) && !closeRanksMotion(action, kind)) return null;
    const geometry = getOfficialDisplacementMovementGeometryV1(action);
    if (!geometry || (action.actionType === 'disengage' && geometry.removal?.leadingFailure)) return null;
    const actor = state.pieces.find(piece => piece.id === action.pieceId);
    const triggers = triggeredWalls(state, actor, geometry, route);
    if (!triggers.length) return null;
    if (triggers.length !== 1) throw Error('FIRE_WALL_SIMULTANEOUS_ORDER_NOT_ADMITTED');
    const [{ token, binding, segment, endpointModelIds }] = triggers;
    return { tokenId: token.tokenId, sourcePieceId: binding.sourcePieceId, sourceSideKey: binding.sideKey,
      leadingPathSegment: segment < 0 ? null : segment, endpointModelIds,
      hits: route.automaticHits, damagePerHit: route.damagePerHit };
  }
  function open(state, action) {
    const threat = inspectMotion(state, action.sourceAction, action.sourceRuntimeKind);
    if (!isDeepStrictEqual(threat ?? undefined, action.fireWallThreat)) throw Error('FIRE_WALL_MOVEMENT_THREAT_STALE');
    if (!threat) return null;
    const { spatialPlan, chargeResolutionPlan, meleePlan } = action.sourceAction;
    const next = structuredClone(state);
    removeOfficialBattlefieldAssetV1(next, threat.tokenId);
    const parent = seal({ round: Number(state.round), phase: state.phase, stage: 'damage',
      routeHash: route.routeHash, action: structuredClone(action), tokenId: threat.tokenId,
      sourcePieceId: threat.sourcePieceId, sourceSideKey: threat.sourceSideKey, trainingTruth: false }, 'movementHash');
    next[pendingKey] = parent;
    next.pendingOfficialAutomaticHits = seal({ schema: 'starcraft_tmg_automatic_hits_source_checkpoint_v1',
      round: parent.round, phase: parent.phase, sideKey: action.sideKey, sourceSideKey: threat.sourceSideKey,
      pieceId: threat.sourcePieceId, definitionId: route.definitionId, sourceFeatureHash: route.sourceFeatureHash,
      sourceRouteHash: route.routeHash, sourcePlanHash: parent.movementHash, abilityName: 'Fire Wall',
      automaticHits: { targetUnitIds: [action.pieceId], hits: route.automaticHits, damagePerHit: route.damagePerHit },
      stage: 'ready', trainingTruth: false }, 'parentHash');
    const events = [{ type: 'fire_wall_triggered_before_movement', tokenId: threat.tokenId, pieceId: action.pieceId,
      movementHash: parent.movementHash,
      ...(chargeResolutionPlan ? { chargeResolutionPlanHash: chargeResolutionPlan.chargeResolutionPlanHash }
        : meleePlan ? { fightPlanHash: meleePlan.fightPlanHash }
        : { spatialPlanHash: spatialPlan.spatialPlanHash }),
      leadingPathSegment: threat.leadingPathSegment, endpointModelIds: threat.endpointModelIds, trainingTruth: false }];
    next.log.push({ id: 'log-' + (next.log.length + 1), round: state.round, phase: state.phase, action, events });
    return { ok: true, state: next, action, events };
  }
  const sourceAuthority = Object.freeze({
    schema: 'starcraft_tmg_automatic_hits_source_authority_v1',
    sourceBundleHash: route.routeHash, reactionTiming: 'in_activation',
    owns: parent => parent?.definitionId === route.definitionId,
    damageSourceSideKeyFor: parent => parent.sourceSideKey,
    ...(includeDeployAndDisengage ? {
      reserveTargetUnitIdFor(state, hits) {
        const parent = pending(state);
        return parent?.stage === 'damage' && parent.action.actionType === 'deploy' && parent.movementHash === hits.sourcePlanHash
          ? parent.action.pieceId : undefined;
      },
    } : {}),
    validate(state, hits) {
      const parent = pending(state);
      return parent?.stage === 'damage' && hits.sourcePlanHash === parent.movementHash
        && hits.sourceRouteHash === route.routeHash && hits.sourceFeatureHash === route.sourceFeatureHash
        && hits.pieceId === parent.sourcePieceId && hits.sourceSideKey === parent.sourceSideKey
        && hits.sideKey === parent.action.sideKey && hits.automaticHits?.hits === route.automaticHits
        && hits.automaticHits?.damagePerHit === route.damagePerHit && hits.automaticHits?.targetUnitIds?.length === 1
        && hits.automaticHits.targetUnitIds[0] === parent.action.pieceId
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
  function afterHits(result, resume, finishDestroyed, resumeCloseRanks) {
    const parent = pending(result.state);
    if (parent?.stage !== 'damage' || !result.events.some(event =>
      event.type === 'automatic_hits_complete' && event.sourcePlanHash === parent.movementHash)) return result;
    const state = release(result.state);
    const actor = state.pieces.find(piece => piece.id === parent.action.pieceId);
    const deploying = parent.action.actionType === 'deploy';
    const survivors = new Set(actor.models
      .filter(model => deploying ? model.isDestroyed !== true : activeModel(model)).map(model => model.id));
    if (actor.isDestroyed || !survivors.size) return finishDestroyed(result, state, parent, actor);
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
    chargeImpactSuppression, closeRanksMotion, holdFight });
}
