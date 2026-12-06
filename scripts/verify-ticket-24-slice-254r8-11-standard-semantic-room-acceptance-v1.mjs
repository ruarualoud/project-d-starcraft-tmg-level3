#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-11 — nine Standard-scale classic maps: formal
 * acceptance through the semantic-terrain room route (real Room/Rules/Agent).
 *
 * Per map (registered binding pinned to the committed acceptance registry):
 *   1. REAL Standard-2000 room factory boot via
 *      `mapConfiguration.semanticTerrain` (the R8-11 factory wiring): the
 *      semantic room freeze certifies the same-version semantic terrain —
 *      official agreement, seam-packed height ledger, fail-closed mission
 *      marker placement, embedded official_task_geometry reachability audit
 *      (ramp portals), semantic terrain certificate;
 *   2. assertions: freeze schema/hashes, manifest binding, every marker
 *      placed with no impassable overlap, certification policy trio true,
 *      board terrain = overlay rows;
 *   3. real special-terrain kernel context acceptance on the booted state
 *      (one certified open-ground move verifies EVERY piece + agreement);
 *   4. room persistence (throwaway sqlite) + real Agent room-backed spatial
 *      query;
 *   5. executor closed loop (openPending -> enumerate -> instantiate ->
 *      apply) on the booted state: a ground->high ramp climb through the
 *      first compiled access point, model coordinates + elevation applied
 *      (maps without ramps record skipped_no_ramp honestly);
 *   6. base-aware topology fairness signature: 0 asymmetric hard failures;
 *   7. named screenshots (desktop overlay / boundaries-off / 390px overlay)
 *      with bindingHash parity between UI and Rules sides.
 *
 * Regression control: Lost Temple booted WITHOUT semanticTerrain must
 * reproduce the R8-9 old-route manifest hashes exactly (the default factory
 * path is unchanged).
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
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { createOfficialSkirmish500RoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-skirmish-500-room-factory-v1.mjs";
import { createStarcraftTmgRoomRuntime } from
  "../packages/room-runtime/in-memory-room-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { createStarcraftTmgLevel3HttpAdapter,
  STARCRAFT_TMG_LEVEL3_API_PREFIX } from
  "../packages/http-adapter/handler-v1.mjs";
import { createStarcraftTmgRoomBackedSpatialRulesQueryAdapterV1 } from
  "../packages/online-agent-session/room-backed-spatial-rules-query-adapter-v1.mjs";
import { searchStarcraftTmgLegalFormationOptionsV1 } from
  "../packages/online-agent-session/legal-formation-search-v1.mjs";
import { createOfficialPhysicalFootprintV1 } from
  "../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs";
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
  SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3,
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
const DAYBREAK_V4_CANDIDATE = process.argv.includes(
  "--daybreak-v4-candidate");
const FIGHTING_SPIRIT_V3_CANDIDATE = process.argv.includes(
  "--fighting-spirit-v3-candidate");
// Reuse the signed product/SQLite/Web driver, not the old factory-only gate.
const argument = name => process.argv.find(value => value.startsWith(`--${name}=`))
  ?.slice(name.length + 3);
const SEMANTIC_CANDIDATE = argument("semantic-candidate");
const CANDIDATE_BINDING = argument("candidate-binding");
const CANDIDATE_CLEARANCE_REPORT = argument("ramp-clearance-report");
const DEPLOYMENT_RECORD_KEY = argument("deployment-record-key");
const QUARTER_POLICY = argument("quarter-target-policy");
const RAMP_PIECE_ID = argument("ramp-piece") || "player1-medic";
const RAMP_SIDE_KEY = argument("ramp-side") || "player1";
const ACTOR_RAMP_CLEARANCE_REPORT = argument("actor-ramp-clearance-report");
const RESUME_RAMP_MOVE = process.argv.includes("--resume-ramp-move");
const RESUME_ROOM_EVIDENCE = process.argv.includes("--resume-room-evidence") || RESUME_RAMP_MOVE;
const FOCUSED_CANDIDATE = DAYBREAK_V4_CANDIDATE
  || FIGHTING_SPIRIT_V3_CANDIDATE || Boolean(SEMANTIC_CANDIDATE);
const RAMP_DIFFERENTIAL_ONLY = process.argv.includes(
  "--ramp-differential-only");
const SCREENSHOT_REFRESH_ONLY = process.argv.includes(
  "--screenshot-refresh-only");
const SHORT_TOPOLOGY_RAMP_PREFIX = process.argv.includes("--short-topology-ramp-prefix");
const LEGAL_RAMP_PREFIX = process.argv.includes("--legal-ramp-prefix")
  || SHORT_TOPOLOGY_RAMP_PREFIX;
if (LEGAL_RAMP_PREFIX && !FIGHTING_SPIRIT_V3_CANDIDATE && !SEMANTIC_CANDIDATE) {
  throw new Error("legal ramp prefix requires an explicit admitted semantic candidate");
}
const WEB_ROOM_DEPLOY = process.argv.includes("--web-room-deploy")
  || LEGAL_RAMP_PREFIX;
const ROOM_REPLAY_ONLY = process.argv.includes(
  "--room-replay-only") || process.argv.includes("--web-room-only")
  || WEB_ROOM_DEPLOY;
const WEB_ROOM_ONLY = process.argv.includes("--web-room-only")
  || WEB_ROOM_DEPLOY;
const SOURCE_ROOT = process.argv.find((argument) => (
  argument.startsWith("--source-root=")))?.slice("--source-root=".length)
  || ROOT;
const outputArgument = process.argv.find((argument) => (
  argument.startsWith("--output-dir=")))?.slice("--output-dir=".length);
const defaultBuildRoot = path.join(ROOT,
  SEMANTIC_CANDIDATE
    ? `build/ticket-24-${SEMANTIC_CANDIDATE}-signed-room-prefix-v1`
    : SHORT_TOPOLOGY_RAMP_PREFIX
    ? "build/ticket-24-fighting-spirit-v3-short-topology-prefix-v1"
    : LEGAL_RAMP_PREFIX
    ? "build/ticket-24-fighting-spirit-v3-legal-ramp-prefix-v1"
    : FIGHTING_SPIRIT_V3_CANDIDATE
    ? "build/ticket-24-fighting-spirit-v3-real-web-room-deploy-v1"
    : WEB_ROOM_DEPLOY
    ? "build/ticket-24-slice-254r8-16-daybreak-v4-web-room-deploy-v3"
    : WEB_ROOM_ONLY
    ? "build/ticket-24-slice-254r8-16-daybreak-v4-web-room-v3"
    : ROOM_REPLAY_ONLY
    ? "build/ticket-24-slice-254r8-16-daybreak-v4-signed-room-v1"
    : SCREENSHOT_REFRESH_ONLY
    ? "build/ticket-24-slice-254r8-16-daybreak-v4-art-visual-v2"
    : DAYBREAK_V4_CANDIDATE
    ? "build/ticket-24-slice-254r8-16-daybreak-v4-room-acceptance-v1"
    : "build/ticket-24-slice-254r8-11-standard-semantic-room-acceptance-v1");
const BUILD_ROOT = outputArgument ? path.resolve(outputArgument)
  : defaultBuildRoot;
if (outputArgument && !BUILD_ROOT.startsWith(`${ROOT}${path.sep}`)) {
  throw new Error("map acceptance output must stay inside this worktree");
}
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "acceptance-report.json");
const MATRIX_REPORT = path.join(ROOT,
  "build/ticket-24-slice-254r8-10-map-room-load-matrix-v1/matrix-report.json");
const R89_REPORT = path.join(ROOT,
  "build/ticket-24-slice-254r8-9-semantic-room-wiring-v1/semantic-room-wiring-report.json");
const CONTENT_DIRS = { poc: "content/competitive-map-semantic-geometry/r8-poc",
  "r8-4": "content/competitive-map-semantic-geometry/r8-maps" };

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
  const dir = path.join(ROOT, CONTENT_DIRS[corpus]);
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

// ── browser harness (same approach as the R8-9 gate) ──────────────────────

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

async function captureRealWebRoomV1({ roomRuntime, roomId, mapSlug,
  mapDisplayName, expectedTerrainCount, requireOnFieldModels = false,
  wholeBoard = false, evidenceDir = EVIDENCE_ROOT, expectedArtOverlays = [] }) {
  const webRoot = path.join(EXPO_DIR, "dist");
  assert.ok(existsSync(path.join(webRoot, "match.html")),
    "run the directly affected Expo Web export before room capture");
  const adapter = createStarcraftTmgLevel3HttpAdapter({
    roomRuntime, assetRoot: ROOT });
  const mime = { ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".png": "image/png", ".svg": "image/svg+xml",
    ".webp": "image/webp", ".woff": "font/woff",
    ".woff2": "font/woff2" };
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://127.0.0.1");
      if (url.pathname.startsWith(STARCRAFT_TMG_LEVEL3_API_PREFIX)) {
        const chunks = [];
        for await (const chunk of request) chunks.push(Buffer.from(chunk));
        const rawBody = Buffer.concat(chunks);
        const result = await adapter.handle({ method: request.method,
          pathname: url.pathname, query: url.searchParams,
          headers: request.headers, rawBody,
          body: rawBody.length ? JSON.parse(rawBody.toString("utf8")) : {},
          bodyBytes: rawBody.length });
        response.writeHead(result.status, result.headers || {
          "content-type": "application/json; charset=utf-8" });
        response.end(result.binary ? result.body
          : JSON.stringify(result.response));
        return;
      }
      const relative = url.pathname.startsWith("/assets/client/")
        ? url.pathname.replace(/^\/+/, "")
        : url.pathname.startsWith("/room/") ? "room/[roomId].html"
        : url.pathname === "/match" ? "match.html"
        : url.pathname === "/" ? "index.html"
        : url.pathname.replace(/^\/+/, "");
      const base = url.pathname.startsWith("/assets/client/") ? ROOT
        : webRoot;
      const filename = path.resolve(base, decodeURIComponent(relative));
      if (!filename.startsWith(`${base}${path.sep}`)
        || !existsSync(filename) || !(await stat(filename)).isFile()) {
        response.writeHead(404); response.end("Not found"); return;
      }
      const bytes = await readFile(filename);
      response.writeHead(200, { "content-type": mime[path.extname(filename)]
        || "application/octet-stream", "content-length": bytes.length,
        "cache-control": "no-store" });
      response.end(bytes);
    } catch (error) {
      response.writeHead(500, { "content-type": "text/plain" });
      response.end(String(error?.stack || error));
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
  const { chromium } = requireExpo("playwright");
  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({ headless: true,
    ...(executablePath ? { executablePath } : {}) });
  const page = await browser.newPage({ viewport: { width: 1500,
    height: 1050 } });
  const pageErrors = [];
  const consoleErrors = [];
  const failedResponses = [];
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("response", (result) => {
    if (result.status() >= 400) failedResponses.push({ status: result.status(),
      url: result.url() });
  });
  try {
    const origin = `http://127.0.0.1:${server.address().port}`;
    await page.goto(`${origin}/room/${roomId}`, { waitUntil: "domcontentloaded",
      timeout: 60_000 });
    await page.waitForSelector("#battlefield-display-map-v1", {
      timeout: 120_000 });
    const overlayIds = await page.evaluate(() => [...document.querySelectorAll(
      '[id^="battlefield-display-overlay-"]')].map((element) => element.id));
    for (const overlay of expectedArtOverlays) {
      const id = `battlefield-display-overlay-${overlay.overlayId}`;
      assert.ok(overlayIds.includes(id), `bound artwork layer missing:${id}`);
      if (overlay.rectangleNormalized.xMin === 0 && overlay.rectangleNormalized.xMax === 1000
        && overlay.rectangleNormalized.yMin === 0 && overlay.rectangleNormalized.yMax === 1000) {
        const appearance = await page.locator(`#${id}`).evaluate(element => ({
          opacity: getComputedStyle(element).opacity,
          matrix: element.transform?.baseVal?.consolidate()?.matrix?.a ?? 1,
        }));
        assert.equal(appearance.opacity, "1", "orientation layer must not ghost the old background");
        assert.equal(appearance.matrix, overlay.flipX ? -1 : 1);
      }
    }
    if (mapSlug === "daybreak") {
      assert.ok(overlayIds.includes(
        "battlefield-display-overlay-daybreak-southwest-ramp-v1"));
      assert.ok(overlayIds.includes(
        "battlefield-display-overlay-daybreak-southeast-ramp-v1"));
    }
    const mapContract = await page.locator(
      '[data-testid="battlefield-map-contract-v1"]').innerText();
    assert.ok(mapContract.includes(mapDisplayName)
      || mapContract.toLowerCase().includes(mapSlug), mapContract);
    const terrainLabelCount = await page.locator(
      '[id^="battlefield-terrain-label-"]').count();
    assert.equal(terrainLabelCount, 0,
      "dense compiled terrain must not flood the battle table with labels");
    await page.waitForFunction(() => document.querySelectorAll(
      '[id^="battlefield-terrain-"]:not([id^="battlefield-terrain-label-"])')
      .length === 0, { timeout: 30_000 });
    const onFieldModelCount = await page.locator(
      'g[id^="battlefield-model-"]').count();
    if (requireOnFieldModels) assert.ok(onFieldModelCount > 0,
      "a real signed deployment must render at least one on-field base");
    const shot = path.join(evidenceDir,
      `${mapSlug}-real-battle-web.png`);
    const board = page.locator("svg").filter({
      has: page.locator("#battlefield-display-map-v1") });
    if (wholeBoard) {
      await page.getByText(/^Fit$/u, { exact: true }).click();
      await board.screenshot({ path: shot });
    } else {
      await page.screenshot({ path: shot, fullPage: true });
    }
    await page.getByText(new RegExp(
      `^(规则地形|Rules terrain) ${expectedTerrainCount}$`, "u")).click();
    const detailedTerrainCount = await page.locator(
      '[id^="battlefield-terrain-"]:not([id^="battlefield-terrain-label-"])')
      .count();
    assert.equal(detailedTerrainCount, expectedTerrainCount);
    const detailedShot = path.join(evidenceDir,
      `${mapSlug}-real-battle-terrain-on.png`);
    if (wholeBoard) await board.screenshot({ path: detailedShot });
    else await page.screenshot({ path: detailedShot, fullPage: true });
    let mobileFile = null;
    if (wholeBoard) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByText(/^Fit$/u, { exact: true }).click();
      assert.equal(await page.locator('g[id^="battlefield-model-"]').count(), onFieldModelCount);
      assert.equal(await page.locator('[data-testid="battlefield-map-contract-v1"]').innerText(), mapContract);
      mobileFile = `${mapSlug}-real-battle-mobile-terrain-on.png`;
      await board.screenshot({ path: path.join(evidenceDir, mobileFile) });
    }
    const optionalApi404 = failedResponses.filter((item) => (
      item.status === 404 && (
        item.url.endsWith("/character-presentation")
        || item.url.endsWith("/__ticket23/a2a/ui-status")
        || item.url.includes("/starcraft-tmg-level3/bot/api/v1/rooms/"))));
    const unexpectedResponses = failedResponses.filter((item) => (
      !optionalApi404.includes(item)));
    assert.deepEqual(unexpectedResponses, [],
      JSON.stringify(unexpectedResponses));
    assert.deepEqual(pageErrors, [], pageErrors.join(" | "));
    assert.equal(consoleErrors.length, optionalApi404.length,
      "only known optional API 404s may reach the browser console");
    return { file: path.basename(shot), mapContract, overlayIds,
      detailedFile: path.basename(detailedShot),
      ...(mobileFile ? { mobileFile, mobileViewport: { width: 390, height: 844 } } : {}),
      pageErrorCount: pageErrors.length, terrainLabelCount,
      detailedTerrainCount, optionalApi404,
      consoleErrorCount: consoleErrors.length,
      ...(wholeBoard ? { wholeBoardCaptured: true } : {}),
      onFieldModelCount };
  } finally {
    await browser.close();
    server.close();
  }
}

async function actorRampRoutesV1({ profiles, bindingHash, overlayHash, defaultRoutes }) {
  const profile = profiles[0];
  assert.ok(profile && profiles.every(entry => entry.baseWidthMilliInches
    === profile.baseWidthMilliInches && entry.baseDepthMilliInches
      === profile.baseDepthMilliInches), "prefix needs one homogeneous base profile");
  assert.equal(profile.baseWidthMilliInches, profile.baseDepthMilliInches,
    "this bounded ramp driver supports round bases only");
  const radius = createOfficialPhysicalFootprintV1({ objectId: "ramp-prefix-actor", shape: "round",
    widthMilliInches: profile.baseWidthMilliInches, depthMilliInches: profile.baseDepthMilliInches,
    center: { xMilliInches: 0, yMilliInches: 0 } }).radiusMilliInches;
  if (!ACTOR_RAMP_CLEARANCE_REPORT) {
    assert.equal(radius, 630,
      "PREFIX_ACTOR_BASE_ROUTE_REQUIRED: actor is not the admitted 32mm Marine");
    return defaultRoutes;
  }
  const filename = path.resolve(ROOT, ACTOR_RAMP_CLEARANCE_REPORT);
  assert.ok(filename.startsWith(path.join(ROOT, "build") + path.sep));
  const { reportHash, ...body } = JSON.parse(await readFile(filename, "utf8"));
  assert.equal(reportHash, createHash("sha256").update(JSON.stringify(body)).digest("hex"));
  const map = body.maps.find(entry => entry.slug === SEMANTIC_CANDIDATE);
  assert.equal(map?.bindingHash, bindingHash);
  assert.equal(map?.overlayHash, overlayHash);
  assert.ok(map.ramps.length > 0 && map.ramps.every(entry =>
    entry.baseRadiusMilliInches === radius), "route report must use the actual actor base");
  const routes = map.ramps.filter(entry => entry.route?.rulesPlanPointDenominatorSupported)
    .map(entry => ({ accessPointId: entry.accessPointId,
      path: entry.route.proposedPath, transitionIndex: entry.route.transitionIndex }));
  assert.ok(routes.length > 0, "actual-base report has no full-base ramp route");
  return routes;
}

async function continueRecoveredRampV1({ roomRuntime, roomStore, rulesRuntime, recovery, now }) {
  const prior = JSON.parse(await readFile(REPORT_PATH, "utf8"));
  const prefix = prior.maps.find(entry => entry.slug === SEMANTIC_CANDIDATE).signedRoomRampPrefix;
  assert.equal(prefix.pieceId, RAMP_PIECE_ID);
  const trace = [];
  const roomId = recovery.roomId;
  const progressFile = path.join(BUILD_ROOT, "same-room-ramp-resume-progress.json");
  const priorProgress = existsSync(progressFile)
    ? JSON.parse(await readFile(progressFile, "utf8")) : { roomId, trace: [] };
  assert.equal(priorProgress.roomId, roomId);
  for (let step = 1; step <= 10; step += 1) {
    const current = await roomStore.loadRoom(roomId);
    const state = current.envelope.state;
    const actor = state.pieces.find(piece => piece.id === RAMP_PIECE_ID);
    assert.equal(actor?.sideKey, RAMP_SIDE_KEY);
    const live = actor.models.filter(model => model.isOnField !== false && !model.isDestroyed);
    assert.equal(live.length, prefix.deploymentModelCount);
    if (live.every(model => model.elevation === "high")) return trace;
    const sideKey = state.activeSideKey || state.firstPlayerSideKey;
    const seat = recovery.credentials[`${sideKey}Supervisor`];
    assert.ok(seat?.seatToken, "same Room recovery must contain the acting seat");
    const available = await roomRuntime.legalSpace({ roomId, seatToken: seat.seatToken });
    assert.equal(available.ok, true, available.reason);
    let proposal;
    let actionType;
    let baseRoute = null;
    const domain = sideKey === actor.sideKey && state.phase === "movement"
      && available.legalSpace.parameterDomains?.find(entry =>
        entry.actionType === "move" && entry.pieceId === actor.id);
    if (domain) {
      const routes = await actorRampRoutesV1({ profiles: domain.sourceDomain.constraints.modelProfiles,
        bindingHash: recovery.bindingHash, overlayHash: recovery.overlayHash });
      baseRoute = routes.find(route => route.accessPointId === prefix.accessPointId);
      assert.ok(baseRoute, "same gate needs a full-base route for the actual actor");
      const leading = live[0];
      const includeStart = Math.hypot(Math.round(leading.xInches * 1000)
        - baseRoute.path[0].xMilliInches, Math.round(leading.yInches * 1000)
          - baseRoute.path[0].yMilliInches) > 1;
      const leadingPath = (includeStart ? baseRoute.path : baseRoute.path.slice(1))
        .map(point => ({ ...point, supportTerrainIds: [], rotationDegrees: 0 }));
      const solved = searchStarcraftTmgLegalFormationOptionsV1({ state, domain,
        request: { maximumOptions: 1, maximumCandidateAttempts: 48,
          preferredAnchor: baseRoute.path.at(-1), leadingPath,
          elevationTransitions: [{ segmentIndex: baseRoute.transitionIndex
            + (includeStart ? 1 : 0), accessPointId: baseRoute.accessPointId }],
          formationElevation: "high", formationObjectives:
            [{ kind: "compact", weight: 1, targetIds: [] }] },
        instantiate: (...args) => rulesRuntime.instantiate(...args),
        instantiateOptions: { matchBinding: current.envelope.matchBinding } });
      assert.ok(solved.optionCount > 0, JSON.stringify(solved.diagnostics || solved.reason));
      proposal = { kind: "parameterized", domainId: domain.domainId,
        parameters: solved.formationOptions[0].canonicalParameters };
      actionType = "move_ramp";
    } else {
      const finite = available.legalSpace.finiteActions || [];
      const lifecycleTypes = new Set(["score_mission", "check_mission_end_game",
        "resolve_current_product_end_of_round_effects", "resolve_current_product_cleanup_refresh",
        "resolve_current_product_next_round_initiative", "resolve_mission_start_of_round"]);
      const selected = finite.find(entry => entry.action.actionType === "choose_first_actor"
        && entry.action.chosenFirstActorSideKey === RAMP_SIDE_KEY)
        || finite.find(entry => lifecycleTypes.has(entry.action.actionType));
      assert.ok(selected, `recovery stops instead of fabricating a lifecycle action:${JSON.stringify({
        round: state.round, phase: state.phase, sideKey,
        finite: finite.map(entry => ({ type: entry.action.actionType,
          runtimeAdapter: entry.action.runtimeAdapter })),
        parameterized: available.legalSpace.parameterDomains?.map(entry => entry.actionType),
      })}`);
      proposal = { kind: "finite", actionKey: selected.actionKey };
      actionType = selected.action.actionType;
    }
    const started = Date.now();
    const preview = await roomRuntime.previewAction({ roomId, seatToken: seat.seatToken,
      proposal, occurredAt: now() });
    assert.equal(preview.ok, true, `recovered Preview:${preview.reason}`);
    const confirmation = await roomRuntime.confirmPreview({ roomId, seatToken: seat.seatToken,
      previewId: preview.preview.previewId, previewToken: preview.preview.previewToken,
      previewContentHash: preview.preview.previewSeal.contentHash, occurredAt: now() });
    assert.equal(confirmation.ok, true, confirmation.reason);
    const control = await roomRuntime.claimControl({ roomId, seatToken: seat.seatToken,
      sessionId: "ticket24-actual-base-same-room-resume" });
    assert.equal(control.ok, true, control.reason);
    const applied = await roomRuntime.applyAction({ roomId, seatToken: seat.seatToken,
      previewId: preview.preview.previewId, confirmationId: confirmation.confirmation.confirmationId,
      leaseId: control.controlLease.leaseId, leaseFence: control.controlLease.leaseFence,
      expectedStateRevision: current.stateRevision,
      idempotencyKey: `ticket24-ramp-resume-r${current.stateRevision}`,
      occurredAt: now() });
    assert.equal(applied.ok, true, applied.reason);
    trace.push({ stateRevision: applied.room.stateRevision, round: state.round,
      phase: state.phase, sideKey, actionType,
      ...(baseRoute ? { accessPointId: baseRoute.accessPointId,
        baseWidthMilliInches: domain.sourceDomain.constraints.modelProfiles[0].baseWidthMilliInches,
        proposedPath: baseRoute.path } : {}),
      elapsedMs: Date.now() - started, receiptHash: hashStarcraftTmgContract(applied.receipt) });
    await writeFile(progressFile,
      JSON.stringify({ roomId, trace: [...priorProgress.trace, ...trace],
        providerCalls: 0, trainingTruth: false }, null, 2));
    console.log(`same-room ramp ${JSON.stringify(trace.at(-1))}`);
  }
  throw new Error("SAME_ROOM_RAMP_RESUME_STEP_LIMIT");
}

async function resumeCandidateRoomEvidenceV1() {
  // This is a new process reading the existing Room, not regenerating any
  // factory/formation/action or rewriting the original accepted report.
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: SOURCE_ROOT });
  const recovery = JSON.parse(await readFile(path.join(BUILD_ROOT,
    "private-room-recovery.json"), "utf8"));
  assert.equal((await stat(path.join(BUILD_ROOT, "private-room-recovery.json"))).mode & 0o777, 0o600);
  let resumeTick = 0;
  const now = () => new Date(recovery.clockBase + 3_600_000
    + (RESUME_RAMP_MOVE ? resumeTick++ * 1000 : 0)).toISOString();
  const refereeCrypto = createStarcraftTmgRefereeCrypto({
    privateKey: recovery.refereePrivateKey, publicKey: recovery.refereePublicKey,
    hmacSecret: recovery.hmacSecret, keyId: recovery.refereeKeyId,
    trustLevel: "development_ephemeral_pilot" });
  const roomStore = createSqliteStarcraftTmgRoomStore({
    filename: path.join(BUILD_ROOT, `room-${SEMANTIC_CANDIDATE}.sqlite`), now,
    privatePayloadCodec: createStarcraftTmgPrivatePayloadCodec({
      key: recovery.storeKey, keyId: recovery.storeKeyId,
      trustLevel: "development_ephemeral_pilot" }) });
  try {
    const before = await roomStore.loadRoom(recovery.roomId);
    assert.ok(before, "existing Room must decrypt with its original local key");
    const replayBundle = await roomStore.loadReplayBundle(recovery.roomId);
    const initial = replayBundle.initialEnvelope;
    const rulesRuntime = createOfficialCurrentProductMatchRuntimeV1({
      dataset: source.dataset, state: initial.state });
    const authorityEngine = createStarcraftTmgAuthoritativeEngine({ rulesRuntime, now, refereeCrypto });
    // Restoring the encrypted aggregate alone does not restore the engine's
    // in-process dependency registry. Use the original frozen content, not
    // another factory boot or today's recompiled map. The first local pilot
    // predates persisting dependencies; all three are reconstructible from
    // its saved initial envelope and the immutable source lock.
    const dependencyContent = recovery.dependencies || {
      sourceSnapshot: { content: source.snapshot },
      dataSnapshot: { content: initial.state.officialGameplayDataBundle },
      geometryArtifact: { content: {
        geometryBinding: initial.state.officialDeploymentGeometryBinding,
        terrainCertificate: initial.state.officialBalancedTerrainSetupCertificate,
        terrainHeightTierLedger: initial.state.officialTerrainHeightTierLedger,
        missionMarkerPlacement: initial.state.officialMissionMarkerPlacement,
        battlefieldMapManifest: initial.state.board.battlefieldMapManifest,
        competitiveMapRoomFreeze: initial.state.officialCompetitiveMapRoomFreeze,
      } },
    };
    const dependencies = Object.fromEntries(Object.entries(dependencyContent).map(([kind, value]) => [
      kind, { ...value, ...initial.matchBinding.dependencies[kind] },
    ]));
    const restoredBinding = authorityEngine.createMatchBinding({
      roomId: recovery.roomId, gameId: initial.gameId,
      matchId: initial.matchBinding.matchId, dataVersion: initial.matchBinding.dataVersion,
      rngSchemeId: initial.matchBinding.rngSchemeId,
      productionReady: initial.matchBinding.productionReady, dependencies });
    assert.equal(restoredBinding.bindingHash, initial.matchBindingHash,
      "restoring content must preserve the existing binding, not rebind the Room");
    const roomRuntime = createStarcraftTmgRoomRuntime({
      authorityEngine,
      roomStore, now, checkpointInterval: 16 });
    const state = before.envelope.state;
    assert.equal(state.officialCompetitiveMapRoomFreeze.semanticBindingHash,
      recovery.bindingHash);
    assert.equal(state.officialCompetitiveMapRoomFreeze.overlayReceipt.overlayHash,
      recovery.overlayHash);
    const trace = RESUME_RAMP_MOVE ? await continueRecoveredRampV1({
      roomRuntime, roomStore, rulesRuntime, recovery, now }) : [];
    const replay = await roomRuntime.replayRoom({ roomId: recovery.roomId });
    assert.equal(replay.ok, true, JSON.stringify(replay));
    assert.equal(replay.matchesCurrent, true);
    const evidenceDir = path.join(EVIDENCE_ROOT,
      RESUME_RAMP_MOVE ? "resumed-actual-base-ramp" : "resumed-whole-board");
    await mkdir(evidenceDir, { recursive: true });
    // The original PNGs are retained. The capture function is scoped by
    // this explicit directory, so already accepted evidence is not replaced.
    const web = await captureRealWebRoomV1({ roomRuntime, roomId: recovery.roomId,
      mapSlug: SEMANTIC_CANDIDATE,
      mapDisplayName: state.board.battlefieldMapManifest.mapDisplayName
        || SEMANTIC_CANDIDATE,
      expectedTerrainCount: state.board.terrain.length, requireOnFieldModels: true,
      wholeBoard: true, evidenceDir,
      expectedArtOverlays: state.board.battlefieldMapManifest.mapArtOverlays || [] });
    const after = await roomStore.loadRoom(recovery.roomId);
    if (!RESUME_RAMP_MOVE) {
      assert.equal(after.stateRevision, before.stateRevision);
      assert.equal(after.envelope.stateHash, before.envelope.stateHash);
    } else {
      assert.ok(trace.some(entry => entry.actionType === "move_ramp"));
      assert.equal(after.stateRevision, before.stateRevision + trace.length);
      assert.ok(after.envelope.state.pieces.find(piece => piece.id === RAMP_PIECE_ID)
        .models.filter(model => model.isOnField !== false && !model.isDestroyed)
        .every(model => model.elevation === "high"));
    }
    const report = { gate: RESUME_RAMP_MOVE ? "same-room-actual-base-ramp-replay-web"
      : "same-room-cross-process-replay-web-evidence",
      generatedAt: new Date().toISOString(), roomId: recovery.roomId,
      bindingHash: recovery.bindingHash, overlayHash: recovery.overlayHash,
      stateRevision: after.stateRevision, stateHash: after.envelope.stateHash,
      replayReceiptCount: replay.receiptCount, replayMatchesCurrent: replay.matchesCurrent,
      newRoomCreated: false, newActionsApplied: trace.length,
      ...(RESUME_RAMP_MOVE ? { initialStateRevision: before.stateRevision, trace,
        actorRampClearanceReport: ACTOR_RAMP_CLEARANCE_REPORT } : {}), providerCalls: 0,
      trainingTruth: false, web };
    report.reportHash = hashStarcraftTmgContract(report);
    await writeFile(path.join(BUILD_ROOT, RESUME_RAMP_MOVE
      ? "same-room-ramp-resume-evidence.json" : "same-room-resume-evidence.json"),
      JSON.stringify(report, null, 2), { flag: "wx" });
    console.log(JSON.stringify(report, null, 2));
  } finally { await roomStore.close(); }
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
  assert.ok(["player1", "player2"].includes(RAMP_SIDE_KEY)
    && (!LEGAL_RAMP_PREFIX || RAMP_PIECE_ID.startsWith(`${RAMP_SIDE_KEY}-`)),
  "ramp prefix side must own the explicitly selected unit");
  assert.ok(!SEMANTIC_CANDIDATE || (/^[a-z0-9-]+$/u.test(SEMANTIC_CANDIDATE)
    && (RESUME_ROOM_EVIDENCE || (CANDIDATE_BINDING && CANDIDATE_CLEARANCE_REPORT
      && DEPLOYMENT_RECORD_KEY && QUARTER_POLICY === "whole_base_area_v1" && WEB_ROOM_DEPLOY))
    && !DAYBREAK_V4_CANDIDATE && !FIGHTING_SPIRIT_V3_CANDIDATE),
  "generic candidate requires frozen Room recovery or explicit fresh binding/routes/deployment/policy");
  for (const file of [CANDIDATE_BINDING, CANDIDATE_CLEARANCE_REPORT].filter(Boolean)) {
    assert.ok(path.resolve(ROOT, file).startsWith(`${ROOT}${path.sep}`),
      "candidate inputs must stay in this worktree");
  }
  assert.ok(!DAYBREAK_V4_CANDIDATE || !FIGHTING_SPIRIT_V3_CANDIDATE,
    "candidate modes are mutually exclusive");
  assert.ok(!SCREENSHOT_REFRESH_ONLY || DAYBREAK_V4_CANDIDATE,
    "screenshot refresh is scoped to the Daybreak v4 candidate");
  assert.ok(!ROOM_REPLAY_ONLY || FOCUSED_CANDIDATE,
    "signed Room replay requires one focused candidate");
  assert.ok(!FIGHTING_SPIRIT_V3_CANDIDATE || WEB_ROOM_DEPLOY,
    "Fighting Spirit V3 pilot requires real signed deploy and Web capture");
  assert.ok(!ROOM_REPLAY_ONLY || !SCREENSHOT_REFRESH_ONLY,
    "choose one focused acceptance mode");
  await mkdir(EVIDENCE_ROOT, { recursive: true });
  if (RESUME_ROOM_EVIDENCE) {
    await resumeCandidateRoomEvidenceV1();
    return;
  }
  const registry = R8_MAP_ACCEPTANCE_STATUS_V1;
  const matrix = FOCUSED_CANDIDATE ? null
    : JSON.parse(readFileSync(MATRIX_REPORT, "utf8"));
  const r89 = FOCUSED_CANDIDATE ? null
    : JSON.parse(readFileSync(R89_REPORT, "utf8"));
  let fightingSpiritRoutes = null;
  if (FIGHTING_SPIRIT_V3_CANDIDATE || SEMANTIC_CANDIDATE) {
    const prior = JSON.parse(readFileSync(path.resolve(ROOT,
      CANDIDATE_CLEARANCE_REPORT || "build/ticket-24-fighting-spirit-shortest-base-aware-v1/"
        + "ramp-clearance-report.json"), "utf8"));
    const { reportHash, ...priorBody } = prior;
    assert.equal(reportHash, createHash("sha256")
      .update(JSON.stringify(priorBody)).digest("hex"));
    const map = prior.maps.find((entry) => entry.slug === (SEMANTIC_CANDIDATE || "fighting-spirit"));
    assert.ok(map?.ramps?.length > 0);
    if (FIGHTING_SPIRIT_V3_CANDIDATE) assert.equal(map.ramps.length, 4);
    fightingSpiritRoutes = { schema:
      "starcraft_tmg_semantic_ramp_candidate_routes_v1",
      bindingHash: map.bindingHash, overlayHash: map.overlayHash,
      routes: map.ramps.map((ramp) => {
        assert.equal(ramp.route?.rulesPlanPointDenominatorSupported, true);
        return { accessPointId: ramp.accessPointId,
          path: ramp.route.proposedPath,
          transitionIndex: ramp.route.transitionIndex };
      }) };
  }
  const oldRouteCodeBySeed = Object.fromEntries((matrix?.maps || [])
    .filter((entry) => entry.roomFreeze?.ok === false)
    .map((entry) => [entry.seedId, entry.roomFreeze.code]));

  const source = SCREENSHOT_REFRESH_ONLY ? null
    : await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
      root: SOURCE_ROOT });
  if (source) mark("source-lock-load");
  const fixture = SCREENSHOT_REFRESH_ONLY ? null
    : await createOfficialMarineChargeFixtureV2({ root: SOURCE_ROOT,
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
    .filter(([slug, entry]) => SEMANTIC_CANDIDATE ? slug === SEMANTIC_CANDIDATE
      : seedScale.get(entry.seedId) === "Standard")
    .filter(([slug]) => !DAYBREAK_V4_CANDIDATE || slug === "daybreak")
    .filter(([slug]) => !FIGHTING_SPIRIT_V3_CANDIDATE
      || slug === "fighting-spirit")
    .map(([slug, entry]) => ({ slug, ...entry,
      moduleRel: SEMANTIC_CANDIDATE ? CANDIDATE_BINDING : DAYBREAK_V4_CANDIDATE
        ? "content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-candidate-v4.mjs"
        : path.relative(ROOT, bindingModulePath(entry.corpus, slug)) }));
  assert.equal(mapEntries.length, FOCUSED_CANDIDATE ? 1 : 9,
    "one focused candidate or nine registered Standard maps");

  // Regression control: LT old-route boot reproduces the R8-9 manifest hashes.
  if (!FOCUSED_CANDIDATE) {
    // The room freeze hash binds the roomId by design; the control uses the
    // R8-9 gate's own roomId so the old-route boot is reproduced byte-exactly.
    const control = createOfficialStandardRoomInitialStateAuthorityV1({
      dataset: source.dataset, snapshot: source.snapshot, serverSeatPlan,
      mapConfiguration: { seedId: "sc1_lost_temple_v1" },
      roomId: "ticket24-r8-9-semantic-wiring-lost-temple" });
    const manifest = control.state.board.battlefieldMapManifest;
    assert.equal(manifest.mapCompilationHash,
      r89.roomManifest.mapCompilationHash);
    assert.equal(manifest.mapRoomFreezeHash, r89.roomManifest.mapRoomFreezeHash);
    assert.notEqual(control.state.officialCompetitiveMapRoomFreeze.schema,
      OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_SCHEMA);
    mark("control-old-route-lt");
    await check("control-default-route-byte-identical-hashes", async () => ({
      mapCompilationHash: manifest.mapCompilationHash,
      mapRoomFreezeHash: manifest.mapRoomFreezeHash,
      note: "LT without semanticTerrain reproduces the R8-9 old-route manifest "
        + "hashes exactly — the default factory path is unchanged",
    }));
  }

  const mapResults = SCREENSHOT_REFRESH_ONLY
    ? JSON.parse(readFileSync(path.join(ROOT,
      "build/ticket-24-slice-254r8-16-daybreak-v4-room-acceptance-v1/acceptance-report.json"),
    "utf8")).maps : [];
  if (!SCREENSHOT_REFRESH_ONLY) {
  for (const mapEntry of mapEntries) {
    const { slug, seedId } = mapEntry;
    const t0 = Date.now();
    const module_ = await import(path.join(ROOT, mapEntry.moduleRel));
    const constName = Object.keys(module_).find((key) => (
      /_SEMANTIC_GEOMETRY_V\d+$/u.test(key)));
    const rawBinding = module_[constName];
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
      rawBinding);
    if (DAYBREAK_V4_CANDIDATE) {
      const rampReport = JSON.parse(readFileSync(path.join(ROOT,
        "build/ticket-24-slice-254r8-16-daybreak-v4-candidate-v1/ramp-semantic-ramp_pnc_south-report.json"),
      "utf8"));
      assert.equal(rampReport.results[0]?.status, "applied");
      assert.equal(binding.bindingHash, rampReport.results[0].bindingHash,
        "room candidate must be the Rules-applied ramp binding");
      assert.notEqual(binding.bindingHash, mapEntry.bindingHash,
        "unregistered v4 must remain distinct from v3");
    } else if (!SEMANTIC_CANDIDATE) {
      assert.equal(binding.bindingHash, mapEntry.bindingHash,
        `${slug}: binding pinned to registry`);
    }
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
      binding });
    const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding,
      geometry, ...(DAYBREAK_V4_CANDIDATE ? {
        overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2
      } : FIGHTING_SPIRIT_V3_CANDIDATE || SEMANTIC_CANDIDATE ? {
        overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3
      } : {}) });
    if (FIGHTING_SPIRIT_V3_CANDIDATE || SEMANTIC_CANDIDATE) {
      assert.equal(binding.bindingHash, fightingSpiritRoutes.bindingHash);
      assert.equal(overlay.receipt.overlayHash,
        fightingSpiritRoutes.overlayHash);
    }

    // 1-2. Real factory boot through the semantic route.
    const mapRoomId = SEMANTIC_CANDIDATE
      ? `ticket24-${slug}-${DEPLOYMENT_RECORD_KEY.split(":").at(-1)}-signed-room`
      : FIGHTING_SPIRIT_V3_CANDIDATE
      ? "ticket24-fighting-spirit-v3-real-web-room-deploy"
      : DAYBREAK_V4_CANDIDATE
      ? "ticket24-r8-16-daybreak-v4-candidate"
      : `ticket24-r8-11-${slug}`;
    const engagementScale = seedScale.get(seedId);
    const roomFactory = engagementScale === "Skirmish"
      ? createOfficialSkirmish500RoomInitialStateAuthorityV1
      : createOfficialStandardRoomInitialStateAuthorityV1;
    assert.ok(["Standard", "Skirmish"].includes(engagementScale),
      "no borrowed task cards for unsupported scales");
    const factory = roomFactory({
      dataset: source.dataset, snapshot: source.snapshot, serverSeatPlan,
      ...(DEPLOYMENT_RECORD_KEY ? { deploymentRecordKey: DEPLOYMENT_RECORD_KEY } : {}),
      mapConfiguration: { seedId, semanticTerrain: {
        binding: rawBinding, bindingHash: binding.bindingHash,
        ...(DAYBREAK_V4_CANDIDATE ? {
          overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_EXACT_GATE_CELLS_V2
        } : FIGHTING_SPIRIT_V3_CANDIDATE || SEMANTIC_CANDIDATE ? {
          overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3,
          rampAdmissionRoutes: fightingSpiritRoutes,
        } : {}), ...(QUARTER_POLICY ? { quarterTargetPolicy: QUARTER_POLICY } : {}) },
        supersededTwoLayerFreezeCode: oldRouteCodeBySeed[seedId] || null },
      roomId: mapRoomId });
    const state = factory.state;
    const freeze = state.officialCompetitiveMapRoomFreeze;
    assert.equal(freeze.schema, OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_SCHEMA);
    assert.equal(freeze.overlayReceipt.overlayHash, overlay.receipt.overlayHash);
    assert.equal(state.board.battlefieldMapManifest.mapRoomFreezeHash,
      freeze.roomFreezeHash);
    assert.equal(state.board.terrain.length, overlay.rows.length);
    const markers = state.officialMissionMarkerPlacement.missionMarkers;
    assert.ok(markers.every((marker) => marker.placementStatus === "placed"
      && marker.impassableOverlap === false),
      `${slug}: every marker placed legally`);
    const policy = freeze.semanticTerrainCertificate.previewCertificationPolicy;
    assert.equal(FIGHTING_SPIRIT_V3_CANDIDATE || SEMANTIC_CANDIDATE
      ? policy.everySideEnterableByAtLeastOneCurrentBase
      : policy.everyBaseEntersBothSides, true);
    assert.equal(policy.everyRequiredTargetReachableByAtLeastOneCurrentBase,
      true);
    assert.equal(policy.opposingSidesConnectedByAtLeastOneCurrentBase, true);
    mark(`${slug}-boot`);

    // The earlier candidate-only gate already proved the booted-state ramp
    // witness. The signed-room mode starts at the same factory state but
    // measures only Preview -> Confirm -> Apply -> persisted Replay.
    let kernelCert = null;
    let rampProbe = { status: "not_retested" };
    if (!ROOM_REPLAY_ONLY) {
    // 3. Kernel context acceptance on the REAL booted state.
    const nonGrassRects = state.board.terrain.filter((row) => (
      row.terrainKind !== "grass")).map((row) => row.footprint);
    let openStart = null;
    for (let x = 2000; x <= 52000 && !openStart; x += 250) {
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
    kernelCert = certifyOfficialSpecialTerrainPlanV1({
      state: probeState, actor, procedureKind: "special_terrain_movement_check",
      plan: movePlan(actor, `${slug}-open-ground`, [
        P(openStart.x, openStart.y, "ground"),
        P(openStart.x + 1500, openStart.y, "ground")]),
      dataBundle: state.officialTerrainLosDataBundle });
    assert.equal(kernelCert.result.terrainInteractions.length,
      state.board.terrain.length);

    // 5. Executor closed loop: ground -> high ramp climb (maps with ramps).
    rampProbe = { status: "skipped_no_ramp" };
    const gate = overlay.gateIndex[0];
    if (gate) {
      const witnessReport = DAYBREAK_V4_CANDIDATE
        ? JSON.parse(readFileSync(path.join(ROOT,
          "build/ticket-24-slice-254r8-16-daybreak-v4-candidate-v1/ramp-semantic-ramp_pnc_south-report.json"),
        "utf8")) : null;
      const witness = witnessReport?.results.find((entry) => (
        entry.accessPointId === gate.accessPointId));
      if (DAYBREAK_V4_CANDIDATE) {
        assert.equal(gate.accessPointId, "semantic:ramp_pnc_south");
        assert.equal(witness?.status, "applied");
        assert.equal(witness.bindingHash, binding.bindingHash);
        assert.equal(witness.overlayHash, overlay.receipt.overlayHash);
      }
      const authoredGroundEnd = DAYBREAK_V4_CANDIDATE
        ? binding.regions.find((entry) => (
          entry.regionId === gate.sourceRampRegionId)).geometry.path[1]
        : null;
      const approach = DAYBREAK_V4_CANDIDATE ? [
        { x: witness.start.x, y: witness.start.y },
        { x: mm(authoredGroundEnd.x / binding.normalizedSpace.width
            * binding.battlefield.widthInches),
          y: mm(authoredGroundEnd.y / binding.normalizedSpace.height
            * binding.battlefield.heightInches) },
      ] : gate.groundApproachPath.map((point) => ({
        x: mm(point.x), y: mm(point.y) }));
      // Generic interior landing search: candidates along the AP->region
      // centroid direction at increasing depth; the first candidate whose
      // plan the kernel certifies is used for the executor loop. A straight
      // line to the farthest interior point can legitimately clip another
      // impassable feature (Antiga pipe pads), so depth search is required.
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
      const dir = { x: centroid.x - apCenter.x, y: centroid.y - apCenter.y };
      const dirLen = Math.hypot(dir.x, dir.y) || 1;
      const unit = { x: dir.x / dirLen, y: dir.y / dirLen };
      const attempts = [];
      for (const depthMilli of DAYBREAK_V4_CANDIDATE
        ? [witness.depthMilliInches]
        : [1000, 1500, 2000, 3000, 4500, 6000]) {
        const landing = DAYBREAK_V4_CANDIDATE
          ? { x: mm(witness.appliedTo.xInches),
            y: mm(witness.appliedTo.yInches) }
          : { x: mm(apCenter.x + unit.x * depthMilli),
            y: mm(apCenter.y + unit.y * depthMilli) };
        const climbState = structuredClone(state);
        const climbShell = fixture.battleState({ activeSideKey: "player1",
          pieces: [{ id: "p1-climber", sideKey: "player1", positions: [{
            xInches: approach[0].x / 1000, yInches: approach[0].y / 1000 }] }] });
        const climber = climbShell.pieces[0];
        climber.models[0].elevation = "ground";
        climber.models[0].supportTerrainIds = [];
        climbState.pieces = [climber];
        climbState.phase = "movement";
        climbState.rulesProcedureMode = true;
        climbState.officialDevelopmentTrancheSourceLockAudit =
          fixture.sourceLockAudit;
        const climbPath = [P(approach[0].x, approach[0].y, "ground"),
          ...approach.slice(1).map((point) => P(point.x, point.y, "ground")),
          P(apCenter.x, apCenter.y, "high"),
          P(landing.x, landing.y, "high")];
        const climbPlan = movePlan(climber,
          DAYBREAK_V4_CANDIDATE ? `${slug}-ramp-repair`
            : `${slug}-ramp-climb`, climbPath,
          [{ segmentIndex: climbPath.length - 3,
            accessPointId: gate.accessPointId }]);
        try {
          const opened = openOfficialSpecialTerrainRulesPendingV1(climbState, {
            procedureKind: "special_terrain_movement_check", sideKey: "player1",
            actorUnitId: "p1-climber", candidatePlansComplete: true,
            rulesDenominatorComplete: true, candidatePlans: [climbPlan] });
          const { parameterDomains } = enumerateOfficialSpecialTerrainRulesV1(
            opened.state, {});
          assert.equal(parameterDomains.length, 1);
          const { action } = instantiateOfficialSpecialTerrainRulesV1(
            opened.state, parameterDomains[0],
            { choiceId: parameterDomains[0].constraints.choices[0].choiceId });
          const applied = applyOfficialSpecialTerrainRulesV1(opened.state,
            action);
          assert.equal(applied.ok, true);
          if (DAYBREAK_V4_CANDIDATE) {
            assert.equal(opened.pending.choices[0].planHash,
              witness.planHash,
              "booted Room state replays the exact separately proven ramp plan");
          }
          const model = applied.state.pieces[0].models[0];
          assert.equal(model.elevation, "high");
          rampProbe = { status: "applied", accessPointId: gate.accessPointId,
            regionId: gate.regionId, landingDepthMilliInches: depthMilli,
            attempts,
            planHash: opened.pending.choices[0].planHash,
            ...(DAYBREAK_V4_CANDIDATE ? {
              witnessReportHash: witnessReport.reportHash,
              exactWitnessOnBootedState: true } : {}),
            appliedTo: { xInches: model.xInches, yInches: model.yInches,
              elevation: model.elevation } };
          break;
        } catch (error) {
          attempts.push({ depthMilliInches: depthMilli,
            planHash: hashStarcraftTmgContract(climbPlan),
            code: error?.code || String(error?.message || error).split(":")
              .slice(0, 2).join(":"),
            message: String(error?.message || error) });
        }
      }
      if (rampProbe.status !== "applied") {
        rampProbe = { status: "failed", attempts,
          accessPointId: gate.accessPointId };
      }
      if (RAMP_DIFFERENTIAL_ONLY) {
        console.log(JSON.stringify({ diagnostic: "booted-ramp-differential",
          bindingHash: binding.bindingHash,
          overlayHash: overlay.receipt.overlayHash,
          witnessPlanHash: witness?.planHash,
          bootedTerrainRows: state.board.terrain.length,
          bootedMissionMarkers: markers.length,
          rampProbe }, null, 2));
        assert.equal(rampProbe.status, "applied",
          `${slug}: booted ramp differs from the standalone witness`);
        return;
      }
      // A persisted room and an Agent query do not prove that authored ramp
      // movement executes. Earlier reports recorded failed probes for Antiga
      // Shipyard and Fighting Spirit yet still marked the map check passed.
      // Keep that evidence visible and fail this acceptance until the probe
      // or the semantic route is repaired and a climb actually applies.
      assert.equal(rampProbe.status, "applied",
        `${slug}: authored ramp must apply through the Rules executor`);
    }
    }

    // 4. Persistence + Agent room-backed query.
    let clockTick = 0;
    const clockBase = Date.parse("2026-09-26T00:00:00Z");
    const now = () => new Date(clockBase + (clockTick++ * 1000)).toISOString();
    const keyPair = generateKeyPairSync("ed25519");
    const refereePrivateKey = keyPair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const refereePublicKey = keyPair.publicKey.export({ type: "spki", format: "pem" }).toString();
    const hmacSecret = randomBytes(32).toString("base64url");
    const storeKey = randomBytes(32).toString("base64");
    const refereeCrypto = createStarcraftTmgRefereeCrypto({
      privateKey: refereePrivateKey, publicKey: refereePublicKey, hmacSecret,
      keyId: `ticket24-r8-11-${slug}-referee`,
      trustLevel: "development_ephemeral_pilot" });
    const roomInitialState = ROOM_REPLAY_ONLY ? structuredClone(state) : state;
    if (ROOM_REPLAY_ONLY) {
      // The factory freezes pre-round setup. Formal play enters through the
      // same start-of-round boundary as the standard 2000-point live fixture;
      // Room must apply mission start before Supply and deployment exist.
      roomInitialState.phase = "start_of_round";
      roomInitialState.stage = "mission_start_of_round";
      roomInitialState.activeSideKey = roomInitialState.firstPlayerSideKey;
      roomInitialState.phaseFirstActorByRound = {};
      delete roomInitialState.officialRoundSupplyState;
    }
    const rulesRuntime = createOfficialCurrentProductMatchRuntimeV1({
      dataset: source.dataset, state: structuredClone(roomInitialState) });
    const authorityEngine = createStarcraftTmgAuthoritativeEngine({
      rulesRuntime, now, refereeCrypto });
    const privatePayloadCodec = createStarcraftTmgPrivatePayloadCodec({
      key: storeKey,
      keyId: `ticket24-r8-11-${slug}-store`,
      trustLevel: "development_ephemeral_pilot" });
    const dbPath = path.join(BUILD_ROOT, `room-${slug}.sqlite`);
    if (FOCUSED_CANDIDATE) {
      assert.equal(existsSync(dbPath), false,
        "candidate probe must not overwrite an earlier persisted Room");
    } else {
      rmSync(dbPath, { force: true });
    }
    const roomStore = createSqliteStarcraftTmgRoomStore({
      filename: dbPath, privatePayloadCodec, now });
    const roomRuntime = createStarcraftTmgRoomRuntime({
      authorityEngine, roomStore, now, checkpointInterval: 16 });
    const authority = Object.freeze({
      schema: "starcraft_tmg_r8_11_semantic_acceptance_authority_v1",
      version: "1.0.0", source: "server_factory",
      setupId: state.setupId || "official-standard-2000-hold-gauntlet-v1",
      state: roomInitialState, dataVersion: factory.dataVersion,
      dependencies: structuredClone(factory.dependencies),
      compositionEvidence: structuredClone(factory.compositionEvidence),
      trainingTruth: false });
    const authorityFrozen = Object.freeze({ ...authority,
      receiptHash: hashStarcraftTmgContract(authority) });
    const roomId = mapRoomId;
    const created = await roomRuntime.createRoom({ roomId,
      title: DAYBREAK_V4_CANDIDATE
        ? "R8-16 Daybreak v4 candidate acceptance"
        : `R8-11 semantic acceptance ${slug}`,
      gameId: "starcraft-tmg",
      surfaceMode: "deterministic_product_preflight",
      initialStateAuthority: authorityFrozen, serverSeatPlan });
    assert.ok(created.ok !== false, `${slug}: room created`);
    if (SEMANTIC_CANDIDATE) {
      // Local, ignored build artifact, never part of a public report. Unlike
      // earlier ephemeral pilots this Room remains recoverable after exit.
      await writeFile(path.join(BUILD_ROOT, "private-room-recovery.json"),
        JSON.stringify({ roomId, clockBase, clockTick,
          bindingHash: binding.bindingHash, overlayHash: overlay.receipt.overlayHash,
          refereePrivateKey, refereePublicKey, hmacSecret, storeKey,
          refereeKeyId: `ticket24-r8-11-${slug}-referee`,
          storeKeyId: `ticket24-r8-11-${slug}-store`,
          dependencies: factory.dependencies,
          credentials: created.credentials }), { mode: 0o600, flag: "wx" });
    }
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

    let signedRoomAction = null;
    let signedRoomDeploy = null;
    let signedRoomRampPrefix = null;
    let webRoomVisual = null;
    if (ROOM_REPLAY_ONLY) {
      const seat = created.credentials.player1Supervisor;
      assert.ok(seat?.seatToken, "factory room grants player1 supervisor");
      const legal = await roomRuntime.legalSpace({ roomId,
        seatToken: seat.seatToken });
      assert.equal(legal.ok, true, `Room LegalSpace: ${legal.reason || "ok"}`);
      const finite = legal.legalSpace.finiteActions?.[0];
      assert.ok(finite, `expected a finite setup action; available: ${JSON.stringify({
        phase: state.phase,
        finite: legal.legalSpace.finiteActions?.map((entry) => (
          entry.action.actionType)),
        parameterized: legal.legalSpace.parameterDomains?.map((entry) => (
          entry.actionType)) })}`);
      if (ROOM_REPLAY_ONLY) assert.equal(finite.action.actionType,
        "resolve_mission_start_of_round",
        "formal Standard deployment must first initialize the round");
      const preview = await roomRuntime.previewAction({ roomId,
        seatToken: seat.seatToken,
        proposal: { kind: "finite", actionKey: finite.actionKey },
        occurredAt: now() });
      assert.equal(preview.ok, true,
        `Room Preview: ${preview.reason || "ok"}: ${preview.message || ""}`);
      const confirmed = await roomRuntime.confirmPreview({ roomId,
        seatToken: seat.seatToken,
        previewId: preview.preview.previewId,
        previewToken: preview.preview.previewToken,
        previewContentHash: preview.preview.previewSeal.contentHash,
        occurredAt: now() });
      assert.equal(confirmed.ok, true,
        `Room Confirm: ${confirmed.reason || confirmed.message || "ok"}`);
      const claimed = await roomRuntime.claimControl({ roomId,
        seatToken: seat.seatToken,
        sessionId: "ticket24-daybreak-v4-signed-room" });
      assert.equal(claimed.ok, true,
        `Room ControlLease: ${claimed.reason || claimed.message || "ok"}`);
      const applied = await roomRuntime.applyAction({ roomId,
        seatToken: seat.seatToken,
        previewId: preview.preview.previewId,
        confirmationId: confirmed.confirmation.confirmationId,
        leaseId: claimed.controlLease.leaseId,
        leaseFence: claimed.controlLease.leaseFence,
        expectedStateRevision: 0,
        idempotencyKey: "ticket24-daybreak-v4-first-legal-action",
        occurredAt: now() });
      assert.equal(applied.ok, true,
        `Room Apply: ${applied.reason || applied.message || "ok"}`);
      assert.equal(applied.room.stateRevision, 1);
      assert.equal(applied.receipt.refereeSignature.signatureAlgorithm,
        "ed25519");
      const replayed = await roomRuntime.replayRoom({ roomId });
      assert.equal(replayed.ok, true,
        `Room Replay: ${replayed.reason || replayed.message || "ok"}`);
      assert.equal(replayed.matchesCurrent, true);
      assert.equal(replayed.receiptCount, 1);
      const persisted = await roomStore.loadRoom(roomId);
      assert.equal(persisted.stateRevision, 1);
      assert.equal(persisted.envelope.state.board.battlefieldMapManifest
        .mapRoomFreezeHash, freeze.roomFreezeHash);
      signedRoomAction = { actionType: finite.action.actionType,
        actionKey: finite.actionKey,
        receiptHash: hashStarcraftTmgContract(applied.receipt),
        stateRevision: persisted.stateRevision,
        replayReceiptCount: replayed.receiptCount,
        replayMatchesCurrent: replayed.matchesCurrent };
      if (WEB_ROOM_DEPLOY) {
        const chooseSpace = await roomRuntime.legalSpace({ roomId,
          seatToken: seat.seatToken });
        assert.equal(chooseSpace.ok, true,
          `initiative LegalSpace: ${chooseSpace.reason || "ok"}`);
        const choose = chooseSpace.legalSpace.finiteActions?.find((entry) => (
          entry.action.actionType === "choose_first_actor"
            && entry.action.chosenFirstActorSideKey === RAMP_SIDE_KEY));
        assert.ok(choose, `round-start must offer ${RAMP_SIDE_KEY} initiative choice`);
        const choosePreview = await roomRuntime.previewAction({ roomId,
          seatToken: seat.seatToken,
          proposal: { kind: "finite", actionKey: choose.actionKey },
          occurredAt: now() });
        assert.equal(choosePreview.ok, true,
          `initiative Preview: ${choosePreview.reason || "ok"}`);
        const chooseConfirmation = await roomRuntime.confirmPreview({ roomId,
          seatToken: seat.seatToken,
          previewId: choosePreview.preview.previewId,
          previewToken: choosePreview.preview.previewToken,
          previewContentHash: choosePreview.preview.previewSeal.contentHash,
          occurredAt: now() });
        assert.equal(chooseConfirmation.ok, true,
          `initiative Confirm: ${chooseConfirmation.reason || "ok"}`);
        const chosen = await roomRuntime.applyAction({ roomId,
          seatToken: seat.seatToken,
          previewId: choosePreview.preview.previewId,
          confirmationId: chooseConfirmation.confirmation.confirmationId,
          leaseId: claimed.controlLease.leaseId,
          leaseFence: claimed.controlLease.leaseFence,
          expectedStateRevision: persisted.stateRevision,
          idempotencyKey: "ticket24-daybreak-v4-movement-first-actor",
          occurredAt: now() });
        assert.equal(chosen.ok, true,
          `initiative Apply: ${chosen.reason || "ok"}`);
        const ready = await roomStore.loadRoom(roomId);
        assert.ok(ready.envelope.state.officialRoundSupplyState,
          "round-start action must persist official Supply before deployment");
        const activeSeatKey = ready.envelope.state.activeSideKey;
        assert.ok(["player1", "player2"].includes(activeSeatKey),
          `expected an active side after setup, got ${activeSeatKey}`);
        const activeSeat = created.credentials[`${activeSeatKey}Supervisor`];
        assert.ok(activeSeat?.seatToken,
          `${activeSeatKey} supervisor is required for deployment`);
        const deploymentSpace = await roomRuntime.legalSpace({ roomId,
          seatToken: activeSeat.seatToken });
        assert.equal(deploymentSpace.ok, true,
          `deployment LegalSpace: ${deploymentSpace.reason || "ok"}`);
        const deployDomains = (deploymentSpace.legalSpace.parameterDomains || [])
          .filter((entry) => entry.actionType === "deploy")
          .filter((entry) => !LEGAL_RAMP_PREFIX
            || entry.pieceId === RAMP_PIECE_ID)
          .sort((left, right) => Number(left.sourceDomain?.constraints
            ?.modelProfiles?.length || Infinity)
            - Number(right.sourceDomain?.constraints
              ?.modelProfiles?.length || Infinity));
        const disabledDeploy = deployDomains.length > 0 ? []
          : rulesRuntime.enumerate(ready.envelope.state, {
            sideKey: activeSeatKey, includeDisabled: true,
            matchBinding: ready.envelope.matchBinding,
          }).candidates.filter((entry) => entry.actionType === "deploy")
            .map((entry) => ({ pieceId: entry.pieceId,
              disabledReason: entry.disabledReason }));
        assert.ok(deployDomains.length > 0,
          `no deploy after setup: ${JSON.stringify({ activeSeatKey,
            phase: ready.envelope.state.phase,
            round: ready.envelope.state.round,
            phaseChoice: ready.envelope.state.phaseFirstActorByRound,
            roundSupply: ready.envelope.state.officialRoundSupplyState
              && { mode: ready.envelope.state.officialRoundSupplyState.mode,
                availableSupplyBySide: ready.envelope.state
                  .officialRoundSupplyState.availableSupplyBySide,
                supplyPoolBySide: ready.envelope.state
                  .officialRoundSupplyState.supplyPoolBySide },
            reserveCount: ready.envelope.state.pieces.filter((piece) => (
              piece.sideKey === activeSeatKey && piece.isInReserves)).length,
            disabledDeploy,
            finite: deploymentSpace.legalSpace.finiteActions?.map(
              (entry) => entry.action.actionType),
            parameterized: deploymentSpace.legalSpace.parameterDomains?.map(
              (entry) => entry.actionType) })}`);
        const failedDomains = [];
        let selectedDeploy = null;
        let plannedRamp = null;
        let shortDeployAnchor = null;
        if (SHORT_TOPOLOGY_RAMP_PREFIX) {
          // This deterministic acceptance driver has no Agent policy. Rank
          // fixture targets by the official entry geometry, then let actual
          // Rules authorize deployment and every following route/layout.
          const constraints = deployDomains[0].sourceDomain.constraints;
          const profile = constraints.modelProfiles[0];
          const halfX = Math.round(profile.baseWidthMilliInches / 2);
          const halfY = Math.round(profile.baseDepthMilliInches / 2);
          const width = constraints.battlefieldWidthMilliInches;
          const height = constraints.battlefieldHeightMilliInches;
          const budget = constraints.maxDistanceMilliInches;
          const executionRoutes = await actorRampRoutesV1({ profiles: constraints.modelProfiles,
            bindingHash: binding.bindingHash, overlayHash: overlay.receipt.overlayHash,
            defaultRoutes: fightingSpiritRoutes.routes });
          const ranked = executionRoutes.flatMap(route => {
            const mouth = route.path[0];
            const climb = route.path.slice(1).reduce((sum, point, index) => sum
              + Math.hypot(point.xMilliInches - route.path[index].xMilliInches,
                point.yMilliInches - route.path[index].yMilliInches), 0);
            return constraints.entrySegments.map(segment => {
              const horizontal = ["top", "bottom"].includes(segment.side);
              const along = Math.max(Math.round(segment.startInches * 1000)
                + (horizontal ? halfX : halfY), Math.min(Math.round(segment.endInches * 1000)
                - (horizontal ? halfX : halfY), horizontal ? mouth.xMilliInches : mouth.yMilliInches));
              const entry = segment.side === "top" ? { xMilliInches: along, yMilliInches: height + halfY }
                : segment.side === "bottom" ? { xMilliInches: along, yMilliInches: -halfY }
                : segment.side === "left" ? { xMilliInches: -halfX, yMilliInches: along }
                : { xMilliInches: width + halfX, yMilliInches: along };
              const anchor = { ...entry };
              if (segment.side === "top") anchor.yMilliInches -= budget;
              else if (segment.side === "bottom") anchor.yMilliInches += budget;
              else if (segment.side === "left") anchor.xMilliInches += budget;
              else anchor.xMilliInches -= budget;
              return { route, anchor, entrySegmentId: segment.segmentId,
                optimisticDistanceMilliInches: climb + Math.hypot(entry.xMilliInches
                  - mouth.xMilliInches, entry.yMilliInches - mouth.yMilliInches) };
            });
          }).sort((a, b) => a.optimisticDistanceMilliInches - b.optimisticDistanceMilliInches);
          assert.ok(ranked[0]);
          plannedRamp = ranked[0].route;
          shortDeployAnchor = ranked[0].anchor;
          console.log(`short-prefix target ${plannedRamp.accessPointId}; entry-bound optimistic distance `
            + `${ranked[0].optimisticDistanceMilliInches / 1000}in`);
        }
        if (LEGAL_RAMP_PREFIX && !SHORT_TOPOLOGY_RAMP_PREFIX) {
          const witnessPath = path.join(ROOT,
            "build/ticket-24-fighting-spirit-v3-legal-ramp-prefix-v1/"
              + "acceptance-report.json");
          if (existsSync(witnessPath)) {
            const witness = JSON.parse(readFileSync(witnessPath, "utf8"));
            const witnessMap = witness.maps?.find((entry) =>
              entry.slug === "fighting-spirit");
            const rows = witnessMap?.signedRoomRampPrefix?.finalModel || [];
            if (witnessMap?.bindingHash === binding.bindingHash
              && witnessMap?.overlayHash === overlay.receipt.overlayHash
              && rows.length === 3) {
              for (const domain of deployDomains) {
                const profiles = domain.sourceDomain?.constraints?.modelProfiles
                  || [];
                if (profiles.length !== rows.length
                  || profiles.some((profile, index) =>
                    profile.modelId !== rows[index].id)) continue;
                const modelRows = rows.map((row) => ({ modelId: row.id,
                  xMilliInches: Math.round(Number(row.xInches) * 1000),
                  yMilliInches: Math.round(Number(row.yInches) * 1000),
                  elevation: "ground", supportTerrainIds: [],
                  rotationDegrees: 0 }));
                for (const segment of domain.sourceDomain.constraints
                  .entrySegments || []) {
                  const along = new Set(["top", "bottom"]).has(segment.side)
                    ? modelRows[0].xMilliInches
                    : modelRows[0].yMilliInches;
                  if (along < Number(segment.startInches) * 1000
                    || along > Number(segment.endInches) * 1000) continue;
                  const parameters = { leadingModelId: modelRows[0].modelId,
                    entrySegmentId: segment.segmentId,
                    entryAlongEdgeMilliInches: along,
                    path: [modelRows[0]],
                    placements: modelRows.slice(1) };
                  try {
                    rulesRuntime.instantiate(ready.envelope.state,
                      domain, parameters, {
                        matchBinding: ready.envelope.matchBinding });
                    selectedDeploy = { domain, parameters,
                      optionId: "prior-signed-witness-revalidated",
                      selectionPolicy: "same_binding_rules_revalidated_witness" };
                    break;
                  } catch { /* A stale witness never bypasses fresh Rules. */ }
                }
                if (selectedDeploy) break;
              }
            }
          }
        }
        for (const domain of deployDomains) {
          if (selectedDeploy) break;
          const solved = searchStarcraftTmgLegalFormationOptionsV1({
            state: ready.envelope.state, domain,
            request: { maximumOptions: 1, maximumCandidateAttempts: 256,
              ...(SHORT_TOPOLOGY_RAMP_PREFIX ? { preferredAnchor: shortDeployAnchor }
                : LEGAL_RAMP_PREFIX ? { preferredAnchor: {
                xMilliInches: 10625, yMilliInches: 30000 } } : {}),
              formationObjectives: [{ kind: "compact", weight: 1,
                targetIds: [] }] },
            instantiate: (...args) => rulesRuntime.instantiate(...args),
            instantiateOptions: {
              matchBinding: ready.envelope.matchBinding },
          });
          if (solved.optionCount > 0) {
            selectedDeploy = { domain,
              parameters: solved.formationOptions[0].canonicalParameters,
              optionId: solved.formationOptions[0].formationOptionId,
              selectionPolicy: "fresh_legal_formation_search" };
            break;
          }
          failedDomains.push({ pieceId: domain.pieceId,
            diagnostics: solved.diagnostics || solved.reason || null });
        }
        assert.ok(selectedDeploy,
          `Daybreak has no Rules-legal deployment among ${deployDomains.length} domains: ${JSON.stringify(failedDomains)}`);
        const deployProposal = { kind: "parameterized",
          domainId: selectedDeploy.domain.domainId,
          parameters: selectedDeploy.parameters };
        const deployPreview = await roomRuntime.previewAction({ roomId,
          seatToken: activeSeat.seatToken, proposal: deployProposal,
          occurredAt: now() });
        assert.equal(deployPreview.ok, true,
          `deploy Preview: ${deployPreview.reason || deployPreview.message || "ok"}`);
        const deployConfirmation = await roomRuntime.confirmPreview({ roomId,
          seatToken: activeSeat.seatToken,
          previewId: deployPreview.preview.previewId,
          previewToken: deployPreview.preview.previewToken,
          previewContentHash: deployPreview.preview.previewSeal.contentHash,
          occurredAt: now() });
        assert.equal(deployConfirmation.ok, true,
          `deploy Confirm: ${deployConfirmation.reason || deployConfirmation.message || "ok"}`);
        const deployLease = activeSeatKey === "player1" ? claimed
          : await roomRuntime.claimControl({ roomId,
            seatToken: activeSeat.seatToken,
            sessionId: "ticket24-daybreak-v4-signed-deploy" });
        assert.equal(deployLease.ok, true,
          `deploy ControlLease: ${deployLease.reason || "ok"}`);
        const deployed = await roomRuntime.applyAction({ roomId,
          seatToken: activeSeat.seatToken,
          previewId: deployPreview.preview.previewId,
          confirmationId: deployConfirmation.confirmation.confirmationId,
          leaseId: deployLease.controlLease.leaseId,
          leaseFence: deployLease.controlLease.leaseFence,
          expectedStateRevision: ready.stateRevision,
          idempotencyKey: "ticket24-daybreak-v4-first-legal-deploy",
          occurredAt: now() });
        assert.equal(deployed.ok, true,
          `deploy Apply: ${deployed.reason || deployed.message || "ok"}`);
        const deployReplay = await roomRuntime.replayRoom({ roomId });
        assert.equal(deployReplay.ok, true,
          `deploy Replay: ${deployReplay.reason || "ok"}`);
        assert.equal(deployReplay.matchesCurrent, true);
        const postDeploy = await roomStore.loadRoom(roomId);
        const deployedPiece = postDeploy.envelope.state.pieces.find((piece) => (
          piece.id === selectedDeploy.domain.pieceId));
        assert.equal(deployedPiece?.isOnField, true,
          "the deployed Unit must be on the persisted battlefield");
        signedRoomDeploy = { actionType: "deploy",
          prerequisiteActionType: choose.action.actionType,
          prerequisiteReceiptHash: hashStarcraftTmgContract(chosen.receipt),
          pieceId: selectedDeploy.domain.pieceId,
          optionId: selectedDeploy.optionId,
          selectionPolicy: selectedDeploy.selectionPolicy,
          receiptHash: hashStarcraftTmgContract(deployed.receipt),
          stateRevision: postDeploy.stateRevision,
          replayReceiptCount: deployReplay.receiptCount,
          replayMatchesCurrent: deployReplay.matchesCurrent,
          onFieldModelCount: deployedPiece.models.filter((model) => (
            model.isOnField !== false && model.isDestroyed !== true)).length };
        if (LEGAL_RAMP_PREFIX) {
          const prefixStartedAt = Date.now();
          const ramp = plannedRamp || fightingSpiritRoutes.routes.find((entry) =>
            entry.accessPointId === "semantic:ramp_nw_south");
          assert.ok(ramp, "current candidate must contain the selected ramp route");
          const targetId = RAMP_PIECE_ID;
          const trace = [];
          const stageTimings = [];
          let currentStep = 0;
          const measured = async (stage, action) => {
            const begin = Date.now();
            const result = await action();
            const row = { step: currentStep, stage, elapsedMs: Date.now() - begin };
            stageTimings.push(row);
            if (SHORT_TOPOLOGY_RAMP_PREFIX) console.log(`short-prefix stage ${JSON.stringify(row)}`);
            return result;
          };
          let rampStatus = "step_limit";
          for (let step = 1; step <= (SHORT_TOPOLOGY_RAMP_PREFIX ? 32 : 96); step += 1) {
            currentStep = step;
            if (SHORT_TOPOLOGY_RAMP_PREFIX && Date.now() - prefixStartedAt > 600_000) {
              rampStatus = "bounded_prefix_wall_clock_limit";
              break;
            }
            const current = await roomStore.loadRoom(roomId);
            const currentState = current.envelope.state;
            const actor = currentState.pieces.find((piece) =>
              piece.id === targetId);
            const model = actor?.models.find((entry) =>
              entry.isOnField !== false && entry.isDestroyed !== true);
            if (!model) {
              rampStatus = "medic_not_on_field";
              break;
            }
            if (model.elevation === "high") {
              rampStatus = "ramp_applied";
              break;
            }
            if (Number(currentState.round) > 4) {
              rampStatus = "round_limit";
              break;
            }
            const sideKey = currentState.activeSideKey
              || currentState.firstPlayerSideKey;
            if (!["player1", "player2"].includes(sideKey)) {
              rampStatus = `no_active_side:${String(sideKey)}`;
              break;
            }
            const credential = created.credentials[`${sideKey}Supervisor`];
            const available = await measured("legal_space", () => roomRuntime.legalSpace({ roomId,
              seatToken: credential.seatToken }));
            assert.equal(available.ok, true,
              `prefix LegalSpace: ${available.reason || "ok"}`);
            let proposal = null;
            let selectedPreview = null;
            let selectedActionType = null;
            let attemptedRampReason = null;
            if (sideKey === RAMP_SIDE_KEY) {
              const spatialAction = SHORT_TOPOLOGY_RAMP_PREFIX && currentState.phase === "assault"
                ? "run" : "move";
              const moveDomain = available.legalSpace.parameterDomains?.find(
                (entry) => entry.actionType === spatialAction
                  && entry.pieceId === targetId);
              if (moveDomain) {
                const routeStart = ramp.path[0];
                const modelStart = { xMilliInches: Math.round(
                  Number(model.xInches) * 1000),
                yMilliInches: Math.round(Number(model.yInches) * 1000) };
                const approach = Math.hypot(
                  modelStart.xMilliInches - routeStart.xMilliInches,
                  modelStart.yMilliInches - routeStart.yMilliInches);
                const routeLength = ramp.path.slice(1).reduce((sum, point,
                  index) => sum + Math.hypot(
                    point.xMilliInches - ramp.path[index].xMilliInches,
                    point.yMilliInches - ramp.path[index].yMilliInches), 0);
                if (approach + routeLength <= Number(moveDomain.sourceDomain
                  ?.constraints?.maxDistanceMilliInches || 0)) {
                  const includeStart = approach > 1;
                  const leadingPath = (includeStart ? ramp.path : ramp.path.slice(1))
                    .map((point) => ({ ...point, supportTerrainIds: [],
                      rotationDegrees: 0 }));
                  const elevationTransitions = [{ segmentIndex: ramp.transitionIndex
                    + (includeStart ? 1 : 0), accessPointId: ramp.accessPointId }];
                  const formationOptions = await measured("ramp_formation_search", () => searchStarcraftTmgLegalFormationOptionsV1({
                    state: currentState, domain: moveDomain,
                    request: { maximumOptions: 4,
                      maximumCandidateAttempts: 96,
                      preferredAnchor: ramp.path.at(-1),
                      leadingPath, elevationTransitions,
                      formationElevation: ramp.path.at(-1).elevation,
                      formationObjectives: [{ kind: "compact", weight: 1,
                        targetIds: [] }] },
                    instantiate: (...args) => rulesRuntime.instantiate(...args),
                    instantiateOptions: {
                      matchBinding: current.envelope.matchBinding },
                  }));
                  const trialParameters = formationOptions.formationOptions
                    ?.map((option) => option.canonicalParameters)
                    || [];
                  for (const parameters of trialParameters) {
                    const candidate = await measured("ramp_preview", () => roomRuntime.previewAction({ roomId,
                      seatToken: credential.seatToken,
                      proposal: { kind: "parameterized",
                        domainId: moveDomain.domainId, parameters },
                      occurredAt: now() }));
                    if (candidate.ok) {
                      proposal = { kind: "parameterized",
                        domainId: moveDomain.domainId, parameters };
                      selectedPreview = candidate;
                      selectedActionType = `${spatialAction}_ramp`;
                      break;
                    }
                    attemptedRampReason = candidate.reason
                      || candidate.message || "unknown";
                  }
                  if (trialParameters.length === 0) attemptedRampReason =
                    "no_legal_companion_formation_near_ramp";
                } else {
                  attemptedRampReason = "printed_move_distance_shortfall";
                }
                if (!proposal) {
                  const approachOptions = await measured("approach_formation_search", () => searchStarcraftTmgLegalFormationOptionsV1({
                    state: currentState, domain: moveDomain,
                    request: { maximumOptions: 1,
                      maximumCandidateAttempts: 96,
                      preferredAnchor: routeStart,
                      formationObjectives: [{ kind: "advance", weight: 1,
                        targetIds: [] }] },
                    instantiate: (...args) => rulesRuntime.instantiate(...args),
                    instantiateOptions: {
                      matchBinding: current.envelope.matchBinding },
                  }));
                  const option = approachOptions.formationOptions?.[0];
                  if (option) {
                    proposal = { kind: "parameterized",
                      domainId: moveDomain.domainId,
                      parameters: option.canonicalParameters };
                    selectedActionType = `${spatialAction}_approach`;
                  } else {
                    attemptedRampReason = `${attemptedRampReason || "no_direct_ramp"}`
                      + `;approach:${JSON.stringify(approachOptions.diagnostics
                        || approachOptions.reason || null)}`;
                  }
                }
              }
            }
            if (!proposal) {
              const finish = available.legalSpace.parameterDomains?.find(
                (entry) => entry.actionType === "finish_activation");
              if (finish) {
                proposal = { kind: "parameterized",
                  domainId: finish.domainId, parameters: {} };
                selectedActionType = "finish_activation";
              }
            }
            if (!proposal) {
              const finite = available.legalSpace.finiteActions || [];
              const choose = (predicate) => finite.find((entry) =>
                predicate(entry.action));
              const selected = choose((action) =>
                action.actionType === "choose_first_actor"
                  && action.chosenFirstActorSideKey === RAMP_SIDE_KEY)
                || choose((action) => action.runtimeAdapter)
                || choose((action) => action.actionType
                  === "determine_mission_marker_control")
                || choose((action) => action.actionType
                  === "score_victory_points")
                || choose((action) => action.actionType
                  === "check_end_game_conditions")
                || choose((action) => action.actionType === "pass")
                || choose((action) => action.actionType === "hold")
                || finite[0];
              if (!selected) {
                const reserveDomains = (available.legalSpace
                  .parameterDomains || []).filter((entry) =>
                  entry.actionType === "deploy").sort((left, right) =>
                  Number(left.sourceDomain?.constraints?.modelProfiles?.length
                    || Infinity) - Number(right.sourceDomain?.constraints
                    ?.modelProfiles?.length || Infinity));
                for (const reserveDomain of reserveDomains) {
                  const reserveOptions = searchStarcraftTmgLegalFormationOptionsV1({
                    state: currentState, domain: reserveDomain,
                    request: { maximumOptions: 1,
                      maximumCandidateAttempts: 96,
                      formationObjectives: [{ kind: "compact", weight: 1,
                        targetIds: [] }] },
                    instantiate: (...args) => rulesRuntime.instantiate(...args),
                    instantiateOptions: {
                      matchBinding: current.envelope.matchBinding },
                  });
                  if (reserveOptions.optionCount > 0) {
                    proposal = { kind: "parameterized",
                      domainId: reserveDomain.domainId,
                      parameters: reserveOptions.formationOptions[0]
                        .canonicalParameters };
                    selectedActionType = `deploy:${reserveDomain.pieceId}`;
                    break;
                  }
                }
                if (!proposal) {
                  rampStatus = "no_legal_progress_action";
                  trace.push({ step, round: currentState.round,
                    phase: currentState.phase, sideKey,
                    attemptedRampReason,
                    parameterActionTypes: available.legalSpace
                      .parameterDomains?.map((entry) => entry.actionType) });
                  break;
                }
              } else {
                proposal = { kind: "finite", actionKey: selected.actionKey };
                selectedActionType = selected.action.actionType;
              }
            }
            const preview = selectedPreview || await measured("preview", () => roomRuntime.previewAction({ roomId,
              seatToken: credential.seatToken, proposal, occurredAt: now() }));
            assert.equal(preview.ok, true,
              `prefix ${selectedActionType} Preview: ${preview.reason || "ok"}`);
            const confirmed = await measured("confirm", () => roomRuntime.confirmPreview({ roomId,
              seatToken: credential.seatToken,
              previewId: preview.preview.previewId,
              previewToken: preview.preview.previewToken,
              previewContentHash: preview.preview.previewSeal.contentHash,
              occurredAt: now() }));
            assert.equal(confirmed.ok, true,
              `prefix ${selectedActionType} Confirm: ${confirmed.reason || "ok"}`);
            const lease = await measured("claim_control", () => roomRuntime.claimControl({ roomId,
              seatToken: credential.seatToken,
              sessionId: `ticket24-fighting-spirit-prefix-${sideKey}` }));
            assert.equal(lease.ok, true,
              `prefix ${selectedActionType} lease: ${lease.reason || "ok"}`);
            const applied = await measured("apply", () => roomRuntime.applyAction({ roomId,
              seatToken: credential.seatToken,
              previewId: preview.preview.previewId,
              confirmationId: confirmed.confirmation.confirmationId,
              leaseId: lease.controlLease.leaseId,
              leaseFence: lease.controlLease.leaseFence,
              expectedStateRevision: current.stateRevision,
              idempotencyKey: `ticket24-fighting-spirit-prefix-${step}`,
              occurredAt: now() }));
            assert.equal(applied.ok, true,
              `prefix ${selectedActionType} Apply: ${applied.reason || "ok"}`);
            trace.push({ step, round: currentState.round,
              phase: currentState.phase, sideKey,
              actionType: selectedActionType,
              attemptedRampReason,
              receiptHash: hashStarcraftTmgContract(applied.receipt),
              stateRevision: applied.room.stateRevision,
              modelStart: { xInches: model.xInches, yInches: model.yInches,
                elevation: model.elevation } });
            console.log(`prefix ${step}: round ${currentState.round}`
              + ` ${currentState.phase} ${sideKey} ${selectedActionType}`);
            if (SHORT_TOPOLOGY_RAMP_PREFIX) await writeFile(path.join(BUILD_ROOT,
              "short-prefix-checkpoint.json"), JSON.stringify({ bindingHash: binding.bindingHash,
              accessPointId: ramp.accessPointId, stageTimings, trace,
              elapsedMs: Date.now() - prefixStartedAt, providerCalls: 0, trainingTruth: false }, null, 2));
            if (["move_ramp", "run_ramp"].includes(selectedActionType)) {
              const afterRamp = await roomStore.loadRoom(roomId);
              const rampModel = afterRamp.envelope.state.pieces
                .find((piece) => piece.id === targetId)?.models
                .find((entry) => entry.id === model.id);
              rampStatus = rampModel?.elevation === "high"
                ? "ramp_applied" : "ramp_applied_without_high_endpoint";
              break;
            }
          }
          const prefixReplay = await measured("final_replay", () => roomRuntime.replayRoom({ roomId }));
          assert.equal(prefixReplay.ok, true,
            `prefix Replay: ${prefixReplay.reason || "ok"}`);
          assert.equal(prefixReplay.matchesCurrent, true);
          const finalRoom = await roomStore.loadRoom(roomId);
          const finalMedic = finalRoom.envelope.state.pieces.find((piece) =>
            piece.id === targetId);
          if (SEMANTIC_CANDIDATE && rampStatus === "ramp_applied") {
            assert.equal(finalMedic.models.filter(model => model.isOnField !== false
              && !model.isDestroyed).length, signedRoomDeploy.onFieldModelCount,
            "no casualty staging may shrink the candidate's deployed unit");
            assert.ok(finalMedic.models.filter(model => model.isOnField !== false
              && !model.isDestroyed).every(model => model.elevation === "high"),
            "the whole live unit, not just its leader, must reach the high surface");
          }
          signedRoomRampPrefix = { status: rampStatus,
            accessPointId: ramp.accessPointId,
            pieceId: targetId, sideKey: RAMP_SIDE_KEY,
            deploymentModelCount: signedRoomDeploy.onFieldModelCount,
            trace, stageTimings, stateRevision: finalRoom.stateRevision,
            elapsedMs: Date.now() - prefixStartedAt,
            replayReceiptCount: prefixReplay.receiptCount,
            replayMatchesCurrent: prefixReplay.matchesCurrent,
            finalModel: finalMedic?.models.map((entry) => ({
              id: entry.id, xInches: entry.xInches,
              yInches: entry.yInches, elevation: entry.elevation })) };
        }
      }
      if (WEB_ROOM_ONLY) {
        webRoomVisual = await captureRealWebRoomV1({ roomRuntime, roomId,
          mapSlug: slug, mapDisplayName: binding.displayName,
          expectedTerrainCount: state.board.terrain.length,
          requireOnFieldModels: WEB_ROOM_DEPLOY,
          expectedArtOverlays: state.board.battlefieldMapManifest.mapArtOverlays || [],
          wholeBoard: Boolean(SEMANTIC_CANDIDATE) });
      }
    }

    // 6. Fairness signature.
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
    // Signed candidate actions are new evidence. Do not repeat the unrelated
    // historical snapped-anchor fairness diagnostic that already ran.
    const topology = SEMANTIC_CANDIDATE ? null
      : evaluateBaseAwareTopology(geometry, { anchors, targets });
    const fair = topology?.fairnessSignature || {
      asymmetricAccessHardFailures: [], advisoryEvaluation: {} };
    assert.equal(fair.asymmetricAccessHardFailures.length, 0,
      `${slug}: no asymmetric access hard failures`);

    mapResults.push({ slug, seedId,
      ...(SEMANTIC_CANDIDATE ? { engagementScale,
        deploymentRecordKey: DEPLOYMENT_RECORD_KEY,
        quarterTargetPolicy: QUARTER_POLICY,
        fairnessDiagnosticStatus: "not_retested" } : {}),
      bindingHash: binding.bindingHash,
      overlayHash: overlay.receipt.overlayHash,
      roomFreezeHash: freeze.roomFreezeHash,
      terrainPieces: state.board.terrain.length,
      markersPlaced: markers.length,
      markerElevations: Object.fromEntries(markers.map((marker) => [
        marker.number, marker.elevation])),
      policy: { everyBaseEntersBothSides: policy.everyBaseEntersBothSides,
        everyTargetReachableByAtLeastOneBase:
          policy.everyRequiredTargetReachableByAtLeastOneCurrentBase,
        opposingSidesConnectedByAtLeastOneBase:
          policy.opposingSidesConnectedByAtLeastOneCurrentBase,
        strictUniversalConnectivity:
          policy.strictUniversalConnectivityForEveryCurrentBase },
      chassisConnectedBaseIds: policy.opposingSidesConnectedBaseIds,
      quarterProbeAdjustments: freeze.quarterProbeAdjustments,
      markerSupportMerges: freeze.markerSupportMergesInAuditView,
      elevationPortalCount: freeze.elevationPortalCount,
      kernelContextPlanHash: kernelCert?.planHash || null,
      rampProbe,
      ...(signedRoomAction ? { signedRoomAction } : {}),
      ...(signedRoomDeploy ? { signedRoomDeploy } : {}),
      ...(signedRoomRampPrefix ? { signedRoomRampPrefix } : {}),
      ...(webRoomVisual ? { webRoomVisual } : {}),
      agentQueryOk: true,
      fairnessHardFails: SEMANTIC_CANDIDATE ? null : fair.asymmetricAccessHardFailures.length,
      fairnessAdvisoryOut: Object.entries(fair.advisoryEvaluation)
        .filter(([, ok]) => !ok).map(([key]) => key),
      supersededTwoLayerFreezeCode: freeze.supersededTwoLayerFreezeCode,
      oldRouteStatus: matrix?.maps.find((entry) => entry.seedId === seedId)
        ?.status || null,
      elapsedMs: Date.now() - t0 });
    await check(ROOM_REPLAY_ONLY
      ? `map-${slug}-signed-room-action-replay`
      : `map-${slug}-room-rules-agent-accepted`, async () => ({
      roomFreezeHash: freeze.roomFreezeHash.slice(0, 16),
      terrainPieces: state.board.terrain.length,
      rampProbe: rampProbe.status,
      ...(signedRoomAction ? { signedRoomAction } : {}),
      ...(signedRoomDeploy ? { signedRoomDeploy } : {}),
      ...(signedRoomRampPrefix ? { signedRoomRampPrefix } : {}),
      ...(webRoomVisual ? { webRoomVisual } : {}),
      elapsedMs: Date.now() - t0 }));
    mark(`${slug}-done`);
  }
  }

  if (ROOM_REPLAY_ONLY) {
    const report = { gate: SEMANTIC_CANDIDATE
      ? `ticket-24-${SEMANTIC_CANDIDATE}-signed-product-room-prefix`
      : LEGAL_RAMP_PREFIX
      ? "ticket-24-fighting-spirit-v3-legal-ramp-prefix"
      : FIGHTING_SPIRIT_V3_CANDIDATE
      ? "ticket-24-fighting-spirit-v3-real-web-room-deploy"
      : WEB_ROOM_DEPLOY
      ? "ticket-24-slice-254r8-16-daybreak-v4-real-web-room-deploy"
      : WEB_ROOM_ONLY
      ? "ticket-24-slice-254r8-16-daybreak-v4-real-web-room"
      : "ticket-24-slice-254r8-16-daybreak-v4-signed-room",
      generatedAt: SEMANTIC_CANDIDATE ? "2026-10-03" : FIGHTING_SPIRIT_V3_CANDIDATE
        ? "2026-10-01" : "2026-09-29", checks, checkCount: checks.length,
      maps: mapResults, providerCalls: 0, trainingTruth: false,
      ...(SEMANTIC_CANDIDATE ? { candidateGalleryPromoted: false,
        sourceBindingModule: CANDIDATE_BINDING,
        priorRouteReportHash: JSON.parse(readFileSync(path.resolve(ROOT,
          CANDIDATE_CLEARANCE_REPORT), "utf8")).reportHash }
        : FIGHTING_SPIRIT_V3_CANDIDATE ? {
        priorRampAdmissionHash: JSON.parse(readFileSync(path.join(ROOT,
          "build/ticket-24-fighting-spirit-v3-all-gates-sqlite-v1/"
            + "admission-report.json"), "utf8")).admissionHash,
        candidateGalleryPromoted: false,
      } : { priorRampRoomReportHash:
        "4195cd02f6ab2a5bbb524fd40d7e8dccd99e3fee784425e49f33357383dc512f" }),
      ...(LEGAL_RAMP_PREFIX ? { rampPrefixAccepted: mapResults.every(
        (entry) => entry.signedRoomRampPrefix?.status === "ramp_applied") }
        : {}),
      note: SEMANTIC_CANDIDATE
        ? "Explicit same-scale official deployment and candidate binding in a fresh isolated product Room. Signed multi-model deployment, optional legal ramp prefix, SQLite Replay and actual Expo Web; not a full match, cross-process recovery or gallery promotion."
        : LEGAL_RAMP_PREFIX
        ? "Continuous legal Room prefix from official start through Medic deployment and subsequent finite/Move actions; see signedRoomRampPrefix.status for whether the NW ramp was actually reached. This does not prove multi-model formation or gallery promotion."
        : FIGHTING_SPIRIT_V3_CANDIDATE
        ? "Current V3.1 Fighting Spirit candidate: signed round start, "
          + "initiative and legal deployment, with an Expo Web room capture. "
          + "It remains isolated from the old gallery; legal-prefix ramp "
          + "movement and complete formation are not proved."
        : WEB_ROOM_DEPLOY
        ? "A Rules-instantiated deployment was signed and replayed in the candidate Room; its on-field bases were inspected in the actual Expo battle page. Ramp movement within Room remains unproven."
        : WEB_ROOM_ONLY
        ? "The actual Expo battle page uses a candidate Room and map overlays; no deployed models are presumed."
        : "This signed finite setup action proves Room persistence/replay, not a ramp move in Room." };
    report.reportHash = createHash("sha256")
      .update(JSON.stringify({ ...report, reportHash: undefined }))
      .digest("hex");
    await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));
    console.log(`\n${LEGAL_RAMP_PREFIX && !report.rampPrefixAccepted
      ? "INCOMPLETE" : "PASS"} ${checks.length}/${checks.length}`
      + " signed Room checks");
    console.log(`report: ${path.relative(ROOT, REPORT_PATH)}`);
    console.log(`reportHash ${report.reportHash}`);
    if (LEGAL_RAMP_PREFIX && !report.rampPrefixAccepted) process.exitCode = 1;
    return;
  }

  // 7. Screenshots per map.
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
        if (DAYBREAK_V4_CANDIDATE) {
          await page.waitForFunction(() => {
            const overlays = [...document.querySelectorAll(
              '[data-testid^="semantic-map-art-overlay-"]')];
            return overlays.length === 2 && overlays.every((element) => {
              const image = element instanceof HTMLImageElement ? element
                : element.querySelector("img");
              return image instanceof HTMLImageElement
                && image.complete && image.naturalWidth > 0;
            });
          }, { timeout: 60_000 });
        }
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
    gate: SCREENSHOT_REFRESH_ONLY
      ? "ticket-24-slice-254r8-16-daybreak-v4-art-visual"
      : DAYBREAK_V4_CANDIDATE
      ? "ticket-24-slice-254r8-16-daybreak-v4-candidate-room-acceptance"
      : "ticket-24-slice-254r8-11-standard-semantic-room-acceptance",
    generatedAt: DAYBREAK_V4_CANDIDATE ? "2026-09-29" : "2026-09-26",
    standardMapCount: mapEntries.length,
    checks, checkCount: checks.length, timings,
    regressionControl: DAYBREAK_V4_CANDIDATE
      ? "registered v3 hash remains distinct; no historical Room changed"
      : "lost-temple old-route boot reproduces R8-9 manifest hashes",
    ...(SCREENSHOT_REFRESH_ONLY ? {
      roomEvidence: "reused unchanged prior candidate room acceptance report; no Room action or rule gate rerun",
      priorRoomReportHash: "4195cd02f6ab2a5bbb524fd40d7e8dccd99e3fee784425e49f33357383dc512f" } : {}),
    maps: mapResults, screenshots,
    browserErrorCount: browserErrors.length,
    nonStandardMapsOutOfScope: DAYBREAK_V4_CANDIDATE ? 19 : 11,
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

main().catch(async (error) => {
  if (DAYBREAK_V4_CANDIDATE && error?.reachabilityAudit) {
    const diagnosticPath = path.join(BUILD_ROOT,
      "semantic-reachability-failure.json");
    await mkdir(BUILD_ROOT, { recursive: true });
    await writeFile(diagnosticPath, JSON.stringify({
      gate: "ticket-24-daybreak-exact-terrain-failure-diagnostic",
      failure: String(error.message),
      audit: error.reachabilityAudit,
      providerCalls: 0, trainingTruth: false,
    }, null, 2));
    console.error(`reachability diagnostic: ${path.relative(ROOT,
      diagnosticPath)}`);
  }
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
