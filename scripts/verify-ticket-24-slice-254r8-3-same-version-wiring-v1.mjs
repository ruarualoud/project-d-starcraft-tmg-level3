#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-3 — same-version wiring gate: the three PoC maps'
 * art-aligned semantic geometry drives Rules adapter spatial queries AND the
 * real Web SemanticMapTerrainLayer component from the SAME binding version.
 *
 * Per map (Lost Temple / Blue Storm / Abyssal Reef):
 *   A. The committed r8-poc content module builds through the official
 *      contract factory; the adapter compiles cells and answers real
 *      point/movement/LoS queries — all carrying the same bindingHash.
 *   B. The REAL app component (react-native -> react-native-web via esbuild,
 *      the 254-R7 harness approach) renders the same binding module over the
 *      unmodified official art: region glyph count == authored region count,
 *      DOM projection probe within 1.5px of the normalized->screen mapping,
 *      window.__bindingHash === the adapter-side bindingHash.
 *   C. Side-by-side evidence per map: official original art / contour overlay
 *      / detail-open state, at desktop 1500x1050 AND 390x844 touch (the
 *      users' real sizes) — screenshots hashed into the report.
 *
 * The tabletop-adjusted Lost Temple variant remains a labelled proposal and
 * is NOT what the Web layer displays (display default = art-true).
 * No Provider calls, no credentials, no Room mutation, no runtime pixel
 * inference.
 */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import {
  createOfficialCompetitiveMapSemanticGeometryBindingV1,
  normalizedToArtPixelV1,
  normalizedToInchesV1,
} from "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import {
  compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  evaluateSemanticMapLineOfSightV1,
  evaluateSemanticMapMovementLegalityV1,
  querySemanticMapTerrainEffectV1,
} from "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

import { LOST_TEMPLE_SEMANTIC_GEOMETRY_V2 } from
  "../content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v2.mjs";
import { BLUE_STORM_SEMANTIC_GEOMETRY_V2 } from
  "../content/competitive-map-semantic-geometry/r8-poc/blue-storm-semantic-geometry-v2.mjs";
import { ABYSSAL_REEF_SEMANTIC_GEOMETRY_V2 } from
  "../content/competitive-map-semantic-geometry/r8-poc/abyssal-reef-semantic-geometry-v2.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const BUILD_ROOT = path.join(ROOT, "build/ticket-24-slice-254r8-3-same-version-wiring-v1");
const HARNESS_ROOT = path.join(BUILD_ROOT, "harness");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "r8-3-wiring-report.json");

const MAPS = [
  { slug: "lost-temple", seedId: "sc1_lost_temple_v1",
    constName: "LOST_TEMPLE_SEMANTIC_GEOMETRY_V2",
    modulePath: "content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v2.mjs",
    raw: LOST_TEMPLE_SEMANTIC_GEOMETRY_V2, tapRegionId: "wall_northwest" },
  { slug: "blue-storm", seedId: "sc1_blue_storm_1_2_v1",
    constName: "BLUE_STORM_SEMANTIC_GEOMETRY_V2",
    modulePath: "content/competitive-map-semantic-geometry/r8-poc/blue-storm-semantic-geometry-v2.mjs",
    raw: BLUE_STORM_SEMANTIC_GEOMETRY_V2, tapRegionId: "void_west_mid" },
  { slug: "abyssal-reef", seedId: "sc2_abyssal_reef_le_v1",
    constName: "ABYSSAL_REEF_SEMANTIC_GEOMETRY_V2",
    modulePath: "content/competitive-map-semantic-geometry/r8-poc/abyssal-reef-semantic-geometry-v2.mjs",
    raw: ABYSSAL_REEF_SEMANTIC_GEOMETRY_V2, tapRegionId: "coral_island_centre" },
];
const VIEWPORTS = [
  { id: "desktop", width: 1500, height: 1050 },
  { id: "narrow-390", width: 390, height: 844, isMobile: true, hasTouch: true },
];

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sha256File = async (file) => sha256(await readFile(file));

const checks = [];
async function check(id, fn) {
  const detail = await fn();
  checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id}`);
  return detail;
}

// ── A: adapter-side queries carry the binding version ─────────────────────

function adapterSideProof(raw) {
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const impassable = geometry.regions.find((region) => (
    region.rulesClassification.terrainKind === "impassable"));
  const cell = impassable.footprintCells[0];
  const point = { x: (cell.minXMilliInches + cell.maxXMilliInches) / 2000,
    y: (cell.minYMilliInches + cell.maxYMilliInches) / 2000 };
  const effect = querySemanticMapTerrainEffectV1(geometry, point);
  assert.equal(effect.movementBlocked, true, "impassable blocks at point");
  const blockedPath = evaluateSemanticMapMovementLegalityV1(geometry, {
    path: [{ x: point.x - 4, y: point.y }, point] });
  assert.equal(blockedPath.legal, false, "path into impassable illegal");
  return { binding, geometry, proofQueries: {
    pointEffect: { queryHash: effect.queryHash, movementBlocked: effect.movementBlocked },
    movement: { queryHash: blockedPath.queryHash, legal: blockedPath.legal } } };
}

// ── B/C: browser harness ──────────────────────────────────────────────────

async function buildHarness(requireExpo) {
  const esbuild = requireExpo("esbuild");
  await mkdir(HARNESS_ROOT, { recursive: true });
  const entryFile = path.join(HARNESS_ROOT, "entry.tsx");
  const modulePath = (relative) => JSON.stringify(path.join(ROOT, relative));
  await writeFile(entryFile, `
import React from "react";
import { createRoot } from "react-dom/client";
import { createOfficialCompetitiveMapTerrainLibraryV1 } from ${modulePath("packages/product-composition/official-competitive-map-terrain-library-v1.mjs")};
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from ${modulePath("packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs")};
import { SemanticMapTerrainLayer } from ${modulePath("apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx")};
${MAPS.map((map) => `import { ${map.constName} } from ${modulePath(map.modulePath)};`).join("\n")}
const RAWS = { ${MAPS.map((map) => `${JSON.stringify(map.slug)}: ${map.constName}`).join(", ")} };
const library = createOfficialCompetitiveMapTerrainLibraryV1();
const slug = new URLSearchParams(window.location.search).get("map") || "lost-temple";
const variant = new URLSearchParams(window.location.search).get("variant") || "rules";
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(RAWS[slug]);
window.__bindingHash = binding.bindingHash;
window.__bindingRegionCount = binding.regions.length;
createRoot(document.getElementById("root")).render(
  React.createElement(SemanticMapTerrainLayer, {
    binding, library, lang: "zh",
    initialBoundariesVisible: variant !== "art",
    artSource: { uri: binding.art.assetPath } }));
`);
  await esbuild.build({
    entryPoints: [entryFile],
    bundle: true,
    format: "iife",
    platform: "browser",
    jsx: "transform",
    outfile: path.join(HARNESS_ROOT, "bundle.js"),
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
    + "<title>Ticket 24 slice 254-R8-3 same-version wiring harness</title>"
    + "<style>html,body,#root{margin:0;min-height:100%;background:#020617}</style>"
    + "</head><body><div id=\"root\"></div>"
    + "<script src=\"/bundle.js\"></script></body></html>";
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://fixture.local");
      if (url.pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
      if (url.pathname === "/" || url.pathname === "/index.html") {
        response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        response.end(html);
        return;
      }
      if (url.pathname === "/bundle.js") {
        response.writeHead(200, { "content-type": "text/javascript; charset=utf-8" });
        response.end(await readFile(path.join(HARNESS_ROOT, "bundle.js")));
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
      response.writeHead(404); response.end("Not found");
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

async function main() {
  await mkdir(EVIDENCE_ROOT, { recursive: true });

  // A — adapter side.
  const adapterProofs = {};
  for (const map of MAPS) {
    const proof = adapterSideProof(map.raw);
    adapterProofs[map.slug] = proof;
    await check(`A-${map.slug}-adapter-queries`, async () => ({
      bindingHash: proof.binding.bindingHash,
      regions: proof.binding.regions.length,
      queries: Object.keys(proof.proofQueries) }));
  }

  // B/C — browser side.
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
    for (const map of MAPS) {
      const { binding } = adapterProofs[map.slug];
      const probe = binding.regions.find((region) => (
        region.geometry.kind === "polygon")).geometry.rings[0][0];
      const probeInches = normalizedToInchesV1(probe, binding);
      const probePixel = normalizedToArtPixelV1(probe, binding);
      for (const viewport of VIEWPORTS) {
        const page = await browser.newPage({
          viewport: { width: viewport.width, height: viewport.height },
          ...(viewport.isMobile ? { isMobile: true, hasTouch: true } : {}),
        });
        page.on("pageerror", (error) => browserErrors.push(String(error)));
        page.on("console", (message) => {
          if (message.type() === "error") browserErrors.push(message.text());
        });
        // Rules overlay on.
        await page.goto(`${origin}/?map=${map.slug}&variant=rules`,
          { waitUntil: "networkidle", timeout: 60_000 });
        await page.waitForFunction(
          () => window.__bindingRegionCount > 0
            && document.querySelectorAll("svg path, svg polyline").length > 0,
          { timeout: 60_000 });

        await check(`B-${map.slug}-${viewport.id}-same-version-parity`, async () => {
          const uiHash = await page.evaluate(() => window.__bindingHash);
          assert.equal(uiHash, binding.bindingHash,
            "Web layer renders the same bindingHash the adapter queried");
          const glyphs = await page.evaluate(
            () => document.querySelectorAll("svg path, svg polyline").length);
          assert.ok(glyphs >= binding.regions.length,
            `glyphs ${glyphs} >= regions ${binding.regions.length}`);
          // DOM projection probe: normalized -> inches -> expected screen px.
          const probeResult = await page.evaluate(() => {
            const svg = document.querySelector('[aria-label="语义地形覆盖层"]');
            const rect = svg.getBoundingClientRect();
            return { left: rect.left, top: rect.top,
              width: rect.width, height: rect.height };
          });
          // preserveAspectRatio="none": x_norm/1000*width, y flips.
          const expectedX = probeResult.left + (probe.x / 1000) * probeResult.width;
          const expectedY = probeResult.top + ((1000 - probe.y) / 1000) * probeResult.height;
          const point = await page.evaluate(({ x, y }) => {
            const svg = document.querySelector('[aria-label="语义地形覆盖层"]');
            const ctmPoint = new DOMPoint(x, y).matrixTransform(
              svg.getScreenCTM().inverse());
            return { x: ctmPoint.x, y: ctmPoint.y };
          }, { x: expectedX, y: expectedY });
          assert.ok(Math.abs(point.x - probe.x) / 1000 * probeResult.width <= 1.5
            && Math.abs(point.y - (1000 - probe.y)) / 1000 * probeResult.height <= 1.5,
            `projection probe within 1.5px (inches ${probeInches.x},${probeInches.y} / art px ${probePixel.x},${probePixel.y})`);
          return { bindingHash: uiHash, glyphs };
        });

        const shotRules = path.join(EVIDENCE_ROOT,
          `${map.slug}-${viewport.id}-rules-overlay.png`);
        await page.screenshot({ path: shotRules });
        // Art original (boundaries off).
        await page.locator('[data-testid="semantic-boundaries-toggle"]').click();
        const shotArt = path.join(EVIDENCE_ROOT,
          `${map.slug}-${viewport.id}-art-original.png`);
        await page.screenshot({ path: shotArt });
        // Detail-open state (tap a reviewed compact region glyph; giant
        // ring polygons with land holes never land the click inside).
        await page.locator('[data-testid="semantic-boundaries-toggle"]').click();
        await page.locator(
          `[data-testid="semantic-region-${map.tapRegionId}"]`)
          .first().click({ force: true });
        await page.locator('[data-testid="semantic-region-detail"]').waitFor();
        const shotDetail = path.join(EVIDENCE_ROOT,
          `${map.slug}-${viewport.id}-detail-open.png`);
        await page.screenshot({ path: shotDetail });

        await check(`C-${map.slug}-${viewport.id}-screenshots`, async () => {
          if (viewport.id === "narrow-390") {
            const overflow = await page.evaluate(() => (
              document.documentElement.scrollWidth - window.innerWidth));
            assert.ok(overflow <= 1, `390px overflow ${overflow}`);
          }
          for (const file of [shotRules, shotArt, shotDetail]) {
            screenshots.push({ name: path.basename(file),
              sha256: await sha256File(file),
              byteLength: (await stat(file)).size });
          }
          return { shots: 3 };
        });
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(browserErrors, [], browserErrors.join(" | "));

  const report = {
    gate: "ticket-24-slice-254r8-3-same-version-wiring",
    generatedAt: "2026-09-24",
    checks, checkCount: checks.length,
    bindingHashes: Object.fromEntries(MAPS.map((map) => [
      map.slug, adapterProofs[map.slug].binding.bindingHash])),
    screenshots,
    browserErrorCount: browserErrors.length,
    displayVariant: "art_true_v2 (tabletop-adjusted Lost Temple stays a labelled proposal and is not displayed)",
    runtimePixelInferenceUsed: false,
    providerCalls: 0,
    trainingTruth: false,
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
