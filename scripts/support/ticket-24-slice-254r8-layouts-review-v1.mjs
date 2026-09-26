#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8 — official layout review evidence pack.
 *
 * Per layout: official rulebook page original + extraction overlay + the
 * rules-geometry layer + base-aware routes rendered over the SAME page image
 * in the R8-4 review viewer, screenshotted at desktop 1500x1050 and 390x844
 * touch (the users' real sizes), zero browser errors asserted.
 *
 * This is calibration evidence, not product Rules certification: the layout
 * geometry is the slice-local lite calibration compile (the official binding
 * contract requires in-repo art assets; rulebook scans stay in build/).
 * No Provider calls, no credentials, no Room mutation.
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

import { evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { viewerHtml, renderRoutesOverlay } from
  "./ticket-24-slice-254r8-render-kit-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const ROOT = repoRoot();
const LAYOUTS_DIR = path.join(ROOT, "build/ticket-24-slice-254r8-layouts-v2");
const PAGES_DIR = path.join(ROOT, "build/ticket-24-slice-254r8-layouts-v1/pages");
const OUT_DIR = path.join(LAYOUTS_DIR, "review");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Same lite rasterizer semantics as the v2 extractor (calibration path).
const LITE_CLASSIFICATION = {
  impassable_structure: { terrainKind: "impassable", size: 2,
    standableHorizontalSurface: false },
  grass_sight: { terrainKind: "grass", size: 2,
    standableHorizontalSurface: false },
  ordinary_cover: { terrainKind: "ordinary", size: 1,
    standableHorizontalSurface: false },
  standable_high_ground: { terrainKind: "ordinary", size: 3,
    standableHorizontalSurface: true },
};
function pointInRingIn(point, ring) {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a, a += 1) {
    const pa = ring[a]; const pb = ring[b];
    if ((pa[1] > point[1]) !== (pb[1] > point[1])
      && point[0] < ((pb[0] - pa[0]) * (point[1] - pa[1])) / (pb[1] - pa[1]) + pa[0]) {
      inside = !inside;
    }
  }
  return inside;
}
function liteCompile(geometryRaw) {
  const { widthInches, heightInches } = geometryRaw.battlefield;
  const res = 0.25;
  const regions = [];
  for (const region of geometryRaw.regions) {
    if (region.geometry.kind !== "polygon") continue;
    const ringInches = region.geometry.rings[0].map(([nx, ny]) => [
      nx / 1000 * widthInches, ny / 1000 * heightInches]);
    const xs = ringInches.map((p) => p[0]); const ys = ringInches.map((p) => p[1]);
    const cells = [];
    for (let cy = Math.floor(Math.min(...ys) / res); cy * res <= Math.max(...ys);
      cy += 1) {
      for (let cx = Math.floor(Math.min(...xs) / res); cx * res <= Math.max(...xs);
        cx += 1) {
        const x0 = cx * res; const y0 = cy * res;
        const samples = [[x0 + res / 2, y0 + res / 2], [x0, y0], [x0 + res, y0],
          [x0, y0 + res], [x0 + res, y0 + res]];
        if (samples.some((p) => pointInRingIn(p, ringInches))) {
          cells.push({ minXMilliInches: Math.round(x0 * 1000),
            maxXMilliInches: Math.round((x0 + res) * 1000),
            minYMilliInches: Math.round(y0 * 1000),
            maxYMilliInches: Math.round((y0 + res) * 1000) });
        }
      }
    }
    regions.push({ regionId: region.regionId, label: region.label,
      semanticClass: region.semanticClass,
      rulesClassification: LITE_CLASSIFICATION[region.semanticClass],
      footprintCells: cells,
      accessPoints: (region.accessPointsLite || []).map((ap, index) => ({
        accessPointId: `lite:${region.regionId}:ap${index + 1}`, role: "ramp",
        footprint: { minXMilliInches: Math.round(ap.footprint.xMin * 1000),
          maxXMilliInches: Math.round(ap.footprint.xMax * 1000),
          minYMilliInches: Math.round(ap.footprint.yMin * 1000),
          maxYMilliInches: Math.round(ap.footprint.yMax * 1000) },
        groundApproachPath: [{ x: ap.approach.x, y: ap.approach.y }] })) });
  }
  return { battlefield: geometryRaw.battlefield, regions };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const report = { schema: "starcraft_tmg_ticket_24_r8_layouts_review_v1",
    version: "1.0.0",
    generatedBy: "scripts/support/ticket-24-slice-254r8-layouts-review-v1.mjs",
    calibrationOnly: true, trainingTruth: false, providerCalls: 0,
    layouts: [], browserErrors: [] };

  const layoutIds = readdirSync(LAYOUTS_DIR)
    .filter((file) => file.endsWith("-geometry-v1.json"))
    .map((file) => file.replace(/-geometry-v1\.json$/, "")).sort();

  // Static server for the viewer pages + page art.
  const server = http.createServer(async (request, response) => {
    try {
      const urlPath = decodeURIComponent((request.url || "/").split("?")[0]);
      const file = path.join(OUT_DIR, urlPath.replace(/^\/+/, ""));
      if (file.startsWith(OUT_DIR) && existsSync(file)
        && (await stat(file)).isFile()) {
        const body = await readFile(file);
        response.writeHead(200, { "content-type": file.endsWith(".html")
          ? "text/html; charset=utf-8" : "image/png" });
        response.end(body);
        return;
      }
      response.writeHead(404); response.end("not found");
    } catch (error) { response.writeHead(500); response.end(String(error)); }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;

  const { chromium } = requireExpo("playwright");
  const cacheRoot = path.join(os.homedir(), "Library/Caches/ms-playwright");
  let executablePath = null;
  if (existsSync(cacheRoot)) {
    const candidates = [];
    for (const entry of readdirSync(cacheRoot, { withFileTypes: true })) {
      if (!entry.name.startsWith("chromium_headless_shell-")) continue;
      const base = path.join(cacheRoot, entry.name);
      for (const sub of readdirSync(base, { withFileTypes: true })) {
        const candidate = path.join(base, sub.name, "chrome-headless-shell");
        if (existsSync(candidate)) candidates.push(candidate);
      }
    }
    candidates.sort().reverse();
    if (candidates.length) executablePath = candidates[0];
  }
  const browser = await chromium.launch({ headless: true,
    ...(executablePath ? { executablePath } : {}) });

  try {
    for (const layoutId of layoutIds) {
      const geometryRaw = JSON.parse(await readFile(
        path.join(LAYOUTS_DIR, `${layoutId}-geometry-v1.json`), "utf8"));
      const extraction = JSON.parse(await readFile(
        path.join(LAYOUTS_DIR, "official-layout-extraction-v2.json"), "utf8"));
      const entry = extraction.layouts.find((item) => item.layoutId === layoutId);
      const pageFile = path.join(PAGES_DIR,
        `layout-page-${entry.pdfPage}-${entry.pdfPage}.png`);
      const pagePngFull = PNG.sync.read(await readFile(pageFile));
      // Crop to the map square: normalized/battlefield coordinates map to the
      // square, not the full page (misregistration found in round 1).
      const sq = entry.mapSquarePx;
      const pagePng = new PNG({ width: sq.xMax - sq.xMin,
        height: sq.yMax - sq.yMin });
      PNG.bitblt(pagePngFull, pagePng, sq.xMin, sq.yMin,
        pagePng.width, pagePng.height, 0, 0);

      // Rebuild the topology deterministically (same convention as v2).
      const geometry = liteCompile(geometryRaw);
      const { widthInches, heightInches } = geometryRaw.battlefield;
      const anchors = { side_a: { x: widthInches / 2, y: 3 },
        side_b: { x: widthInches / 2, y: heightInches - 3 } };
      const targets = [
        { targetId: "convention-centre",
          coordinate: { x: widthInches / 2, y: heightInches / 2 },
          accessDistanceInches: 3 },
        { targetId: "convention-quarter-west",
          coordinate: { x: widthInches / 4, y: heightInches / 2 },
          accessDistanceInches: 3 },
        { targetId: "convention-quarter-east",
          coordinate: { x: widthInches * 3 / 4, y: heightInches / 2 },
          accessDistanceInches: 3 }];
      const topology = evaluateBaseAwareTopology(geometry, { anchors, targets });
      const fair = topology.fairnessSignature;
      const hardFails = fair.asymmetricAccessHardFailures;
      const fairnessConsistent = JSON.stringify(hardFails)
        === JSON.stringify(entry.fairness.hardFails);
      assert.ok(fairnessConsistent,
        `${layoutId}: rebuilt topology hardFails match the v2 report`);

      // Viewer-binding shape for the review viewer (normalized rings + page art).
      const viewerBinding = {
        displayName: `${layoutId}（校准）`,
        bindingHash: sha256(Buffer.from(JSON.stringify(geometryRaw.regions))),
        art: { pixelSize: { width: pagePng.width, height: pagePng.height } },
        regions: geometryRaw.regions.map((region) => ({
          regionId: region.regionId, label: region.label,
          semanticClass: region.semanticClass,
          reviewNote: region.reviewNote || "",
          artEvidence: region.artEvidence || "",
          geometry: region.geometry })),
      };
      const page = viewerHtml(layoutId, viewerBinding,
        PNG.sync.write(pagePng).toString("base64"));
      const viewerPath = path.join(OUT_DIR, `${layoutId}-review.html`);
      await writeFile(viewerPath, page);

      // Routes overlay on the page image.
      const routesPath = path.join(OUT_DIR, `${layoutId}-routes-overlay.png`);
      renderRoutesOverlay(pagePng, { ...viewerBinding,
        normalizedSpace: geometryRaw.normalizedSpace,
        battlefield: geometryRaw.battlefield },
        { targets, topology }, routesPath);

      const shots = [];
      for (const viewport of [{ id: "desktop", width: 1500, height: 1050 },
        { id: "narrow-390", width: 390, height: 844, touch: true }]) {
        const context = await browser.newContext({
          viewport: { width: viewport.width, height: viewport.height },
          hasTouch: viewport.touch || false, reducedMotion: "reduce" });
        const pg = await context.newPage();
        pg.on("pageerror", (error) => report.browserErrors.push(String(error)));
        pg.on("console", (message) => {
          if (message.type() === "error") report.browserErrors.push(message.text());
        });
        await pg.goto(`${origin}/${layoutId}-review.html`);
        await pg.locator("svg polygon, svg polyline").first().waitFor();
        const shot = path.join(OUT_DIR, `${layoutId}-${viewport.id}.png`);
        await pg.screenshot({ path: shot });
        shots.push(path.basename(shot));
        await context.close();
      }
      report.layouts.push({ layoutId,
        regions: geometryRaw.regions.length,
        hardFails, symmetricAbsence: fair.symmetricAbsenceDiagnostics,
        entryCapacityRatio: fair.entryCapacityRatio,
        advisoryEvaluation: fair.advisoryEvaluation,
        fairnessConsistent,
        shots: [...shots, path.basename(routesPath)],
        artifacts: { viewer: `${layoutId}-review.html` } });
      console.log(`ok [${layoutId}] regions=${geometryRaw.regions.length} `
        + `hardFails=${hardFails.length} shots=${shots.length + 1}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(report.browserErrors, [],
    report.browserErrors.join(" | "));
  const reportPath = path.join(OUT_DIR, "layout-review-report-v1.json");
  await writeFile(reportPath, JSON.stringify(report, null, 2));
  console.log(`\nPASS ${report.layouts.length} layouts, 0 browser errors`);
  console.log(`report: ${path.relative(ROOT, reportPath)}`);
  console.log(`reportHash ${sha256(await readFile(reportPath))}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
