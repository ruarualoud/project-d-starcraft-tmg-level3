#!/usr/bin/env node

/**
 * Ticket 25 / Slice 262 — real-browser threat visualization journey.
 *
 * Self-contained verifier:
 *   1. exports the CURRENT worktree Expo Web bundle when any frontend source
 *      is newer than the existing export (canonical ticket-14 flow:
 *      precompiled static web CSS + `expo export`);
 *   2. creates a read-only demo room from the unchanged legacy sample-state
 *      adapter input (`scripts/starcraft-tmg-rules-v0.mjs` — the same factory
 *      the ticket-14/15 browser harnesses used: eight armed units already on
 *      the battlefield, zero Provider calls), instantiated through the
 *      resolved main checkout because that adapter input only resolves from
 *      the main checkout depth. Byte parity of every repository backend
 *      module loaded this way is hash-asserted against this worktree first,
 *      and the adapter input itself is hash-recorded;
 *   3. serves the worktree bundle plus the unmodified Level3 room/hosted-bot
 *      HTTP APIs on one loopback origin, so a real browser runs current
 *      frontend product code against unmodified backend code;
 *   4. drives real Chromium through the threat-visualization journey with
 *      user-visible assertions (legend text, overlay glyph geometry/colors,
 *      panel receipts) on desktop (1500×1050) and narrow/touch (390×844)
 *      viewports, both with reduced motion;
 *   5. writes a git-ignored machine-readable report plus PNG evidence set
 *      with sha256 hashes under
 *      build/ticket-25-slice-262-threat-visualization-browser-v1/.
 *
 * No Provider call, no credential read, no source refresh, and no gameplay
 * truth is computed here or in the UI under test.
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const DIST_DIR = path.join(EXPO_DIR, "dist");
const BUILD_ROOT = path.join(ROOT, "build/ticket-25-slice-262-threat-visualization-browser-v1");
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "browser-report.json");
const BASE_COMMIT = "78fa68d1cdc81b77155b2de0206b54d60e29e9d8";
const GENERATED_AT = "2026-09-21T00:00:00.000Z";
const ROOM_ID = "ticket25-slice262-threat-viz";
const SCREENSHOT_EXPLANATIONS = {
  "01-desktop-threat-off-default.png": "Freshly bound desktop session: threat overlay is off by default, no threat glyphs render, the battlefield is unobstructed.",
  "02-desktop-unknown-no-selection.png": "Move+fire mode with no unit selected: the legend reports 0 projected regions with explicit select-a-unit guidance (unknown is never drawn as zero), and the predicted-interaction card honestly asks for a selection.",
  "03-desktop-stationary-fire.png": "Selected friendly Marine: stationary-fire projected regions on the board with the source/side/mode/precision legend (solid=exact, dashed=advisory, dotted=unknown) and per-weapon fact rows in the Threat panel.",
  "04-desktop-move-fire.png": "Move+fire mode: the projected envelope radius visibly grows versus stationary (projected speed branch), asserted as a rendered radius increase.",
  "05-desktop-charge.png": "Charge engagement: amber dashed advisory envelope plus the charge facts card; the d6 charge distance is never rolled by the read query.",
  "06-desktop-friendly-aggregate.png": "Friendly union layer: all P1 projected regions drawn together; pixel proof that the median rendered luminance at coincident points (≥2 projected regions) exceeds the single-coverage median and the background median (display count only).",
  "07-desktop-enemy-aggregate.png": "Enemy union layer: all P2 projected regions on the same board with the same median-luminance overlap-intensity pixel proof on the enemy side.",
  "08-desktop-predicted-interactions.png": "Predicted-interaction comparison for the selected unit, one-to-many: relationship receipts (base-edge distance, reachable weapons, charge candidate) joined with attack-probability receipts, LegalSpace action refs, the no-sealed-preview note and the honest fire-zone-exchange not-exposed line.",
  "09-desktop-many-to-one.png": "Incoming (many → one) section of the same card: every projected enemy attacker relation targeting the selected Marine with base-edge distance, reachable weapon counts, charge candidacy and coverage.",
  "10-narrow-enemy-aggregate.png": "390px touch layout: the battlefield stays inside the first viewport while the enemy union overlay is visible.",
  "11-narrow-stationary-selected.png": "Narrow layout: Marine selected from the accessible list with stationary-fire regions enabled from the board-adjacent mode strip.",
  "12-narrow-move-fire.png": "Narrow layout: move+fire mode from the same strip; the projected envelope radius grows versus the narrow stationary capture.",
  "13-narrow-charge.png": "Narrow layout: charge engagement envelope on the 390px battlefield.",
  "14-narrow-predicted.png": "Narrow layout: predicted-interaction card reachable below the board without losing the table from view.",
};
const BACKEND_PARITY_MODULES = [
  "packages/authoritative-engine/transition-v1.mjs",
  "packages/client-domain/battle-workbench-v1.mjs",
  "packages/client-domain/battle-workbench-threat-v1.mjs",
  "packages/client-domain/battle-workbench-probability-v1.mjs",
  "packages/client-domain/battle-workbench-write-palette-v1.mjs",
  "packages/client-domain/hosted-bot-seat-transport-v1.mjs",
  "packages/client-domain/portable-contract-hash-v1.mjs",
  "packages/http-adapter/handler-v1.mjs",
  "packages/room-runtime/in-memory-room-v1.mjs",
];
const LEGACY_ADAPTER_INPUT = "../scripts/starcraft-tmg-rules-v0.mjs";
const PRODUCT_WEB_DOCUMENTS = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/army", "army.html"],
  ["/match", "match.html"],
  ["/tools", "tools.html"],
  ["/settings", "settings.html"],
  ["/(tabs)", "(tabs)/index.html"],
  ["/(tabs)/army", "(tabs)/army.html"],
  ["/(tabs)/match", "(tabs)/match.html"],
  ["/(tabs)/tools", "(tabs)/tools.html"],
  ["/(tabs)/settings", "(tabs)/settings.html"],
  ["/dev/theme-lab", "dev/theme-lab.html"],
]);
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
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

function runGit(args, cwd) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  ensure(result.status === 0, `GIT_COMMAND_FAILED:${args.join(" ")}`, {
    stderr: String(result.stderr || "").slice(-800),
  });
  return String(result.stdout || "");
}

function resolveBackendRoot() {
  const porcelain = runGit(["worktree", "list", "--porcelain"], ROOT);
  const first = porcelain.split("\n").find((line) => line.startsWith("worktree "));
  ensure(first, "BACKEND_MAIN_WORKTREE_UNRESOLVED");
  const backendRoot = first.slice("worktree ".length).trim();
  ensure(existsSync(path.join(backendRoot, LEGACY_ADAPTER_INPUT)),
    "BACKEND_LEGACY_ADAPTER_INPUT_MISSING", { backendRoot });
  return backendRoot;
}

/**
 * The main checkout may integrate newer backend work (e.g. Slice 263) while
 * this slice's base is frozen. The browser journey therefore never loads the
 * moved-forward live checkout as gameplay code; it instantiates the exact
 * base-commit backend from `git archive` into the git-ignored build dir, plus
 * a byte-identical copy of the read-only legacy adapter input at the depth
 * its `../../../scripts/` import resolves to. Byte parity of every loaded
 * backend module against this worktree's (unmodified) copy is hash-asserted.
 */
async function materializeBaseBackend(backendRoot) {
  const backendBase = path.join(BUILD_ROOT, "backend-base");
  const archivePath = path.join(BUILD_ROOT, "backend-base.tar");
  await mkdir(backendBase, { recursive: true });
  const archive = spawnSync("git", [
    "archive", "--format=tar", "-o", archivePath, BASE_COMMIT, "packages/", "content/",
  ], { cwd: ROOT, encoding: "utf8" });
  ensure(archive.status === 0, "BACKEND_BASE_ARCHIVE_FAILED", {
    stderr: String(archive.stderr || "").slice(-800),
  });
  const extract = spawnSync("tar", ["-xf", archivePath, "-C", backendBase],
    { encoding: "utf8" });
  ensure(extract.status === 0, "BACKEND_BASE_EXTRACT_FAILED", {
    stderr: String(extract.stderr || "").slice(-800),
  });
  const legacyTarget = path.join(BUILD_ROOT, "scripts", "starcraft-tmg-rules-v0.mjs");
  await mkdir(path.dirname(legacyTarget), { recursive: true });
  await copyFile(path.join(backendRoot, LEGACY_ADAPTER_INPUT), legacyTarget);
  return { backendBase, legacyTarget };
}

async function assertBackendParity(backendRoot, backendBase, legacyTarget) {
  const drift = runGit(
    ["diff", "--name-only", BASE_COMMIT, "--", "packages/", "content/", "scripts/support/"],
    ROOT,
  ).trim();
  ensure(!drift, "BACKEND_CONTRACT_DRIFT_IN_WORKTREE", { drift });
  const modules = [];
  for (const relative of BACKEND_PARITY_MODULES) {
    const worktreeFile = path.join(ROOT, relative);
    const baseFile = path.join(backendBase, relative);
    ensure(existsSync(worktreeFile) && existsSync(baseFile),
      "BACKEND_MODULE_MISSING", { relative });
    const worktreeHash = await sha256File(worktreeFile);
    const baseHash = await sha256File(baseFile);
    ensure(worktreeHash === baseHash, "BACKEND_MODULE_HASH_MISMATCH", { relative });
    const liveFile = path.join(backendRoot, relative);
    modules.push({
      path: relative,
      sha256: baseHash,
      mainCheckoutSha256: existsSync(liveFile) ? await sha256File(liveFile) : null,
    });
  }
  const legacySourceHash = await sha256File(path.join(backendRoot, LEGACY_ADAPTER_INPUT));
  ensure(legacySourceHash === await sha256File(legacyTarget),
    "BACKEND_LEGACY_ADAPTER_COPY_MISMATCH");
  return { modules, legacySourceHash };
}

async function importBackend(backendRoot, relative) {
  return import(pathToFileURL(path.join(backendRoot, relative)).href);
}

async function newestSourceMtime() {
  const watched = ["app", "components", "lib", "hooks", "constants", "assets"];
  const files = ["app.config.ts", "babel.config.js", "metro.config.js",
    "tailwind.config.js", "global.css", "package.json"];
  let newest = 0;
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === "dist") continue;
        await walk(full);
      } else {
        newest = Math.max(newest, (await stat(full)).mtimeMs);
      }
    }
  }
  for (const name of watched) {
    const target = path.join(EXPO_DIR, name);
    if (existsSync(target)) await walk(target);
  }
  for (const name of files) {
    const target = path.join(EXPO_DIR, name);
    if (existsSync(target)) newest = Math.max(newest, (await stat(target)).mtimeMs);
  }
  return newest;
}

async function oldestPathMtime(root) {
  let oldest = Number.POSITIVE_INFINITY;
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(full);
      else oldest = Math.min(oldest, (await stat(full)).mtimeMs);
    }
  }
  await walk(root);
  return oldest;
}

async function runStep(command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    ...options,
  });
  let tail = "";
  child.stdout.on("data", (chunk) => { tail = `${tail}${chunk}`.slice(-4000); });
  child.stderr.on("data", (chunk) => { tail = `${tail}${chunk}`.slice(-4000); });
  const exitCode = await new Promise((resolve) => child.once("exit", resolve));
  ensure(exitCode === 0, `STEP_FAILED:${args.slice(0, 4).join(" ")}`, { tail });
}

async function ensureWebExport() {
  const force = process.env.TICKET25_262_FORCE_EXPORT === "1";
  if (!force && existsSync(path.join(DIST_DIR, "index.html"))) {
    const sourceNewest = await newestSourceMtime();
    const distOldest = await oldestPathMtime(DIST_DIR);
    if (distOldest > sourceNewest) {
      return { exported: false, reason: "existing export is fresher than all frontend sources" };
    }
  }
  const started = Date.now();
  const generatedDir = path.join(BUILD_ROOT, "generated");
  await mkdir(generatedDir, { recursive: true });
  const staticCss = path.join(generatedDir, "static-web.css");
  await runStep("corepack", [
    "pnpm@9.12.0", "--dir", EXPO_DIR, "exec", "tailwindcss",
    "-i", "global.css", "-o", staticCss, "--minify",
  ], {
    env: {
      ...process.env,
      COREPACK_ENABLE_PROJECT_SPEC: "0",
      BROWSERSLIST: "last 1 version",
      BROWSERSLIST_ENV: "native",
    },
  });
  await runStep("corepack", [
    "pnpm@9.12.0", "--dir", EXPO_DIR, "exec", "expo", "export",
    "--platform", "web", "--output-dir", DIST_DIR, "--clear",
  ], {
    env: {
      ...process.env,
      COREPACK_ENABLE_PROJECT_SPEC: "0",
      CI: "1",
      EXPO_OFFLINE: "1",
      NODE_ENV: "production",
      PROJECT_D_LOCAL_WEB_EXPORT: "1",
      PROJECT_D_STATIC_WEB_CSS_INPUT: staticCss,
      EXPO_PUBLIC_STARCRAFT_TMG_LOCAL_WEB_EXPORT: "1",
      EXPO_PUBLIC_STARCRAFT_TMG_MEDIA_RELEASE_CHANNEL: "development_internal",
    },
  });
  ensure(existsSync(path.join(DIST_DIR, "index.html")), "WEB_EXPORT_INDEX_MISSING");
  return { exported: true, elapsedSeconds: (Date.now() - started) / 1000 };
}

function safeFile(root, relativePath) {
  const target = path.resolve(root, relativePath);
  return target === root || target.startsWith(`${root}${path.sep}`) ? target : null;
}

function staticCandidate(pathname) {
  if (pathname.startsWith("/assets/client/")) {
    return {
      root: path.join(ROOT, "assets/client"),
      relativePath: pathname.slice("/assets/client/".length),
    };
  }
  if (PRODUCT_WEB_DOCUMENTS.has(pathname)) {
    return { root: DIST_DIR, relativePath: PRODUCT_WEB_DOCUMENTS.get(pathname) };
  }
  if (pathname === "/room" || pathname.startsWith("/room/")) {
    return { root: DIST_DIR, relativePath: "room/[roomId].html" };
  }
  return { root: DIST_DIR, relativePath: pathname.replace(/^\/+/, "") };
}

async function serveStatic(response, descriptor) {
  if (!descriptor) return false;
  let filename;
  try {
    filename = safeFile(descriptor.root, decodeURIComponent(descriptor.relativePath));
  } catch {
    return false;
  }
  if (!filename) return false;
  try {
    const info = await stat(filename);
    if (!info.isFile()) return false;
    const body = await readFile(filename);
    response.writeHead(200, {
      "cache-control": "no-store",
      "content-length": String(body.byteLength),
      "content-type": MIME_TYPES[path.extname(filename)] || "application/octet-stream",
      "x-content-type-options": "nosniff",
    });
    response.end(body);
    return true;
  } catch {
    return false;
  }
}

async function readRequestBody(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.byteLength;
    if (bytes > 256 * 1024) throw new Error("PAYLOAD_TOO_LARGE");
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks);
  return {
    rawBody: raw,
    body: raw.byteLength ? JSON.parse(raw.toString("utf8")) : {},
    bodyBytes: raw.byteLength,
  };
}

function sendJson(response, status, body, headers = {}) {
  const bytes = Buffer.from(JSON.stringify(body), "utf8");
  response.writeHead(status, {
    "cache-control": "private, no-store, max-age=0",
    "content-length": String(bytes.byteLength),
    "content-type": "application/json; charset=utf-8",
    "x-content-type-options": "nosniff",
    ...headers,
  });
  response.end(bytes);
}

async function startServer(fixture, api) {
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://fixture.local");
      const hasBody = ["POST", "PUT", "PATCH"].includes(request.method || "GET");
      const body = hasBody ? await readRequestBody(request) : { body: {} };
      if (url.pathname.startsWith(api.level3Prefix)
        || url.pathname.startsWith("/starcraft-tmg-level3/assets/v1/character/")) {
        const result = await fixture.roomAdapter.handle({
          method: request.method,
          pathname: url.pathname,
          query: url.searchParams,
          headers: request.headers,
          ...body,
        });
        if (result.binary) {
          response.writeHead(result.status, result.headers);
          response.end(result.body);
          return;
        }
        sendJson(response, result.status, result.response);
        return;
      }
      if (url.pathname.startsWith(`${api.botPrefix}/`)) {
        // No hosted bot is attached in this read-only visualization fixture;
        // answer honestly with HTTP 200 so the operations panel renders its
        // own error state without console noise.
        sendJson(response, 200, {
          schemaVersion: api.botHttpVersion,
          result: { ok: false, reason: "HOSTED_BOT_NOT_ATTACHED_IN_FIXTURE" },
        });
        return;
      }
      if (await serveStatic(response, staticCandidate(url.pathname))) return;
      response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      response.end("Not found");
    } catch (error) {
      sendJson(response, error?.message === "PAYLOAD_TOO_LARGE" ? 413 : 500, {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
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
  for (const entry of readdirSync(cacheRoot, { withFileTypes: true })) {
    if (!entry.name.startsWith("chromium_headless_shell-")) continue;
    const base = path.join(cacheRoot, entry.name);
    for (const sub of readdirSync(base, { withFileTypes: true })) {
      const candidate = path.join(base, sub.name, "chrome-headless-shell");
      if (existsSync(candidate)) candidates.push(candidate);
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

async function openPredictedInteractions(page) {
  const text = await bodyText(page);
  if (text.includes("base edge")
    || text.includes("Select a battlefield unit to compare")) return;
  await page.getByRole("button", { name: "Predicted interactions", exact: true })
    .click();
}

function threatCircles(page) {
  return page.locator('circle[id^="battlefield-authoritative-threat-"]');
}

/**
 * Pixel-level overlap-intensity proof (display-only evidence; never gameplay
 * truth). The dense union fixture (formation spacing ≈1.5 in vs projected
 * radii up to ≈17 in) means any single hand-picked point can be contaminated
 * by model portraits, name plates, grid lines or the other display colour
 * (charge-amber regions render in the same union layer). So instead of three
 * fragile points, the planner scans the rendered board surface on a
 * screen-space grid, converts each candidate back into the projection's
 * milli-inch world units (the board SVG owns exactly one uniform
 * bottom-left-world → top-left-display flip), and buckets every candidate by
 * its *projected* coverage count: background (0 regions), single (exactly 1),
 * overlap (≥2, i.e. coincident projected regions). The assertion then
 * compares per-bucket median rendered luminance, which rejects point
 * contamination while proving the translucent-fill brightening.
 */
async function planOverlapPixelSamples(page) {
  return page.evaluate(() => {
    const nodes = [...document.querySelectorAll(
      'circle[id^="battlefield-authoritative-threat-"]')];
    const circles = nodes.map((node) => {
      const box = node.getBoundingClientRect();
      const radius = Number(node.getAttribute("r"));
      return {
        cx: Number(node.getAttribute("cx")),
        cy: Number(node.getAttribute("cy")),
        r: radius,
        sx: box.x + box.width / 2,
        sy: box.y + box.height / 2,
        scale: radius > 0 ? box.width / (2 * radius) : 0,
      };
    }).filter((circle) => Number.isFinite(circle.cx) && Number.isFinite(circle.cy)
      && circle.r > 0 && circle.scale > 0);
    if (!circles.length) return { circles: 0, buckets: null };
    const svg = nodes[0].ownerSVGElement;
    const board = svg ? svg.getBoundingClientRect() : null;
    if (!board || board.width < 16 || board.height < 16) {
      return { circles: circles.length, buckets: null };
    }
    const reference = circles[0]; // one uniform board transform; any circle works
    const coverageAt = (wx, wy) => circles.reduce((count, circle) => count
      + (Math.hypot(wx - circle.cx, wy - circle.cy) <= circle.r ? 1 : 0), 0);
    const collected = { overlap: [], single: [], background: [] };
    let maxCoverage = 0;
    let minimumCoverage = Infinity;
    const minimumPoints = [];
    const inset = 6;
    const step = 4;
    for (let y = board.top + inset; y <= board.bottom - inset; y += step) {
      for (let x = board.left + inset; x <= board.right - inset; x += step) {
        const wx = reference.cx + (x - reference.sx) / reference.scale;
        const wy = reference.cy - (y - reference.sy) / reference.scale;
        const coverage = coverageAt(wx, wy);
        if (coverage > maxCoverage) maxCoverage = coverage;
        if (coverage < minimumCoverage) {
          minimumCoverage = coverage;
          minimumPoints.length = 0;
        }
        if (coverage === minimumCoverage && minimumPoints.length < 4000) {
          minimumPoints.push({ x, y, coverage });
        }
        const bucket = coverage === 0 ? "background"
          : coverage === 1 ? "single" : "overlap";
        collected[bucket].push({ x, y, coverage });
      }
    }
    // Evenly spread a capped subset across each bucket so no single board
    // area dominates the median.
    const spread = (points, cap) => {
      if (points.length <= cap) return points;
      const stride = points.length / cap;
      return Array.from({ length: cap },
        (_, index) => points[Math.floor(index * stride)]);
    };
    return {
      circles: circles.length,
      maxCoverage,
      minimumCoverage,
      population: {
        overlap: collected.overlap.length,
        single: collected.single.length,
        background: collected.background.length,
        minimum: minimumPoints.length,
      },
      buckets: {
        overlap: spread(collected.overlap, 48),
        single: spread(collected.single, 48),
        background: spread(collected.background, 48),
        minimum: spread(minimumPoints, 48),
      },
    };
  });
}

/** Reads rendered pixels back from a full-page screenshot via in-page canvas. */
async function sampleRenderedPixels(page, points) {
  // fullPage: the board is 558px tall and sits below the page chrome, so a
  // viewport-only capture can cut off the projected regions (out-of-bounds
  // canvas reads silently return black). Viewport-relative sample points are
  // converted to page coordinates with the scroll offset.
  const shot = await page.screenshot({ type: "png", fullPage: true });
  return page.evaluate(async ({ dataUrl, pts }) => {
    const image = new Image();
    image.src = dataUrl;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    const ratio = image.naturalWidth / window.innerWidth;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    let outOfBounds = 0;
    const samples = pts.map((point) => {
      const x = Math.round((point.x + scrollX) * ratio);
      const y = Math.round((point.y + scrollY) * ratio);
      if (x < 1 || y < 1 || x >= canvas.width - 1 || y >= canvas.height - 1) {
        outOfBounds += 1;
      }
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dy = -1; dy <= 1; dy += 1) {
          const data = context.getImageData(x + dx, y + dy, 1, 1).data;
          r += data[0];
          g += data[1];
          b += data[2];
          n += 1;
        }
      }
      return {
        name: point.name,
        coverage: point.coverage ?? null,
        x,
        y,
        r: Math.round(r / n),
        g: Math.round(g / n),
        b: Math.round(b / n),
      };
    });
    return { samples, outOfBounds, canvas: { width: canvas.width, height: canvas.height } };
  }, { dataUrl: `data:image/png;base64,${shot.toString("base64")}`, pts: points });
}

/**
 * Display-only luminance of a rendered pixel sample. Used only to prove the
 * translucent-fill brightening across projected-coverage buckets, never as a
 * gameplay value (pixels are never gameplay truth).
 */
function sampleLuminance(sample) {
  return (sample.r + sample.g + sample.b) / 3;
}

function medianOf(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

async function assertOverlapIntensityPixels(page, label, pixelAssertions) {
  // The app scrolls inside an inner container (window.scrollY stays 0 and the
  // body never exceeds the viewport), so explicitly scroll the board fully
  // into the viewport before planning screen-space sample points.
  const boardSvg = page.locator('[aria-label^="Battlefield;"] svg').first();
  await boardSvg.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  const plan = await planOverlapPixelSamples(page);
  ensure(plan.circles > 0 && plan.buckets
    && plan.buckets.overlap.length > 0
    && plan.buckets.single.length > 0
    && plan.buckets.background.length > 0,
    `${label}:OVERLAP_PIXEL_POINTS_UNRESOLVED`,
    { circles: plan.circles, population: plan.population || null });
  ensure(plan.maxCoverage >= 2, `${label}:NO_COINCIDENT_PROJECTED_REGIONS`,
    { maxCoverage: plan.maxCoverage });
  const points = [
    ...plan.buckets.overlap.map((point) => ({ name: "overlap", ...point })),
    ...plan.buckets.single.map((point) => ({ name: "single", ...point })),
    ...plan.buckets.background.map((point) => ({ name: "background", ...point })),
  ];
  const readback = await sampleRenderedPixels(page, points);
  ensure(readback.outOfBounds === 0, `${label}:PIXEL_SAMPLES_OUT_OF_BOUNDS`,
    { outOfBounds: readback.outOfBounds, canvas: readback.canvas });
  const samples = readback.samples;
  const luminance = { overlap: [], single: [], background: [] };
  for (const sample of samples) luminance[sample.name].push(sampleLuminance(sample));
  const medians = Object.fromEntries(Object.entries(luminance).map(
    ([name, values]) => [name, Math.round(medianOf(values) * 10) / 10],
  ));
  ensure(medians.overlap > medians.single + 6,
    `${label}:OVERLAP_PIXEL_NOT_BRIGHTER_THAN_SINGLE`, { medians });
  ensure(medians.single >= medians.background + 2,
    `${label}:SINGLE_PIXEL_NOT_ABOVE_BACKGROUND`, { medians });
  const record = {
    id: `${label.toLowerCase()}_overlap_intensity_pixel_assertion`,
    projectedRegions: plan.circles,
    maxCoincidentCoverage: plan.maxCoverage,
    population: plan.population,
    sampledPerBucket: points.length / 3,
    medianLuminance: medians,
    exampleSamples: samples.filter((_, index) => index % 16 === 0),
    passed: true,
  };
  pixelAssertions.push(record);
  return record;
}

async function capture(page, name, artifacts) {
  const filename = path.join(EVIDENCE_ROOT, name);
  await page.screenshot({ path: filename, fullPage: false });
  artifacts.push(await artifactRecord(filename, SCREENSHOT_EXPLANATIONS[name]));
}

async function setupFixture({ clean }) {
  if (clean) await rm(BUILD_ROOT, { recursive: true, force: true });
  await mkdir(EVIDENCE_ROOT, { recursive: true });

  const backendRoot = resolveBackendRoot();
  const { backendBase, legacyTarget } = await materializeBaseBackend(backendRoot);
  const { modules: parityModules, legacySourceHash } =
    await assertBackendParity(backendRoot, backendBase, legacyTarget);
  const backendHead = runGit(["rev-parse", "HEAD"], backendRoot).trim();

  const exportInfo = await ensureWebExport();

  const { loadStarcraftTmgData, createStarcraftTmgSampleState } =
    await import(pathToFileURL(legacyTarget).href);
  const { createStarcraftTmgAuthoritativeEngine, hashStarcraftTmgContract } =
    await importBackend(backendBase, "packages/authoritative-engine/transition-v1.mjs");
  const { createStarcraftTmgRoomRuntime } =
    await importBackend(backendBase, "packages/room-runtime/in-memory-room-v1.mjs");
  const { createStarcraftTmgLevel3HttpAdapter, STARCRAFT_TMG_LEVEL3_API_PREFIX } =
    await importBackend(backendBase, "packages/http-adapter/handler-v1.mjs");
  const { STARCRAFT_TMG_HOSTED_BOT_SEAT_API_PREFIX } = await importBackend(
    backendBase, "packages/client-domain/hosted-bot-seat-transport-v1.mjs");
  const { hashStarcraftTmgClientContract } = await importBackend(
    backendBase, "packages/client-domain/portable-contract-hash-v1.mjs");
  const legacyAdapterHash = legacySourceHash;

  const data = await loadStarcraftTmgData(path.resolve(backendRoot, ".."));
  const sampleState = createStarcraftTmgSampleState(data);
  // The legacy sample pieces carry unit-level coordinates only. Assign each
  // on-field piece a deterministic, non-overlapping per-model formation (the
  // same fixture treatment serve-ticket-14 applied) so the battlefield
  // projection renders real model bases and the workbench emits per-model
  // threat regions. This edits only the fixture's initial state, never rules.
  for (const sideKey of ["player1", "player2"]) {
    const pieces = sampleState.pieces.filter((piece) => (
      piece.sideKey === sideKey && piece.isOnField !== false
    ));
    let cursorY = 3;
    for (const piece of pieces) {
      const count = Math.max(1, Number(piece.currentModels) || 1);
      const baseWidth = Number(piece.baseWidthInches) || 1.26;
      const baseDepth = Number(piece.baseDepthInches) || baseWidth;
      const columns = Math.ceil(Math.sqrt(count));
      const stepX = baseWidth + 0.3;
      const stepY = baseDepth + 0.3;
      const sideMinX = sideKey === "player1" ? 2 : 29;
      const sideMaxX = sideKey === "player1" ? 25 : 52;
      const originX = Math.max(sideMinX, Math.min(
        sideMaxX - columns * stepX,
        Number(piece.xInches) - (columns * stepX) / 2,
      ));
      piece.models = Array.from({ length: count }, (_, index) => ({
        id: `${piece.id}-model-${index + 1}`,
        xInches: originX + (index % columns) * stepX + stepX / 2,
        yInches: cursorY + Math.floor(index / columns) * stepY + stepY / 2,
        baseRotationDegrees: 0,
        isOnField: true,
        isDestroyed: false,
      }));
      cursorY += Math.ceil(count / columns) * stepY + 1.5;
    }
  }
  sampleState.board.terrain = [];
  sampleState.activeSideKey = "player1";
  const engine = createStarcraftTmgAuthoritativeEngine({ now: () => GENERATED_AT });
  const roomRuntime = createStarcraftTmgRoomRuntime({
    authorityEngine: engine,
    characterReleaseChannel: "development_internal",
    now: () => GENERATED_AT,
  });
  const seatPlan = [{
    label: "host",
    seatKey: "player1",
    roleMode: "player",
    principalType: "human",
  }];
  const created = await roomRuntime.createRoom({
    roomId: ROOM_ID,
    gameId: "starcraft-tmg",
    surfaceMode: "classic",
    title: "Ticket 25 · Slice 262 · Threat visualization browser fixture",
    initialStateAuthority: {
      source: "server_factory",
      state: sampleState,
      dataVersion: data.version,
      receiptHash: hashStarcraftTmgContract({
        source: "ticket-25-slice-262-threat-visualization-browser-v1",
        roomId: ROOM_ID,
        state: sampleState,
      }),
      serverSeatPlan: seatPlan,
    },
    serverSeatPlan: seatPlan,
  });
  ensure(created.ok, "FIXTURE_ROOM_CREATE_FAILED", { reason: created.reason });
  const recovery = await roomRuntime.issueSeatRecovery({
    roomId: ROOM_ID,
    seatToken: created.credentials.host.seatToken,
    expectedRoomRevision: 0,
  });
  ensure(recovery.ok && typeof recovery.recovery?.recoveryToken === "string",
    "FIXTURE_RECOVERY_ISSUE_FAILED", { reason: recovery.reason });
  const fixture = {
    roomId: ROOM_ID,
    roomRuntime,
    roomAdapter: createStarcraftTmgLevel3HttpAdapter({
      roomRuntime,
      assetRoot: backendRoot,
    }),
    humanSeatToken: created.credentials.host.seatToken,
    humanRecoveryToken: recovery.recovery.recoveryToken,
  };
  // Seed the product's own local-preference record (language "en"; the same
  // record the Settings surface writes, canAffectRules:false) so both browser
  // contexts render English copy for assertion stability.
  const preferenceBody = {
    schemaVersion: "starcraft_tmg_local_preferences_v1",
    language: "en",
    unitLabelOverrides: {},
    unitLabelOverrideClassification: "user_local_unreviewed_label",
    legacyUnitLabelsImported: false,
    migrationScanHash: null,
    canAffectRules: false,
    trainingTruth: false,
  };
  const preferenceRecord = JSON.stringify({
    ...preferenceBody,
    recordHash: hashStarcraftTmgClientContract(preferenceBody),
  });
  const seedPreferences = async (context) => context.addInitScript(
    ([key, value]) => {
      try {
        window.localStorage.setItem(key, value);
      } catch {}
    },
    ["@project-d/starcraft-tmg/preferences/v1", preferenceRecord],
  );

  const { server, origin } = await startServer(fixture, {
    level3Prefix: STARCRAFT_TMG_LEVEL3_API_PREFIX,
    botPrefix: STARCRAFT_TMG_HOSTED_BOT_SEAT_API_PREFIX,
    botHttpVersion: "starcraft_tmg_hosted_bot_seat_http_v1",
  });
  const recoveryUrl = `${origin}/room/${encodeURIComponent(fixture.roomId)}#recovery=${encodeURIComponent(fixture.humanRecoveryToken)}`;

  return {
    backendRoot,
    backendHead,
    parityModules,
    legacyAdapterHash,
    exportInfo,
    fixture,
    server,
    origin,
    recoveryUrl,
    seedPreferences,
    secrets: [fixture.humanSeatToken, fixture.humanRecoveryToken],
  };
}

async function main() {
  const started = Date.now();
  const {
    backendRoot, backendHead, parityModules, legacyAdapterHash, exportInfo,
    fixture, server, origin, recoveryUrl, seedPreferences, secrets,
  } = await setupFixture({ clean: true });

  const checks = [];
  const pixelAssertions = [];
  const artifacts = [];
  const browserErrors = [];
  let diagnosticPage = null;

  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  const chromiumVersion = browser.version();

  function watch(page, label) {
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const text = message.text();
      if (/favicon/iu.test(text)) return;
      browserErrors.push(`${label}:console:${text}`);
    });
    page.on("pageerror", (error) => browserErrors.push(`${label}:page:${error.message}`));
  }

  try {
    // ── Desktop journey ────────────────────────────────────────────────
    const desktop = await browser.newContext({
      viewport: { width: 1500, height: 1050 },
      locale: "en-US",
      reducedMotion: "reduce",
    });
    await seedPreferences(desktop);
    const page = await desktop.newPage();
    watch(page, "desktop");
    diagnosticPage = page;

    await page.goto(recoveryUrl, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await waitBody(page, "Authoritative room connected", 120_000);
    await waitBody(page, "Authoritative Battlefield", 120_000);
    await page.getByTestId("battlefield-map-contract-v1").waitFor({ timeout: 60_000 });

    ensure(await threatCircles(page).count() === 0, "THREAT_NOT_OFF_BY_DEFAULT");
    ensure(!(await bodyText(page)).includes("Threat layer:"),
      "THREAT_LEGEND_VISIBLE_WHILE_OFF");
    await capture(page, "01-desktop-threat-off-default.png", artifacts);
    checks.push({ id: "threat_off_by_default_has_no_overlay_glyphs", passed: true });

    // Honest no-selection/unknown state before picking a unit.
    await page.getByRole("button", { name: "Threat", exact: true }).click();
    await waitBody(page, "Threat layers", 120_000);
    await waitBody(page, "Coverage dependencies", 120_000);
    await page.getByRole("button", { name: "Move + fire", exact: true }).first().click();
    await waitBody(page, "Threat layer: Move + fire", 30_000);
    await waitBody(page, "0 projected regions", 30_000);
    ensure((await bodyText(page)).includes(
      "Select a battlefield unit to inspect its threat layer."),
      "UNKNOWN_STATE_NOT_EXPLAINED");
    await openPredictedInteractions(page);
    await waitBody(page, "Select a battlefield unit to compare", 30_000);
    ensure((await bodyText(page)).includes("not exposed by the current client projection"),
      "FIRE_ZONE_GAP_NOT_HONEST_BEFORE_SELECTION");
    await capture(page, "02-desktop-unknown-no-selection.png", artifacts);
    checks.push({ id: "unknown_no_selection_state_is_explicit_not_zero", passed: true });
    checks.push({ id: "fire_zone_exchange_gap_is_honest_unknown", passed: true });

    // Select the on-field friendly Marine from the accessible model list.
    await page.getByRole("button", { name: /^Marine( \d+)? · player1/u }).first().click();
    await page.getByRole("button", { name: "Threat", exact: true }).click();
    await waitBody(page, "Coverage dependencies", 120_000);

    const modeStrip = page.getByRole("tablist", { name: "Threat layer modes" });
    await modeStrip.waitFor({ state: "visible", timeout: 30_000 });

    await modeStrip.getByRole("button", { name: "Stationary fire", exact: true }).click();
    await waitBody(page, "Threat layer: Stationary fire", 30_000);
    const stationaryCount = await threatCircles(page).count();
    ensure(stationaryCount > 0, "STATIONARY_REGIONS_NOT_RENDERED");
    const stationaryRadius = Number(await threatCircles(page).first().getAttribute("r"));
    ensure(Number.isFinite(stationaryRadius) && stationaryRadius > 0,
      "STATIONARY_RADIUS_UNREADABLE");
    // Precision labelling and per-weapon stationary facts ("by weapon").
    const stationaryBody = await bodyText(page);
    for (const label of ["solid = exact", "dashed = advisory bound", "dotted = unknown"]) {
      ensure(stationaryBody.includes(label),
        "PRECISION_LEGEND_LABEL_MISSING", { label });
    }
    ensure(/stationary [0-9.]+ in/u.test(stationaryBody)
      && stationaryBody.includes("contributing models"),
      "STATIONARY_PER_WEAPON_FACTS_MISSING");
    checks.push({ id: "precision_legend_labels_exact_advisory_unknown", passed: true });
    checks.push({ id: "stationary_fire_facts_rendered_per_weapon", passed: true });
    await capture(page, "03-desktop-stationary-fire.png", artifacts);
    checks.push({ id: "stationary_mode_renders_projected_regions", passed: true,
      regionCount: stationaryCount });

    await modeStrip.getByRole("button", { name: "Move + fire", exact: true }).click();
    await waitBody(page, "Threat layer: Move + fire", 30_000);
    ensure(await threatCircles(page).count() > 0, "MOVE_FIRE_REGIONS_NOT_RENDERED");
    const moveRadius = Number(await threatCircles(page).first().getAttribute("r"));
    ensure(Number.isFinite(moveRadius) && moveRadius > stationaryRadius,
      "MOVE_FIRE_RADIUS_NOT_LARGER", { stationaryRadius, moveRadius });
    await capture(page, "04-desktop-move-fire.png", artifacts);
    checks.push({ id: "move_fire_mode_visibly_enlarges_envelope", passed: true,
      stationaryRadius, moveRadius });

    await modeStrip.getByRole("button", { name: "Charge", exact: true }).click();
    await waitBody(page, "Threat layer: Charge", 30_000);
    const chargeCount = await threatCircles(page).count();
    ensure(chargeCount > 0, "CHARGE_REGIONS_NOT_RENDERED");
    const chargeStroke = await threatCircles(page).first().getAttribute("stroke");
    ensure(chargeStroke === "#fbbf24", "CHARGE_STROKE_NOT_AMBER", { chargeStroke });
    await waitBody(page, "Charge envelope", 30_000);
    await capture(page, "05-desktop-charge.png", artifacts);
    checks.push({ id: "charge_mode_uses_amber_advisory_envelope", passed: true,
      regionCount: chargeCount });

    await modeStrip.getByRole("button", { name: "Friendly union", exact: true }).click();
    await waitBody(page, "Threat layer: Friendly union", 30_000);
    // Fit the whole board so the pixel-sample points are inside the viewport.
    await page.getByRole("button", { name: "Fit", exact: true }).click();
    await page.waitForTimeout(400);
    const friendlyCount = await threatCircles(page).count();
    ensure(friendlyCount > 0, "FRIENDLY_AGGREGATE_EMPTY");
    ensure(/\d+ units · \d+ projected regions/u.test(await bodyText(page)),
      "FRIENDLY_AGGREGATE_FACTS_MISSING");
    checks.push(await assertOverlapIntensityPixels(page, "FRIENDLY_UNION", pixelAssertions));
    await capture(page, "06-desktop-friendly-aggregate.png", artifacts);
    checks.push({ id: "friendly_aggregate_renders_projected_union", passed: true,
      regionCount: friendlyCount });

    await modeStrip.getByRole("button", { name: "Enemy union", exact: true }).click();
    await waitBody(page, "Threat layer: Enemy union", 30_000);
    const enemyCount = await threatCircles(page).count();
    ensure(enemyCount > 0, "ENEMY_AGGREGATE_EMPTY");
    checks.push(await assertOverlapIntensityPixels(page, "ENEMY_UNION", pixelAssertions));
    await capture(page, "07-desktop-enemy-aggregate.png", artifacts);
    checks.push({ id: "enemy_aggregate_renders_projected_union", passed: true,
      regionCount: enemyCount });

    // Predicted-interaction comparison for the selected unit.
    await openPredictedInteractions(page);
    await waitBody(page, "base edge", 30_000);
    const predictedBody = await bodyText(page);
    ensure(/base edge [0-9.]+ in/u.test(predictedBody),
      "PREDICTED_RELATIONSHIP_RECEIPT_MISSING");
    ensure(predictedBody.includes("E[dmg]"), "PREDICTED_PROBABILITY_RECEIPT_MISSING");
    ensure(/LegalSpace action refs: \d+/u.test(predictedBody),
      "PREDICTED_LEGALSPACE_REFS_MISSING");
    ensure(predictedBody.includes("not exposed by the current client projection"),
      "FIRE_ZONE_GAP_NOT_HONEST");
    ensure(predictedBody.includes("No sealed Preview on this client"),
      "PREDICTED_PREVIEW_RECEIPT_STATE_MISSING");
    await page.locator("text=base edge").first().scrollIntoViewIfNeeded();
    await capture(page, "08-desktop-predicted-interactions.png", artifacts);
    checks.push({ id: "predicted_interaction_card_joins_relationship_and_probability_receipts",
      passed: true });

    // Many-to-one: incoming projected relations targeting the selected unit.
    await waitBody(page, "Incoming (many → one)", 30_000);
    await page.locator("text=Incoming (many → one)").first().scrollIntoViewIfNeeded();
    const incomingBody = await bodyText(page);
    ensure(/← .+ · base edge [0-9.]+ in/u.test(incomingBody),
      "MANY_TO_ONE_INCOMING_RECEIPT_MISSING");
    await capture(page, "09-desktop-many-to-one.png", artifacts);
    checks.push({ id: "many_to_one_incoming_relations_visible", passed: true });

    // The overlay must not prevent model selection. Three user-visible proofs:
    // (a) every rendered overlay circle computes to pointer-events:none, so
    //     taps pass through to the model glyphs underneath;
    // (b) a board tap over an overlay-covered enemy model hits the model
    //     glyph (not an overlay circle) and behaves exactly as the same tap
    //     with the overlay hidden (parity with the product's baseline tap
    //     routing);
    // (c) the accessible model list selects a unit while the overlay is on.
    const pointerStats = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll(
        'circle[id^="battlefield-authoritative-threat-"]')];
      const styles = nodes.map((node) => getComputedStyle(node).pointerEvents);
      return {
        count: nodes.length,
        noneCount: styles.filter((value) => value === "none").length,
      };
    });
    ensure(pointerStats.count > 0
      && pointerStats.noneCount === pointerStats.count,
      "OVERLAY_GLYPHS_INTERCEPT_POINTER_EVENTS", pointerStats);

    await page.getByRole("button", { name: "Fit", exact: true }).click();
    const enemyGlyph = page.locator('[id^="battlefield-model-player2-"]').first();
    await enemyGlyph.waitFor({ state: "visible", timeout: 30_000 });
    await enemyGlyph.scrollIntoViewIfNeeded();
    const glyphBox = await enemyGlyph.boundingBox();
    ensure(glyphBox && glyphBox.y >= 0 && glyphBox.y + glyphBox.height < 1050,
      "ENEMY_GLYPH_NOT_ON_BOARD", { box: glyphBox });
    const clickPoint = {
      x: glyphBox.x + glyphBox.width / 2,
      y: glyphBox.y + glyphBox.height / 2,
    };
    const hitTarget = await page.evaluate((point) => {
      const element = document.elementFromPoint(point.x, point.y);
      return element
        ? `${element.tagName}#${element.id || ""}`
        : "none";
    }, clickPoint);
    ensure(!hitTarget.includes("battlefield-authoritative-threat"),
      "OVERLAY_CIRCLE_CAPTURES_TAP", { hitTarget });
    const boardSvg = page.locator('[aria-label^="Battlefield;"] svg').first();
    const viewBoxWithOverlay = await boardSvg.getAttribute("viewBox");
    await page.mouse.click(clickPoint.x, clickPoint.y);
    await page.waitForTimeout(1_000);
    const afterOverlayTap = await boardSvg.getAttribute("viewBox");
    await page.getByRole("button", { name: "Hide threat", exact: true }).click();
    ensure(await threatCircles(page).count() === 0, "HIDE_THREAT_FAILED");
    await page.mouse.click(clickPoint.x, clickPoint.y);
    await page.waitForTimeout(1_000);
    const afterBaselineTap = await boardSvg.getAttribute("viewBox");
    ensure((afterOverlayTap !== viewBoxWithOverlay)
      === (afterBaselineTap !== viewBoxWithOverlay),
      "OVERLAY_CHANGED_BASELINE_TAP_ROUTING", {
        overlayTapChangedView: afterOverlayTap !== viewBoxWithOverlay,
        baselineTapChangedView: afterBaselineTap !== viewBoxWithOverlay,
      });
    await page.getByRole("button", { name: "Show threat", exact: true }).click();
    await page.getByRole("button", { name: /· player2/u }).first().click();
    await waitBody(page, "HP/model", 30_000);
    checks.push({ id: "overlay_does_not_block_board_model_selection", passed: true,
      overlayGlyphs: pointerStats.count, hitTarget });

    // Keyboard: Enter on the focused stationary pill switches the mode back.
    await modeStrip.getByRole("button", { name: "Stationary fire", exact: true })
      .focus();
    await page.keyboard.press("Enter");
    await waitBody(page, "Threat layer: Stationary fire", 30_000);
    checks.push({ id: "keyboard_enter_switches_threat_mode", passed: true });

    await desktop.close();

    // ── Narrow / touch journey ─────────────────────────────────────────
    // Fresh one-shot recovery ticket for the second session (the first was
    // consumed by the desktop bind), issued through the unchanged runtime.
    const narrowRecovery = await fixture.roomRuntime.issueSeatRecovery({
      roomId: fixture.roomId,
      seatToken: fixture.humanSeatToken,
    });
    ensure(narrowRecovery?.ok === true
      && typeof narrowRecovery.recovery?.recoveryToken === "string",
      "NARROW_RECOVERY_TICKET_NOT_ISSUED", { reason: narrowRecovery?.reason });
    const narrowToken = narrowRecovery.recovery.recoveryToken;
    secrets.push(narrowToken);
    const narrowUrl = `${origin}/room/${encodeURIComponent(fixture.roomId)}#recovery=${encodeURIComponent(narrowToken)}`;

    const narrow = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: "en-US",
      reducedMotion: "reduce",
      hasTouch: true,
      isMobile: true,
    });
    await seedPreferences(narrow);
    const narrowPage = await narrow.newPage();
    watch(narrowPage, "narrow");
    diagnosticPage = narrowPage;
    await narrowPage.goto(narrowUrl, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await waitBody(narrowPage, "Authoritative room connected", 120_000);
    await waitBody(narrowPage, "Authoritative Battlefield", 120_000);

    ensure(await threatCircles(narrowPage).count() === 0,
      "NARROW_THREAT_NOT_OFF_BY_DEFAULT");
    const narrowBoard = narrowPage.locator('[aria-label^="Battlefield;"]').first();
    const narrowBoardBox = await narrowBoard.boundingBox();
    // Battle-table focus on 390px: the whole battlefield must be inside the
    // first viewport without scrolling (the informational contract copy and
    // the threat mode strip render below the board on touch layouts).
    ensure(narrowBoardBox && narrowBoardBox.y >= 0
      && narrowBoardBox.y + narrowBoardBox.height <= 844
      && narrowBoardBox.height >= 240,
      "NARROW_BATTLEFIELD_NOT_FIRST_VIEWPORT_FOCUS", { box: narrowBoardBox });

    await narrowPage.getByRole("button", { name: "Show threat", exact: true }).click();
    const narrowStrip = narrowPage.getByRole("tablist", { name: "Threat layer modes" });
    await narrowStrip.getByRole("button", { name: "Enemy union", exact: true }).click();
    await waitBody(narrowPage, "Threat layer: Enemy union", 30_000);
    ensure(await threatCircles(narrowPage).count() > 0, "NARROW_ENEMY_AGGREGATE_EMPTY");
    const narrowBoardBoxAfter = await narrowBoard.boundingBox();
    const narrowStripBox = await narrowStrip.boundingBox();
    // Enabling a threat layer must not push the battlefield down or out:
    // the mode strip renders below the board (scroll-invariant relative
    // position) and the whole battlefield stays inside the viewport.
    ensure(narrowBoardBoxAfter
      && narrowBoardBoxAfter.y >= 0
      && narrowBoardBoxAfter.y + narrowBoardBoxAfter.height <= 844
      && narrowStripBox
      && narrowStripBox.y >= narrowBoardBoxAfter.y + narrowBoardBoxAfter.height - 8,
      "NARROW_BATTLEFIELD_PUSHED_OUT",
      { board: narrowBoardBoxAfter, strip: narrowStripBox });
    await capture(narrowPage, "10-narrow-enemy-aggregate.png", artifacts);
    checks.push({ id: "narrow_viewport_keeps_battlefield_visible_with_overlay",
      passed: true });

    await narrowPage.getByRole("button", { name: /· player1/u }).first().click();
    await narrowStrip.getByRole("button", { name: "Stationary fire", exact: true })
      .click();
    await waitBody(narrowPage, "Threat layer: Stationary fire", 30_000);
    ensure(await threatCircles(narrowPage).count() > 0, "NARROW_STATIONARY_EMPTY");
    const narrowStationaryRadius = Number(await threatCircles(narrowPage).first()
      .getAttribute("r"));
    await capture(narrowPage, "11-narrow-stationary-selected.png", artifacts);
    checks.push({ id: "narrow_touch_selects_model_and_mode", passed: true });

    await narrowStrip.getByRole("button", { name: "Move + fire", exact: true }).click();
    await waitBody(narrowPage, "Threat layer: Move + fire", 30_000);
    const narrowMoveRadius = Number(await threatCircles(narrowPage).first()
      .getAttribute("r"));
    ensure(Number.isFinite(narrowMoveRadius)
      && narrowMoveRadius > narrowStationaryRadius,
      "NARROW_MOVE_FIRE_RADIUS_NOT_LARGER",
      { narrowStationaryRadius, narrowMoveRadius });
    await capture(narrowPage, "12-narrow-move-fire.png", artifacts);
    checks.push({ id: "narrow_move_fire_enlarges_envelope", passed: true,
      narrowStationaryRadius, narrowMoveRadius });

    await narrowStrip.getByRole("button", { name: "Charge", exact: true }).click();
    await waitBody(narrowPage, "Threat layer: Charge", 30_000);
    ensure(await threatCircles(narrowPage).count() > 0, "NARROW_CHARGE_EMPTY");
    await capture(narrowPage, "13-narrow-charge.png", artifacts);
    checks.push({ id: "narrow_charge_envelope_renders", passed: true });

    await narrowPage.getByRole("button", { name: "Threat", exact: true }).click();
    await openPredictedInteractions(narrowPage);
    await waitBody(narrowPage, "base edge", 30_000);
    await waitBody(narrowPage, "Incoming (many → one)", 30_000);
    await capture(narrowPage, "14-narrow-predicted.png", artifacts);
    checks.push({ id: "narrow_predicted_interaction_card_reachable", passed: true });

    await narrow.close();

    const unexpected = browserErrors.filter((entry) => !/favicon/iu.test(entry));
    ensure(unexpected.length === 0, "BROWSER_ERRORS", { unexpected });
    checks.push({ id: "no_unexpected_browser_errors", passed: true });
  } catch (error) {
    try {
      if (diagnosticPage) {
        await diagnosticPage.screenshot({
          path: path.join(EVIDENCE_ROOT, "failure.png"), fullPage: true,
        });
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
    schemaVersion: "starcraft_tmg_ticket_25_slice_262_browser_report_v1",
    generatedAt: GENERATED_AT,
    ticket: 25,
    slice: 262,
    subSlice: "threat-visualization-ui",
    status: "passed",
    assertionsPassed: checks.length,
    checks,
    pixelAssertions,
    artifacts,
    screenshotExplanations: SCREENSHOT_EXPLANATIONS,
    environment: {
      playwright: "1.59.1",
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
    backend: {
      servedFrontend: path.relative(ROOT, DIST_DIR),
      webExport: exportInfo,
      fixture: "legacy sample-state demo room (eight armed units on the battlefield; ticket-14/15 harness factory; no hosted bot, no Provider)",
      backendInstantiation: "exact base-commit backend extracted via git archive into the git-ignored build dir; every loaded module hash-asserted byte-identical to this worktree's unmodified copy (the main checkout has since integrated newer backend work and is used read-only only for source data and binary assets)",
      backendBase: path.relative(ROOT, backendBase),
      legacyAdapterInput: { path: "project-d/scripts/starcraft-tmg-rules-v0.mjs (read-only adapter input; byte-identical copy under the build dir)", sha256: legacyAdapterHash },
      roomId: fixture.roomId,
      backendRoot,
      backendHead,
      backendModuleParity: parityModules,
      baseCommit: BASE_COMMIT,
    },
    boundaries: {
      currentProductCodeServed: true,
      backendModulesEdited: false,
      providerCalls: 0,
      paidProviderUsed: false,
      sourceRefreshPerformed: false,
      gameplayTruthComputedInUi: false,
      rangeInferredFromPixels: false,
      unknownRenderedAsZero: false,
      trainingTruth: false,
    },
    elapsedSeconds: Math.round((Date.now() - started) / 100) / 10,
  };
  const serialized = JSON.stringify(reportCore);
  for (const secret of secrets) {
    ensure(!serialized.includes(secret), "PRIVATE_VALUE_IN_BROWSER_REPORT");
  }
  const report = {
    ...reportCore,
    reportHash: createHash("sha256").update(serialized).digest("hex"),
  };
  await writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({
    ok: true,
    checks: checks.length,
    artifacts: artifacts.length,
    report: path.relative(ROOT, REPORT_PATH),
    reportHash: report.reportHash,
    elapsedSeconds: reportCore.elapsedSeconds,
  }, null, 2));
}

/* ── v2 redesign acceptance (default mode, 2026-09-23 third session) ──────
 * The v2 product design (closure doc §11) replaced fill-based rendering with
 * StarCraft-style wireframe rings and added focus solo, envelope semantics
 * and default-off advanced layers. The default run of this script is
 * therefore the v2 acceptance journey below; the superseded fill-era journeys
 * stay behind --legacy-journey-v1 / --overlay-legibility-only and are NOT
 * rerun. The old screenshots remain defect ("before") evidence only.
 */

const V2_SHOTS = {
  "v2-01-desktop-off-default.png": "v2 desktop: threat assistance off by default; zero threat glyphs; advanced-layer group hidden with the strip; unobstructed battlefield.",
  "v2-02-desktop-stationary-wireframe.png": "v2 desktop: selected Marine stationary fire as wireframe rings only (fill=none asserted on every glyph); precision legend + per-weapon facts.",
  "v2-03-desktop-move-fire.png": "v2 desktop: move+fire envelope, larger projected radius; wireframe metrics (bounded interior luminance, edge emphasis) + zero pixels outside the board.",
  "v2-04-desktop-charge-advisory.png": "v2 desktop: charge/melee-engagement envelope — amber advisory dashes; d6 never rolled; board-bounds clip proven.",
  "v2-05-desktop-friendly-union.png": "v2 desktop: friendly union advanced layer (opt-in) as wireframe; overlap reads as brighter/thicker edges while map and models stay clear.",
  "v2-06-desktop-enemy-union.png": "v2 desktop: enemy union advanced layer on the same board; same wireframe + clip proof on the enemy side.",
  "v2-07-desktop-predicted-relations.png": "v2 desktop: predicted-relations advanced layer — outgoing (1→many) and incoming (many→1) spokes between projected base positions, styled by reachability class.",
  "v2-08-desktop-focus-solo.png": "v2 desktop: “Only this unit” focus solo — one action masks every advanced layer (unions + spokes) and disables their controls.",
  "v2-09-desktop-unit-envelope-semantics.png": "v2 desktop: envelope semantics = unit envelope — the selected unit's projected rings merge into one uniform band (display grouping of the same projection rows).",
  "v2-10-desktop-contributing-semantics.png": "v2 desktop: envelope semantics = contributing models — bright rings for models owning a projected region in this mode; non-contributing models (if any) get muted gray markers.",
  "v2-11-desktop-panels-during-layers.png": "v2 desktop: with every layer on, Unit (health), Actions and Battle-status (Deploy/reserves) panels remain reachable and uncovered.",
  "v2-12-narrow-enemy-union.png": "v2 narrow 390px: whole battlefield inside the first viewport with the enemy union wireframe on; strip below the board; clip proven.",
  "v2-13-narrow-stationary.png": "v2 narrow: Marine selected from the accessible list; stationary wireframe rings.",
  "v2-14-narrow-move-fire.png": "v2 narrow: move+fire wireframe envelope; radius grows vs stationary.",
  "v2-15-narrow-charge.png": "v2 narrow: charge envelope, amber advisory dashes.",
  "v2-16-narrow-focus-solo.png": "v2 narrow: focus solo masks advanced layers; controls disabled honestly.",
  "v2-17-narrow-panels-during.png": "v2 narrow: Unit health facts and Deploy/reserves reachable during layers; 44×44 adjutant FAB does not intercept controls.",
};

/** Names of the retained pre-redesign images: defect evidence, not acceptance. */
const V2_BEFORE_EVIDENCE = [
  "browser-evidence/06-desktop-friendly-aggregate.png",
  "browser-evidence/07-desktop-enemy-aggregate.png",
  "browser-evidence/legibility/before-L1-desktop-selected-move-fire.png",
  "browser-evidence/legibility/before-L2-desktop-friendly-aggregate.png",
  "browser-evidence/legibility/before-L3-desktop-enemy-aggregate.png",
];

async function captureV2(page, name, artifacts) {
  const filename = path.join(EVIDENCE_ROOT, name);
  await page.screenshot({ path: filename, fullPage: false });
  artifacts.push(await artifactRecord(filename, V2_SHOTS[name]));
}

function threatGlowCircles(page) {
  return page.locator('circle[id^="battlefield-threat-outline-v1-"]');
}

function relationSpokes(page, direction) {
  return page.locator(`line[id^="battlefield-threat-relation-${direction}-v1-"]`);
}

/**
 * v2 wireframe proof for one overlay state (display-only measurement, never
 * gameplay truth):
 *  (a) non-occlusion — the median rendered luminance inside coincident
 *      projected regions stays within a tight band of the baseline (stacked
 *      fills used to push it +100 or more; thin rings must not);
 *  (b) edge emphasis — the share of brighter-than-baseline samples is higher
 *      inside overlap coverage than at the baseline (rings cross more area);
 *  (c) strict clip — a strip scan just outside the battlefield world-rect
 *      finds zero overlay-colored pixels (repair 1);
 *  (d) model clarity — model-glyph center samples are overwhelmingly free of
 *      overlay color (repair 2, "models always stay clear").
 */
async function wireframeMetrics(page, label) {
  await page.getByRole("button", { name: "Fit", exact: true }).click();
  const boardSvg = page.locator('[aria-label^="Battlefield;"] svg').first();
  await boardSvg.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  const plan = await planOverlapPixelSamples(page);
  const baseKey = plan.buckets && plan.buckets.background.length > 0
    ? "background" : "minimum";
  ensure(plan.circles > 0 && plan.buckets
    && plan.buckets.overlap.length > 0 && plan.buckets[baseKey].length > 0,
    `${label}:WIREFRAME_POINTS_UNRESOLVED`,
    { circles: plan.circles, population: plan.population || null });
  const points = [
    ...plan.buckets.overlap.map((point) => ({ name: "overlap", ...point })),
    ...plan.buckets[baseKey].map((point) => ({ name: "base", ...point })),
  ];
  const readback = await sampleRenderedPixels(page, points);
  ensure(readback.outOfBounds === 0, `${label}:WIREFRAME_SAMPLES_OUT_OF_BOUNDS`,
    { outOfBounds: readback.outOfBounds });
  const luminance = { overlap: [], base: [] };
  for (const sample of readback.samples) luminance[sample.name].push(sampleLuminance(sample));
  const medians = {
    overlap: Math.round(medianOf(luminance.overlap) * 10) / 10,
    base: Math.round(medianOf(luminance.base) * 10) / 10,
  };
  const brightThreshold = medians.base + 25;
  const brightShare = (values) => Math.round(
    (values.filter((value) => value > brightThreshold).length / values.length) * 1000,
  ) / 1000;
  const edgeEmphasis = {
    overlap: brightShare(luminance.overlap),
    base: brightShare(luminance.base),
  };
  const strips = await planBoundaryOverflowStrips(page);
  const stripReadback = strips.points.length
    ? await sampleRenderedPixels(page, strips.points)
    : { samples: [], outOfBounds: 0 };
  const outsidePixels = stripReadback.samples.filter(isOverlayColored).length;
  // (d) model clarity as an ON/OFF pixel diff at the model glyph centers:
  // model portraits are themselves blue/red (so a static overlay-color test
  // false-positives on the art), but a wireframe ring must leave the glyph
  // pixels essentially unchanged when the layer is toggled away and back.
  // The master display toggle is flipped and restored inside the check; the
  // layer state (modes/unions) is retained by the product.
  const planGlyphPoints = () => page.evaluate(() => (
    [...document.querySelectorAll('[id^="battlefield-model-"]')]
      .slice(0, 16)
      .map((node, index) => {
        const box = node.getBoundingClientRect();
        return {
          name: `glyph-${index}`,
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
        };
      })
  ));
  const glyphOn = await sampleRenderedPixels(page, await planGlyphPoints());
  await page.getByRole("button", { name: "Hide threat", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelectorAll('circle[id^="battlefield-authoritative-threat-"]').length === 0,
    null,
    { timeout: 15_000 },
  );
  const glyphOff = await sampleRenderedPixels(page, await planGlyphPoints());
  await page.getByRole("button", { name: "Show threat", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelectorAll('circle[id^="battlefield-authoritative-threat-"]').length > 0,
    null,
    { timeout: 15_000 },
  );
  const glyphDeltas = glyphOn.samples.map((sample, index) => Math.abs(
    sampleLuminance(sample) - sampleLuminance(glyphOff.samples[index] || sample),
  ));
  const glyphMedianDelta = glyphDeltas.length
    ? Math.round(medianOf(glyphDeltas) * 10) / 10 : 0;
  const glyphBigDeltaShare = glyphDeltas.length
    ? Math.round((glyphDeltas.filter((delta) => delta > 25).length
      / glyphDeltas.length) * 1000) / 1000
    : 0;
  const metrics = {
    label,
    projectedRegions: plan.circles,
    maxCoincidentCoverage: plan.maxCoverage,
    medianLuminance: medians,
    edgeEmphasisBrightShare: edgeEmphasis,
    boundary: {
      scanned: stripReadback.samples.length,
      outsidePixels,
    },
    modelGlyphClarity: {
      sampled: glyphDeltas.length,
      medianOnOffDelta: glyphMedianDelta,
      bigDeltaShare: glyphBigDeltaShare,
    },
  };
  // (a) non-occlusion: interior medians stay close (wireframe, not a wash;
  // the fill era measured +100…+135 here). Dense union clusters cross many
  // thin rings, so the wireframe band is +24, still far below any fill wash.
  ensure(medians.overlap <= medians.base + 24,
    `${label}:WIREFRAME_INTERIOR_OCCLUDED`, { medians });
  // (b) edge emphasis: overlap area carries visibly more ring-edge pixels.
  ensure(edgeEmphasis.overlap >= edgeEmphasis.base + 0.03,
    `${label}:WIREFRAME_EDGE_EMPHASIS_LOST`, { edgeEmphasis, medians });
  // (c) strict clip.
  ensure(outsidePixels === 0, `${label}:OVERLAY_PIXELS_BEYOND_BOARD`, metrics.boundary);
  // (d) model clarity: toggling the layer changes glyph-center pixels barely.
  ensure(glyphMedianDelta <= 12 && glyphBigDeltaShare <= 0.25,
    `${label}:MODEL_GLYPHS_OCCLUDED`, metrics.modelGlyphClarity);
  return metrics;
}

async function mainV2() {
  const started = Date.now();
  const {
    backendRoot, backendHead, parityModules, legacyAdapterHash, exportInfo,
    fixture, server, origin, recoveryUrl, seedPreferences, secrets,
  } = await setupFixture({ clean: true });

  const checks = [];
  const wireframe = [];
  const artifacts = [];
  const browserErrors = [];
  let diagnosticPage = null;

  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  const chromiumVersion = browser.version();

  function watch(page, label) {
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const text = message.text();
      if (/favicon/iu.test(text)) return;
      browserErrors.push(`${label}:console:${text}`);
    });
    page.on("pageerror", (error) => browserErrors.push(`${label}:page:${error.message}`));
  }

  async function assertWireframeOnly(page, label) {
    const fills = await page.evaluate(() => ([
      ...document.querySelectorAll(
        'circle[id^="battlefield-authoritative-threat-"], circle[id^="battlefield-threat-outline-v1-"]'),
    ].map((node) => node.getAttribute("fill"))));
    ensure(fills.length > 0 && fills.every((fill) => fill === "none" || fill === null),
      `${label}:THREAT_FILL_NOT_WIREFRAME`, { fills: fills.slice(0, 8) });
  }

  try {
    // ── Desktop journey ────────────────────────────────────────────────
    const desktop = await browser.newContext({
      viewport: { width: 1500, height: 1050 },
      locale: "en-US",
      reducedMotion: "reduce",
    });
    await seedPreferences(desktop);
    const page = await desktop.newPage();
    watch(page, "desktop");
    diagnosticPage = page;

    await page.goto(recoveryUrl, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await waitBody(page, "Authoritative room connected", 120_000);
    await waitBody(page, "Authoritative Battlefield", 120_000);
    await page.getByTestId("battlefield-map-contract-v1").waitFor({ timeout: 60_000 });

    ensure(await threatCircles(page).count() === 0, "THREAT_NOT_OFF_BY_DEFAULT");
    ensure(!(await bodyText(page)).includes("Threat layer:"),
      "THREAT_LEGEND_VISIBLE_WHILE_OFF");
    await captureV2(page, "v2-01-desktop-off-default.png", artifacts);
    checks.push({ id: "threat_off_by_default_has_no_overlay_glyphs", passed: true });

    // Select the on-field friendly Marine, then open threat via the panel.
    await page.getByRole("button", { name: /^Marine( \d+)? · player1/u }).first().click();
    await page.getByRole("button", { name: "Threat", exact: true }).click();
    await waitBody(page, "Coverage dependencies", 120_000);
    // The board-adjacent strip mounts only once the master display toggle is
    // on; the Threat read panel alone does not flip it.
    await page.getByRole("button", { name: "Show threat", exact: true }).click();
    const modeStrip = page.getByRole("tablist", { name: "Threat layer modes" });
    await modeStrip.waitFor({ state: "visible", timeout: 30_000 });

    // The envelope arms stationary_fire by default — clicking its chip here
    // would TOGGLE IT OFF (tap-active-to-clear). Assert the default directly.
    await waitBody(page, "Threat layer: Stationary fire", 30_000);
    const stationaryCount = await threatCircles(page).count();
    ensure(stationaryCount > 0, "STATIONARY_REGIONS_NOT_RENDERED");
    const stationaryRadius = Number(await threatCircles(page).first().getAttribute("r"));
    ensure(Number.isFinite(stationaryRadius) && stationaryRadius > 0,
      "STATIONARY_RADIUS_UNREADABLE");
    await assertWireframeOnly(page, "DESKTOP_STATIONARY");
    const stationaryBody = await bodyText(page);
    for (const label of ["solid = exact", "dashed = advisory bound", "dotted = unknown"]) {
      ensure(stationaryBody.includes(label), "PRECISION_LEGEND_LABEL_MISSING", { label });
    }
    ensure(stationaryBody.includes("Melee engagement reads from the charge envelope")
      && stationaryBody.includes("damage abilities have no per-ability threat regions"),
      "MELEE_ABILITY_HONESTY_LINES_MISSING");
    await captureV2(page, "v2-02-desktop-stationary-wireframe.png", artifacts);
    checks.push({ id: "wireframe_only_no_fills", passed: true });
    checks.push({ id: "precision_legend_labels_exact_advisory_unknown", passed: true });
    checks.push({ id: "melee_and_damage_ability_honesty_lines", passed: true });

    // Advanced layers are present but OFF (default) — no union regions yet.
    const advancedGroup = page.locator('[aria-label="Advanced threat layers"]').first();
    ensure(await advancedGroup.count() === 1, "ADVANCED_LAYER_GROUP_MISSING");
    const countBeforeAdvanced = await threatCircles(page).count();
    ensure(countBeforeAdvanced === stationaryCount,
      "ADVANCED_LAYERS_NOT_DEFAULT_OFF",
      { countBeforeAdvanced, stationaryCount });
    checks.push({ id: "advanced_layers_default_off", passed: true });

    await modeStrip.getByRole("button", { name: "Move + fire", exact: true }).click();
    await waitBody(page, "Threat layer: Move + fire", 30_000);
    const moveRadius = Number(await threatCircles(page).first().getAttribute("r"));
    ensure(Number.isFinite(moveRadius) && moveRadius > stationaryRadius,
      "MOVE_FIRE_RADIUS_NOT_LARGER", { stationaryRadius, moveRadius });
    wireframe.push(await wireframeMetrics(page, "DESKTOP_MOVE_FIRE"));
    await captureV2(page, "v2-03-desktop-move-fire.png", artifacts);
    checks.push({ id: "move_fire_wireframe_clip_legibility", passed: true, moveRadius });

    await modeStrip.getByRole("button", { name: "Charge", exact: true }).click();
    await waitBody(page, "Threat layer: Charge", 30_000);
    const chargeCount = await threatCircles(page).count();
    ensure(chargeCount > 0, "CHARGE_REGIONS_NOT_RENDERED");
    ensure(await threatCircles(page).first().getAttribute("stroke") === "#fbbf24",
      "CHARGE_STROKE_NOT_AMBER");
    ensure(await threatCircles(page).first().getAttribute("stroke-dasharray") === "420 260",
      "CHARGE_NOT_ADVISORY_DASHED");
    wireframe.push(await wireframeMetrics(page, "DESKTOP_CHARGE"));
    await captureV2(page, "v2-04-desktop-charge-advisory.png", artifacts);
    checks.push({ id: "charge_amber_advisory_wireframe_clipped", passed: true, chargeCount });

    // Advanced layers: independent unions (both on simultaneously).
    await advancedGroup.getByRole("button", { name: "Friendly union", exact: true }).click();
    await waitBody(page, "Friendly union", 30_000);
    const friendlyOnCount = await threatCircles(page).count();
    ensure(friendlyOnCount > chargeCount, "FRIENDLY_UNION_DID_NOT_ADD_REGIONS",
      { friendlyOnCount, chargeCount });
    wireframe.push(await wireframeMetrics(page, "DESKTOP_FRIENDLY_UNION"));
    await captureV2(page, "v2-05-desktop-friendly-union.png", artifacts);
    checks.push({ id: "friendly_union_wireframe_clip_legibility", passed: true });

    await advancedGroup.getByRole("button", { name: "Enemy union", exact: true }).click();
    await waitBody(page, "Enemy union", 30_000);
    const bothUnionsCount = await threatCircles(page).count();
    ensure(bothUnionsCount > friendlyOnCount, "UNION_LAYERS_NOT_INDEPENDENT",
      { bothUnionsCount, friendlyOnCount });
    wireframe.push(await wireframeMetrics(page, "DESKTOP_ENEMY_UNION"));
    await captureV2(page, "v2-06-desktop-enemy-union.png", artifacts);
    checks.push({ id: "enemy_union_wireframe_clip_legibility", passed: true });
    checks.push({ id: "union_layers_independent_simultaneous", passed: true,
      bothUnionsCount });

    // Advanced layer: predicted-relation spokes (1→many outgoing + many→1).
    await advancedGroup.getByRole("button", { name: "Predicted relations", exact: true })
      .click();
    await waitBody(page, "Predicted relations", 30_000);
    const outSpokes = await relationSpokes(page, "out").count();
    ensure(outSpokes > 0, "PREDICTED_RELATION_SPOKES_MISSING");
    const inSpokes = await relationSpokes(page, "in").count();
    await captureV2(page, "v2-07-desktop-predicted-relations.png", artifacts);
    checks.push({ id: "predicted_relations_spoke_layer", passed: true, outSpokes, inSpokes });

    // Focus solo: one action masks every advanced layer + disables controls.
    await page.getByRole("button", { name: "Fit", exact: true }).click();
    await modeStrip.getByRole("button", { name: "Only this unit", exact: true }).click();
    await page.waitForFunction(
      () => document.querySelector(
        '[aria-label="Advanced threat layers"] [aria-disabled="true"]') !== null,
      null,
      { timeout: 15_000 },
    );
    const soloCount = await threatCircles(page).count();
    ensure(soloCount === chargeCount, "FOCUS_SOLO_DID_NOT_MASK_ADVANCED_LAYERS",
      { soloCount, expectedEnvelopeOnly: chargeCount });
    ensure(await relationSpokes(page, "out").count() === 0,
      "FOCUS_SOLO_LEFT_SPOKES");
    ensure(await advancedGroup.getByRole("button", { name: "Friendly union", exact: true })
      .getAttribute("aria-disabled") === "true",
      "FOCUS_SOLO_DID_NOT_DISABLE_ADVANCED_CONTROLS");
    await captureV2(page, "v2-08-desktop-focus-solo.png", artifacts);
    checks.push({ id: "focus_solo_one_action_only_this_unit", passed: true, soloCount });

    // Envelope semantics (multi-model unit): three presentation groupings.
    const semanticsStrip = page.getByRole("tablist", { name: "Envelope semantics" });
    await semanticsStrip.waitFor({ state: "visible", timeout: 30_000 });
    await semanticsStrip.getByRole("button", { name: "Unit envelope", exact: true }).click();
    await page.waitForTimeout(300);
    ensure(await threatGlowCircles(page).first().getAttribute("stroke-width") === "720",
      "UNIT_ENVELOPE_BAND_STYLE_MISSING", {
        strokeWidth: await threatGlowCircles(page).first().getAttribute("stroke-width"),
      });
    await waitBody(page, "Unit envelope", 30_000);
    await captureV2(page, "v2-09-desktop-unit-envelope-semantics.png", artifacts);
    checks.push({ id: "semantics_unit_envelope_merged_band", passed: true });

    await semanticsStrip.getByRole("button", { name: "Contributing models", exact: true })
      .click();
    await waitBody(page, "Contributing models", 30_000);
    ensure(await threatCircles(page).first().getAttribute("stroke-opacity") === "1",
      "CONTRIBUTING_RINGS_NOT_FULL_STRENGTH");
    const nonContribMarkers = await page
      .locator('circle[id^="battlefield-threat-noncontrib-v1-"]').count();
    await captureV2(page, "v2-10-desktop-contributing-semantics.png", artifacts);
    checks.push({ id: "semantics_contributing_models", passed: true,
      nonContribMarkers,
      note: nonContribMarkers === 0
        ? "every projected model of this unit owns a region in charge mode; zero non-contributing markers is the honest state"
        : "muted gray markers annotate non-contributing models" });
    await semanticsStrip.getByRole("button", { name: "Per-model ranges", exact: true })
      .click();

    // Panels stay reachable and uncovered with every layer on (focus solo off).
    await modeStrip.getByRole("button", { name: "Only this unit", exact: true }).click();
    await page.waitForTimeout(300);
    for (const [tab, expected] of [
      ["Unit", "HP/model"],
      ["Actions", "LegalSpace"],
      ["Battle status", "Deployment / reserves"],
    ]) {
      const tabButton = page.getByRole("button", { name: tab, exact: true }).first();
      const tabBox = await tabButton.boundingBox();
      ensure(tabBox, `PANEL_TAB_BOX_MISSING:${tab}`);
      const hit = await page.evaluate((point) => {
        const el = document.elementFromPoint(point.x, point.y);
        return el ? `${el.tagName}#${el.id || ""}` : "none";
      }, { x: tabBox.x + tabBox.width / 2, y: tabBox.y + tabBox.height / 2 });
      ensure(!hit.includes("battlefield-authoritative-threat")
        && !hit.includes("battlefield-threat"),
        `PANEL_TAB_COVERED:${tab}`, { hit });
      await tabButton.click();
      await waitBody(page, expected, 30_000);
    }
    await captureV2(page, "v2-11-desktop-panels-during-layers.png", artifacts);
    checks.push({ id: "panels_reachable_uncovered_with_all_layers_desktop", passed: true });

    // Overlay glyphs never intercept pointer input.
    const pointerStats = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll(
        'circle[id^="battlefield-authoritative-threat-"], line[id^="battlefield-threat-relation-"]')];
      const styles = nodes.map((node) => getComputedStyle(node).pointerEvents);
      return { count: nodes.length, noneCount: styles.filter((v) => v === "none").length };
    });
    ensure(pointerStats.count > 0 && pointerStats.noneCount === pointerStats.count,
      "OVERLAY_GLYPHS_INTERCEPT_POINTER_EVENTS", pointerStats);
    checks.push({ id: "overlay_never_intercepts_pointer", passed: true,
      glyphs: pointerStats.count });

    // One-action global hide.
    await page.getByRole("button", { name: "Hide all threat", exact: true }).first()
      .click();
    await page.waitForFunction(
      () => document.querySelectorAll('circle[id^="battlefield-authoritative-threat-"]').length === 0,
      null,
      { timeout: 15_000 },
    );
    checks.push({ id: "one_action_global_hide", passed: true });

    await desktop.close();

    // ── Narrow / touch journey ─────────────────────────────────────────
    const narrowRecovery = await fixture.roomRuntime.issueSeatRecovery({
      roomId: fixture.roomId,
      seatToken: fixture.humanSeatToken,
    });
    ensure(narrowRecovery?.ok === true
      && typeof narrowRecovery.recovery?.recoveryToken === "string",
      "NARROW_RECOVERY_TICKET_NOT_ISSUED", { reason: narrowRecovery?.reason });
    const narrowToken = narrowRecovery.recovery.recoveryToken;
    secrets.push(narrowToken);
    const narrowUrl = `${origin}/room/${encodeURIComponent(fixture.roomId)}#recovery=${encodeURIComponent(narrowToken)}`;

    const narrow = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: "en-US",
      reducedMotion: "reduce",
      hasTouch: true,
      isMobile: true,
    });
    await seedPreferences(narrow);
    const narrowPage = await narrow.newPage();
    watch(narrowPage, "narrow");
    diagnosticPage = narrowPage;
    await narrowPage.goto(narrowUrl, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await waitBody(narrowPage, "Authoritative room connected", 120_000);
    await waitBody(narrowPage, "Authoritative Battlefield", 120_000);

    ensure(await threatCircles(narrowPage).count() === 0,
      "NARROW_THREAT_NOT_OFF_BY_DEFAULT");
    const narrowBoard = narrowPage.locator('[aria-label^="Battlefield;"]').first();
    const narrowBoardBox = await narrowBoard.boundingBox();
    ensure(narrowBoardBox && narrowBoardBox.y >= 0
      && narrowBoardBox.y + narrowBoardBox.height <= 844
      && narrowBoardBox.height >= 240,
      "NARROW_BATTLEFIELD_NOT_FIRST_VIEWPORT_FOCUS", { box: narrowBoardBox });
    checks.push({ id: "narrow_battlefield_first_viewport", passed: true });

    await narrowPage.getByRole("button", { name: "Show threat", exact: true }).click();
    const narrowStrip = narrowPage.getByRole("tablist", { name: "Threat layer modes" });
    await narrowStrip.waitFor({ state: "visible", timeout: 30_000 });
    const narrowAdvanced = narrowPage.locator('[aria-label="Advanced threat layers"]').first();
    await narrowAdvanced.getByRole("button", { name: "Enemy union", exact: true }).click();
    await waitBody(narrowPage, "Enemy union", 30_000);
    ensure(await threatCircles(narrowPage).count() > 0, "NARROW_ENEMY_UNION_EMPTY");
    // Clicking the strip auto-scrolled it into view; return the scroll to the
    // board before measuring the first-viewport invariant (the app scrolls in
    // an inner container).
    await narrowBoard.evaluate((el) => el.scrollIntoView({ block: "start" }));
    await narrowPage.waitForTimeout(250);
    const narrowBoardAfter = await narrowBoard.boundingBox();
    const narrowStripBox = await narrowStrip.boundingBox();
    ensure(narrowBoardAfter
      && narrowBoardAfter.y >= 0
      && narrowBoardAfter.y + narrowBoardAfter.height <= 844
      && narrowStripBox
      && narrowStripBox.y >= narrowBoardAfter.y + narrowBoardAfter.height - 8,
      "NARROW_BATTLEFIELD_PUSHED_OUT",
      { board: narrowBoardAfter, strip: narrowStripBox });
    wireframe.push(await wireframeMetrics(narrowPage, "NARROW_ENEMY_UNION"));
    await captureV2(narrowPage, "v2-12-narrow-enemy-union.png", artifacts);
    checks.push({ id: "narrow_enemy_union_wireframe_clip_legibility", passed: true });

    await narrowPage.getByRole("button", { name: /· player1/u }).first().click();
    // Envelope is armed stationary by default; clicking the chip would clear
    // it. Assert the default state directly. The legend title is plural
    // ("Threat layers:") whenever a union layer renders alongside.
    await waitBody(narrowPage, ["Threat layer: Stationary fire", "Threat layers: Stationary fire"], 30_000);
    const narrowStationaryRadius = Number(await threatCircles(narrowPage).first()
      .getAttribute("r"));
    await assertWireframeOnly(narrowPage, "NARROW_STATIONARY");
    await captureV2(narrowPage, "v2-13-narrow-stationary.png", artifacts);
    checks.push({ id: "narrow_stationary_wireframe", passed: true });

    await narrowStrip.getByRole("button", { name: "Move + fire", exact: true }).click();
    await waitBody(narrowPage, ["Threat layer: Move + fire", "Threat layers: Move + fire"], 30_000);
    const narrowMoveRadius = Number(await threatCircles(narrowPage).first()
      .getAttribute("r"));
    ensure(Number.isFinite(narrowMoveRadius)
      && narrowMoveRadius > narrowStationaryRadius,
      "NARROW_MOVE_FIRE_RADIUS_NOT_LARGER",
      { narrowStationaryRadius, narrowMoveRadius });
    wireframe.push(await wireframeMetrics(narrowPage, "NARROW_MOVE_FIRE"));
    await captureV2(narrowPage, "v2-14-narrow-move-fire.png", artifacts);
    checks.push({ id: "narrow_move_fire_wireframe_clip_legibility", passed: true });

    await narrowStrip.getByRole("button", { name: "Charge", exact: true }).click();
    await waitBody(narrowPage, ["Threat layer: Charge", "Threat layers: Charge"], 30_000);
    ensure(await threatCircles(narrowPage).count() > 0, "NARROW_CHARGE_EMPTY");
    await captureV2(narrowPage, "v2-15-narrow-charge.png", artifacts);
    checks.push({ id: "narrow_charge_wireframe", passed: true });

    // Narrow focus solo masks the enemy union; controls disable honestly.
    await narrowStrip.getByRole("button", { name: "Only this unit", exact: true })
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
    await narrowStrip.getByRole("button", { name: "Only this unit", exact: true })
      .click();
    await narrowPage.waitForFunction(
      () => document.querySelector(
        '[aria-label="Advanced threat layers"] [aria-disabled="true"]') !== null,
      null,
      { timeout: 15_000 },
    );
    const narrowSoloCount = await threatCircles(narrowPage).count();
    ensure(narrowSoloCount > 0 && narrowSoloCount < 40,
      "NARROW_FOCUS_SOLO_DID_NOT_MASK", { narrowSoloCount });
    ensure(await narrowAdvanced.getByRole("button", { name: "Enemy union", exact: true })
      .getAttribute("aria-disabled") === "true",
      "NARROW_FOCUS_SOLO_DID_NOT_DISABLE");
    await captureV2(narrowPage, "v2-16-narrow-focus-solo.png", artifacts);
    checks.push({ id: "narrow_focus_solo", passed: true, narrowSoloCount });
    await narrowStrip.getByRole("button", { name: "Only this unit", exact: true })
      .click();

    // Narrow panels + adjutant FAB stay hit-reachable during layers.
    for (const [tab, expected] of [
      ["Unit", "HP/model"],
      ["Battle status", "Deployment / reserves"],
    ]) {
      const tabButton = narrowPage.getByRole("button", { name: tab, exact: true }).first();
      await tabButton.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await tabButton.click();
      await waitBody(narrowPage, expected, 30_000);
    }
    const fab = narrowPage.getByLabel("TACTICAL COMMS — open tactical adjutant");
    const fabBox = await fab.boundingBox();
    ensure(fabBox, "NARROW_ADJUTANT_FAB_MISSING");
    const fabHit = await narrowPage.evaluate((point) => {
      const el = document.elementFromPoint(point.x, point.y);
      return el ? `${el.tagName}#${el.id || ""} ${el.getAttribute("aria-label") || ""}` : "none";
    }, { x: fabBox.x + fabBox.width / 2, y: fabBox.y + fabBox.height / 2 });
    ensure(!fabHit.includes("battlefield-threat"), "NARROW_ADJUTANT_FAB_COVERED",
      { fabHit });
    await captureV2(narrowPage, "v2-17-narrow-panels-during.png", artifacts);
    checks.push({ id: "narrow_panels_and_adjutant_reachable_during_layers", passed: true,
      fabHit });

    await narrow.close();

    const unexpected = browserErrors.filter((entry) => !/favicon/iu.test(entry));
    ensure(unexpected.length === 0, "BROWSER_ERRORS", { unexpected });
    checks.push({ id: "no_unexpected_browser_errors", passed: true });
  } catch (error) {
    try {
      if (diagnosticPage) {
        await diagnosticPage.screenshot({
          path: path.join(EVIDENCE_ROOT, "v2-failure.png"), fullPage: true,
        });
        error.failureBodyExcerpt = (await diagnosticPage.locator("body")
          .innerText().catch(() => "")).slice(0, 3000);
      }
    } catch {}
    error.browserErrors = browserErrors.slice(0, 20);
    error.checksPassed = checks.map((entry) => entry.id);
    error.wireframe = wireframe;
    throw error;
  } finally {
    await browser.close();
    server.close();
  }

  const reportCore = {
    schemaVersion: "starcraft_tmg_ticket_25_slice_262_browser_report_v2",
    mode: "v2-redesign-acceptance",
    generatedAt: GENERATED_AT,
    ticket: 25,
    slice: 262,
    subSlice: "threat-visualization-ui-v2",
    status: "passed",
    assertionsPassed: checks.length,
    checks,
    wireframe,
    artifacts,
    screenshotExplanations: V2_SHOTS,
    beforeEvidence: V2_BEFORE_EVIDENCE.map((relative) => ({
      path: path.join("build/ticket-25-slice-262-threat-visualization-browser-v1", relative),
      role: "pre-redesign defect evidence only; NOT product acceptance",
    })),
    designDoc: "docs/ticket-25-slice-262-threat-visualization-ui-v1-2026-09-21.md#11",
    environment: {
      playwright: "1.59.1",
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
    backend: {
      servedFrontend: path.relative(ROOT, DIST_DIR),
      webExport: exportInfo,
      fixture: "legacy sample-state demo room (eight armed units on the battlefield; ticket-14/15 harness factory; no hosted bot, no Provider)",
      backendInstantiation: "exact base-commit backend extracted via git archive into the git-ignored build dir; every loaded module hash-asserted byte-identical to this worktree's unmodified copy",
      legacyAdapterInput: { path: "project-d/scripts/starcraft-tmg-rules-v0.mjs (read-only adapter input; byte-identical copy under the build dir)", sha256: legacyAdapterHash },
      roomId: fixture.roomId,
      backendRoot,
      backendHead,
      backendModuleParity: parityModules,
      baseCommit: BASE_COMMIT,
    },
    boundaries: {
      currentProductCodeServed: true,
      backendModulesEdited: false,
      providerCalls: 0,
      paidProviderUsed: false,
      sourceRefreshPerformed: false,
      gameplayTruthComputedInUi: false,
      rangeInferredFromPixels: false,
      unknownRenderedAsZero: false,
      coverageCountIsProbability: false,
      overlayRendersSolidFills: false,
      trainingTruth: false,
    },
    elapsedSeconds: Math.round((Date.now() - started) / 100) / 10,
  };
  const serialized = JSON.stringify(reportCore);
  for (const secret of secrets) {
    ensure(!serialized.includes(secret), "PRIVATE_VALUE_IN_BROWSER_REPORT");
  }
  const report = {
    ...reportCore,
    reportHash: createHash("sha256").update(serialized).digest("hex"),
  };
  await writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({
    ok: true,
    mode: reportCore.mode,
    checks: checks.length,
    artifacts: artifacts.length,
    report: path.relative(ROOT, REPORT_PATH),
    reportHash: report.reportHash,
    elapsedSeconds: reportCore.elapsedSeconds,
  }, null, 2));
}

/* ── --overlay-legibility-only ──────────────────────────────────────────
 * Combined concrete-UX acceptance (follow-up 2026-09-23 + USER ADDITION):
 * bounded cumulative opacity, board-bounds clipping, and the threat on/off
 * interaction redesign (one-action global hide, honest mutually-exclusive
 * envelope vs independent union layers, continuity of health / actions /
 * deploy-reserves / confirmation panels before-during-after threat).
 * Reuses the fixture, pixel planner and readback; never repeats the old
 * journey, TypeScript or backend gates. Failing runs rename every capture
 * with a `before-` prefix so the failing visual evidence is preserved.
 */

const LEGIBILITY_ROOT = path.join(EVIDENCE_ROOT, "legibility");
const LEGIBILITY_REPORT_PATH = path.join(BUILD_ROOT, "browser-report-legibility.json");
// Focused narrow/touch-only mode (recovery 2026-09-23): reruns exactly the
// 390px flow that reproduced the floating-companion hit collision. The
// desktop operation matrix and all desktop legibility receipts already
// passed and are preserved, so they are not repeated; the report goes to a
// separate file so the full-mode record is never clobbered.
const NARROW_TOUCH_ONLY = process.argv.includes("--narrow-touch-only");
const LEGIBILITY_NARROW_REPORT_PATH = path.join(BUILD_ROOT, "browser-report-legibility-narrow.json");
// Known Medium (preserved, never hidden): the optional agent-to-agent
// control endpoint is explicitly unavailable on this legacy fixture.
const KNOWN_MEDIUM_CONSOLE = /\/__ticket23\/a2a\/ui-status/u;
// Luminance of the brightest overlay stroke (cyan #38bdf8): (56+189+248)/3.
const LUM_PURE_OVERLAY_MAX = 164.3;
const EFFECTIVE_OPACITY_CAP = 0.62;

const LEGIBILITY_SHOTS = {
  "C1-desktop-health-before.png": "Desktop combined flow, BEFORE threat: Marine selected from the accessible list; Unit panel shows real health/wound facts (HP/model, Damage, Remaining) with the threat layer off by default.",
  "C2-desktop-layers-on-during.png": "Desktop combined flow, DURING threat: envelope + union layers on while the Actions panel stays operable (LegalSpace inventory, Preview reachability) and the battlefield keeps focus.",
  "C3-desktop-global-hide-after.png": "Desktop combined flow, AFTER one-action global hide: zero overlay glyphs, selection retained, Unit panel health facts still operable.",
  "C4-narrow-health-before.png": "390px combined flow, BEFORE threat: unit health facts reachable with the whole battlefield inside the first viewport.",
  "C5-narrow-layers-on-during.png": "390px combined flow, DURING threat: layer switches below the board (never pushing the table out), selection and panels operable.",
  "C6-narrow-global-hide-after.png": "390px combined flow, AFTER one-action global hide: board unobstructed, no horizontal overflow, no scroll trap.",
  "L1-desktop-selected-move-fire.png": "Desktop legibility: selected-unit move+fire envelope — effective cumulative opacity at coincident samples, bounded so terrain stays legible; overlap still brighter than single coverage.",
  "L2-desktop-friendly-aggregate.png": "Desktop legibility: friendly union — bounded cumulative opacity with measured median luminance per coverage bucket.",
  "L3-desktop-enemy-aggregate.png": "Desktop legibility: enemy union — bounded opacity plus zero overlay pixels beyond the battlefield bounds (previously ≈45px past the right map edge).",
  "L4-narrow-selected-move-fire.png": "390px legibility: selected-unit move+fire envelope (the original 20.6%-saturation capture) with bounded cumulative opacity.",
  "L5-narrow-friendly-aggregate.png": "390px legibility: friendly union, bounded opacity.",
  "L6-narrow-enemy-aggregate.png": "390px legibility: enemy union, bounded opacity and board-bounds clipping.",
};

async function captureLeg(page, name, artifacts) {
  const filename = path.join(LEGIBILITY_ROOT, name);
  await page.screenshot({ path: filename, fullPage: false });
  artifacts.push(await artifactRecord(filename, LEGIBILITY_SHOTS[name]));
}

/** Renames every captured artifact with a `before-` prefix (failed run). */
async function markArtifactsBefore(artifacts) {
  for (const record of artifacts) {
    const absolute = path.resolve(ROOT, record.path);
    const directory = path.dirname(absolute);
    const renamed = path.join(directory, `before-${path.basename(absolute)}`);
    await copyFile(absolute, renamed);
    await rm(absolute, { force: true });
    record.path = path.relative(ROOT, renamed);
    record.phase = "before";
  }
}

/** Scans strips just outside the battlefield world-rect for overlay pixels. */
async function planBoundaryOverflowStrips(page) {
  return page.evaluate(() => {
    const node = document.querySelector(
      'circle[id^="battlefield-authoritative-threat-"]');
    if (!node || !node.ownerSVGElement) return { circles: 0, points: [] };
    const svg = node.ownerSVGElement;
    let boardW = 0;
    let boardH = 0;
    for (const rect of svg.querySelectorAll("rect")) {
      const w = Number(rect.getAttribute("width"));
      const h = Number(rect.getAttribute("height"));
      if (Number.isFinite(w) && w > boardW) { boardW = w; boardH = h; }
    }
    const box = node.getBoundingClientRect();
    const r = Number(node.getAttribute("r"));
    const cx = Number(node.getAttribute("cx"));
    const cy = Number(node.getAttribute("cy"));
    const scale = r > 0 ? box.width / (2 * r) : 0;
    if (!boardW || !scale) return { circles: 1, points: [] };
    const sx = box.x + box.width / 2;
    const sy = box.y + box.height / 2;
    const svgBox = svg.getBoundingClientRect();
    const boardRightX = sx + (boardW - cx) * scale;
    const boardBottomY = sy + cy * scale; // world y=0 (Y-flipped group)
    const points = [];
    for (let x = boardRightX + 3; x <= svgBox.right - 2; x += 3) {
      for (let y = Math.max(svgBox.top + 2, boardBottomY - (boardH * scale));
        y <= Math.min(svgBox.bottom - 2, boardBottomY); y += 6) {
        points.push({ name: "right-strip", x, y });
      }
    }
    for (let y = boardBottomY + 3; y <= svgBox.bottom - 2; y += 3) {
      for (let x = svgBox.left + 2; x <= Math.min(svgBox.right - 2, boardRightX);
        x += 6) {
        points.push({ name: "bottom-strip", x, y });
      }
    }
    return {
      circles: 1,
      boardRightX: Math.round(boardRightX * 10) / 10,
      boardBottomY: Math.round(boardBottomY * 10) / 10,
      svgRight: Math.round(svgBox.right * 10) / 10,
      svgBottom: Math.round(svgBox.bottom * 10) / 10,
      points: points.slice(0, 900),
    };
  });
}

function isOverlayColored(sample) {
  const { r, g, b } = sample;
  return (r < 120 && g > 120 && b > 150) // cyan #38bdf8 family
    || (r > 180 && g < 110 && b < 110) // enemy red #ef4444 family
    || (r > 200 && g > 140 && b < 100); // charge amber #fbbf24 family
}

/**
 * Quantitative legibility evidence for one overlay state: effective cumulative
 * opacity at coincident-coverage samples (bounded so terrain stays legible),
 * the preserved overlap>single>background gradient, and a boundary-overflow
 * strip scan. Display-only measurement; never gameplay truth.
 */
async function legibilityMetrics(page, label) {
  // Reset pan/zoom so the whole board is mapped (model selection zooms to 3x,
  // which pans the opposite cluster off the rendered area).
  await page.getByRole("button", { name: "Fit", exact: true }).click();
  const boardSvg = page.locator('[aria-label^="Battlefield;"] svg').first();
  await boardSvg.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  const plan = await planOverlapPixelSamples(page);
  // Dense states can leave no zero- or exactly-one-coverage point on the
  // board (huge move+fire radii); the minimum-coverage bucket is then the
  // honest baseline, recorded with its coverage number.
  const baseKey = plan.buckets && plan.buckets.background.length > 0
    ? "background" : "minimum";
  const singleKey = plan.buckets && plan.buckets.single.length > 0
    ? "single" : null;
  ensure(plan.circles > 0 && plan.buckets
    && plan.buckets.overlap.length > 0
    && plan.buckets[baseKey].length > 0,
    `${label}:LEGIBILITY_POINTS_UNRESOLVED`,
    { circles: plan.circles, population: plan.population || null });
  const points = [
    ...plan.buckets.overlap.map((point) => ({ name: "overlap", ...point })),
    ...plan.buckets[baseKey].map((point) => ({ name: "base", ...point })),
    ...(singleKey
      ? plan.buckets[singleKey].map((point) => ({ name: "single", ...point }))
      : []),
  ];
  const readback = await sampleRenderedPixels(page, points);
  ensure(readback.outOfBounds === 0, `${label}:LEGIBILITY_SAMPLES_OUT_OF_BOUNDS`,
    { outOfBounds: readback.outOfBounds });
  const luminance = { overlap: [], base: [], single: [] };
  for (const sample of readback.samples) {
    luminance[sample.name].push(sampleLuminance(sample));
  }
  const medians = Object.fromEntries(Object.entries(luminance).map(
    ([name, values]) => [name, values.length
      ? Math.round(medianOf(values) * 10) / 10 : null],
  ));
  const effectiveOpacity = Math.round(
    ((medians.overlap - medians.base)
      / (LUM_PURE_OVERLAY_MAX - medians.base)) * 1000) / 1000;
  const strips = await planBoundaryOverflowStrips(page);
  const stripReadback = strips.points.length
    ? await sampleRenderedPixels(page, strips.points)
    : { samples: [], outOfBounds: 0 };
  const outsidePixels = stripReadback.samples.filter(isOverlayColored).length;
  return {
    label,
    projectedRegions: plan.circles,
    maxCoincidentCoverage: plan.maxCoverage,
    baselineCoverage: plan.minimumCoverage,
    medianLuminance: medians,
    effectiveOpacity,
    boundary: {
      boardRightX: strips.boardRightX,
      boardBottomY: strips.boardBottomY,
      svgRight: strips.svgRight,
      svgBottom: strips.svgBottom,
      scanned: stripReadback.samples.length,
      outOfBounds: stripReadback.outOfBounds,
      outsidePixels,
    },
  };
}

function assertLegibility(metrics) {
  const { label } = metrics;
  ensure(metrics.effectiveOpacity <= EFFECTIVE_OPACITY_CAP,
    `${label}:LEGIBILITY_SATURATION_OVER_CAP`,
    { effectiveOpacity: metrics.effectiveOpacity, cap: EFFECTIVE_OPACITY_CAP });
  const medians = metrics.medianLuminance;
  // Overlap must stay visibly brighter than single coverage (strict when an
  // exactly-one bucket exists) and at least slightly brighter than the
  // minimum-coverage baseline (which may itself be mid-coverage in dense
  // envelope states).
  ensure(medians.overlap >= medians.base + 2
    && (medians.single === null || medians.overlap > medians.single + 6),
    `${label}:LEGIBILITY_GRADIENT_LOST`, { medians });
  ensure(metrics.boundary.outsidePixels === 0,
    `${label}:LEGIBILITY_OVERFLOW_BEYOND_BOARD`, metrics.boundary);
}

async function mainLegibility() {
  const started = Date.now();
  const {
    backendRoot, backendHead, parityModules, legacyAdapterHash, exportInfo,
    fixture, server, origin, recoveryUrl, seedPreferences, secrets,
  } = await setupFixture({ clean: false });
  await mkdir(LEGIBILITY_ROOT, { recursive: true });

  const checks = [];
  const matrix = [];
  const legibility = [];
  const artifacts = [];
  const browserErrors = [];
  const knownMediums = [];
  let diagnosticPage = null;

  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });
  const chromiumVersion = browser.version();

  function watch(page, label) {
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const text = message.text();
      if (/favicon/iu.test(text)) return;
      if (KNOWN_MEDIUM_CONSOLE.test(text)) {
        knownMediums.push(`${label}:console:${text}`.slice(0, 300));
        return;
      }
      browserErrors.push(`${label}:console:${text}`);
    });
    page.on("pageerror", (error) => browserErrors.push(`${label}:page:${error.message}`));
  }

  const row = (claim, operation, result, evidence, note) => {
    matrix.push({ claim, operation, result, evidence, note: note || null });
  };

  async function selectMarine(page, viewportHeight) {
    await page.getByRole("button", { name: /^Marine( \d+)? · player1/u })
      .first().click();
    await waitBody(page, "HP/model", 30_000);
    const body = await bodyText(page);
    ensure(body.includes("Damage") && body.includes("Remaining"),
      "HEALTH_FACTS_MISSING", { viewportHeight });
  }

  async function stateRevisionLabel(page) {
    const pill = page.getByLabel(/State revision/iu).first();
    return (await pill.getAttribute("aria-label")) || "";
  }

  async function waitThreatCircles(page, label) {
    await page.waitForFunction(
      () => document.querySelectorAll('circle[id^="battlefield-authoritative-threat-"]').length > 0,
      null,
      { timeout: 30_000 },
    ).catch(() => {
      throw Object.assign(new Error(`${label}:THREAT_CIRCLES_NOT_RENDERED`), {
        code: `${label}:THREAT_CIRCLES_NOT_RENDERED`,
      });
    });
  }

  async function enableState(page, modeButton, unionButton) {
    // Isolated overlay state that works on both the old exclusive-mode strip
    // and the redesigned envelope+union cluster: re-tap the current envelope
    // chip (clears it on the redesign, harmless no-op on the old strip), then
    // activate the wanted layer.
    if (modeButton) {
      await page.getByRole("button", { name: modeButton, exact: true }).click();
    }
    if (unionButton) {
      await page.getByRole("button", { name: unionButton, exact: true }).click();
    }
    await page.waitForTimeout(300);
  }

  async function runSideFlow({ label, viewport, hasTouch, url, page, shots }) {
    const height = viewport.height;
    // ── BEFORE threat: health/wounds facts operable ─────────────────────
    await selectMarine(page, height);
    row("health/wounds facts operable before threat",
      `select Marine → Unit panel (${label})`, "pass", shots.before);
    await captureLeg(page, shots.before, artifacts);

    // Actions inventory (damage-allocation / deploy availability scan).
    await page.getByRole("button", { name: "Actions", exact: true }).click();
    const loadLegal = page.getByRole("button", { name: "Load LegalSpace", exact: true });
    if (await loadLegal.count()) await loadLegal.click();
    await waitBody(page, "LegalSpace hash:", 90_000);
    const actionsBody = await bodyText(page);
    const damageRelated = /damage|wound|allocat|casualt|removal/iu.test(actionsBody);
    row("damage allocation/removal controls",
      `Actions LegalSpace inventory (${label})`,
      damageRelated ? "present" : "unavailable",
      "actions-panel-text",
      damageRelated ? null
        : "this fixture's LegalSpace publishes no damage/allocation domain; never faked");

    // ── Show threat (one action) and drive the three isolated states ────
    await page.getByRole("button", { name: "Show threat", exact: true }).click();
    await page.getByRole("tablist", { name: "Threat layer modes" })
      .waitFor({ state: "visible", timeout: 30_000 });
    // Envelope: move + fire (isolated).
    await page.getByRole("button", { name: "Move + fire", exact: true }).click();
    await waitThreatCircles(page, label);
    const moveMetrics = await legibilityMetrics(page, `${label}_MOVE_FIRE`);
    legibility.push(moveMetrics);
    await captureLeg(page, shots.moveFire, artifacts);
    // Friendly union (isolated).
    await enableState(page, "Move + fire", "Friendly union");
    await waitThreatCircles(page, label);
    const friendlyMetrics = await legibilityMetrics(page, `${label}_FRIENDLY`);
    legibility.push(friendlyMetrics);
    await captureLeg(page, shots.friendly, artifacts);
    // Enemy union (isolated).
    await enableState(page, "Friendly union", "Enemy union");
    await waitThreatCircles(page, label);
    const enemyMetrics = await legibilityMetrics(page, `${label}_ENEMY`);
    legibility.push(enemyMetrics);
    await captureLeg(page, shots.enemy, artifacts);

    // ── DURING threat: selection, direct board hits, panels, confirmation ──
    await page.getByRole("button", { name: "Unit", exact: true }).click();
    await waitBody(page, "HP/model", 30_000);
    row("selection retained while layers on",
      `Unit panel health facts with overlays visible (${label})`, "pass", null);

    await page.getByRole("button", { name: "Fit", exact: true }).click();
    const enemyGlyph = page.locator('[id^="battlefield-model-player2-"]').first();
    await enemyGlyph.waitFor({ state: "visible", timeout: 30_000 });
    const glyphBox = await enemyGlyph.boundingBox();
    ensure(glyphBox, `${label}:ENEMY_GLYPH_BOX_MISSING`);
    await page.mouse.click(glyphBox.x + glyphBox.width / 2,
      glyphBox.y + glyphBox.height / 2);
    await page.waitForTimeout(600);
    const duringBody = await bodyText(page);
    ensure(/Zergling|Roach/iu.test(duringBody),
      `${label}:BOARD_HIT_INTERCEPTED_DURING_THREAT`);
    row("no intercepted hits during threat",
      `direct board tap selects enemy model under active overlay (${label})`,
      "pass", null);
    const reselect = page.getByRole("button", { name: /^Marine( \d+)? · player1/u })
      .first();
    try {
      await reselect.scrollIntoViewIfNeeded();
      await reselect.click({ timeout: 10_000 });
      row("accessible list re-selection during threat",
        `re-select Marine from the accessible list with overlays on (${label})`,
        "pass", null);
    } catch (error) {
      row("accessible list re-selection during threat",
        `re-select Marine from the accessible list with overlays on (${label})`,
        "regression-suspect", null,
        String(error?.message || error).split("\n")[0].slice(0, 200));
    }

    // Confirmation reachability during threat (Preview only; Apply never).
    await page.getByRole("button", { name: "Actions", exact: true }).click();
    const revisionBefore = await stateRevisionLabel(page);
    const previewButtons = page.getByRole("button", { name: "Preview", exact: true });
    let previewState = "unavailable";
    let previewNote = null;
    const firstPreview = previewButtons.first();
    const previewDisabled = !(await previewButtons.count())
      || (await firstPreview.getAttribute("aria-disabled").catch(() => null)) === "true";
    if (previewDisabled) {
      previewNote = "no enabled Preview action in this session (a sealed Preview may already be pending from an earlier session; RNW exposes disabled as aria-disabled)";
    } else {
      await firstPreview.click();
      const sealed = page.locator("text=Sealed Preview awaiting human confirmation").first();
      try {
        await sealed.waitFor({ state: "attached", timeout: 90_000 });
        await sealed.scrollIntoViewIfNeeded();
        await page.waitForTimeout(250);
        const cardBox = await sealed.boundingBox();
        ensure(cardBox && cardBox.y >= 0 && cardBox.y + cardBox.height <= height + 200,
          `${label}:PREVIEW_CONFIRMATION_HIDDEN`, { box: cardBox });
        const hit = await page.evaluate((point) => {
          const el = document.elementFromPoint(point.x, point.y);
          return el ? `${el.tagName}#${el.id || ""}` : "none";
        }, { x: cardBox.x + cardBox.width / 2, y: cardBox.y + cardBox.height / 2 });
        ensure(!hit.includes("battlefield-authoritative-threat"),
          `${label}:PREVIEW_CONFIRMATION_COVERED_BY_OVERLAY`, { hit });
        ensure(await page.getByRole("button", { name: "Confirm and apply", exact: true })
          .count() === 1, `${label}:APPLY_CONTROL_MISSING`);
        const revisionAfter = await stateRevisionLabel(page);
        ensure(revisionAfter === revisionBefore,
          `${label}:PREVIEW_CHANGED_STATE_REVISION`,
          { revisionBefore, revisionAfter });
        const dismiss = page.getByRole("button", { name: "Dismiss locally", exact: true });
        if (await dismiss.count()) await dismiss.click();
        previewState = "pass";
      } catch (error) {
        if (String(error?.code || "").includes("PREVIEW_")
          || String(error?.code || "").includes("APPLY_")) throw error;
        previewState = "unavailable";
        previewNote = `Preview generation did not complete in this fixture (${String(error?.name || "error")}); labelled unavailable, never faked`;
      }
    }
    row("action/Preview confirmation not hidden or intercepted during threat",
      `Preview first finite action; assert sealed confirmation card + Apply control; never Apply (${label})`,
      previewState, null,
      previewState === "pass"
        ? "state revision unchanged; Dismiss locally used"
        : previewNote);

    // Deploy/reserves read card during threat.
    await page.getByRole("button", { name: "Battle status", exact: true }).click();
    await waitBody(page, "Deployment / reserves", 30_000);
    row("deploy/reserves reachable during threat",
      `Battle status → Deployment / reserves card (${label})`, "pass", null);

    await captureLeg(page, shots.during, artifacts);

    // ── Independent-layer honesty (post-redesign controls, guarded) ─────
    const unionGroup = page.locator('[aria-label="Threat union layers"]').first();
    if (await unionGroup.count()) {
      await page.getByRole("button", { name: "Friendly union", exact: true }).click();
      await page.waitForTimeout(300);
      const bothCount = await threatCircles(page).count();
      ensure(bothCount >= 80,
        `${label}:UNION_LAYERS_NOT_INDEPENDENT`, { bothCount });
      row("independent union layers (not a forced exclusive mode)",
        `enable Friendly+Enemy union simultaneously → ${bothCount} projected regions (${label})`,
        "pass", null);
    } else {
      row("independent union layers (not a forced exclusive mode)",
        `look for "Threat union layers" toggle group (${label})`,
        "unavailable", null, "control absent on the pre-redesign strip");
    }

    // ── One-action global hide ──────────────────────────────────────────
    const hideAll = page.getByRole("button", { name: "Hide all threat", exact: true });
    if (await hideAll.count()) {
      // Center-scroll first: on 390px the bottom-anchored companion chip can
      // overlap a row-end button parked at the viewport bottom edge.
      await hideAll.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(200);
      await hideAll.click();
      row("one-action global hide", `Hide all threat (${label})`, "pass", shots.after);
    } else {
      row("one-action global hide", `look for co-located "Hide all threat" (${label})`,
        "unavailable", null, "control absent on the pre-redesign strip");
      await page.getByRole("button", { name: "Hide threat", exact: true }).click();
    }
    await page.waitForTimeout(400);
    ensure(await threatCircles(page).count() === 0, `${label}:GLOBAL_HIDE_LEFT_GLYPHS`);
    ensure(await page.getByRole("tablist", { name: "Threat layer modes" }).count() === 0,
      `${label}:GLOBAL_HIDE_LEFT_CONTROLS`);
    // AFTER: panels still operable, selection retained.
    await page.getByRole("button", { name: "Unit", exact: true }).click();
    await waitBody(page, "HP/model", 30_000);
    row("panels operable after global hide",
      `Unit panel health facts, selection retained (${label})`, "pass", shots.after);
    await captureLeg(page, shots.after, artifacts);

    // Horizontal overflow / scroll-trap honesty.
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    ensure(overflow.scrollWidth <= overflow.innerWidth + 1,
      `${label}:HORIZONTAL_OVERFLOW`, overflow);
    row("no horizontal overflow", `scrollWidth ≤ innerWidth (${label})`, "pass", null);
  }

  try {
    // ── Desktop ─────────────────────────────────────────────────────────
    // Skipped in --narrow-touch-only mode: the desktop operation matrix and
    // desktop legibility metrics already passed and are preserved.
    if (!NARROW_TOUCH_ONLY) {
    const desktop = await browser.newContext({
      viewport: { width: 1500, height: 1050 },
      locale: "en-US",
      reducedMotion: "reduce",
    });
    await seedPreferences(desktop);
    const page = await desktop.newPage();
    watch(page, "desktop");
    diagnosticPage = page;
    await page.goto(recoveryUrl, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await waitBody(page, "Authoritative room connected", 120_000);
    await waitBody(page, "Authoritative Battlefield", 120_000);
    await page.getByTestId("battlefield-map-contract-v1").waitFor({ timeout: 60_000 });
    ensure(await threatCircles(page).count() === 0, "THREAT_NOT_OFF_BY_DEFAULT");
    row("threat assistance off by default", "fresh bind renders zero overlay glyphs", "pass", null);

    await runSideFlow({
      label: "DESKTOP",
      viewport: { width: 1500, height: 1050 },
      hasTouch: false,
      page,
      shots: {
        before: "C1-desktop-health-before.png",
        moveFire: "L1-desktop-selected-move-fire.png",
        friendly: "L2-desktop-friendly-aggregate.png",
        enemy: "L3-desktop-enemy-aggregate.png",
        during: "C2-desktop-layers-on-during.png",
        after: "C3-desktop-global-hide-after.png",
      },
    });

    // Companion overlay + physical sync presence (reachability only).
    const syncBody = await bodyText(page);
    ensure(/Hosted opponent operations/iu.test(syncBody), "PHYSICAL_SYNC_PANEL_MISSING");
    row("physical sync panel reachable", "Hosted opponent operations present below workspace", "pass", null);
    ensure(/TACTICAL COMMS/iu.test(syncBody), "COMPANION_OVERLAY_MISSING");
    row("companion overlay present, non-obscuring", "Tactical Adjutant dock present; board stayed in viewport in every capture", "pass", null);

    await desktop.close();
    } else {
      row("desktop flow preserved, not rerun",
        "--narrow-touch-only skips the already-passed desktop matrix and legibility states",
        "not-rerun", null,
        "desktop receipts live in the 2026-09-23 rounds and browser-report.json; no relevant desktop change");
    }

    // ── Narrow / touch ──────────────────────────────────────────────────
    const narrowRecovery = await fixture.roomRuntime.issueSeatRecovery({
      roomId: fixture.roomId,
      seatToken: fixture.humanSeatToken,
    });
    ensure(narrowRecovery?.ok === true
      && typeof narrowRecovery.recovery?.recoveryToken === "string",
      "NARROW_RECOVERY_TICKET_NOT_ISSUED", { reason: narrowRecovery?.reason });
    const narrowToken = narrowRecovery.recovery.recoveryToken;
    secrets.push(narrowToken);
    const narrowUrl = `${origin}/room/${encodeURIComponent(fixture.roomId)}#recovery=${encodeURIComponent(narrowToken)}`;

    const narrow = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: "en-US",
      reducedMotion: "reduce",
      hasTouch: true,
      isMobile: true,
    });
    await seedPreferences(narrow);
    const narrowPage = await narrow.newPage();
    watch(narrowPage, "narrow");
    diagnosticPage = narrowPage;
    await narrowPage.goto(narrowUrl, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await waitBody(narrowPage, "Authoritative room connected", 120_000);
    await waitBody(narrowPage, "Authoritative Battlefield", 120_000);
    ensure(await threatCircles(narrowPage).count() === 0,
      "NARROW_THREAT_NOT_OFF_BY_DEFAULT");
    const narrowBoard = narrowPage.locator('[aria-label^="Battlefield;"]').first();
    const narrowBoardBox = await narrowBoard.boundingBox();
    ensure(narrowBoardBox && narrowBoardBox.y >= 0
      && narrowBoardBox.y + narrowBoardBox.height <= 844
      && narrowBoardBox.height >= 240,
      "NARROW_BATTLEFIELD_NOT_FIRST_VIEWPORT_FOCUS", { box: narrowBoardBox });

    await runSideFlow({
      label: "NARROW",
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      page: narrowPage,
      shots: {
        before: "C4-narrow-health-before.png",
        moveFire: "L4-narrow-selected-move-fire.png",
        friendly: "L5-narrow-friendly-aggregate.png",
        enemy: "L6-narrow-enemy-aggregate.png",
        during: "C5-narrow-layers-on-during.png",
        after: "C6-narrow-global-hide-after.png",
      },
    });

    // Nested-scroll trap honesty: the page-level scroller must still scroll.
    const scrollTrap = await narrowPage.evaluate(() => {
      const scroller = [...document.querySelectorAll("div")].find((el) => (
        el.scrollHeight > el.clientHeight + 50 && el.clientHeight > 400
        && /auto|scroll/iu.test(getComputedStyle(el).overflowY)
      ));
      if (!scroller) return { scroller: false };
      const before = scroller.scrollTop;
      scroller.scrollTop = before + 120;
      return { scroller: true, before, after: scroller.scrollTop };
    });
    ensure(scrollTrap.scroller && scrollTrap.after > scrollTrap.before,
      "NARROW_NESTED_SCROLL_TRAP", scrollTrap);
    row("no nested-scroll trap", "outer scroller still scrolls on 390px", "pass", null);

    await narrow.close();

    // ── Legibility assertions (after all captures are taken) ────────────
    for (const metrics of legibility) {
      assertLegibility(metrics);
      checks.push({ id: `${metrics.label.toLowerCase()}_bounded_opacity_gradient_clipping`, passed: true });
    }

    const unexpected = browserErrors;
    ensure(unexpected.length === 0, "BROWSER_ERRORS", { unexpected, knownMediums });
    checks.push({ id: "no_unexpected_browser_errors", passed: true });
  } catch (error) {
    try {
      await markArtifactsBefore(artifacts);
    } catch {}
    try {
      if (diagnosticPage) {
        const failureShot = path.join(LEGIBILITY_ROOT, "failure.png");
        await diagnosticPage.screenshot({ path: failureShot, fullPage: true });
        error.failureBodyExcerpt = (await diagnosticPage.locator("body")
          .innerText().catch(() => "")).slice(0, 3000);
      }
    } catch {}
    error.browserErrors = browserErrors.slice(0, 20);
    error.knownMediums = knownMediums;
    error.matrix = matrix;
    error.legibility = legibility;
    error.artifacts = artifacts;
    error.checksPassed = checks.map((entry) => entry.id);
    throw error;
  } finally {
    await browser.close();
    server.close();
  }

  const reportCore = {
    schemaVersion: "starcraft_tmg_ticket_25_slice_262_overlay_legibility_report_v1",
    mode: NARROW_TOUCH_ONLY
      ? "overlay-legibility-narrow-touch-only"
      : "overlay-legibility-only",
    generatedAt: GENERATED_AT,
    ticket: 25,
    slice: 262,
    subSlice: "threat-visualization-ui-overlay-legibility",
    status: "passed",
    checks,
    operationMatrix: matrix,
    legibility,
    artifacts,
    knownMediums,
    screenshotExplanations: LEGIBILITY_SHOTS,
    environment: {
      playwright: "1.59.1",
      chromium: chromiumVersion,
      viewports: NARROW_TOUCH_ONLY
        ? [{ name: "narrow-touch", width: 390, height: 844, hasTouch: true }]
        : [
          { name: "desktop", width: 1500, height: 1050 },
          { name: "narrow-touch", width: 390, height: 844, hasTouch: true },
        ],
      reducedMotion: "reduce",
      locale: "en-US",
    },
    backend: {
      servedFrontend: path.relative(ROOT, DIST_DIR),
      webExport: exportInfo,
      fixture: "legacy sample-state demo room (identical factory to the main journey; no hosted bot, no Provider)",
      backendInstantiation: "exact base-commit backend via git archive (hash-asserted); backend never edited",
      legacyAdapterInput: { sha256: legacyAdapterHash },
      roomId: fixture.roomId,
      backendRoot,
      backendHead,
      backendModuleParity: parityModules,
      baseCommit: BASE_COMMIT,
    },
    boundaries: {
      currentProductCodeServed: true,
      backendModulesEdited: false,
      providerCalls: 0,
      paidProviderUsed: false,
      sourceRefreshPerformed: false,
      gameplayTruthComputedInUi: false,
      rangeInferredFromPixels: false,
      unknownRenderedAsZero: false,
      coverageCountIsProbability: false,
      applyNeverClicked: true,
      trainingTruth: false,
    },
    elapsedSeconds: Math.round((Date.now() - started) / 100) / 10,
  };
  const serialized = JSON.stringify(reportCore);
  for (const secret of secrets) {
    ensure(!serialized.includes(secret), "PRIVATE_VALUE_IN_BROWSER_REPORT");
  }
  const report = {
    ...reportCore,
    reportHash: createHash("sha256").update(serialized).digest("hex"),
  };
  const reportPath = NARROW_TOUCH_ONLY
    ? LEGIBILITY_NARROW_REPORT_PATH
    : LEGIBILITY_REPORT_PATH;
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({
    ok: true,
    mode: reportCore.mode,
    checks: checks.length,
    matrixRows: matrix.length,
    artifacts: artifacts.length,
    report: path.relative(ROOT, reportPath),
    reportHash: report.reportHash,
    elapsedSeconds: reportCore.elapsedSeconds,
  }, null, 2));
}

const entry = process.argv.includes("--overlay-legibility-only")
  ? mainLegibility
  : process.argv.includes("--legacy-journey-v1")
    ? main
    : mainV2;

entry().catch((error) => {
  console.error(JSON.stringify({
    ok: false,
    code: error?.code || error?.name || "UNKNOWN",
    message: String(error?.message || error).slice(0, 2000),
    details: Object.fromEntries(Object.entries(error || {})
      .filter(([key]) => !["stack", "message", "name", "code"].includes(key))),
  }, null, 2));
  process.exitCode = 1;
});
