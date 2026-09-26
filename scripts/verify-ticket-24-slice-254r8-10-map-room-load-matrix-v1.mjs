#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-10 — twenty-map same-route load matrix.
 *
 * For every registered classic map (committed acceptance registry, 20/20):
 *   1. load the registered semantic binding (highest version in its corpus),
 *      pinned to the registry bindingHash;
 *   2. compile the semantic rules geometry and build the SAME Room terrain
 *      overlay as the R8-9 Lost Temple gate (same module, same contract);
 *   3. kernel context acceptance: the real special-terrain kernel verifies
 *      the whole overlay board (agreement + every piece) through one
 *      certified open-ground movement plan on a fixture shell whose board
 *      layers are the overlay (kernel context reads only state.board);
 *   4. the room factory's map-dependent route segment, with the exact
 *      functions and shared inputs the Standard-2000 factory uses:
 *      compileOfficialCompetitiveMapTwoLayerV1 ->
 *      certifyAndFreezeOfficialCompetitiveMapForRoomV1 ->
 *      verifyOfficialCompetitiveMapRoomFreezeV1.
 *      The map-independent remainder of the factory boot (gameplay bundles,
 *      roster/draft agreements, ~80s) is identical across maps and already
 *      proven once by the R8-9 Lost Temple full boot; this equivalence is
 *      recorded explicitly. Non-Standard scales are classified
 *      room_scale_not_bootable_via_standard_factory (existing mainline
 *      boundary, not a defect of this slice).
 *
 * Per-map status + failure classification + timings are written to
 * build/ticket-24-slice-254r8-10-map-room-load-matrix-v1/matrix-report.json.
 * 0 Provider calls, no network, no credentials, no mainline/Rules edits,
 * trainingTruth false.
 */

import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { createOfficialCompetitiveMapSeedCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-seed-catalogue-v1.mjs";
import { compileOfficialCompetitiveMapTwoLayerV1,
  certifyAndFreezeOfficialCompetitiveMapForRoomV1,
  verifyOfficialCompetitiveMapRoomFreezeV1 } from
  "../packages/product-composition/official-competitive-map-two-layer-compiler-v1.mjs";
import { completeOfficialRoomDraftV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { createOfficialMissionDeploymentDraftDataBundleV1 } from
  "../packages/source-data/official-mission-deployment-draft-data-bundle-v1.mjs";
import { createOfficialDeploymentGeometryDataBundleV1 } from
  "../packages/source-data/official-deployment-geometry-data-bundle-v1.mjs";
import { createOfficialDeploymentGeometryBindingV1 } from
  "../packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import { createOfficialBalancedTerrainRulesDataBundleV1 } from
  "../packages/source-data/official-balanced-terrain-rules-data-bundle-v1.mjs";
import { createOfficialTerrainLosDataBundleV1 } from
  "../packages/source-data/official-terrain-los-data-bundle-v1.mjs";
import { certifyOfficialSpecialTerrainPlanV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
import { createOfficialMarineChargeFixtureV2 } from
  "./support/official-marine-charge-fixture-v2.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";
import { buildSemanticRoomTerrainOverlayV1 } from
  "./support/ticket-24-slice-254r8-9-semantic-room-overlay-v1.mjs";
import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIRS = { poc: "content/competitive-map-semantic-geometry/r8-poc",
  "r8-4": "content/competitive-map-semantic-geometry/r8-maps" };
const OUT_DIR = path.join(ROOT, "build/ticket-24-slice-254r8-10-map-room-load-matrix-v1");
const REPORT_PATH = path.join(OUT_DIR, "matrix-report.json");
const HOLD_POSITION = "faction_cards:mission_hold_position";
const GAUNTLET = "faction_cards:2NdngLtIeZAprsWr25hM";

const startedAt = Date.now();
const elapsed = () => Date.now() - startedAt;

function bindingModulePath(corpus, slug) {
  const dir = path.join(ROOT, CONTENT_DIRS[corpus]);
  const files = new Map();
  for (const file of readdirSync(dir)) {
    const match = file.match(/^(.*)-semantic-geometry-v(\d+)\.mjs$/u);
    if (!match || match[1] !== slug) continue;
    const prior = files.get(slug);
    if (!prior || Number(match[2]) > prior.version) {
      files.set(slug, { file, version: Number(match[2]) });
    }
  }
  const entry = files.get(slug);
  if (!entry) throw new Error(`no semantic geometry module for ${slug}`);
  return path.join(dir, entry.file);
}

async function loadBinding(corpus, slug) {
  const module_ = await import(bindingModulePath(corpus, slug));
  const constName = Object.keys(module_).find((key) => (
    /_SEMANTIC_GEOMETRY_V\d+$/u.test(key)));
  return createOfficialCompetitiveMapSemanticGeometryBindingV1(module_[constName]);
}

function overlayProbeCert(fixture, terrainBundle, overlay) {
  const rects = overlay.rows.filter((row) => row.terrainKind !== "grass")
    .map((row) => row.footprint);
  const clear = (x, y) => {
    let best = Infinity;
    for (const rect of rects) {
      const cx = Math.max(rect.minXMilliInches, Math.min(x, rect.maxXMilliInches));
      const cy = Math.max(rect.minYMilliInches, Math.min(y, rect.maxYMilliInches));
      best = Math.min(best, Math.hypot(cx - x, cy - y));
    }
    return best;
  };
  let start = null;
  for (let x = 2000; x <= 52000 && !start; x += 250) {
    for (let y = 2000; y <= 34000; y += 250) {
      if (clear(x, y) >= 1200 && clear(x + 1500, y) >= 1200) {
        start = { x, y }; break;
      }
    }
  }
  if (!start) return { ok: false, code: "MATRIX_OPEN_GROUND_POINT_NOT_FOUND" };
  const state = fixture.battleState({ activeSideKey: "player1", pieces: [
    { id: "p1-actor", sideKey: "player1",
      positions: [{ xInches: start.x / 1000, yInches: start.y / 1000 }] },
  ] });
  state.phase = "movement";
  state.rulesProcedureMode = true;
  state.officialTerrainLosDataBundle = terrainBundle;
  state.board.terrain = structuredClone(overlay.rows);
  state.board.specialTerrainAgreement = overlay.agreement;
  const model = state.pieces[0].models[0];
  model.elevation = "ground"; model.supportTerrainIds = [];
  const plan = { planId: "matrix-open-ground-move", movementType: "move",
    leadingModelId: model.id, maxDistanceMilliInches: 4000,
    placements: [{ modelId: model.id, xMilliInches: start.x + 1500,
      yMilliInches: start.y, elevation: "ground", supportTerrainIds: [] }],
    path: [
      { xMilliInches: start.x, yMilliInches: start.y, elevation: "ground" },
      { xMilliInches: start.x + 1500, yMilliInches: start.y,
        elevation: "ground" },
    ], elevationTransitions: [], gapMouths: [], coherencyGapMouths: [] };
  try {
    const cert = certifyOfficialSpecialTerrainPlanV1({ state,
      actor: state.pieces[0], plan,
      procedureKind: "special_terrain_movement_check", dataBundle: terrainBundle });
    return { ok: true, planHash: cert.planHash,
      terrainInteractions: cert.result.terrainInteractions.length,
      openGroundPoint: start };
  } catch (error) {
    return { ok: false, code: String(error?.message || error).split(":")[0],
      detail: String(error?.message || error) };
  }
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const registry = R8_MAP_ACCEPTANCE_STATUS_V1;
  const slugs = Object.keys(registry).sort();
  console.log(`matrix over ${slugs.length} registered maps`);

  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: ROOT });
  console.log(`source lock loaded (+${elapsed()}ms)`);
  const adapterCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();
  const seedCatalogue = createOfficialCompetitiveMapSeedCatalogueV1();
  // Shared map-independent factory inputs, built exactly as the factory does.
  const draftBundle = createOfficialMissionDeploymentDraftDataBundleV1({
    dataset: source.dataset });
  const draft = completeOfficialRoomDraftV1(draftBundle, HOLD_POSITION, GAUNTLET);
  const geometryBundle = createOfficialDeploymentGeometryDataBundleV1({
    dataset: source.dataset, missionDeploymentDraftDataBundle: draftBundle });
  const geometryBinding = createOfficialDeploymentGeometryBindingV1({
    deploymentGeometryDataBundle: geometryBundle,
    missionDeploymentDraftDataBundle: draftBundle,
    missionDeploymentDraftState: draft });
  const balancedTerrainRulesDataBundle =
    createOfficialBalancedTerrainRulesDataBundleV1({
      dataset: source.dataset, deploymentGeometryDataBundle: geometryBundle });
  console.log(`shared factory inputs built (+${elapsed()}ms)`);
  const fixture = await createOfficialMarineChargeFixtureV2({ root: ROOT,
    runtimeHash: "0".repeat(64) });
  const terrainBundle = createOfficialTerrainLosDataBundleV1({
    dataset: fixture.dataset });

  const maps = [];
  for (const slug of slugs) {
    const entry = registry[slug];
    const row = { slug, seedId: entry.seedId, corpus: entry.corpus,
      registryStatus: entry.status, bindingHash: entry.bindingHash,
      startedAtMs: elapsed() };
    const seedEntry = seedCatalogue.seeds.find((seed) => (
      seed.seedId === entry.seedId));
    row.recommendedEngagementScale = seedEntry?.recommendedEngagementScale || null;
    try {
      const binding = await loadBinding(entry.corpus, slug);
      if (binding.bindingHash !== entry.bindingHash) {
        row.status = "binding_hash_mismatch";
        row.detail = `loaded ${binding.bindingHash}`;
        maps.push(row); console.log(`!! [${slug}] ${row.status}`); continue;
      }
      const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
        binding });
      row.semanticRulesGeometryHash = geometry.semanticRulesGeometryHash;
      // Direct 9.3 fairness check (Standard-scale maps only): no Hold
      // Position mission marker on an impassable semantic cell. The marker
      // targets come from the official STANDARD deployment geometry binding
      // (54x36, 5 markers); non-Standard scales use different boards/marker
      // sets, so the comparison is not evaluable through this route and is
      // recorded as such rather than faked.
      if (row.recommendedEngagementScale === "Standard") {
        const impassableCells = geometry.regions.filter((region) => (
          region.rulesClassification.terrainKind === "impassable"
        )).flatMap((region) => region.footprintCells);
        const markers = geometryBinding.markerTargets || [];
        row.markersOnImpassable = markers.filter((marker) => {
          const x = Math.round(marker.coordinate.x * 1000);
          const y = Math.round(marker.coordinate.y * 1000);
          return impassableCells.some((cell) => (
            x >= cell.minXMilliInches && x <= cell.maxXMilliInches
              && y >= cell.minYMilliInches && y <= cell.maxYMilliInches));
        }).map((marker) => marker.number);
      } else {
        row.markersOnImpassable = null;
        row.marker93Note = "not_evaluated_non_standard_scale";
      }
      try {
        const overlay = buildSemanticRoomTerrainOverlayV1({ binding, geometry });
        row.overlay = { overlayHash: overlay.receipt.overlayHash,
          pieceCounts: overlay.receipt.pieceCounts,
          boardTerrainPieceCount: overlay.rows.length,
          accessPointCount: overlay.gateIndex.length };
        row.kernelContext = overlayProbeCert(fixture, terrainBundle, overlay);
      } catch (error) {
        row.overlay = { ok: false,
          code: String(error?.message || error).split(":")[0],
          detail: String(error?.message || error) };
      }
      // Factory map-route segment (same functions/inputs as the factory).
      const compilation = compileOfficialCompetitiveMapTwoLayerV1({
        adapterCatalogue, seedId: entry.seedId,
        elementSelections: [], passageSelections: [] });
      row.compilationHash = compilation.compilationHash;
      row.engagementScale = compilation.engagementScale;
      row.roomCertificationEligible = compilation.roomCertificationEligible;
      try {
        const freeze = certifyAndFreezeOfficialCompetitiveMapForRoomV1({
          adapterCatalogue, compilation,
          roomId: `ticket24-r8-10-matrix-${slug}`,
          deploymentGeometryBinding: geometryBinding,
          deploymentGeometryDataBundle: geometryBundle,
          balancedTerrainRulesDataBundle });
        verifyOfficialCompetitiveMapRoomFreezeV1(freeze, {
          deploymentGeometryBinding: geometryBinding,
          balancedTerrainRulesDataBundle });
        row.roomFreeze = { ok: true, roomFreezeHash: freeze.roomFreezeHash,
          setupPlanPieces: freeze.setupPlan?.pieces?.length ?? null };
      } catch (error) {
        row.roomFreeze = { ok: false,
          code: String(error?.message || error).split(":")[0],
          detail: String(error?.message || error) };
      }
      // Classification.
      const overlayOk = Boolean(row.overlay?.overlayHash)
        && row.kernelContext?.ok === true;
      const freezeOk = row.roomFreeze?.ok === true;
      row.marker93Clear = row.markersOnImpassable === null
        ? null : row.markersOnImpassable.length === 0;
      if (overlayOk && freezeOk) row.status = "same_route_loadable";
      else if (!freezeOk && compilation.engagementScale !== "Standard") {
        row.status = "room_scale_not_bootable_via_standard_factory";
      } else if (!overlayOk) row.status = "overlay_or_kernel_failed";
      else row.status = "room_freeze_failed";
    } catch (error) {
      row.status = "binding_or_compile_failed";
      row.code = String(error?.message || error).split(":")[0];
      row.detail = String(error?.message || error);
    }
    row.elapsedMs = elapsed() - row.startedAtMs;
    maps.push(row);
    console.log(`ok [${slug}] ${row.status} `
      + `scale=${row.recommendedEngagementScale} `
      + `pieces=${row.overlay?.boardTerrainPieceCount ?? "-"} `
      + `freeze=${row.roomFreeze?.ok ?? "-"} `
      + `marker93=${row.marker93Clear === null ? "n/a(non-standard)"
        : row.marker93Clear === false ? row.markersOnImpassable.join(",") : "clear"} `
      + `(+${row.elapsedMs}ms)`);
  }

  const counts = maps.reduce((acc, row) => {
    acc[row.status] = (acc[row.status] || 0) + 1; return acc; }, {});
  const report = {
    schema: "starcraft_tmg_ticket_24_r8_10_map_room_load_matrix_v1",
    version: "1.0.0", generatedAt: "2026-09-26",
    equivalenceNote: "Steps 1-4 run the exact map-dependent route of the Standard-2000 room factory (two-layer compile -> room freeze certify -> freeze verify) with the factory's own shared inputs, plus the R8-9 overlay build and real-kernel context acceptance. The map-independent remainder of the factory boot is identical across maps and proven by the R8-9 Lost Temple full boot (B check). same_route_loadable therefore means: this map boots through the same route the Lost Temple real-room gate exercised end to end.",
    statusCounts: counts, maps, timings: { totalMs: elapsed() },
    providerCalls: 0, trainingTruth: false,
  };
  report.reportHash = createHash("sha256")
    .update(JSON.stringify({ ...report, reportHash: undefined })).digest("hex");
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`\nstatus counts: ${JSON.stringify(counts)}`);
  console.log(`report: ${path.relative(ROOT, REPORT_PATH)}`);
  console.log(`reportHash ${report.reportHash}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
