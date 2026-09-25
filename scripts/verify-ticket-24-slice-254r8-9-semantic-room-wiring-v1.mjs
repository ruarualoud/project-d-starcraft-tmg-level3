#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-9 — Lost Temple semantic-terrain wiring gate:
 * the registered v3 semantic binding is compiled and overlaid onto a REAL
 * Standard-2000 room-factory state (mapConfiguration sc1_lost_temple_v1),
 * then the REAL rule-atoms kernels prove, on that overlaid room state:
 *
 *   A  overlay build (bindingHash pinned to the committed acceptance registry)
 *   B  real room factory boot + overlay application (board terrain/agreement
 *      replaced, receipt attached, stale old-freeze fields labelled)
 *   C  kernel context acceptance: full agreement/piece verification through
 *      one certified open-ground move (terrainInteractions == piece count)
 *   D  blocking evidence on the overlaid room state:
 *      D1 ground path across northwest water  -> IMPASSABLE_MOVEMENT_FORBIDDEN
 *      D2 ground->high without access point   -> ACCESS_POINT_REQUIRED
 *      D3 mismatched access point             -> ACCESS_POINT_INVALID
 *      D4 constant-ground across cliff rim    -> IMPASSABLE_MOVEMENT_FORBIDDEN
 *   E  ramp connectivity:
 *      E1 temple traverse south->north certified (two access-point uses)
 *      E2 executor closed loop on the REAL overlaid room state
 *         (openPending -> enumerate -> instantiate -> apply): north plateau
 *         ramp climb ends with model coordinates AND elevation=high applied
 *   F  terrain effect: grass LOS batch (visible false, blocking terrain named)
 *      + control without grass (visible true) through the terrain-LOS kernel
 *   G  room persistence (throwaway sqlite) + Agent room-backed spatial query
 *   H  marker layer rebuild through official factories (honest ok/code) and
 *      the direct 9.3 check (no mission marker on impassable cells)
 *   I  named desktop/390px screenshots of the same binding (hash parity)
 *
 * Probe states inject one fixture-minted official Marine piece (sealed
 * development tranche, same source lock as the factory) as the actor; board
 * terrain layers are exactly the overlay rows. This is an integration
 * candidate, not product acceptance: Room factory ingestion of the semantic
 * geometry remains the Codex integration decision. 0 Provider calls, no
 * network, no credentials, no mainline/Rules edits, trainingTruth false.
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
import { createOfficialTerrainLosDataBundleV1 } from
  "../packages/source-data/official-terrain-los-data-bundle-v1.mjs";
import { createOfficialTerrainPieceV1,
  evaluateOfficialTerrainLineOfSightV1 } from
  "../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs";
import { certifyOfficialSpecialTerrainPlanV1,
  evaluateOfficialSpecialTerrainLineOfSightBatchV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs";
import { openOfficialSpecialTerrainRulesPendingV1,
  enumerateOfficialSpecialTerrainRulesV1,
  instantiateOfficialSpecialTerrainRulesV1,
  applyOfficialSpecialTerrainRulesV1 } from
  "../packages/rule-atoms/official-special-terrain-rules-executor-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialMarineChargeFixtureV2 } from
  "./support/official-marine-charge-fixture-v2.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";
import { buildSemanticRoomTerrainOverlayV1,
  applySemanticTerrainOverlayToRoomStateV1,
  tryRebuildSemanticMarkerLayerV1,
  overlayCells, farthestInteriorPointV1 } from
  "./support/ticket-24-slice-254r8-9-semantic-room-overlay-v1.mjs";
import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const BUILD_ROOT = path.join(ROOT, "build/ticket-24-slice-254r8-9-semantic-room-wiring-v1");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "semantic-room-wiring-report.json");
const DB_PATH = path.join(BUILD_ROOT, "wiring-room-store.sqlite");
const SEED_ID = "sc1_lost_temple_v1";
const ROOM_ID = "ticket24-r8-9-semantic-wiring-lost-temple";
const LT_MODULE = "../content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v3.mjs";

const timings = [];
const startedAt = Date.now();
const mark = (label) => timings.push({ label,
  atMs: Date.now() - startedAt,
  deltaMs: timings.length ? Date.now() - startedAt - timings.at(-1).atMs : 0 });
const checks = [];
async function check(id, fn) {
  const detail = await fn();
  checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id} (+${Date.now() - startedAt}ms)`);
  return detail;
}

// ── shared geometry helpers (deterministic search over the overlay board) ──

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

function mintActor(fixture, id, sideKey, startMilli) {
  const state = fixture.battleState({ activeSideKey: sideKey, pieces: [
    { id, sideKey, positions: [{ xInches: startMilli.x / 1000,
      yInches: startMilli.y / 1000 }] },
  ] });
  const piece = state.pieces[0];
  for (const model of piece.models) {
    model.elevation = "ground"; model.supportTerrainIds = [];
  }
  return piece;
}

function overlayProbeState(baseState, overlay, pieces, extras = {}) {
  const state = structuredClone(baseState);
  state.pieces = pieces;
  state.board.terrain = structuredClone(overlay.rows);
  state.board.specialTerrainAgreement = overlay.agreement;
  state.board.accessPoints = overlay.agreement.terrainEntries.flatMap((entry) => (
    entry.accessPoints.map((accessPoint) => ({
      accessPointId: accessPoint.accessPointId, role: accessPoint.role,
      footprint: structuredClone(accessPoint.footprint),
      connects: [...accessPoint.connects], terrainId: entry.terrainId,
      trainingTruth: false }))));
  Object.assign(state, extras);
  return state;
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

function movementCertificate(state, plan, terrainBundle) {
  return certifyOfficialSpecialTerrainPlanV1({ state, actor: state.pieces[0],
    procedureKind: "special_terrain_movement_check", plan,
    dataBundle: terrainBundle });
}

function expectReject(state, plan, terrainBundle, pattern) {
  try {
    movementCertificate(state, plan, terrainBundle);
  } catch (error) {
    const message = String(error?.message || error);
    assert.match(message, pattern, `expected ${pattern}, got ${message}`);
    return message.split(":").slice(0, 2).join(":");
  }
  assert.fail(`expected rejection ${pattern} but plan was certified`);
}

// ── browser harness (same approach as the R8-6 pilot) ─────────────────────

async function buildHarness(requireExpo) {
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
import { LOST_TEMPLE_SEMANTIC_GEOMETRY_V3 } from ${modulePath("content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v3.mjs")};
const library = createOfficialCompetitiveMapTerrainLibraryV1();
const variant = new URLSearchParams(window.location.search).get("variant") || "rules";
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(LOST_TEMPLE_SEMANTIC_GEOMETRY_V3);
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

// ── main ──────────────────────────────────────────────────────────────────

async function main() {
  await mkdir(EVIDENCE_ROOT, { recursive: true });
  rmSync(DB_PATH, { force: true });

  // A — overlay build pinned to the committed acceptance registry.
  const module_ = await import(LT_MODULE);
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
    module_.LOST_TEMPLE_SEMANTIC_GEOMETRY_V3);
  const registryEntry = R8_MAP_ACCEPTANCE_STATUS_V1["lost-temple"];
  assert.ok(registryEntry, "registry carries lost-temple");
  assert.equal(binding.seedId, SEED_ID);
  assert.equal(binding.bindingHash, registryEntry.bindingHash,
    "binding hash matches the committed acceptance registry");
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const overlay = buildSemanticRoomTerrainOverlayV1({ binding, geometry });
  mark("A-overlay-build");
  await check("A-overlay-build-pinned-to-registry", async () => ({
    bindingHash: binding.bindingHash,
    overlayHash: overlay.receipt.overlayHash,
    pieceCounts: overlay.receipt.pieceCounts,
    boardTerrainPieceCount: overlay.rows.length,
    accessPointCount: overlay.gateIndex.length,
    registryStatus: registryEntry.status,
  }));
  const nonGrassRects = overlay.rows.filter((row) => (
    row.terrainKind !== "grass")).map((row) => row.footprint);
  const clear = (x, y) => clearanceTo(nonGrassRects, x, y);

  // B — real Standard-2000 room factory boot with the LT seed + overlay.
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: ROOT });
  mark("B-source-lock-load");
  const serverSeatPlan = ["player1", "player2"].map((sideKey) => ({
    label: `${sideKey}Supervisor`, seatKey: sideKey, roleMode: "supervisor",
    principalType: "human" }));
  const factory = createOfficialStandardRoomInitialStateAuthorityV1({
    dataset: source.dataset, snapshot: source.snapshot, serverSeatPlan,
    mapConfiguration: { seedId: SEED_ID }, roomId: ROOM_ID });
  mark("B-factory-boot");
  const manifest = factory.state.board?.battlefieldMapManifest;
  assert.ok(manifest, "battlefield map manifest present");
  assert.equal(manifest.mapSeedId, SEED_ID);
  // Continuity with the recorded diagnosis probe (same inputs, same hashes).
  const probeRecord = JSON.parse(readFileSync(path.join(ROOT,
    "build/ticket-24-slice-254r8-9-diagnosis/probe-sc1_lost_temple_v1.json"),
    "utf8"));
  assert.equal(manifest.mapCompilationHash, probeRecord.mapCompilationHash,
    "factory boot reproduces the diagnosis-probe compilation hash");
  const overlaid = applySemanticTerrainOverlayToRoomStateV1(factory.state, overlay);
  assert.equal(overlaid.board.terrain.length, overlay.rows.length);
  assert.equal(overlaid.board.specialTerrainAgreement.agreementHash,
    overlay.agreement.agreementHash);
  await check("B-real-room-factory-boot-plus-overlay", async () => ({
    mapCompilationHash: manifest.mapCompilationHash,
    mapRoomFreezeHash: manifest.mapRoomFreezeHash,
    formalTaskRoomEligible: manifest.formalTaskRoomEligible,
    factoryBootMs: timings.find((entry) => entry.label === "B-factory-boot").deltaMs,
    overlaidTerrainPieces: overlaid.board.terrain.length,
    staleFieldsLabelled: overlay.receipt.roomStateFieldsStaleAfterOverlay.length,
  }));

  // Kernel/executor probe base: the REAL overlaid room state with one
  // fixture-minted official Marine actor injected (sealed tranche, same lock).
  const fixture = await createOfficialMarineChargeFixtureV2({ root: ROOT,
    runtimeHash: "0".repeat(64) });
  const terrainBundle = createOfficialTerrainLosDataBundleV1({
    dataset: fixture.dataset });
  assert.deepEqual(fixture.snapshot.dataVersions, {
    unitsVersion: "71", cardsVersion: "69", rulesVersion: "48" });
  // The room state's source-lock provenance lives in its Authority
  // dependencies, not as a state field; the executor's verifySourceAndData
  // reads state.officialDevelopmentTrancheSourceLockAudit, so probe states
  // carry the SAME sealed development tranche audit (identical lockHash,
  // asserted by the fixture) as a documented projection field.
  const probeExtras = { phase: "movement", rulesProcedureMode: true,
    officialDevelopmentTrancheSourceLockAudit: fixture.sourceLockAudit };
  assert.ok(overlaid.officialGameplayDataBundle,
    "real room state carries the gameplay data bundle");
  assert.ok(overlaid.officialTerrainLosDataBundle,
    "real room state carries the terrain LOS data bundle");

  // C — kernel context acceptance on the real overlaid room state.
  let openStart = null;
  for (let x = 30000; x <= 52000 && !openStart; x += 250) {
    for (let y = 4000; y <= 34000; y += 250) {
      if (clear(x, y) >= 1200 && clear(x + 2000, y) >= 1200) {
        openStart = { x, y }; break;
      }
    }
  }
  assert.ok(openStart, "open-ground probe point found");
  const cState = overlayProbeState(overlaid, overlay,
    [mintActor(fixture, "p1-actor", "player1", openStart)], probeExtras);
  const cPlan = movePlan(cState.pieces[0], "c-open-ground-move",
    [P(openStart.x, openStart.y, "ground"),
      P(openStart.x + 2000, openStart.y, "ground")]);
  const cCert = movementCertificate(cState, cPlan, terrainBundle);
  assert.equal(cCert.result.terrainInteractions.length, overlay.rows.length,
    "kernel verified EVERY overlay piece and the agreement in one pass");
  mark("C-kernel-context-acceptance");
  await check("C-kernel-context-accepts-full-overlay-board", async () => ({
    planHash: cCert.planHash,
    terrainInteractions: cCert.result.terrainInteractions.length,
    openGroundPoint: openStart,
  }));

  // D1 — ground path across northwest water is forbidden.
  const waterCells = overlayCells(geometry, (region) => (
    region.rulesClassification.terrainKind === "impassable"));
  let waterProbe = null;
  for (const entry of waterCells) {
    const cell = entry.cell;
    const cx = Math.round((cell.minXMilliInches + cell.maxXMilliInches) / 2);
    const cy = Math.round((cell.minYMilliInches + cell.maxYMilliInches) / 2);
    for (const d of [1500, 2000, 3000, 4000, 6000]) {
      const candidates = [
        { a: { x: cell.minXMilliInches - d, y: cy },
          b: { x: cell.maxXMilliInches + d, y: cy } },
        { a: { x: cx, y: cell.minYMilliInches - d },
          b: { x: cx, y: cell.maxYMilliInches + d } },
      ];
      for (const candidate of candidates) {
        if (candidate.a.x < 500 || candidate.b.x > 53500
          || candidate.a.y < 500 || candidate.b.y > 35500) continue;
        if (clear(candidate.a.x, candidate.a.y) >= 750
          && clear(candidate.b.x, candidate.b.y) >= 750) {
          waterProbe = { ...candidate, regionId: entry.regionId }; break;
        }
      }
      if (waterProbe) break;
    }
    if (waterProbe) break;
  }
  assert.ok(waterProbe, "water crossing probe found");
  const d1State = overlayProbeState(overlaid, overlay,
    [mintActor(fixture, "p1-actor", "player1", waterProbe.a)], probeExtras);
  const d1Code = expectReject(d1State, movePlan(d1State.pieces[0],
    "d1-water-crossing",
    [P(waterProbe.a.x, waterProbe.a.y, "ground"),
      P(waterProbe.b.x, waterProbe.b.y, "ground")]), terrainBundle,
    /^SPECIAL_TERRAIN_IMPASSABLE_MOVEMENT_FORBIDDEN/u);
  await check("D1-water-crossing-forbidden", async () => ({
    code: d1Code, regionId: waterProbe.regionId, probe: waterProbe }));

  // D2 — ground -> high without an access point is rejected.
  const moundInterior = farthestInteriorPointV1(geometry,
    "central_temple_mound", overlay.rows);
  const moundHigh = { x: mm(moundInterior.xInches), y: mm(moundInterior.yInches) };
  let d2Start = null;
  for (let d = 3000; d <= 9000 && !d2Start; d += 500) {
    const candidate = { x: moundHigh.x, y: moundHigh.y - d };
    if (candidate.y > 500 && clear(candidate.x, candidate.y) >= 750) {
      d2Start = candidate;
    }
  }
  assert.ok(d2Start, "D2 start point found");
  const d2State = overlayProbeState(overlaid, overlay,
    [mintActor(fixture, "p1-actor", "player1", d2Start)], probeExtras);
  const d2Code = expectReject(d2State, movePlan(d2State.pieces[0],
    "d2-elevation-without-access-point",
    [P(d2Start.x, d2Start.y, "ground"), P(moundHigh.x, moundHigh.y, "high")]),
    terrainBundle, /^SPECIAL_TERRAIN_ACCESS_POINT_REQUIRED/u);
  await check("D2-elevation-change-requires-access-point", async () => ({
    code: d2Code, targetRegion: "central_temple_mound" }));

  // E1 — temple traverse: south ramp up, north ramp down, certified.
  const e1Path = [P(27054, 14688, "ground"), P(26730, 17496, "ground"),
    P(26600, 18900, "high"), P(26700, 20300, "high"),
    P(27000, 21500, "ground"), P(27270, 23436, "ground")];
  const e1Transitions = [
    { segmentIndex: 1, accessPointId: "semantic:temple_ramp_south" },
    { segmentIndex: 3, accessPointId: "semantic:temple_ramp_north" }];
  assert.ok(clear(27054, 14688) >= 750 && clear(27270, 23436) >= 750,
    "E1 endpoints clear of pieces");
  const e1State = overlayProbeState(overlaid, overlay,
    [mintActor(fixture, "p1-actor", "player1", { x: 27054, y: 14688 })],
    probeExtras);
  const e1Cert = movementCertificate(e1State,
    movePlan(e1State.pieces[0], "e1-temple-traverse", e1Path, e1Transitions),
    terrainBundle);
  assert.deepEqual(e1Cert.result.accessPointUses.map((entry) => (
    entry.accessPointId)), ["semantic:temple_ramp_south", "semantic:temple_ramp_north"]);
  mark("E1-temple-traverse");
  await check("E1-temple-ramps-connect-ground-and-high", async () => ({
    planHash: e1Cert.planHash,
    accessPointUses: e1Cert.result.accessPointUses,
  }));

  // D3 — the same traverse with a mismatched access point is rejected.
  const d3State = overlayProbeState(overlaid, overlay,
    [mintActor(fixture, "p1-actor", "player1", { x: 27054, y: 14688 })],
    probeExtras);
  const d3Code = expectReject(d3State, movePlan(d3State.pieces[0],
    "d3-mismatched-access-point", e1Path, [
      { segmentIndex: 1, accessPointId: "semantic:temple_ramp_west" },
      { segmentIndex: 3, accessPointId: "semantic:temple_ramp_north" }]),
    terrainBundle, /^SPECIAL_TERRAIN_ACCESS_POINT_INVALID/u);
  await check("D3-mismatched-access-point-invalid", async () => ({ code: d3Code }));

  // D4 — constant-ground path across a cliff rim band is forbidden.
  const rimPiece = overlay.rows.find((row) => row.overlayRole === "cliff_rim"
    && row.semanticRegionId === "north_plateau");
  assert.ok(rimPiece, "north plateau rim piece present");
  const rimRect = rimPiece.footprint;
  let rimProbe = null;
  const rimCx = Math.round((rimRect.minXMilliInches + rimRect.maxXMilliInches) / 2);
  const rimCy = Math.round((rimRect.minYMilliInches + rimRect.maxYMilliInches) / 2);
  for (const d of [1000, 1500, 2500, 4000]) {
    const horizontal = { a: { x: rimRect.minXMilliInches - d, y: rimCy },
      b: { x: rimRect.maxXMilliInches + d, y: rimCy } };
    const vertical = { a: { x: rimCx, y: rimRect.minYMilliInches - d },
      b: { x: rimCx, y: rimRect.maxYMilliInches + d } };
    for (const candidate of [horizontal, vertical]) {
      if (candidate.a.x < 500 || candidate.b.x > 53500
        || candidate.a.y < 500 || candidate.b.y > 35500) continue;
      if (clear(candidate.a.x, candidate.a.y) >= 750
        && clear(candidate.b.x, candidate.b.y) >= 750) {
        rimProbe = candidate; break;
      }
    }
    if (rimProbe) break;
  }
  assert.ok(rimProbe, "rim crossing probe found");
  const d4State = overlayProbeState(overlaid, overlay,
    [mintActor(fixture, "p1-actor", "player1", rimProbe.a)], probeExtras);
  const d4Code = expectReject(d4State, movePlan(d4State.pieces[0],
    "d4-cliff-rim-crossing",
    [P(rimProbe.a.x, rimProbe.a.y, "ground"),
      P(rimProbe.b.x, rimProbe.b.y, "ground")]), terrainBundle,
    /^SPECIAL_TERRAIN_IMPASSABLE_MOVEMENT_FORBIDDEN/u);
  await check("D4-cliff-rim-crossing-forbidden", async () => ({
    code: d4Code, rimPieceId: rimPiece.id }));

  // E2 — executor closed loop on the REAL overlaid room state: climb the
  // north plateau ramp, apply, model coordinates and elevation change.
  const northGate = overlay.gateIndex.find((entry) => (
    entry.accessPointId === "semantic:north_plateau_ramp"));
  const northAgreementEntry = overlay.agreement.terrainEntries.find((entry) => (
    entry.accessPoints.some((ap) => ap.accessPointId === northGate.accessPointId)));
  const northAp = northAgreementEntry.accessPoints.find((ap) => (
    ap.accessPointId === northGate.accessPointId));
  const approachMilli = northGate.groundApproachPath.map((point) => ({
    x: mm(point.x), y: mm(point.y) }));
  const northInterior = farthestInteriorPointV1(geometry,
    "north_plateau", overlay.rows);
  const interiorMilli = { x: mm(northInterior.xInches),
    y: mm(northInterior.yInches) };
  const apCenter = { x: Math.round((northAp.footprint.minXMilliInches
    + northAp.footprint.maxXMilliInches) / 2),
    y: Math.round((northAp.footprint.minYMilliInches
      + northAp.footprint.maxYMilliInches) / 2) };
  assert.ok(clear(approachMilli[0].x, approachMilli[0].y) >= 700,
    "E2 start clear");
  const e2Path = [P(approachMilli[0].x, approachMilli[0].y, "ground"),
    ...approachMilli.slice(1).map((point) => P(point.x, point.y, "ground")),
    P(apCenter.x, apCenter.y, "high"),
    P(interiorMilli.x, interiorMilli.y, "high")];
  const e2Transitions = [{ segmentIndex: e2Path.length - 3,
    accessPointId: northGate.accessPointId }];
  const e2State = overlayProbeState(overlaid, overlay,
    [mintActor(fixture, "p1-climber", "player1", approachMilli[0])],
    probeExtras);
  const e2Plan = movePlan(e2State.pieces[0], "e2-north-plateau-climb",
    e2Path, e2Transitions);
  const e2Cert = movementCertificate(e2State, e2Plan, terrainBundle);
  assert.equal(e2Cert.result.accessPointUses[0].accessPointId,
    "semantic:north_plateau_ramp");
  const opened = openOfficialSpecialTerrainRulesPendingV1(e2State, {
    procedureKind: "special_terrain_movement_check", sideKey: "player1",
    actorUnitId: "p1-climber", candidatePlansComplete: true,
    rulesDenominatorComplete: true, candidatePlans: [e2Plan] });
  const { parameterDomains } = enumerateOfficialSpecialTerrainRulesV1(
    opened.state, {});
  assert.equal(parameterDomains.length, 1, "executor domain enumerated");
  const { action } = instantiateOfficialSpecialTerrainRulesV1(opened.state,
    parameterDomains[0],
    { choiceId: parameterDomains[0].constraints.choices[0].choiceId });
  const applied = applyOfficialSpecialTerrainRulesV1(opened.state, action);
  assert.equal(applied.ok, true);
  const climbed = applied.state.pieces.find((piece) => piece.id === "p1-climber")
    .models[0];
  assert.equal(climbed.xInches, northInterior.xInches);
  assert.equal(climbed.yInches, northInterior.yInches);
  assert.equal(climbed.elevation, "high",
    "executor apply raised the model to high ground");
  assert.equal(applied.state.lastSpecialTerrainRulesResolution.planHash,
    opened.pending.choices[0].planHash);
  mark("E2-executor-closed-loop");
  await check("E2-executor-loop-applies-ramp-climb-on-real-room-state",
    async () => ({
      planHash: opened.pending.choices[0].planHash,
      appliedTo: { xInches: climbed.xInches, yInches: climbed.yInches,
        elevation: climbed.elevation },
      agreementHash: e2State.board.specialTerrainAgreement.agreementHash,
    }));

  // F — terrain effect: grass blocks line of sight; control without grass.
  const grassCells = overlayCells(geometry, (region) => (
    region.rulesClassification.terrainKind === "grass"));
  const grassPieceIdByCell = new Map();
  for (const row of overlay.rows) {
    if (row.overlayRole === "grass_cell") {
      grassPieceIdByCell.set(`${row.footprint.minXMilliInches}:`
        + `${row.footprint.minYMilliInches}:${row.footprint.maxXMilliInches}:`
        + `${row.footprint.maxYMilliInches}`, row.id);
    }
  }
  let grassProbe = null;
  for (const entry of grassCells) {
    const cell = entry.cell;
    const width = cell.maxXMilliInches - cell.minXMilliInches;
    if (width < 2000) continue;
    const cx = Math.round((cell.minXMilliInches + cell.maxXMilliInches) / 2);
    const attacker = { x: cx, y: cell.maxYMilliInches + 1500 };
    const target = { x: cx, y: cell.minYMilliInches - 1500 };
    if (target.y < 500 || attacker.y > 35500) continue;
    if (clear(attacker.x, attacker.y) < 750 || clear(target.x, target.y) < 750) {
      continue;
    }
    const pieceId = grassPieceIdByCell.get(`${cell.minXMilliInches}:`
      + `${cell.minYMilliInches}:${cell.maxXMilliInches}:`
      + `${cell.maxYMilliInches}`);
    const fState = overlayProbeState(overlaid, overlay, [
      mintActor(fixture, "p1-actor", "player1", attacker),
      mintActor(fixture, "p2-target", "player2", target),
    ], { phase: "combat", rulesProcedureMode: true });
    let batch;
    try {
      batch = evaluateOfficialSpecialTerrainLineOfSightBatchV1({
        state: fState, dataBundle: terrainBundle, queries: [{
          queryId: "f-grass-los", actorUnitId: "p1-actor",
          attackerModelId: fState.pieces[0].models[0].id,
          targetUnitId: "p2-target",
          targetModelId: fState.pieces[1].models[0].id }] });
    } catch {
      continue; // sight corridor hits an unsupported trace; try the next cell
    }
    const result = batch.results[0].result;
    if (result.visible !== false || !result.blockingTerrainIds.includes(pieceId)) {
      continue;
    }
    // Control: same model pair, grass pieces removed, every remaining piece
    // adapted to ordinary exactly like the kernel's LOS adapter does.
    const control = structuredClone(fState);
    control.board.terrain = control.board.terrain
      .filter((terrain) => terrain.terrainKind !== "grass")
      .map((terrain) => createOfficialTerrainPieceV1({ id: terrain.id,
        terrainKind: "ordinary", size: terrain.size,
        footprint: terrain.footprint,
        standableHorizontalSurface: terrain.standableHorizontalSurface === true,
        openings: [] }));
    const controlResult = evaluateOfficialTerrainLineOfSightV1({
      state: control, attacker: control.pieces[0],
      attackerModelId: control.pieces[0].models[0].id,
      target: control.pieces[1],
      targetModelId: control.pieces[1].models[0].id,
      dataBundle: terrainBundle });
    if (controlResult.visible !== true) continue;
    grassProbe = { attacker, target, pieceId, regionId: entry.regionId,
      grassAssessments: result.grassAssessments.length,
      blockingTerrainIds: result.blockingTerrainIds,
      batchHash: batch.batchHash,
      controlVisible: controlResult.visible };
    break;
  }
  assert.ok(grassProbe, "grass LOS probe with true control found");
  mark("F-grass-los");
  await check("F-grass-blocks-los-control-visible", async () => grassProbe);

  // G — persistence + Agent room-backed spatial query over the overlaid room.
  let clockTick = 0;
  const clockBase = Date.parse("2026-09-26T00:00:00Z");
  const now = () => new Date(clockBase + (clockTick++ * 1000)).toISOString();
  const keyPair = generateKeyPairSync("ed25519");
  const refereeCrypto = createStarcraftTmgRefereeCrypto({
    privateKey: keyPair.privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    publicKey: keyPair.publicKey.export({ type: "spki", format: "pem" }).toString(),
    hmacSecret: randomBytes(32).toString("base64url"),
    keyId: "ticket24-r8-9-wiring-referee",
    trustLevel: "development_ephemeral_pilot",
  });
  const rulesRuntime = createOfficialCurrentProductMatchRuntimeV1({
    dataset: source.dataset, state: structuredClone(overlaid) });
  const authorityEngine = createStarcraftTmgAuthoritativeEngine({
    rulesRuntime, now, refereeCrypto });
  const privatePayloadCodec = createStarcraftTmgPrivatePayloadCodec({
    key: randomBytes(32).toString("base64"),
    keyId: "ticket24-r8-9-wiring-store",
    trustLevel: "development_ephemeral_pilot",
  });
  const roomStore = createSqliteStarcraftTmgRoomStore({
    filename: DB_PATH, privatePayloadCodec, now });
  const roomRuntime = createStarcraftTmgRoomRuntime({
    authorityEngine, roomStore, now, checkpointInterval: 16 });
  const wiringAuthority = Object.freeze({
    schema: "starcraft_tmg_r8_9_semantic_wiring_initial_state_authority_v1",
    version: "1.0.0",
    source: "server_factory",
    setupId: overlaid.setupId || "official-standard-2000-hold-gauntlet-v1",
    state: overlaid,
    dataVersion: factory.dataVersion,
    dependencies: structuredClone(factory.dependencies),
    compositionEvidence: structuredClone(factory.compositionEvidence),
    trainingTruth: false,
  });
  const wiringAuthorityFrozen = Object.freeze({ ...wiringAuthority,
    receiptHash: hashStarcraftTmgContract(wiringAuthority) });
  const created = await roomRuntime.createRoom({
    roomId: ROOM_ID,
    title: "Ticket 24 R8-9 semantic wiring (Lost Temple)",
    gameId: "starcraft-tmg",
    surfaceMode: "deterministic_product_preflight",
    initialStateAuthority: wiringAuthorityFrozen,
    serverSeatPlan,
  });
  assert.ok(created.ok !== false, "room created");
  const aggregate = await roomStore.loadRoom(ROOM_ID);
  assert.ok(aggregate?.envelope?.state, "persisted room aggregate");
  assert.equal(aggregate.envelope.state.board.specialTerrainAgreement
    .agreementHash, overlay.agreement.agreementHash,
    "persisted room carries the semantic overlay agreement");
  const adapter = createStarcraftTmgRoomBackedSpatialRulesQueryAdapterV1({
    roomStore, rulesRuntime, seatKey: "player1" });
  const queryResult = await adapter.query({
    authority: {
      seatKey: "player1", roomId: ROOM_ID,
      matchBindingHash: aggregate.envelope.matchBindingHash,
      stateHash: aggregate.envelope.stateHash,
      stateRevision: aggregate.stateRevision,
      legalSpaceHash: aggregate.envelope.lastLegalSpaceHash
        || aggregate.envelope.stateHash,
    },
    queryKind: STARCRAFT_TMG_RELATIONSHIP_QUERY_KIND,
    arguments: {},
  });
  assert.equal(queryResult.ok, true,
    `agent spatial query ok (code ${queryResult.code || "ok"})`);
  mark("G-room-persist-agent-query");
  await check("G-room-persisted-and-agent-query-reads-overlay-room",
    async () => ({
      queryKind: STARCRAFT_TMG_RELATIONSHIP_QUERY_KIND,
      persistedAgreementHash: aggregate.envelope.state.board
        .specialTerrainAgreement.agreementHash,
      stateRevision: aggregate.stateRevision,
    }));

  // H — marker layer rebuild through official factories + direct 9.3 check.
  // Known honest finding (art-true v2 AND v3): the generic Hold Position
  // mission marker 2 at (42,12) falls inside the authored south_lake_system
  // impassable cells, so the marker layer must FAIL CLOSED
  // (SEMANTIC_OVERLAY_MARKER_ON_IMPASSABLE) — never silently repaired.
  // This is a map/mission ruling finding for the Codex integration review,
  // not something this wiring slice may fix by moving terrain or markers.
  const markerLayer = tryRebuildSemanticMarkerLayerV1({
    deploymentGeometryBinding: overlaid.officialDeploymentGeometryBinding,
    overlay, geometry });
  const markersOnImpassable = markerLayer.direct93
    .filter((entry) => entry.onImpassable).map((entry) => entry.number);
  assert.deepEqual(markersOnImpassable, [2],
    "9.3 direct: exactly marker 2 conflicts with the south lake");
  assert.equal(markerLayer.ok, false,
    "marker layer rebuild fails closed on the conflict");
  assert.equal(markerLayer.code, "SEMANTIC_OVERLAY_MARKER_ON_IMPASSABLE");
  mark("H-marker-layer");
  await check("H-marker-layer-fails-closed-on-marker2-south-lake", async () => ({
    ok: markerLayer.ok, code: markerLayer.code, detail: markerLayer.detail,
    markersOnImpassable,
    direct93Markers: markerLayer.direct93.length,
  }));

  // I — named screenshots of the same binding (desktop + 390px touch).
  const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
  const { chromium } = requireExpo("playwright");
  await buildHarness(requireExpo);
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
      const uiHash = await page.evaluate(() => window.__bindingHash);
      assert.equal(uiHash, binding.bindingHash,
        "Web renders the same bindingHash the overlay/kernel used");
      const glyphs = await page.evaluate(
        () => document.querySelectorAll("svg path, svg polyline").length);
      assert.ok(glyphs >= binding.regions.length);
      if (viewport.id === "narrow-390") {
        const overflow = await page.evaluate(() => (
          document.documentElement.scrollWidth - window.innerWidth));
        assert.ok(overflow <= 1, `390px overflow ${overflow}`);
      }
      const shot = path.join(EVIDENCE_ROOT,
        `lost-temple-${viewport.id}-semantic-overlay.png`);
      await page.screenshot({ path: shot });
      await page.locator('[data-testid="semantic-boundaries-toggle"]').click();
      const shotArt = path.join(EVIDENCE_ROOT,
        `lost-temple-${viewport.id}-boundaries-off.png`);
      await page.screenshot({ path: shotArt });
      screenshots.push(path.basename(shot), path.basename(shotArt));
      await check(`I-screenshot-${viewport.id}-binding-parity`, async () => ({
        bindingHash: uiHash, glyphs, files: [path.basename(shot),
          path.basename(shotArt)] }));
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(browserErrors, [], browserErrors.join(" | "));
  mark("I-screenshots");

  const report = {
    gate: "ticket-24-slice-254r8-9-semantic-room-wiring",
    generatedAt: "2026-09-26",
    seedId: SEED_ID,
    bindingHash: binding.bindingHash,
    semanticRulesGeometryHash: geometry.semanticRulesGeometryHash,
    overlayReceipt: overlay.receipt,
    roomManifest: {
      mapCompilationHash: manifest.mapCompilationHash,
      mapRoomFreezeHash: manifest.mapRoomFreezeHash,
      formalTaskRoomEligible: manifest.formalTaskRoomEligible,
    },
    checks, checkCount: checks.length, timings, screenshots,
    browserErrorCount: browserErrors.length,
    moundTopStandingRoomAdvisory: "central_temple_mound interior has zero clearance from gate pieces (farthestInteriorPoint clearance 0): the kernel forbids move endpoints on ordinary gate pieces, so models cannot END a move on the mound top under the current kernel contract; traversing it via both ramps is certified (E1). Recorded honestly as an overlay-design advisory for the Codex integration review.",
    markerConflictFinding: "HIGH (map/mission ruling needed): the generic Hold Position mission marker 2 at (42,12) lies inside the authored south_lake_system impassable cells under BOTH the art-true v2 and tabletop v3 Lost Temple bindings. The overlay marker layer fails closed (SEMANTIC_OVERLAY_MARKER_ON_IMPASSABLE). Neither terrain contours (art-true) nor marker coordinates (official mission data) were moved by this slice; resolution is an art/mission ruling in the Codex integration review.",
    seamNote: "The Room factory still freezes the OLD two-layer rectangular compilation (mapCompilationHash/mapRoomFreezeHash above); the semantic overlay replaces board.terrain/specialTerrainAgreement/accessPoints after boot and is what C–H prove against. Formal ingestion of the semantic geometry by the factory is the Codex integration decision.",
    integrationCandidateNotProductAcceptance: true,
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
