#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-5 — same-version wiring gate for the seventeen
 * R8-4 classic maps: each map's committed r8-maps content module builds
 * through the official contract factory, drives Rules adapter spatial
 * queries, AND renders through the REAL Web SemanticMapTerrainLayer
 * component — all from the SAME binding version (window.__bindingHash must
 * equal the adapter-side bindingHash).
 *
 * Generalizes the R8-3 PoC gate (three hardcoded maps) to the full R8-4
 * corpus: the map list is enumerated from content/…/r8-maps/, the detail-tap
 * target is the smallest-area polygon region at runtime (compact glyphs are
 * clickable; giant ring polygons with land holes are not), and the adapter
 * proof tolerates maps with no impassable polygon (Circuit Breakers).
 *
 * Room backend wiring and Agent-side binding remain Codex integration scope;
 * this gate proves the Rules adapter and the Web display layer carry one
 * frozen version per map. No Provider calls, no credentials, no Room
 * mutation, no runtime pixel inference.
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

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const BUILD_ROOT = path.join(ROOT,
  "build/ticket-24-slice-254r8-5-same-version-wiring-r8-4-v1");
const HARNESS_ROOT = path.join(BUILD_ROOT, "harness");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "r8-5-wiring-report.json");

const VIEWPORTS = [
  { id: "desktop", width: 1500, height: 1050 },
  { id: "narrow-390", width: 390, height: 844, isMobile: true, hasTouch: true },
];

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sha256File = async (file) => sha256(await readFile(file));
const requireCjs = createRequire(import.meta.url);

const MAPS = readdirSync(CONTENT_DIR)
  .filter((file) => file.endsWith("-semantic-geometry-v2.mjs"))
  .sort()
  .map((file) => {
    const slug = file.replace(/-semantic-geometry-v2\.mjs$/, "");
    return { slug,
      constName: `${slug.replace(/-/g, "_").toUpperCase()}_SEMANTIC_GEOMETRY_V2`,
      modulePath: `content/competitive-map-semantic-geometry/r8-maps/${file}` };
  });

const checks = [];
async function check(id, fn) {
  const detail = await fn();
  checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id}`);
  return detail;
}

// ── A: adapter-side queries carry the binding version ─────────────────────

function adapterSideProof(map) {
  // eslint-disable-next-line global-require, import/no-dynamic-require
  const rawModule = requireCjs(path.join(ROOT, map.modulePath));
  const raw = rawModule[map.constName];
  assert.ok(raw, `content module export ${map.constName}`);
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const queries = {};
  const impassable = geometry.regions.find((region) => (
    region.rulesClassification.terrainKind === "impassable"));
  if (impassable) {
    const cell = impassable.footprintCells[0];
    const point = { x: (cell.minXMilliInches + cell.maxXMilliInches) / 2000,
      y: (cell.minYMilliInches + cell.maxYMilliInches) / 2000 };
    const effect = querySemanticMapTerrainEffectV1(geometry, point);
    assert.equal(effect.movementBlocked, true, "impassable blocks at point");
    const blockedPath = evaluateSemanticMapMovementLegalityV1(geometry, {
      path: [{ x: point.x - 4, y: point.y }, point] });
    assert.equal(blockedPath.legal, false, "path into impassable illegal");
    queries.pointEffect = { queryHash: effect.queryHash,
      movementBlocked: effect.movementBlocked };
    queries.movement = { queryHash: blockedPath.queryHash,
      legal: blockedPath.legal };
  } else {
    // No impassable polygon (Circuit Breakers): prove a real open-ground
    // movement query and a real LoS query carry the binding's query hashes.
    const region = geometry.regions.find((entry) => (
      entry.footprintCells.length > 0));
    const cell = region.footprintCells[0];
    const near = { x: (cell.minXMilliInches + cell.maxXMilliInches) / 2000,
      y: (cell.minYMilliInches + cell.maxYMilliInches) / 2000 };
    const open = { x: Math.max(2, near.x - 6), y: near.y };
    const move = evaluateSemanticMapMovementLegalityV1(geometry, {
      path: [open, { x: Math.max(1, open.x - 3), y: open.y }] });
    const los = evaluateSemanticMapLineOfSightV1(geometry, {
      attacker: open, target: { x: Math.max(1, open.x - 3), y: open.y } });
    queries.movement = { queryHash: move.queryHash, legal: move.legal };
    queries.lineOfSight = { queryHash: los.queryHash, visible: los.visible };
  }
  // Detail-tap target: a compact polygon region big enough to click —
  // bbox span <= 150 norm on both axes and area >= 300 norm^2, largest such;
  // fall back to the smallest polygon region.
  const polygons = binding.regions.filter((region) => (
    region.geometry.kind === "polygon"));
  const measured = polygons.map((region) => {
    const ring = region.geometry.rings[0];
    const xs = ring.map((point) => point.x); const ys = ring.map((point) => point.y);
    return { regionId: region.regionId,
      area: Math.abs(ring.reduce((sum, point, index) => {
        const next = ring[(index + 1) % ring.length];
        return sum + point.x * next.y - next.x * point.y;
      }, 0) / 2),
      spanX: Math.max(...xs) - Math.min(...xs),
      spanY: Math.max(...ys) - Math.min(...ys) };
  });
  const compact = measured.filter((entry) => (
    entry.spanX <= 150 && entry.spanY <= 150 && entry.area >= 300));
  const tap = (compact.sort((a, b) => b.area - a.area)[0])
    || measured.sort((a, b) => a.area - b.area)[0];
  return { binding, geometry, queries, tapRegionId: tap.regionId };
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
const slug = new URLSearchParams(window.location.search).get("map") || ${JSON.stringify(MAPS[0].slug)};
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
    + "<title>Ticket 24 slice 254-R8-5 same-version wiring harness (R8-4 corpus)</title>"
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
    const proof = adapterSideProof(map);
    adapterProofs[map.slug] = proof;
    await check(`A-${map.slug}-adapter-queries`, async () => ({
      bindingHash: proof.binding.bindingHash,
      regions: proof.binding.regions.length,
      queries: Object.keys(proof.queries) }));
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
          // DOM projection probe: normalized -> expected screen px.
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
        // Detail-open state: real mouse clicks on a small grid of points over
        // the tap glyph's bbox until the detail panel opens. Bbox centres can
        // land in land holes or outside concave rims (found on Metalopolis
        // monument_center, rounds 2-3).
        await page.locator('[data-testid="semantic-boundaries-toggle"]').click();
        // The board can extend below the desktop viewport; off-viewport
        // clicks hit nothing (found on Ohana bush_br_plateau, round 5).
        const tapGlyph = page.locator(
          `[data-testid="semantic-region-${adapterProofs[map.slug].tapRegionId}"]`)
          .first();
        await tapGlyph.scrollIntoViewIfNeeded();
        const tapBox = await tapGlyph.boundingBox();
        assert.ok(tapBox, "tap glyph has a bounding box");
        let detailOpen = false;
        for (const [fx, fy] of [[0.2, 0.2], [0.5, 0.2], [0.2, 0.5],
          [0.5, 0.5], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8], [0.5, 0.8],
          [0.8, 0.5], [0.5, 0.5]]) {
          await page.mouse.click(tapBox.x + tapBox.width * fx,
            tapBox.y + tapBox.height * fy);
          // React state settle: wait briefly, not an instant visibility read.
          detailOpen = await page.locator('[data-testid="semantic-region-detail"]')
            .waitFor({ timeout: 1500 }).then(() => true).catch(() => false);
          if (detailOpen) break;
        }
        assert.ok(detailOpen, `detail opens for ${adapterProofs[map.slug].tapRegionId}`);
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
    gate: "ticket-24-slice-254r8-5-same-version-wiring-r8-4",
    generatedAt: "2026-09-25",
    checks, checkCount: checks.length,
    maps: MAPS.map((map) => map.slug),
    bindingHashes: Object.fromEntries(MAPS.map((map) => [
      map.slug, adapterProofs[map.slug].binding.bindingHash])),
    screenshots,
    browserErrorCount: browserErrors.length,
    runtimePixelInferenceUsed: false,
    providerCalls: 0,
    trainingTruth: false,
    scopeNote: "Rules adapter <-> Web display carry one frozen bindingHash per map; Room/Agent wiring remains Codex integration scope",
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
