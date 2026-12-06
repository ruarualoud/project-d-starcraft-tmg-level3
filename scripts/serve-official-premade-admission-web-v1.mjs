#!/usr/bin/env node

// Restore an admitted map Room through the original product ports. No room
// factory, replacement genesis, Provider, or parallel rules implementation.
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFile, realpath, stat, writeFile } from "node:fs/promises";
import { createStarcraftTmgLevel3HttpAdapter,
  STARCRAFT_TMG_LEVEL3_API_PREFIX, STARCRAFT_TMG_LEVEL3_MAX_BODY_BYTES } from
  "../packages/http-adapter/handler-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createStarcraftTmgRefereeCrypto } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createStarcraftTmgAuthoritativeEngine } from
  "../packages/authoritative-engine/transition-v1.mjs";
import { createStarcraftTmgRoomRuntime } from
  "../packages/room-runtime/in-memory-room-v1.mjs";
import { createOfficialCurrentProductMatchRuntimeV1 } from
  "../packages/product-composition/official-current-product-match-runtime-v1.mjs";
import { createOfficialProductRoomSetupPortV1 } from
  "../packages/product-composition/official-product-room-setup-port-v1.mjs";
import { createOfficialCompetitiveMapConfiguratorV1 } from
  "../packages/product-composition/official-competitive-map-configurator-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ADMISSIONS = path.join(ROOT,
  "build/ticket-24-official-premade-map-source-review-20261006-v1/admissions");
const DEFAULT_WEB_ROOT = path.join(ROOT, "apps/starcraft-tmg-expo/dist");
const DOCUMENTS = new Map([
  ["/", "index.html"], ["/index.html", "index.html"],
  ...["army", "match", "tools", "settings"].flatMap(name => [
    [`/${name}`, `${name}.html`], [`/(tabs)/${name}`, `(tabs)/${name}.html`],
  ]),
  ["/(tabs)", "(tabs)/index.html"],
]);
const MIME = new Map([
  [".html", "text/html; charset=utf-8"], [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"], [".json", "application/json; charset=utf-8"],
  [".png", "image/png"], [".jpg", "image/jpeg"], [".jpeg", "image/jpeg"],
  [".svg", "image/svg+xml"], [".webp", "image/webp"], [".gif", "image/gif"],
  [".mp3", "audio/mpeg"], [".wav", "audio/wav"], [".ogg", "audio/ogg"],
  [".woff", "font/woff"], [".woff2", "font/woff2"], [".ttf", "font/ttf"],
]);
const argument = name => process.argv.find(value => value.startsWith(`--${name}=`))
  ?.slice(name.length + 3);
const inside = (root, target) => target === root || target.startsWith(`${root}${path.sep}`);
const json = (response, status, body) => {
  const bytes = Buffer.from(JSON.stringify(body));
  response.writeHead(status, {
    "cache-control": "private, no-store", "content-type": "application/json; charset=utf-8",
    "content-length": String(bytes.length), "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
  });
  response.end(bytes);
};

async function readBody(request) {
  const chunks = [];
  let bodyBytes = 0;
  for await (const chunk of request) {
    bodyBytes += chunk.length;
    if (bodyBytes > STARCRAFT_TMG_LEVEL3_MAX_BODY_BYTES) {
      throw Object.assign(new Error("PAYLOAD_TOO_LARGE"), { status: 413 });
    }
    chunks.push(chunk);
  }
  const rawBody = Buffer.concat(chunks);
  try {
    return { rawBody, bodyBytes, body: rawBody.length ? JSON.parse(rawBody) : {} };
  } catch {
    throw Object.assign(new Error("JSON_BODY_INVALID"), { status: 400 });
  }
}

async function main() {
  const requestedDirectory = argument("admission-directory");
  if (!requestedDirectory) throw new Error("ADMISSION_DIRECTORY_REQUIRED");
  const directory = await realpath(path.resolve(requestedDirectory));
  if (!inside(await realpath(ADMISSIONS), directory) || directory === await realpath(ADMISSIONS)) {
    throw new Error("ADMISSION_DIRECTORY_OUTSIDE_APPROVED_ROOT");
  }
  const evidenceRoot = argument("evidence-root") ? path.resolve(argument("evidence-root")) : ROOT;
  const checkpoint = JSON.parse(await readFile(path.join(directory, "live-recovery.json"), "utf8"));
  const roomId = checkpoint.summary?.roomId;
  if (typeof roomId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/u.test(roomId)) {
    throw new Error("ADMISSION_ROOM_ID_REQUIRED");
  }
  // Never print these fields or include credentials in URLs or public evidence.
  const privateState = JSON.parse(await readFile(path.join(directory, "worker-private.json"), "utf8"));
  const store = createSqliteStarcraftTmgRoomStore({ filename: path.join(directory, "room.sqlite"),
    privatePayloadCodec: createStarcraftTmgPrivatePayloadCodec({
      key: privateState.encryptionKey, trustLevel: "development_persistent",
    }) });
  let server;
  try {
    const before = await store.loadRoom(roomId);
    const genesis = (await store.loadReplayBundle(roomId))?.initialEnvelope;
    if (!before || !genesis || genesis.roomId !== roomId) throw new Error("SAVED_ADMISSION_REQUIRED");
    // A recovery document is a locator/cache, not an authority gate. Actual
    // RoomStore state and saved frozen dependencies remain authoritative.
    const recoveryCheckpointMatches = before.stateRevision === checkpoint.summary.revision
      && before.envelope.stateHash === checkpoint.summary.stateHash
      && before.envelope.matchBindingHash === checkpoint.summary.bindingHash;
    const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: evidenceRoot });
    const refereeCrypto = createStarcraftTmgRefereeCrypto({
      privateKey: privateState.privateKey, publicKey: privateState.publicKey,
      hmacSecret: privateState.hmacSecret, trustLevel: "development_persistent",
    });
    const fallback = createStarcraftTmgRoomRuntime({ roomStore: store,
      authorityEngine: createStarcraftTmgAuthoritativeEngine({ refereeCrypto,
        rulesRuntime: createOfficialCurrentProductMatchRuntimeV1({ dataset: source.dataset, state: genesis.state }) }) });
    const setup = createOfficialProductRoomSetupPortV1({ ...source, refereeCrypto,
      existingRoomRuntime: fallback, existingRoomId: "map-admission-unused-fallback" });
    // resolve() restores the original frozen genesis/dependencies, not a new
    // initial-state recipe. The ordinary HTTP Adapter owns every action.
    const read = await setup.roomRuntime.readRoom({ roomId });
    if (!read.ok) throw new Error(`ADMISSION_RESTORE_FAILED:${read.reason}`);
    const after = await store.loadRoom(roomId);
    if (after.envelope.matchBindingHash !== before.envelope.matchBindingHash) {
      throw new Error("IMMUTABLE_ROOM_BINDING_CHANGED");
    }
    // Another authorized client may advance the Room during these reads.
    const stateChangedDuringBootstrap = after.stateRevision !== before.stateRevision
      || after.envelope.stateHash !== before.envelope.stateHash;
    const adapter = createStarcraftTmgLevel3HttpAdapter({ roomSetupPort: setup,
      mapConfigurationPort: createOfficialCompetitiveMapConfiguratorV1(), assetRoot: ROOT });
    const requestedWebRoot = path.resolve(argument("web-root") || DEFAULT_WEB_ROOT);
    if (requestedWebRoot !== DEFAULT_WEB_ROOT
      && !requestedWebRoot.startsWith(`${path.join(ROOT, "build")}${path.sep}`)) {
      throw new Error("ADMISSION_WEB_ROOT_OUTSIDE_WORKSPACE_EXPORTS");
    }
    const realWebRoot = await realpath(requestedWebRoot);
    if (!inside(await realpath(ROOT), realWebRoot)) {
      throw new Error("ADMISSION_WEB_ROOT_SYMLINK_OUTSIDE_WORKSPACE");
    }
    await stat(path.join(realWebRoot, "room/[roomId].html"));

    async function staticFile(response, pathname) {
      const clientAsset = pathname.startsWith("/assets/client/");
      const base = clientAsset ? path.join(ROOT, "assets/client") : realWebRoot;
      const relative = clientAsset ? pathname.slice("/assets/client/".length)
        : /^\/room\/[^/]+$/u.test(pathname) ? "room/[roomId].html"
          : DOCUMENTS.get(pathname) || pathname.replace(/^\/+/, "");
      const candidate = path.resolve(base, relative);
      if (!inside(base, candidate) || relative.split("/").some(part => part.startsWith("."))) return false;
      try {
        if (!inside(await realpath(base), await realpath(candidate))
          || !(await stat(candidate)).isFile()) return false;
        const bytes = await readFile(candidate);
        response.writeHead(200, { "content-type": MIME.get(path.extname(candidate)) || "application/octet-stream",
          "content-length": String(bytes.length), "cache-control": "no-store",
          "referrer-policy": "no-referrer", "x-content-type-options": "nosniff" });
        response.end(bytes);
        return true;
      } catch (error) {
        if (["ENOENT", "ENOTDIR"].includes(error.code)) return false;
        throw error;
      }
    }

    server = http.createServer(async (request, response) => {
      const started = Date.now();
      let pathname = "";
      response.once("finish", () => process.stdout.write(`${JSON.stringify({ kind: "request",
        method: request.method, pathname, status: response.statusCode,
        milliseconds: Date.now() - started })}\n`));
      try {
        const url = new URL(request.url, "http://127.0.0.1");
        pathname = url.pathname;
        if (pathname === "/__map-admission/manifest" && request.method === "GET") {
          const current = await store.loadRoom(roomId);
          const state = current.envelope.state;
          json(response, 200, { schema: "starcraft_tmg_official_map_admission_web_manifest_v1",
            roomId, stateRevision: current.stateRevision, stateHash: current.envelope.stateHash,
            matchBindingHash: current.envelope.matchBindingHash,
            round: state.round, phase: state.phase, stage: state.stage,
            terrainCells: state.board.terrain.length,
            terrainGroups: new Set(state.board.terrain.map(row => row.terrainGroupId)).size,
            resumedFromSameDatabase: true, providerCalls: 0, costCny: 0,
            browserVerified: false, formalMapAcceptanceComplete: false, trainingTruth: false });
          return;
        }
        if (pathname.startsWith(STARCRAFT_TMG_LEVEL3_API_PREFIX)) {
          const endpoint = pathname.slice(STARCRAFT_TMG_LEVEL3_API_PREFIX.length);
          const target = endpoint.match(/^\/rooms\/([^/]+)/u)?.[1];
          if ((target && decodeURIComponent(target) !== roomId)
            || (endpoint === "/rooms" && request.method === "POST")) {
            json(response, 409, { result: { ok: false, reason: "ADMISSION_HOST_RESUMES_EXISTING_ROOM_ONLY" } });
            return;
          }
          const result = await adapter.handle({ method: request.method, pathname,
            query: url.searchParams, headers: request.headers, ...await readBody(request) });
          if (result.binary) {
            response.writeHead(result.status, result.headers);
            response.end(result.body);
          } else json(response, result.status, result.response);
          return;
        }
        if (request.method === "GET" && await staticFile(response, pathname)) return;
        json(response, 404, { ok: false, reason: "NOT_FOUND" });
      } catch (error) {
        json(response, error.status || 500, { ok: false, reason: error.status ? error.message : "ADMISSION_REQUEST_FAILED" });
      }
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const ready = { schema: "starcraft_tmg_official_map_admission_web_entry_v1",
      kind: "ready", origin, url: `${origin}/room/${encodeURIComponent(roomId)}`,
      webRoot: requestedWebRoot,
      roomId, stateRevision: after.stateRevision, stateHash: after.envelope.stateHash,
      matchBindingHash: after.envelope.matchBindingHash,
      resumedFromSameDatabase: true, stateChangedDuringBootstrap, recoveryCheckpointMatches,
      warnings: recoveryCheckpointMatches ? [] : ["RECOVERY_DOCUMENT_LAGS_ROOMSTORE"],
      sourceRefreshPerformed: false, providerCalls: 0, costCny: 0,
      browserVerified: false, formalMapAcceptanceComplete: false, trainingTruth: false };
    await writeFile(path.join(directory, "web-host-ready.json"), `${JSON.stringify(ready, null, 2)}\n`);
    process.stdout.write(`${JSON.stringify(ready)}\n`);
    let closing = false;
    const close = () => {
      if (closing) return;
      closing = true;
      server.close(() => { store.close(); process.exit(0); });
    };
    process.once("SIGINT", close);
    process.once("SIGTERM", close);
  } catch (error) {
    server?.close();
    store.close();
    throw error;
  }
}

main().catch(error => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exitCode = 1;
});
