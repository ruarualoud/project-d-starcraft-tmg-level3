#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R5 — real-browser semantic terrain and editor gate.
 *
 * Self-contained verifier:
 *   1. bundles the REAL worktree components
 *      (apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx
 *      and semantic-map-terrain-editor.tsx plus the UI bridge and the two
 *      browser-safe product-composition modules) with esbuild, aliasing
 *      react-native -> react-native-web and preferring .web.js entries;
 *   2. serves the bundle plus the unmodified Lost Temple art asset from one
 *      loopback origin;
 *   3. drives real Chromium (desktop 1500x1050 and 390x844 touch) through the
 *      semantic-overlay and terrain-editor journeys with user-visible
 *      assertions: region glyphs follow authored contours, legend/per-class/
 *      master toggles, tap detail card, seeded generation determinism, manual
 *      edit via buttons and real mouse drag, induced semantic-water validation
 *      failure and restored passing preview, theme invariance of the layout
 *      hash, and keyboard operation;
 *   4. writes a git-ignored machine-readable report plus the six named
 *      manifest screenshots (and two narrow-layout evidences) with sha256
 *      hashes under
 *      build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/.
 *
 * The exact-coordinate water placement mirrors the 254-R4 gate's documented
 * south-lake anchor and is applied through the editor's own operation path;
 * every rendered assertion and screenshot is real UI. No Provider call, no
 * credential read, no source refresh, no runtime pixel inference, and no
 * gameplay truth is computed here or in the UI under test.
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const BUILD_ROOT = path.join(ROOT,
  "build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const HARNESS_ROOT = path.join(BUILD_ROOT, "harness");
const REPORT_PATH = path.join(BUILD_ROOT, "browser-report.json");
const GENERATED_AT = "2026-09-22T00:00:00.000Z";
const BASE_COMMIT = "0d6c823be4abf97128aefe254fe6ecdea1339636";

// 2026-09-23 integration-review follow-up: bounded projection-only repair
// mode. Codex found screenshot 01 letterboxes terrain horizontally because the
// layer renders a square viewBox with default xMidYMid meet over art stretched
// to the 54x36 board rectangle. This flag runs ONLY the projection assertions
// (real DOM getScreenCTM/DOMPoint coordinates of board corners and authored
// vertices versus the art element screen rectangle, desktop + 390px) plus the
// corrected overlay/boundary-off screenshots. It preserves every existing
// artifact (no build-root wipe) and writes its own report file.
const PROJECTION_ONLY = process.argv.includes("--projection-only");
const PROJECTION_TOLERANCE_PX = 1.5;
const ACTIVE_REPORT_PATH = PROJECTION_ONLY
  ? path.join(BUILD_ROOT, "browser-report-projection.json") : REPORT_PATH;

const ART_PATH = "assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png";
const SLICE_MODULES = [
  "content/competitive-map-semantic-geometry/index-v1.mjs",
  "content/competitive-map-semantic-geometry/lost-temple-semantic-geometry-v1.mjs",
  "content/competitive-map-semantic-geometry/terrain-library-contract-v1.mjs",
  "packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs",
  "packages/product-composition/official-competitive-map-terrain-library-v1.mjs",
  "apps/starcraft-tmg-expo/lib/level3/semantic-map-terrain-v1.ts",
  "apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx",
  "apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-editor.tsx",
];

const SCREENSHOT_EXPLANATIONS = {
  "01-desktop-lost-temple-semantic-overlay.png": "Lost Temple semantic overlay: 24 authored-contour regions (water, high ground, cliff edges, ramps, jungle sight, cover) drawn over the paired art with legend and per-class chips; boundaries on by default; the art remains recognisable.",
  "02-desktop-boundary-off-comparison.png": "Boundary-off comparison: the same board after the master toggle, zero semantic glyphs, art unobstructed; toggling back restores all 24 regions.",
  "03-desktop-random-generated-layout.png": "Deterministic seeded random layout (seed lost-temple-tabletop-b): nine official-guideline terrain pieces on the Lost Temple semantic underlay with a passing certification-preview badge.",
  "04-desktop-manual-edit.png": "Manual edit: a piece selected from the accessible list, rotated +15deg and nudged via keyboard-operable buttons, then moved with a real mouse drag; the live audit re-evaluates after every operation.",
  "05-desktop-validation-failure.png": "Validation failure: moving a piece into the authored south-lake water flips the preview to FAILING with a typed semantic_impassable failure entry, spacing/transit/reachability still visible.",
  "06-desktop-restored-certified.png": "Restored certified state: moving the piece back to its seeded centre restores the passing preview badge with an empty failure list.",
  "07-narrow-semantic-overlay.png": "390px touch layout: the semantic overlay board stays inside the first viewport with no horizontal overflow; a tap on a region opens its detail card.",
  "08-narrow-editor-validation.png": "390px touch layout: the terrain editor remains usable - piece selection, nudge buttons and the live validation panel (counts, spacing, complete-base transit, mission reachability, preview badge) are reachable by touch.",
  "09-desktop-projection-overlay.png": "Projection-repair overlay: after the preserveAspectRatio repair, west_lake's authored x=0 vertices render exactly on the art's left edge and every board corner maps onto the art rectangle (getScreenCTM/DOMPoint measured, tolerance 1.5px).",
  "10-desktop-projection-boundary-off.png": "Projection-repair boundary-off comparison on the corrected projection: master toggle hides all 24 glyphs; the art rectangle itself is unchanged.",
  "11-narrow-projection-overlay.png": "Projection-repair 390px overlay: the same getScreenCTM corner/vertex assertions hold at 390px; west_lake touches the left art edge with no horizontal letterbox.",
};

function ensure(condition, code, details = {}) {
  if (!condition) throw Object.assign(new Error(code), { code, ...details });
}

async function sha256File(filename) {
  return createHash("sha256").update(await readFile(filename)).digest("hex");
}

async function artifactRecord(filename, explanation = null) {
  return {
    path: path.relative(ROOT, filename),
    byteLength: (await stat(filename)).size,
    sha256: await sha256File(filename),
    ...(explanation ? { explanation } : {}),
  };
}

function safeFile(root, relativePath) {
  const target = path.resolve(root, relativePath);
  return target === root || target.startsWith(`${root}${path.sep}`) ? target : null;
}

async function startServer() {
  const html = "<!doctype html><html><head><meta charset=\"utf-8\">"
    + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
    + "<title>Ticket 24 slice 254-R5 semantic terrain harness</title>"
    + "<style>html,body,#root{margin:0;height:100%;background:#020617}</style>"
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
        response.writeHead(200, { "content-type": "text/javascript; charset=utf-8" });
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

async function bodyText(page) {
  return page.locator("body").innerText({ timeout: 60_000 });
}

async function waitBody(page, expected, timeout = 60_000) {
  const variants = Array.isArray(expected) ? expected : [expected];
  await page.waitForFunction(
    (texts) => texts.some((text) => (document.body?.innerText || "").includes(text)),
    variants,
    { timeout },
  );
}

async function buildHarness(requireExpo) {
  const esbuild = requireExpo("esbuild");
  await mkdir(HARNESS_ROOT, { recursive: true });
  const entryFile = path.join(HARNESS_ROOT, "entry.tsx");
  const modulePath = (relative) => JSON.stringify(path.join(ROOT, relative));
  await writeFile(entryFile, `
import React from "react";
import { createRoot } from "react-dom/client";
import { ScrollView } from "react-native";
import { createOfficialCompetitiveMapTerrainLibraryV1 } from ${modulePath("packages/product-composition/official-competitive-map-terrain-library-v1.mjs")};
import { createOfficialCompetitiveMapSemanticGeometryCatalogueV1, getOfficialCompetitiveMapSemanticGeometryV1 } from ${modulePath("packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs")};
import { LOST_TEMPLE_SEMANTIC_GEOMETRY_BINDING_V1 } from ${modulePath("content/competitive-map-semantic-geometry/lost-temple-semantic-geometry-v1.mjs")};
import { SemanticMapTerrainLayer } from ${modulePath("apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-layer.tsx")};
import { SemanticMapTerrainEditor } from ${modulePath("apps/starcraft-tmg-expo/components/battlefield/semantic-map-terrain-editor.tsx")};

const library = createOfficialCompetitiveMapTerrainLibraryV1();
const catalogue = createOfficialCompetitiveMapSemanticGeometryCatalogueV1({
  bindings: [LOST_TEMPLE_SEMANTIC_GEOMETRY_BINDING_V1] });
const binding = getOfficialCompetitiveMapSemanticGeometryV1(
  catalogue, "sc1_lost_temple_v1");
const art = { uri: "/${ART_PATH}" };

function Harness() {
  return React.createElement(ScrollView, {
    style: { flex: 1, backgroundColor: "#020617" },
    contentContainerStyle: { padding: 16, gap: 16, maxWidth: 1100,
      alignSelf: "center", width: "100%" } },
    React.createElement(SemanticMapTerrainLayer, { binding, library, artSource: art }),
    React.createElement(SemanticMapTerrainEditor, { library, binding, artSource: art,
      registerTestApi: (api) => { window.__terrainEditorTestApi = api; } }));
}

createRoot(document.getElementById("root")).render(React.createElement(Harness));
`, "utf8");

  await esbuild.build({
    entryPoints: [entryFile],
    bundle: true,
    outfile: path.join(HARNESS_ROOT, "bundle.js"),
    format: "iife",
    platform: "browser",
    jsx: "transform",
    plugins: [{
      name: "react-native-web-alias",
      setup(build) {
        build.onResolve({ filter: /^react-native$/ }, () => ({
          path: path.join(EXPO_DIR,
            "node_modules/react-native-web/dist/index.js"),
        }));
        // react-native-svg's fabric spec modules import Flow-typed RN
        // internals that esbuild cannot parse; they are dead code on web.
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
    logLevel: "silent",
  });
  ensure(existsSync(path.join(HARNESS_ROOT, "bundle.js")), "HARNESS_BUNDLE_MISSING");
}

async function main() {
  const started = Date.now();
  if (!PROJECTION_ONLY) {
    await rm(BUILD_ROOT, { recursive: true, force: true });
  } else {
    // Projection-only mode preserves the original R5 evidence and report.
    await rm(path.join(EVIDENCE_ROOT, "projection-failure.png"),
      { force: true });
  }
  await mkdir(EVIDENCE_ROOT, { recursive: true });

  const moduleRecords = [];
  for (const relative of SLICE_MODULES) {
    const filename = path.join(ROOT, relative);
    ensure(existsSync(filename), "SLICE_MODULE_MISSING", { relative });
    moduleRecords.push({ path: relative, sha256: await sha256File(filename) });
  }
  const artRecord = {
    path: ART_PATH,
    sha256: await sha256File(path.join(ROOT, ART_PATH)),
    pixelSize: { width: 1536, height: 1024 },
    note: "served unmodified as display-only art; never analysed at runtime",
  };

  const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
  const { chromium } = requireExpo("playwright");
  const playwrightVersion = requireExpo("playwright/package.json").version;
  await buildHarness(requireExpo);
  const bundleRecord = {
    path: path.relative(ROOT, path.join(HARNESS_ROOT, "bundle.js")),
    sha256: await sha256File(path.join(HARNESS_ROOT, "bundle.js")),
    note: "esbuild iife bundle of the real worktree components (react-native-web alias)",
  };

  const { server, origin } = await startServer();

  const checks = [];
  const artifacts = [];
  const browserErrors = [];
  let diagnosticPage = null;

  function watch(page, label) {
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const text = message.text();
      if (/favicon/iu.test(text)) return;
      browserErrors.push(`${label}:console:${text}`);
    });
    page.on("pageerror", (error) => (
      browserErrors.push(`${label}:page:${error.message}`)));
  }

  async function capture(page, name) {
    const filename = path.join(EVIDENCE_ROOT, name);
    await page.screenshot({ path: filename, fullPage: false });
    artifacts.push(await artifactRecord(filename, SCREENSHOT_EXPLANATIONS[name]));
  }

  const regionGlyphs = (page) => page.locator('[id^="semantic-region-"]');

  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  const chromiumVersion = browser.version();

  // Projection-only journey (2026-09-23 follow-up): measures the REAL rendered
  // mapping — svg.getScreenCTM + DOMPoint for the four board corners and
  // representative authored vertices — against the art element's screen
  // rectangle, on desktop and 390px, for the semantic layer and (separately)
  // the editor board. No arithmetic roundtrip: these are DOM coordinates.
  const projectionSnapshot = (page) => page.evaluate(() => {
    const rectOf = (element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top, right: rect.right,
        bottom: rect.bottom, width: rect.width, height: rect.height };
    };
    const arts = [...document.querySelectorAll(
      '[aria-label="Map art (display only)"]')];
    const layerSvg = document.querySelector(
      'svg[aria-label="Semantic terrain overlay"]');
    const editorSvg = document.querySelector(
      'svg[aria-label="Terrain editor board"]');
    if (arts.length < 2 || !layerSvg || !editorSvg) {
      return { missing: { arts: arts.length, layerSvg: !!layerSvg,
        editorSvg: !!editorSvg } };
    }
    const project = (svg, x, y) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;
      const point = new DOMPoint(x, y).matrixTransform(ctm);
      return { x: point.x, y: point.y };
    };
    return {
      layerArt: rectOf(arts[0]),
      editorArt: rectOf(arts[1]),
      layer: {
        corners: [[0, 0], [1000, 0], [0, 1000], [1000, 1000]]
          .map(([x, y]) => project(layerSvg, x, y)),
        // Authored normalized vertices, y flipped into svg space:
        westLakeA: project(layerSvg, 0, 1000 - 797),
        westLakeB: project(layerSvg, 0, 1000 - 680),
        northLakeTop: project(layerSvg, 229, 0),
        southLakeEast: project(layerSvg, 990, 1000 - 305),
      },
      // Editor viewBox is 0 0 54*10 36*10 (aspect-correct inches space).
      editor: {
        corners: [[0, 0], [540, 0], [0, 360], [540, 360]]
          .map(([x, y]) => project(editorSvg, x, y)),
      },
    };
  });

  const assertClose = (actual, expected, code, details = {}) => ensure(
    typeof actual === "number"
      && Math.abs(actual - expected) <= PROJECTION_TOLERANCE_PX,
    code, { actual, expected, tolerance: PROJECTION_TOLERANCE_PX, ...details });

  const assertProjection = (snapshot, label) => {
    ensure(!snapshot.missing, "PROJECTION_ELEMENTS_MISSING",
      { label, ...snapshot.missing });
    const { layerArt, editorArt } = snapshot;
    const layerCorners = [
      [layerArt.left, layerArt.top], [layerArt.right, layerArt.top],
      [layerArt.left, layerArt.bottom], [layerArt.right, layerArt.bottom]];
    snapshot.layer.corners.forEach((point, index) => {
      assertClose(point?.x, layerCorners[index][0],
        "PROJECTION_LAYER_CORNER_X_MISMATCH", { label, corner: index });
      assertClose(point?.y, layerCorners[index][1],
        "PROJECTION_LAYER_CORNER_Y_MISMATCH", { label, corner: index });
    });
    // west_lake's authored x=0 vertices must sit ON the art's left edge.
    assertClose(snapshot.layer.westLakeA?.x, layerArt.left,
      "PROJECTION_WEST_LAKE_X0_NOT_ON_ART_LEFT_EDGE",
      { label, vertex: [0, 797] });
    assertClose(snapshot.layer.westLakeA?.y,
      layerArt.top + (203 / 1000) * layerArt.height,
      "PROJECTION_WEST_LAKE_Y_MISMATCH", { label, vertex: [0, 797] });
    assertClose(snapshot.layer.westLakeB?.x, layerArt.left,
      "PROJECTION_WEST_LAKE_X0_NOT_ON_ART_LEFT_EDGE",
      { label, vertex: [0, 680] });
    // north lake's authored y=1000 vertex must sit on the art's top edge.
    assertClose(snapshot.layer.northLakeTop?.y, layerArt.top,
      "PROJECTION_NORTH_LAKE_Y1000_NOT_ON_ART_TOP_EDGE",
      { label, vertex: [229, 1000] });
    assertClose(snapshot.layer.northLakeTop?.x,
      layerArt.left + (229 / 1000) * layerArt.width,
      "PROJECTION_NORTH_LAKE_X_MISMATCH", { label, vertex: [229, 1000] });
    // Representative interior vertex: full-mapping consistency, not an edge.
    assertClose(snapshot.layer.southLakeEast?.x,
      layerArt.left + (990 / 1000) * layerArt.width,
      "PROJECTION_SOUTH_LAKE_X_MISMATCH", { label, vertex: [990, 305] });
    assertClose(snapshot.layer.southLakeEast?.y,
      layerArt.top + (695 / 1000) * layerArt.height,
      "PROJECTION_SOUTH_LAKE_Y_MISMATCH", { label, vertex: [990, 305] });
    // Editor board inspected separately: aspect-correct viewBox, no letterbox.
    const editorCorners = [
      [editorArt.left, editorArt.top], [editorArt.right, editorArt.top],
      [editorArt.left, editorArt.bottom], [editorArt.right, editorArt.bottom]];
    snapshot.editor.corners.forEach((point, index) => {
      assertClose(point?.x, editorCorners[index][0],
        "PROJECTION_EDITOR_CORNER_X_MISMATCH", { label, corner: index });
      assertClose(point?.y, editorCorners[index][1],
        "PROJECTION_EDITOR_CORNER_Y_MISMATCH", { label, corner: index });
    });
  };

  try {
    if (PROJECTION_ONLY) {
      // ── Desktop projection assertions + corrected screenshots ─────────
      const desktop = await browser.newContext({
        viewport: { width: 1500, height: 1050 },
        locale: "en-US",
        reducedMotion: "reduce",
      });
      const page = await desktop.newPage();
      watch(page, "desktop-projection");
      diagnosticPage = page;
      await page.goto(origin, { waitUntil: "domcontentloaded",
        timeout: 60_000 });
      await waitBody(page, "semantic terrain boundaries", 60_000);
      await page.waitForFunction(() => {
        const hidden = [...document.querySelectorAll(
          'img[alt="Map art (display only)"]')];
        return hidden.length >= 2 && hidden.every((img) => img.complete
          && img.naturalWidth === 1536 && img.naturalHeight === 1024);
      }, null, { timeout: 30_000 });
      assertProjection(await projectionSnapshot(page), "desktop");
      checks.push({ id: "projection_layer_and_editor_match_art_rect_desktop",
        passed: true });
      await capture(page, "09-desktop-projection-overlay.png");
      await page.locator('[data-testid="semantic-boundaries-toggle"]').click();
      ensure(await regionGlyphs(page).count() === 0,
        "PROJECTION_MASTER_TOGGLE_DID_NOT_HIDE_ALL");
      await capture(page, "10-desktop-projection-boundary-off.png");
      await page.locator('[data-testid="semantic-boundaries-toggle"]').click();
      ensure(await regionGlyphs(page).count() === 24,
        "PROJECTION_MASTER_TOGGLE_DID_NOT_RESTORE");
      checks.push({ id: "projection_boundary_off_comparison_desktop",
        passed: true });
      await desktop.close();

      // ── 390px projection assertions + corrected screenshot ────────────
      const narrow = await browser.newContext({
        viewport: { width: 390, height: 844 },
        locale: "en-US",
        reducedMotion: "reduce",
        hasTouch: true,
        isMobile: true,
      });
      const narrowPage = await narrow.newPage();
      watch(narrowPage, "narrow-projection");
      diagnosticPage = narrowPage;
      await narrowPage.goto(origin, { waitUntil: "domcontentloaded",
        timeout: 60_000 });
      await waitBody(narrowPage, "semantic terrain boundaries", 60_000);
      await narrowPage.waitForFunction(() => {
        const hidden = [...document.querySelectorAll(
          'img[alt="Map art (display only)"]')];
        return hidden.length >= 2 && hidden.every((img) => img.complete
          && img.naturalWidth === 1536 && img.naturalHeight === 1024);
      }, null, { timeout: 30_000 });
      assertProjection(await projectionSnapshot(narrowPage), "narrow-390");
      checks.push({ id: "projection_layer_and_editor_match_art_rect_narrow",
        passed: true });
      await capture(narrowPage, "11-narrow-projection-overlay.png");
      await narrow.close();

      const unexpectedProjectionErrors = browserErrors.filter(
        (entry) => !/favicon/iu.test(entry));
      ensure(unexpectedProjectionErrors.length === 0, "BROWSER_ERRORS",
        { unexpected: unexpectedProjectionErrors });
      checks.push({ id: "projection_no_unexpected_browser_errors",
        passed: true });
    } else {
    // ── Desktop journey ────────────────────────────────────────────────
    const desktop = await browser.newContext({
      viewport: { width: 1500, height: 1050 },
      locale: "en-US",
      reducedMotion: "reduce",
    });
    const page = await desktop.newPage();
    watch(page, "desktop");
    diagnosticPage = page;
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await waitBody(page, "semantic terrain boundaries", 60_000);

    // 1. Semantic overlay: 24 authored-contour glyphs over the paired art.
    ensure(await regionGlyphs(page).count() === 24,
      "SEMANTIC_REGION_COUNT_NOT_24",
      { count: await regionGlyphs(page).count() });
    // react-native-web renders Image as an outer View (aria-label) wrapping a
    // background-image div plus a hidden accessibility <img alt> that only
    // reaches full natural size once the paired asset actually loaded. Wait
    // for all three signals so the evidence proves the declared 1536x1024 art
    // is fetched and painted, never inferred.
    await page.waitForFunction(() => {
      const labelled = [...document.querySelectorAll(
        '[aria-label="Map art (display only)"]')];
      if (labelled.length < 2) return false;
      const hidden = [...document.querySelectorAll(
        'img[alt="Map art (display only)"]')];
      return hidden.length >= 2 && hidden.every((img) => img.complete
        && img.naturalWidth === 1536 && img.naturalHeight === 1024
        && img.src.includes("lost-temple-display-v2.png"));
    }, null, { timeout: 30_000 });
    const artBackground = await page.locator(
      '[aria-label="Map art (display only)"] > div').first().evaluate(
      (element) => getComputedStyle(element).backgroundImage);
    ensure(artBackground.includes("lost-temple-display-v2.png"),
      "ART_BACKGROUND_NOT_THE_PAIRED_ASSET", { artBackground });
    await capture(page, "01-desktop-lost-temple-semantic-overlay.png");
    checks.push({ id: "semantic_overlay_renders_24_authored_regions_over_art",
      passed: true });

    // 2. Tap a region -> detail card with label, area and review note.
    await page.locator('[id="semantic-region-north_lake"]').click();
    await page.locator('[data-testid="semantic-region-detail"]').waitFor({
      timeout: 30_000 });
    const detailText = await page.locator(
      '[data-testid="semantic-region-detail"]').innerText();
    ensure(detailText.includes("North lake system"), "DETAIL_LABEL_MISSING");
    ensure(/Area [0-9.]+ in²/u.test(detailText), "DETAIL_AREA_MISSING");
    ensure(detailText.includes("tolerance"), "DETAIL_TOLERANCE_MISSING");
    await page.getByRole("button", { name: "Dismiss", exact: true }).click();
    checks.push({ id: "region_tap_opens_semantic_detail_card", passed: true });

    // 3. Legend: six class chips; per-class on/off hides exactly its glyphs.
    const legendChips = await page.locator(
      '[data-testid^="semantic-legend-"]').count();
    ensure(legendChips === 6, "LEGEND_CHIP_COUNT_NOT_6", { legendChips });
    await page.locator('[data-testid="semantic-legend-impassable_water"]')
      .click();
    ensure(await regionGlyphs(page).count() === 19,
      "WATER_CLASS_TOGGLE_DID_NOT_HIDE_5",
      { count: await regionGlyphs(page).count() });
    await page.locator('[data-testid="semantic-legend-impassable_water"]')
      .click();
    ensure(await regionGlyphs(page).count() === 24,
      "WATER_CLASS_TOGGLE_DID_NOT_RESTORE");
    checks.push({ id: "legend_per_class_on_off_controls", passed: true,
      legendChips });

    // 4. Ambiguity disclosure is visible and honest.
    const bodyWithAmbiguity = await bodyText(page);
    ensure(bodyWithAmbiguity.includes("Reviewed open ambiguities"),
      "AMBIGUITY_CARD_MISSING");
    checks.push({ id: "ambiguity_disclosure_rendered", passed: true });

    // 5. Master boundary toggle -> boundary-off comparison screenshot.
    await page.locator('[data-testid="semantic-boundaries-toggle"]').click();
    ensure(await regionGlyphs(page).count() === 0,
      "MASTER_TOGGLE_DID_NOT_HIDE_ALL");
    await capture(page, "02-desktop-boundary-off-comparison.png");
    await page.locator('[data-testid="semantic-boundaries-toggle"]').click();
    ensure(await regionGlyphs(page).count() === 24,
      "MASTER_TOGGLE_DID_NOT_RESTORE");
    checks.push({ id: "master_boundary_toggle_off_on", passed: true });

    // 6. Editor: seeded default layout renders with a passing preview badge.
    await waitBody(page, "Preview: passing", 30_000);
    ensure(await page.locator('[data-testid^="terrain-piece-handle-"]').count()
      === 9, "EDITOR_PIECE_COUNT_NOT_9");
    const hashText = async () => page.locator(
      '[data-testid="terrain-layout-hash"]').innerText();
    const hashBefore = await hashText();
    ensure(/Layout hash [0-9a-f]{16}/u.test(hashBefore), "LAYOUT_HASH_MISSING");
    checks.push({ id: "editor_default_layout_passing_preview", passed: true,
      hash: hashBefore });

    // 7. Determinism: same seed regenerated through the UI keeps the hash;
    //    a different seed produces a different, still-passing layout.
    await page.locator('[data-testid="terrain-generate-button"]').click();
    ensure((await hashText()) === hashBefore,
      "SAME_SEED_REGENERATION_NOT_DETERMINISTIC",
      { before: hashBefore, after: await hashText() });
    await page.locator('[data-testid="terrain-seed-input"]').fill(
      "lost-temple-tabletop-b");
    await page.locator('[data-testid="terrain-generate-button"]').click();
    await waitBody(page, "Preview: passing", 30_000);
    const hashAfterB = await hashText();
    ensure(hashAfterB !== hashBefore, "DIFFERENT_SEED_SAME_LAYOUT_HASH",
      { hashBefore, hashAfterB });
    ensure(await page.locator('[data-testid^="terrain-piece-handle-"]').count()
      === 9, "SEED_B_PIECE_COUNT_NOT_9");
    await capture(page, "03-desktop-random-generated-layout.png");
    checks.push({ id: "seeded_generation_deterministic_and_seed_sensitive",
      passed: true, sameSeedStable: true, seedB: hashAfterB });

    // 8. Manual edit via keyboard-operable buttons: select, rotate, nudge.
    const firstChip = page.locator('[data-testid^="terrain-piece-chip-"]')
      .first();
    const firstChipId = await firstChip.getAttribute("data-testid");
    const firstPieceId = firstChipId.replace("terrain-piece-chip-", "");
    await firstChip.click();
    const positionText = async () => page.locator(
      '[data-testid="terrain-selected-position"]').innerText();
    const beforeEdit = await positionText();
    const rotationOf = (text) => Number(/rotation (\d+)°/u.exec(text)?.[1]);
    await page.locator('[data-testid="terrain-rotate-ccw"]').click();
    const afterRotate = await positionText();
    ensure(afterRotate !== beforeEdit
      && (rotationOf(afterRotate) - rotationOf(beforeEdit) + 360) % 360 === 15,
      "ROTATE_BUTTON_NO_EFFECT", { beforeEdit, afterRotate });
    await page.locator('[data-testid="terrain-nudge-right"]').click();
    const afterNudge = await positionText();
    ensure(afterNudge !== afterRotate, "NUDGE_BUTTON_NO_EFFECT",
      { afterRotate, afterNudge });
    checks.push({ id: "manual_edit_select_rotate_nudge_buttons", passed: true,
      afterNudge });

    // 9. Real mouse drag on the piece handle moves the piece in inches.
    const handle = page.locator(
      `[data-testid="terrain-piece-handle-${firstPieceId}"]`);
    const handleBox = await handle.boundingBox();
    ensure(handleBox, "PIECE_HANDLE_NO_BOX");
    await page.mouse.move(handleBox.x + handleBox.width / 2,
      handleBox.y + handleBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(handleBox.x + handleBox.width / 2 + 60,
      handleBox.y + handleBox.height / 2 + 40, { steps: 12 });
    await page.mouse.up();
    const afterDrag = await positionText();
    ensure(afterDrag !== afterNudge, "DRAG_NO_EFFECT",
      { afterNudge, afterDrag });
    await capture(page, "04-desktop-manual-edit.png");
    checks.push({ id: "mouse_drag_moves_piece", passed: true, afterDrag });

    // 10. Induced validation failure: exact south-lake water placement (the
    //     254-R4 documented anchor) flips the preview to FAILING with a typed
    //     semantic_impassable failure entry.
    const originalCentre = await page.evaluate(() => {
      const layout = window.__terrainEditorTestApi.getLayout();
      return { ...layout.pieces[0].centreInches };
    });
    await page.evaluate(() => {
      const api = window.__terrainEditorTestApi;
      const layout = api.getLayout();
      api.applyOperation({ kind: "move", pieceId: layout.pieces[0].pieceId,
        centreInches: { x: 40.8, y: 1.6 } });
    });
    await waitBody(page, "Preview: FAILING", 30_000);
    const failureText = await page.locator(
      '[data-testid="terrain-failure-list"]').innerText();
    ensure(failureText.includes("semantic_impassable"),
      "SEMANTIC_WATER_FAILURE_NOT_TYPED", { failureText });
    ensure((await bodyText(page)).includes("Complete-base transit"),
      "TRANSIT_ROW_MISSING_IN_FAILURE_STATE");
    await capture(page, "05-desktop-validation-failure.png");
    checks.push({ id: "induced_semantic_water_validation_failure", passed: true,
      failureSample: failureText.split("\n")[0] });

    // 11. Restored certified state.
    await page.evaluate((centre) => {
      const api = window.__terrainEditorTestApi;
      const layout = api.getLayout();
      api.applyOperation({ kind: "move", pieceId: layout.pieces[0].pieceId,
        centreInches: centre });
    }, originalCentre);
    await waitBody(page, "Preview: passing", 30_000);
    ensure(await page.locator('[data-testid="terrain-failure-list"]').count()
      === 0, "FAILURE_LIST_NOT_CLEARED");
    await capture(page, "06-desktop-restored-certified.png");
    checks.push({ id: "restored_passing_certification_preview", passed: true });

    // 12. Theme switching is presentation-only: each theme click must leave
    //     the layout hash (geometry + semantics) identical to the hash
    //     immediately before that click.
    for (const themeId of ["brood_war_badlands", "brood_war_platform",
      "starcraft_2_technology", "starcraft_2_alien", "brood_war_jungle"]) {
      const hashBeforeTheme = await hashText();
      await page.locator(`[data-testid="terrain-theme-${themeId}"]`).click();
      ensure((await hashText()) === hashBeforeTheme,
        "THEME_SWITCH_CHANGED_LAYOUT_HASH", { themeId });
      ensure((await bodyText(page)).includes("Preview: passing"),
        "THEME_SWITCH_BROKE_PREVIEW", { themeId });
    }
    checks.push({ id: "theme_tokens_presentation_only_hash_invariant",
      passed: true, themesExercised: 5 });

    // 13. Keyboard operation: focus + Enter on a nudge button edits the piece.
    const beforeKeyboard = await positionText();
    await page.locator('[data-testid="terrain-nudge-up"]').focus();
    await page.keyboard.press("Enter");
    const afterKeyboard = await positionText();
    ensure(afterKeyboard !== beforeKeyboard, "KEYBOARD_NUDGE_NO_EFFECT",
      { beforeKeyboard, afterKeyboard });
    checks.push({ id: "keyboard_enter_operates_nudge_button", passed: true });

    await desktop.close();

    // ── Narrow / touch journey ─────────────────────────────────────────
    const narrow = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: "en-US",
      reducedMotion: "reduce",
      hasTouch: true,
      isMobile: true,
    });
    const narrowPage = await narrow.newPage();
    watch(narrowPage, "narrow");
    diagnosticPage = narrowPage;
    await narrowPage.goto(origin, { waitUntil: "domcontentloaded",
      timeout: 60_000 });
    await waitBody(narrowPage, "semantic terrain boundaries", 60_000);

    const narrowBoard = narrowPage.locator(
      '[data-testid="semantic-terrain-board"]');
    const narrowBoardBox = await narrowBoard.boundingBox();
    ensure(narrowBoardBox && narrowBoardBox.y >= 0 && narrowBoardBox.y < 500
      && narrowBoardBox.height >= 200,
      "NARROW_BOARD_NOT_FIRST_VIEWPORT", { box: narrowBoardBox });
    const overflow = await narrowPage.evaluate(() => ({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
    }));
    ensure(overflow.documentWidth <= overflow.viewportWidth + 1,
      "NARROW_HORIZONTAL_OVERFLOW", overflow);
    ensure(await regionGlyphs(narrowPage).count() === 24,
      "NARROW_REGION_COUNT_NOT_24");
    await narrowPage.locator('[id="semantic-region-north_lake"]')
      .tap();
    await narrowPage.locator('[data-testid="semantic-region-detail"]')
      .waitFor({ timeout: 30_000 });
    await capture(narrowPage, "07-narrow-semantic-overlay.png");
    checks.push({ id: "narrow_overlay_board_visible_region_tap_detail",
      passed: true, board: narrowBoardBox });

    await narrowPage.getByRole("button", { name: "Dismiss", exact: true })
      .tap();
    await narrowPage.locator('[data-testid="semantic-boundaries-toggle"]')
      .tap();
    ensure(await regionGlyphs(narrowPage).count() === 0,
      "NARROW_MASTER_TOGGLE_FAILED");
    checks.push({ id: "narrow_master_boundary_toggle", passed: true });

    // Narrow editor: badge, touch selection, nudge, validation panel.
    await waitBody(narrowPage, "Preview: passing", 30_000);
    const narrowChip = narrowPage.locator(
      '[data-testid^="terrain-piece-chip-"]').first();
    await narrowChip.scrollIntoViewIfNeeded();
    await narrowChip.tap();
    const narrowPos = async () => narrowPage.locator(
      '[data-testid="terrain-selected-position"]').innerText();
    const narrowBefore = await narrowPos();
    await narrowPage.locator('[data-testid="terrain-nudge-left"]').tap();
    ensure((await narrowPos()) !== narrowBefore,
      "NARROW_TOUCH_NUDGE_NO_EFFECT");
    const validationPanel = narrowPage.locator(
      '[data-testid="terrain-validation-panel"]');
    await validationPanel.scrollIntoViewIfNeeded();
    const validationText = await validationPanel.innerText();
    ensure(validationText.includes("Complete-base transit"),
      "NARROW_TRANSIT_ROW_MISSING");
    ensure(validationText.includes("Mission reachability"),
      "NARROW_REACHABILITY_ROW_MISSING");
    ensure(/Min major separation [0-9.]+ in/u.test(validationText),
      "NARROW_SPACING_ROW_MISSING");
    await capture(narrowPage, "08-narrow-editor-validation.png");
    checks.push({ id: "narrow_editor_touch_edit_and_validation_panel",
      passed: true });
    const overflowAfter = await narrowPage.evaluate(() => ({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
    }));
    ensure(overflowAfter.documentWidth <= overflowAfter.viewportWidth + 1,
      "NARROW_EDITOR_HORIZONTAL_OVERFLOW", overflowAfter);

    await narrow.close();

    const unexpected = browserErrors.filter((entry) => !/favicon/iu.test(entry));
    ensure(unexpected.length === 0, "BROWSER_ERRORS", { unexpected });
    checks.push({ id: "no_unexpected_browser_errors", passed: true });
    }
  } catch (error) {
    try {
      if (diagnosticPage) {
        await diagnosticPage.screenshot({
          path: path.join(EVIDENCE_ROOT,
            PROJECTION_ONLY ? "projection-failure.png" : "failure.png"),
          fullPage: true });
        error.failureBodyExcerpt = (await diagnosticPage.locator("body")
          .innerText().catch(() => "")).slice(0, 3000);
      }
    } catch {}
    error.browserErrors = browserErrors.slice(0, 20);
    error.checksPassed = checks.map((entry) => entry.id);
    throw error;
  } finally {
    await browser.close();
    server.close();
  }

  const reportCore = {
    schemaVersion: "starcraft_tmg_ticket_24_slice_254r5_browser_report_v1",
    generatedAt: GENERATED_AT,
    ticket: 24,
    slices: ["254-R3", "254-R4", "254-R5"],
    subSlice: PROJECTION_ONLY
      ? "semantic-map-projection-repair"
      : "semantic-map-terrain-browser",
    projectionOnly: PROJECTION_ONLY,
    ...(PROJECTION_ONLY ? { projectionRepair: {
      finding: "layer Svg rendered square viewBox 0 0 1000 1000 with default "
        + "xMidYMid meet over art stretched to the 54x36 board rectangle, "
        + "horizontally letterboxing terrain (west_lake x=0 rendered inside "
        + "the board instead of on its left edge)",
      measurement: "svg.getScreenCTM + DOMPoint for 4 board corners and 4 "
        + "representative authored vertices versus the art element screen "
        + "rectangle; desktop 1500x1050 and narrow 390x844; tolerance "
        + `${PROJECTION_TOLERANCE_PX}px`,
      originalEvidencePreserved: true,
    } } : {}),
    status: "passed",
    assertionsPassed: checks.length,
    checks,
    artifacts,
    screenshotExplanations: SCREENSHOT_EXPLANATIONS,
    modules: moduleRecords,
    art: artRecord,
    bundle: bundleRecord,
    environment: {
      playwright: playwrightVersion,
      chromium: chromiumVersion,
      chromiumExecutable: executablePath
        ? { path: executablePath, sha256: await sha256File(executablePath) }
        : "playwright-managed",
      viewports: [
        { name: "desktop", width: 1500, height: 1050 },
        { name: "narrow-touch", width: 390, height: 844, hasTouch: true },
      ],
      reducedMotion: "reduce",
      locale: "en-US",
    },
    boundaries: {
      currentProductCodeServed: true,
      backendModulesEdited: false,
      providerCalls: 0,
      paidProviderUsed: false,
      sourceRefreshPerformed: false,
      runtimePixelInference: false,
      gameplayTruthComputedInUi: false,
      rulesAuthorityClaimedByEditorPreview: false,
      artOverwritten: false,
      roomStateMutated: false,
      trainingTruth: false,
      baseCommit: BASE_COMMIT,
    },
    elapsedSeconds: Math.round((Date.now() - started) / 100) / 10,
  };
  const serialized = JSON.stringify(reportCore);
  const report = {
    ...reportCore,
    reportHash: createHash("sha256").update(serialized).digest("hex"),
  };
  await writeFile(ACTIVE_REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`,
    "utf8");
  console.log(JSON.stringify({
    ok: true,
    checks: checks.length,
    artifacts: artifacts.length,
    report: path.relative(ROOT, ACTIVE_REPORT_PATH),
    reportHash: report.reportHash,
    elapsedSeconds: reportCore.elapsedSeconds,
  }, null, 2));
}

main().catch((error) => {
  console.error(JSON.stringify({
    ok: false,
    code: error?.code || error?.name || "UNKNOWN",
    message: String(error?.message || error).slice(0, 2000),
    details: Object.fromEntries(Object.entries(error || {})
      .filter(([key]) => !["stack", "message", "name", "code"].includes(key))),
  }, null, 2));
  process.exitCode = 1;
});
