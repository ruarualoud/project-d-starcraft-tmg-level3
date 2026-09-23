#!/usr/bin/env node

/**
 * Ticket 25 / Slice 263 — real-browser battlefield token icon journey.
 *
 * Self-contained verifier (same architecture as the Slice 262 harness):
 *   1. exports the CURRENT worktree Expo Web bundle when any frontend source
 *      is newer than the existing export;
 *   2. creates a read-only demo room from the unchanged legacy sample-state
 *      adapter input, instantiated through the exact base-commit backend
 *      materialized via `git archive` (every loaded backend module is
 *      hash-asserted byte-identical to this worktree's copy). The only
 *      intentionally changed backend-tree files are the two frontend
 *      presentation-projection modules, which the served API never loads
 *      (they reach the browser through the exported frontend bundle);
 *   3. the fixture's initial state carries the real r35 defect shape: creep
 *      tumor `asset:1:creep_token_place:2` at world 16.148,6.228 in created
 *      by `player2-raptor`, plus a P1 shade, a P1 force field, an unknown
 *      future tokenKind without any owner, faction markers
 *      (reserve_deploy_beacon P2 / mass_recall P1) and a numbered mission
 *      objective. Fixture-state edits only — never rules;
 *   4. drives real Chromium on desktop (1500×1050) and narrow/touch
 *      (390×844), asserting user-visible icon glyphs, faction rings, rules
 *      footprint boundaries, ownership labels, the neutral unknown-token
 *      treatment, and that the Slice 262 threat UI still works end-to-end;
 *   5. writes a git-ignored machine-readable report plus PNG evidence set
 *      with sha256 hashes under
 *      build/ticket-25-slice-263-token-icons-browser-v1/.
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
const BUILD_TAG = process.env.TICKET25_263_BUILD_TAG || "";
const BUILD_ROOT = path.join(ROOT,
  `build/ticket-25-slice-263-token-icons-browser-v1${BUILD_TAG ? `-${BUILD_TAG}` : ""}`);
const EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
const REPORT_PATH = path.join(BUILD_ROOT, "browser-report.json");
const BASE_COMMIT = "3341e42";
const GENERATED_AT = "2026-09-23T00:00:00.000Z";
const ROOM_ID = "ticket25-slice263-token-icons";
const SCREENSHOT_EXPLANATIONS = {
  "01-desktop-token-overview.png": "桌面全景：四类 token 专属图标同屏——P2 菌毯瘤（紫色有机瘤+红色阵营环）、P1 幽影（青色灵能菱形+蓝色环）、P1 力场（蓝色六边屏障）、未知 token（中性灰色菱形+问号，不冒充友军）；规则底盘边界以白色虚线原样保留；部署信标（P2 红）与 mass recall（P1 蓝）marker 图标及 5 号任务目标圆盘可见。",
  "02-desktop-creep-zoom.png": "桌面放大 r35 缺陷位置（世界坐标 16.148,6.228）：修复前这里是与友军同色的青蓝圆环；修复后菌毯瘤为紫色有机图标 + P2 红色阵营环 + “CREEP TUMOR · P2” 名称标签，28mm 真实底盘以虚线边界单独呈现（图标尺寸与物理尺寸分离）。",
  "03-desktop-threat-still-works.png": "桌面：选中己方 Marine 后 Slice262 威胁 UI 依旧完整可用——Stationary fire 线框威胁环正常渲染，威胁图例与事实行在位，证明 token 图标改造没有回归威胁能力。",
  "04-narrow-token-overview.png": "窄屏 390px 触屏全景：战场完整留在首屏视口内，token 图标、阵营环与名称标签在移动布局下同样可辨识。",
  "05-narrow-creep-zoom.png": "窄屏放大 r35 菌毯瘤位置：小屏下图标、P2 阵营环与名称标签仍然清晰可读，未知 token 保持中性。",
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
// The slice's only intentional backend-tree changes: the browser-facing
// presentation projection and its type facade. The served Level3 API never
// imports them; they reach the browser through the exported frontend bundle.
const INTENTIONAL_PROJECTION_CHANGES = [
  "packages/client-domain/battlefield-presentation-v1.mjs",
  "packages/client-domain/battlefield-presentation-v1.d.mts",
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

const SIDE_STROKE = { player1: "#38bdf8", player2: "#ef4444" };
const NEUTRAL_STROKE = "#94a3b8";
const CREEP_ID = "asset:1:creep_token_place:2";
const SHADE_ID = "asset:1:shade_token_place:1";
const FORCE_FIELD_ID = "asset:1:force_field_place:1";
const UNKNOWN_TOKEN_ID = "asset:9:future_place:1";
const BEACON_ID = "asset:1:reserve_deploy_indicator:1";
const RECALL_ID = "marker:2:mass-recall:1";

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
  ).trim().split("\n").filter(Boolean)
    .filter((entry) => !INTENTIONAL_PROJECTION_CHANGES.includes(entry));
  ensure(drift.length === 0, "BACKEND_CONTRACT_DRIFT_IN_WORKTREE", { drift });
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
  const force = process.env.TICKET25_263_FORCE_EXPORT === "1";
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

function threatCircles(page) {
  return page.locator('circle[id^="battlefield-authoritative-threat-"]');
}

async function capture(page, name, artifacts) {
  const filename = path.join(EVIDENCE_ROOT, name);
  await page.screenshot({ path: filename, fullPage: false });
  artifacts.push(await artifactRecord(filename, SCREENSHOT_EXPLANATIONS[name]));
}

/**
 * Fixture-only initial-state edits (never rules): rename the on-field P2 Roach
 * to the r35 actor id, then lay the real r35 defect token plus one owned and
 * one ownerless token of each remaining production shape, faction markers and
 * a numbered mission objective.
 */
function applyTokenFixtureState(sampleState) {
  const roach = sampleState.pieces.find((piece) => (
    piece.sideKey === "player2" && /roach/iu.test(String(piece.name || ""))));
  ensure(roach, "FIXTURE_P2_ROACH_MISSING");
  roach.id = "player2-raptor";
  const marine = sampleState.pieces.find((piece) => (
    piece.sideKey === "player1" && /marine/iu.test(String(piece.name || ""))));
  ensure(marine, "FIXTURE_P1_MARINE_MISSING");
  sampleState.board.tokens = [{
    // The exact r35 defect object: world 16.148,6.228 in, Zerg home, owner P2.
    tokenId: CREEP_ID,
    tokenKind: "creep_tumor",
    coordinate: { x: 16.148, y: 6.228 },
    baseShape: "round",
    baseDiameterMm: 28,
    stayInPlay: false,
    createdByPieceId: "player2-raptor",
    createdRound: 2,
  }, {
    tokenId: SHADE_ID,
    tokenKind: "shade",
    coordinate: { x: 22, y: 24 },
    baseShape: "round",
    baseDiameterMm: 40,
    stayInPlay: false,
    createdByPieceId: marine.id,
    createdRound: 2,
  }, {
    tokenId: FORCE_FIELD_ID,
    tokenKind: "force_field",
    coordinate: { x: 30, y: 12 },
    baseShape: "round",
    baseDiameterMm: 80,
    stayInPlay: false,
    createdByPieceId: marine.id,
    createdRound: 2,
  }, {
    // Future/unknown tokenKind with no creator and no binding: must stay
    // visibly neutral instead of implying friendly ownership.
    tokenId: UNKNOWN_TOKEN_ID,
    tokenKind: "future_unknown_token",
    coordinate: { x: 40, y: 27 },
    baseShape: "round",
    baseDiameterMm: 32,
    stayInPlay: false,
  }];
  sampleState.board.markers = [{
    markerId: BEACON_ID,
    markerKind: "faction_indicator",
    markerRole: "reserve_deploy_beacon",
    coordinate: { x: 46, y: 10 },
    sideKey: "player2",
    stayInPlay: false,
  }, {
    markerId: RECALL_ID,
    markerKind: "faction_indicator",
    markerRole: "mass_recall",
    coordinate: { x: 12, y: 28 },
    sideKey: "player1",
    stayInPlay: false,
  }];
  sampleState.officialMissionMarkerPlacement = {
    missionMarkers: [{ number: 5, affinity: "neutral", xInches: 27, yInches: 18 }],
  };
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
  // projection renders real model bases. Fixture-state edits only.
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
  applyTokenFixtureState(sampleState);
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
    title: "Ticket 25 · Slice 263 · Token icon browser fixture",
    initialStateAuthority: {
      source: "server_factory",
      state: sampleState,
      dataVersion: data.version,
      receiptHash: hashStarcraftTmgContract({
        source: "ticket-25-slice-263-token-icons-browser-v1",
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
  // Seed the product's own local-preference record (language "en") so both
  // browser contexts render English copy for assertion stability.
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
    backendBase,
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

function iconGlyph(page, areaId, kind) {
  return page.locator(`[id="battlefield-token-glyph-${areaId}-${kind}"]`);
}

function factionRing(page, kind, areaId) {
  return page.locator(`[id="battlefield-${kind}-ring-${areaId}"]`);
}

async function assertStroke(locator, expected, code) {
  const stroke = await locator.getAttribute("stroke");
  ensure(stroke === expected, code, { stroke, expected });
}

async function zoomTowardLowerLeft(page) {
  // 200% zoom then pan so the r35 defect point (world 16.148,6.228 in) sits
  // near the view centre: at zoom 2 each ← step is 5.4 in and each ↓ step is
  // 3.6 in (sceneViewBox clamps the centre to ≥ half the visible span).
  await page.getByRole("button", { name: "+", exact: true }).click();
  await page.getByRole("button", { name: "+", exact: true }).click();
  await page.getByRole("button", { name: "←", exact: true }).click();
  await page.getByRole("button", { name: "←", exact: true }).click();
  await page.getByRole("button", { name: "↓", exact: true }).click();
  await page.getByRole("button", { name: "↓", exact: true }).click();
  await page.getByRole("button", { name: "↓", exact: true }).click();
  await page.waitForTimeout(350);
}

async function main() {
  const started = Date.now();
  const {
    backendRoot, backendBase, backendHead, parityModules, legacyAdapterHash,
    exportInfo, fixture, server, origin, recoveryUrl, seedPreferences, secrets,
  } = await setupFixture({ clean: true });

  const checks = [];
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

    // The r35 defect object: exact authoritative position and true 28mm rules
    // footprint boundary preserved beneath the icon.
    const creepFootprint = page.locator(`[id="battlefield-token-${CREEP_ID}"]`);
    await creepFootprint.waitFor({ state: "attached", timeout: 30_000 });
    ensure(Number(await creepFootprint.getAttribute("cx")) === 16_148
      && Number(await creepFootprint.getAttribute("cy")) === 6_228,
      "R35_CREEP_NOT_AT_AUTHORITATIVE_COORDINATE", {
        cx: await creepFootprint.getAttribute("cx"),
        cy: await creepFootprint.getAttribute("cy"),
      });
    const creepRx = Number(await creepFootprint.getAttribute("rx"));
    ensure(Number.isFinite(creepRx) && creepRx >= 540 && creepRx <= 565,
      "R35_CREEP_RULES_FOOTPRINT_NOT_TRUE_28MM", { rx: creepRx });
    checks.push({ id: "r35_creep_keeps_authoritative_position_and_28mm_boundary", passed: true });

    // Per-kind dedicated icon glyphs.
    for (const [areaId, kind] of [
      [CREEP_ID, "creep_tumor"],
      [SHADE_ID, "shade"],
      [FORCE_FIELD_ID, "force_field"],
      [UNKNOWN_TOKEN_ID, "unknown"],
    ]) {
      const glyph = iconGlyph(page, areaId, kind);
      await glyph.waitFor({ state: "attached", timeout: 30_000 });
    }
    checks.push({ id: "every_token_kind_has_dedicated_icon_glyph", passed: true });

    // Faction rings: P2 red for the Zerg creep tumor, P1 blue for shade and
    // force field, neutral slate for the ownerless unknown token (never a
    // friendly colour by default).
    await assertStroke(factionRing(page, "token", CREEP_ID),
      SIDE_STROKE.player2, "CREEP_RING_NOT_PLAYER2_FACTION");
    await assertStroke(factionRing(page, "token", SHADE_ID),
      SIDE_STROKE.player1, "SHADE_RING_NOT_PLAYER1_FACTION");
    await assertStroke(factionRing(page, "token", FORCE_FIELD_ID),
      SIDE_STROKE.player1, "FORCE_FIELD_RING_NOT_PLAYER1_FACTION");
    await assertStroke(factionRing(page, "token", UNKNOWN_TOKEN_ID),
      NEUTRAL_STROKE, "UNKNOWN_TOKEN_RING_NOT_NEUTRAL");
    checks.push({ id: "faction_rings_follow_authoritative_ownership", passed: true });

    // The old defect style must be gone: no token element may keep the
    // generic friendly-cyan treatment.
    ensure(await page.locator('[id^="battlefield-token-"][stroke="#22d3ee"]').count() === 0
      && await page.locator('[id^="battlefield-token-"][fill="#22d3ee33"]').count() === 0,
      "GENERIC_CYAN_TOKEN_STYLE_STILL_RENDERED");
    checks.push({ id: "generic_cyan_token_defect_style_removed", passed: true });

    // Visible ownership names (the accessible note): kind + side per token.
    const desktopBody = await bodyText(page);
    for (const label of [
      "CREEP TUMOR · P2",
      "SHADE · P1",
      "FORCE FIELD · P1",
      "TOKEN · ?",
    ]) {
      ensure(desktopBody.includes(label), "TOKEN_OWNERSHIP_LABEL_MISSING", { label });
    }
    checks.push({ id: "token_ownership_labels_visible", passed: true });

    // Faction markers: beacon P2, mass recall P1, numbered mission objective.
    await assertStroke(factionRing(page, "marker", BEACON_ID),
      SIDE_STROKE.player2, "BEACON_RING_NOT_PLAYER2_FACTION");
    await assertStroke(factionRing(page, "marker", RECALL_ID),
      SIDE_STROKE.player1, "RECALL_RING_NOT_PLAYER1_FACTION");
    ensure(desktopBody.includes("DEPLOY BEACON · P2"), "BEACON_LABEL_MISSING");
    ensure(desktopBody.includes("MASS RECALL · P1"), "RECALL_LABEL_MISSING");
    ensure(desktopBody.includes("OBJECTIVE 5"), "MISSION_OBJECTIVE_LABEL_MISSING");
    checks.push({ id: "marker_icons_and_objective_label_visible", passed: true });

    await capture(page, "01-desktop-token-overview.png", artifacts);

    // Zoom into the r35 defect region for the legible close-up. The board
    // pane sits in an inner scroll container and extends below the viewport
    // fold at 200% zoom, so scroll it to the top of the viewport first.
    await zoomTowardLowerLeft(page);
    await page.locator('[aria-label^="Battlefield;"]').first()
      .evaluate((node) => node.scrollIntoView({ block: "start" }));
    await page.waitForTimeout(250);
    await capture(page, "02-desktop-creep-zoom.png", artifacts);
    checks.push({ id: "desktop_creep_closeup_captured", passed: true });
    await page.getByRole("button", { name: "Fit", exact: true }).click();
    await page.waitForTimeout(350);

    // Slice 262 threat UI must keep working end-to-end after the token change.
    // v2 interaction (unchanged product contract): select a unit, open the
    // Threat read panel, flip the master display toggle — the envelope then
    // arms stationary fire BY DEFAULT (tapping the chip would toggle it off).
    ensure(await threatCircles(page).count() === 0, "THREAT_NOT_OFF_BY_DEFAULT");
    await page.getByRole("button", { name: /^Marine( \d+)? · player1/u }).first().click();
    await page.getByRole("button", { name: "Threat", exact: true }).click();
    await waitBody(page, "Coverage dependencies", 120_000);
    await page.getByRole("button", { name: "Show threat", exact: true }).click();
    const modeStrip = page.getByRole("tablist", { name: "Threat layer modes" });
    await modeStrip.waitFor({ state: "visible", timeout: 30_000 });
    await waitBody(page, "Threat layer: Stationary fire", 30_000);
    ensure(await threatCircles(page).count() > 0, "STATIONARY_REGIONS_NOT_RENDERED");
    await capture(page, "03-desktop-threat-still-works.png", artifacts);
    checks.push({ id: "slice262_threat_ui_still_works", passed: true });
    await page.getByRole("button", { name: "Hide threat", exact: true }).click();
    ensure(await threatCircles(page).count() === 0, "HIDE_THREAT_FAILED");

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

    const narrowBoard = narrowPage.locator('[aria-label^="Battlefield;"]').first();
    const narrowBoardBox = await narrowBoard.boundingBox();
    ensure(narrowBoardBox && narrowBoardBox.y >= 0
      && narrowBoardBox.y + narrowBoardBox.height <= 844
      && narrowBoardBox.height >= 240,
      "NARROW_BATTLEFIELD_NOT_FIRST_VIEWPORT_FOCUS", { box: narrowBoardBox });

    await iconGlyph(narrowPage, CREEP_ID, "creep_tumor")
      .waitFor({ state: "attached", timeout: 30_000 });
    await assertStroke(factionRing(narrowPage, "token", CREEP_ID),
      SIDE_STROKE.player2, "NARROW_CREEP_RING_NOT_PLAYER2_FACTION");
    await assertStroke(factionRing(narrowPage, "token", UNKNOWN_TOKEN_ID),
      NEUTRAL_STROKE, "NARROW_UNKNOWN_TOKEN_RING_NOT_NEUTRAL");
    const narrowBody = await bodyText(narrowPage);
    ensure(narrowBody.includes("CREEP TUMOR · P2"), "NARROW_CREEP_LABEL_MISSING");
    checks.push({ id: "narrow_token_icons_and_faction_visible", passed: true });
    await capture(narrowPage, "04-narrow-token-overview.png", artifacts);

    await zoomTowardLowerLeft(narrowPage);
    await narrowPage.locator('[aria-label^="Battlefield;"]').first()
      .evaluate((node) => node.scrollIntoView({ block: "start" }));
    await narrowPage.waitForTimeout(250);
    await capture(narrowPage, "05-narrow-creep-zoom.png", artifacts);
    checks.push({ id: "narrow_creep_closeup_captured", passed: true });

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

  const intentionalChanges = [];
  for (const relative of INTENTIONAL_PROJECTION_CHANGES) {
    const worktreeFile = path.join(ROOT, relative);
    intentionalChanges.push({
      path: relative,
      worktreeSha256: existsSync(worktreeFile) ? await sha256File(worktreeFile) : null,
      servedApiImportsIt: false,
    });
  }
  const reportCore = {
    schemaVersion: "starcraft_tmg_ticket_25_slice_263_browser_report_v1",
    generatedAt: GENERATED_AT,
    ticket: 25,
    slice: 263,
    subSlice: "token-icons",
    status: "passed",
    assertionsPassed: checks.length,
    checks,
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
      fixture: "legacy sample-state demo room plus fixture-only token/marker rows in the r35 defect shape (P2 creep tumor at 16.148,6.228 in, P1 shade, P1 force field, ownerless unknown tokenKind, P2 deploy beacon, P1 mass recall, numbered mission objective); no hosted bot, no Provider",
      backendInstantiation: "exact base-commit backend extracted via git archive into the git-ignored build dir; every loaded module hash-asserted byte-identical to this worktree's copy; the only intentional backend-tree changes are the two frontend presentation-projection files that the served API never imports",
      backendBase: path.relative(ROOT, backendBase),
      intentionalProjectionChanges: intentionalChanges,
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
      ownershipInventedWhenUnknown: false,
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

main().catch((error) => {
  console.error(JSON.stringify({
    ok: false,
    code: error.code || error.message,
    checksPassed: error.checksPassed || [],
    browserErrors: error.browserErrors || [],
    failureBodyExcerpt: error.failureBodyExcerpt || null,
  }, null, 2));
  process.exit(1);
});
