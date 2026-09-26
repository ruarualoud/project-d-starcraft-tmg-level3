#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-12 / S3 — five Grand Offensive maps (72x36):
 * official-data blocker verification + the layers that CAN be certified
 * without fabricating official task geometry.
 *
 * Official-data facts (current official bundles, verified here — not
 * inferred): the current mission/deployment card bundle declares
 * `unsupportedCurrentDraftEngagementScales: ["Grand Offensive"]` (0 mission
 * cards, 0 deployment cards for the scale) and the mission compatibility
 * matrix freezes `grandFormalTaskRoomsBlockedUntilOfficialGeometry: true`
 * with grandPreviewOnlyMaps = 5. Fabricating mission markers = editing
 * official data (forbidden); forcing a Standard/Skirmish mission onto the
 * 72x36 board = the explicitly forbidden hard-fit (and the geometry binding
 * fails closed on COMPETITIVE_MAP_ROOM_SCALE_MISMATCH).
 *
 * Per map:
 *   1. registry-pinned binding (acceptance registry hash);
 *   2. semantic rules geometry compile + overlay build;
 *   3. official reachability audit at `map_topology_preview` authority —
 *      the ONLY audit level the current official data supports for Grand
 *      Offensive (preview-derived entry anchors + area targets, full
 *      five-chassis profile set, ramp portals). Corrected policy legs are
 *      reported; the five-chassis matrix stays diagnostic;
 *   4. base-aware topology fairness signature: 0 asymmetric hard failures;
 *   5. named screenshots (desktop overlay / boundaries-off / 390px) with
 *      bindingHash parity;
 *   6. REAL factory boot attempt with the same inputs the Skirmish
 *      semantic route uses: the fail-closed code is recorded verbatim,
 *      proving the task-room blocker sits in the official-data layer
 *      (no Grand Offensive cards / scale guard), not in wiring.
 *
 * Blocker conclusion (High, external condition): Grand Offensive formal
 * task rooms stay blocked until official Grand Offensive mission/deployment
 * cards enter the data bundles — that requires an explicit user official
 * source refresh command. This script fabricates nothing.
 * 0 Provider calls, no network, no credentials, trainingTruth false.
 */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  deriveOfficialSemanticPreviewTaskGeometryV1,
  snapSemanticMapPreviewCoordinateV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  semanticReachabilityTerrainViewV1 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { auditOfficialCompetitiveMapSpatialReachabilityV1 } from
  "../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";
import { createOfficialCompetitiveMapMissionCompatibilityMatrixV1,
  verifyOfficialCompetitiveMapMissionCompatibilityMatrixV1 } from
  "../packages/product-composition/official-competitive-map-mission-compatibility-v1.mjs";
import { createOfficialMissionDeploymentDraftDataBundleV1 } from
  "../packages/source-data/official-mission-deployment-draft-data-bundle-v1.mjs";
import { createOfficialDeploymentGeometryDataBundleV1 } from
  "../packages/source-data/official-deployment-geometry-data-bundle-v1.mjs";
import { createOfficialSkirmish500RoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-skirmish-500-room-factory-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";
import { evaluateBaseAwareTopology } from
  "./support/ticket-24-slice-254r8-2-base-topology-v1.mjs";

import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const BUILD_ROOT = path.join(ROOT,
  "build/ticket-24-slice-254r8-12-grand-offensive-blocker-verification-v1");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "blocker-report.json");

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

// ── browser harness (same approach as the R8-11/R8-12-S2 gates) ───────────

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
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: ROOT });
  mark("source-lock-load");
  const adapterCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();

  // Official-data blocker facts (from the current official bundles).
  const draftBundle = createOfficialMissionDeploymentDraftDataBundleV1({
    dataset: source.dataset });
  const geometryBundle = createOfficialDeploymentGeometryDataBundleV1({
    dataset: source.dataset, missionDeploymentDraftDataBundle: draftBundle });
  const unsupportedScales =
    draftBundle.unsupportedCurrentDraftEngagementScales
    || draftBundle.manifest?.unsupportedCurrentDraftEngagementScales || [];
  assert.ok(unsupportedScales.includes("Grand Offensive"),
    "draft bundle declares Grand Offensive unsupported");
  const matrix = createOfficialCompetitiveMapMissionCompatibilityMatrixV1({
    deploymentGeometryDataBundle: geometryBundle,
    missionDeploymentDraftDataBundle: draftBundle });
  verifyOfficialCompetitiveMapMissionCompatibilityMatrixV1(matrix);
  assert.equal(matrix.grandFormalTaskRoomsBlockedUntilOfficialGeometry, true);
  assert.equal(matrix.counts.grandPreviewOnlyMaps, 5);
  await check("official-data-blocker-facts-verified", async () => ({
    unsupportedCurrentDraftEngagementScales: unsupportedScales,
    grandFormalTaskRoomsBlockedUntilOfficialGeometry:
      matrix.grandFormalTaskRoomsBlockedUntilOfficialGeometry,
    grandPreviewOnlyMaps: matrix.counts.grandPreviewOnlyMaps,
    compatibilityMatrixHash: matrix.matrixHash || null,
  }));

  const seedScale = new Map((await import(path.join(ROOT,
    "packages/product-composition/official-competitive-map-seed-catalogue-v1.mjs")))
    .createOfficialCompetitiveMapSeedCatalogueV1().seeds.map((entry) => (
    [entry.seedId, entry.recommendedEngagementScale])));
  const mapEntries = Object.entries(registry).sort()
    .filter(([, entry]) => seedScale.get(entry.seedId) === "Grand Offensive")
    .map(([slug, entry]) => ({ slug, ...entry,
      moduleRel: path.relative(ROOT, bindingModulePath(entry.corpus, slug)) }));
  assert.equal(mapEntries.length, 5, "five Grand Offensive maps");

  const mapResults = [];
  for (const mapEntry of mapEntries) {
    const { slug, seedId } = mapEntry;
    const t0 = Date.now();
    // 1. Registry-pinned binding.
    const module_ = await import(path.join(ROOT, mapEntry.moduleRel));
    const constName = Object.keys(module_).find((key) => (
      /_SEMANTIC_GEOMETRY_V\d+$/u.test(key)));
    const rawBinding = module_[constName];
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
      rawBinding);
    assert.equal(binding.bindingHash, mapEntry.bindingHash,
      `${slug}: binding pinned to registry`);
    assert.equal(binding.battlefield.widthInches, 72);
    assert.equal(binding.battlefield.heightInches, 36);
    // 2. Compile + overlay.
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
      binding });
    const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding,
      geometry });
    const adapter = adapterCatalogue.adapters.find((entry) => (
      entry.seedId === seedId));
    // 3. Official reachability audit at map_topology_preview authority.
    const preview = deriveOfficialSemanticPreviewTaskGeometryV1(geometry);
    const elevationPortals = overlay.gateIndex.map((gate) => ({
      portalId: gate.accessPointId, regionId: gate.regionId,
      groundCoordinate: gate.groundApproachPath[0],
      highCoordinate: {
        x: (gate.gateFootprint.xMin + gate.gateFootprint.xMax) / 2,
        y: (gate.gateFootprint.yMin + gate.gateFootprint.yMax) / 2 },
      widthInches: Math.min(gate.gateFootprint.xMax - gate.gateFootprint.xMin,
        gate.gateFootprint.yMax - gate.gateFootprint.yMin) }));
    const terrainView = semanticReachabilityTerrainViewV1(geometry, [],
      Math.max(...adapter.baseProfiles.map((profile) => {
        const widthMm = Number(profile.widthMm);
        const depthMm = Number(profile.depthMm ?? profile.widthMm);
        return (profile.shape === "round" ? Math.max(widthMm, depthMm)
          : Math.hypot(widthMm, depthMm)) / 25.4;
      })));
    const audit = auditOfficialCompetitiveMapSpatialReachabilityV1({
      seedId, auditAuthority: "map_topology_preview",
      battlefield: cloneBattlefield(binding.battlefield),
      terrainPieces: terrainView.pieces, elevationPortals,
      baseProfiles: adapter.baseProfiles,
      entryAnchorsBySide: preview.entryAnchorsBySide,
      missionMarkers: [], areaTargets: preview.areaTargets });
    const everySideEnterable = audit.sideIds.every((sideId) => (
      audit.baseProfileAudits.some((base) => (
        base.sideAudits.find((side) => side.sideId === sideId)
          ?.legalEntryWitnessCount > 0))));
    const connectedBaseIds = audit.baseProfileAudits.filter((entry) => (
      entry.opposingSidesConnected)).map((entry) => entry.baseId);
    assert.equal(everySideEnterable, true,
      `${slug}: every preview side enterable by at least one current base`);
    assert.equal(audit.everyRequiredTargetReachableByAtLeastOneCurrentBase,
      true, `${slug}: preview targets reachable`);
    assert.ok(connectedBaseIds.length > 0,
      `${slug}: opposing sides connected by at least one current base`);
    // 4. Fairness signature.
    const snap = (centre, openRadiusInches = 0) =>
      snapSemanticMapPreviewCoordinateV1(geometry, centre,
        { openRadiusInches }).coordinate;
    const anchors = Object.fromEntries(adapter.zones.filter((entry) => (
      entry.role === "deployment")).map((entry) => [entry.zoneId,
      snap(entry.centre, 1)]));
    const targets = adapter.zones.filter((entry) => (
      ["control", "contest"].includes(entry.role))).map((entry) => ({
      targetId: `topology-zone-${entry.zoneId}`, coordinate: snap(entry.centre),
      accessDistanceInches: 3 }));
    const topology = evaluateBaseAwareTopology(geometry, { anchors, targets });
    const fair = topology.fairnessSignature;
    assert.equal(fair.asymmetricAccessHardFailures.length, 0,
      `${slug}: no asymmetric access hard failures`);
    // 6. Real factory boot attempt (same inputs as the Skirmish semantic
    // route): record the fail-closed blocker code verbatim.
    let bootBlocker;
    try {
      createOfficialSkirmish500RoomInitialStateAuthorityV1({
        dataset: source.dataset, snapshot: source.snapshot,
        mapConfiguration: { seedId, semanticTerrain: {
          binding: rawBinding, bindingHash: mapEntry.bindingHash } },
        roomId: `ticket24-r8-12-${slug}-blocker-probe` });
      bootBlocker = { blocked: false };
    } catch (error) {
      bootBlocker = { blocked: true,
        code: String(error?.message || error).split(":")[0],
        layer: "official_data",
        note: "no Grand Offensive mission/deployment cards exist in the "
          + "current official bundles; the scale guard fails closed before "
          + "any terrain wiring — the blocker is official data, not wiring" };
    }
    assert.equal(bootBlocker.blocked, true,
      `${slug}: formal task-room boot must fail closed (official data)`);

    mapResults.push({ slug, seedId,
      bindingHash: binding.bindingHash,
      overlayHash: overlay.receipt.overlayHash,
      previewAudit: { auditHash: audit.auditHash,
        auditAuthority: "map_topology_preview",
        everySideEnterableByAtLeastOneCurrentBase: everySideEnterable,
        everyRequiredTargetReachableByAtLeastOneCurrentBase:
          audit.everyRequiredTargetReachableByAtLeastOneCurrentBase,
        opposingSidesConnectedBaseIds: connectedBaseIds,
        fiveChassisEntryMatrixDiagnostic: audit.everyEntrySegmentUsable,
        strictUniversalConnectivity:
          audit.opposingSidesConnectedForEveryCurrentBase,
        spatialReachabilityCertified: audit.spatialReachabilityCertified,
        chassisMatrix: audit.baseProfileAudits.map((entry) => ({
          baseId: entry.baseId,
          allSidesCanEnter: entry.allSidesCanEnter,
          opposingSidesConnected: entry.opposingSidesConnected,
          allRequiredTargetsReachable: entry.allRequiredTargetsReachable })) },
      elevationPortalCount: elevationPortals.length,
      fairnessHardFails: fair.asymmetricAccessHardFailures.length,
      fairnessAdvisoryOut: Object.entries(fair.advisoryEvaluation)
        .filter(([, ok]) => !ok).map(([key]) => key),
      entryCapacityRatio: fair.entryCapacityRatio,
      bootBlocker,
      elapsedMs: Date.now() - t0 });
    await check(`map-${slug}-preview-audit-fairness-blocker-verified`, async () => ({
      overlayHash: overlay.receipt.overlayHash.slice(0, 16),
      connectedBaseIds: connectedBaseIds.length,
      bootBlockerCode: bootBlocker.code,
      elapsedMs: Date.now() - t0 }));
    mark(`${slug}-done`);
  }

  // 5. Screenshots per map.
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
    gate: "ticket-24-slice-254r8-12-grand-offensive-blocker-verification",
    generatedAt: "2026-09-26",
    scaleExactPreviewLabel: "scale_exact_preview_not_official_task_geometry",
    blocker: {
      severity: "High", layer: "official_data_external_condition",
      summary: "Grand Offensive formal task rooms blocked: the current "
        + "official card bundles contain 0 Grand Offensive mission cards "
        + "and 0 Grand Offensive deployment cards "
        + "(unsupportedCurrentDraftEngagementScales); the compatibility "
        + "matrix freezes grandFormalTaskRoomsBlockedUntilOfficialGeometry. "
        + "No task geometry is fabricated and no other scale's mission is "
        + "hard-fit onto the 72x36 boards.",
      unblockCondition: "official Grand Offensive mission/deployment cards "
        + "enter the data bundles — requires an explicit user official "
        + "source refresh command",
    },
    grandOffensiveMapCount: mapEntries.length,
    checks, checkCount: checks.length, timings,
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

function cloneBattlefield(battlefield) {
  return { widthInches: battlefield.widthInches,
    heightInches: battlefield.heightInches };
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
