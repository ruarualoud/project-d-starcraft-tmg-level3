import { projectOfficialTerrainForSightV1 } from '../rule-atoms/official-terrain-sight-projection-v1.mjs';
import { createOfficialTerrainElevationAgreementV1 } from '../rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';

export function projectOfficialRangedTerrainForLosV1(state) {
  return buildSightState(state, false);
}
export function readOfficialRangedTerrainForLosV1(state) {
  return buildSightState(state, true);
}
function buildSightState(state, readOnly) {
  const { terrain, grassTerrainIds } = projectOfficialTerrainForSightV1(state, 'SELECTED_RANGED_SPECIAL_TERRAIN_SCOPE_UNSUPPORTED', readOnly);
  const geometry = state.officialModelBaseGeometryDataBundle;
  const needsMeasuredProfile = state.pieces?.some(piece => piece.models?.some(model => model.baseShape === 'measured_contour'));
  const projected = {
    board: {
      terrain,
      terrainElevationAgreement: state.board.terrainElevationAgreement
        || createOfficialTerrainElevationAgreementV1({ supportRelations: [] }),
    },
    pieces: state.pieces,
    ...(geometry && (geometry.version === '2.2.0' || needsMeasuredProfile) ? {
      officialModelBaseGeometryDataBundle: geometry,
    } : {}),
  };
  return { projected, grassTerrainIds };
}
