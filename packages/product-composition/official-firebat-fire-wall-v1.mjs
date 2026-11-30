import { getOfficialModelBaseGeometryProfileV1 } from '../source-data/official-model-base-geometry-data-bundle-v1.mjs';
import { verifyOfficialProductBaseSourceV1 } from '../source-data/official-product-base-source-v1.mjs';
import { OFFICIAL_INCINERATOR_GAUNTLETS_ID } from '../source-data/official-firebat-source-v1.mjs';
import { createOfficialBattlefieldTokenV1 } from '../rule-atoms/official-battlefield-token-marker-rules-kernel-v1.mjs';
import {
  createOfficialBattlefieldTokenPhysicalFootprintV1, evaluateOfficialPhysicalFootprintRelationV1,
} from '../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import { recordOfficialBattlefieldAssetCreationV1 } from './official-battlefield-asset-family-adapter-v1.mjs';
import {
  assertOfficialTokenPlacementSpaceV1, listOfficialOnFieldModelFootprintsV1,
} from './official-battlefield-token-placement-space-v1.mjs';

export function createOfficialFireWallPlacementProfileV1(state, route) {
  const profile = getOfficialModelBaseGeometryProfileV1(state.officialModelBaseGeometryDataBundle, 'army_units:firebat');
  const source = profile.officialProductBaseSource;
  verifyOfficialProductBaseSourceV1(source);
  if (route?.definitionId !== OFFICIAL_INCINERATOR_GAUNTLETS_ID || route.effectKind !== 'pre_movement_fire_wall'
    || route.setWithinMilliInches !== 4000 || route.tokenKind !== 'fire_wall'
    || route.sourceRecordHash !== source.sourceRecordHash || route.payloadHash !== source.payloadHash) {
    throw Error('FIRE_WALL_PLACEMENT_SOURCE_REQUIRED');
  }
  return { baseShape: 'oval', baseWidthMm: 100, baseDepthMm: 40, componentEvidenceHash: source.sourceHash,
    contourAuthority: 'engineering_ellipse_from_product_photo', rangeMilliInches: route.setWithinMilliInches };
}

export function prepareOfficialFireWallPlacementV1(state, route, actor, position) {
  if (!position || Object.keys(position).sort().join(',') !== 'rotationDegrees,xMilliInches,yMilliInches'
    || !Number.isSafeInteger(position.xMilliInches) || !Number.isSafeInteger(position.yMilliInches)
    || !Number.isFinite(position.rotationDegrees)) throw Error('FIRE_WALL_POSITION_INVALID');
  const profile = createOfficialFireWallPlacementProfileV1(state, route);
  const tokenId = `fire-wall:${state.round}:${actor.id}`;
  if (state.officialBattlefieldAssetBindings?.some(binding => binding.assetId === tokenId)
    || state.board.tokens?.some(token => token.tokenId === tokenId)) throw Error('FIRE_WALL_ALREADY_SET');
  const token = createOfficialBattlefieldTokenV1({
    registry: state.officialBattlefieldTokenMarkerRegistry, tokenKind: route.tokenKind, tokenId,
    coordinate: { x: position.xMilliInches / 1000, y: position.yMilliInches / 1000 },
    baseShape: profile.baseShape, baseWidthMm: profile.baseWidthMm, baseDepthMm: profile.baseDepthMm,
    baseRotationDegrees: position.rotationDegrees, createdByPieceId: actor.id, createdRound: state.round,
  });
  const footprint = createOfficialBattlefieldTokenPhysicalFootprintV1(token);
  const casterBases = listOfficialOnFieldModelFootprintsV1(actor, state.officialModelBaseGeometryDataBundle);
  if (!casterBases.some(base => evaluateOfficialPhysicalFootprintRelationV1({
    left: base, right: footprint,
  }).minimumSeparationMilliInches <= profile.rangeMilliInches)) throw Error('FIRE_WALL_OUT_OF_RANGE');
  assertOfficialTokenPlacementSpaceV1(state, casterBases, [footprint], 'FIRE_WALL_POSITION_OCCUPIED');
  return { positions: [{ ...position, rotationDegrees: token.baseRotationDegrees }], token };
}

export function applyOfficialFireWallPlacementV1(state, route, action, actor, events) {
  const { token } = prepareOfficialFireWallPlacementV1(state, route, actor,
    action.characteristicStatusPlan.canonicalParameters.positions[0]);
  (state.board.tokens ??= []).push(token);
  recordOfficialBattlefieldAssetCreationV1(state, route, action, actor, events, token, token.tokenId, token.coordinate);
}
