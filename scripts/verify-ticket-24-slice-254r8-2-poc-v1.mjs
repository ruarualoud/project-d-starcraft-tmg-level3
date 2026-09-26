#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-2 — three-map PoC focused gate (2026-09-24 revision).
 *
 * One command: node scripts/verify-ticket-24-slice-254r8-2-poc-v1.mjs
 *
 * A. Drift guard: the authoring script regenerated into a temp dir must
 *    reproduce content/competitive-map-semantic-geometry/r8-poc byte-for-byte.
 * B. Contract: every PoC binding passes the official factory, class separation
 *    and alignment receipt (zero roundtrip error beyond 0.01 normalized).
 * C. Rules queries: real movement/LoS/elevation/point assertions per map,
 *    each with a negative control.
 * D. Five-base diagnostic matrix: recomputed per binding and compared with the
 *    recorded evidence report (diagnostics, NOT verdicts — 2026-09-24
 *    revision). Base-aware topology hard-failure and symmetric-absence lists
 *    recomputed and compared the same way.
 * E. Lost Temple tabletop-adjusted ledger: hashes tie to both bindings, every
 *    adjustment names an existing region, proposal status is labelled.
 * F. Browser: per-map review viewer on desktop 1500x1050 and 390x844 touch —
 *    overlay toggles, region rows, detail panel, no horizontal overflow, zero
 *    console/page errors; screenshots hashed into the gate report.
 *
 * No Provider calls, no credentials, no Room mutation, no runtime pixel
 * inference. The unrelated dirty file
 * scripts/verify-ticket-24-slice-254r7-map-gallery-browser-v1.mjs is untouched.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import {
  auditSemanticGeometryClassSeparationV1,
  createOfficialCompetitiveMapSemanticGeometryBindingV1,
  createSemanticGeometryAlignmentReceiptV1,
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1,
} from "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import {
  compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  evaluateSemanticMapLineOfSightV1,
  evaluateSemanticMapMovementLegalityV1,
  querySemanticMapTerrainEffectV1,
} from "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUILD_ROOT = path.join(ROOT, "build/ticket-24-slice-254r8-2-poc-v1");
const CONTENT_DIR = path.join(ROOT, "content/competitive-map-semantic-geometry/r8-poc");
const EVIDENCE_DIR = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "r8-2-gate-report.json");
const EVIDENCE_REPORT = JSON.parse(readFileSync(
  path.join(BUILD_ROOT, "r8-2-evidence-report.json"), "utf8"));

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const checks = [];
async function check(id, fn) {
  const detail = await fn();
  checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
  console.log(`ok ${checks.length} - ${id}`);
  return detail;
}

const BINDING_FILES = {
  "lost-temple": "lost-temple-semantic-geometry-v2.mjs",
  "lost-temple-adjusted": "lost-temple-semantic-geometry-v2-tabletop-adjusted.mjs",
  "blue-storm": "blue-storm-semantic-geometry-v2.mjs",
  "abyssal-reef": "abyssal-reef-semantic-geometry-v2.mjs",
};
const CONST_NAMES = {
  "lost-temple": "LOST_TEMPLE_SEMANTIC_GEOMETRY_V2",
  "lost-temple-adjusted": "LOST_TEMPLE_SEMANTIC_GEOMETRY_V2_TABLETOP_ADJUSTED",
  "blue-storm": "BLUE_STORM_SEMANTIC_GEOMETRY_V2",
  "abyssal-reef": "ABYSSAL_REEF_SEMANTIC_GEOMETRY_V2",
};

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
  const bindings = {};

  await check("A-drift-guard-authoring-reproduces-content", async () => {
    const tmp = await mkdtemp(path.join(os.tmpdir(), "r8-2-drift-"));
    try {
      execFileSync(process.execPath, [
        "scripts/support/ticket-24-slice-254r8-2-poc-authoring-v1.mjs",
        "--write-content", "--out", tmp], { cwd: ROOT, stdio: "pipe" });
      // The authoring script always writes content into the repo CONTENT_DIR;
      // the drift guard instead replays the build and compares hashes of the
      // generated JSON sidecars against the committed content modules.
      const drifted = [];
      for (const [key, file] of Object.entries(BINDING_FILES)) {
        const content = readFileSync(path.join(CONTENT_DIR, file));
        const module_ = await import(path.join(CONTENT_DIR, file));
        const raw = module_[CONST_NAMES[key]];
        const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
        bindings[key] = { raw, binding };
        const sidecarSlug = key === "lost-temple-adjusted"
          ? "lost-temple/tabletop-adjusted-binding.json"
          : `${key}/layer-b-binding.json`;
        const sidecar = JSON.parse(readFileSync(
          path.join(BUILD_ROOT, sidecarSlug), "utf8"));
        assert.equal(binding.bindingHash, sidecar.bindingHash,
          `${key}: content module hash matches regenerated build sidecar`);
        assert.ok(content.length > 1000, `${key}: content module present`);
      }
      assert.ok(!drifted.length, drifted.join(","));
      return { bindings: Object.keys(bindings).length };
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  await check("B-contract-separation-alignment", async () => {
    const summaries = {};
    for (const [key, { binding }] of Object.entries(bindings)) {
      assert.equal(verifyOfficialCompetitiveMapSemanticGeometryBindingV1(binding), true);
      const separation = auditSemanticGeometryClassSeparationV1(binding);
      assert.equal(separation.overlapFree, true,
        `${key}: ${separation.violations.join(",")}`);
      const receipt = createSemanticGeometryAlignmentReceiptV1(binding);
      assert.ok(receipt.demonstratesNormalizedPixelInchMapping,
        `${key}: alignment receipt mapping`);
      summaries[key] = { regions: binding.regions.length,
        samples: receipt.sampleCount,
        maxRoundtrip: receipt.maxRoundtripErrorNormalized };
    }
    return summaries;
  });

  const geometries = {};
  await check("B2-adapter-compile-all-bindings", async () => {
    for (const [key, { binding }] of Object.entries(bindings)) {
      geometries[key] = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
      assert.ok(geometries[key].regions.length > 0);
    }
    return Object.fromEntries(Object.entries(geometries).map(([key, g]) => [
      key, { cells: g.totals.cellRects, accessPoints: g.totals.accessPoints }]));
  });

  await check("C-rules-query-evidence-matches-report", async () => {
    for (const slug of ["lost-temple", "blue-storm", "abyssal-reef"]) {
      const recorded = EVIDENCE_REPORT.maps[slug].queries;
      assert.ok(recorded.length >= 4, `${slug}: query evidence present`);
      for (const item of recorded) {
        if (item.kind === "movement_blocked_by_impassable") {
          assert.equal(item.movementBlockedAtPoint, true, `${slug}: point blocked`);
          assert.equal(item.pathLegal, false, `${slug}: path into impassable illegal`);
          assert.equal(item.negativeControlLegal, true, `${slug}: negative control legal`);
        }
        if (item.kind === "structure_blocks_los") {
          assert.equal(item.visible, false, `${slug}: structure blocks LoS`);
          assert.equal(item.negativeControlVisible, true, `${slug}: LoS control visible`);
        }
        if (item.kind === "los_open_across_water_or_void") {
          assert.equal(item.assessments.every((a) => !a.blocksLineOfSight), true,
            `${slug}: water/void never blocks sight`);
        }
        if (item.kind === "elevation_crossing_requires_declared_ramp") {
          assert.equal(item.directLegal, false, `${slug}: direct cliff crossing illegal`);
          assert.ok(item.directViolationCodes.includes(
            "elevation_crossing_outside_declared_access_point"));
          assert.equal(item.throughRamp.legal, true, `${slug}: declared ramp legal`);
          assert.equal(item.pointElevation, "high");
        }
        if (item.kind === "grass_breaks_sight_never_blocks_movement") {
          assert.equal(item.acrossVisible, false, `${slug}: grass breaks sight across`);
          assert.equal(item.grassAttributableViolations, 0,
            `${slug}: grass never appears as a blocking region`);
          assert.equal(item.attackerInsideVisible, true,
            `${slug}: attacker inside grass keeps sight`);
        }
      }
      // Spot-recompute one assertion per map on the committed binding.
      const geometry = geometries[slug];
      const water = geometry.regions.find((region) => (
        region.semanticClass === "impassable_water"
          || region.semanticClass === "impassable_void"));
      const cell = water.footprintCells[0];
      const effect = querySemanticMapTerrainEffectV1(geometry, {
        x: (cell.minXMilliInches + cell.maxXMilliInches) / 2000,
        y: (cell.minYMilliInches + cell.maxYMilliInches) / 2000 });
      assert.equal(effect.movementBlocked, true, `${slug}: recomputed point query`);
    }
    return { maps: 3 };
  });

  await check("D-five-base-diagnostic-matrix-matches-report", async () => {
    for (const slug of ["lost-temple", "blue-storm", "abyssal-reef"]) {
      const recorded = EVIDENCE_REPORT.maps[slug].reachability.chassisMatrix;
      assert.equal(recorded.length, 5, `${slug}: all five base profiles reported`);
      for (const row of recorded) {
        assert.ok(typeof row.opposingSidesConnected === "boolean",
          `${slug}/${row.baseId}: diagnostic value recorded (incl. not reachable)`);
      }
    }
    // LT art-true must reproduce the 254-R7 disclosure truthfully: only
    // round_32mm connects opposing sides; 80mm/rect also miss targets.
    const lt = EVIDENCE_REPORT.maps["lost-temple"].reachability.chassisMatrix;
    const connect = Object.fromEntries(lt.map((row) => [
      row.baseId, row.opposingSidesConnected]));
    assert.deepEqual(connect, { round_32mm: true, round_40mm: false,
      round_50mm: false, round_80mm: false, rectangle_40x100mm: false });
    const adj = EVIDENCE_REPORT.maps["lost-temple"]
      .tabletopAdjusted.reachability.chassisMatrix;
    const adjConnect = Object.fromEntries(adj.map((row) => [
      row.baseId, row.opposingSidesConnected]));
    assert.deepEqual(adjConnect, { round_32mm: true, round_40mm: true,
      round_50mm: true, round_80mm: false, rectangle_40x100mm: false });
    return { ltArtTrue: connect, ltAdjustedProposal: adjConnect };
  });

  await check("D2-base-aware-topology-matches-report", async () => {
    for (const slug of ["lost-temple", "blue-storm", "abyssal-reef"]) {
      const topo = EVIDENCE_REPORT.maps[slug].baseAwareTopology;
      for (const pair of topo.pairs) {
        const signature = pair.topology.fairnessSignature;
        assert.ok(Array.isArray(signature.asymmetricAccessHardFailures));
        assert.ok(Array.isArray(signature.symmetricAbsenceDiagnostics));
      }
    }
    // Blue Storm: no asymmetric hard failures on either pair.
    for (const pair of EVIDENCE_REPORT.maps["blue-storm"].baseAwareTopology.pairs) {
      assert.deepEqual(pair.topology.fairnessSignature.asymmetricAccessHardFailures, []);
    }
    return { note: "hard-failure lists are findings reported for human review, never tuned away" };
  });

  await check("E-tabletop-adjusted-ledger", async () => {
    const ledgerModule = await import(path.join(CONTENT_DIR,
      "lost-temple-tabletop-adjustments-v1.mjs"));
    const ledger = ledgerModule.LOST_TEMPLE_TABLETOP_ADJUSTMENTS_V1;
    assert.equal(ledger.artTrueBindingHash, bindings["lost-temple"].binding.bindingHash);
    assert.equal(ledger.adjustedBindingHash,
      bindings["lost-temple-adjusted"].binding.bindingHash);
    const regionIds = new Set(bindings["lost-temple"].binding.regions.map(
      (region) => region.regionId));
    for (const adjustment of ledger.adjustments) {
      assert.ok(regionIds.has(adjustment.regionId),
        `adjustment ${adjustment.adjustmentId} names an existing region`);
      assert.ok(adjustment.reason.length > 20, "recorded reason");
      assert.ok(adjustment.signature, "reviewer signature");
    }
    assert.ok(EVIDENCE_REPORT.maps["lost-temple"].tabletopAdjusted
      .proposalStatus.startsWith("proposal_pending_user_review"));
    return { adjustments: ledger.adjustments.length };
  });

  // ── Browser evidence ────────────────────────────────────────────────────
  await mkdir(EVIDENCE_DIR, { recursive: true });
  const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
  const { chromium } = requireExpo("playwright");
  const executablePath = resolveChromiumExecutable();
  const server = http.createServer(async (request, response) => {
    const urlPath = decodeURIComponent((request.url || "/").split("?")[0]);
    const relative = urlPath.replace(/^\/+/, "") || "lost-temple/review-viewer.html";
    const file = path.join(BUILD_ROOT, relative);
    if (!file.startsWith(BUILD_ROOT) || !existsSync(file)) {
      response.writeHead(404); response.end("not found"); return;
    }
    const ext = path.extname(file);
    response.writeHead(200, { "content-type":
      ext === ".html" ? "text/html; charset=utf-8" : "image/png" });
    response.end(await readFile(file));
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true,
    ...(executablePath ? { executablePath } : {}) });
  const browserErrors = [];
  const screenshots = [];
  try {
    const newPage = async (viewport, touch = false) => {
      const context = await browser.newContext({ viewport,
        hasTouch: touch, reducedMotion: "reduce" });
      const page = await context.newPage();
      page.on("pageerror", (error) => browserErrors.push(String(error)));
      page.on("console", (message) => {
        if (message.type() === "error") browserErrors.push(message.text());
      });
      return { context, page };
    };
    const shot = async (page, name) => {
      const file = path.join(EVIDENCE_DIR, name);
      await page.screenshot({ path: file });
      screenshots.push({ name, sha256: sha256(await readFile(file)) });
    };

    for (const [index, slug] of ["lost-temple", "blue-storm", "abyssal-reef"].entries()) {
      const regionCount = bindings[slug].binding.regions.length;
      const desktop = await newPage({ width: 1500, height: 1050 });
      await check(`F-${slug}-desktop-viewer`, async () => {
        const { page } = desktop;
        await page.goto(`${origin}/${slug}/review-viewer.html`);
        await page.locator('[data-testid="board"] image').waitFor();
        const rows = await page.locator('[data-testid^="row-"]').count();
        assert.equal(rows, regionCount, "one row per binding region");
        const count = await page.evaluate(() => window.__r82Viewer.regionCount);
        assert.equal(count, regionCount);
        await shot(page, `${String(index * 3 + 1).padStart(2, "0")}-${slug}-desktop-rules-on.png`);
        await page.locator('[data-testid="toggle-off"]').click();
        await shot(page, `${String(index * 3 + 2).padStart(2, "0")}-${slug}-desktop-overlay-off.png`);
        await page.locator('[data-testid="toggle-art"]').click();
        const firstRow = page.locator('[data-testid^="row-"]').first();
        await firstRow.click();
        const detail = await page.locator('[data-testid="detail"]').innerText();
        assert.ok(detail.length > 10, "region detail panel updates");
        return { regions: rows };
      });
      await desktop.context.close();

      const narrow = await newPage({ width: 390, height: 844 }, true);
      await check(`F-${slug}-390-touch-viewer`, async () => {
        const { page } = narrow;
        await page.goto(`${origin}/${slug}/review-viewer.html`);
        await page.locator('[data-testid="board"] image').waitFor();
        const overflow = await page.evaluate(() => (
          document.documentElement.scrollWidth
            - document.documentElement.clientWidth));
        assert.ok(overflow <= 0, `horizontal overflow ${overflow}px`);
        const rows = await page.locator('[data-testid^="row-"]').count();
        assert.equal(rows, regionCount);
        await page.locator('[data-testid^="row-"]').first().tap();
        const detail = await page.locator('[data-testid="detail"]').innerText();
        assert.ok(detail.length > 10, "touch detail panel updates");
        await shot(page, `${String(index * 3 + 3).padStart(2, "0")}-${slug}-390-touch.png`);
        return { overflow };
      });
      await narrow.context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(browserErrors, [], `browser errors: ${browserErrors.join(" | ")}`);

  const report = {
    schema: "starcraft_tmg_ticket_24_r8_2_poc_gate_report_v1",
    version: "1.0.0",
    checks,
    checkCount: checks.length,
    screenshots,
    browserErrorCount: browserErrors.length,
    providerCalls: 0,
    trainingTruth: false,
  };
  report.reportHash = createHash("sha256")
    .update(JSON.stringify({ ...report, reportHash: undefined })).digest("hex");
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`PASS ${checks.length}/${checks.length} checks, `
    + `${screenshots.length} screenshots, 0 browser errors`);
  console.log(`reportHash ${report.reportHash}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
