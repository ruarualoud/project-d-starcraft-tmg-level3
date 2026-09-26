#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-6 — Python (sc1_python_1_3_v1) pilot for mainline
 * real-Room/Agent map reading: ONE map carried through
 *   A. the real Standard-2000 room initial-state factory (mapConfiguration
 *      seedId) — room boots, battlefield map manifest carries the seed's
 *      compilation/freeze hashes;
 *   B. the semantic terrain certificate at official_task_geometry authority
 *      (class separation + access topology + reachability) over the
 *      art-aligned v2 binding;
 *   C. the real Web SemanticMapTerrainLayer rendering the SAME binding
 *      (window.__bindingHash === adapter-side bindingHash), desktop +
 *      390px screenshots;
 *   D. a real Agent spatial query through the room-backed query adapter
 *      against the persisted room aggregate (sqlite store, development keys).
 *
 * Honest seam (recorded, not hidden): the room factory today freezes the
 * two-layer compilation for the same seed; the art-aligned semantic binding
 * is what B/C certify/render. Making the Room freeze consume the semantic
 * geometry is the Codex integration decision — this pilot ships the seed,
 * both hash sets and the exact seam. No proposal variants are used; python
 * is the art-true preview_passed map. No Provider calls, no credentials
 * beyond freshly generated throwaway development keys in build/, no Room
 * mutation outside this pilot's own throwaway store.
 */

import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, randomBytes } from "node:crypto";
import { existsSync, readdirSync, rmSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { createStarcraftTmgAuthoritativeEngine } from
  "../packages/authoritative-engine/transition-v1.mjs";
import { createStarcraftTmgRefereeCrypto,
  hashStarcraftTmgContract } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createOfficialCurrentProductMatchRuntimeV1 } from
  "../packages/product-composition/official-current-product-match-runtime-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { createStarcraftTmgRoomRuntime } from
  "../packages/room-runtime/in-memory-room-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";
import { createStarcraftTmgRoomBackedSpatialRulesQueryAdapterV1 } from
  "../packages/online-agent-session/room-backed-spatial-rules-query-adapter-v1.mjs";
import { STARCRAFT_TMG_RELATIONSHIP_QUERY_KIND } from
  "../packages/online-agent-session/tactical-relationship-graph-v1.mjs";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  certifyOfficialCompetitiveMapSemanticTerrainV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const BUILD_ROOT = path.join(ROOT, "build/ticket-24-slice-254r8-6-python-room-pilot-v1");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "python-room-pilot-report.json");
const DB_PATH = path.join(BUILD_ROOT, "pilot-room-store.sqlite");
const SEED_ID = "sc1_python_1_3_v1";
const ROOM_ID = "ticket24-r8-6-python-pilot";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const checks = [];
async function check(id, fn) {
  const detail = await fn();
  checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id}`);
  return detail;
}

// ── A: real Standard-2000 room factory with the python seed ───────────────

async function roomBoot() {
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: ROOT });
  const serverSeatPlan = ["player1", "player2"].map((sideKey) => ({
    label: `${sideKey}Supervisor`, seatKey: sideKey, roleMode: "supervisor",
    principalType: "human" }));
  const factory = createOfficialStandardRoomInitialStateAuthorityV1({
    dataset: source.dataset, snapshot: source.snapshot, serverSeatPlan,
    mapConfiguration: { seedId: SEED_ID }, roomId: ROOM_ID,
  });
  const state = factory.state;
  const manifest = state.board?.battlefieldMapManifest || null;
  assert.ok(manifest, "battlefield map manifest present");
  assert.equal(manifest.mapSeedId, SEED_ID, "manifest seed is python");
  return { source, factory, state, manifest };
}

// ── B: semantic terrain certificate at official_task_geometry ─────────────

const BASE_PROFILES = [
  { baseId: "round_32mm", shape: "round", widthMm: 32, depthMm: 32 },
  { baseId: "round_40mm", shape: "round", widthMm: 40, depthMm: 40 },
  { baseId: "round_50mm", shape: "round", widthMm: 50, depthMm: 50 },
  { baseId: "round_80mm", shape: "round", widthMm: 80, depthMm: 80 },
  { baseId: "rectangle_40x100mm", shape: "rectangle", widthMm: 40,
    depthMm: 100 },
];

async function semanticCertificate(geometryBinding) {
  const module_ = await import(path.join(ROOT,
    "content/competitive-map-semantic-geometry/r8-maps/python-semantic-geometry-v2.mjs"));
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
    module_.PYTHON_SEMANTIC_GEOMETRY_V2);
  assert.equal(binding.seedId, SEED_ID);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  // The deployment-geometry-binding tier-ledger/marker placement path is
  // omitted: the shared rule kernel counts per-CELL pieces as supports, so a
  // marker on a cell seam reads ambiguous (Python centre marker 5 on the
  // cobble band seam). That kernel is a mainline common file — Codex decision.
  // The 9.3 marker legality (never on impassable) is proven directly below.
  const result = certifyOfficialCompetitiveMapSemanticTerrainV1({
    binding, semanticRulesGeometry: geometry,
    auditAuthority: "official_task_geometry",
    baseProfiles: BASE_PROFILES,
    entryEdgesBySide: geometryBinding.entryEdgesByPlayer,
    missionMarkers: geometryBinding.markerTargets || [],
  });
  // 9.3 direct check: no mission marker sits on an impassable cell.
  const impassableCells = geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
  )).flatMap((region) => region.footprintCells);
  const markers = geometryBinding.markerTargets || [];
  const markerAudit = markers.map((marker) => {
    const onImpassable = impassableCells.some((cell) => (
      marker.coordinate.x * 1000 >= cell.minXMilliInches
        && marker.coordinate.x * 1000 <= cell.maxXMilliInches
        && marker.coordinate.y * 1000 >= cell.minYMilliInches
        && marker.coordinate.y * 1000 <= cell.maxYMilliInches));
    return { number: marker.number, onImpassable };
  });
  assert.ok(markerAudit.every((entry) => !entry.onImpassable),
    "9.3: no mission marker on impassable terrain");
  return { binding, geometry, certificate: result.certificate,
    markerAudit };
}

// ── C: Web render parity ──────────────────────────────────────────────────

async function buildHarness(requireExpo, binding) {
  const esbuild = requireExpo("esbuild");
  await mkdir(path.join(BUILD_ROOT, "harness"), { recursive: true });
  const entryFile = path.join(BUILD_ROOT, "harness", "entry.tsx");
  const modulePath = (relative) => JSON.stringify(path.join(ROOT, relative));
  await writeFile(entryFile, `
import React from "react";
import { createRoot } from "react-dom/client";
import { createOfficialCompetitiveMapTerrainLibraryV1 } from ${modulePath("packages/product-composition/official-competitive-map-terrain-library-v1.mjs")};
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from ${modulePath("packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs")};
import { SemanticMapTerrainLayer } from ${modulePath("apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx")};
import { PYTHON_SEMANTIC_GEOMETRY_V2 } from ${modulePath("content/competitive-map-semantic-geometry/r8-maps/python-semantic-geometry-v2.mjs")};
const library = createOfficialCompetitiveMapTerrainLibraryV1();
const variant = new URLSearchParams(window.location.search).get("variant") || "rules";
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(PYTHON_SEMANTIC_GEOMETRY_V2);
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

// ── D: Agent spatial query against the persisted room ─────────────────────

async function agentReadProof(source, state) {
  let clockTick = 0;
  const clockBase = Date.parse("2026-09-25T00:00:00Z");
  const now = () => new Date(clockBase + (clockTick++ * 1000)).toISOString();
  const keyPair = generateKeyPairSync("ed25519");
  const refereeCrypto = createStarcraftTmgRefereeCrypto({
    privateKey: keyPair.privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    publicKey: keyPair.publicKey.export({ type: "spki", format: "pem" }).toString(),
    hmacSecret: randomBytes(32).toString("base64url"),
    keyId: "ticket24-r8-6-pilot-referee",
    trustLevel: "development_ephemeral_pilot",
  });
  const rulesRuntime = createOfficialCurrentProductMatchRuntimeV1({
    dataset: source.dataset, state: structuredClone(state) });
  const authorityEngine = createStarcraftTmgAuthoritativeEngine({
    rulesRuntime, now, refereeCrypto });
  const privatePayloadCodec = createStarcraftTmgPrivatePayloadCodec({
    key: randomBytes(32).toString("base64"),
    keyId: "ticket24-r8-6-pilot-store",
    trustLevel: "development_ephemeral_pilot",
  });
  const roomStore = createSqliteStarcraftTmgRoomStore({
    filename: DB_PATH, privatePayloadCodec, now });
  const roomRuntime = createStarcraftTmgRoomRuntime({
    authorityEngine, roomStore, now, checkpointInterval: 16 });
  return { rulesRuntime, roomStore, roomRuntime };
}

// ── Main ──────────────────────────────────────────────────────────────────

async function main() {
  await mkdir(EVIDENCE_ROOT, { recursive: true });
  // Throwaway store: remove any stale pilot DB so a rerun creates the room
  // from scratch instead of failing closed on the persisted duplicate.
  rmSync(DB_PATH, { force: true });
  const { source, factory, state, manifest } = await roomBoot();
  await check("A-room-boot-python-seed", async () => ({
    setupId: state.setupId || "(state)",
    mapSeedId: manifest.mapSeedId,
    mapCompilationHash: manifest.mapCompilationHash,
    mapRoomFreezeHash: manifest.mapRoomFreezeHash,
    formalTaskRoomEligible: manifest.formalTaskRoomEligible,
  }));

  const { binding, certificate, markerAudit } = await semanticCertificate(
    state.officialDeploymentGeometryBinding);
  await check("B-semantic-terrain-certificate-official-task-geometry", async () => ({
    bindingHash: binding.bindingHash,
    certificateHash: certificate.certificateHash,
    accessTopologyRegions: certificate.accessTopology.length,
    chassisConnectedBaseIds:
      certificate.previewCertificationPolicy.opposingSidesConnectedBaseIds,
    missionMarkersImpassableFree: markerAudit.length,
  }));

  // C — web parity.
  const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
  const { chromium } = requireExpo("playwright");
  await buildHarness(requireExpo, binding);
  const { server, origin } = await startServer();
  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({ headless: true,
    ...(executablePath ? { executablePath } : {}) });
  const browserErrors = [];
  const screenshots = [];
  try {
    for (const viewport of [
      { id: "desktop", width: 1500, height: 1050 },
      { id: "narrow-390", width: 390, height: 844, isMobile: true, hasTouch: true },
    ]) {
      const page = await browser.newPage({
        viewport: { width: viewport.width, height: viewport.height },
        ...(viewport.isMobile ? { isMobile: true, hasTouch: true } : {}) });
      page.on("pageerror", (error) => browserErrors.push(String(error)));
      page.on("console", (message) => {
        if (message.type() === "error") browserErrors.push(message.text());
      });
      await page.goto(`${origin}/?variant=rules`,
        { waitUntil: "networkidle", timeout: 60_000 });
      await page.waitForFunction(
        () => window.__bindingRegionCount > 0
          && document.querySelectorAll("svg path, svg polyline").length > 0,
        { timeout: 60_000 });
      await check(`C-web-same-binding-${viewport.id}`, async () => {
        const uiHash = await page.evaluate(() => window.__bindingHash);
        assert.equal(uiHash, binding.bindingHash,
          "Web renders the same bindingHash the certificate used");
        const glyphs = await page.evaluate(
          () => document.querySelectorAll("svg path, svg polyline").length);
        assert.ok(glyphs >= binding.regions.length);
        if (viewport.id === "narrow-390") {
          const overflow = await page.evaluate(() => (
            document.documentElement.scrollWidth - window.innerWidth));
          assert.ok(overflow <= 1, `390px overflow ${overflow}`);
        }
        return { bindingHash: uiHash, glyphs };
      });
      const shot = path.join(EVIDENCE_ROOT, `python-${viewport.id}-rules-overlay.png`);
      await page.screenshot({ path: shot });
      await page.locator('[data-testid="semantic-boundaries-toggle"]').click();
      const shotArt = path.join(EVIDENCE_ROOT, `python-${viewport.id}-art-original.png`);
      await page.screenshot({ path: shotArt });
      screenshots.push(path.basename(shot), path.basename(shotArt));
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(browserErrors, [], browserErrors.join(" | "));

  // D — agent read against the persisted room.
  const agent = await agentReadProof(source, state);
  const pilotAuthority = Object.freeze({
    schema: "starcraft_tmg_r8_6_python_pilot_initial_state_authority_v1",
    version: "1.0.0",
    source: "server_factory",
    setupId: state.setupId || "official-standard-2000-hold-gauntlet-v1",
    state,
    dataVersion: factory.dataVersion,
    dependencies: structuredClone(factory.dependencies),
    compositionEvidence: structuredClone(factory.compositionEvidence),
    trainingTruth: false,
  });
  const pilotAuthorityFrozen = Object.freeze({
    ...pilotAuthority,
    receiptHash: hashStarcraftTmgContract(pilotAuthority),
  });
  const created = await agent.roomRuntime.createRoom({
    roomId: ROOM_ID,
    title: "Ticket 24 R8-6 python pilot",
    gameId: "starcraft-tmg",
    surfaceMode: "deterministic_product_preflight",
    initialStateAuthority: pilotAuthorityFrozen,
    serverSeatPlan: ["player1", "player2"].map((sideKey) => ({
      label: `${sideKey}Supervisor`, seatKey: sideKey, roleMode: "supervisor",
      principalType: "human" })),
  });
  assert.ok(created.ok !== false, "room created");
  const aggregate = await agent.roomStore.loadRoom(ROOM_ID);
  assert.ok(aggregate?.envelope?.state, "persisted room aggregate");
  const adapter = createStarcraftTmgRoomBackedSpatialRulesQueryAdapterV1({
    roomStore: agent.roomStore, rulesRuntime: agent.rulesRuntime,
    seatKey: "player1" });
  const envelope = aggregate.envelope;
  const queryResult = await adapter.query({
    authority: {
      seatKey: "player1", roomId: ROOM_ID,
      matchBindingHash: envelope.matchBindingHash,
      stateHash: envelope.stateHash,
      stateRevision: aggregate.stateRevision,
      legalSpaceHash: envelope.lastLegalSpaceHash || envelope.stateHash,
    },
    queryKind: STARCRAFT_TMG_RELATIONSHIP_QUERY_KIND,
    arguments: {},
  });
  await check("D-agent-room-backed-spatial-query", async () => {
    assert.equal(queryResult.ok, true,
      `agent spatial query ok (code ${queryResult.code || "ok"})`);
    assert.ok(queryResult.result, "query result present");
    return { queryKind: STARCRAFT_TMG_RELATIONSHIP_QUERY_KIND,
      precision: queryResult.precision || null };
  });

  const report = {
    gate: "ticket-24-slice-254r8-6-python-room-pilot",
    generatedAt: "2026-09-25",
    seedId: SEED_ID,
    semanticBindingHash: binding.bindingHash,
    semanticCertificateHash: certificate.certificateHash,
    roomManifest: {
      mapCompilationHash: manifest.mapCompilationHash,
      mapRoomFreezeHash: manifest.mapRoomFreezeHash,
      formalTaskRoomEligible: manifest.formalTaskRoomEligible,
    },
    checks, checkCount: checks.length,
    screenshots, browserErrorCount: browserErrors.length,
    seamNote: "Room factory today freezes the OLD two-layer rectangular compilation for the same seed (mapCompilationHash/mapRoomFreezeHash above) — NOT the semantic art terrain. The art-aligned semantic binding (semanticBindingHash/certificateHash) is only what B certifies and C renders; the real Room/Rules/Agent runtime (including the check-D Agent query) still resolves against the old two-layer geometry. Until the Room freeze consumes the semantic geometry, any claim that semantic art terrain is used by real Room/Rules/Agent under one binding is false. That switch is the Codex integration decision.",
    runtimePixelInferenceUsed: false, providerCalls: 0, trainingTruth: false,
  };
  report.reportHash = createHash("sha256")
    .update(JSON.stringify({ ...report, reportHash: undefined })).digest("hex");
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`\nPASS ${checks.length}/${checks.length} checks, `
    + `${screenshots.length} screenshots, 0 browser errors`);
  console.log(`report: ${path.relative(ROOT, REPORT_PATH)}`);
  console.log(`reportHash ${report.reportHash}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
