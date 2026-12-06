// Reusable offline full-base endpoint query at the actual terrain/GapPlace
// kernel seam. A constructed endpoint is not legal deployment or Room history.
import assert from "node:assert/strict";
import { createOfficialMarineChargeFixtureV2 } from
  "./official-marine-charge-fixture-v2.mjs";
import { createOfficialTerrainLosDataBundleV1 } from
  "../../packages/source-data/official-terrain-los-data-bundle-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { certifyOfficialSpecialTerrainPlanV1 } from
  "../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";

export async function createSemanticMapNativeEndpointProbeV1({ binding,
  geometry, sourceRoot }) {
  assert.equal(binding.bindingHash, geometry.bindingHash);
  const fixture = await createOfficialMarineChargeFixtureV2({
    root: sourceRoot, runtimeHash: "0".repeat(64) });
  const bundle = createOfficialTerrainLosDataBundleV1({ dataset: fixture.dataset });
  const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry,
    overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 });
  return ({ nativePoint, probeId, elevation = "ground" }) => {
    const [x, y] = nativePoint;
    assert.ok(Number.isFinite(x) && Number.isFinite(y)
      && x >= 0 && x <= binding.art.pixelSize.width
      && y >= 0 && y <= binding.art.pixelSize.height);
    const at = {
      xMilliInches: Math.round(x / binding.art.pixelSize.width
        * binding.battlefield.widthInches * 1000),
      yMilliInches: Math.round((1 - y / binding.art.pixelSize.height)
        * binding.battlefield.heightInches * 1000),
    };
    const state = fixture.battleState({ activeSideKey: "player1", pieces: [{
      id: probeId, sideKey: "player1", positions: [{
        xInches: at.xMilliInches / 1000, yInches: at.yMilliInches / 1000 }],
    }] });
    state.phase = "movement";
    state.rulesProcedureMode = true;
    state.officialTerrainLosDataBundle = bundle;
    state.board.widthInches = binding.battlefield.widthInches;
    state.board.heightInches = binding.battlefield.heightInches;
    state.board.terrain = structuredClone(overlay.rows);
    state.board.specialTerrainAgreement = overlay.agreement;
    state.board.accessPoints = overlay.agreement.terrainEntries.flatMap(entry =>
      entry.accessPoints.map(access => ({ ...access, terrainId: entry.terrainId })));
    const actor = state.pieces[0], model = actor.models[0];
    model.elevation = elevation;
    const plan = { planId: `${probeId}-endpoint`, movementType: "move",
      leadingModelId: model.id, maxDistanceMilliInches: 7000,
      placements: [{ modelId: model.id, ...at, elevation, supportTerrainIds: [] }],
      path: [at, at], elevationTransitions: [], gapMouths: [], coherencyGapMouths: [] };
    const evidence = { nativePoint, at,
      baseWidthInches: model.baseWidthInches, baseDepthInches: model.baseDepthInches,
      kernel: "official_special_terrain_and_gap_place", constructedEndpointOnly: true,
      signedRoomAction: false, providerCalls: 0 };
    try {
      const certificate = certifyOfficialSpecialTerrainPlanV1({ state, actor,
        procedureKind: "special_terrain_movement_check", plan, dataBundle: bundle });
      return { ...evidence, accepted: true, certificate };
    } catch (error) {
      return { ...evidence, accepted: false, error: error.message };
    }
  };
}
