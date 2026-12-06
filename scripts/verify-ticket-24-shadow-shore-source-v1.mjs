// Concrete native water-source red was saved by the two-point V20 probe.
// Consume that evidence, never repeat its kernel calls or old passed gates.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { auditSemanticGeometryClassSeparationV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialMarineChargeFixtureV2 } from "./support/official-marine-charge-fixture-v2.mjs";
import { createOfficialTerrainLosDataBundleV1 } from
  "../packages/source-data/official-terrain-los-data-bundle-v1.mjs";
import { certifyOfficialSpecialTerrainPlanV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
const root = process.cwd();
const sourceFile = process.argv[2]
  || "build/ticket-24-ohana-v21-shadow-shore-source-v2/layer-b-binding.json";
const dir = process.argv[3] || "build/ticket-24-ohana-v21-shadow-shore-regression-v2";
assert.ok([sourceFile, dir].every(p => path.resolve(p).startsWith(path.join(root, "build") + path.sep)));
mkdirSync(dir, { recursive: true });
const read = file => JSON.parse(readFileSync(file, "utf8"));
const save = (name, value) => writeFileSync(`${dir}/${name}`, JSON.stringify(value, null, 2));
const binding = read(sourceFile);
const prior = read("build/ticket-24-ohana-v20-covering-intersection-source-v1/layer-b-binding.json");
const old = read("build/ticket-24-ohana-v20-covering-intersection-source-v1/candidate-compiled-geometry.json");
const red = read("build/ticket-24-ohana-v20-shadow-coast-source-diagnostic-v1/source-missing-red-report.json");
assert.equal(red.bindingHash, prior.bindingHash);
assert.equal(red.rows.find(r => r.id === "southeast_cliff_foot_water").accepted, true);
assert.equal(red.rows.find(r => r.id === "west_shadow_water").accepted, false);
let report = { bindingHash: binding.bindingHash, fullMapAcceptance: false, providerCalls: 0 };
try {
  const separation = auditSemanticGeometryClassSeparationV1(binding);
  report.sourceSeparation = separation;
  assert.equal(separation.overlapFree, true);
  const changedSourceIds = ["sea_west_mid_shadow_bay", "sea_candidate_8"];
  for (const region of prior.regions.filter(r => !changedSourceIds.includes(r.regionId))) {
    assert.deepEqual(binding.regions.find(r => r.regionId === region.regionId), region);
  }
  report.oldSourceObjectsUnchanged = prior.regions.length - changedSourceIds.length;
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  save("candidate-compiled-geometry.json", geometry);
  const highs = g => g.regions.filter(r => r.semanticClass === "standable_high_ground");
  assert.deepEqual(highs(geometry), highs(old));
  const changed = geometry.regions.filter(r => JSON.stringify(r)
    !== JSON.stringify(old.regions.find(p => p.regionId === r.regionId))).map(r => r.regionId);
  const cells = geometry.regions.flatMap(r => r.footprintCells.map(c => ({ r, c })));
  let pairs = 0;
  for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) {
    const x = cells[a], y = cells[b];
    if (x.r.regionId === y.r.regionId
      || !(changed.includes(x.r.regionId) || changed.includes(y.r.regionId))
      || !(x.r.rulesClassification.blocksPlacement || y.r.rulesClassification.blocksPlacement)) continue;
    pairs++;
    assert.equal(Math.min(x.c.maxXMilliInches, y.c.maxXMilliInches)
      > Math.max(x.c.minXMilliInches, y.c.minXMilliInches)
      && Math.min(x.c.maxYMilliInches, y.c.maxYMilliInches)
      > Math.max(x.c.minYMilliInches, y.c.minYMilliInches), false,
    `${x.r.regionId}/${y.r.regionId}`);
  }
  const fixture = await createOfficialMarineChargeFixtureV2({
    root: path.resolve(root, "../.."), runtimeHash: "0".repeat(64) });
  const bundle = createOfficialTerrainLosDataBundleV1({ dataset: fixture.dataset });
  const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry,
    overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2 });
  const at = { xMilliInches: Math.round(1165 / 1254 * 36000),
    yMilliInches: Math.round((1 - 1210 / 1254) * 36000) };
  const state = fixture.battleState({ activeSideKey: "player1", pieces: [{
    id: "southeast_cliff_foot_water", sideKey: "player1", positions: [{
      xInches: at.xMilliInches / 1000, yInches: at.yMilliInches / 1000 }],
  }] });
  state.phase = "movement";
  state.rulesProcedureMode = true;
  state.officialTerrainLosDataBundle = bundle;
  Object.assign(state.board, { widthInches: 36, heightInches: 36,
    terrain: structuredClone(overlay.rows), specialTerrainAgreement: overlay.agreement,
    accessPoints: overlay.agreement.terrainEntries.flatMap(e =>
      e.accessPoints.map(p => ({ ...p, terrainId: e.terrainId }))) });
  const actor = state.pieces[0], model = actor.models[0];
  const plan = { planId: "southeast_cliff_foot_water-endpoint", movementType: "move",
    leadingModelId: model.id, maxDistanceMilliInches: 7000,
    placements: [{ modelId: model.id, ...at, elevation: "ground", supportTerrainIds: [] }],
    path: [at, at], elevationTransitions: [], gapMouths: [], coherencyGapMouths: [] };
  let verdict;
  try {
    const certificate = certifyOfficialSpecialTerrainPlanV1({ state, actor,
      procedureKind: "special_terrain_movement_check", plan, dataBundle: bundle });
    verdict = { accepted: true, certificate };
  } catch (error) { verdict = { accepted: false, error: error.message }; }
  save("official-full-base-after-repair.json", { at, model, ...verdict });
  assert.equal(verdict.accepted, false);
  assert.match(verdict.error, /GAP_PLACE_ENDPOINT_OVERLAP:.*sea_candidate_8/);
  report = { ...report, checksPassed: 4, sourceRegions: binding.regions.length,
    actualGeometryHash: geometry.semanticRulesGeometryHash,
    highAndAccessObjectsEqual: true, changedActualRegionIds: changed,
    changedActualCellPairs: pairs, forbiddenOverlap: 0,
    endpointAccepted: false, endpointError: verdict.error,
    westernAlreadyBlockedEndpointNotRequeried: true };
} catch (error) { report.error = error.message; process.exitCode = 1; }
save("report.json", report);
console.log(JSON.stringify(report));
