import {describeOfficialSelectedRosterSpatialParameterFieldsV1} from './official-selected-roster-spatial-parameter-contract-v1.mjs';

// Only the model IDs and cardinality published by the Native summon domain
// appear here. Coordinates are player intent and still require Native Preview.
export function describeOfficialSummonPlacementParameterFieldsV1(domain) {
  const schema = domain?.parameterSchema;
  if (domain?.actionType !== 'resolve_unit_lifecycle_ability' || domain.effectKind !== 'summon_unit' ||
    schema?.placementPlan?.type !== 'complete_model_placement_plan') return {};
  return completePlacementFields(domain.constraints?.summonPlacement?.modelIds, '召唤落点');
}

export function describeOfficialReserveBeaconPlacementParameterFieldsV1(domain, reserveModelIds) {
  if (domain?.actionType !== 'resolve_unit_lifecycle_consumer' || domain.effectKind !== 'reserve_beacon_landing' ||
    domain.parameterSchema?.placementPlan?.type !== 'complete_model_placement_plan' ||
    domain.constraints?.leadingBaseTouchesMarkerPoint !== true) return {};
  return completePlacementFields(reserveModelIds, '预备队落点');
}

function completePlacementFields(models, title) {
  const placementPlan = describeOfficialCompleteModelPlacementFieldV1(models, title, {allowRotation: true});
  return placementPlan ? {placementPlan} : {};
}

export function describeOfficialCompleteModelPlacementFieldV1(models, title, {allowRotation = false} = {}) {
  if (!Array.isArray(models) || !models.length ||
    models.some(id => typeof id !== 'string' || !id) || new Set(models).size !== models.length) return undefined;
  const modelChoice = {type: 'string', enum: [...models]};
  return {
    type: 'object', title, required: ['leadingModelId', 'placements'],
    properties: {
      leadingModelId: modelChoice,
      placements: {
        type: 'array', minItems: models.length, maxItems: models.length,
        items: {
          type: 'object', required: ['modelId', 'xMilliInches', 'yMilliInches'],
          properties: {
            modelId: modelChoice, xMilliInches: {type: 'integer'}, yMilliInches: {type: 'integer'},
            ...(allowRotation ? {rotationDegrees: {type: 'number'}} : {}),
          },
        },
      },
    },
  };
}

export function describeOfficialSummonedMoveParameterFieldsV1(domain) {
  if (domain?.parameterKind !== 'official_summoned_move_v1' || domain.actionType !== 'move') return {};
  let child = domain.sourceDomain;
  for (let depth = 0; child?.parameterKind === 'official_summoned_move_v1' && depth < 8; depth++) {
    child = child.sourceDomain;
  }
  if (child?.parameterKind !== 'official_selected_roster_spatial_path_v1' || child.actionType !== 'move' ||
    child.pieceId !== domain.pieceId || child.sideKey !== domain.sideKey || child.phase !== domain.phase ||
    !Array.isArray(child.constraints?.modelProfiles)) return {};
  return describeOfficialSelectedRosterSpatialParameterFieldsV1(child);
}
