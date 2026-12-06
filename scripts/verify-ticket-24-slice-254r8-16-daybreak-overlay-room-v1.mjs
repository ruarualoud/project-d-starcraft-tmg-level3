#!/usr/bin/env node

// The two Daybreak ramp sprites must remain bound to the same semantic
// geometry and survive a real Standard Room boot plus web/app projection.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { DAYBREAK_SEMANTIC_GEOMETRY_V3 as raw } from
  "../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-v3.mjs";
import { DAYBREAK_SEMANTIC_GEOMETRY_V4 as candidateV4 } from
  "../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-candidate-v4.mjs";
import { projectStarcraftTmgBattlefieldPresentationV1 } from
  "../packages/client-domain/battlefield-presentation-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { semanticReachabilityTerrainViewV1 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
if (process.argv.includes("--exact-terrain-only")) {
  const candidate = createOfficialCompetitiveMapSemanticGeometryBindingV1(
    candidateV4);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
    binding: candidate });
  const overlay = buildOfficialSemanticRoomTerrainOverlayV1({
    binding: candidate, geometry, overlayCompilerVersion: "exact_gate_cells_v2" });
  let checkedCells = 0;
  const cellsByGate = new Map();
  for (const piece of overlay.rows.filter((entry) => (
    entry.overlayRole === "ramp_gate"
      || entry.overlayRole === "ramp_gate_surface"))) {
    const region = geometry.regions.find((entry) => (
      entry.regionId === piece.semanticRegionId));
    assert.ok(region, piece.id);
    const footprint = piece.footprint;
    const cell = SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES;
    assert.ok(Number.isSafeInteger(footprint.minXMilliInches)
      && Number.isSafeInteger(footprint.maxXMilliInches)
      && Number.isSafeInteger(footprint.minYMilliInches)
      && Number.isSafeInteger(footprint.maxYMilliInches), piece.id);
    for (let x = footprint.minXMilliInches;
      x < footprint.maxXMilliInches; x += cell) {
      for (let y = footprint.minYMilliInches;
        y < footprint.maxYMilliInches; y += cell) {
        checkedCells += 1;
        const gateId = piece.id.split(":surface-")[0];
        const gateCells = cellsByGate.get(gateId) || new Set();
        assert.ok(!gateCells.has(`${x}:${y}`),
          `${piece.id}: duplicate gate cell ${x},${y}`);
        gateCells.add(`${x}:${y}`);
        cellsByGate.set(gateId, gateCells);
        assert.ok(region.footprintCells.some((entry) => (
          x >= entry.minXMilliInches && x + cell <= entry.maxXMilliInches
          && y >= entry.minYMilliInches && y + cell <= entry.maxYMilliInches)),
        `${piece.id}: rule cell ${x},${y} escapes source high ground`);
      }
    }
  }
  assert.ok(checkedCells > 0, "exact gate test must inspect terrain cells");
  assert.equal(overlay.gateIndex.length, 12);
  assert.equal(new Set(overlay.gateIndex.map((gate) => (
    gate.accessPointId))).size, 12);
  for (const gate of overlay.gateIndex) {
    assert.equal(cellsByGate.get(gate.gatePieceId)?.size,
      gate.assignedCellCount, gate.gatePieceId);
    const sourceAccess = geometry.regions.find((region) => (
      region.regionId === gate.regionId))?.accessPoints.find((access) => (
      access.accessPointId === gate.accessPointId));
    assert.equal(gate.gateWidthMilliInches,
      sourceAccess?.gateWidthMilliInches,
      `${gate.gatePieceId}: authored access width must survive gate partition`);
  }
  // A marker on the west platform's raster seam previously widened a
  // nonrectangular surface into a 4.25in bounding box containing void cells.
  const auditView = semanticReachabilityTerrainViewV1(geometry,
    [{ number: 1, coordinate: { x: 7.5, y: 22.5 } }], 4.25,
    { exactMarkerSupport: true });
  let checkedSupportCells = 0;
  for (const piece of auditView.pieces.filter((entry) => (
    entry.standableHorizontalSurface))) {
    const regionId = piece.terrainPieceId.split(":")[0];
    const region = geometry.regions.find((entry) => entry.regionId === regionId);
    assert.ok(region, piece.terrainPieceId);
    const f = piece.footprint;
    for (let x = Math.round(f.xMin * 1000); x < Math.round(f.xMax * 1000);
      x += SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES) {
      for (let y = Math.round(f.yMin * 1000); y < Math.round(f.yMax * 1000);
        y += SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES) {
        checkedSupportCells += 1;
        assert.ok(region.footprintCells.some((entry) => (
          x >= entry.minXMilliInches
          && x + SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES
            <= entry.maxXMilliInches
          && y >= entry.minYMilliInches
          && y + SEMANTIC_RULES_CELL_RESOLUTION_MILLI_INCHES
            <= entry.maxYMilliInches)),
        `${piece.terrainPieceId}: audit support cell ${x},${y} escapes high ground`);
      }
    }
  }
  assert.ok(checkedSupportCells > 0);
  console.log(JSON.stringify({ result: "DAYBREAK_EXACT_GATE_CELLS_OK",
    gateCount: overlay.gateIndex.length, checkedCells,
    checkedSupportCells, providerCalls: 0 }));
  process.exit(0);
}
const SOURCE_ROOT = process.argv[2];
assert.ok(SOURCE_ROOT, "pass the local frozen source root");
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
assert.equal(binding.art.overlays?.length, 2);
assert.equal(binding.art.overlays[0].flipX, undefined);
assert.equal(binding.art.overlays[1].flipX, true);
for (const asset of [binding.art, ...binding.art.overlays]) {
  const bytes = readFileSync(path.join(ROOT, asset.assetPath.slice(1)));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256,
    `${asset.assetPath}: frozen visual asset changed`);
}
const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
  root: SOURCE_ROOT });
const factory = createOfficialStandardRoomInitialStateAuthorityV1({
  dataset: source.dataset, snapshot: source.snapshot,
  roomId: "ticket24-r8-16-daybreak-overlay-room",
  serverSeatPlan: ["player1", "player2"].map((sideKey) => ({
    label: `${sideKey}Supervisor`, seatKey: sideKey,
    roleMode: "supervisor", principalType: "human" })),
  mapConfiguration: { seedId: raw.seedId,
    semanticTerrain: { binding: raw, bindingHash: binding.bindingHash } },
});
const state = factory.state;
const freeze = state.officialCompetitiveMapRoomFreeze;
const manifest = state.board.battlefieldMapManifest;
assert.equal(freeze.semanticBindingHash, binding.bindingHash);
assert.equal(manifest.mapRoomFreezeHash, freeze.roomFreezeHash);
assert.equal(manifest.mapArtAssetPath, binding.art.assetPath);
assert.deepEqual(manifest.mapArtOverlays, binding.art.overlays);
const scene = projectStarcraftTmgBattlefieldPresentationV1({
  roomProjection: { room: { roomId: factory.roomId }, state },
});
assert.equal(scene.board.mapArtAssetPath, binding.art.assetPath);
assert.deepEqual(scene.board.mapArtOverlays, binding.art.overlays);
console.log(JSON.stringify({ result: "DAYBREAK_OVERLAY_ROOM_OK",
  mapSeedId: raw.seedId, semanticBindingHash: binding.bindingHash,
  roomFreezeHash: freeze.roomFreezeHash, manifestHash: manifest.manifestHash,
  overlayIds: binding.art.overlays.map((entry) => entry.overlayId),
  mirroredOverlayId: binding.art.overlays[1].overlayId,
  markerCount: state.officialMissionMarkerPlacement.missionMarkers.length,
  providerCalls: 0 }));
