#!/usr/bin/env node

// Concrete product-path repro: a V3.1 semantic high-ground interior is in the
// authoritative height ledger, not a standable board terrain row. Check the
// actual selected-roster Move instantiator, not the terrain-only fixture.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V3 as raw } from
  "../content/competitive-map-semantic-geometry/r8-maps/fighting-spirit-semantic-geometry-v3.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { enumerateOfficialSelectedRosterSpatialActionsV1,
  instantiateOfficialSelectedRosterSpatialActionV1,
  applyOfficialSelectedRosterSpatialActionV1 } from
  "../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs";
import { deriveOfficialModelSurfacePlacementV2 } from
  "../packages/rule-atoms/official-engagement-graph-v2.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const applyCheck = process.argv.includes("--apply-check");
const allRamps = process.argv.includes("--all-ramps");
const reverseOnly = process.argv.includes("--reverse-only");
const sourceRoot = process.argv.find((arg) => arg.startsWith("--source-root="))
  ?.slice("--source-root=".length) || ROOT;
const outputDir = path.join(ROOT,
  allRamps && reverseOnly
    ? "build/ticket-24-fighting-spirit-shortest-product-reverse-v1"
    : allRamps ? "build/ticket-24-fighting-spirit-shortest-product-v1"
    : applyCheck ? "build/ticket-24-fighting-spirit-product-ramp-apply-v1"
    : "build/ticket-24-fighting-spirit-product-ramp-surface-v1");
const clearanceReportArg = process.argv.find((arg) => (
  arg.startsWith("--clearance-report=")))?.slice("--clearance-report=".length);
assert.ok(clearanceReportArg, "--clearance-report is required");
const clearanceReportFile = path.resolve(ROOT, clearanceReportArg);
assert.ok(clearanceReportFile.startsWith(`${ROOT}${path.sep}`));
const rampReport = JSON.parse(await readFile(clearanceReportFile, "utf8"));
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry,
  overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 });
const map = rampReport.maps.find((entry) => entry.slug === "fighting-spirit");
assert.equal(map.bindingHash, binding.bindingHash);
assert.equal(map.overlayHash, overlay.receipt.overlayHash);
const ramps = allRamps ? map.ramps : map.ramps.filter((entry) => (
  entry.accessPointId === "semantic:ramp_nw_south"));
assert.equal(ramps.length, allRamps ? 4 : 1);

const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
  root: sourceRoot });
// The production V3.1 factory is deliberately closed until ramp admission.
// Start from the same source binding's accepted V2 room state, then replace
// only the terrain rows/agreement with this V3.1 candidate. This is an
// isolated product-executor diagnostic, not a signed or published V3.1 Room.
const seed = createOfficialStandardRoomInitialStateAuthorityV1({
  dataset: source.dataset, snapshot: source.snapshot,
  serverSeatPlan: ["player1", "player2"].map((seatKey) => ({
    label: seatKey, seatKey, roleMode: "supervisor",
    principalType: "human" })),
  mapConfiguration: { seedId: binding.seedId, semanticTerrain: {
    binding: raw, bindingHash: binding.bindingHash,
    overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2 } },
  roomId: "ticket24-fighting-spirit-product-ramp-isolated",
});
const results = [];
for (const ramp of ramps) {
assert.equal(ramp.route?.rulesPlanPointDenominatorSupported, true);
assert.equal(ramp.route.groundBaseClearOfElevatedSurfaces, true);
const state = structuredClone(seed.state);
state.board.terrain = structuredClone(overlay.rows);
state.board.specialTerrainAgreement = structuredClone(overlay.agreement);
state.board.accessPoints = overlay.agreement.terrainEntries.flatMap((entry) => (
  entry.accessPoints.map((point) => ({ accessPointId: point.accessPointId,
    role: point.role, footprint: structuredClone(point.footprint),
    connects: [...point.connects], terrainId: entry.terrainId,
    trainingTruth: false }))));
// The accepted V2 factory is only an isolated fixture shell. Mark its
// same-source semantic certificate with the V3.1 candidate overlay for this
// product-executor probe; the modified freeze is not signed or publishable.
state.officialCompetitiveMapRoomFreeze.overlayReceipt =
  structuredClone(overlay.receipt);
state.phase = "movement";
state.stage = "movement";
state.activeSideKey = "player1";
state.phaseFirstActorByRound = { "1:movement": {
  round: 1, phase: "movement", markerHolderSideKey: "player1",
  chosenFirstActorSideKey: "player1" } };
const actor = state.pieces.find((piece) => piece.id === "player1-marine-1");
assert.ok(actor);
// A casualty-reduced one-model Marine is a valid selected-roster model/base,
// avoiding an invented automatic nine-model formation in this narrow probe.
actor.currentModels = 1;
actor.isOnField = true;
actor.isInReserves = false;
actor.activatedPhases = { movement: false, assault: false, combat: false };
actor.models.slice(1).forEach((model) => {
  model.isDestroyed = true;
  model.isOnField = false;
});
actor.destroyedModelIds = actor.models.slice(1).map((model) => model.id);
const leading = actor.models[0];
const routePath = reverseOnly
  ? [...ramp.route.proposedPath].reverse()
  : ramp.route.proposedPath;
const transitionIndex = reverseOnly
  ? routePath.length - 2 - ramp.route.transitionIndex
  : ramp.route.transitionIndex;
const start = routePath[0];
leading.xInches = start.xMilliInches / 1000;
leading.yInches = start.yMilliInches / 1000;
leading.elevation = start.elevation;
leading.supportTerrainIds = [];
leading.isOnField = true;
leading.isDestroyed = false;
const startSurface = deriveOfficialModelSurfacePlacementV2(state, {
  pieceId: actor.id, modelId: leading.id });
assert.equal(startSurface.elevation, start.elevation);
leading.supportTerrainIds = [...startSurface.supportTerrainIds];
leading.adjacentAccessPointIds = [...startSurface.adjacentAccessPointIds];

const legal = enumerateOfficialSelectedRosterSpatialActionsV1(state, {
  sideKey: "player1", includeDisabled: true });
const domain = legal.parameterDomains.find((entry) => (
  entry.pieceId === actor.id && entry.actionType === "move"));
const result = { schema: "ticket24_fighting_spirit_product_ramp_probe_v1",
  bindingHash: binding.bindingHash,
  overlayHash: overlay.receipt.overlayHash,
  rampId: ramp.accessPointId,
  direction: reverseOnly ? "high_to_ground" : "ground_to_high",
  actorUnitRecordKey: actor.officialUnitRecordKey,
  actorCurrentModels: actor.currentModels,
  domainAvailable: Boolean(domain),
  disabledReason: legal.candidates.find((entry) => (
    entry.pieceId === actor.id && entry.actionType === "move"))?.disabledReason
    || null,
  signedRoomCreated: false, productFactoryV3Accepted: false,
  providerCalls: 0, trainingTruth: false };
if (domain) {
  result.printedSpeedAllowanceInches = domain.constraints.speedAllowanceInches;
  try {
    const instantiated = instantiateOfficialSelectedRosterSpatialActionV1(
      state, domain, {
        leadingModelId: leading.id,
        path: routePath.slice(1).map((point) => ({
          ...point, supportTerrainIds: [], rotationDegrees: 0 })),
        placements: [],
        elevationTransitions: [{ segmentIndex: transitionIndex,
          accessPointId: ramp.accessPointId }],
      });
    result.status = "product_spatial_move_instantiated";
    result.planHash = instantiated.action.spatialPlan.spatialPlanHash;
    if (applyCheck) {
      const applied = applyOfficialSelectedRosterSpatialActionV1(state,
        instantiated.action);
      const surface = deriveOfficialModelSurfacePlacementV2(applied.state, {
        pieceId: actor.id, modelId: leading.id });
      result.applied = applied.ok;
      result.postElevation = surface.elevation;
      result.postSupportTerrainIds = [...surface.supportTerrainIds];
      result.postPosition = {
        xInches: applied.state.pieces.find((piece) => piece.id === actor.id)
          .models[0].xInches,
        yInches: applied.state.pieces.find((piece) => piece.id === actor.id)
          .models[0].yInches,
      };
      result.status = reverseOnly
        ? "product_spatial_move_applied_with_ground_surface"
        : "product_spatial_move_applied_with_high_surface";
    }
  } catch (error) {
    result.status = "product_spatial_move_rejected";
    result.error = String(error?.message || error);
  }
} else {
  result.status = "product_move_domain_unavailable";
}
results.push(result);
}
const report = allRamps ? {
  schema: "ticket24_fighting_spirit_shortest_product_ramps_v1",
  bindingHash: binding.bindingHash,
  overlayHash: overlay.receipt.overlayHash,
  rampCount: results.length,
  appliedCount: results.filter((entry) => (
    entry.status === (reverseOnly
      ? "product_spatial_move_applied_with_ground_surface"
      : "product_spatial_move_applied_with_high_surface"))).length,
  results, signedRoomCreated: false, providerCalls: 0,
  trainingTruth: false,
} : results[0];
await mkdir(outputDir, { recursive: true });
await writeFile(path.join(outputDir, "probe-report.json"),
  `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report));
for (const result of results) {
  assert.equal(result.status, applyCheck
    ? reverseOnly ? "product_spatial_move_applied_with_ground_surface"
      : "product_spatial_move_applied_with_high_surface"
    : "product_spatial_move_instantiated",
  "a terrain-only ramp witness must also pass the live product spatial path");
  if (applyCheck) {
    assert.equal(result.applied, true);
    assert.equal(result.postElevation, reverseOnly ? "ground" : "high");
  }
}
