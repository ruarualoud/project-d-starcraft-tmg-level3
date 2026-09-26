#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-1 — focused gate for the deterministic art-aligned
 * segmentation toolchain and the offline human review bench.
 *
 * Proves:
 *   A. the segmentation tool v2 is byte-for-byte reproducible (two full runs
 *      of all three sample maps produce identical artifact hashes), preserves
 *      the source art byte-identically, emits measured visual candidate
 *      masks / connected components / edge maps / vector candidates /
 *      ambiguity lists / params+provenance reports, and derives NOTHING from
 *      topology records (the rejected topology-anchor route);
 *   B. the offline review bench renders the real candidates over the real
 *      art and supports the full human review loop — accept, reject,
 *      boundary vertex drag / insert / delete, component split, region
 *      merge, visual reclass, ambiguity notes — each recorded in an
 *      exportable review log with a mandatory human reason, on desktop and
 *      390px touch.
 *
 * This slice fills NO rules semantics and certifies NO map. Writes a
 * machine-readable report and Chinese screenshot captions under
 * build/ticket-24-slice-254r8-art-aligned-segmentation-v1/.
 * No Provider call, no credential read, no network, no Room mutation.
 */

import assert from "node:assert/strict";
import { execFile as execFileCb } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const execFile = promisify(execFileCb);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const BUILD_ROOT = path.join(ROOT,
  "build/ticket-24-slice-254r8-art-aligned-segmentation-v1");
const RERUN_ROOT = `${BUILD_ROOT}-determinism-rerun`;
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "r8-1-gate-report.json");
const CAPTIONS_PATH = path.join(BUILD_ROOT, "screenshot-captions-zh.md");

const SLUGS = ["lost-temple", "blue-storm", "abyssal-reef"];
const ART_BY_SLUG = {
  "lost-temple":
    "assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png",
  "blue-storm":
    "assets/client/battlefield/maps/brood-war/blue-storm-display-v3.png",
  "abyssal-reef":
    "assets/client/battlefield/maps/starcraft-2/abyssal-reef-display-v1.png",
};
const REQUIRED_ARTIFACTS = [
  "mask-edges-sobel.png", "mask-texture-luma-stddev.png",
  "combined-clusters.png", "ascii-clusters.txt",
  "proposed-contours-overlay.png", "proposed-contours.json",
  "ambiguities.json", "segmentation-report.json",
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

function resolveChromiumExecutable() {
  const cacheRoot = path.join(os.homedir(), "Library/Caches/ms-playwright");
  const candidates = [];
  if (existsSync(cacheRoot)) {
    for (const entry of readdirSyncEntries(cacheRoot)) {
      if (!entry.name.startsWith("chromium_headless_shell-")) continue;
      const base = path.join(cacheRoot, entry.name);
      for (const sub of readdirSyncEntries(base)) {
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
function readdirSyncEntries(dir) {
  return readdirSync(dir, { withFileTypes: true });
}

async function hashTree(dir) {
  const result = {};
  const walk = async (current, prefix) => {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(full, rel);
      else result[rel] = await sha256File(full);
    }
  };
  await walk(dir, "");
  return result;
}

function ringIsNonTrivial(outer) {
  if (outer.length < 5) return false;
  return outer.some((point, index) => {
    const next = outer[(index + 1) % outer.length];
    return point[0] !== next[0] && point[1] !== next[1];
  });
}

async function main() {
  const started = Date.now();
  await rm(RERUN_ROOT, { recursive: true, force: true });
  await mkdir(EVIDENCE_ROOT, { recursive: true });

  // ── Scope guard: no production geometry/rules/art touched ───────────────
  await check("scope-guard-no-production-geometry-rules-art-changes", async () => {
    const { stdout } = await execFile("git",
      ["status", "--porcelain", "--", "content", "packages", "apps", "assets"],
      { cwd: ROOT });
    assert.equal(stdout.trim(), "",
      `production paths must stay untouched: ${stdout}`);
    return { clean: true };
  });

  // ── A. Determinism + artifact completeness ──────────────────────────────
  await check("segmentation-canonical-run", async () => {
    await execFile(process.execPath, [path.join(ROOT,
      "scripts/support/ticket-24-art-segmentation-v2.mjs")],
      { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
    return { maps: SLUGS };
  });
  await check("segmentation-determinism-rerun", async () => {
    await execFile(process.execPath, [path.join(ROOT,
      "scripts/support/ticket-24-art-segmentation-v2.mjs"),
      "--out-root", RERUN_ROOT], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
    return { rerunRoot: path.relative(ROOT, RERUN_ROOT) };
  });
  await check("segmentation-byte-identical-between-runs", async () => {
    const a = await hashTree(BUILD_ROOT);
    const b = await hashTree(RERUN_ROOT);
    const aOnly = Object.keys(a).filter((key) => !(key in b));
    const diff = Object.keys(a).filter((key) => key in b && a[key] !== b[key]);
    assert.deepEqual(diff, [], `differing artifacts: ${diff.join(",")}`);
    const allowedExtra = aOnly.filter((key) => !key.startsWith("browser-evidence/")
      && key !== "r8-1-gate-report.json" && key !== "screenshot-captions-zh.md"
      && !key.endsWith("review-bench.html"));
    assert.deepEqual(allowedExtra, [],
      `unexpected canonical-only artifacts: ${allowedExtra.join(",")}`);
    return { comparedFiles: Object.keys(b).length };
  });
  const contoursBySlug = {};
  for (const slug of SLUGS) {
    await check(`artifacts-complete-${slug}`, async () => {
      const dir = path.join(BUILD_ROOT, slug);
      for (const name of [`source-${slug}.png`, ...REQUIRED_ARTIFACTS]) {
        assert.ok(existsSync(path.join(dir, name)), `missing ${slug}/${name}`);
      }
      const sourceHash = await sha256File(path.join(dir, `source-${slug}.png`));
      const artHash = await sha256File(path.join(ROOT, ART_BY_SLUG[slug]));
      assert.equal(sourceHash, artHash, "source copy must be byte-identical");
      const report = JSON.parse(await readFile(
        path.join(dir, "segmentation-report.json"), "utf8"));
      assert.equal(report.schema,
        "starcraft_tmg_ticket_24_segmentation_report_v2");
      assert.equal(report.art.sha256, artHash);
      assert.ok(report.toolVersion && report.deterministicSeed
        && report.parameters?.k === 10
        && report.parameters.candidateRules?.length >= 5,
        "params + provenance recorded");
      const contours = JSON.parse(await readFile(
        path.join(dir, "proposed-contours.json"), "utf8"));
      contoursBySlug[slug] = contours;
      assert.equal(contours.schema, "starcraft_tmg_ticket_24_proposed_contours_v2");
      assert.ok(Object.keys(contours.candidates).length >= 1,
        "at least one candidate class");
      for (const [classId, candidate] of Object.entries(contours.candidates)) {
        assert.ok(candidate.components.length >= 1, `${classId} has components`);
        for (const component of candidate.components) {
          assert.ok(component.outer.length >= 3,
            `${classId}#${component.index} outer ring >= 3 vertices`);
          assert.ok(Array.isArray(component.anchorNormalized),
            "anchor recorded");
        }
        const largest = [...candidate.components]
          .sort((x, y) => y.areaNormalized2 - x.areaNormalized2)[0];
        assert.ok(ringIsNonTrivial(largest.outer),
          `${slug}/${classId} largest component must be a real contour, `
          + "not a rectangle/blob (>=5 vertices, >=1 non-axis-aligned edge)");
      }
      const ambiguities = JSON.parse(await readFile(
        path.join(dir, "ambiguities.json"), "utf8"));
      assert.ok(ambiguities.ambiguities.length >= 1,
        "ambiguity list recorded (soft-boundary disclosure at minimum)");
      const raw = await readFile(path.join(dir, "proposed-contours.json"),
        "utf8");
      assert.ok(!/topology/i.test(raw),
        "contours must not reference topology records (rejected route)");
      return { sourceSha256: sourceHash.slice(0, 16),
        candidateClasses: Object.keys(contours.candidates),
        ambiguityCount: ambiguities.ambiguities.length };
    });
  }
  await check("candidate-classes-measured-not-template", async () => {
    const lt = Object.keys(contoursBySlug["lost-temple"].candidates);
    const bs = Object.keys(contoursBySlug["blue-storm"].candidates);
    const ar = Object.keys(contoursBySlug["abyssal-reef"].candidates);
    for (const expected of ["water_like", "foliage_like", "bare_ground"]) {
      assert.ok(lt.includes(expected), `lost-temple expects ${expected}`);
    }
    for (const expected of ["water_like", "rough_ground"]) {
      assert.ok(bs.includes(expected), `blue-storm expects ${expected}`);
      assert.ok(ar.includes(expected), `abyssal-reef expects ${expected}`);
    }
    // Measured per-map results differ; no shared template blob.
    const counts = SLUGS.map((slug) => JSON.stringify(
      Object.fromEntries(Object.entries(contoursBySlug[slug].candidates)
        .map(([id, c]) => [id, c.components.length]))));
    assert.ok(new Set(counts).size === SLUGS.length,
      "per-map candidate structure must differ (measured, not templated)");
    return { lostTemple: lt, blueStorm: bs, abyssalReef: ar };
  });

  // ── B. Review bench (real browser) ──────────────────────────────────────
  await check("review-bench-generation", async () => {
    await execFile(process.execPath, [path.join(ROOT,
      "scripts/support/ticket-24-review-bench-v1.mjs")],
      { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
    for (const slug of SLUGS) {
      assert.ok(existsSync(path.join(BUILD_ROOT, slug, "review-bench.html")),
        `bench html missing for ${slug}`);
    }
    return { benches: SLUGS };
  });

  const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
  const { chromium } = requireExpo("playwright");
  const playwrightVersion = requireExpo("playwright/package.json").version;
  const executablePath = resolveChromiumExecutable();

  const server = http.createServer(async (request, response) => {
    const urlPath = decodeURIComponent((request.url || "/").split("?")[0]);
    const relative = urlPath.replace(/^\/+/, "") || "lost-temple/review-bench.html";
    const file = path.join(BUILD_ROOT, relative);
    if (!file.startsWith(BUILD_ROOT) || !existsSync(file)) {
      response.writeHead(404); response.end("not found"); return;
    }
    const ext = path.extname(file);
    response.writeHead(200, { "content-type":
      ext === ".html" ? "text/html; charset=utf-8"
        : ext === ".png" ? "image/png" : "application/json" });
    response.end(await readFile(file));
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;

  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  const chromiumVersion = browser.version();
  const browserErrors = [];
  const screenshots = [];
  async function shot(page, name) {
    const file = path.join(EVIDENCE_ROOT, name);
    await page.screenshot({ path: file });
    screenshots.push({ name, sha256: await sha256File(file) });
  }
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

  const ltContours = contoursBySlug["lost-temple"];
  const totalComponents = Object.values(ltContours.candidates)
    .reduce((sum, candidate) => sum + candidate.components.length, 0);
  let benchLog = null;
  let desktopBench = null;
  try {
    desktopBench = await newPage({ width: 1500, height: 1050 });
    const { page } = desktopBench;
    await page.goto(`${origin}/lost-temple/review-bench.html`);
    await page.locator('[data-testid="bench-board"] image').waitFor();

    await check("bench-renders-all-candidate-regions", async () => {
      const count = await page.locator('[data-testid^="region-"]').count();
      assert.equal(count, totalComponents,
        "one review row per candidate component");
      const viewBox = await page.locator('[data-testid="bench-board"]')
        .getAttribute("viewBox");
      assert.equal(viewBox, "0 0 1536 1024", "art-native SVG viewBox");
      return { regions: count, viewBox };
    });
    await shot(page, "01-desktop-bench-overview.png");

    await check("bench-accept-and-reject-with-reason", async () => {
      await page.locator('[data-testid="region-water_like-0"]').click();
      await page.locator('[data-testid="reason-input"]')
        .fill("连通域为南湖水面主体,接受");
      await page.locator('[data-testid="btn-accept"]').click();
      const badge = await page.locator('[data-testid="region-water_like-0"]')
        .innerText();
      assert.ok(badge.includes("accepted"), "accepted badge visible");
      const polygonsBefore = await page
        .locator('[data-testid^="poly-foliage_like-0-"]').count();
      assert.ok(polygonsBefore >= 1, "foliage region on board");
      await page.locator('[data-testid="region-foliage_like-0"]').click();
      await page.locator('[data-testid="reason-input"]')
        .fill("该碎域为树冠噪点,拒绝");
      await page.locator('[data-testid="btn-reject"]').click();
      const polygonsAfter = await page
        .locator('[data-testid^="poly-foliage_like-0-"]').count();
      assert.equal(polygonsAfter, 0, "rejected region leaves the board");
      return { accepted: "water_like-0", rejected: "foliage_like-0" };
    });

    await check("bench-boundary-edit-drag-insert-delete", async () => {
      await page.locator('[data-testid="region-water_like-0"]').click();
      await page.locator('[data-testid="btn-edit"]').click();
      const vertices = page.locator('[data-testid^="vtx-water_like-0-0-0-"]');
      const before = await vertices.count();
      assert.ok(before >= 3, "outer ring vertices rendered");
      await page.locator('[data-testid="reason-input"]')
        .fill("顶点向湖岸内侧微调以对齐水面边缘");
      const first = vertices.first();
      const box = await first.boundingBox();
      assert.ok(box, "vertex has a box");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 24,
        box.y + box.height / 2 + 12, { steps: 4 });
      await page.mouse.up();
      const afterDrag = await vertices.count();
      assert.equal(afterDrag, before, "drag keeps vertex count");
      // insert via edge double-click at the TRUE midpoint of the longest
      // edge (bounding-box centres miss diagonal lines; vertex handles sit
      // at endpoints), then delete the inserted vertex
      await page.locator('[data-testid="reason-input"]')
        .fill("在湖岸直边中点插入顶点以细分曲线");
      const edgePoint = await page.evaluate(() => {
        const svg = document.querySelector('[data-testid="bench-board"]');
        let best = null; let bestLen = -1;
        document.querySelectorAll('[data-testid^="edge-water_like-0-0-0-"]')
          .forEach((line) => {
            const len = Math.hypot(
              line.x2.baseVal.value - line.x1.baseVal.value,
              line.y2.baseVal.value - line.y1.baseVal.value);
            if (len > bestLen) { bestLen = len; best = line; }
          });
        const mx = (best.x1.baseVal.value + best.x2.baseVal.value) / 2;
        const my = (best.y1.baseVal.value + best.y2.baseVal.value) / 2;
        const point = new DOMPoint(mx, my).matrixTransform(
          svg.getScreenCTM());
        return { x: point.x, y: point.y };
      });
      await page.mouse.dblclick(edgePoint.x, edgePoint.y);
      const afterInsert = await vertices.count();
      assert.equal(afterInsert, before + 1, "insert adds one vertex");
      await page.locator('[data-testid="reason-input"]')
        .fill("删除刚插入的误操作顶点");
      await page.locator(`[data-testid="vtx-water_like-0-0-0-1"]`).click();
      await page.locator('[data-testid="btn-delete-vertex"]').click();
      const afterDelete = await vertices.count();
      assert.equal(afterDelete, before, "delete restores vertex count");
      return { vertices: before };
    });

    await check("bench-merge-and-split-with-reason", async () => {
      await page.locator('[data-testid="btn-edit"]').click(); // edit off
      await page.locator('[data-region-check="water_like-1"]').check();
      await page.locator('[data-region-check="water_like-2"]').check();
      await page.locator('[data-testid="reason-input"]')
        .fill("两连通域同属北湖水系,合并");
      await page.locator('[data-testid="btn-merge"]').click();
      const target = await page.locator('[data-testid="region-water_like-1"]')
        .innerText();
      assert.ok(target.includes("连通域 2"), "merged region has 2 components");
      // split it back: select, edit mode, check component 1, split
      await page.locator('[data-testid="region-water_like-1"]').click();
      await page.locator('[data-testid="btn-edit"]').click();
      await page.locator('[data-comp-check="water_like-1:1"]').check();
      await page.locator('[data-testid="reason-input"]')
        .fill("复核后认为应拆回两个独立水域候选");
      await page.locator('[data-testid="btn-split"]').click();
      const rows = await page.locator('[data-testid^="region-water_like-1-split"]')
        .count();
      assert.equal(rows, 1, "split produced a new region row");
      await page.locator('[data-testid="btn-edit"]').click();
      return { mergedInto: "water_like-1", splitBack: true };
    });

    await check("bench-reclass-and-ambiguity-with-reason", async () => {
      await page.locator('[data-testid="region-bare_ground-0"]').click();
      await page.locator('[data-testid="class-select"]')
        .selectOption("stone_like");
      await page.locator('[data-testid="reason-input"]')
        .fill("该亮域实为石质台面而非裸土,改类");
      await page.locator('[data-testid="btn-reclass"]').click();
      const text = await page.locator('[data-testid="region-bare_ground-0"]')
        .innerText();
      assert.ok(text.includes("stone_like"), "visual class updated");
      await page.locator('[data-testid="reason-input"]')
        .fill("台面边缘与植被渐变交界,人工存疑待复核");
      await page.locator('[data-testid="btn-ambiguity"]').click();
      const withAmb = await page
        .locator('[data-testid="region-bare_ground-0"]').innerText();
      assert.ok(withAmb.includes("歧义 1 条"), "ambiguity recorded on region");
      return { reclassified: "bare_ground-0 -> stone_like" };
    });

    await shot(page, "02-desktop-bench-after-edits.png");

    await check("bench-review-log-export-complete", async () => {
      benchLog = await page.evaluate(() => (
        window.__reviewBenchApi.exportLog()));
      assert.equal(benchLog.schema, "starcraft_tmg_ticket_24_review_log_v1");
      assert.equal(benchLog.map.slug, "lost-temple");
      const actions = benchLog.entries.map((entry) => entry.action);
      for (const expected of ["accept", "reject", "edit_vertex",
        "insert_vertex", "delete_vertex", "merge", "split", "reclass",
        "ambiguity"]) {
        assert.ok(actions.includes(expected), `log contains ${expected}`);
      }
      for (const entry of benchLog.entries) {
        assert.ok(entry.reason && entry.reason.length > 0,
          `entry #${entry.seq} carries a human reason`);
        assert.ok(Array.isArray(entry.regions) && entry.regions.length >= 1,
          "entry names its regions");
      }
      const edited = benchLog.entries.find((entry) => (
        entry.action === "edit_vertex"));
      assert.notDeepEqual(edited.detail.from, edited.detail.to,
        "vertex drag recorded a real movement");
      const water1 = benchLog.regions.find((r) => r.id === "water_like-1");
      const water2 = benchLog.regions.find((r) => r.id === "water_like-2");
      assert.equal(water1.componentCount, 1, "split restored one component");
      assert.equal(water2.status, "rejected");
      assert.equal(water2.mergedInto, "water_like-1");
      const splitRegion = benchLog.regions.find((r) => (
        r.id.startsWith("water_like-1-split")));
      assert.ok(splitRegion && splitRegion.componentCount === 1,
        "split region exported with its component");
      const logFile = path.join(BUILD_ROOT, "lost-temple",
        "review-log-gate-sample.json");
      await writeFile(logFile, `${JSON.stringify(benchLog, null, 2)}\n`, "utf8");
      return { entries: benchLog.entries.length,
        actions: [...new Set(actions)] };
    });

    // 390px touch layout
    const narrow = await newPage({ width: 390, height: 844 }, true);
    try {
      await narrow.page.goto(`${origin}/lost-temple/review-bench.html`);
      await narrow.page.locator('[data-testid="bench-board"] image').waitFor();
      await check("bench-narrow-390-touch-usable", async () => {
        const overflow = await narrow.page.evaluate(() => (
          document.documentElement.scrollWidth
            - document.documentElement.clientWidth));
        assert.ok(overflow <= 1, `no horizontal overflow (got ${overflow})`);
        await narrow.page.locator('[data-testid="region-water_like-3"]')
          .tap();
        const selected = await narrow.page
          .locator('[data-testid="region-water_like-3"]')
          .getAttribute("class");
        assert.ok(selected.includes("selected"), "tap selects the region");
        await narrow.page.locator('[data-testid="reason-input"]')
          .tap();
        await narrow.page.locator('[data-testid="reason-input"]')
          .fill("窄屏触屏接受该水域候选");
        await narrow.page.locator('[data-testid="btn-accept"]').tap();
        const badge = await narrow.page
          .locator('[data-testid="region-water_like-3"]').innerText();
        assert.ok(badge.includes("accepted"), "touch accept works");
        await shot(narrow.page, "03-narrow-390-bench-touch.png");
        return { overflow };
      });
    } finally {
      await narrow.context.close();
    }

    // The other two sample benches render their own real candidates.
    for (const [slug, name] of [["blue-storm", "04-desktop-bench-blue-storm.png"],
      ["abyssal-reef", "05-desktop-bench-abyssal-reef.png"]]) {
      const bench = await newPage({ width: 1500, height: 1050 });
      try {
        await bench.page.goto(`${origin}/${slug}/review-bench.html`);
        await bench.page.locator('[data-testid="bench-board"] image')
          .waitFor();
        await check(`bench-renders-${slug}`, async () => {
          const expected = Object.values(contoursBySlug[slug].candidates)
            .reduce((sum, candidate) => sum + candidate.components.length, 0);
          const count = await bench.page
            .locator('[data-testid^="region-"]').count();
          assert.equal(count, expected);
          await shot(bench.page, name);
          return { regions: count };
        });
      } finally {
        await bench.context.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  await check("zero-browser-errors", async () => {
    assert.deepEqual(browserErrors, [], browserErrors.join("\n"));
    return { errors: 0 };
  });

  // ── Machine-readable report + Chinese screenshot captions ───────────────
  const captions = [
    "# 254-R8-1 审阅台截图说明(2026-09-23)",
    "",
    "以下截图由 `node scripts/verify-ticket-24-slice-254r8-segmentation-toolchain-v1.mjs`",
    "在真实 Chromium 中捕获,文件 sha256 见 r8-1-gate-report.json。",
    "",
    "1. `01-desktop-bench-overview.png` — Lost Temple 审阅台桌面初态:左侧为",
    "   全部候选区域(来自真实图像分割,逐个连通域列出),右侧为原图 + 候选",
    "   轮廓叠加;状态徽标均为 proposed(待人工审)。",
    "2. `02-desktop-bench-after-edits.png` — 桌面审阅操作后:water_like-0 已",
    "   接受(实线加粗),foliage_like-0 已拒绝(从画板消失),边界顶点经过",
    "   拖动/插入/删除,两个水域候选合并后又被拆回,bare_ground-0 改类为",
    "   stone_like 并记录了一条歧义;左下审阅记录逐条含人工理由。",
    "3. `03-narrow-390-bench-touch.png` — 390px 触屏:无横向溢出,点选",
    "   water_like-3 并通过触屏完成接受;全部操作按钮可达。",
    "4. `04-desktop-bench-blue-storm.png` — Blue Storm 审阅台:冰原图按实测",
    "   纹理中位拆分为 water_like(平滑)与 rough_ground(粗糙)候选。",
    "5. `05-desktop-bench-abyssal-reef.png` — Abyssal Reef 审阅台:全图单色",
    "   蓝绿调色板经纹理拆分后,水域与平台地面各自成候选,轮廓贴合美术。",
    "",
    "本片只产出视觉分区候选与审阅工具,不含任何规则语义,不宣称任何地图",
    "已验收。",
    "",
  ].join("\n");
  await writeFile(CAPTIONS_PATH, captions, "utf8");

  const artifactIndex = {};
  for (const slug of SLUGS) {
    artifactIndex[slug] = await hashTree(path.join(BUILD_ROOT, slug));
  }
  const report = {
    schema: "starcraft_tmg_ticket_24_r8_1_gate_report_v1",
    slice: "ticket-24-slice-254r8-1",
    checks,
    maps: SLUGS,
    sampleReviewLog: "lost-temple/review-log-gate-sample.json",
    screenshots,
    artifactIndex,
    toolchain: {
      segmentation: "scripts/support/ticket-24-art-segmentation-v2.mjs",
      reviewBench: "scripts/support/ticket-24-review-bench-v1.mjs",
      playwright: playwrightVersion,
      chromium: chromiumVersion,
      chromiumExecutable: executablePath
        ? { path: executablePath, sha256: await sha256File(executablePath) }
        : "playwright-managed",
    },
    providerCalls: 0,
    rulesSemanticsAuthored: false,
    mapsCertified: false,
    elapsedSeconds: Math.round((Date.now() - started) / 100) / 10,
  };
  report.reportHash = sha256(Buffer.from(JSON.stringify(
    { ...report, reportHash: undefined })));
  await writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ ok: true, checks: checks.length,
    screenshots: screenshots.length, reportHash: report.reportHash,
    report: path.relative(ROOT, REPORT_PATH) }, null, 2));
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
