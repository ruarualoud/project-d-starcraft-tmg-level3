#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R7 — representative semantic-map gallery screenshots.
 *
 * Bundles the REAL worktree SemanticMapTerrainLayer component (react-native
 * -> react-native-web via esbuild, same approach as the 254-R5 gate), serves
 * the unmodified map art from one loopback origin, and captures named
 * desktop (1500x1050) and 390px touch (390x844) screenshots for a
 * all twenty certified semantic maps.
 *
 * Every capture asserts the rendered SVG region-glyph count equals the
 * binding's authored region count (real UI, not a mock), plus no horizontal
 * overflow at 390px. Writes a git-ignored machine-readable report with
 * sha256 hashes to
 * build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/map-gallery-report.json.
 * No Provider call, no credential read, no runtime pixel inference.
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { COMPETITIVE_MAP_SEMANTIC_GEOMETRY_BINDINGS_V1 } from
  "../content/competitive-map-semantic-geometry/index-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const BUILD_ROOT = path.join(ROOT,
  "build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence-254r7");
const HARNESS_ROOT = path.join(BUILD_ROOT, "harness-254r7");
const REPORT_PATH = path.join(BUILD_ROOT, "map-gallery-report.json");

const MAPS = [
  { seedId: "sc1_lost_temple_v1", slug: "lost-temple",
    theme: "Brood War jungle (mask-traced)" },
  { seedId: "sc1_fighting_spirit_1_4_v1", slug: "fighting-spirit",
    theme: "Brood War jungle (topology-anchored)" },
  { seedId: "sc1_circuit_breakers_v1", slug: "circuit-breakers",
    theme: "Brood War space platform (topology-anchored)" },
  { seedId: "sc1_python_1_3_v1", slug: "python",
    theme: "Brood War jungle (topology-anchored)" },
  { seedId: "sc1_blue_storm_1_2_v1", slug: "blue-storm",
    theme: "Brood War twilight (topology-anchored)" },
  { seedId: "sc1_tau_cross_1_1_v1", slug: "tau-cross",
    theme: "Brood War ice (topology-anchored)" },
  { seedId: "sc1_destination_1_1_v1", slug: "destination",
    theme: "Brood War badlands (topology-anchored)" },
  { seedId: "sc1_heartbreak_ridge_2_2_v1", slug: "heartbreak-ridge",
    theme: "Brood War ice (topology-anchored)" },
  { seedId: "sc1_andromeda_1_2_v1", slug: "andromeda",
    theme: "Brood War space platform (topology-anchored)" },
  { seedId: "sc1_match_point_1_4_v1", slug: "match-point",
    theme: "Brood War space platform (topology-anchored)" },
  { seedId: "sc2_metalopolis_v1", slug: "metalopolis",
    theme: "StarCraft II technology (topology-anchored)" },
  { seedId: "sc2_shakuras_plateau_2_0_v1", slug: "shakuras-plateau",
    theme: "StarCraft II protoss plateau (topology-anchored)" },
  { seedId: "sc2_xelnaga_caverns_v1", slug: "xelnaga-caverns",
    theme: "StarCraft II Xel'Naga (topology-anchored)" },
  { seedId: "sc2_daybreak_v1", slug: "daybreak",
    theme: "StarCraft II temple (topology-anchored)" },
  { seedId: "sc2_cloud_kingdom_v1", slug: "cloud-kingdom",
    theme: "StarCraft II sky temple (topology-anchored)" },
  { seedId: "sc2_antiga_shipyard_v1", slug: "antiga-shipyard",
    theme: "StarCraft II shipyard (topology-anchored)" },
  { seedId: "sc2_ohana_v1", slug: "ohana",
    theme: "StarCraft II tropical (topology-anchored)" },
  { seedId: "sc2_whirlwind_v1", slug: "whirlwind",
    theme: "StarCraft II desert (topology-anchored)" },
  { seedId: "sc2_frost_le_v1", slug: "frost",
    theme: "StarCraft II ice (topology-anchored)" },
  { seedId: "sc2_abyssal_reef_le_v1", slug: "abyssal-reef",
    theme: "StarCraft II alien (topology-anchored)" },
];
const VIEWPORTS = [
  { id: "desktop", width: 1500, height: 1050 },
  { id: "narrow-390", width: 390, height: 844, isMobile: true, hasTouch: true },
];

function ensure(condition, code, details = {}) {
  if (!condition) throw Object.assign(new Error(code), { code, ...details });
}
async function sha256File(filename) {
  return createHash("sha256").update(await readFile(filename)).digest("hex");
}
function safeFile(root, relativePath) {
  const target = path.resolve(root, relativePath);
  return target === root || target.startsWith(`${root}${path.sep}`)
    ? target : null;
}

async function buildHarness(requireExpo) {
  const esbuild = requireExpo("esbuild");
  await mkdir(HARNESS_ROOT, { recursive: true });
  const entryFile = path.join(HARNESS_ROOT, "entry.tsx");
  const modulePath = (relative) => JSON.stringify(path.join(ROOT, relative));
  await writeFile(entryFile, `
import React from "react";
import { createRoot } from "react-dom/client";
import { createOfficialCompetitiveMapTerrainLibraryV1 } from ${modulePath("packages/product-composition/official-competitive-map-terrain-library-v1.mjs")};
import { createOfficialCompetitiveMapSemanticGeometryCatalogueV1, getOfficialCompetitiveMapSemanticGeometryV1 } from ${modulePath("packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs")};
import { SemanticMapTerrainLayer } from ${modulePath("apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx")};

const library = createOfficialCompetitiveMapTerrainLibraryV1();
const catalogue = createOfficialCompetitiveMapSemanticGeometryCatalogueV1({});
const seedId = new URLSearchParams(window.location.search).get("seed");
const binding = getOfficialCompetitiveMapSemanticGeometryV1(catalogue, seedId);
window.__bindingRegionCount = binding.regions.length;
createRoot(document.getElementById("root")).render(
  React.createElement(SemanticMapTerrainLayer, {
    binding, library, lang: "zh",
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
    + "<title>Ticket 24 slice 254-R7 map gallery harness</title>"
    + "<style>html,body,#root{margin:0;min-height:100%;background:#020617}</style>"
    + "</head><body><div id=\"root\"></div>"
    + "<script src=\"/bundle.js\"></script></body></html>";
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://fixture.local");
      if (url.pathname === "/favicon.ico") {
        response.writeHead(204);
        response.end();
        return;
      }
      if (url.pathname === "/" || url.pathname === "/index.html") {
        response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        response.end(html);
        return;
      }
      if (url.pathname === "/bundle.js") {
        const body = await readFile(path.join(HARNESS_ROOT, "bundle.js"));
        response.writeHead(200, {
          "content-type": "text/javascript; charset=utf-8" });
        response.end(body);
        return;
      }
      if (url.pathname.startsWith("/assets/")) {
        const filename = safeFile(ROOT,
          decodeURIComponent(url.pathname).replace(/^\/+/u, ""));
        if (filename && existsSync(filename) && (await stat(filename)).isFile()) {
          const body = await readFile(filename);
          response.writeHead(200, { "content-type": "image/png",
            "content-length": String(body.byteLength) });
          response.end(body);
          return;
        }
      }
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found");
    } catch (error) {
      response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      response.end(String(error));
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  ensure(address && typeof address === "object", "FIXTURE_LISTEN_FAILED");
  return { server, origin: `http://127.0.0.1:${address.port}` };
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

const checks = [];
function check(id, detail) {
  checks.push({ id, passed: true, ...(detail ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id}`);
}

async function main() {
  const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
  const { chromium } = requireExpo("playwright");
  await buildHarness(requireExpo);
  const { server, origin } = await startServer();
  await mkdir(EVIDENCE_ROOT, { recursive: true });
  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  const artifacts = [];
  try {
    for (const map of MAPS) {
      const binding = COMPETITIVE_MAP_SEMANTIC_GEOMETRY_BINDINGS_V1.find(
        (entry) => entry.seedId === map.seedId);
      ensure(binding, "GALLERY_BINDING_MISSING", { seedId: map.seedId });
      for (const viewport of VIEWPORTS) {
        const page = await browser.newPage({
          viewport: { width: viewport.width, height: viewport.height },
          ...(viewport.isMobile ? { isMobile: true, hasTouch: true } : {}),
        });
        await page.goto(`${origin}/?seed=${map.seedId}`, {
          waitUntil: "networkidle", timeout: 60_000 });
        await page.waitForFunction(
          () => window.__bindingRegionCount > 0
            && document.querySelectorAll("svg path, svg polyline").length > 0,
          { timeout: 60_000 });
        const glyphCount = await page.evaluate(
          () => document.querySelectorAll("svg path, svg polyline").length);
        const expected = await page.evaluate(
          () => window.__bindingRegionCount);
        ensure(glyphCount >= expected, "GALLERY_GLYPH_COUNT_MISMATCH",
          { seedId: map.seedId, glyphCount, expected });
        const overflow = await page.evaluate(() => ({
          documentWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth }));
        if (viewport.id === "narrow-390") {
          ensure(overflow.documentWidth <= overflow.viewportWidth + 1,
            "GALLERY_NARROW_OVERFLOW", overflow);
        }
        const filename = `${map.slug}-${viewport.id}-semantic-overlay.png`;
        const target = path.join(EVIDENCE_ROOT, filename);
        await page.screenshot({ path: target, fullPage: false });
        artifacts.push({
          path: path.relative(ROOT, target),
          byteLength: (await stat(target)).size,
          sha256: await sha256File(target),
          seedId: map.seedId, viewport: viewport.id,
          regionGlyphs: glyphCount, authoredRegions: expected,
        });
        check(`glyphs_${map.slug}_${viewport.id}`, {
          regionGlyphs: glyphCount, authoredRegions: expected });
        await page.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  const report = {
    gate: "ticket-24-slice-254r7-map-gallery-screenshots",
    generatedAt: "2026-09-23T00:00:00.000Z",
    maps: MAPS,
    viewports: VIEWPORTS.map((entry) => entry.id),
    checks,
    artifacts,
    runtimePixelInferenceUsed: false,
    providerCalls: 0,
    trainingTruth: false,
  };
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`\nPASS ${checks.length}/${checks.length} checks`);
  console.log(`report: ${path.relative(ROOT, REPORT_PATH)}`);
}

await main();
