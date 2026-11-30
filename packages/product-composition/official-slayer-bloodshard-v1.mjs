import { hashStarcraftTmgContract as hash } from '../authoritative-engine/referee-crypto-v1.mjs';
import { createOfficialModelBaseFootprintV1, createOfficialTerrainCellFootprintsV1,
  evaluateOfficialPhysicalFootprintRelationV1, officialTerrainBlocksModelPlacementV1 }
  from '../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import { measureOfficialRoundFormationBoundV1 } from '../rule-atoms/official-round-formation-bound-v1.mjs';

export const OFFICIAL_BLOODSHARD_BLINK_ID = 'unit:slayer__stalker_/bloodshard-blink-any-phase@1';
export const OFFICIAL_SEEK_BLOODSHED_ID = 'unit:slayer__stalker_/seek-bloodshed-any-phase@1';
export const OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY = 'official_slayer_directed_actions_v2';
export const OFFICIAL_SLAYER_CERTIFIED_DIRECTIONS_POLICY = 'official_slayer_directed_actions_v3';
export const OFFICIAL_SLAYER_TERRAIN_DIRECTIONS_POLICY = 'official_slayer_directed_actions_v4';
export const OFFICIAL_SLAYER_FORMATION_TERRAIN_POLICY = 'official_slayer_directed_actions_v5';
export const OFFICIAL_SLAYER_COMPOUND_TERRAIN_POLICY = 'official_slayer_directed_actions_v6';
export const OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY = 'official_slayer_directed_actions_v7';
export const OFFICIAL_SLAYER_MEASURED_DIRECTIONS_POLICY = 'official_slayer_directed_actions_v8';
export const hasOfficialSlayerElevatedDirectionsV1 = state =>
  state.officialSlayerDirectedActionsPolicy === OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY
  || state.officialSlayerDirectedActionsPolicy === OFFICIAL_SLAYER_MEASURED_DIRECTIONS_POLICY;
export const hasOfficialSlayerCompoundTerrainV1 = state =>
  state.officialSlayerDirectedActionsPolicy === OFFICIAL_SLAYER_COMPOUND_TERRAIN_POLICY
  || hasOfficialSlayerElevatedDirectionsV1(state);
export const hasOfficialSlayerFormationTerrainV1 = state =>
  state.officialSlayerDirectedActionsPolicy === OFFICIAL_SLAYER_FORMATION_TERRAIN_POLICY
  || hasOfficialSlayerCompoundTerrainV1(state);
export const hasOfficialSlayerTerrainDirectionsV1 = state =>
  state.officialSlayerDirectedActionsPolicy === OFFICIAL_SLAYER_TERRAIN_DIRECTIONS_POLICY
  || hasOfficialSlayerFormationTerrainV1(state);
export const hasOfficialSlayerCertifiedDirectionsV1 = state =>
  state.officialSlayerDirectedActionsPolicy === OFFICIAL_SLAYER_CERTIFIED_DIRECTIONS_POLICY
  || hasOfficialSlayerTerrainDirectionsV1(state);
export const hasOfficialSlayerDirectedActionsV1 = state =>
  state.officialSlayerDirectedActionsPolicy === OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY
  || hasOfficialSlayerCertifiedDirectionsV1(state);

export function officialSlayerFormationTerrainV1(state, mode) {
  if (!hasOfficialSlayerFormationTerrainV1(state)) return [];
  return state.board.terrain.filter(terrain => !terrain.isRemoved && !terrain.isDestroyed
    && (mode === 'place' ? officialTerrainBlocksModelPlacementV1(terrain)
      : terrain.terrainKind === 'impassable' && terrain.standableHorizontalSurface !== true))
    .flatMap(createOfficialTerrainCellFootprintsV1)
    .filter(footprint => footprint.shape === 'rectangle' && footprint.rotationDegrees === 0)
    .map(({ vertices }) => ({
      minX: Math.min(...vertices.map(point => point.xMilliInches)),
      maxX: Math.max(...vertices.map(point => point.xMilliInches)),
      minY: Math.min(...vertices.map(point => point.yMilliInches)),
      maxY: Math.max(...vertices.map(point => point.yMilliInches)),
    }));
}
const recordKey = 'army_units:slayer__stalker_';
const sourceFeatureHash = '72fbd6fbe984ccbb68a59b2cb2f23ad6d34c41b647f9929a9f0611562f74e3c8';
const effectKind = 'bloodshard_blink_target';
const activeModels = unit => unit.models.filter(model => model.isOnField !== false && !model.isDestroyed);
const milliPoint = model => ({ x: Math.round(model.xInches * 1000), y: Math.round(model.yInches * 1000) });
const source = (state, actor) => actor.officialUnitRecordKey === recordKey
  ? state.officialCharacteristicStatusFamilySourceBundle?.routes.find(route => route.definitionId === OFFICIAL_BLOODSHARD_BLINK_ID
    && route.effectKind === effectKind && route.sourceFeatureHash === sourceFeatureHash) : null;

export function compileOfficialBloodshardBlinkSpecV1(definition) {
  if (definition.definitionId !== OFFICIAL_BLOODSHARD_BLINK_ID) return null;
  if (definition.recordKey !== recordKey || definition.activationKind !== 'passive' || definition.phase !== 'any'
    || definition.sourceKind !== 'unit_feature' || definition.sourceFeatureHash !== sourceFeatureHash
    || definition.definitionName !== 'Bloodshard Blink'
    || definition.sourceText !== "Immediately before this Unit resolves any PLACE effect, you may target one Enemy Unit. This Unit's weapons gain BUFF ROA (1) against the targeted Unit, but this Unit must perform PLACE Directly Towards the chosen Unit.") {
    throw Error('BLOODSHARD_BLINK_SOURCE_MISMATCH');
  }
  return { effectKind, actionKind: 'system_lifecycle', expiresAt: 'cleanup_and_refresh', rateOfAttackModifier: 1 };
}

export function listOfficialBloodshardBlinkTargetsV1(state, actor) {
  if (!source(state, actor) || !actor.isOnField || actor.isDestroyed) return [];
  const models = activeModels(actor);
  if (!models.length || (models.length !== 1 && !hasOfficialSlayerDirectedActionsV1(state))) return [];
  return state.pieces.filter(unit => unit.sideKey !== actor.sideKey && unit.isOnField && !unit.isDestroyed
    && activeModels(unit).length).map(unit => unit.id).sort();
}

export function prepareOfficialBloodshardBlinkV1(state, actor, leadingModel, destination, targetUnitId, formation) {
  if (!listOfficialBloodshardBlinkTargetsV1(state, actor).includes(targetUnitId)) throw Error('BLOODSHARD_BLINK_TARGET_INVALID');
  const target = state.pieces.find(unit => unit.id === targetUnitId);
  const dataBundle = state.officialModelBaseGeometryDataBundle;
  const left = createOfficialModelBaseFootprintV1({ piece: actor, model: leadingModel, dataBundle });
  const references = activeModels(target).map(model => ({
    model, gap: evaluateOfficialPhysicalFootprintRelationV1({ left,
      right: createOfficialModelBaseFootprintV1({ piece: target, model, dataBundle }) }).minimumSeparationMilliInches,
  })).sort((a, b) => a.gap - b.gap || a.model.id.localeCompare(b.model.id));
  const start = milliPoint(leadingModel);
  const dx = destination.xMilliInches - start.x, dy = destination.yMilliInches - start.y;
  const match = references.find(({ model, gap }) => {
    if (gap > references[0].gap + 1) return false;
    const point = milliPoint(model);
    const x = point.x - start.x, y = point.y - start.y, length = Math.hypot(x,y);
    const along = (dx*x + dy*y) / length;
    return along > 0 && along <= length && Math.abs(dx*y - dy*x) / length <= 1;
  });
  if (!match) throw Error('BLOODSHARD_BLINK_DIRECTLY_TOWARDS_REQUIRED');
  if (activeModels(actor).length > 1) {
    assertBloodshardFormation(state, actor, target, leadingModel, left, destination, formation);
  }
  return { targetUnitId, referenceModelId: match.model.id, sourceFeatureHash, sourceDefinitionId: OFFICIAL_BLOODSHARD_BLINK_ID };
}

function assertBloodshardFormation(state, actor, target, leader, initialBase, destination, formation) {
  const dataBundle = state.officialModelBaseGeometryDataBundle;
  const footprint = (model, position) => createOfficialModelBaseFootprintV1({ piece: actor, model, dataBundle, position });
  const targetBases = activeModels(target).map(model => createOfficialModelBaseFootprintV1({ piece: target, model, dataBundle }));
  const distanceToTarget = base => Math.min(...targetBases.map(right =>
    evaluateOfficialPhysicalFootprintRelationV1({ left: base, right }).minimumSeparationMilliInches));
  const models = activeModels(actor);
  const others = models.filter(model => model.id !== leader.id);
  const initialGap = distanceToTarget(initialBase);
  if (others.some(model => distanceToTarget(footprint(model)) < initialGap - 1)) {
    throw Error('BLOODSHARD_BLINK_SHORTEST_LEADER_REQUIRED');
  }
  if (!formation?.placements || !Number.isSafeInteger(formation.coherencyRangeMilliInches)) {
    throw Error('BLOODSHARD_BLINK_FORMATION_REQUIRED');
  }
  const leaderBase = footprint(leader, destination);
  const leaderGap = distanceToTarget(leaderBase);
  const closestBound = Math.max(formation.minimumEnemyGapMilliInches,
    leaderGap - formation.coherencyRangeMilliInches);
  for (const model of others) {
    const move = formation.placements.find(row => row.modelId === model.id);
    if (move && distanceToTarget(footprint(model, move)) <= closestBound + 1) continue;
    if (move && others.length === 1 && hasOfficialSlayerCertifiedDirectionsV1(state)) {
      const blockers = state.pieces.filter(unit => unit.id !== actor.id && unit.isOnField && !unit.isDestroyed)
        .flatMap(unit => activeModels(unit).map(member => ({
          footprint: createOfficialModelBaseFootprintV1({ piece: unit, model: member, dataBundle }),
          minimumGapMilliInches: unit.sideKey === actor.sideKey ? 0 : formation.minimumEnemyGapMilliInches,
        })));
      const measured = state.officialSlayerDirectedActionsPolicy === OFFICIAL_SLAYER_MEASURED_DIRECTIONS_POLICY;
      if (measured) {
        for (const terrain of state.board.terrain) {
          if (terrain.isRemoved || terrain.isDestroyed || !officialTerrainBlocksModelPlacementV1(terrain)) continue;
          for (const footprint of createOfficialTerrainCellFootprintsV1(terrain)) {
            if (footprint.shape === 'rectangle' && footprint.rotationDegrees === 0) continue;
            blockers.push({ footprint, minimumGapMilliInches: 0 });
          }
        }
      }
      const certificate = measureOfficialRoundFormationBoundV1({
        leader: leaderBase, follower: footprint(model, move), targets: targetBases, blockers,
        coherencyRangeMilliInches: formation.coherencyRangeMilliInches,
        terrainRectangles: officialSlayerFormationTerrainV1(state, 'place'),
        includeMeasuredBases: measured,
        board: measured ? { width: Math.round(state.board.widthInches * 1000), height: Math.round(state.board.heightInches * 1000) } : undefined,
        includeRectangularBases: hasOfficialSlayerElevatedDirectionsV1(state),
      });
      if (certificate && distanceToTarget(footprint(model, move)) <= certificate.lowerBoundMilliInches + 1) continue;
    }
    throw Error('BLOODSHARD_BLINK_CLOSEST_FORMATION_REQUIRED');
  }
}

export function grantOfficialBloodshardBlinkV1(state, actor, witness) {
  const route = source(state, actor);
  if (!route || witness.sourceFeatureHash !== route.sourceFeatureHash) throw Error('BLOODSHARD_BLINK_GRANT_SOURCE_REQUIRED');
  const effect = { effectKind, sourceDefinitionId: route.definitionId, sourceFeatureHash, pieceId: actor.id,
    targetPieceId: witness.targetUnitId, roundApplied: Number(state.round), expiresAt: route.expiresAt,
    rateOfAttackModifier: route.rateOfAttackModifier, trainingTruth: false };
  (actor.officialAbilityEffects ??= []).push({ ...effect, effectHash: hash(effect) });
  return { type: 'bloodshard_blink_target_marked', ...effect };
}

export function projectOfficialBloodshardBlinkRateV1(state, actor, targetPieceId) {
  const route = source(state, actor);
  if (!route || !targetPieceId) return 0;
  const effects = (actor.officialAbilityEffects || []).filter(effect => effect.effectKind === effectKind
    && effect.roundApplied === Number(state.round) && effect.targetPieceId === targetPieceId);
  for (const { effectHash, ...effect } of effects) {
    if (effectHash !== hash(effect) || effect.pieceId !== actor.id || effect.sourceDefinitionId !== route.definitionId
      || effect.sourceFeatureHash !== route.sourceFeatureHash || effect.rateOfAttackModifier !== route.rateOfAttackModifier) {
      throw Error('BLOODSHARD_BLINK_EFFECT_INVALID');
    }
  }
  return effects.length ? route.rateOfAttackModifier : 0;
}

export function expireOfficialBloodshardBlinkV1(state, eventKind) {
  if (eventKind !== 'cleanup_and_refresh') return [];
  const events = [];
  for (const actor of state.pieces) {
    if (!actor.officialAbilityEffects || !source(state, actor)) continue;
    actor.officialAbilityEffects = actor.officialAbilityEffects.filter(effect => {
      if (effect.effectKind !== effectKind || effect.sourceDefinitionId !== OFFICIAL_BLOODSHARD_BLINK_ID) return true;
      events.push({ type: 'bloodshard_blink_target_expired', pieceId: actor.id, targetPieceId: effect.targetPieceId, trainingTruth: false });
      return false;
    });
  }
  return events;
}
