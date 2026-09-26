#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-12 / S2 — six Skirmish-scale classic maps: formal
 * acceptance through the semantic-terrain room route (real Room/Rules/Agent).
 *
 * Corrected certification contract (user ruling 2026-09-26): the legacy
 * "every one of the five current chassis enters both sides" matrix is a
 * per-chassis DIAGNOSTIC (recorded honestly, Medium), NOT a hard gate. Hard
 * gates per map:
 *   1. REAL Skirmish-500 room factory boot via `mapConfiguration.semanticTerrain`
 *      (the R8-12 S1 wiring): semantic room freeze — official agreement,
 *      seam-packed height ledger, fail-closed mission marker placement,
 *      embedded official_task_geometry reachability audit (ramp portals),
 *      semantic terrain certificate (policy v2);
 *   2. freeze schema/hashes, manifest binding, all 3 official CHAR PLAINS
 *      markers placed at their official coordinates with no impassable
 *      overlap (zero coordinate migration by construction);
 *   3. policy v2 hard legs true (every side enterable by at least one
 *      current base; every required target reachable by at least one current
 *      base; opposing sides connected by at least one current base); the
 *      five-chassis matrix and strict universal connectivity are recorded
 *      as diagnostics, never forced;
 *   4. SELECTED-ROSTER chassis (measured from the booted roster room, not
 *      assumed): every roster base enters both sides and reaches every
 *      required target (Size 4.6 passage + legal entry/markers);
 *   5. real special-terrain kernel context acceptance on the booted state
 *      (one certified open-ground move verifies EVERY piece + agreement);
 *   6. room persistence (throwaway sqlite) + real Agent room-backed spatial
 *      query;
 *   7. executor closed loop (openPending -> enumerate -> instantiate ->
 *      apply) ground->high ramp climb (maps without ramps record
 *      skipped_no_ramp honestly);
 *   8. base-aware topology fairness signature: 0 asymmetric hard failures;
 *   9. named screenshots (desktop overlay / boundaries-off / 390px overlay)
 *      with bindingHash parity between UI and Rules sides.
 *
 * Regression control: a default Skirmish-500 boot WITHOUT mapConfiguration
 * reproduces the S1-pinned default-path receiptHash prefix 55d2e5136e4f…
 * (the default factory path is byte-identical).
 *
 * Blue Storm pins quarterProbeSnapLimitInches 4.5 (S1 dry-run measurement:
 * its space void legitimately swallows the nominal SE/NW quarter points —
 * measured snaps 4.00in / 3.35in, bounded under the 6in hard ceiling; snaps
 * are recorded in quarterProbeAdjustments; official marker/entry audits
 * unaffected).
 *
 * Old two-layer freeze failure codes (R8-10 matrix) are carried into the
 * freeze as supersededTwoLayerFreezeCode — recorded, never hidden.
 * 0 Provider calls, no network, no credentials, trainingTruth false.
 */

import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { hashStarcraftTmgContract } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createStarcraftTmgAuthoritativeEngine } from
  "../packages/authoritative-engine/transition-v1.mjs";
import { createStarcraftTmgRefereeCrypto } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createOfficialCurrentProductMatchRuntimeV1 } from
  "../packages/product-composition/official-current-product-match-runtime-v1.mjs";
import { createOfficialSkirmish500RoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-skirmish-500-room-factory-v1.mjs";
import { createStarcraftTmgRoomRuntime } from
  "../packages/room-runtime/in-memory-room-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { createStarcraftTmgRoomBackedSpatialRulesQueryAdapterV1 } from
  "../packages/online-agent-session/room-backed-spatial-rules-query-adapter-v1.mjs";
import { STARCRAFT_TMG_RELATIONSHIP_QUERY_KIND } from
  "../packages/online-agent-session/tactical-relationship-graph-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  snapSemanticMapPreviewCoordinateV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { certifyOfficialSpecialTerrainPlanV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
import { openOfficialSpecialTerrainRulesPendingV1,
  enumerateOfficialSpecialTerrainRulesV1,
  instantiateOfficialSpecialTerrainRulesV1,
  applyOfficialSpecialTerrainRulesV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-executor-v1.mjs";
import { OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_SCHEMA,
  buildOfficialSemanticRoomTerrainOverlayV1 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialMarineChargeFixtureV2 } from
  "./support/official-marine-charge-fixture-v2.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";
import { evaluateBaseAwareTopology } from
  "./support/ticket-24-slice-254r8-2-base-topology-v1.mjs";

import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const BUILD_ROOT = path.join(ROOT,
  "build/ticket-24-slice-254r8-12-skirmish-semantic-room-acceptance-v1");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "acceptance-report.json");
const MATRIX_REPORT = path.join(ROOT,
  "build/ticket-24-slice-254r8-10-map-room-load-matrix-v1/matrix-report.json");
const DEFAULT_ROUTE_RECEIPT_PIN = "55d2e5136e4f";
// Per-map bounded quarter-probe snap limits (S1 dry-run measurements; hard
// ceiling 6in; default remains the 3in access distance).
const QUARTER_PROBE_SNAP_LIMIT_BY_SLUG = { "blue-storm": 4.5 };

const timings = [];
const startedAt = Date.now();
const mark = (label) => timings.push({ label, atMs: Date.now() - startedAt });
const checks = [];
async function check(id, fn) {
  const detail = await fn();
  checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id} (+${Date.now() - startedAt}ms)`);
  return detail;
}

function bindingModulePath(corpus, slug) {
  const dir = path.join(ROOT, corpus === "poc"
    ? "content/competitive-map-semantic-geometry/r8-poc"
    : "content/competitive-map-semantic-geometry/r8-maps");
  let best = null;
  for (const file of readdirSync(dir)) {
    const match = file.match(/^(.*)-semantic-geometry-v(\d+)\.mjs$/u);
    if (!match || match[1] !== slug) continue;
    if (!best || Number(match[2]) > best.version) {
      best = { file, version: Number(match[2]) };
    }
  }
  if (!best) throw new Error(`no semantic geometry module for ${slug}`);
  return path.join(dir, best.file);
}

const mm = (inches) => Math.round(Number(inches) * 1000);
const P = (x, y, elevation) => ({ xMilliInches: x, yMilliInches: y, elevation });

function clearanceTo(rects, xMilli, yMilli) {
  let best = Infinity;
  for (const rect of rects) {
    const cx = Math.max(rect.minXMilliInches, Math.min(xMilli, rect.maxXMilliInches));
    const cy = Math.max(rect.minYMilliInches, Math.min(yMilli, rect.maxYMilliInches));
    const d = Math.hypot(cx - xMilli, cy - yMilli);
    if (d < best) best = d;
  }
  return best;
}

function movePlan(actor, planId, path, transitions = []) {
  const model = actor.models[0];
  const last = path[path.length - 1];
  let length = 0;
  for (let i = 1; i < path.length; i += 1) {
    length += Math.hypot(path[i].xMilliInches - path[i - 1].xMilliInches,
      path[i].yMilliInches - path[i - 1].yMilliInches);
  }
  return { planId, movementType: "move", leadingModelId: model.id,
    maxDistanceMilliInches: Math.ceil(length) + 10,
    placements: [{ modelId: model.id, xMilliInches: last.xMilliInches,
      yMilliInches: last.yMilliInches, elevation: last.elevation,
      supportTerrainIds: [] }],
    path, elevationTransitions: transitions, gapMouths: [], coherencyGapMouths: [] };
}

function rosterBaseIds(bootedState) {
  const ids = new Set();
  for (const piece of bootedState.pieces || []) {
    const widthMm = Number(piece.baseWidthMm ?? piece.baseMm ?? 32);
    const depthMm = Number(piece.baseDepthMm ?? piece.baseMm ?? widthMm);
    if (Math.abs(widthMm - depthMm) < 0.01) {
      ids.add(`round_${Math.round(widthMm)}mm`);
    } else {
      ids.add(`rectangle_${Math.round(widthMm)}x${Math.round(depthMm)}mm`);
    }
  }
  return [...ids].sort();
}

// ── browser harness (same approach as the R8-11 gate) ─────────────────────

async function buildHarness(requireExpo, mapEntries) {
  const esbuild = requireExpo("esbuild");
  await mkdir(path.join(BUILD_ROOT, "harness"), { recursive: true });
  const entryFile = path.join(BUILD_ROOT, "harness", "entry.tsx");
  const modulePath = (relative) => JSON.stringify(path.join(ROOT, relative));
  const imports = mapEntries.map((entry, index) =>
    `import * as map${index} from ${modulePath(entry.moduleRel)};`).join("\n");
  const cases = mapEntries.map((entry, index) =>
    `  ${JSON.stringify(entry.slug)}: { module: map${index}, slug: ${JSON.stringify(entry.slug)} },`).join("\n");
  await writeFile(entryFile, `
import React from "react";
import { createRoot } from "react-dom/client";
import { createOfficialCompetitiveMapTerrainLibraryV1 } from ${modulePath("packages/product-composition/official-competitive-map-terrain-library-v1.mjs")};
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from ${modulePath("packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs")};
import { SemanticMapTerrainLayer } from ${modulePath("apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx")};
${imports}
const MAPS = {
${cases}
};
const params = new URLSearchParams(window.location.search);
const entry = MAPS[params.get("map")] || MAPS[${JSON.stringify(mapEntries[0].slug)}];
const variant = params.get("variant") || "rules";
const constName = Object.keys(entry.module).find((key) => /_SEMANTIC_GEOMETRY_V\\d+$/.test(key));
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(entry.module[constName]);
const library = createOfficialCompetitiveMapTerrainLibraryV1();
window.__bindingHash = binding.bindingHash;
window.__bindingRegionCount = binding.regions.length;
createRoot(document.getElementById("root")).render(
  React.createElement(SemanticMapTerrainLayer, {
    binding, library, lang: "zh",
    initialBoundariesVisible: variant !== "art",
    artSource: { uri: binding.art.assetPath } }));
`);
  await esbuild.build({
    entryPoints: [entryFile], bundle: true, format: "iife", platform: "browser",
    jsx: "transform",
    outfile: path.join(BUILD_ROOT, "harness", "bundle.js"),
    plugins: [{
      name: "react-native-web-alias",
      setup(build) {
        build.onResolve({ filter: /^react-native$/ }, () => ({
          path: path.join(EXPO_DIR,
            "node_modules/react-native-web/dist/index.js") }));
        build.onResolve({ filter: /fabric\// }, (args) => (
          args.importer.includes("react-native-svg")
            ? { path: args.path, namespace: "flow-stub" }
            : null));
        build.onResolve({ filter: /^react-native\/Libraries\// }, () => ({
          path: "rn-libraries-flow", namespace: "flow-stub" }));
        build.onLoad({ filter: /.*/, namespace: "flow-stub" }, () => ({
          contents: "const p = new Proxy(function(){}, { get: (t, k) => (k === '__esModule' ? false : p), apply: () => p }); module.exports = p;",
          loader: "js",
        }));
      },
    }],
    resolveExtensions: [".web.tsx", ".web.ts", ".web.jsx", ".web.js",
      ".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"],
    nodePaths: [path.join(EXPO_DIR, "node_modules")],
    define: { "process.env.NODE_ENV": '"production"', __DEV__: "false" },
    loader: { ".png": "dataurl" },
    logLevel: "silent",
  });
}

async function startServer() {
  const html = "<!doctype html><html><head><meta charset=\"utf-8\">"
    + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
    + "<style>html,body,#root{margin:0;min-height:100%;background:#020617}</style>"
    + "</head><body><div id=\"root\"></div>"
    + "<script src=\"/bundle.js\"></script></body></html>";
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://fixture.local");
      if (url.pathname === "/bundle.js") {
        response.writeHead(200, { "content-type": "text/javascript; charset=utf-8" });
        response.end(await readFile(path.join(BUILD_ROOT, "harness", "bundle.js")));
        return;
      }
      if (url.pathname.startsWith("/assets/")) {
        const filename = path.resolve(ROOT,
          decodeURIComponent(url.pathname).replace(/^\/+/u, ""));
        if (filename.startsWith(ROOT) && existsSync(filename)
          && (await stat(filename)).isFile()) {
          const body = await readFile(filename);
          response.writeHead(200, { "content-type": "image/png",
            "content-length": String(body.byteLength) });
          response.end(body);
          return;
        }
      }
      response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      response.end(html);
    } catch (error) {
      response.writeHead(500); response.end(String(error));
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

function resolveChromiumExecutable() {
  const cacheRoot = path.join(os.homedir(), "Library/Caches/ms-playwright");
  const candidates = [];
  if (existsSync(cacheRoot)) {
    for (const entry of readdirSync(cacheRoot, { withFileTypes: true })) {
      if (!entry.name.startsWith("chromium_headless_shell-")) continue;
      const base = path.join(cacheRoot, entry.name);
      for (const sub of readdirSync(base, { withFileTypes: true })) {
        const candidate = path.join(base, sub.name, "chrome-headless-shell");
        if (existsSync(candidate)) candidates.push(candidate);
      }
    }
  }
  candidates.sort().reverse();
  if (candidates.length) return candidates[0];
  const systemChrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  return existsSync(systemChrome) ? systemChrome : null;
}

// ── per-map pipeline ──────────────────────────────────────────────────────

async function main() {
  await mkdir(EVIDENCE_ROOT, { recursive: true });
  const registry = R8_MAP_ACCEPTANCE_STATUS_V1;
  const matrix = JSON.parse(readFileSync(MATRIX_REPORT, "utf8"));
  const oldRouteCodeBySeed = Object.fromEntries(matrix.maps
    .filter((entry) => entry.roomFreeze?.ok === false)
    .map((entry) => [entry.seedId, entry.roomFreeze.code]));

  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: ROOT });
  mark("source-lock-load");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: ROOT,
    runtimeHash: "0".repeat(64) });
  const adapterCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();
  const serverSeatPlan = ["player1", "player2"].map((sideKey) => ({
    label: `${sideKey}Supervisor`, seatKey: sideKey, roleMode: "supervisor",
    principalType: "human" }));

  const seedScale = new Map((await import(path.join(ROOT,
    "packages/product-composition/official-competitive-map-seed-catalogue-v1.mjs")))
    .createOfficialCompetitiveMapSeedCatalogueV1().seeds.map((entry) => (
    [entry.seedId, entry.recommendedEngagementScale])));
  const mapEntries = Object.entries(registry).sort()
    .filter(([, entry]) => seedScale.get(entry.seedId) === "Skirmish")
    .map(([slug, entry]) => ({ slug, ...entry,
      moduleRel: path.relative(ROOT, bindingModulePath(entry.corpus, slug)) }));
  assert.equal(mapEntries.length, 6, "six Skirmish maps");

  // Regression control: the default Skirmish-500 boot (no mapConfiguration)
  // reproduces the S1-pinned default-path receiptHash.
  let rosterBases;
  {
    const control = createOfficialSkirmish500RoomInitialStateAuthorityV1({
      dataset: source.dataset, snapshot: source.snapshot });
    assert.ok(control.receiptHash.startsWith(DEFAULT_ROUTE_RECEIPT_PIN),
      `default-route receiptHash drifted: ${control.receiptHash}`);
    rosterBases = rosterBaseIds(control.state);
    assert.ok(rosterBases.length > 0, "selected roster chassis measured");
    mark("control-default-route");
    await check("control-default-route-receipt-pinned", async () => ({
      receiptHash: control.receiptHash,
      pin: `${DEFAULT_ROUTE_RECEIPT_PIN}…`,
      rosterBases,
      note: "default Skirmish-500 boot without mapConfiguration reproduces "
        + "the S1-pinned receiptHash — the default factory path is unchanged",
    }));
  }

  const mapResults = [];
  for (const mapEntry of mapEntries) {
    const { slug, seedId } = mapEntry;
    const t0 = Date.now();
    const module_ = await import(path.join(ROOT, mapEntry.moduleRel));
    const constName = Object.keys(module_).find((key) => (
      /_SEMANTIC_GEOMETRY_V\d+$/u.test(key)));
    const rawBinding = module_[constName];
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
      rawBinding);
    assert.equal(binding.bindingHash, mapEntry.bindingHash,
      `${slug}: binding pinned to registry`);
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
      binding });
    const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding,
      geometry });

    // 1-2. Real factory boot through the semantic route.
    const snapLimit = QUARTER_PROBE_SNAP_LIMIT_BY_SLUG[slug];
    const factory = createOfficialSkirmish500RoomInitialStateAuthorityV1({
      dataset: source.dataset, snapshot: source.snapshot,
      mapConfiguration: { seedId, semanticTerrain: {
        binding: rawBinding, bindingHash: mapEntry.bindingHash,
        ...(snapLimit !== undefined
          ? { quarterProbeSnapLimitInches: snapLimit } : {}) },
        supersededTwoLayerFreezeCode: oldRouteCodeBySeed[seedId] || null },
      roomId: `ticket24-r8-12-${slug}` });
    const state = factory.state;
    const freeze = state.officialCompetitiveMapRoomFreeze;
    assert.equal(freeze.schema, OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_SCHEMA);
    assert.equal(freeze.overlayReceipt.overlayHash, overlay.receipt.overlayHash);
    assert.equal(state.board.battlefieldMapManifest.mapRoomFreezeHash,
      freeze.roomFreezeHash);
    assert.equal(state.board.terrain.length, overlay.rows.length);
    const markers = state.officialMissionMarkerPlacement.missionMarkers;
    assert.equal(markers.length, 3, `${slug}: three official CHAR PLAINS markers`);
    assert.ok(markers.every((marker) => marker.placementStatus === "placed"
      && marker.impassableOverlap === false),
      `${slug}: every marker placed legally`);
    // 3. Corrected policy v2 hard legs; five-chassis matrix is diagnostic.
    const policy = freeze.semanticTerrainCertificate.previewCertificationPolicy;
    assert.equal(policy.policyId, "semantic_map_preview_certification_v2");
    assert.equal(policy.everySideEnterableByAtLeastOneCurrentBase, true);
    assert.equal(policy.everyRequiredTargetReachableByAtLeastOneCurrentBase,
      true);
    assert.equal(policy.opposingSidesConnectedByAtLeastOneCurrentBase, true);
    assert.equal(typeof policy.everyBaseEntersBothSides, "boolean",
      `${slug}: five-chassis matrix recorded as diagnostic`);
    // 4. Selected-roster chassis: legal entry both sides + every required
    // target reachable (Size 4.6 passage + mission markers).
    const audit = freeze.semanticTerrainCertificate.spatialReachabilityAudit;
    const rosterChassis = rosterBases.map((baseId) => {
      const base = audit.baseProfileAudits.find((entry) => (
        entry.baseId === baseId));
      assert.ok(base, `${slug}: roster chassis ${baseId} in audit denominator`);
      return { baseId, allSidesCanEnter: base.allSidesCanEnter,
        allRequiredTargetsReachable: base.allRequiredTargetsReachable };
    });
    for (const entry of rosterChassis) {
      assert.equal(entry.allSidesCanEnter, true,
        `${slug}: roster chassis ${entry.baseId} enters both sides`);
      assert.equal(entry.allRequiredTargetsReachable, true,
        `${slug}: roster chassis ${entry.baseId} reaches every target`);
    }
    mark(`${slug}-boot`);

    // 5. Kernel context acceptance on the REAL booted state (36x36 board).
    const nonGrassRects = state.board.terrain.filter((row) => (
      row.terrainKind !== "grass")).map((row) => row.footprint);
    let openStart = null;
    for (let x = 2000; x <= 34000 && !openStart; x += 250) {
      for (let y = 2000; y <= 34000; y += 250) {
        if (clearanceTo(nonGrassRects, x, y) >= 1200
          && clearanceTo(nonGrassRects, x + 1500, y) >= 1200) {
          openStart = { x, y }; break;
        }
      }
    }
    assert.ok(openStart, `${slug}: open-ground probe point found`);
    const probeState = structuredClone(state);
    const actorShell = fixture.battleState({ activeSideKey: "player1",
      pieces: [{ id: "p1-actor", sideKey: "player1", positions: [{
        xInches: openStart.x / 1000, yInches: openStart.y / 1000 }] }] });
    const actor = actorShell.pieces[0];
    actor.models[0].elevation = "ground";
    actor.models[0].supportTerrainIds = [];
    probeState.pieces = [actor];
    probeState.phase = "movement";
    probeState.rulesProcedureMode = true;
    probeState.officialDevelopmentTrancheSourceLockAudit =
      fixture.sourceLockAudit;
    const kernelCert = certifyOfficialSpecialTerrainPlanV1({
      state: probeState, actor, procedureKind: "special_terrain_movement_check",
      plan: movePlan(actor, `${slug}-open-ground`, [
        P(openStart.x, openStart.y, "ground"),
        P(openStart.x + 1500, openStart.y, "ground")]),
      dataBundle: state.officialTerrainLosDataBundle });
    assert.equal(kernelCert.result.terrainInteractions.length,
      state.board.terrain.length);

    // 7. Executor closed loop: ground -> high ramp climb (maps with ramps).
    // Probe algorithm ported from the proven R8-11 ramp-probe repair gate:
    // accessPointFootprint inches -> milli exactly ONCE (the naive probe's
    // double-conversion put every landing outside the battlefield),
    // clearance-sorted start-point search around the compiled approach
    // origin, then a landing angle x depth fan; only kernel-certified plans
    // are accepted and each is APPLIED through the real executor.
    let rampProbe = { status: "skipped_no_ramp" };
    const gates = overlay.gateIndex;
    const gateAttempts = [];
    if (gates.length > 0) {
      const nonGrass = overlay.rows.filter((row) => (
        row.terrainKind !== "grass")).map((row) => row.footprint);
      const startClearance = (x, y) => {
        let best = Infinity;
        for (const rect of nonGrass) {
          const cx = Math.max(rect.minXMilliInches,
            Math.min(x, rect.maxXMilliInches));
          const cy = Math.max(rect.minYMilliInches,
            Math.min(y, rect.maxYMilliInches));
          best = Math.min(best, Math.hypot(cx - x, cy - y));
        }
        return best;
      };
      // A player may climb ANY certified ramp: iterate the compiled gates
      // and accept the first kernel-certified, executor-applied climb.
      for (const gate of gates) {
      if (rampProbe.status === "applied") break;
      const approach = gate.groundApproachPath.map((point) => ({
        x: mm(point.x), y: mm(point.y) }));
      const regionCells = geometry.regions.find((region) => (
        region.regionId === gate.regionId)).footprintCells;
      const centroid = {
        x: regionCells.reduce((total, cell) => total
          + (cell.minXMilliInches + cell.maxXMilliInches) / 2, 0)
          / regionCells.length,
        y: regionCells.reduce((total, cell) => total
          + (cell.minYMilliInches + cell.maxYMilliInches) / 2, 0)
          / regionCells.length };
      const apFoot = gate.accessPointFootprint;
      const apCenter = { x: mm((apFoot.xMin + apFoot.xMax) / 2),
        y: mm((apFoot.yMin + apFoot.yMax) / 2) };
      const base = { x: centroid.x - apCenter.x, y: centroid.y - apCenter.y };
      const baseLen = Math.hypot(base.x, base.y) || 1;
      const startCandidates = [];
      for (const dy of [0, 500, -500, 1000, -1000]) {
        for (const dx of [0, 500, -500, 1000, -1000]) {
          const candidate = { x: approach[0].x + dx, y: approach[0].y + dy };
          const clearance = startClearance(candidate.x, candidate.y);
          if (clearance >= 700 && candidate.x >= 1000
            && candidate.x <= 35000 && candidate.y >= 1000
            && candidate.y <= 35000) {
            startCandidates.push({ ...candidate, clearance });
          }
        }
      }
      startCandidates.sort((left, right) => right.clearance - left.clearance
        || left.x - right.x || left.y - right.y);
      const attempts = [];
      const approachLast = approach[approach.length - 1];
      // Bounded fan (kernel certify on authored-cell boards is expensive):
      // top-6 clearance starts x 5 angles x 3 depths per gate, all gates.
      for (const start of startCandidates.slice(0, 6)) {
        if (rampProbe.status === "applied") break;
        for (const angleDeg of [0, 30, -30, 60, -60]) {
          if (rampProbe.status === "applied") break;
          const rad = angleDeg * Math.PI / 180;
          const unit = { x: (base.x * Math.cos(rad) - base.y * Math.sin(rad))
              / baseLen,
            y: (base.x * Math.sin(rad) + base.y * Math.cos(rad)) / baseLen };
          for (const depthMilli of [750, 1500, 3000]) {
            const landing = { x: Math.round(apCenter.x + unit.x * depthMilli),
              y: Math.round(apCenter.y + unit.y * depthMilli) };
            const climbState = structuredClone(state);
            const climbShell = fixture.battleState({ activeSideKey: "player1",
              pieces: [{ id: "p1-climber", sideKey: "player1", positions: [{
                xInches: start.x / 1000, yInches: start.y / 1000 }] }] });
            const climber = climbShell.pieces[0];
            climber.models[0].elevation = "ground";
            climber.models[0].supportTerrainIds = [];
            climbState.pieces = [climber];
            climbState.phase = "movement";
            climbState.rulesProcedureMode = true;
            climbState.officialDevelopmentTrancheSourceLockAudit =
              fixture.sourceLockAudit;
            const climbPath = [P(start.x, start.y, "ground"),
              ...approach.slice(1).map((point) => P(point.x, point.y, "ground")),
              P(apCenter.x, apCenter.y, "high"),
              P(landing.x, landing.y, "high")];
            const climbPlan = movePlan(climber, `${slug}-ramp-climb`, climbPath,
              [{ segmentIndex: climbPath.length - 3,
                accessPointId: gate.accessPointId }]);
            try {
              const certified = certifyOfficialSpecialTerrainPlanV1({
                state: climbState, actor: climber,
                procedureKind: "special_terrain_movement_check",
                plan: climbPlan,
                dataBundle: state.officialTerrainLosDataBundle });
              assert.ok(certified.result.accessPointUses.some((entry) => (
                entry.accessPointId === gate.accessPointId)),
                "climb uses the target access point");
              const opened = openOfficialSpecialTerrainRulesPendingV1(
                climbState, {
                  procedureKind: "special_terrain_movement_check",
                  sideKey: "player1", actorUnitId: "p1-climber",
                  candidatePlansComplete: true, rulesDenominatorComplete: true,
                  candidatePlans: [climbPlan] });
              const { parameterDomains } =
                enumerateOfficialSpecialTerrainRulesV1(opened.state, {});
              assert.equal(parameterDomains.length, 1);
              const { action } = instantiateOfficialSpecialTerrainRulesV1(
                opened.state, parameterDomains[0],
                { choiceId: parameterDomains[0].constraints.choices[0]
                  .choiceId });
              const applied = applyOfficialSpecialTerrainRulesV1(opened.state,
                action);
              assert.equal(applied.ok, true);
              const model = applied.state.pieces[0].models[0];
              assert.equal(model.elevation, "high");
              rampProbe = { status: "applied",
                accessPointId: gate.accessPointId, regionId: gate.regionId,
                start: { x: start.x, y: start.y }, angleDeg,
                landingDepthMilliInches: depthMilli,
                attemptsBeforeSuccess: attempts.length,
                planHash: opened.pending.choices[0].planHash,
                appliedTo: { xInches: model.xInches, yInches: model.yInches,
                  elevation: model.elevation } };
              break;
            } catch (error) {
              attempts.push({ start: { x: start.x, y: start.y }, angleDeg,
                depthMilliInches: depthMilli,
                code: String(error?.message || error).split(":").slice(0, 2)
                  .join(":") });
            }
          }
        }
      }
      if (rampProbe.status !== "applied") {
        gateAttempts.push({ accessPointId: gate.accessPointId,
          attemptCount: attempts.length,
          firstCodes: attempts.slice(0, 4).map((entry) => entry.code) });
      }
      }
      if (rampProbe.status !== "applied") {
        rampProbe = { status: "failed", gateAttempts };
      }
      assert.equal(rampProbe.status, "applied",
        `${slug}: no legal ramp climb found through any certified gate — `
          + `genuine rules/map defect: ${JSON.stringify(gateAttempts)}`);
    }

    // 6. Persistence + Agent room-backed query.
    let clockTick = 0;
    const clockBase = Date.parse("2026-09-26T00:00:00Z");
    const now = () => new Date(clockBase + (clockTick++ * 1000)).toISOString();
    const keyPair = generateKeyPairSync("ed25519");
    const refereeCrypto = createStarcraftTmgRefereeCrypto({
      privateKey: keyPair.privateKey.export({ type: "pkcs8", format: "pem" })
        .toString(),
      publicKey: keyPair.publicKey.export({ type: "spki", format: "pem" })
        .toString(),
      hmacSecret: randomBytes(32).toString("base64url"),
      keyId: `ticket24-r8-12-${slug}-referee`,
      trustLevel: "development_ephemeral_pilot" });
    const rulesRuntime = createOfficialCurrentProductMatchRuntimeV1({
      dataset: source.dataset, state: structuredClone(state) });
    const authorityEngine = createStarcraftTmgAuthoritativeEngine({
      rulesRuntime, now, refereeCrypto });
    const privatePayloadCodec = createStarcraftTmgPrivatePayloadCodec({
      key: randomBytes(32).toString("base64"),
      keyId: `ticket24-r8-12-${slug}-store`,
      trustLevel: "development_ephemeral_pilot" });
    const dbPath = path.join(BUILD_ROOT, `room-${slug}.sqlite`);
    rmSync(dbPath, { force: true });
    const roomStore = createSqliteStarcraftTmgRoomStore({
      filename: dbPath, privatePayloadCodec, now });
    const roomRuntime = createStarcraftTmgRoomRuntime({
      authorityEngine, roomStore, now, checkpointInterval: 16 });
    const authority = Object.freeze({
      schema: "starcraft_tmg_r8_12_semantic_acceptance_authority_v1",
      version: "1.0.0", source: "server_factory",
      setupId: state.setupId || "official-skirmish-500-hold-char-plains-v1",
      state, dataVersion: factory.dataVersion,
      dependencies: structuredClone(factory.dependencies),
      compositionEvidence: structuredClone(factory.compositionEvidence),
      trainingTruth: false });
    const authorityFrozen = Object.freeze({ ...authority,
      receiptHash: hashStarcraftTmgContract(authority) });
    const roomId = `ticket24-r8-12-${slug}`;
    const created = await roomRuntime.createRoom({ roomId,
      title: `R8-12 semantic acceptance ${slug}`,
      gameId: "starcraft-tmg",
      surfaceMode: "deterministic_product_preflight",
      initialStateAuthority: authorityFrozen, serverSeatPlan });
    assert.ok(created.ok !== false, `${slug}: room created`);
    const aggregate = await roomStore.loadRoom(roomId);
    assert.equal(aggregate.envelope.state.board.specialTerrainAgreement
      .agreementHash, state.board.specialTerrainAgreement.agreementHash,
      `${slug}: persisted room carries the semantic agreement`);
    assert.equal(aggregate.envelope.state.board.terrain.length,
      state.board.terrain.length);
    const adapter = createStarcraftTmgRoomBackedSpatialRulesQueryAdapterV1({
      roomStore, rulesRuntime, seatKey: "player1" });
    const queryResult = await adapter.query({
      authority: { seatKey: "player1", roomId,
        matchBindingHash: aggregate.envelope.matchBindingHash,
        stateHash: aggregate.envelope.stateHash,
        stateRevision: aggregate.stateRevision,
        legalSpaceHash: aggregate.envelope.lastLegalSpaceHash
          || aggregate.envelope.stateHash },
      queryKind: STARCRAFT_TMG_RELATIONSHIP_QUERY_KIND, arguments: {} });
    assert.equal(queryResult.ok, true, `${slug}: agent query`);

    // 8. Fairness signature.
    const adapterEntry = adapterCatalogue.adapters.find((entry) => (
      entry.seedId === seedId));
    const snap = (centre, openRadiusInches = 0) =>
      snapSemanticMapPreviewCoordinateV1(geometry, centre,
        { openRadiusInches }).coordinate;
    const anchors = Object.fromEntries(adapterEntry.zones.filter((entry) => (
      entry.role === "deployment")).map((entry) => [entry.zoneId,
      snap(entry.centre, 1)]));
    const targets = adapterEntry.zones.filter((entry) => (
      ["control", "contest"].includes(entry.role))).map((entry) => ({
      targetId: `topology-zone-${entry.zoneId}`, coordinate: snap(entry.centre),
      accessDistanceInches: 3 }));
    const topology = evaluateBaseAwareTopology(geometry, { anchors, targets });
    const fair = topology.fairnessSignature;
    assert.equal(fair.asymmetricAccessHardFailures.length, 0,
      `${slug}: no asymmetric access hard failures`);

    mapResults.push({ slug, seedId,
      bindingHash: binding.bindingHash,
      overlayHash: overlay.receipt.overlayHash,
      roomFreezeHash: freeze.roomFreezeHash,
      terrainPieces: state.board.terrain.length,
      markersPlaced: markers.length,
      markerElevations: Object.fromEntries(markers.map((marker) => [
        marker.number, marker.elevation])),
      policy: { policyId: policy.policyId,
        everySideEnterableByAtLeastOneCurrentBase:
          policy.everySideEnterableByAtLeastOneCurrentBase,
        everyTargetReachableByAtLeastOneBase:
          policy.everyRequiredTargetReachableByAtLeastOneCurrentBase,
        opposingSidesConnectedByAtLeastOneBase:
          policy.opposingSidesConnectedByAtLeastOneCurrentBase,
        fiveChassisEntryMatrixDiagnostic: policy.everyBaseEntersBothSides,
        strictUniversalConnectivity:
          policy.strictUniversalConnectivityForEveryCurrentBase },
      rosterChassis,
      chassisConnectedBaseIds: policy.opposingSidesConnectedBaseIds,
      quarterProbeSnapLimitInches: snapLimit ?? null,
      quarterProbeAdjustments: freeze.quarterProbeAdjustments,
      markerSupportMerges: freeze.markerSupportMergesInAuditView,
      elevationPortalCount: freeze.elevationPortalCount,
      kernelContextPlanHash: kernelCert.planHash,
      rampProbe,
      agentQueryOk: true,
      fairnessHardFails: fair.asymmetricAccessHardFailures.length,
      fairnessAdvisoryOut: Object.entries(fair.advisoryEvaluation)
        .filter(([, ok]) => !ok).map(([key]) => key),
      supersededTwoLayerFreezeCode: freeze.supersededTwoLayerFreezeCode,
      oldRouteStatus: matrix.maps.find((entry) => entry.seedId === seedId)
        ?.status || null,
      elapsedMs: Date.now() - t0 });
    await check(`map-${slug}-room-rules-agent-accepted`, async () => ({
      roomFreezeHash: freeze.roomFreezeHash.slice(0, 16),
      terrainPieces: state.board.terrain.length,
      rampProbe: rampProbe.status,
      fiveChassisEntryMatrixDiagnostic: policy.everyBaseEntersBothSides,
      elapsedMs: Date.now() - t0 }));
    mark(`${slug}-done`);
  }

  // 9. Screenshots per map.
  const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
  const { chromium } = requireExpo("playwright");
  await buildHarness(requireExpo, mapEntries);
  const { server, origin } = await startServer();
  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({ headless: true,
    ...(executablePath ? { executablePath } : {}) });
  const browserErrors = [];
  const screenshots = [];
  try {
    for (const mapEntry of mapEntries) {
      const bindingHash = mapResults.find((entry) => (
        entry.slug === mapEntry.slug)).bindingHash;
      for (const viewport of [
        { id: "desktop", width: 1500, height: 1050 },
        { id: "narrow-390", width: 390, height: 844, isMobile: true,
          hasTouch: true },
      ]) {
        const page = await browser.newPage({ viewport: {
          width: viewport.width, height: viewport.height },
          ...(viewport.isMobile ? { isMobile: true, hasTouch: true } : {}) });
        page.on("pageerror", (error) => browserErrors.push(String(error)));
        page.on("console", (message) => {
          if (message.type() === "error") browserErrors.push(message.text());
        });
        await page.goto(`${origin}/?map=${mapEntry.slug}&variant=rules`,
          { waitUntil: "networkidle", timeout: 60_000 });
        await page.waitForFunction(
          () => window.__bindingRegionCount > 0
            && document.querySelectorAll("svg path, svg polyline").length > 0,
          { timeout: 60_000 });
        const uiHash = await page.evaluate(() => window.__bindingHash);
        assert.equal(uiHash, bindingHash,
          `${mapEntry.slug}: UI renders the certified bindingHash`);
        const glyphs = await page.evaluate(
          () => document.querySelectorAll("svg path, svg polyline").length);
        assert.ok(glyphs > 0);
        if (viewport.id === "narrow-390") {
          const overflow = await page.evaluate(() => (
            document.documentElement.scrollWidth - window.innerWidth));
          assert.ok(overflow <= 1, `${mapEntry.slug} 390px overflow ${overflow}`);
        }
        const shot = path.join(EVIDENCE_ROOT,
          `${mapEntry.slug}-${viewport.id}-semantic-overlay.png`);
        await page.screenshot({ path: shot });
        screenshots.push(path.basename(shot));
        if (viewport.id === "desktop") {
          await page.locator('[data-testid="semantic-boundaries-toggle"]')
            .click();
          const shotArt = path.join(EVIDENCE_ROOT,
            `${mapEntry.slug}-desktop-boundaries-off.png`);
          await page.screenshot({ path: shotArt });
          screenshots.push(path.basename(shotArt));
        }
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(browserErrors, [], browserErrors.join(" | "));
  mark("screenshots");
  await check("screenshots-all-maps-binding-parity", async () => ({
    count: screenshots.length, files: screenshots }));

  const report = {
    gate: "ticket-24-slice-254r8-12-skirmish-semantic-room-acceptance",
    generatedAt: "2026-09-26",
    contractCorrection: "user ruling 2026-09-26: five-chassis entry matrix "
      + "is diagnostic (Medium); hard gates are Size 4.6 passage for the "
      + "selected roster's real bases, their legal entry + mission marker "
      + "access, and fairness; universal chassis connectivity not required",
    skirmishMapCount: mapEntries.length,
    checks, checkCount: checks.length, timings,
    regressionControl: `default Skirmish-500 boot receiptHash pinned to `
      + `${DEFAULT_ROUTE_RECEIPT_PIN}…`,
    maps: mapResults, screenshots,
    browserErrorCount: browserErrors.length,
    runtimePixelInferenceUsed: false, providerCalls: 0, trainingTruth: false,
  };
  report.reportHash = createHash("sha256")
    .update(JSON.stringify({ ...report, reportHash: undefined })).digest("hex");
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`\nPASS ${checks.length}/${checks.length} checks, `
    + `${mapResults.length} maps, ${screenshots.length} screenshots`);
  console.log(`report: ${path.relative(ROOT, REPORT_PATH)}`);
  console.log(`reportHash ${report.reportHash}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
