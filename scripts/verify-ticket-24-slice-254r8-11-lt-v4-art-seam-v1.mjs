#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-11 focused visual gate — Lost Temple v4 shoreline
 * art seam polish. Covers ONLY Lost Temple (the 9-map acceptance run is
 * retained evidence, not rerun):
 *
 *   1. marker-2 legality unchanged: v4 bindingHash still equals the registry
 *      pin (art sha is not covered by bindingHash — verified), marker 2 pixel
 *      on the new art classifies as ground (not the water band), and the
 *      compiled cell-level 9.3 check stays 5/5 clear;
 *   2. seam metric: the max luma gradient spike in the reported window
 *      (px x1040-1220 y690-840) must be within 15% of the pre-edit v3 art's
 *      natural maximum in the same window (was 266 vs 205 before the polish);
 *   3. fresh screenshots for visual review: desktop semantic overlay,
 *      desktop boundaries-off (the view the user flagged), 390px overlay —
 *      UI bindingHash parity with the registry pin, no 390px overflow.
 *
 * 0 Provider, no network, no credentials, trainingTruth false.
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

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { R8_MAP_ACCEPTANCE_STATUS_V1 } from
  "../content/competitive-map-semantic-geometry/r8-maps/acceptance-status-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const BUILD_ROOT = path.join(ROOT,
  "build/ticket-24-slice-254r8-11-lt-v4-art-seam-v1");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "art-seam-report.json");
const ART_V3 = "assets/client/battlefield/maps/brood-war/lost-temple-display-v3.png";
const ART_V4 = "assets/client/battlefield/maps/brood-war/lost-temple-display-v4.png";
const WINDOW = { x0: 1040, x1: 1220, y0: 690, y1: 840 };

const checks = [];
async function check(id, fn) {
  const detail = await fn();
  checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id}`);
  return detail;
}

async function main() {
  await mkdir(EVIDENCE_ROOT, { recursive: true });
  const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
  const { PNG } = requireExpo("pngjs");

  const module_ = await import(path.join(ROOT,
    "content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v4.mjs"));
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
    module_.LOST_TEMPLE_SEMANTIC_GEOMETRY_V4);

  // 1. marker-2 legality unchanged.
  await check("lt-v4-binding-hash-still-registry-pinned", async () => {
    assert.equal(binding.bindingHash,
      R8_MAP_ACCEPTANCE_STATUS_V1["lost-temple"].bindingHash,
      "v4 bindingHash must equal the committed registry pin (art sha is not "
      + "covered by bindingHash; geometry untouched by the seam polish)");
    return { bindingHash: binding.bindingHash,
      artSha256: binding.art.sha256 };
  });
  const v3 = PNG.sync.read(await readFile(path.join(ROOT, ART_V3)));
  const v4 = PNG.sync.read(await readFile(path.join(ROOT, ART_V4)));
  const luma = (png, x, y) => {
    const i = (y * png.width + x) * 4;
    return 0.2126 * png.data[i] + 0.7152 * png.data[i + 1]
      + 0.0722 * png.data[i + 2];
  };
  const hsvOf = (r, g, b) => {
    const mx = Math.max(r, g, b) / 255; const mn = Math.min(r, g, b) / 255;
    const d = mx - mn; let h = 0;
    if (d > 0) {
      if (mx === r / 255) h = 60 * (((g / 255 - b / 255) / d) % 6);
      else if (mx === g / 255) h = 60 * ((b / 255 - r / 255) / d + 2);
      else h = 60 * ((r / 255 - g / 255) / d + 4);
    }
    if (h < 0) h += 360;
    return { h, s: mx === 0 ? 0 : d / mx, v: mx };
  };
  await check("lt-v4-marker2-pixel-is-ground-and-9-3-clear", async () => {
    const px = { x: Math.round(42000 / 54 / 1000 * (v4.width - 1)),
      y: Math.round((1000 - 12000 / 36) / 1000 * (v4.height - 1)) };
    const i = (px.y * v4.width + px.x) * 4;
    const { h, s, v } = hsvOf(v4.data[i], v4.data[i + 1], v4.data[i + 2]);
    const waterBand = h >= 180 && h <= 270 && s >= 0.25;
    assert.equal(waterBand, false,
      `marker 2 pixel must not classify as the water band (hsv ${h.toFixed(0)},`
      + `${s.toFixed(2)},${v.toFixed(2)})`);
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
      binding });
    const impassableCells = geometry.regions.filter((region) => (
      region.rulesClassification.terrainKind === "impassable"
    )).flatMap((region) => region.footprintCells);
    const markers = [[12, 24], [42, 12], [36, 24], [18, 12], [27, 18]];
    const onImpassable = markers.filter(([x, y]) => {
      const xMilli = x * 1000; const yMilli = y * 1000;
      return impassableCells.some((cell) => (
        xMilli >= cell.minXMilliInches && xMilli <= cell.maxXMilliInches
          && yMilli >= cell.minYMilliInches && yMilli <= cell.maxYMilliInches));
    });
    assert.deepEqual(onImpassable, [], "9.3: all five markers clear");
    return { marker2Pixel: { px, h: Number(h.toFixed(1)),
      s: Number(s.toFixed(2)), v: Number(v.toFixed(2)) },
      markersClear: 5 };
  });

  // 2. seam metric vs the v3 natural maximum in the same window.
  await check("lt-v4-seam-spikes-within-natural-range", async () => {
    const maxSpike = (png) => {
      let max = 0;
      for (let y = WINDOW.y0; y <= WINDOW.y1; y += 1) {
        for (let x = WINDOW.x0; x <= WINDOW.x1; x += 1) {
          const g = Math.abs(luma(png, x, y) - luma(png, x + 1, y))
            + Math.abs(luma(png, x, y) - luma(png, x, y + 1));
          if (g > max) max = g;
        }
      }
      return max;
    };
    const v3Max = maxSpike(v3);
    const v4Max = maxSpike(v4);
    assert.ok(v4Max <= v3Max * 1.15,
      `v4 max spike ${v4Max} must be within 15% of v3 natural ${v3Max} `
      + "(pre-polish v4 was 266)");
    return { window: WINDOW, v3NaturalMax: Math.round(v3Max),
      v4Max: Math.round(v4Max), prePolishV4Max: 266 };
  });

  // 3. fresh screenshots (LT only).
  const esbuild = requireExpo("esbuild");
  await mkdir(path.join(BUILD_ROOT, "harness"), { recursive: true });
  const modulePath = (relative) => JSON.stringify(path.join(ROOT, relative));
  const entryFile = path.join(BUILD_ROOT, "harness", "entry.tsx");
  await writeFile(entryFile, `
import React from "react";
import { createRoot } from "react-dom/client";
import { createOfficialCompetitiveMapTerrainLibraryV1 } from ${modulePath("packages/product-composition/official-competitive-map-terrain-library-v1.mjs")};
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from ${modulePath("packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs")};
import { SemanticMapTerrainLayer } from ${modulePath("apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx")};
import { LOST_TEMPLE_SEMANTIC_GEOMETRY_V4 } from ${modulePath("content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v4.mjs")};
const library = createOfficialCompetitiveMapTerrainLibraryV1();
const variant = new URLSearchParams(window.location.search).get("variant") || "rules";
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(LOST_TEMPLE_SEMANTIC_GEOMETRY_V4);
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
  const origin = `http://127.0.0.1:${server.address().port}`;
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
  const executablePath = candidates[0]
    || (existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
      ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : null);
  const { chromium } = requireExpo("playwright");
  const browser = await chromium.launch({ headless: true,
    ...(executablePath ? { executablePath } : {}) });
  const browserErrors = [];
  const screenshots = [];
  try {
    for (const run of [
      { id: "desktop-overlay", variant: "rules",
        viewport: { width: 1500, height: 1050 } },
      { id: "desktop-boundaries-off", variant: "art",
        viewport: { width: 1500, height: 1050 } },
      { id: "narrow-390-overlay", variant: "rules",
        viewport: { width: 390, height: 844 }, mobile: true },
    ]) {
      const page = await browser.newPage({ viewport: run.viewport,
        ...(run.mobile ? { isMobile: true, hasTouch: true } : {}) });
      page.on("pageerror", (error) => browserErrors.push(String(error)));
      page.on("console", (message) => {
        if (message.type() === "error") browserErrors.push(message.text());
      });
      await page.goto(`${origin}/?variant=${run.variant}`,
        { waitUntil: "networkidle", timeout: 60_000 });
      await page.waitForFunction(
        (variant) => window.__bindingRegionCount > 0
          && (variant === "art"
            || document.querySelectorAll("svg path, svg polyline").length > 0),
        run.variant, { timeout: 60_000 });
      const uiHash = await page.evaluate(() => window.__bindingHash);
      assert.equal(uiHash, binding.bindingHash);
      if (run.mobile) {
        const overflow = await page.evaluate(() => (
          document.documentElement.scrollWidth - window.innerWidth));
        assert.ok(overflow <= 1, `390px overflow ${overflow}`);
      }
      const shot = path.join(EVIDENCE_ROOT, `lost-temple-v4-${run.id}.png`);
      await page.screenshot({ path: shot });
      screenshots.push(path.basename(shot));
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(browserErrors, [], browserErrors.join(" | "));
  await check("lt-v4-screenshots-binding-parity", async () => ({
    files: screenshots }));

  const report = {
    gate: "ticket-24-slice-254r8-11-lt-v4-art-seam",
    generatedAt: "2026-09-26",
    note: "Focused visual repair of the v4 shoreline splice seam near marker "
      + "2 (smooth donor + hard-edge penalty + 14px feather). Geometry, "
      + "bindingHash and marker-2 legality are byte-identical to the "
      + "accepted v4; only art pixels changed.",
    checks, checkCount: checks.length, screenshots,
    browserErrorCount: browserErrors.length,
    providerCalls: 0, trainingTruth: false,
  };
  report.reportHash = createHash("sha256")
    .update(JSON.stringify({ ...report, reportHash: undefined })).digest("hex");
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`\nPASS ${checks.length}/${checks.length}, `
    + `${screenshots.length} screenshots`);
  console.log(`report: ${path.relative(ROOT, REPORT_PATH)}`);
  console.log(`reportHash ${report.reportHash}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
