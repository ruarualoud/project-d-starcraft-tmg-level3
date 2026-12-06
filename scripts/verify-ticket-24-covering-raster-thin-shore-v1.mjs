// Concrete Ohana sea_candidate_3 regression: a source triangle crosses a
// covering cell without touching its centre or any corner. No new Room or
// Provider is created. The endpoint probe is not a legal deployment history.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialMarineChargeFixtureV2 } from
  "./support/official-marine-charge-fixture-v2.mjs";
import { createOfficialTerrainLosDataBundleV1 } from
  "../packages/source-data/official-terrain-los-data-bundle-v1.mjs";
import { certifyOfficialSpecialTerrainPlanV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";

const root = process.cwd();
const before = process.argv.includes("--before");
const directory = path.join(root, "build", before
  ? "ticket-24-ohana-v19-thin-shore-red-v1"
  : "ticket-24-ohana-v20-covering-intersection-regression-v1");
mkdirSync(directory, { recursive: true });
const read = relative => JSON.parse(readFileSync(path.join(root, relative), "utf8"));
const save = (name, value) => writeFileSync(path.join(directory, name),
  JSON.stringify(value, null, 2));
const priorBinding = read("build/ticket-24-ohana-v19-northeast-shallows-source-v1/layer-b-binding.json");
const priorGeometry = read("build/ticket-24-ohana-v19-northeast-shallows-regression-v1/candidate-compiled-geometry.json");
const witness = { x: 35731, y: 15800 };
const nativeCentre = { x: 1230, y: 715 };
const at = { xMilliInches: Math.round(nativeCentre.x / 1254 * 36000),
  yMilliInches: Math.round((1 - nativeCentre.y / 1254) * 36000) };
function insideRing(point, ring) {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
    if ((ring[a].y > point.y) !== (ring[b].y > point.y)
      && point.x < (ring[b].x - ring[a].x) * (point.y - ring[a].y)
        / (ring[b].y - ring[a].y) + ring[a].x) inside = !inside;
  }
  return inside;
}
const source = priorBinding.regions.find(r => r.regionId === "sea_candidate_3");
assert.ok(insideRing({ x: witness.x / 36, y: witness.y / 36 }, source.geometry.rings[0]));
function covers(cell, point) {
  return point.x >= cell.minXMilliInches && point.x <= cell.maxXMilliInches
    && point.y >= cell.minYMilliInches && point.y <= cell.maxYMilliInches;
}
function owners(geometry, point) {
  return geometry.regions.filter(r => r.footprintCells.some(c => covers(c, point)))
    .map(r => ({ regionId: r.regionId, semanticClass: r.semanticClass }));
}
async function fullBaseProbe(binding, geometry) {
  const fixture = await createOfficialMarineChargeFixtureV2({
    root: path.resolve(root, "../.."), runtimeHash: "0".repeat(64) });
  const bundle = createOfficialTerrainLosDataBundleV1({ dataset: fixture.dataset });
  const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry,
    overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2 });
  const state = fixture.battleState({ activeSideKey: "player1", pieces: [{
    id: "thin-shore-probe", sideKey: "player1", positions: [{
      xInches: at.xMilliInches / 1000, yInches: at.yMilliInches / 1000 }],
  }] });
  state.phase = "movement";
  state.rulesProcedureMode = true;
  state.officialTerrainLosDataBundle = bundle;
  state.board.widthInches = binding.battlefield.widthInches;
  state.board.heightInches = binding.battlefield.heightInches;
  state.board.terrain = structuredClone(overlay.rows);
  state.board.specialTerrainAgreement = overlay.agreement;
  state.board.accessPoints = overlay.agreement.terrainEntries.flatMap(e =>
    e.accessPoints.map(p => ({ ...p, terrainId: e.terrainId })));
  const actor = state.pieces[0];
  const model = actor.models[0];
  const plan = { planId: "thin-shore-whole-32mm-endpoint", movementType: "move",
    leadingModelId: model.id, maxDistanceMilliInches: 7000,
    placements: [{ modelId: model.id, ...at, elevation: "ground", supportTerrainIds: [] }],
    path: [at, at], elevationTransitions: [], gapMouths: [], coherencyGapMouths: [] };
  try {
    const certificate = certifyOfficialSpecialTerrainPlanV1({ state, actor,
      procedureKind: "special_terrain_movement_check", plan, dataBundle: bundle });
    return { accepted: true, at, nativeCentre, model, certificate };
  } catch (error) {
    return { accepted: false, at, nativeCentre, model, error: error.message };
  }
}
if (before) {
  const probe = await fullBaseProbe(priorBinding, priorGeometry);
  save("official-full-base-before-repair.json", probe);
  const report = { bindingHash: priorBinding.bindingHash,
    geometryHash: priorGeometry.semanticRulesGeometryHash,
    sourcePointInside: true, witness, actualOwners: owners(priorGeometry, witness),
    endpointAccepted: probe.accepted, endpointError: probe.error ?? null,
    fullMapAcceptance: false, providerCalls: 0 };
  save("report.json", report);
  console.log(JSON.stringify(report));
  assert.ok(report.actualOwners.some(r => r.regionId === source.regionId),
    "COVERING_RASTER_OMITS_AUTHORED_THIN_SHORE");
} else {
  const baseline = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding: priorBinding });
  assert.deepEqual(baseline, priorGeometry, "Absent new policy must preserve entire legacy output");
  const raw = structuredClone(priorBinding);
  raw.schema = "starcraft_tmg_competitive_map_semantic_geometry_binding_v1";
  raw.review.coveringCellIntersectionPolicy = "positive_area_polygon_cell_v1";
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
  assert.equal(binding.geometryHash, priorBinding.geometryHash, "Source geometry must not change");
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  verifyOfficialCompetitiveMapSemanticRulesGeometryV1(geometry);
  save("candidate-binding.json", binding);
  save("candidate-compiled-geometry.json", geometry);
  assert.ok(owners(geometry, witness).some(r => r.regionId === source.regionId),
    "COVERING_RASTER_OMITS_AUTHORED_THIN_SHORE");
  const highs = g => g.regions.filter(r => r.semanticClass === "standable_high_ground");
  assert.deepEqual(highs(geometry), highs(priorGeometry), "Inscribed high surfaces and accesses remain exact");
  const cells = geometry.regions.flatMap(r => r.footprintCells.map(c => ({ r, c })));
  let pairCount = 0;
  for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) {
    const left = cells[a], right = cells[b];
    if (left.r.regionId === right.r.regionId
      || !(left.r.rulesClassification.blocksPlacement || right.r.rulesClassification.blocksPlacement)) continue;
    pairCount++;
    const overlap = Math.min(left.c.maxXMilliInches, right.c.maxXMilliInches)
      > Math.max(left.c.minXMilliInches, right.c.minXMilliInches)
      && Math.min(left.c.maxYMilliInches, right.c.maxYMilliInches)
      > Math.max(left.c.minYMilliInches, right.c.minYMilliInches);
    assert.equal(overlap, false, `Forbidden cell overlap:${left.r.regionId}/${right.r.regionId}`);
  }
  const probe = await fullBaseProbe(binding, geometry);
  save("official-full-base-after-repair.json", probe);
  assert.equal(probe.accepted, false, "Actual whole32mm endpoint must reject authored water");
  assert.match(probe.error, /GAP_PLACE_ENDPOINT_OVERLAP:.*sea_candidate_3/);
  const report = { checksPassed: 6, bindingHash: binding.bindingHash,
    geometryHash: geometry.semanticRulesGeometryHash, version: geometry.version,
    sourceRegions: binding.regions.length, sourceGeometryUnchanged: true,
    legacyEntireOutputEqual: true, highSurfacesAndAccessesEqual: true,
    witness, actualOwners: owners(geometry, witness), pairCount,
    forbiddenPositiveAreaOverlaps: 0, endpointAccepted: probe.accepted,
    endpointError: probe.error, fullMapAcceptance: false, providerCalls: 0 };
  save("report.json", report);
  console.log(JSON.stringify(report));
}
