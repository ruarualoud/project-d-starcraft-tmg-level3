import {
  assertStarcraftTmgAuthoritativeTransportPort,
  StarcraftTmgClientTransportError,
} from "./authoritative-transport-adapters-v1.mjs";
import { assertStarcraftTmgLifecyclePort } from "./lifecycle-adapters-v1.mjs";
import { assertStarcraftTmgProjectionStorePort } from "./projection-store-adapters-v1.mjs";
import { canonicalStarcraftTmgClientJson, hashStarcraftTmgClientContract } from "./portable-contract-hash-v1.mjs";
import {matchesStarcraftTmgParameterizedPreviewActionV1} from './staged-ranged-preview-v1.mjs';
import {
  isExactStarcraftTmgViewerStateShapeV3,
  REQUIRED_PUBLIC_MATCH_BINDING_FIELDS,
  OPTIONAL_PUBLIC_MATCH_BINDING_FIELDS,
  STARCRAFT_TMG_VIEWER_PROJECTION_V3_TOP_LEVEL_KEYS,
} from "./viewer-projection-v3.mjs";
import { assertStarcraftTmgClientCharacterProjectionV2 } from
  "./character-presentation-projection-v2.mjs";
import { assertStarcraftTmgSourceProjectionPort } from
  "./source-projection-adapters-v1.mjs";
import {
  assertStarcraftTmgClientSourceLocalizationProjectionV1,
  classifyStarcraftTmgSourceRoomBindingV1,
  starcraftTmgClientSourceLocalizationCacheKeyV1,
} from "./source-localization-projection-v1.mjs";
import { projectStarcraftTmgValidatedReceiptCuesV1 } from
  "./presentation-cues-v1.mjs";
import { isStarcraftTmgBattleWorkbenchSnapshotV1 } from
  "./battle-workbench-v1.mjs";

export const STARCRAFT_TMG_CLIENT_DOMAIN_VERSION = "starcraft_tmg_client_domain_v1";
export const STARCRAFT_TMG_CLIENT_CHARACTER_EXTENSION_VERSION =
  "starcraft_tmg_client_domain_v1.character_presentation_v2";
export const STARCRAFT_TMG_CLIENT_SOURCE_EXTENSION_VERSION =
  "starcraft_tmg_client_domain_v1.source_localization_v1";
export const STARCRAFT_TMG_CLIENT_CHARACTER_SOURCE_EXTENSION_VERSION =
  "starcraft_tmg_client_domain_v1.character_presentation_v2.source_localization_v1";
export const STARCRAFT_TMG_CLIENT_DOMAIN_INTERFACE = Object.freeze([
  "bootstrap",
  "read",
  "dispatch",
  "subscribe",
]);

// The role-Agent extension deliberately preserves the four-operation Client
// Domain interface. Its one privileged handoff is kept out of the returned
// object and is reachable only by module identity. The Room Runtime still
// authenticates the opaque Preview token and owns Confirm/Apply authority.
// Only expose the already-public, frozen body for a view produced here.
// External client adapters keep their existing defensive copy semantics.
const VIEW_BODIES = new WeakMap();
export function readPublishedClientViewBodyV1(view) {
  return VIEW_BODIES.get(view);
}

const ROLE_AGENT_PREVIEW_INGRESS = new WeakMap();
const ROLE_AGENT_PREVIEW_KEYS = Object.freeze([
  "schemaVersion", "previewId", "previewToken", "previewContentHash",
  "roomId", "matchBindingHash", "expectedStateRevision", "preStateHash",
  "legalSpaceHash", "candidateId", "candidateHash", "proposal",
  "proposalHash", "action", "result", "confirmationPolicy",
  "confirmationRequired", "confirmationOwner", "modelMayConfirm",
  "modelMayApply", "trainingTruth", "previewProjectionHash",
]);

export function confirmStarcraftTmgTrustedRoleAgentPreviewV1(
  clientDomain,
  input = {},
) {
  const ingress = ROLE_AGENT_PREVIEW_INGRESS.get(clientDomain);
  if (!ingress) {
    throw new TypeError("Client Domain does not expose the trusted role-Agent Preview ingress");
  }
  return ingress(input);
}

export const STARCRAFT_TMG_COMPANION_PRODUCT_CLIENT_VERSION =
  "starcraft_tmg_companion_product_client_v1";
export const STARCRAFT_TMG_COMPANION_PRODUCT_API_PREFIX =
  "/starcraft-tmg-level3/companion/api/v1";
export const STARCRAFT_TMG_COMPANION_PRODUCT_HTTP_VERSION =
  "starcraft_tmg_companion_product_http_v1";

const COMPANION_PRODUCT_OPERATIONS = new Set([
  "status",
  "catalogue",
  "open_or_resume",
  "read_active",
  "read",
  "send",
  "continue",
  "checkpoint",
  "resume",
  "close",
  // Slice 266d: Tavern-equivalent companion contracts.
  "persona_read",
  "persona_put",
  "persona_rollback",
  "audit_export",
  "audit_verify",
  "audit_replay_candidate",
  "permission_surfaces",
  "package_export",
  "package_import",
  "standard_card_export",
  "standard_card_import",
  "standard_book_export",
  "standard_book_import",
  // Slice 266e: package-to-backend promotion (durable seal + hash pins).
  "package_promote",
  "package_promotions",
  "conversation_restore",
  "worldbook_read",
  "worldbook_register",
  "worldbook_export",
  "worldbook_import",
  "memory_read",
  "memory_summary_write",
  "memory_summary_rollback",
  "memory_episodic_add",
  "memory_relationship_event",
  "branches_list",
  "branch_open",
  "branch_reroll",
  "branch_edit_submit",
  "branch_accept",
  "branch_discard",
  "authors_note_read",
  "authors_note_put",
  "conversation_export",
]);
const COMPANION_PRODUCT_CONVERSATION_ID = /^[A-Za-z0-9._:-]{1,160}$/u;
// The companion product extension deliberately preserves the four-operation
// Client Domain interface. Its one privileged handoff — attaching the bound
// seat credential to a companion product request — is kept out of the
// returned object and is reachable only by module identity, exactly like the
// role-Agent Preview ingress above. The seat token is passed in memory to the
// caller-supplied transport, is never persisted by the Client Domain, and is
// scrubbed from every error surface through the shared credential registry.
const COMPANION_PRODUCT_INGRESS = new WeakMap();
const HOSTED_PHYSICAL_INGRESS = new WeakMap();
const CLIENT_LIFECYCLE_ATTACHMENT = new WeakMap();

// A role wrapper inherits only the ports of the domain it actually wraps.
export function bindStarcraftTmgClientDomainPortsV1(wrapper, domain) {
  const companion = COMPANION_PRODUCT_INGRESS.get(domain);
  if (companion) COMPANION_PRODUCT_INGRESS.set(wrapper, companion);
  const seat = HOSTED_PHYSICAL_INGRESS.get(domain);
  if (seat) HOSTED_PHYSICAL_INGRESS.set(wrapper, seat);
}

export function setStarcraftTmgClientLifecycleAttachedV1(domain, attached) {
  CLIENT_LIFECYCLE_ATTACHMENT.get(domain)?.(attached);
}

// Browser persistence belongs to the product server's scoped HttpOnly cookie.
// The provider sees only a tab locator and the normal scrubbed bootstrap result.
export function createStarcraftTmgBrowserRoomResumeClientV1({ clientDomain, bootstrap, fetchImpl = globalThis.fetch }) {
  const path = (roomId, tabId) => `/starcraft-tmg-level3/product/v1/rooms/${encodeURIComponent(roomId)}/web-seat/${encodeURIComponent(tabId)}`;
  const request = (roomId, tabId, seatToken) => fetchImpl(path(roomId, tabId), {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "x-starcraft-web-seat": "1", ...(seatToken ? { authorization: `Bearer ${seatToken}` } : {}) },
    signal: AbortSignal.timeout(15_000),
  });
  async function remember(roomId, tabId) {
    const invoke = HOSTED_PHYSICAL_INGRESS.get(clientDomain);
    return invoke?.(async (binding) => ({
      ok: binding.roomId === roomId && (await request(roomId, tabId, binding.seatToken)).ok,
    }));
  }
  async function resume(roomId, tabId, surface, locale, isCurrent) {
    try {
      const response = await request(roomId, tabId);
      if (response.status >= 500 || response.status === 429) return { retry: true };
      if (!response.ok) return { retry: false };
      const { ok, seatToken } = await response.json();
      if (ok !== true || !ACCESS_TOKEN_PATTERN.test(seatToken) || !isCurrent()) return { retry: false };
      return {
        retry: false,
        result: await bootstrap({ route: { roomId }, principal: { seatToken }, surface, locale }),
      };
    } catch {
      return { retry: true };
    }
  }
  return Object.freeze({ remember, resume });
}

// Only this narrow facade may attach the current seat credential to a physical
// operation. Components never receive or persist the credential.
export function createStarcraftTmgHostedPhysicalClientV1({ clientDomain, baseUrl = '', fetchImpl = globalThis.fetch }) {
  return Object.freeze({ async operate(taskId, operation, reason = '') {
    if (!['delegate', 'complete', 'dispute'].includes(operation)
      || !/^[A-Za-z0-9_-]+$/u.test(taskId)) return { ok: false, reason: 'PHYSICAL_OPERATION_INVALID' };
    const invoke = HOSTED_PHYSICAL_INGRESS.get(clientDomain);
    if (!invoke) return { ok: false, reason: 'CLIENT_DOMAIN_NOT_MOUNTED' };
    return invoke(async ({ roomId, seatToken }) => {
      const response = await fetchImpl(`${baseUrl}/starcraft-tmg-level3/bot/api/v1/rooms/${encodeURIComponent(roomId)}/physical-tasks/${encodeURIComponent(taskId)}/${operation}`, {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${seatToken}` },
        body: JSON.stringify(operation === 'dispute' ? { reason } : {}),
      });
      const body = await response.json();
      return body.result || { ok: false, reason: body.reason || 'PHYSICAL_OPERATION_FAILED' };
    });
  } });
}
export function createStarcraftTmgLearningProductClientV1({clientDomain,baseUrl='',fetchImpl=globalThis.fetch}) {
  return Object.freeze({async request(method,suffix='',body) {
    const parts=suffix.split('/');
    if(!['GET','POST'].includes(method)||parts.length>2||!/^[A-Za-z0-9%._~:-]*$/.test(parts[0])
      ||(parts.length===2&&!['step','run','pause','resume','rollback'].includes(parts[1])))
      return {ok:false,reason:'LEARNING_OPERATION_INVALID'};
    const invoke=HOSTED_PHYSICAL_INGRESS.get(clientDomain);
    if(!invoke)return {ok:false,reason:'CLIENT_DOMAIN_NOT_MOUNTED'};
    return invoke(async({roomId,seatToken})=>{
      const url=baseUrl+'/starcraft-tmg-level3/product/v1/learning'+(suffix?'/'+suffix:'')+'?roomId='+encodeURIComponent(roomId);
      const response=await fetchImpl(url,{method,headers:{'content-type':'application/json',authorization:'Bearer '+seatToken},
        ...(method==='POST'?{body:JSON.stringify(body||{})}:{})});
      return response.json();
    });
  }});
}

export function createStarcraftTmgProductRoomKeyClientV1({clientDomain,baseUrl='',fetchImpl=globalThis.fetch}) {
  async function request(method,apiKey,remember=false,providerType) {
    const invoke=HOSTED_PHYSICAL_INGRESS.get(clientDomain);
    if(!invoke)return {ok:false,reason:'CLIENT_DOMAIN_NOT_MOUNTED'};
    return invoke(async({roomId,seatToken})=>{
      const result=await fetchImpl(`${baseUrl}/starcraft-tmg-level3/product/v1/rooms/${encodeURIComponent(roomId)}/provider-key`,{
        method,headers:{'content-type':'application/json',authorization:`Bearer ${seatToken}`},
        ...(method==='POST'?{body:JSON.stringify({apiKey,...(remember?{remember:true}:{})})}:{})});
      return result.json();
    });
  }
  return Object.freeze({read:()=>request('GET'),selectProvider:providerType=>request('POST',undefined,false,providerType),
    replace:(apiKey,{remember=false,providerType}={})=>request('POST',apiKey,remember,providerType),revoke:({providerType}={})=>request('DELETE',undefined,false,providerType)});
}
export class StarcraftTmgCompanionProductTransportError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "StarcraftTmgCompanionProductTransportError";
    this.code = code;
    this.details = details;
  }
}

export function assertStarcraftTmgCompanionProductTransportPort(port) {
  if (!port || typeof port.execute !== "function") {
    throw new TypeError("CompanionProductTransportPort.execute is required");
  }
  return port;
}

export function dispatchStarcraftTmgTrustedCompanionProductV1(
  clientDomain,
  input = {},
) {
  const ingress = COMPANION_PRODUCT_INGRESS.get(clientDomain);
  if (!ingress) {
    throw new TypeError("Client Domain does not expose the trusted companion product ingress");
  }
  return ingress(input);
}

function companionProductEndpoint(request) {
  const roomQuery = `roomId=${encodeURIComponent(request.roomId)}`;
  const conversation = request.conversationId
    ? `conversations/${encodeURIComponent(request.conversationId)}`
    : null;
  const body = { roomId: request.roomId, ...request.payload };
  const branch = request.payload?.branchId !== undefined
    ? `${conversation}/branches/${encodeURIComponent(String(request.payload.branchId))}`
    : null;
  return {
    status: { method: "GET", path: `status?${roomQuery}` },
    catalogue: { method: "GET", path: `catalogue?${roomQuery}` },
    open_or_resume: {
      method: "POST",
      path: "conversations",
      body,
    },
    read_active: { method: "GET", path: `conversations/active?${roomQuery}` },
    read: { method: "GET", path: `${conversation}?${roomQuery}` },
    send: {
      method: "POST",
      path: `${conversation}/turns`,
      body,
    },
    continue: {
      method: "POST",
      path: `${conversation}/continue`,
      body: { roomId: request.roomId },
    },
    checkpoint: {
      method: "POST",
      path: `${conversation}/checkpoint`,
      body,
    },
    resume: {
      method: "POST",
      path: `${conversation}/resume`,
      body,
    },
    close: {
      method: "POST",
      path: `${conversation}/close`,
      body: { roomId: request.roomId },
    },
    // ── Slice 266d ──
    persona_read: { method: "GET", path: `persona?${roomQuery}` },
    persona_put: { method: "PUT", path: "persona", body },
    persona_rollback: { method: "POST", path: "persona/rollback", body },
    audit_export: { method: "GET", path: `audit/export?${roomQuery}` },
    audit_verify: { method: "GET", path: `audit/verify?${roomQuery}` },
    audit_replay_candidate: { method: "POST", path: "audit/replay-candidate", body },
    permission_surfaces: { method: "GET", path: `permissions/surfaces?${roomQuery}` },
    package_export: {
      method: "GET",
      path: `packages/${encodeURIComponent(String(request.packageId || ""))}/export?${roomQuery}`,
    },
    package_import: { method: "POST", path: "packages/import", body },
    standard_card_export:{method:'GET',path:`${conversation}/standard-card?${roomQuery}&packageId=${encodeURIComponent(request.payload?.packageId||'')}&format=${encodeURIComponent(request.payload?.format||'json')}`},
    standard_card_import:{method:'PUT',path:`${conversation}/standard-card`,body},
    standard_book_export:{method:'GET',path:`${conversation}/standard-card/worldbook?${roomQuery}&packageId=${encodeURIComponent(request.payload?.packageId||'')}`},
    standard_book_import:{method:'PUT',path:`${conversation}/standard-card/worldbook`,body},
    // ── Slice 266e ──
    package_promote: { method: "POST", path: "packages/promote", body },
    package_promotions: { method: "GET", path: `packages/promotions?${roomQuery}` },
    conversation_restore: { method: "POST", path: "conversations/restore", body },
    worldbook_read: { method: "GET", path: `${conversation}/worldbook?${roomQuery}` },
    worldbook_register: { method: "POST", path: `${conversation}/worldbook`, body },
    worldbook_export: { method: "GET", path: `${conversation}/worldbook/export?${roomQuery}` },
    worldbook_import: { method: "POST", path: `${conversation}/worldbook/import`, body },
    memory_read: { method: "GET", path: `${conversation}/memory?${roomQuery}` },
    memory_summary_write: { method: "POST", path: `${conversation}/memory/summary`, body },
    memory_summary_rollback: {
      method: "POST",
      path: `${conversation}/memory/summary/rollback`,
      body,
    },
    memory_episodic_add: { method: "POST", path: `${conversation}/memory/episodic`, body },
    memory_relationship_event: { method: "POST", path: `${conversation}/memory/relationship`, body },
    branches_list: { method: "GET", path: `${conversation}/branches?${roomQuery}` },
    branch_open: { method: "POST", path: `${conversation}/branches`, body },
    branch_reroll: { method: "POST", path: `${branch}/reroll`, body: { roomId: request.roomId } },
    branch_edit_submit: { method: "POST", path: `${branch}/entries`, body },
    branch_accept: { method: "POST", path: `${branch}/accept`, body },
    branch_discard: { method: "POST", path: `${branch}/discard`, body: { roomId: request.roomId } },
    authors_note_read: { method: "GET", path: `${conversation}/authors-note?${roomQuery}` },
    authors_note_put: { method: "PUT", path: `${conversation}/authors-note`, body },
    conversation_export: { method: "GET", path: `${conversation}/export?${roomQuery}` },
  }[request.operation];
}

// Room-scoped companion product operations (no conversationId required).
const COMPANION_PRODUCT_ROOM_SCOPED_OPERATIONS = new Set([
  "status",
  "catalogue",
  "open_or_resume",
  "read_active",
  "persona_read",
  "persona_put",
  "persona_rollback",
  "audit_export",
  "audit_verify",
  "audit_replay_candidate",
  "permission_surfaces",
  "package_export",
  "package_import",
  "package_promote",
  "package_promotions",
  "conversation_restore",
]);
const COMPANION_PRODUCT_BRANCH_OPERATIONS = new Set([
  "branch_reroll",
  "branch_edit_submit",
  "branch_accept",
  "branch_discard",
]);

function assertCompanionProductRequest(request) {
  if (!request || typeof request !== "object" || Array.isArray(request)
    || !COMPANION_PRODUCT_OPERATIONS.has(request.operation)) {
    throw new StarcraftTmgCompanionProductTransportError(
      "COMPANION_TRANSPORT_REQUEST_INVALID",
      "companion product transport request is invalid",
    );
  }
  if (!String(request.roomId || "").trim()) {
    throw new StarcraftTmgCompanionProductTransportError(
      "COMPANION_TRANSPORT_REQUEST_INVALID",
      "roomId is required",
    );
  }
  if (!COMPANION_PRODUCT_ROOM_SCOPED_OPERATIONS.has(request.operation)
    && !COMPANION_PRODUCT_CONVERSATION_ID.test(String(request.conversationId || ""))) {
    throw new StarcraftTmgCompanionProductTransportError(
      "COMPANION_TRANSPORT_REQUEST_INVALID",
      "conversationId is required and bounded",
    );
  }
  if (request.operation === "package_export"
    && !COMPANION_PRODUCT_CONVERSATION_ID.test(String(request.packageId || ""))) {
    throw new StarcraftTmgCompanionProductTransportError(
      "COMPANION_TRANSPORT_REQUEST_INVALID",
      "packageId is required and bounded",
    );
  }
  if (request.operation === "package_promote"
    && !COMPANION_PRODUCT_CONVERSATION_ID.test(String(request.payload?.packageId || ""))) {
    throw new StarcraftTmgCompanionProductTransportError(
      "COMPANION_TRANSPORT_REQUEST_INVALID",
      "payload.packageId is required and bounded",
    );
  }
  if (COMPANION_PRODUCT_BRANCH_OPERATIONS.has(request.operation)
    && !COMPANION_PRODUCT_CONVERSATION_ID.test(String(request.payload?.branchId || ""))) {
    throw new StarcraftTmgCompanionProductTransportError(
      "COMPANION_TRANSPORT_REQUEST_INVALID",
      "payload.branchId is required and bounded",
    );
  }
  return request;
}

function safeCompanionBaseUrl(value) {
  const baseUrl = String(value || "").replace(/\/+$/u, "");
  if (!baseUrl) return "";
  const parsed = new URL(baseUrl);
  const local = ["localhost", "127.0.0.1", "::1"].includes(parsed.hostname);
  if (parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) {
    throw new TypeError("companion product HTTP transport requires HTTPS except on loopback");
  }
  return baseUrl;
}

export function createHttpStarcraftTmgCompanionProductTransportV1(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl is required");
  const baseUrl = safeCompanionBaseUrl(options.baseUrl);
  const apiPrefix = String(options.apiPrefix || STARCRAFT_TMG_COMPANION_PRODUCT_API_PREFIX)
    .replace(/\/+$/u, "");
  const timeoutMs = Math.max(250, Number(options.timeoutMs || 60_000));
  const maxResponseBytes = Math.max(1024,
    Number(options.maxResponseBytes || 4 * 1024 * 1024));

  async function execute(input = {}) {
    const request = assertCompanionProductRequest(input);
    const endpoint = companionProductEndpoint(request);
    const headers = { accept: "application/json" };
    if (request.seatToken) headers.authorization = `Bearer ${request.seatToken}`;
    const init = { method: endpoint.method, headers };
    if (endpoint.body) {
      headers["content-type"] = "application/json";
      init.body = JSON.stringify(endpoint.body);
    }
    const controller = typeof AbortController === "function"
      ? new AbortController()
      : null;
    const timeout = controller
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;
    if (controller) init.signal = controller.signal;
    try {
      const response = await fetchImpl(`${baseUrl}${apiPrefix}/${endpoint.path}`, init);
      const text = await response.text();
      const responseLimit=request.operation.startsWith('standard_')?Math.max(maxResponseBytes,48*1024*1024):maxResponseBytes;
      if (text.length > responseLimit) {
        throw new StarcraftTmgCompanionProductTransportError(
          "COMPANION_TRANSPORT_RESPONSE_TOO_LARGE",
          "companion product response exceeded the configured limit",
        );
      }
      let body;
      try {
        body = JSON.parse(text);
      } catch {
        throw new StarcraftTmgCompanionProductTransportError(
          "COMPANION_TRANSPORT_RESPONSE_INVALID",
          "companion product response was not JSON",
        );
      }
      if (body?.schemaVersion !== STARCRAFT_TMG_COMPANION_PRODUCT_HTTP_VERSION
        || !body.result || typeof body.result !== "object") {
        throw new StarcraftTmgCompanionProductTransportError(
          "COMPANION_TRANSPORT_RESPONSE_INVALID",
          "companion product response envelope is invalid",
        );
      }
      return body.result;
    } catch (error) {
      if (error instanceof StarcraftTmgCompanionProductTransportError) throw error;
      const timedOut = error?.name === "AbortError";
      throw new StarcraftTmgCompanionProductTransportError(
        timedOut ? "COMPANION_TRANSPORT_TIMEOUT" : "COMPANION_NETWORK_UNAVAILABLE",
        timedOut
          ? "companion product request timed out"
          : "companion product transport is unavailable",
      );
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }

  return Object.freeze({ execute });
}

function companionClientRejection(code, details = {}) {
  return deepFreeze({
    ok: false,
    schemaVersion: `${STARCRAFT_TMG_COMPANION_PRODUCT_CLIENT_VERSION}.rejection`,
    reason: String(code || "COMPANION_PRODUCT_CLIENT_REJECTED"),
    ...clone(details),
    trainingTruth: false,
  });
}

/**
 * Narrow companion product entry point (Ticket 26 / Slice 266c SS-3).
 *
 * A stateless async facade over the trusted Client Domain companion ingress:
 * every operation re-derives the bound room/seat from the live Client Domain
 * binding at call time, so a stale conversation can never outlive a rebind,
 * and the seat credential is attached inside the Client Domain module — it
 * never reaches this facade, the UI, or any storage. The facade fabricates
 * nothing: every returned value is the server result, verbatim.
 */
export function createStarcraftTmgCompanionProductClientV1(options = {}) {
  const clientDomain = options.clientDomain;
  if (!clientDomain || typeof clientDomain !== "object") {
    throw new TypeError("clientDomain is required");
  }
  const transport = assertStarcraftTmgCompanionProductTransportPort(options.transport);

  async function invoke(operation, { conversationId, packageId, payload } = {}) {
    try {
      return await dispatchStarcraftTmgTrustedCompanionProductV1(clientDomain, {
        operation,
        ...(conversationId ? { conversationId } : {}),
        ...(packageId ? { packageId } : {}),
        ...(payload ? { payload } : {}),
        transport,
      });
    } catch (error) {
      return companionClientRejection(
        String(error?.code || "COMPANION_PRODUCT_CLIENT_REJECTED"),
        { message: error instanceof Error ? error.message : String(error) },
      );
    }
  }

  return Object.freeze({
    schemaVersion: STARCRAFT_TMG_COMPANION_PRODUCT_CLIENT_VERSION,
    status: () => invoke("status"),
    catalogue: () => invoke("catalogue"),
    openOrResume: ({ packageIds, versions, eraIds,forceNew,copyStandardCardsFromConversationId,greetingIndices } = {}) => invoke("open_or_resume", {
      payload: {
        packageIds,
        ...(versions ? { versions } : {}),
        ...(eraIds ? { eraIds } : {}),
        ...(forceNew===true?{forceNew:true,copyStandardCardsFromConversationId}:{}),
        ...(greetingIndices?{greetingIndices}:{}),
      },
    }),
    readActive: () => invoke("read_active"),
    read: ({ conversationId } = {}) => invoke("read", { conversationId }),
    send: ({ conversationId, content, mentions, teaching } = {}) => invoke("send", {
      conversationId,
      payload: {
        content,
        ...(mentions !== undefined ? { mentions } : {}),
        ...(teaching ? { teaching } : {}),
      },
    }),
    continue: ({ conversationId } = {}) => invoke("continue", { conversationId }),
    checkpoint: ({ conversationId, label } = {}) => invoke("checkpoint", {
      conversationId,
      payload: { label },
    }),
    resume: ({ conversationId, checkpointId } = {}) => invoke("resume", {
      conversationId,
      payload: checkpointId ? { checkpointId } : {},
    }),
    close: ({ conversationId } = {}) => invoke("close", { conversationId }),
    // ── Slice 266d: Tavern-equivalent companion contracts ──
    readPersona: () => invoke("persona_read"),
    putPersona: ({ displayName, description, note } = {}) => invoke("persona_put", {
      payload: { displayName, description, ...(note !== undefined ? { note } : {}) },
    }),
    rollbackPersona: ({ version, note } = {}) => invoke("persona_rollback", {
      payload: { version, ...(note !== undefined ? { note } : {}) },
    }),
    readWorldbook: ({ conversationId } = {}) => invoke("worldbook_read", { conversationId }),
    registerWorldbookEntry: ({ conversationId, entry } = {}) => invoke("worldbook_register", {
      conversationId,
      payload: { entry },
    }),
    exportWorldbook: ({ conversationId } = {}) => invoke("worldbook_export", { conversationId }),
    importWorldbook: ({ conversationId, entries } = {}) => invoke("worldbook_import", {
      conversationId,
      payload: { entries },
    }),
    readMemory: ({ conversationId } = {}) => invoke("memory_read", { conversationId }),
    writeSummary: ({ conversationId, content, coversTranscriptThrough, note } = {}) =>
      invoke("memory_summary_write", {
        conversationId,
        payload: {
          content,
          ...(coversTranscriptThrough !== undefined ? { coversTranscriptThrough } : {}),
          ...(note !== undefined ? { note } : {}),
        },
      }),
    rollbackSummary: ({ conversationId, summaryVersion, note } = {}) =>
      invoke("memory_summary_rollback", {
        conversationId,
        payload: { summaryVersion, ...(note !== undefined ? { note } : {}) },
      }),
    addEpisodicFact: ({ conversationId, content, factType } = {}) =>
      invoke("memory_episodic_add", {
        conversationId,
        payload: { content, ...(factType !== undefined ? { factType } : {}) },
      }),
    applyRelationshipEvent: ({ conversationId, eventType, deltas, note } = {}) =>
      invoke("memory_relationship_event", {
        conversationId,
        payload: { eventType, deltas, ...(note !== undefined ? { note } : {}) },
      }),
    listBranches: ({ conversationId } = {}) => invoke("branches_list", { conversationId }),
    openBranch: ({ conversationId, kind, baseTurnSequence, note } = {}) =>
      invoke("branch_open", {
        conversationId,
        payload: {
          kind,
          ...(baseTurnSequence !== undefined ? { baseTurnSequence } : {}),
          ...(note !== undefined ? { note } : {}),
        },
      }),
    rerollBranch: ({ conversationId, branchId } = {}) =>
      invoke("branch_reroll", { conversationId, payload: { branchId } }),
    submitBranchEdit: ({ conversationId, branchId, content } = {}) =>
      invoke("branch_edit_submit", { conversationId, payload: { branchId, content } }),
    acceptBranch: ({ conversationId, branchId, entryId } = {}) =>
      invoke("branch_accept", { conversationId, payload: { branchId, entryId } }),
    discardBranch: ({ conversationId, branchId } = {}) =>
      invoke("branch_discard", { conversationId, payload: { branchId } }),
    readAuthorsNote: ({ conversationId } = {}) => invoke("authors_note_read", { conversationId }),
    putAuthorsNote: ({ conversationId, note, depth, frequency } = {}) =>
      invoke("authors_note_put", {
        conversationId,
        payload: {
          note,
          ...(depth !== undefined ? { depth } : {}),
          ...(frequency !== undefined ? { frequency } : {}),
        },
      }),
    exportConversation: ({ conversationId } = {}) => invoke("conversation_export", { conversationId }),
    restoreConversation: ({ export: exported } = {}) =>
      invoke("conversation_restore", { payload: { export: exported } }),
    exportPackage: ({ packageId } = {}) => invoke("package_export", { packageId }),
    exportStandardCard:({conversationId,packageId,format='json'}={})=>invoke('standard_card_export',{conversationId,payload:{packageId,format}}),
    importStandardCard:({conversationId,packageId,card,pngBase64}={})=>invoke('standard_card_import',{conversationId,payload:{packageId,card,pngBase64}}),
    exportStandardBook:({conversationId,packageId}={})=>invoke('standard_book_export',{conversationId,payload:{packageId}}),
    importStandardBook:({conversationId,packageId,book}={})=>invoke('standard_book_import',{conversationId,payload:{packageId,book}}),
    importPackage: ({ contract } = {}) => invoke("package_import", { payload: { contract } }),
    // ── Slice 266e: package-to-backend promotion ──
    promotePackage: ({ packageId } = {}) => invoke("package_promote", { payload: { packageId } }),
    readPackagePromotions: () => invoke("package_promotions"),
    readAuditExport: () => invoke("audit_export"),
    verifyAudit: () => invoke("audit_verify"),
    buildReplayCandidate: ({ sessionRef } = {}) =>
      invoke("audit_replay_candidate", {
        payload: sessionRef ? { sessionRef } : {},
      }),
    readPermissionSurfaces: () => invoke("permission_surfaces"),
    guarantees: Object.freeze({
      seatTokenPersistence: "never",
      roomMutationAuthority: false,
      previewConfirmApplyAuthority: false,
      opponentPrivateAccess: false,
      hiddenChainOfThought: "not_collected",
      fabricatedReplies: "never",
      trainingTruth: false,
    }),
    trainingTruth: false,
  });
}

const SURFACES = new Set(["expo_web", "expo_native", "battle_lab", "verifier"]);
const ACCESS_KINDS = new Set(["invite", "recovery"]);
const INTENT_KEYS = Object.freeze({
  refresh: ["type"],
  revalidate_authority: ["type"],
  load_legal_space: ["type"],
  load_battle_workbench: ["type"],
  read_model_los: ["type", "sourceModelId", "targetModelId"],
  read_combat_timeline: ["type"],
  preview_finite: ["type", "actionKey"],
  preview_parameterized: ["type", "domainId", "parameters"],
  confirm_and_apply_preview: ["type", "previewId"],
  claim_control: ["type"],
  issue_invite: ["type"],
  issue_recovery: ["type"],
  read_replay: ["type"],
  select_character_persona: ["type", "personaWorldbookId"],
  set_character_spoiler_access: ["type", "enabled"],
  refresh_source_localization: ["type"],
  read_historical_rules: ["type"],
});
const CHARACTER_INTENT_TYPES = new Set([
  "select_character_persona",
  "set_character_spoiler_access",
]);
const SOURCE_INTENT_TYPES = new Set([
  "refresh_source_localization",
  "read_historical_rules",
]);
const CHARACTER_SELECTOR_RECEIPT_VERSION =
  "starcraft_tmg_character_persona_selector_v1.event-receipt";
const CHARACTER_DEFAULT_CEILING_RANK = 60;
const CHARACTER_FULL_CEILING_RANK = 80;
const FORBIDDEN_INPUT_KEYS = new Set([
  "state",
  "gamestate",
  "wholestate",
  "side",
  "sidekey",
  "role",
  "rolemode",
  "confirmed",
  "confirmationboolean",
  "clientrng",
  "rngseed",
  "randomseed",
  "rulesoverride",
  "sourceoverride",
  "providercredential",
  "providerapikey",
  "apikey",
  "modelcredential",
  "baseurl",
  "revision",
  "staterevision",
  "roomrevision",
  "expectedrevision",
  "expectedroomrevision",
  "sessionid",
  "seat",
  "seatkey",
  "ttl",
  "ttlms",
]);
const RECOVERABLE_TRANSPORT_CODES = new Set(["NETWORK_UNAVAILABLE", "TRANSPORT_TIMEOUT"]);
const RETAIN_CHARACTER_SNAPSHOT_CODES = new Set([
  ...RECOVERABLE_TRANSPORT_CODES,
  "CHARACTER_TEMPORARILY_UNAVAILABLE",
]);
const AUTHENTICATION_CODES = new Set(["AUTHENTICATION_REQUIRED", "SEAT_GRANT_INVALID"]);
const ACCESS_SECRET_KEYS = new Set([
  "token",
  "seattoken",
  "invitetoken",
  "recoverytoken",
  "credential",
  "credentials",
  "seatgrant",
]);
const PROJECTION_SECRET_KEYS = new Set([
  "seattoken",
  "invitetoken",
  "recoverytoken",
  "credential",
  "credentials",
  "seatgrant",
  "bearertoken",
  "leaseid",
  "leaseseal",
  "authorityseal",
  "sessionid",
]);
const MAX_INPUT_BYTES = 256 * 1024;
const ACCESS_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/u;
const PUBLIC_VIEWER_KEYS = Object.freeze(["roleMode", "visibilityScope", "capabilities"]);
const SEAT_VIEWER_KEYS = Object.freeze([
  "grantId", "seatKey", "roleMode", "visibilityScope", "capabilities",
  "grantRecoveryRevision",
]);
const VIEWER_PRIVATE_STATE_FIELDS = Object.freeze([
  "cardResources", "armyBuildingConfigurationBySide", "armyResourceBudgetsBySide",
  "unitCompositionSelectionsBySide", "unitUpgradeSelectionsBySide",
  "armyCompositionUpgradeAuditsBySide", "ownTeamArmyRostersBySide",
  "equipmentReminderPermitsByActionHash", "privateRosterDisclosureConductIncidents",
]);
const MAX_REPLAY_INTEGRITY_SCOPES = 16;
const VIEWER_ROOM_SUMMARY_KEYS = Object.freeze([
  "schemaVersion", "roomId", "gameId", "title", "surfaceMode",
  "matchBindingHash", "roomRevision", "stateRevision", "revision", "stateHash",
  "journalHeadHash", "privateJournalSequence", "publicJournalSequence",
  "seatRecoveryRevision", "previewCount", "acceptedReceiptCount", "durability",
  "rulesRuntimeBinding", "productionReady", "trainingTruth",
]);
const RULES_RUNTIME_BINDING_KEYS = Object.freeze([
  "schemaVersion", "mode", "runtimeId", "runtimeVersion", "runtimeHash",
  "catalogueHash", "executableRuleAtomCount", "nonExecutableRuleAtomCount",
  "legalSpaceComplete", "developmentSubset", "legacyCompatibilityUsed",
  "productionRoomEligible", "ctx2skillPromotionEligible", "trainingTruth",
]);
const RULES_DISPLAY_BINDING_KEYS = Object.freeze([
  "schemaVersion", "artifactId", "artifactHash", "mediaType", "locale",
  "rulesVersion", "availability",
]);
const PUBLIC_CONTROL_KEYS = Object.freeze([
  "visible", "currentLeaseFence", "ownedByViewer", "hasActiveLease",
]);
const SEAT_CONTROL_KEYS = Object.freeze([
  "visible", "seatKey", "currentLeaseFence", "ownedByViewer", "hasActiveLease",
]);
const VIEWER_TRAINING_KEYS = Object.freeze([
  "eligibleForTraining", "trainingTruth", "reviewStatus",
]);
const CONTRACT_HASH_PATTERN = /^[a-f0-9]{64}$/u;
const SEAL_MAC_PATTERN = /^[A-Za-z0-9_-]{43}$/u;
const ED25519_SIGNATURE_PATTERN = /^[A-Za-z0-9_-]{86}$/u;
const VIEWER_ROOM_PROJECTION_VERSION = "starcraft_tmg_viewer_room_projection_v3";
const VIEWER_APPLY_RESPONSE_VERSION = "starcraft_tmg_viewer_apply_response_v2";
const VIEWER_REPLAY_RESPONSE_VERSION = "starcraft_tmg_viewer_replay_response_v3";
const VIEWER_REPLAY_BUNDLE_VERSION = "starcraft_tmg_viewer_replay_bundle_v2";
const REPLAY_FINAL_PROJECTION_VERSION = "starcraft_tmg_replay_final_projection_v2";
const LEGAL_SPACE_KEYS = Object.freeze([
  "schemaVersion",
  "gameId",
  "roomId",
  "matchBindingHash",
  "stateRevision",
  "revision",
  "stateHash",
  "sideKey",
  "phase",
  "terminal",
  "rulesRuntimeBinding",
  "finiteActions",
  "parameterDomains",
  "legalSpaceHash",
  "searchSuggestions",
  "disabledDiagnostics",
  "candidates",
  "disabledCount",
  "searchAndStrategyExcludedFromAuthority",
]);
const PREVIEW_KEYS = Object.freeze([
  "schemaVersion",
  "previewId",
  "previewToken",
  "core",
  "previewSeal",
  "audit",
]);
const PREVIEW_CORE_KEYS = Object.freeze([
  "schemaVersion",
  "gameId",
  "roomId",
  "matchBindingHash",
  "expectedStateRevision",
  "expectedRevision",
  "preStateHash",
  "legalSpaceHash",
  "seatKey",
  "proposal",
  "proposalHash",
  "action",
  "confirmationPolicy",
  "chanceTicket",
  "result",
  "trainingTruth",
]);
const REFEREE_SEAL_KEYS = Object.freeze([
  "schemaVersion",
  "purpose",
  "keyId",
  "hashAlgorithm",
  "sealAlgorithm",
  "contentHash",
  "mac",
]);
let fallbackOperationalIdCounter = 0;

function object(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) deepFreeze(child);
  return Object.freeze(value);
}

function normalizedKey(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function assertNoAuthorityFields(value, path = "$") {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => assertNoAuthorityFields(entry, `${path}[${index}]`));
    return;
  }
  if (!object(value)) return;
  for (const [key, entry] of Object.entries(value)) {
    if (FORBIDDEN_INPUT_KEYS.has(normalizedKey(key))) {
      const error = new Error(`client authority field is forbidden at ${path}.${key}`);
      error.code = "CLIENT_AUTHORITY_FIELD_REJECTED";
      error.details = { path: `${path}.${key}` };
      throw error;
    }
    assertNoAuthorityFields(entry, `${path}.${key}`);
  }
}

function assertExactKeys(value, allowed, path) {
  if (!object(value)) throw Object.assign(new Error(`${path} must be an object`), { code: "CLIENT_INPUT_INVALID" });
  const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unknown.length) {
    throw Object.assign(new Error(`${path} contains unsupported fields`), {
      code: "CLIENT_INPUT_INVALID",
      details: { path, unsupportedFields: unknown.sort() },
    });
  }
}

function hasExactKeys(value, expected) {
  return object(value)
    && Object.keys(value).sort().join("\u0000") === [...expected].sort().join("\u0000");
}

function validAccessRevisions(value) {
  const keys = [
    "roomRevision",
    "stateRevision",
    "privateJournalSequence",
    "seatRecoveryRevision",
  ];
  return hasExactKeys(value, keys)
    && keys.every((key) => Number.isSafeInteger(value[key]) && value[key] >= 0);
}

function contractHash(value) {
  try {
    return hashStarcraftTmgClientContract(value);
  } catch {
    return "";
  }
}

function sameContract(left, right) {
  const leftHash = contractHash(left);
  return Boolean(leftHash) && leftHash === contractHash(right);
}

// Compare the entire canonical representation, including nested fields. This
// is the exact input to the two digests that used to be compared here.
function sameReplayState(left, right) {
  try {
    return canonicalStarcraftTmgClientJson(left) === canonicalStarcraftTmgClientJson(right);
  } catch {
    return false;
  }
}

async function projectionIntegrityHash(core) {
  // The cache record is a private JSON copy. Native and offline contexts
  // without WebCrypto keep the same portable SHA-256 implementation.
  if (globalThis.crypto?.subtle && typeof TextEncoder !== "undefined") {
    try {
      const bytes = new TextEncoder().encode(canonicalStarcraftTmgClientJson(core));
      const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    } catch {
      // Some WebViews expose subtle but reject digest operations.
    }
  }
  return hashStarcraftTmgClientContract(core);
}

function replayIntegrityRegistryKey(roomId, principalScopeHash) {
  return `${String(roomId || "")}\u0000${String(principalScopeHash || "")}`;
}

function objectKeysWithin(value, allowed) {
  return object(value) && Object.keys(value).every((key) => allowed.has(String(key)));
}

function viewerPrivateStateMatches(state, viewer, publicAccess) {
  if (publicAccess) {
    return VIEWER_PRIVATE_STATE_FIELDS.every((field) => {
      const value = state[field];
      return value === undefined
        || (Array.isArray(value)
          ? value.length === 0
          : object(value) && Object.keys(value).length === 0);
    });
  }
  const seatKey = String(viewer.seatKey || "");
  const ownSeat = new Set([seatKey]);
  const teams = state.rosterRegistryResolution?.teamMembershipByPlayer;
  const ownTeam = object(teams) ? teams[seatKey] : undefined;
  const allied = new Set([seatKey]);
  if (ownTeam !== undefined) {
    for (const [playerId, teamId] of Object.entries(teams)) {
      if (teamId === ownTeam) allied.add(String(playerId));
    }
  }
  const rosterVisibility = state.rosterVisibilityResolution?.rosterVisibility;
  const rosterPrivateSides = rosterVisibility === "open"
    ? new Set(Object.keys(state.players || {}).map(String))
    : allied;
  const rosterMaps = [
    "armyBuildingConfigurationBySide", "armyResourceBudgetsBySide",
    "unitCompositionSelectionsBySide", "unitUpgradeSelectionsBySide",
    "armyCompositionUpgradeAuditsBySide",
  ];
  return objectKeysWithin(state.cardResources || {}, ownSeat)
    && objectKeysWithin(state.ownTeamArmyRostersBySide || {}, allied)
    && rosterMaps.every((field) => objectKeysWithin(state[field] || {}, rosterPrivateSides))
    && Object.values(state.equipmentReminderPermitsByActionHash || {})
      .every((permit) => object(permit) && allied.has(String(permit.playerId || "")))
    && (state.privateRosterDisclosureConductIncidents || [])
      .every((incident) => object(incident) && allied.has(String(incident.playerId || "")));
}

function validPublicMatchBinding(binding) {
  if (!exactOrOptionalKeys(binding, REQUIRED_PUBLIC_MATCH_BINDING_FIELDS, OPTIONAL_PUBLIC_MATCH_BINDING_FIELDS)) return false;
  if (!Object.hasOwn(binding, "releaseBinding")) return true;
  const release = binding.releaseBinding;
  const hashes = ["manifestHash", "sourceSnapshotHash", "normalizedDatasetHash", "runtimeHash"];
  return hasExactKeys(release, ["schema", "releaseId", ...hashes])
    && release.schema === "starcraft_tmg_release_binding_v2"
    && typeof release.releaseId === "string" && release.releaseId.trim().length > 0
    && hashes.every((key) => typeof release[key] === "string" && validContractHash(release[key]))
    && release.runtimeHash === binding.rulesRuntimeBinding?.runtimeHash;
}

function viewerProjectionSubcontractsMatch(projection, publicAccess) {
  const room = projection.room;
  const viewer = projection.viewer;
  const control = projection.control;
  const matchBinding = projection.matchBinding;
  const runtime = matchBinding?.rulesRuntimeBinding;
  const display = matchBinding?.rulesDisplayBinding;
  const signature = matchBinding?.refereeSignature;
  const training = projection.training;
  const integerFields = [
    "roomRevision", "stateRevision", "revision", "privateJournalSequence",
    "publicJournalSequence", "seatRecoveryRevision", "previewCount",
    "acceptedReceiptCount",
  ];
  const publicControl = hasExactKeys(control, PUBLIC_CONTROL_KEYS)
    && control.visible === false
    && control.currentLeaseFence === null
    && control.ownedByViewer === false
    && control.hasActiveLease === false;
  const seatControl = hasExactKeys(control, SEAT_CONTROL_KEYS)
    && control.visible === true
    && control.seatKey === viewer.seatKey
    && Number.isSafeInteger(control.currentLeaseFence)
    && control.currentLeaseFence >= 0
    && typeof control.ownedByViewer === "boolean"
    && typeof control.hasActiveLease === "boolean";
  return hasExactKeys(room, VIEWER_ROOM_SUMMARY_KEYS)
    && room.schemaVersion === "starcraft_tmg_room_runtime_v2.summary"
    && integerFields.every((field) => Number.isSafeInteger(room[field]) && room[field] >= 0)
    && room.revision === room.stateRevision
    && validContractHash(room.stateHash)
    && validContractHash(room.journalHeadHash)
    && room.trainingTruth === false
    && typeof room.productionReady === "boolean"
    && validPublicMatchBinding(matchBinding)
    && matchBinding.schemaVersion === `${projection.authorityVersion}.match-binding`
    && matchBinding.roomId === room.roomId
    && matchBinding.gameId === room.gameId
    && matchBinding.bindingHash === room.matchBindingHash
    && validContractHash(matchBinding.bindingHash)
    && matchBinding.productionReady === room.productionReady
    && hasExactKeys(runtime, RULES_RUNTIME_BINDING_KEYS)
    && runtime.schemaVersion === "starcraft_tmg_rules_runtime_binding_v1"
    && validContractHash(runtime.runtimeHash)
    && runtime.trainingTruth === false
    && sameContract(runtime, room.rulesRuntimeBinding)
    && hasExactKeys(display, RULES_DISPLAY_BINDING_KEYS)
    && display.schemaVersion === "starcraft_tmg_rules_display_binding_v1"
    && validContractHash(display.artifactHash)
    && display.rulesVersion === matchBinding.rulesVersion
    && hasExactKeys(signature, REFEREE_SIGNATURE_KEYS)
    && signature.contentHash === matchBinding.bindingHash
    && validContractHash(signature.contentHash)
    && (publicAccess ? publicControl : seatControl)
    && hasExactKeys(training, VIEWER_TRAINING_KEYS)
    && training.eligibleForTraining === false
    && training.trainingTruth === false
    && training.reviewStatus === "raw";
}

function validContractHash(value) {
  return CONTRACT_HASH_PATTERN.test(String(value || ""));
}

function nonNegativeSafeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function exactOrOptionalKeys(value, required, optional = []) {
  if (!object(value)) return false;
  const keys = Object.keys(value);
  return required.every((key) => Object.prototype.hasOwnProperty.call(value, key))
    && keys.every((key) => required.includes(key) || optional.includes(key));
}

function projectionAuthorityIdentity(projection, roomId, options = {}) {
  if (!object(projection)
    || projection.schemaVersion !== VIEWER_ROOM_PROJECTION_VERSION
    || !object(projection.room)
    || !object(projection.matchBinding) || !object(projection.viewer)
    || !object(projection.state)) return null;
  const identity = {
    authorityVersion: String(projection.authorityVersion || ""),
    gameId: String(projection.room.gameId || ""),
    roomId: String(projection.room.roomId || ""),
    matchBindingHash: String(projection.room.matchBindingHash || ""),
    stateRevision: Number(projection.room.stateRevision),
    stateHash: String(projection.room.stateHash || ""),
    journalHeadHash: String(projection.room.journalHeadHash || ""),
    sideKey: String(projection.viewer.seatKey || ""),
    phase: String(projection.state.phase || ""),
    refereeKeyId: String(projection.matchBinding.refereeKeyId || ""),
    refereePublicKeyFingerprint: String(
      projection.matchBinding.refereePublicKeyFingerprint || "",
    ),
    rulesRuntimeMode: String(projection.room.rulesRuntimeBinding?.mode || ""),
  };
  if (!identity.authorityVersion
    || !identity.gameId
    || identity.roomId !== roomId
    || !validContractHash(identity.matchBindingHash)
    || projection.matchBinding.bindingHash !== identity.matchBindingHash
    || !nonNegativeSafeInteger(identity.stateRevision)
    || !validContractHash(identity.stateHash)
    || !validContractHash(identity.journalHeadHash)
    || (options.requireSeat !== false && !identity.sideKey)
    || !identity.phase
    || !identity.refereeKeyId
    || !validContractHash(identity.refereePublicKeyFingerprint)
    || !identity.rulesRuntimeMode) return null;
  return identity;
}

function legalSpaceCore(legalSpace) {
  return {
    schemaVersion: legalSpace.schemaVersion,
    gameId: legalSpace.gameId,
    roomId: legalSpace.roomId,
    matchBindingHash: legalSpace.matchBindingHash,
    stateRevision: legalSpace.stateRevision,
    revision: legalSpace.revision,
    stateHash: legalSpace.stateHash,
    sideKey: legalSpace.sideKey,
    phase: legalSpace.phase,
    terminal: clone(legalSpace.terminal),
    rulesRuntimeBinding: clone(legalSpace.rulesRuntimeBinding),
    finiteActions: clone(legalSpace.finiteActions),
    parameterDomains: clone(legalSpace.parameterDomains),
    ...(legalSpace.unsupportedDiagnosticsHash !== undefined ? {
      unsupportedDiagnosticsHash: legalSpace.unsupportedDiagnosticsHash,
      unsupportedCount: legalSpace.unsupportedCount,
    } : {}),
  };
}

function validFiniteActions(actions, identity) {
  if (!Array.isArray(actions)) return false;
  const seen = new Set();
  return actions.every((entry) => {
    if (!hasExactKeys(entry, ["actionKey", "action", "confirmationClass"])
      || !object(entry.action)
      || typeof entry.action.actionType !== "string"
      || entry.action.sideKey !== identity.sideKey
      || !new Set(["direct_gesture", "explicit_human"]).has(entry.confirmationClass)) return false;
    const expectedKey = `sc-finite-${contractHash({
      matchBindingHash: identity.matchBindingHash,
      stateHash: identity.stateHash,
      stateRevision: identity.stateRevision,
      sideKey: identity.sideKey,
      action: entry.action,
    })}`;
    if (entry.actionKey !== expectedKey || seen.has(entry.actionKey)) return false;
    seen.add(entry.actionKey);
    return true;
  });
}

function validParameterDomains(domains, identity) {
  if (!Array.isArray(domains)) return false;
  const seen = new Set();
  return domains.every((domain) => {
    if (!object(domain)
      || !/^sc-domain-[a-f0-9]{64}$/u.test(String(domain.domainId || ""))
      || typeof domain.actionType !== "string"
      || !domain.actionType
      || domain.sideKey !== identity.sideKey
      || !object(domain.constraints)
      || (domain.parameterSchema !== undefined && !object(domain.parameterSchema))) return false;
    const { domainId, ...domainCore } = domain;
    const domainIdentity = identity.rulesRuntimeMode === "legacy_compatibility_fixture"
      ? {
        matchBindingHash: identity.matchBindingHash,
        stateHash: identity.stateHash,
        stateRevision: identity.stateRevision,
        sideKey: identity.sideKey,
        actionType: domain.actionType,
        pieceId: domain.pieceId,
      }
      : domainCore;
    if (domainId !== `sc-domain-${contractHash(domainIdentity)}` || seen.has(domainId)) return false;
    seen.add(domainId);
    return true;
  });
}

function validSearchSuggestions(suggestions, domains) {
  if (!Array.isArray(suggestions)) return false;
  const domainIds = new Set(domains.map((domain) => domain.domainId));
  const seen = new Set();
  return suggestions.every((entry) => {
    if (!hasExactKeys(entry, [
      "suggestionId",
      "candidateId",
      "kind",
      "authoritativeIdentity",
      "proposal",
      "action",
      "isEnabled",
      "score",
      "details",
    ])
      || !/^sc-suggestion-[a-f0-9]{64}$/u.test(String(entry.suggestionId || ""))
      || entry.candidateId !== entry.suggestionId
      || entry.kind !== "parameter_sample"
      || entry.authoritativeIdentity !== false
      || entry.isEnabled !== true
      || !Number.isFinite(entry.score)
      || !object(entry.details)
      || !object(entry.action)
      || !object(entry.proposal)
      || entry.proposal.kind !== "parameterized"
      || !domainIds.has(entry.proposal.domainId)
      || !object(entry.proposal.parameters)
      || seen.has(entry.suggestionId)) return false;
    seen.add(entry.suggestionId);
    return true;
  });
}

function validDisabledDiagnostics(diagnostics, identity) {
  return Array.isArray(diagnostics) && diagnostics.every((entry) => (
    exactOrOptionalKeys(entry, ["action", "disabledReason"], ["schema", "details"])
      && object(entry.action)
      && typeof entry.disabledReason === "string"
      && (entry.details === undefined || object(entry.details))
      && (entry.schema === undefined || (
        entry.schema === "starcraft_tmg_official_unsupported_action_diagnostic_v1"
          && entry.action.sideKey === identity.sideKey
          && entry.details?.trainingTruth === false
      ))
  ));
}

function validLegalSpaceResponse(legalSpace, projection, roomId) {
  const identity = projectionAuthorityIdentity(projection, roomId);
  const hasUnsupportedHash = Object.prototype.hasOwnProperty.call(
    legalSpace || {}, "unsupportedDiagnosticsHash",
  );
  const hasUnsupportedCount = Object.prototype.hasOwnProperty.call(
    legalSpace || {}, "unsupportedCount",
  );
  const typedUnsupportedDiagnostics = Array.isArray(legalSpace?.disabledDiagnostics)
    ? legalSpace.disabledDiagnostics.filter((entry) => (
      entry?.schema === "starcraft_tmg_official_unsupported_action_diagnostic_v1"
    ))
    : [];
  if (!identity
    || !exactOrOptionalKeys(legalSpace, LEGAL_SPACE_KEYS, [
      "unsupportedDiagnosticsHash", "unsupportedCount",
    ])
    || hasUnsupportedHash !== hasUnsupportedCount
    || (hasUnsupportedHash && (
      !validContractHash(legalSpace.unsupportedDiagnosticsHash)
        || !nonNegativeSafeInteger(legalSpace.unsupportedCount)
        || legalSpace.unsupportedCount !== typedUnsupportedDiagnostics.length
        || legalSpace.unsupportedDiagnosticsHash
          !== contractHash(typedUnsupportedDiagnostics)
    ))
    || (!hasUnsupportedHash && typedUnsupportedDiagnostics.length !== 0)
    || legalSpace.schemaVersion !== `${identity.authorityVersion}.legal-space`
    || legalSpace.gameId !== identity.gameId
    || legalSpace.roomId !== identity.roomId
    || legalSpace.matchBindingHash !== identity.matchBindingHash
    || legalSpace.stateRevision !== identity.stateRevision
    || legalSpace.revision !== identity.stateRevision
    || legalSpace.stateHash !== identity.stateHash
    || legalSpace.sideKey !== identity.sideKey
    || legalSpace.phase !== identity.phase
    || (legalSpace.terminal !== null && !object(legalSpace.terminal))
    || !sameContract(
      legalSpace.rulesRuntimeBinding,
      projection.room.rulesRuntimeBinding,
    )
    || !validFiniteActions(legalSpace.finiteActions, identity)
    || !validParameterDomains(legalSpace.parameterDomains, identity)
    || !validSearchSuggestions(
      legalSpace.searchSuggestions,
      legalSpace.parameterDomains,
    )
    || !validDisabledDiagnostics(legalSpace.disabledDiagnostics, identity)
    || legalSpace.disabledCount !== legalSpace.disabledDiagnostics.length
    || legalSpace.searchAndStrategyExcludedFromAuthority !== true
    || !Array.isArray(legalSpace.candidates)
    || !validContractHash(legalSpace.legalSpaceHash)
    || legalSpace.legalSpaceHash !== contractHash(legalSpaceCore(legalSpace))) return false;
  const expectedCandidates = [
    ...legalSpace.finiteActions.map((entry) => ({
      candidateId: entry.actionKey,
      action: clone(entry.action),
      isEnabled: true,
      score: 0,
      details: {},
      authoritativeIdentity: true,
    })),
    ...clone(legalSpace.searchSuggestions),
  ];
  return sameContract(legalSpace.candidates, expectedCandidates);
}

function validChanceTicketBundle(bundle, core) {
  if (!object(bundle)
    || !exactOrOptionalKeys(bundle, [
      "schemaVersion",
      "matchBindingHash",
      "stateHash",
      "stateRevision",
      "proposalHash",
      "spec",
      "tickets",
      "outcomesHidden",
      "bundleHash",
    ])
    || bundle.schemaVersion !== "starcraft_tmg_chance_bundle_v1"
    || bundle.matchBindingHash !== core.matchBindingHash
    || bundle.stateHash !== core.preStateHash
    || bundle.stateRevision !== core.expectedStateRevision
    || bundle.proposalHash !== core.proposalHash
    || bundle.outcomesHidden !== true
    || !object(bundle.spec)
    || !Array.isArray(bundle.tickets)
    || !nonNegativeSafeInteger(bundle.spec.count)
    || bundle.tickets.length !== bundle.spec.count) return false;
  const { bundleHash, ...body } = bundle;
  if (!validContractHash(bundleHash) || bundleHash !== contractHash(body)) return false;
  return bundle.tickets.every((ticket, index) => (
    object(ticket)
      && ticket.schemaVersion === "starcraft_tmg_chance_ticket_v1"
      && object(ticket.basis)
      && ticket.basis.matchBindingHash === core.matchBindingHash
      && ticket.basis.stateHash === core.preStateHash
      && ticket.basis.stateRevision === core.expectedStateRevision
      && ticket.basis.proposalHash === core.proposalHash
      && ticket.basis.counter === index
      && validContractHash(ticket.commitment)
      && ticket.outcomeHidden === true
  ));
}

function validPreviewResult(core) {
  if (!object(core.result)) return false;
  if (core.chanceTicket === null) {
    return hasExactKeys(core.result, [
      "postStateHash",
      "eventsHash",
      "events",
      "postGameClock",
    ])
      && validContractHash(core.result.postStateHash)
      && validContractHash(core.result.eventsHash)
      && Array.isArray(core.result.events)
      && core.result.eventsHash === contractHash(core.result.events)
      && object(core.result.postGameClock)
      && core.result.postGameClock.transition === core.expectedStateRevision + 1;
  }
  return validChanceTicketBundle(core.chanceTicket, core)
    && hasExactKeys(core.result, [
      "chancePending",
      "postStateHash",
      "eventsHash",
      "events",
      "postGameClock",
    ])
    && core.result.chancePending === true
    && core.result.postStateHash === null
    && core.result.eventsHash === null
    && Array.isArray(core.result.events)
    && core.result.events.length === 0
    && core.result.postGameClock === null;
}

function expectedPreviewEntry(legalSpace, proposal) {
  if (proposal.kind === "finite") {
    return legalSpace.finiteActions.find((entry) => (
      entry.actionKey === proposal.actionKey
    )) || null;
  }
  return legalSpace.parameterDomains.find((entry) => (
    entry.domainId === proposal.domainId
  )) || null;
}

const STAGED_PREVIEW_ACTIONS = {
  fight: new Set(["declare_melee_attack_before_target_reaction", "roll_melee_attack_hit_pool"]),
  ranged_attack: new Set(["declare_ranged_attack_before_target_reaction", "roll_ranged_attack_hit_pool"]),
};

function matchesParameterizedPreviewAction(action, entry, sideKey) {
  const matchesActor = candidate => candidate.sideKey === sideKey
    && (entry.pieceId === undefined || candidate.pieceId === entry.pieceId);
  let candidate = action;
  for (let depth = 0; depth < 8; depth++) {
    if (!object(candidate) || !matchesActor(candidate)) return false;
    if (candidate.actionType === entry.actionType) return true;
    if (!Object.hasOwn(STAGED_PREVIEW_ACTIONS, entry.actionType)
      || !STAGED_PREVIEW_ACTIONS[entry.actionType].has(candidate.actionType)) return false;
    // A target reaction or staged hit pool still binds the underlying attack.
    const source = candidate.sourceAction ?? candidate.attackAction;
    const sourceHash = candidate.sourceAction != null ? candidate.sourceActionHash : candidate.attackActionHash;
    if (!object(source) || sourceHash !== contractHash(source)) return false;
    candidate = source;
  }
  return false;
}

function validPreviewResponse(preview, proposal, legalSpace, projection, roomId) {
  const identity = projectionAuthorityIdentity(projection, roomId);
  const expectedEntry = expectedPreviewEntry(legalSpace, proposal);
  const core = preview?.core;
  const seal = preview?.previewSeal;
  if (!identity
    || !expectedEntry
    || !hasExactKeys(preview, PREVIEW_KEYS)
    || preview.schemaVersion !== `${identity.authorityVersion}.preview`
    || !/^sc-preview-[A-Za-z0-9-]{8,128}$/u.test(String(preview.previewId || ""))
    || !hasExactKeys(core, PREVIEW_CORE_KEYS)
    || core.schemaVersion !== `${identity.authorityVersion}.preview-core`
    || core.gameId !== identity.gameId
    || core.roomId !== identity.roomId
    || core.matchBindingHash !== identity.matchBindingHash
    || core.expectedStateRevision !== identity.stateRevision
    || core.expectedRevision !== identity.stateRevision
    || core.preStateHash !== identity.stateHash
    || core.legalSpaceHash !== legalSpace.legalSpaceHash
    || core.seatKey !== identity.sideKey
    || !object(core.proposal)
    || !object(core.action)
    || core.trainingTruth !== false
    || !validContractHash(core.proposalHash)
    || core.proposalHash !== contractHash(core.proposal)
    || !object(core.confirmationPolicy)
    || !new Set(["direct_gesture", "explicit_human"]).has(
      core.confirmationPolicy.baseClass,
    )
    || typeof core.confirmationPolicy.requiresExplicitHuman !== "boolean"
    || !validPreviewResult(core)
    || !hasExactKeys(seal, REFEREE_SEAL_KEYS)
    || seal.schemaVersion !== "starcraft_tmg_referee_seal_v1"
    || seal.purpose !== "preview"
    || seal.keyId !== identity.refereeKeyId
    || seal.hashAlgorithm !== "sha256"
    || seal.sealAlgorithm !== "hmac-sha256"
    || seal.contentHash !== contractHash({ previewId: preview.previewId, core })
    || !SEAL_MAC_PATTERN.test(String(seal.mac || ""))
    || preview.previewToken !== `${preview.previewId}.${seal.mac}`
    || !hasExactKeys(preview.audit, ["occurredAt"])
    || !Number.isFinite(Date.parse(String(preview.audit.occurredAt || "")))) return false;
  if (proposal.kind === "finite") {
    return core.proposal.kind === "finite"
      && core.proposal.actionKey === proposal.actionKey
      && sameContract(core.action, expectedEntry.action)
      && core.confirmationPolicy.baseClass === expectedEntry.confirmationClass;
  }
  return core.proposal.kind === "parameterized"
    && core.proposal.domainId === proposal.domainId
    && object(core.proposal.parameters)
    && (matchesStarcraftTmgParameterizedPreviewActionV1(core.action, expectedEntry, proposal.parameters)
      || (!projection.matchBinding.releaseBinding?.releaseId?.startsWith("wave4-")
        && matchesParameterizedPreviewAction(core.action, expectedEntry, identity.sideKey)))
    && core.action.sideKey === identity.sideKey
    && (expectedEntry.pieceId === undefined
      || core.action.pieceId === expectedEntry.pieceId)
    && (expectedEntry.confirmationClass === undefined
      || core.confirmationPolicy.baseClass === expectedEntry.confirmationClass);
}

function validReplayResponse(result, projection, roomId) {
  const identity = projectionAuthorityIdentity(projection, roomId, {
    requireSeat: false,
  });
  const replay = result?.replay;
  const envelope = replay?.envelope;
  const finalProjection = replay?.finalProjection;
  const publicFinalViewer = hasExactKeys(finalProjection?.viewer, [
    "roleMode",
    "visibilityScope",
  ])
    && !identity?.sideKey
    && projection?.viewer?.roleMode === "public_observer"
    && projection?.viewer?.visibilityScope === "public"
    && finalProjection.viewer.roleMode === "public_observer"
    && finalProjection.viewer.visibilityScope === "public";
  const seatFinalViewer = hasExactKeys(finalProjection?.viewer, [
    "seatKey",
    "roleMode",
    "visibilityScope",
  ])
    && finalProjection.viewer.seatKey === identity?.sideKey
    && finalProjection.viewer.roleMode === projection?.viewer?.roleMode
    && finalProjection.viewer.visibilityScope
      === projection?.viewer?.visibilityScope;
  const expectedPublicState = {
    schemaVersion: "starcraft_tmg_public_state_summary_v1",
    round: Number.isSafeInteger(projection?.state?.round)
      ? projection.state.round
      : null,
    phase: String(projection?.state?.phase || ""),
    activeSideKey: projection?.state?.activeSideKey === undefined
      ? null
      : projection.state.activeSideKey,
    terminal: projection?.state?.terminal === true,
    gameOver: projection?.state?.gameOver === true,
    winner: projection?.state?.winner === undefined
      ? null
      : projection.state.winner,
    trainingTruth: false,
  };
  if (!identity
    || !exactOrOptionalKeys(result, [
      "schemaVersion",
      "ok",
      "replay",
      "matchesCurrent",
      "receiptCount",
      "checkpointUsedForVerification",
      "replayedTailReceiptCount",
      "trainingTruth",
    ])
    || result.schemaVersion !== VIEWER_REPLAY_RESPONSE_VERSION
    || result.ok !== true
    || result.matchesCurrent !== true
    || result.trainingTruth !== false
    || !nonNegativeSafeInteger(result.receiptCount)
    || !nonNegativeSafeInteger(result.replayedTailReceiptCount)
    || result.replayedTailReceiptCount > result.receiptCount
    || typeof result.checkpointUsedForVerification !== "boolean"
    || !object(replay)
    || !hasExactKeys(replay, [
      "schemaVersion",
      "appliedCount",
      "checkpointStateRevision",
      "envelope",
      "finalProjection",
      "silentCompatibilityUsed",
      "trainingTruth",
    ])
    || replay.schemaVersion !== VIEWER_REPLAY_BUNDLE_VERSION
    || !nonNegativeSafeInteger(replay.appliedCount)
    || !nonNegativeSafeInteger(replay.checkpointStateRevision)
    || replay.appliedCount !== result.replayedTailReceiptCount
    || replay.checkpointStateRevision + replay.appliedCount
      !== identity.stateRevision
    || result.receiptCount !== identity.stateRevision
    || result.checkpointUsedForVerification
      !== (replay.checkpointStateRevision > 0)
    || replay.silentCompatibilityUsed !== false
    || replay.trainingTruth !== false
    || !object(envelope)
    || !hasExactKeys(envelope, [
      "schemaVersion",
      "gameId",
      "roomId",
      "matchBindingHash",
      "stateRevision",
      "revision",
      "stateHash",
      "journalHeadHash",
      "state",
      "trainingTruth",
    ])
    || envelope.schemaVersion !== "starcraft_tmg_viewer_envelope_summary_v1"
    || envelope.gameId !== identity.gameId
    || envelope.roomId !== identity.roomId
    || envelope.matchBindingHash !== identity.matchBindingHash
    || envelope.stateRevision !== identity.stateRevision
    || envelope.revision !== identity.stateRevision
    || envelope.stateHash !== identity.stateHash
    || envelope.journalHeadHash !== identity.journalHeadHash
    || envelope.trainingTruth !== false
    || !sameContract(envelope.state, expectedPublicState)
    || !hasExactKeys(finalProjection, [
      "schemaVersion",
      "viewer",
      "room",
      "matchBinding",
      "authorityVersion",
      "state",
      "training",
    ])
    || finalProjection.schemaVersion
      !== REPLAY_FINAL_PROJECTION_VERSION
    || finalProjection.authorityVersion !== identity.authorityVersion
    || (!seatFinalViewer && !publicFinalViewer)
    || !sameContract(finalProjection.room, envelope)
    || !sameContract(finalProjection.matchBinding, projection.matchBinding)
    || !sameReplayState(finalProjection.state, projection.state)
    || containsProjectionSecretKey(finalProjection.state)
    || !sameContract(finalProjection.training, projection.training)) return false;
  return true;
}

function replayRevisionAheadOfProjection(result, projection, roomId) {
  const identity = projectionAuthorityIdentity(projection, roomId, {
    requireSeat: false,
  });
  const replay = result?.replay;
  const envelope = replay?.envelope;
  return Boolean(identity)
    && result?.schemaVersion === VIEWER_REPLAY_RESPONSE_VERSION
    && result?.matchesCurrent === true
    && replay?.schemaVersion === VIEWER_REPLAY_BUNDLE_VERSION
    && envelope?.schemaVersion === "starcraft_tmg_viewer_envelope_summary_v1"
    && envelope?.gameId === identity.gameId
    && envelope?.roomId === identity.roomId
    && envelope?.matchBindingHash === identity.matchBindingHash
    && nonNegativeSafeInteger(envelope?.stateRevision)
    && envelope.stateRevision > identity.stateRevision;
}

function utf8Length(value) {
  let bytes = 0;
  for (const character of String(value)) {
    const point = character.codePointAt(0);
    bytes += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
  }
  return bytes;
}

function nonEmpty(value, field, maxLength = 4096) {
  const normalized = String(value || "").trim();
  if (!normalized || normalized.length > maxLength) {
    throw Object.assign(new Error(`${field} is required and bounded`), { code: "CLIENT_INPUT_INVALID", details: { field } });
  }
  return normalized;
}

function accessToken(value, field) {
  const normalized = nonEmpty(value, field, 43);
  if (!ACCESS_TOKEN_PATTERN.test(normalized)) {
    throw Object.assign(new Error(`${field} must be a 256-bit base64url capability`), {
      code: "CLIENT_INPUT_INVALID",
      details: { field },
    });
  }
  return normalized;
}

function roomIdentifier(value, field) {
  const normalized = nonEmpty(value, field, 128);
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/u.test(normalized)) {
    throw Object.assign(new Error(`${field} must be a bounded URL-safe identifier`), {
      code: "CLIENT_INPUT_INVALID",
      details: { field },
    });
  }
  return normalized;
}

function assertBoundedJson(value) {
  let serialized;
  try {
    serialized = JSON.stringify(value);
  } catch {
    throw Object.assign(new Error("client input is not JSON representable"), { code: "CLIENT_INPUT_INVALID" });
  }
  if (utf8Length(serialized) > MAX_INPUT_BYTES) {
    throw Object.assign(new Error("client input exceeded the configured limit"), { code: "CLIENT_INPUT_TOO_LARGE" });
  }
}

function validateBootstrap(input) {
  assertNoAuthorityFields(input);
  assertExactKeys(input, ["route", "principal", "surface", "locale"], "bootstrap");
  assertExactKeys(input.route, ["roomId"], "bootstrap.route");
  const principal = input.principal || {};
  assertExactKeys(principal, ["seatToken", "access"], "bootstrap.principal");
  const hasSeatToken = Object.prototype.hasOwnProperty.call(principal, "seatToken");
  const hasAccess = Object.prototype.hasOwnProperty.call(principal, "access");
  if (hasSeatToken && hasAccess) {
    throw Object.assign(new Error("bootstrap principal must use one credential variant"), {
      code: "CLIENT_PRINCIPAL_AMBIGUOUS",
    });
  }
  let access = null;
  if (hasAccess) {
    assertExactKeys(principal.access, ["kind", "token"], "bootstrap.principal.access");
    const kind = String(principal.access.kind || "").trim();
    if (!ACCESS_KINDS.has(kind)) {
      throw Object.assign(new Error("bootstrap access kind is unsupported"), { code: "CLIENT_INPUT_INVALID" });
    }
    access = { kind, token: accessToken(principal.access.token, "bootstrap.principal.access.token") };
  }
  const surface = String(input.surface || "expo_web");
  if (!SURFACES.has(surface)) throw Object.assign(new Error("unsupported client surface"), { code: "CLIENT_INPUT_INVALID" });
  const normalized = {
    roomId: roomIdentifier(input.route.roomId, "bootstrap.route.roomId"),
    seatToken: hasSeatToken ? nonEmpty(principal.seatToken, "bootstrap.principal.seatToken") : "",
    access,
    surface,
    locale: String(input.locale || "en").slice(0, 32),
  };
  assertBoundedJson(input);
  return normalized;
}

function validateIntent(
  input,
  characterPresentationEnabled = false,
  sourceLocalizationEnabled = false,
) {
  assertNoAuthorityFields(input);
  if (!object(input)
    || !INTENT_KEYS[input.type]
    || (!characterPresentationEnabled && CHARACTER_INTENT_TYPES.has(input.type))
    || (!sourceLocalizationEnabled && SOURCE_INTENT_TYPES.has(input.type))) {
    throw Object.assign(new Error(`unsupported client intent: ${input?.type || ""}`), { code: "CLIENT_INTENT_UNSUPPORTED" });
  }
  assertExactKeys(input, INTENT_KEYS[input.type], "intent");
  const intent = { type: input.type };
  if (input.type === "read_model_los") {
    intent.sourceModelId = nonEmpty(input.sourceModelId, "intent.sourceModelId");
    intent.targetModelId = nonEmpty(input.targetModelId, "intent.targetModelId");
  }
  if (input.type === "preview_finite") intent.actionKey = nonEmpty(input.actionKey, "intent.actionKey");
  if (input.type === "preview_parameterized") {
    intent.domainId = nonEmpty(input.domainId, "intent.domainId");
    if (!object(input.parameters)) throw Object.assign(new Error("intent.parameters must be an object"), { code: "CLIENT_INPUT_INVALID" });
    intent.parameters = clone(input.parameters);
  }
  if (input.type === "confirm_and_apply_preview") intent.previewId = nonEmpty(input.previewId, "intent.previewId");
  if (input.type === "select_character_persona") {
    intent.personaWorldbookId = nonEmpty(
      input.personaWorldbookId,
      "intent.personaWorldbookId",
    );
  }
  if (input.type === "set_character_spoiler_access") {
    if (typeof input.enabled !== "boolean") {
      throw Object.assign(new Error("intent.enabled must be boolean"), {
        code: "CLIENT_INPUT_INVALID",
      });
    }
    intent.enabled = input.enabled;
  }
  assertBoundedJson(intent);
  return intent;
}

function operationalLifecycle(snapshot) {
  return snapshot.online === true && snapshot.visibility === "active";
}

function scrubCredentialMaterial(value, sensitiveValues = new Set()) {
  if (Array.isArray(value)) return value.map((entry) => scrubCredentialMaterial(entry, sensitiveValues));
  if (!object(value)) {
    if (typeof value !== "string") return clone(value);
    for (const secret of sensitiveValues) {
      if (secret && value.includes(secret)) return "[credential-redacted]";
    }
    return value;
  }
  const safe = {};
  for (const [key, entry] of Object.entries(value)) {
    if (ACCESS_SECRET_KEYS.has(normalizedKey(key))) continue;
    safe[key] = scrubCredentialMaterial(entry, sensitiveValues);
  }
  return safe;
}

function containsProjectionSecretKey(value) {
  if (Array.isArray(value)) return value.some(containsProjectionSecretKey);
  if (!object(value)) return false;
  return Object.entries(value).some(([key, entry]) => (
    PROJECTION_SECRET_KEYS.has(normalizedKey(key)) || containsProjectionSecretKey(entry)
  ));
}

function safeErrorDetails(error, sensitiveValues = new Set()) {
  return error?.details && object(error.details)
    ? scrubCredentialMaterial(error.details, sensitiveValues)
    : {};
}

function receiptReference(receipt) {
  if (!object(receipt)) return null;
  return {
    schemaVersion: "starcraft_tmg_client_receipt_reference_v1",
    journalHash: String(receipt.journalHash || ""),
    preStateRevision: Number(receipt.preStateRevision),
    postStateRevision: Number(receipt.postStateRevision),
    postStateHash: String(receipt.postStateHash || ""),
    matchBindingHash: String(receipt.matchBindingHash || ""),
    refereeSignature: clone(receipt.refereeSignature || null),
    presentationCueBatch: projectStarcraftTmgValidatedReceiptCuesV1(receipt),
    trainingTruth: false,
  };
}

const TRANSITION_RECEIPT_KEYS = Object.freeze([
  "schemaVersion", "gameId", "roomId", "matchBindingHash",
  "previousJournalHash", "privateJournalSequence", "preStateRevision",
  "postStateRevision", "preRevision", "postRevision", "preStateHash",
  "postStateHash", "legalSpaceHash", "proposal", "proposalHash", "action",
  "previewContentHash", "confirmationPolicy", "confirmationProofHash",
  "applyingSeatKey", "applyingGrantId", "controlLeaseId", "leaseFence",
  "idempotencyKeyHash", "preGameClock", "postGameClock", "chanceReveal",
  "eventsHash", "events", "manualAdjudication", "eligibleForTraining",
  "trainingTruth", "refereeSignature", "journalHash", "audit",
]);
const REFEREE_SIGNATURE_KEYS = Object.freeze([
  "schemaVersion", "purpose", "keyId", "canonicalization", "hashAlgorithm",
  "signatureAlgorithm", "contentHash", "signature",
]);
const VIEWER_ENVELOPE_KEYS = Object.freeze([
  "schemaVersion", "gameId", "roomId", "matchBindingHash", "stateRevision",
  "revision", "stateHash", "journalHeadHash", "state", "trainingTruth",
]);

function publicStateSummaryFromProjection(state = {}) {
  return {
    schemaVersion: "starcraft_tmg_public_state_summary_v1",
    round: Number.isSafeInteger(state.round) ? state.round : null,
    phase: String(state.phase || ""),
    activeSideKey: state.activeSideKey === undefined ? null : state.activeSideKey,
    terminal: state.terminal === true,
    gameOver: state.gameOver === true,
    winner: state.winner === undefined ? null : state.winner,
    trainingTruth: false,
  };
}

function structurallyValidTransitionReceipt(receipt, {
  projection,
  pendingPreview,
  controlLease,
  idempotencyKey,
}) {
  const identity = projectionAuthorityIdentity(projection, projection?.room?.roomId);
  if (!identity || !hasExactKeys(receipt, TRANSITION_RECEIPT_KEYS)) return false;
  const { journalHash, refereeSignature, audit, ...core } = receipt;
  return receipt.schemaVersion === `${identity.authorityVersion}.receipt`
    && receipt.gameId === identity.gameId
    && receipt.roomId === identity.roomId
    && receipt.matchBindingHash === identity.matchBindingHash
    && receipt.previousJournalHash === identity.journalHeadHash
    && receipt.privateJournalSequence === receipt.postStateRevision
    && receipt.preStateRevision === identity.stateRevision
    && receipt.postStateRevision === identity.stateRevision + 1
    && receipt.preRevision === identity.stateRevision
    && receipt.postRevision === identity.stateRevision + 1
    && receipt.preStateHash === identity.stateHash
    && validContractHash(receipt.postStateHash)
    && receipt.legalSpaceHash === pendingPreview?.core?.legalSpaceHash
    && sameContract(receipt.proposal, pendingPreview?.core?.proposal)
    && receipt.proposalHash === pendingPreview?.core?.proposalHash
    && receipt.proposalHash === contractHash(receipt.proposal)
    && sameContract(receipt.action, pendingPreview?.core?.action)
    && receipt.previewContentHash === pendingPreview?.previewSeal?.contentHash
    && sameContract(receipt.confirmationPolicy, pendingPreview?.core?.confirmationPolicy)
    && (receipt.confirmationProofHash === null || validContractHash(receipt.confirmationProofHash))
    && receipt.applyingSeatKey === identity.sideKey
    && receipt.applyingGrantId === projection.viewer.grantId
    && receipt.controlLeaseId === controlLease?.leaseId
    && receipt.leaseFence === controlLease?.leaseFence
    && receipt.idempotencyKeyHash === contractHash({
      roomId: identity.roomId,
      idempotencyKey,
    })
    && sameContract(receipt.preGameClock, projection.state.gameClock)
    && validContractHash(receipt.eventsHash)
    && receipt.eventsHash === contractHash(receipt.events)
    && typeof receipt.manualAdjudication === "boolean"
    && receipt.eligibleForTraining === false
    && receipt.trainingTruth === false
    && hasExactKeys(refereeSignature, REFEREE_SIGNATURE_KEYS)
    && refereeSignature.schemaVersion === "starcraft_tmg_referee_signature_v1"
    && refereeSignature.purpose === "accepted_receipt"
    && refereeSignature.keyId === identity.refereeKeyId
    && refereeSignature.canonicalization === "RFC8785"
    && refereeSignature.hashAlgorithm === "sha256"
    && refereeSignature.signatureAlgorithm === "ed25519"
    && refereeSignature.contentHash === contractHash(core)
    && ED25519_SIGNATURE_PATTERN.test(String(refereeSignature.signature || ""))
    && journalHash === contractHash({ receipt: core, refereeSignature })
    && hasExactKeys(audit, ["occurredAt"])
    && Number.isFinite(Date.parse(String(audit.occurredAt || "")));
}

function validViewerEnvelopeSummary(envelope, expected) {
  return hasExactKeys(envelope, VIEWER_ENVELOPE_KEYS)
    && envelope.schemaVersion === "starcraft_tmg_viewer_envelope_summary_v1"
    && envelope.gameId === expected.gameId
    && envelope.roomId === expected.roomId
    && envelope.matchBindingHash === expected.matchBindingHash
    && envelope.stateRevision === expected.stateRevision
    && envelope.revision === expected.stateRevision
    && envelope.stateHash === expected.stateHash
    && envelope.journalHeadHash === expected.journalHeadHash
    && envelope.trainingTruth === false
    && object(envelope.state);
}

function validApplyResponseBeforeRefresh(result, context) {
  const receipt = result?.receipt;
  return exactOrOptionalKeys(result, [
    "schemaVersion", "ok", "receipt", "envelope", "trainingTruth",
  ], ["room", "checkpoint", "idempotentReplay"])
    && result.schemaVersion === VIEWER_APPLY_RESPONSE_VERSION
    && result.ok === true
    && result.trainingTruth === false
    && (result.idempotentReplay === undefined
      || typeof result.idempotentReplay === "boolean")
    && (result.room === undefined || (object(result.room)
      && result.room.roomId === receipt?.roomId
      && result.room.matchBindingHash === receipt?.matchBindingHash
      && result.room.stateRevision === receipt?.postStateRevision
      && result.room.stateHash === receipt?.postStateHash
      && result.room.journalHeadHash === receipt?.journalHash
      && result.room.trainingTruth === false))
    && (result.checkpoint === null || result.checkpoint === undefined
      || (hasExactKeys(result.checkpoint, ["checkpointHash", "stateRevision"])
        && validContractHash(result.checkpoint.checkpointHash)
        && result.checkpoint.stateRevision === receipt?.postStateRevision))
    && structurallyValidTransitionReceipt(receipt, context)
    && validViewerEnvelopeSummary(result.envelope, {
      gameId: receipt.gameId,
      roomId: receipt.roomId,
      matchBindingHash: receipt.matchBindingHash,
      stateRevision: receipt.postStateRevision,
      stateHash: receipt.postStateHash,
      journalHeadHash: receipt.journalHash,
    });
}

function applyResponseMatchesRefreshedProjection(result, projection) {
  const receipt = result.receipt;
  const identity = projectionAuthorityIdentity(projection, receipt.roomId);
  return Boolean(identity)
    && identity.stateRevision === receipt.postStateRevision
    && identity.stateHash === receipt.postStateHash
    && identity.journalHeadHash === receipt.journalHash
    && sameContract(receipt.postGameClock, projection.state.gameClock)
    && sameContract(
      result.envelope.state,
      publicStateSummaryFromProjection(projection.state),
    );
}

function applyResponsePrecedesRefreshedProjection(result, projection) {
  const receipt = result?.receipt;
  const identity = projectionAuthorityIdentity(projection, receipt?.roomId);
  return Boolean(identity)
    && receipt?.gameId === identity.gameId
    && receipt?.roomId === identity.roomId
    && receipt?.matchBindingHash === identity.matchBindingHash
    && nonNegativeSafeInteger(receipt?.postStateRevision)
    && identity.stateRevision > receipt.postStateRevision
    && nonNegativeSafeInteger(projection?.room?.acceptedReceiptCount)
    && projection.room.acceptedReceiptCount >= receipt.postStateRevision;
}

function replayReference(replayResult) {
  return {
    schemaVersion: "starcraft_tmg_client_replay_reference_v1",
    matchesCurrent: replayResult.matchesCurrent === true,
    receiptCount: Number(replayResult.receiptCount || 0),
    checkpointUsedForVerification: replayResult.checkpointUsedForVerification === true,
    replayedTailReceiptCount: Number(replayResult.replayedTailReceiptCount || 0),
    stateRevision: Number(replayResult.replay?.envelope?.stateRevision || 0),
    stateHash: String(replayResult.replay?.envelope?.stateHash || ""),
    journalHeadHash: String(replayResult.replay?.envelope?.journalHeadHash || ""),
    trainingTruth: false,
  };
}

function accessReceiptReference(receipt, kind) {
  if (!object(receipt)) return null;
  const safe = scrubCredentialMaterial(receipt);
  return {
    ...safe,
    schemaVersion: "starcraft_tmg_client_access_receipt_reference_v1",
    authoritySchemaVersion: String(receipt.schemaVersion || ""),
    kind,
    clientVerification: {
      schemaVersion: "starcraft_tmg_client_access_receipt_verification_scope_v1",
      scope: "structure_hash_and_session_binding_only",
      ed25519SignatureStructureBound: true,
      hmacSealStructureBound: true,
      trustedPublicKeyCryptographicallyVerified: false,
      serverHmacCryptographicallyVerified: false,
      authoritativeVerificationRequired: true,
      trainingTruth: false,
    },
    trainingTruth: false,
  };
}

// The portable client has neither a trusted referee public-key resolver nor the
// server HMAC secret. This therefore validates canonical structure, hashes and
// session bindings only; it must never be described as Ed25519/HMAC proof
// verification. The authoritative service remains responsible for crypto.verify.
function structurallyValidAuthorityAccessReceipt(receipt, {
  kind,
  operation,
  roomId,
  matchBinding = null,
}) {
  if (!object(receipt)) return false;
  const { receiptHash, refereeSignature, accessSeal, ...content } = receipt;
  const expectedTokenKind = kind === "invite" ? "invite" : "seat_recovery";
  const sealBasis = { content, receiptHash, refereeSignature };
  const signatureKeys = [
    "schemaVersion",
    "purpose",
    "keyId",
    "canonicalization",
    "hashAlgorithm",
    "signatureAlgorithm",
    "contentHash",
    "signature",
  ];
  const sealKeys = [
    "schemaVersion",
    "purpose",
    "keyId",
    "hashAlgorithm",
    "sealAlgorithm",
    "contentHash",
    "mac",
  ];
  const structureValid = receipt.schemaVersion === "starcraft_tmg_room_access_receipt_v1"
    && receipt.operation === operation
    && receipt.roomId === roomId
    && receipt.tokenKind === expectedTokenKind
    && /^[a-f0-9]{64}$/u.test(String(receipt.matchBindingHash || ""))
    && String(receipt.refereeKeyId || "").length > 0
    && String(receipt.refereeKeyId || "").length <= 256
    && validAccessRevisions(receipt.preRevisions)
    && validAccessRevisions(receipt.postRevisions)
    && receipt.postRevisions.roomRevision === receipt.preRevisions.roomRevision + 1
    && receipt.postRevisions.stateRevision === receipt.preRevisions.stateRevision
    && receipt.postRevisions.privateJournalSequence === receipt.preRevisions.privateJournalSequence + 1
    && receipt.postRevisions.seatRecoveryRevision === receipt.preRevisions.seatRecoveryRevision + 1
    && /^[a-f0-9]{64}$/.test(String(receiptHash || ""))
    && receiptHash === hashStarcraftTmgClientContract({ content, refereeSignature })
    && hasExactKeys(refereeSignature, signatureKeys)
    && refereeSignature?.schemaVersion === "starcraft_tmg_referee_signature_v1"
    && refereeSignature?.purpose === "room_access_receipt"
    && refereeSignature?.canonicalization === "RFC8785"
    && refereeSignature?.hashAlgorithm === "sha256"
    && refereeSignature?.signatureAlgorithm === "ed25519"
    && refereeSignature?.keyId === receipt.refereeKeyId
    && refereeSignature?.contentHash === hashStarcraftTmgClientContract(content)
    && /^[A-Za-z0-9_-]{86}$/u.test(String(refereeSignature?.signature || ""))
    && hasExactKeys(accessSeal, sealKeys)
    && accessSeal?.schemaVersion === "starcraft_tmg_referee_seal_v1"
    && accessSeal?.purpose === "room_access_receipt"
    && accessSeal?.hashAlgorithm === "sha256"
    && accessSeal?.sealAlgorithm === "hmac-sha256"
    && accessSeal?.keyId === receipt.refereeKeyId
    && accessSeal?.contentHash === hashStarcraftTmgClientContract(sealBasis)
    && /^[A-Za-z0-9_-]{43}$/u.test(String(accessSeal?.mac || ""))
    && /^[a-f0-9]{64}$/.test(String(receipt.refereePublicKeyFingerprint || ""))
    && receipt.trainingTruth === false;
  if (!structureValid) return false;
  if (!matchBinding) return true;
  return matchBinding.roomId === roomId
    && matchBinding.bindingHash === receipt.matchBindingHash
    && matchBinding.refereeKeyId === receipt.refereeKeyId
    && matchBinding.refereePublicKeyFingerprint === receipt.refereePublicKeyFingerprint;
}

function roomBoundTokenDigest(roomId, rawToken, tokenKind) {
  if (tokenKind === "seat_grant") {
    return hashStarcraftTmgClientContract({
      schemaVersion: "starcraft_tmg_seat_token_digest_v1",
      roomId,
      token: rawToken,
    });
  }
  return hashStarcraftTmgClientContract({
    schemaVersion: "starcraft_tmg_room_bound_token_digest_v1",
    roomId,
    tokenKind,
    token: rawToken,
  });
}

function unclaimedControl(status = "unclaimed") {
  return {
    schemaVersion: "starcraft_tmg_client_control_summary_v1",
    status,
    claimedAt: null,
    roomRevision: null,
    leaseFence: null,
    sessionBindingHash: null,
    trainingTruth: false,
  };
}

function characterStatus(status = "unbound", details = {}) {
  return {
    schemaVersion: "starcraft_tmg_client_character_status_v2",
    status,
    rejectionCode: details.rejectionCode || null,
    lastSynchronizedAt: details.lastSynchronizedAt || null,
    readOnly: details.readOnly === true,
    trainingTruth: false,
  };
}

function sourceLocalizationStatus(status = "not_loaded", details = {}) {
  return {
    schemaVersion: "starcraft_tmg_client_source_localization_status_v1",
    status,
    rejectionCode: details.rejectionCode || null,
    source: details.source || "none",
    roomBinding: details.roomBinding || "not_bound",
    lastSynchronizedAt: details.lastSynchronizedAt || null,
    readOnly: true,
    rawContentAvailable: false,
    legacyFallbackUsed: false,
    trainingTruth: false,
  };
}

function historicalRulesStatus(status = "not_loaded", details = {}) {
  return {
    schemaVersion: "starcraft_tmg_client_historical_rules_status_v1",
    status,
    rejectionCode: details.rejectionCode || null,
    artifactHash: details.artifactHash || null,
    readOnly: true,
    silentCompatibilityUsed: false,
    trainingTruth: false,
  };
}

function validatedHistoricalRulesDisplay(result, roomProjection) {
  const expected = roomProjection?.matchBinding?.rulesDisplayBinding;
  if (!hasExactKeys(result, ["ok", "binding", "content", "trainingTruth"])
    || result.ok !== true
    || result.trainingTruth !== false
    || !hasExactKeys(result.binding, RULES_DISPLAY_BINDING_KEYS)
    || !sameContract(result.binding, expected)
    || !["text/markdown", "text/plain"].includes(result.binding.mediaType)
    || typeof result.content !== "string"
    || utf8Length(result.content) > MAX_INPUT_BYTES
    || hashStarcraftTmgClientContract(result.content) !== result.binding.artifactHash) {
    return null;
  }
  const body = {
    schemaVersion: "starcraft_tmg_client_historical_rules_display_v1",
    roomId: roomProjection.room.roomId,
    matchBindingHash: roomProjection.matchBinding.bindingHash,
    binding: clone(result.binding),
    content: result.content,
    readOnly: true,
    silentCompatibilityUsed: false,
    mayAffectRules: false,
    trainingTruth: false,
  };
  return deepFreeze({
    ...body,
    displayHash: hashStarcraftTmgClientContract(body),
  });
}

function validateCharacterSelectionResponseV3(result, context) {
  const responseKeys = [
    "ok",
    "schemaVersion",
    "operation",
    "requestBinding",
    "transition",
    "projection",
    "eventReceipt",
    "room",
    "trainingTruth",
    "responseHash",
  ];
  const requestKeys = [
    "schemaVersion",
    "roomId",
    "principalScopeHash",
    "operation",
    "expectedRevision",
    "previousStateHash",
    "requestedPersonaWorldbookId",
    "enabled",
    "requestHash",
  ];
  const transitionKeys = [
    "schemaVersion",
    "previousRevision",
    "previousStateHash",
    "nextRevision",
    "nextStateHash",
    "selectorEventReceiptHash",
    "selectorEvent",
    "ceilingPolicy",
    "transitionHash",
  ];
  const receiptKeys = [
    "schemaVersion",
    "previousStateHash",
    "nextStateHash",
    "eventHash",
    "rulesAuthority",
    "roomMutationAuthority",
    "trainingTruth",
    "receiptHash",
  ];
  if (!hasExactKeys(result, responseKeys)
    || result.ok !== true
    || result.schemaVersion !== "starcraft_tmg_character_selection_response_v3"
    || result.operation !== context.operation
    || result.trainingTruth !== false) return null;
  const { responseHash, ...responseCore } = result;
  if (!validContractHash(responseHash)
    || responseHash !== hashStarcraftTmgClientContract(responseCore)) return null;
  const requestBinding = result.requestBinding;
  if (!hasExactKeys(requestBinding, requestKeys)) return null;
  const { requestHash, ...requestCore } = requestBinding;
  const personaIntent = context.operation === "select_persona";
  if (requestBinding.schemaVersion !== "starcraft_tmg_character_selection_request_binding_v1"
    || requestBinding.roomId !== context.roomId
    || requestBinding.principalScopeHash !== context.principalScopeHash
    || requestBinding.operation !== context.operation
    || requestBinding.expectedRevision !== context.expectedRevision
    || requestBinding.previousStateHash !== context.previousStateHash
    || requestBinding.requestedPersonaWorldbookId !== (personaIntent ? context.personaWorldbookId : null)
    || requestBinding.enabled !== (personaIntent ? null : context.enabled)
    || requestHash !== hashStarcraftTmgClientContract(requestCore)) return null;
  const transition = result.transition;
  if (!hasExactKeys(transition, transitionKeys)) return null;
  const { transitionHash, ...transitionCore } = transition;
  if (transition.schemaVersion !== "starcraft_tmg_character_selection_transition_v1"
    || transition.previousRevision !== context.expectedRevision
    || transition.previousStateHash !== context.previousStateHash
    || transition.nextRevision !== context.expectedRevision + 1
    || !validContractHash(transition.nextStateHash)
    || !validContractHash(transition.selectorEventReceiptHash)
    || transition.ceilingPolicy !== (personaIntent ? null : (context.enabled ? "full" : "default"))
    || transitionHash !== hashStarcraftTmgClientContract(transitionCore)) return null;
  const receipt = result.eventReceipt;
  if (!hasExactKeys(receipt, receiptKeys)) return null;
  const { receiptHash, ...receiptCore } = receipt;
  const expectedSelectorEvent = personaIntent
    ? {
      type: "select_persona",
      personaWorldbookId: context.personaWorldbookId,
      expectedRevision: context.expectedRevision,
      occurredAt: transition.selectorEvent?.occurredAt,
    }
    : {
      type: "set_ceilings",
      spoilerCeilingRank: context.enabled
        ? CHARACTER_FULL_CEILING_RANK
        : CHARACTER_DEFAULT_CEILING_RANK,
      knowledgeCeilingRank: context.enabled
        ? CHARACTER_FULL_CEILING_RANK
        : CHARACTER_DEFAULT_CEILING_RANK,
      expectedRevision: context.expectedRevision,
      occurredAt: transition.selectorEvent?.occurredAt,
    };
  if (!hasExactKeys(transition.selectorEvent, Object.keys(expectedSelectorEvent))
    || !Number.isFinite(Date.parse(String(transition.selectorEvent.occurredAt || "")))
    || hashStarcraftTmgClientContract(transition.selectorEvent)
      !== hashStarcraftTmgClientContract(expectedSelectorEvent)
    || receipt.schemaVersion !== CHARACTER_SELECTOR_RECEIPT_VERSION
    || receipt.previousStateHash !== context.previousStateHash
    || receipt.nextStateHash !== transition.nextStateHash
    || receipt.rulesAuthority !== "external_rules_service"
    || receipt.roomMutationAuthority !== false
    || receipt.trainingTruth !== false
    || receipt.eventHash !== hashStarcraftTmgClientContract(expectedSelectorEvent)
    || receiptHash !== hashStarcraftTmgClientContract(receiptCore)
    || receiptHash !== transition.selectorEventReceiptHash) return null;
  if (!object(result.room)
    || result.room.roomId !== context.roomId
    || !Number.isSafeInteger(result.room.roomRevision)
    || result.room.roomRevision <= context.previousRoomRevision) return null;
  let projection;
  try {
    projection = assertStarcraftTmgClientCharacterProjectionV2(
      result.projection,
      context.principalScopeHash,
    );
  } catch {
    return null;
  }
  if (projection.releaseChannel !== "development_internal"
    || projection.selector.revision !== transition.nextRevision
    || projection.selector.stateHash !== transition.nextStateHash
    || projection.bindings.selectorRevision !== transition.nextRevision
    || projection.bindings.selectorStateHash !== transition.nextStateHash
    || (personaIntent
      && projection.selector.selectedPersonaWorldbookId !== context.personaWorldbookId)
    || (!personaIntent && context.enabled === true
      && projection.selector.fullCatalogueRevealed !== true)
    || (!personaIntent && context.enabled === false
      && projection.selector.fullCatalogueRevealed !== false)
    || (!personaIntent
      && projection.selector.spoilerCeilingRank !== (context.enabled
        ? CHARACTER_FULL_CEILING_RANK
        : CHARACTER_DEFAULT_CEILING_RANK))
    || (!personaIntent
      && projection.selector.knowledgeCeilingRank !== (context.enabled
        ? CHARACTER_FULL_CEILING_RANK
        : CHARACTER_DEFAULT_CEILING_RANK))
    || (personaIntent
      && (projection.selector.spoilerCeilingRank !== context.previousSpoilerCeilingRank
        || projection.selector.knowledgeCeilingRank !== context.previousKnowledgeCeilingRank
        || projection.selector.fullCatalogueRevealed !== context.previousFullCatalogueRevealed))) return null;
  return { projection, transition, roomRevision: result.room.roomRevision };
}

function claimedControl(result, claimedAt, clientSessionId) {
  return {
    schemaVersion: "starcraft_tmg_client_control_summary_v1",
    status: "claimed",
    claimedAt,
    roomRevision: Number.isInteger(Number(result?.room?.roomRevision))
      ? Number(result.room.roomRevision)
      : null,
    leaseFence: Number(result?.controlLease?.leaseFence),
    sessionBindingHash: hashStarcraftTmgClientContract({
      schemaVersion: "starcraft_tmg_client_session_binding_v1",
      sessionId: clientSessionId,
    }),
    trainingTruth: false,
  };
}

function randomOperationalId(prefix) {
  if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else {
    fallbackOperationalIdCounter += 1;
    const seed = `${Date.now()}-${fallbackOperationalIdCounter}-${prefix}`;
    const hash = hashStarcraftTmgClientContract(seed);
    for (let index = 0; index < bytes.length; index += 1) bytes[index] = Number.parseInt(hash.slice(index * 2, index * 2 + 2), 16);
  }
  return `${prefix}-${[...bytes].map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

export function createStarcraftTmgClientDomain(options = {}) {
  const transport = assertStarcraftTmgAuthoritativeTransportPort(options.transport);
  const projectionStore = assertStarcraftTmgProjectionStorePort(options.projectionStore);
  const lifecycle = assertStarcraftTmgLifecyclePort(options.lifecycle);
  const characterPresentationEnabled = options.enableCharacterPresentation === true;
  const sourceLocalizationEnabled = options.enableSourceLocalization === true;
  const sourceProjectionPort = sourceLocalizationEnabled
    ? assertStarcraftTmgSourceProjectionPort(options.sourceProjectionPort)
    : null;
  const now = typeof options.now === "function" ? options.now : () => new Date().toISOString();
  const createId = typeof options.createId === "function" ? options.createId : randomOperationalId;
  const clientSessionId = createId("sc-client-session");
  const listeners = new Set();
  const sensitiveValues = new Set();
  // This bounded registry contains blocked scopes only. Entries are never
  // evicted: once full, binding a new scope fails closed until one of the
  // recorded scopes completes authoritative refresh -> Replay revalidation.
  const replayIntegrityByScope = new Map();
  let binding = null;
  let bindingCredential = "";
  let controlLeaseReference = null;
  let lifecycleUnsubscribe = null;
  let operationQueue = Promise.resolve();
  let auxiliaryReadQueue = Promise.resolve();
  let internal = {
    clientRevision: 0,
    phase: "unbound",
    locator: null,
    principalScopeHash: null,
    surface: null,
    locale: null,
    lifecycle: clone(lifecycle.read()),
    roomProjection: null,
    characterPresentation: null,
    characterOfflineSnapshot: null,
    characterStatus: characterStatus(),
    sourceLocalization: null,
    sourceLocalizationStatus: sourceLocalizationStatus(),
    historicalRulesDisplay: null,
    historicalRulesStatus: historicalRulesStatus(),
    legalSpace: null,
    battleWorkbench: null,
    pendingPreview: null,
    lastReceipt: null,
    replay: null,
    control: unclaimedControl(),
    accessReceipt: null,
    integrity: {
      schemaVersion: "starcraft_tmg_client_replay_integrity_latch_v1",
      replayBlocked: false,
      reason: null,
      blockedAtStateRevision: null,
      recoveryPhase: "clear",
      trainingTruth: false,
    },
    rejection: null,
    recovery: {
      cacheStatus: "not_checked",
      source: "none",
      authoritativeOutcomeUncertain: false,
      lastSynchronizedAt: null,
    },
    trainingTruth: false,
  };
  let currentView = null;

  function buildView() {
    const schemaVersion = characterPresentationEnabled && sourceLocalizationEnabled
      ? STARCRAFT_TMG_CLIENT_CHARACTER_SOURCE_EXTENSION_VERSION
      : characterPresentationEnabled
        ? STARCRAFT_TMG_CLIENT_CHARACTER_EXTENSION_VERSION
        : sourceLocalizationEnabled
          ? STARCRAFT_TMG_CLIENT_SOURCE_EXTENSION_VERSION
          : STARCRAFT_TMG_CLIENT_DOMAIN_VERSION;
    const core = {
      schemaVersion: `${schemaVersion}.view`,
      clientRevision: internal.clientRevision,
      phase: internal.phase,
      locator: clone(internal.locator),
      surface: internal.surface,
      locale: internal.locale,
      lifecycle: clone(internal.lifecycle),
      roomProjection: internal.roomProjection,
      ...(characterPresentationEnabled ? {
        characterPresentation: internal.characterPresentation,
        characterOfflineSnapshot: internal.characterOfflineSnapshot,
        characterStatus: clone(internal.characterStatus),
      } : {}),
      ...(sourceLocalizationEnabled ? {
        sourceLocalization: internal.sourceLocalization,
        sourceLocalizationStatus: clone(internal.sourceLocalizationStatus),
        historicalRulesDisplay: internal.historicalRulesDisplay,
        historicalRulesStatus: clone(internal.historicalRulesStatus),
      } : {}),
      legalSpace: internal.legalSpace,
      battleWorkbench: internal.battleWorkbench,
      pendingPreview: internal.pendingPreview,
      lastReceipt: internal.lastReceipt,
      replay: internal.replay,
      control: clone(internal.control),
      accessReceipt: clone(internal.accessReceipt),
      integrity: clone(internal.integrity),
      rejection: clone(internal.rejection),
      recovery: clone(internal.recovery),
      capabilities: {
        authoritativeMutation: false,
        rulesEvaluation: false,
        sourceAuthority: false,
        ...(sourceLocalizationEnabled ? { sourceMetadataProjection: true } : {}),
        providerExecution: false,
        skillGeneration: false,
        trainingTruth: false,
      },
      trainingTruth: false,
    };
    // publish owns a JSON copy of each incoming patch. Reuse its immutable
    // subtrees so unrelated notifications don't copy the entire board. The
    // enumerable digest still covers every field, including clientRevision.
    deepFreeze(core);
    let digest;
    const snapshot = Object.freeze({
      ...core,
      get viewHash() {
        return digest ??= hashStarcraftTmgClientContract(core);
      },
    });
    VIEW_BODIES.set(snapshot, core);
    return snapshot;
  }

  function publish(patch = {}) {
    internal = { ...internal, ...clone(patch), clientRevision: internal.clientRevision + 1 };
    currentView = buildView();
    for (const listener of [...listeners]) {
      try {
        listener(currentView);
      } catch {
        // A view listener is presentation-only and cannot interrupt domain progress.
      }
    }
    return currentView;
  }

  function read() {
    if (!currentView) currentView = buildView();
    return currentView;
  }

  function rejection(code, details = {}, phase = internal.phase, patch = {}) {
    const record = {
      schemaVersion: `${STARCRAFT_TMG_CLIENT_DOMAIN_VERSION}.rejection`,
      code: String(code || "CLIENT_OPERATION_REJECTED"),
      details: clone(details),
      occurredAt: now(),
      trainingTruth: false,
    };
    const view = publish({ ...clone(patch), phase, rejection: record });
    return deepFreeze({ ok: false, rejection: record, view });
  }

  function success(outcome, details = {}) {
    return deepFreeze({ ok: true, outcome, ...clone(details), view: read() });
  }

  function cacheCore(projection) {
    return {
      schemaVersion: "starcraft_tmg_client_projection_cache_record_v1",
      cacheKey: binding.cacheKey,
      roomId: binding.roomId,
      principalScopeHash: binding.principalScopeHash,
      projection: clone(projection),
      savedAt: now(),
      authority: false,
      trainingTruth: false,
    };
  }

  async function saveProjection(projection) {
    const core = cacheCore(projection);
    const record = { ...core, integrityHash: await projectionIntegrityHash(core) };
    try {
      await projectionStore.save(binding.cacheKey, record);
      return "verified_write";
    } catch {
      return "write_failed";
    }
  }

  function sourceRoomBinding(
    projection = internal.sourceLocalization,
    roomProjection = internal.roomProjection,
  ) {
    return classifyStarcraftTmgSourceRoomBindingV1(projection, roomProjection);
  }

  function sourceCacheCore(projection) {
    return {
      schemaVersion: "starcraft_tmg_client_source_localization_cache_record_v1",
      cacheKey: starcraftTmgClientSourceLocalizationCacheKeyV1(),
      projection: clone(projection),
      savedAt: now(),
      authority: false,
      metadataOnly: true,
      trainingTruth: false,
    };
  }

  async function saveSourceLocalizationProjection(projection) {
    const core = sourceCacheCore(projection);
    const record = { ...core, integrityHash: hashStarcraftTmgClientContract(core) };
    try {
      await projectionStore.save(core.cacheKey, record);
      return "verified_write";
    } catch {
      return "write_failed";
    }
  }

  async function loadSourceLocalizationProjection() {
    const cacheKey = starcraftTmgClientSourceLocalizationCacheKeyV1();
    try {
      const record = await projectionStore.load(cacheKey);
      if (!record) return { ok: false, code: "SOURCE_PROJECTION_CACHE_MISS" };
      const { integrityHash, ...core } = record;
      if (!hasExactKeys(record, [
        "schemaVersion",
        "cacheKey",
        "projection",
        "savedAt",
        "authority",
        "metadataOnly",
        "trainingTruth",
        "integrityHash",
      ])
        || record.schemaVersion !== "starcraft_tmg_client_source_localization_cache_record_v1"
        || record.cacheKey !== cacheKey
        || record.authority !== false
        || record.metadataOnly !== true
        || record.trainingTruth !== false
        || integrityHash !== hashStarcraftTmgClientContract(core)) {
        await projectionStore.remove(cacheKey).catch(() => {});
        return { ok: false, code: "SOURCE_PROJECTION_CACHE_INTEGRITY_FAILED" };
      }
      return {
        ok: true,
        projection: assertStarcraftTmgClientSourceLocalizationProjectionV1(
          record.projection,
        ),
      };
    } catch {
      await projectionStore.remove(cacheKey).catch(() => {});
      return { ok: false, code: "SOURCE_PROJECTION_CACHE_INVALIDATED" };
    }
  }

  function sourceFailure(code, status = "unavailable") {
    const record = {
      schemaVersion: `${STARCRAFT_TMG_CLIENT_SOURCE_EXTENSION_VERSION}.rejection`,
      code,
      details: {
        metadataOnly: true,
        legacyFallbackUsed: false,
        roomMutationAffected: false,
      },
      occurredAt: now(),
      trainingTruth: false,
    };
    const view = publish({
      sourceLocalizationStatus: sourceLocalizationStatus(status, {
        rejectionCode: code,
        source: "none",
        roomBinding: sourceRoomBinding(),
        lastSynchronizedAt: internal.sourceLocalizationStatus?.lastSynchronizedAt,
      }),
    });
    return deepFreeze({ ok: false, rejection: record, view });
  }

  async function recoverSourceLocalizationFromCache(networkCode) {
    const cached = await loadSourceLocalizationProjection();
    if (!cached.ok) {
      return sourceFailure(
        cached.code === "SOURCE_PROJECTION_CACHE_MISS" ? networkCode : cached.code,
        "unavailable",
      );
    }
    const view = publish({
      sourceLocalization: cached.projection,
      sourceLocalizationStatus: sourceLocalizationStatus("offline_verified", {
        rejectionCode: networkCode,
        source: "device_local_metadata_cache",
        roomBinding: sourceRoomBinding(cached.projection),
        lastSynchronizedAt: internal.sourceLocalizationStatus?.lastSynchronizedAt,
      }),
    });
    return deepFreeze({
      ok: true,
      outcome: "source_localization_metadata_cache_recovered",
      offline: true,
      view,
    });
  }

  async function refreshSourceLocalization(reason = "explicit_refresh") {
    if (!sourceLocalizationEnabled) {
      return sourceFailure("SOURCE_LOCALIZATION_EXTENSION_NOT_ENABLED");
    }
    const snapshot = lifecycle.read();
    if (!operationalLifecycle(snapshot)) {
      return recoverSourceLocalizationFromCache(
        snapshot.online === false
          ? "SOURCE_PROJECTION_NETWORK_UNAVAILABLE"
          : "SOURCE_PROJECTION_BACKGROUND_READ_ONLY",
      );
    }
    publish({
      sourceLocalizationStatus: sourceLocalizationStatus("loading", {
        source: "authoritative_source_projection_port",
        roomBinding: sourceRoomBinding(),
        lastSynchronizedAt: internal.sourceLocalizationStatus?.lastSynchronizedAt,
      }),
    });
    try {
      const projection = assertStarcraftTmgClientSourceLocalizationProjectionV1(
        await sourceProjectionPort.read(),
      );
      const cacheStatus = await saveSourceLocalizationProjection(projection);
      const synchronizedAt = now();
      const view = publish({
        sourceLocalization: projection,
        sourceLocalizationStatus: sourceLocalizationStatus("network_fresh", {
          source: cacheStatus === "verified_write"
            ? "authoritative_source_projection_and_verified_cache"
            : "authoritative_source_projection_cache_write_failed",
          roomBinding: sourceRoomBinding(projection),
          lastSynchronizedAt: synchronizedAt,
        }),
      });
      return deepFreeze({
        ok: true,
        outcome: "source_localization_projection_refreshed",
        reason,
        view,
      });
    } catch (error) {
      return recoverSourceLocalizationFromCache(
        String(error?.code || "SOURCE_PROJECTION_INVALID"),
      );
    }
  }

  async function readHistoricalRulesDisplay() {
    if (!sourceLocalizationEnabled) {
      return rejection("SOURCE_LOCALIZATION_EXTENSION_NOT_ENABLED");
    }
    const blocked = ensureOperational();
    if (blocked) return rejection(blocked, { historicalRulesReadOnly: true });
    const expected = internal.roomProjection?.matchBinding?.rulesDisplayBinding;
    if (!expected) return rejection("HISTORICAL_RULES_DISPLAY_BINDING_MISSING");
    publish({
      historicalRulesStatus: historicalRulesStatus("loading", {
        artifactHash: expected.artifactHash,
      }),
    });
    try {
      const result = await request("read_historical_rules");
      if (!result?.ok) {
        const code = result?.reason || "HISTORICAL_RULES_DISPLAY_MISSING";
        publish({
          historicalRulesDisplay: null,
          historicalRulesStatus: historicalRulesStatus("quarantined", {
            rejectionCode: code,
            artifactHash: expected.artifactHash,
          }),
        });
        return rejection(code, {
          silentCompatibilityUsed: false,
          historicalRulesReadOnly: true,
        });
      }
      const display = validatedHistoricalRulesDisplay(
        result,
        internal.roomProjection,
      );
      if (!display) {
        publish({
          historicalRulesDisplay: null,
          historicalRulesStatus: historicalRulesStatus("quarantined", {
            rejectionCode: "HISTORICAL_RULES_DISPLAY_RESPONSE_INVALID",
            artifactHash: expected.artifactHash,
          }),
        });
        return rejection("HISTORICAL_RULES_DISPLAY_RESPONSE_INVALID");
      }
      const view = publish({
        historicalRulesDisplay: display,
        historicalRulesStatus: historicalRulesStatus("available", {
          artifactHash: display.binding.artifactHash,
        }),
        rejection: null,
      });
      return deepFreeze({
        ok: true,
        outcome: "historical_rules_display_loaded_read_only",
        view,
      });
    } catch (error) {
      publish({
        historicalRulesDisplay: null,
        historicalRulesStatus: historicalRulesStatus("unavailable", {
          rejectionCode: String(error?.code || "TRANSPORT_FAILED"),
          artifactHash: expected.artifactHash,
        }),
      });
      return handleTransportFailure(error, "read_historical_rules");
    }
  }

  function characterSnapshotCacheKey() {
    return hashStarcraftTmgClientContract({
      schemaVersion: "starcraft_tmg_client_character_snapshot_cache_key_v1",
      roomId: binding.roomId,
      principalScopeHash: binding.principalScopeHash,
    });
  }

  function createCharacterOfflineSnapshot(projection) {
    const development = projection.releaseChannel === "development_internal";
    const selected = development
      ? projection.selector.options.find((entry) => entry.kind === "persona" && entry.selected)
      : null;
    const core = {
      schemaVersion: "starcraft_tmg_client_character_offline_snapshot_v1",
      cacheKey: characterSnapshotCacheKey(),
      roomId: binding.roomId,
      principalScopeHash: binding.principalScopeHash,
      releaseChannel: projection.releaseChannel,
      fallbackLabel: development ? null : projection.fallback.label,
      selectedPersona: selected ? {
        worldbookId: selected.worldbookId,
        title: selected.title,
        personaState: selected.personaState,
        timeline: clone(selected.timeline),
        neutralFrame: clone(selected.thumbnailFrame),
      } : null,
      selectorState: development ? {
        catalogueHash: projection.selector.catalogueHash,
        stateHash: projection.selector.stateHash,
        revision: projection.selector.revision,
        spoilerCeilingRank: projection.selector.spoilerCeilingRank,
        knowledgeCeilingRank: projection.selector.knowledgeCeilingRank,
        fullCatalogueRevealed: projection.selector.fullCatalogueRevealed,
      } : null,
      rightsDecisionHash: projection.rights.rightsDecisionHash,
      bindingHash: development ? projection.bindings.bindingHash : null,
      savedAt: now(),
      readOnly: true,
      trainingTruth: false,
    };
    return deepFreeze({ ...core, snapshotHash: hashStarcraftTmgClientContract(core) });
  }

  function validCharacterOfflineSnapshot(record) {
    const keys = [
      "schemaVersion",
      "cacheKey",
      "roomId",
      "principalScopeHash",
      "releaseChannel",
      "fallbackLabel",
      "selectedPersona",
      "selectorState",
      "rightsDecisionHash",
      "bindingHash",
      "savedAt",
      "readOnly",
      "trainingTruth",
      "snapshotHash",
    ];
    if (!hasExactKeys(record, keys)
      || record.schemaVersion !== "starcraft_tmg_client_character_offline_snapshot_v1"
      || record.cacheKey !== characterSnapshotCacheKey()
      || record.roomId !== binding.roomId
      || record.principalScopeHash !== binding.principalScopeHash
      || !["development_internal", "public"].includes(record.releaseChannel)
      || record.readOnly !== true
      || record.trainingTruth !== false) return null;
    const { snapshotHash, ...core } = record;
    if (snapshotHash !== hashStarcraftTmgClientContract(core)
      || !validContractHash(record.rightsDecisionHash)) return null;
    if (record.releaseChannel === "public") {
      return record.selectedPersona === null
        && record.selectorState === null
        && record.bindingHash === null
        && record.fallbackLabel === "Project D Tactical Adjutant"
        ? clone(record)
        : null;
    }
    const selectedKeys = ["worldbookId", "title", "personaState", "timeline", "neutralFrame"];
    const selectorKeys = [
      "catalogueHash",
      "stateHash",
      "revision",
      "spoilerCeilingRank",
      "knowledgeCeilingRank",
      "fullCatalogueRevealed",
    ];
    return hasExactKeys(record.selectedPersona, selectedKeys)
      && hasExactKeys(record.selectedPersona.timeline, ["start", "end"])
      && hasExactKeys(record.selectedPersona.neutralFrame, [
        "frameId", "role", "contentHash", "width", "height", "mimeType",
      ])
      && hasExactKeys(record.selectorState, selectorKeys)
      && record.selectedPersona.neutralFrame.role === "neutral"
      && validContractHash(record.selectedPersona.neutralFrame.contentHash)
      && validContractHash(record.selectorState.catalogueHash)
      && validContractHash(record.selectorState.stateHash)
      && validContractHash(record.bindingHash)
      && Number.isSafeInteger(record.selectorState.revision)
      && record.selectorState.revision >= 0
      ? clone(record)
      : null;
  }

  async function saveCharacterOfflineSnapshot(projection) {
    const snapshot = createCharacterOfflineSnapshot(projection);
    try {
      await projectionStore.save(snapshot.cacheKey, snapshot);
      return snapshot;
    } catch {
      return null;
    }
  }

  async function loadCharacterOfflineSnapshot() {
    try {
      const record = await projectionStore.load(characterSnapshotCacheKey());
      return record ? validCharacterOfflineSnapshot(record) : null;
    } catch {
      return null;
    }
  }

  async function removeCharacterOfflineSnapshot() {
    if (!binding) return;
    await projectionStore.remove(characterSnapshotCacheKey()).catch(() => {});
  }

  function containsSensitiveValue(value) {
    const serialized = JSON.stringify(value);
    for (const secret of sensitiveValues) {
      if (secret && serialized.includes(secret)) return true;
    }
    return false;
  }

  function validateProjection(projection) {
    if (!object(projection)) {
      throw Object.assign(new Error("viewer projection is invalid or cross-room"), { code: "PROJECTION_INVALID" });
    }
    if (containsProjectionSecretKey(projection) || containsSensitiveValue(projection)) {
      throw Object.assign(new Error("viewer projection contained credential material"), { code: "PROJECTION_CREDENTIAL_LEAK_REJECTED" });
    }
    if (projection.schemaVersion !== VIEWER_ROOM_PROJECTION_VERSION
      || !hasExactKeys(projection, STARCRAFT_TMG_VIEWER_PROJECTION_V3_TOP_LEVEL_KEYS)
      || !object(projection.room)
      || projection.room.roomId !== binding.roomId) {
      throw Object.assign(new Error("viewer projection is invalid or cross-room"), { code: "PROJECTION_INVALID" });
    }
    if (!Number.isInteger(Number(projection.room.stateRevision)) || !projection.room.stateHash) {
      throw Object.assign(new Error("viewer projection revision identity is missing"), { code: "PROJECTION_INVALID" });
    }
    if (!isExactStarcraftTmgViewerStateShapeV3(projection.state)) {
      throw Object.assign(new Error("viewer state does not match the exact V3 visibility schema"), {
        code: "PROJECTION_INVALID",
      });
    }
    const viewer = projection.viewer || {};
    const publicAccess = !bindingCredential;
    const viewerClassMatches = publicAccess
      ? hasExactKeys(viewer, PUBLIC_VIEWER_KEYS)
        && viewer.roleMode === "public_observer"
        && viewer.visibilityScope === "public"
        && sameContract(viewer.capabilities, ["read_public"])
      : hasExactKeys(viewer, SEAT_VIEWER_KEYS)
        && Boolean(String(viewer.grantId || "").trim())
        && Boolean(String(viewer.seatKey || "").trim())
        && viewer.roleMode !== "public_observer"
        && viewer.visibilityScope !== "public"
        && Array.isArray(viewer.capabilities)
        && viewer.capabilities.includes("read_room")
        && Number.isSafeInteger(viewer.grantRecoveryRevision)
        && viewer.grantRecoveryRevision >= 0;
    if (!viewerClassMatches) {
      throw Object.assign(new Error("viewer projection does not match bootstrap credential class"), {
        code: "PROJECTION_VIEWER_CLASS_INVALID",
      });
    }
    if (binding.expectedViewer) {
      const matchBinding = projection.matchBinding || {};
      if (viewer.grantId !== binding.expectedViewer.grantId
        || viewer.seatKey !== binding.expectedViewer.seatKey
        || viewer.roleMode !== binding.expectedViewer.roleMode
        || viewer.grantRecoveryRevision !== binding.expectedViewer.grantRecoveryRevision
        || projection.room.matchBindingHash !== binding.expectedViewer.matchBindingHash
        || matchBinding.roomId !== binding.roomId
        || matchBinding.bindingHash !== binding.expectedViewer.matchBindingHash
        || matchBinding.refereeKeyId !== binding.expectedViewer.refereeKeyId
        || matchBinding.refereePublicKeyFingerprint !== binding.expectedViewer.refereePublicKeyFingerprint) {
        throw Object.assign(new Error("access exchange credential does not match its viewer projection"), {
          code: "ACCESS_EXCHANGE_BINDING_INVALID",
        });
      }
    }
    if (!viewerProjectionSubcontractsMatch(projection, publicAccess)
      || !viewerPrivateStateMatches(projection.state, viewer, publicAccess)) {
      throw Object.assign(new Error("viewer projection violates its exact scoped subcontracts"), {
        code: "PROJECTION_VIEWER_CLASS_INVALID",
      });
    }
    return clone(projection);
  }

  async function loadCachedProjection() {
    let record;
    try {
      record = await projectionStore.load(binding.cacheKey);
    } catch (error) {
      return { ok: false, code: String(error?.message || "PROJECTION_CACHE_READ_FAILED") };
    }
    if (!record) return { ok: false, code: "PROJECTION_CACHE_MISS" };
    const { integrityHash, ...core } = record;
    if (record.schemaVersion !== "starcraft_tmg_client_projection_cache_record_v1"
      || record.cacheKey !== binding.cacheKey
      || record.roomId !== binding.roomId
      || record.principalScopeHash !== binding.principalScopeHash
      || integrityHash !== hashStarcraftTmgClientContract(core)) {
      return { ok: false, code: "PROJECTION_CACHE_INTEGRITY_FAILED" };
    }
    try {
      return { ok: true, projection: validateProjection(record.projection) };
    } catch (error) {
      return { ok: false, code: error.code || "PROJECTION_INVALID" };
    }
  }

  async function recoverFromCache(transportCode) {
    const cached = await loadCachedProjection();
    if (!cached.ok) {
      return rejection(cached.code, { transportCode, cacheAccepted: false }, "unavailable");
    }
    const cachedCharacter = await loadCharacterOfflineSnapshot();
    const view = publish({
      phase: "offline_read_only",
      roomProjection: cached.projection,
      characterOfflineSnapshot: cachedCharacter,
      characterStatus: characterStatus(
        internal.characterPresentation || cachedCharacter ? "offline_read_only" : "unavailable",
        {
          rejectionCode: internal.characterPresentation || cachedCharacter
            ? null
            : "CHARACTER_OFFLINE_CACHE_UNAVAILABLE",
          lastSynchronizedAt: internal.characterStatus?.lastSynchronizedAt,
          readOnly: true,
        },
      ),
      legalSpace: null,
      battleWorkbench: null,
      pendingPreview: null,
      rejection: {
        schemaVersion: `${STARCRAFT_TMG_CLIENT_DOMAIN_VERSION}.rejection`,
        code: transportCode,
        details: { cacheAccepted: true, mutationAllowed: false },
        occurredAt: now(),
        trainingTruth: false,
      },
      recovery: {
        ...internal.recovery,
        cacheStatus: "integrity_verified",
        source: "viewer_scoped_projection_cache",
      },
    });
    return deepFreeze({ ok: true, outcome: "cached_projection_recovered", offline: true, view });
  }

  function request(operation, payload = {}) {
    return transport.execute({
      operation,
      roomId: binding.roomId,
      seatToken: bindingCredential,
      payload,
    });
  }

  async function fetchCharacterPresentation() {
    if (!characterPresentationEnabled) {
      return {
        projection: null,
        status: characterStatus("unavailable", {
          rejectionCode: "CHARACTER_PRESENTATION_NOT_MOUNTED",
          readOnly: true,
        }),
      };
    }
    try {
      const result = await request("read_character_presentation");
      if (!result?.ok) {
        const purgeSnapshot = !RETAIN_CHARACTER_SNAPSHOT_CODES.has(result?.reason);
        if (purgeSnapshot) await removeCharacterOfflineSnapshot();
        return {
          projection: null,
          snapshotDisposition: purgeSnapshot ? "purge" : "retain",
          status: characterStatus("unavailable", {
            rejectionCode: result?.reason || "CHARACTER_PRESENTATION_REJECTED",
            readOnly: true,
          }),
        };
      }
      const projection = assertStarcraftTmgClientCharacterProjectionV2(
        result.projection,
        binding.principalScopeHash,
      );
      return {
        projection,
        snapshotDisposition: "replace",
        status: characterStatus(
          projection.releaseChannel === "public" ? "public_fallback" : "ready",
          {
            lastSynchronizedAt: now(),
            readOnly: projection.releaseChannel === "public",
          },
        ),
      };
    } catch (error) {
      const code = error instanceof StarcraftTmgClientTransportError
        ? error.code
        : String(error?.code || "CHARACTER_PROJECTION_INVALID");
      const purgeSnapshot = !RETAIN_CHARACTER_SNAPSHOT_CODES.has(code);
      if (purgeSnapshot) await removeCharacterOfflineSnapshot();
      return {
        projection: null,
        snapshotDisposition: purgeSnapshot ? "purge" : "retain",
        status: characterStatus("unavailable", {
          rejectionCode: code,
          readOnly: true,
        }),
      };
    }
  }

  async function rejectAuthentication(code, details = {}) {
    const staleCacheKey = binding?.cacheKey || "";
    if (staleCacheKey) await projectionStore.remove(staleCacheKey).catch(() => {});
    if (binding) await removeCharacterOfflineSnapshot();
    const rejectedCredential = bindingCredential;
    const scrubbedDetails = scrubCredentialMaterial(details, sensitiveValues);
    bindingCredential = "";
    if (rejectedCredential) sensitiveValues.delete(rejectedCredential);
    controlLeaseReference = null;
    if (binding) {
      const principalScopeHash = hashStarcraftTmgClientContract({
        schemaVersion: "starcraft_tmg_client_principal_scope_v1",
        roomId: binding.roomId,
        seatToken: "public",
      });
      binding = {
        ...binding,
        principalScopeHash,
        expectedViewer: null,
        cacheKey: hashStarcraftTmgClientContract({
          schemaVersion: "starcraft_tmg_client_projection_cache_key_v1",
          roomId: binding.roomId,
          principalScopeHash,
        }),
      };
    }
    const record = {
      schemaVersion: `${STARCRAFT_TMG_CLIENT_DOMAIN_VERSION}.rejection`,
      code: String(code || "AUTHENTICATION_REQUIRED"),
      details: { ...scrubbedDetails, credentialCleared: true },
      occurredAt: now(),
      trainingTruth: false,
    };
    const view = publish({
      phase: "authentication_required",
      principalScopeHash: binding?.principalScopeHash || null,
      roomProjection: null,
      characterPresentation: null,
      characterOfflineSnapshot: null,
      characterStatus: characterStatus("unavailable", {
        rejectionCode: String(code || "AUTHENTICATION_REQUIRED"),
        readOnly: true,
      }),
      historicalRulesDisplay: null,
      historicalRulesStatus: historicalRulesStatus("not_loaded"),
      legalSpace: null,
      battleWorkbench: null,
      pendingPreview: null,
      control: unclaimedControl("cleared"),
      accessReceipt: null,
      rejection: record,
      recovery: {
        ...internal.recovery,
        cacheStatus: staleCacheKey ? "credential_cache_erased" : "not_checked",
        source: "credential_rejected",
        authoritativeOutcomeUncertain: false,
      },
    });
    return deepFreeze({ ok: false, rejection: record, view });
  }

  async function refreshProjection(reason = "explicit_refresh") {
    if (!binding) return rejection("CLIENT_NOT_BOOTSTRAPPED", {}, "unbound");
    const snapshot = lifecycle.read();
    if (!operationalLifecycle(snapshot)) {
      publish({ lifecycle: snapshot });
      return recoverFromCache(snapshot.online === false ? "NETWORK_UNAVAILABLE" : "CLIENT_BACKGROUND_READ_ONLY");
    }
    publish({ phase: internal.roomProjection ? "recovering" : "loading", lifecycle: snapshot, rejection: null });
    try {
      const result = await request("read_room", { includeJournal: false });
      if (!result?.ok) {
        if (AUTHENTICATION_CODES.has(result?.reason)) {
          return rejectAuthentication(result.reason, { authorityRejected: true });
        }
        return rejection(result?.reason || "PROJECTION_REQUEST_REJECTED", {}, internal.roomProjection ? "ready" : "blocked");
      }
      const projection = validateProjection(result.projection);
      const character = await fetchCharacterPresentation();
      const characterOfflineSnapshot = character.projection
        ? await saveCharacterOfflineSnapshot(character.projection)
        : character.snapshotDisposition === "retain"
          ? internal.characterOfflineSnapshot || await loadCharacterOfflineSnapshot()
          : null;
      let control = internal.control;
      if (controlLeaseReference) {
        const projectedFence = Number(projection.control?.currentLeaseFence);
        const leaseStillCurrent = projection.control?.ownedByViewer === true
          && Number.isInteger(projectedFence)
          && projectedFence === controlLeaseReference.leaseFence;
        if (!leaseStillCurrent) {
          controlLeaseReference = null;
          control = unclaimedControl("fenced");
        } else {
          control = {
            ...internal.control,
            status: "claimed",
            roomRevision: Number.isInteger(Number(projection.room.roomRevision))
              ? Number(projection.room.roomRevision)
              : internal.control.roomRevision,
          };
        }
      }
      const cacheStatus = await saveProjection(projection);
      const sourceStatus = internal.sourceLocalizationStatus;
      const view = publish({
        phase: "ready",
        roomProjection: projection,
        characterPresentation: character.projection,
        characterOfflineSnapshot,
        characterStatus: character.status,
        ...(sourceLocalizationEnabled ? {
          sourceLocalizationStatus: sourceLocalizationStatus(sourceStatus.status, {
            rejectionCode: sourceStatus.rejectionCode,
            source: sourceStatus.source,
            roomBinding: sourceRoomBinding(internal.sourceLocalization, projection),
            lastSynchronizedAt: sourceStatus.lastSynchronizedAt,
          }),
        } : {}),
        control,
        legalSpace: null,
        battleWorkbench: null,
        pendingPreview: null,
        rejection: null,
        recovery: {
          cacheStatus,
          source: "authoritative_transport",
          authoritativeOutcomeUncertain: false,
          lastSynchronizedAt: now(),
          reason,
        },
      });
      return deepFreeze({ ok: true, outcome: "projection_refreshed", view });
    } catch (error) {
      const code = error instanceof StarcraftTmgClientTransportError ? error.code : String(error?.code || "TRANSPORT_FAILED");
      if (["ACCESS_EXCHANGE_BINDING_INVALID", "PROJECTION_CREDENTIAL_LEAK_REJECTED"].includes(code)) {
        return rejectAuthentication(code, { projectionRejected: true });
      }
      if (RECOVERABLE_TRANSPORT_CODES.has(code)) return recoverFromCache(code);
      return rejection(code, safeErrorDetails(error), internal.roomProjection ? "ready" : "unavailable");
    }
  }

  function ensureOperational(options = {}) {
    if (!binding) return "CLIENT_NOT_BOOTSTRAPPED";
    const snapshot = lifecycle.read();
    if (!operationalLifecycle(snapshot) || internal.phase === "offline_read_only") return "OFFLINE_READ_ONLY";
    if (!internal.roomProjection || internal.phase !== "ready") return "CLIENT_NOT_READY";
    if (options.mutation === true && internal.integrity.replayBlocked === true) {
      return "REPLAY_INTEGRITY_BLOCKED";
    }
    return null;
  }

  function latchReplayIntegrity(reason) {
    if (!internal.roomProjection) return null;
    const observedRevision = currentStateRevision();
    const integrity = {
      schemaVersion: "starcraft_tmg_client_replay_integrity_latch_v1",
      replayBlocked: true,
      reason: String(reason || "REPLAY_RESPONSE_INVALID"),
      blockedAtStateRevision: Number.isSafeInteger(observedRevision)
        && observedRevision >= 0 ? observedRevision : null,
      recoveryPhase: "refresh_required",
      trainingTruth: false,
    };
    const roomId = String(binding?.roomId || internal.roomProjection?.room?.roomId || "");
    if (roomId) {
      const scopeKey = replayIntegrityRegistryKey(roomId, binding?.principalScopeHash);
      if (replayIntegrityByScope.has(scopeKey)) {
        replayIntegrityByScope.set(scopeKey, clone(integrity));
      } else if (replayIntegrityByScope.size < MAX_REPLAY_INTEGRITY_SCOPES) {
        replayIntegrityByScope.set(scopeKey, clone(integrity));
      }
    }
    publish({
      integrity,
      legalSpace: null,
      battleWorkbench: null,
      pendingPreview: null,
    });
    return integrity;
  }

  function currentStateRevision() {
    return Number(internal.roomProjection?.room?.stateRevision);
  }

  function currentRoomRevision() {
    return Number(internal.roomProjection?.room?.roomRevision);
  }

  async function loadLegalSpace() {
    const blocked = ensureOperational();
    if (blocked) return rejection(blocked, { mutationAllowed: false });
    try {
      const result = await request("read_legal_space");
      if (!result?.ok) {
        if (AUTHENTICATION_CODES.has(result?.reason)) return rejectAuthentication(result.reason, { operation: "read_legal_space" });
        return rejection(result?.reason || "LEGAL_SPACE_REQUEST_REJECTED");
      }
      const legalSpace = result.legalSpace;
      if (!object(legalSpace)
        || Number(legalSpace.stateRevision) !== currentStateRevision()) {
        await refreshProjection("legal_space_revision_mismatch");
        return rejection("LEGAL_SPACE_STALE", { refreshed: true });
      }
      if (!validLegalSpaceResponse(
        legalSpace,
        internal.roomProjection,
        binding.roomId,
      )) return rejection("LEGAL_SPACE_RESPONSE_INVALID");
      const view = publish({ legalSpace: clone(legalSpace), pendingPreview: null, rejection: null });
      return deepFreeze({ ok: true, outcome: "legal_space_loaded", view });
    } catch (error) {
      return handleTransportFailure(error, "read_legal_space");
    }
  }

  async function loadBattleWorkbench() {
    const blocked = ensureOperational();
    if (blocked) return rejection(blocked, { mutationAllowed: false });
    try {
      const result = await request("read_battle_workbench");
      const projection = internal.roomProjection;
      const snapshot = result?.snapshot;
      const expected = {roomId: binding.roomId, matchBindingHash: projection?.matchBinding?.bindingHash,
        releaseBinding: projection?.matchBinding?.releaseBinding, viewerSideKey: projection?.viewer?.seatKey};
      if (result?.ok && isStarcraftTmgBattleWorkbenchSnapshotV1(snapshot, expected) && snapshot.stateRevision > currentStateRevision()) {
        await refreshProjection("battle_workbench_revision_ahead");
        return rejection("BATTLE_WORKBENCH_STALE", { refreshed: true });
      }
      if (!result?.ok || !isStarcraftTmgBattleWorkbenchSnapshotV1(snapshot, {
        ...expected,
        stateRevision: currentStateRevision(),
        stateHash: projection?.room?.stateHash,
      })) {
        return rejection(result?.reason || "BATTLE_WORKBENCH_RESPONSE_INVALID");
      }
      const view = publish({ battleWorkbench: clone(snapshot), rejection: null });
      return deepFreeze({ ok: true, outcome: "battle_workbench_loaded", view });
    } catch (error) {
      return handleAuxiliaryReadFailure(error, "read_battle_workbench", {
        battleWorkbench: null,
      });
    }
  }

  async function readCombatTimeline() {
    const blocked = ensureOperational();
    if (blocked) return rejection(blocked);
    const room = internal.roomProjection?.room;
    try {
      const result = await request("read_combat_timeline", { expectedStateRevision: room.stateRevision });
      const timeline = result?.timeline;
      const currentRoom = internal.roomProjection?.room;
      if (!result?.ok || !Array.isArray(timeline?.entries)) return rejection(result?.reason || "COMBAT_TIMELINE_RESPONSE_INVALID");
      if (room.roomId !== timeline.roomId || room.stateRevision !== timeline.stateRevision
        || room.stateHash !== timeline.stateHash || currentRoom?.stateHash !== timeline.stateHash
        || currentRoom?.roomId !== timeline.roomId) return rejection("REVISION_CONFLICT");
      return deepFreeze({ ok: true, outcome: "combat_timeline_read", timeline: clone(timeline), view: read() });
    } catch {
      return rejection("COMBAT_TIMELINE_UNAVAILABLE");
    }
  }

  async function readModelLineOfSight(intent) {
    const blocked = ensureOperational();
    if (blocked) return rejection(blocked);
    const { sourceModelId, targetModelId } = intent;
    const room = internal.roomProjection?.room;
    try {
      const result = await request("read_model_los", { sourceModelId, targetModelId,
        expectedStateRevision: currentStateRevision() });
      const line = result?.lineOfSight;
      const currentRoom = internal.roomProjection?.room;
      if (!result?.ok || !line) return rejection(result?.reason || "MODEL_LOS_RESPONSE_INVALID");
      if (room?.roomId !== line.roomId || room?.stateRevision !== line.stateRevision || room?.stateHash !== line.stateHash
        || currentRoom?.roomId !== line.roomId || currentRoom?.stateRevision !== line.stateRevision
        || line.sourceModelId !== sourceModelId || line.targetModelId !== targetModelId) return rejection("REVISION_CONFLICT");
      return deepFreeze({ ok: true, outcome: "model_los_read", lineOfSight: clone(line), view: read() });
    } catch {
      return rejection("MODEL_LOS_UNAVAILABLE");
    }
  }

  function proposalFromIntent(intent) {
    if (!internal.legalSpace) throw Object.assign(new Error("current LegalSpace must be loaded"), { code: "LEGAL_SPACE_REQUIRED" });
    if (Number(internal.legalSpace.stateRevision) !== currentStateRevision()) {
      throw Object.assign(new Error("current LegalSpace revision is stale"), { code: "LEGAL_SPACE_STALE" });
    }
    if (intent.type === "preview_finite") {
      const enabled = internal.legalSpace.finiteActions.some((entry) => entry.actionKey === intent.actionKey);
      if (!enabled) throw Object.assign(new Error("finite action is not in current LegalSpace"), { code: "UNCHECKED_ACTION_REJECTED" });
      return { kind: "finite", actionKey: intent.actionKey };
    }
    const enabled = internal.legalSpace.parameterDomains.some((entry) => entry.domainId === intent.domainId);
    if (!enabled) throw Object.assign(new Error("parameter domain is not in current LegalSpace"), { code: "UNCHECKED_ACTION_REJECTED" });
    return { kind: "parameterized", domainId: intent.domainId, parameters: clone(intent.parameters) };
  }

  async function previewIntent(intent) {
    const blocked = ensureOperational({ mutation: true });
    if (blocked) return rejection(blocked, { mutationAllowed: false });
    let proposal;
    try {
      proposal = proposalFromIntent(intent);
    } catch (error) {
      return rejection(error.code || "CLIENT_INPUT_INVALID");
    }
    try {
      const result = await request("preview_action", { proposal });
      if (!result?.ok) {
        if (AUTHENTICATION_CODES.has(result?.reason)) return rejectAuthentication(result.reason, { operation: "preview_action" });
        if (["LEGAL_SPACE_STALE", "REVISION_CONFLICT"].includes(result?.reason)) await refreshProjection("preview_revision_rejected");
        const rulesReason = String(result.rulesReason || result.message || "").match(/^([A-Z][A-Z0-9_]+)(?=:|$)/)?.[1] || null;
        return rejection(result?.reason || "PREVIEW_REJECTED", rulesReason ? { rulesReason } : {});
      }
      const preview = result.preview;
      if (!object(preview)
        || Number(preview.core?.expectedStateRevision) !== currentStateRevision()
        || preview.core?.legalSpaceHash !== internal.legalSpace.legalSpaceHash) {
        await refreshProjection("preview_response_revision_mismatch");
        return rejection("LEGAL_SPACE_STALE", { refreshed: true });
      }
      if (!validPreviewResponse(
        preview,
        proposal,
        internal.legalSpace,
        internal.roomProjection,
        binding.roomId,
      )) return rejection("PREVIEW_RESPONSE_INVALID");
      const view = publish({ pendingPreview: clone(preview), rejection: null });
      return deepFreeze({ ok: true, outcome: "preview_ready_for_human_confirmation", confirmationRequired: true, view });
    } catch (error) {
      return handleTransportFailure(error, "preview_action");
    }
  }

  async function obtainControlLease({ force = false, refreshAfterClaim = false } = {}) {
    const blocked = ensureOperational({ mutation: true });
    if (blocked) return rejection(blocked, { mutationAllowed: false });
    if (!force && controlLeaseReference) {
      return success("control_lease_available", { control: clone(internal.control), reusedPrivateReference: true });
    }
    try {
      const result = await request("claim_control", { sessionId: clientSessionId });
      if (!result?.ok) {
        if (AUTHENTICATION_CODES.has(result?.reason)) return rejectAuthentication(result.reason, { operation: "claim_control" });
        if (["REVISION_CONFLICT", "CONTROL_LEASE_FENCED"].includes(result?.reason)) {
          controlLeaseReference = null;
          publish({ control: unclaimedControl("fenced") });
          await refreshProjection("control_claim_rejected");
        }
        return rejection(result?.reason || "CONTROL_LEASE_REJECTED");
      }
      const lease = result.controlLease;
      const leaseId = String(lease?.leaseId || "").trim();
      if (!object(lease) || !leaseId
        || String(lease.sessionId || "") !== clientSessionId
        || !Number.isInteger(Number(lease.leaseFence)) || Number(lease.leaseFence) < 1) {
        controlLeaseReference = null;
        return rejection("CONTROL_LEASE_RESPONSE_INVALID");
      }
      controlLeaseReference = {
        leaseId,
        leaseFence: Number(lease.leaseFence),
      };
      const control = claimedControl(result, now(), clientSessionId);
      const currentProjection = internal.roomProjection;
      const roomProjection = currentProjection ? {
        ...currentProjection,
        ...(object(result.room) ? { room: clone(result.room) } : {}),
        control: {
          ...(currentProjection.control || {}),
          visible: true,
          currentLeaseFence: Number(lease.leaseFence),
          ownedByViewer: true,
          hasActiveLease: true,
        },
      } : null;
      publish({
        ...(roomProjection ? { roomProjection } : {}),
        control,
        rejection: null,
      });
      if (refreshAfterClaim) {
        const refreshed = await refreshProjection("control_claimed");
        if (!refreshed.ok) return refreshed;
        if (internal.control.status !== "claimed") {
          return rejection("CONTROL_LEASE_FENCED", { refreshed: true });
        }
      }
      return success("control_claimed", {
        control: clone(internal.control),
        claimReceipt: {
          schemaVersion: "starcraft_tmg_client_control_claim_receipt_v1",
          status: "claimed",
          leaseFence: Number(lease.leaseFence),
          roomRevision: Number(result.room?.roomRevision),
          sessionBindingHash: control.sessionBindingHash,
          trainingTruth: false,
        },
        reusedPrivateReference: false,
      });
    } catch (error) {
      const failed = await handleTransportFailure(error, "claim_control", true);
      if (!failed?.ok) return failed;
      // A verified cached projection is useful for display, but it cannot
      // prove that a timed-out lease mutation committed or recover the private
      // lease ID. Never let the generic cache-recovery success masquerade as a
      // successful control claim.
      return rejection("CONTROL_LEASE_OUTCOME_UNKNOWN", {
        operation: "claim_control",
        cachedProjectionAvailable: true,
        authoritativeOutcomeUncertain: true,
      }, internal.phase, {
        recovery: {
          ...internal.recovery,
          authoritativeOutcomeUncertain: true,
          interruptedOperation: "claim_control",
        },
      });
    }
  }

  function accessCredentialFromResult(result, kind) {
    const artifact = kind === "invite" ? result?.invite : result?.recovery;
    const tokenField = kind === "invite" ? "inviteToken" : "recoveryToken";
    const idField = kind === "invite" ? "inviteId" : "recoveryTicketId";
    const token = accessToken(artifact?.[tokenField], `${kind}.${tokenField}`);
    const id = nonEmpty(artifact?.[idField], `${kind}.${idField}`);
    return {
      artifact: {
        schemaVersion: "starcraft_tmg_client_access_artifact_summary_v1",
        kind,
        id,
        expiresAtAudit: String(artifact?.expiresAtAudit || ""),
        trainingTruth: false,
      },
      credential: {
        schemaVersion: "starcraft_tmg_client_ephemeral_access_credential_v1",
        kind,
        token,
        ephemeral: true,
        persistenceAllowed: false,
        trainingTruth: false,
      },
    };
  }

  async function issueAccess(kind) {
    const blocked = ensureOperational({ mutation: true });
    if (blocked) return rejection(blocked, { mutationAllowed: false });
    const operation = kind === "invite" ? "issue_invite" : "issue_recovery";
    let ephemeralToken = "";
    try {
      let result = await request(operation, { expectedRoomRevision: currentRoomRevision() });
      if (result?.reason === "REVISION_CONFLICT") {
        const refreshed = await refreshProjection(`${operation}_revision_rejected`);
        if (!refreshed.ok) return refreshed;
        result = await request(operation, { expectedRoomRevision: currentRoomRevision() });
      }
      if (!result?.ok) {
        if (AUTHENTICATION_CODES.has(result?.reason)) return rejectAuthentication(result.reason, { operation });
        return rejection(result?.reason || "ACCESS_ISSUE_REJECTED", { kind });
      }
      let issued;
      try {
        issued = accessCredentialFromResult(result, kind);
      } catch {
        return rejection("ACCESS_ISSUE_RESPONSE_INVALID", { kind });
      }
      ephemeralToken = issued.credential.token;
      sensitiveValues.add(ephemeralToken);
      const authorityOperation = kind === "invite" ? "issue_invite" : "issue_seat_recovery";
      if (!structurallyValidAuthorityAccessReceipt(result.receipt, {
        kind,
        operation: authorityOperation,
        roomId: binding.roomId,
        matchBinding: internal.roomProjection?.matchBinding,
      })) {
        return rejection("ACCESS_RECEIPT_INVALID", { kind });
      }
      const expectedDigest = roomBoundTokenDigest(
        binding.roomId,
        issued.credential.token,
        kind === "invite" ? "invite" : "seat_recovery",
      );
      const projectedRoom = internal.roomProjection?.room || {};
      const projectedViewer = internal.roomProjection?.viewer || {};
      const preRevisions = result.receipt.preRevisions || {};
      const postRevisions = result.receipt.postRevisions || {};
      if (result.receipt.subjectId !== issued.artifact.id
        || result.receipt.tokenDigest !== expectedDigest
        || result.receipt.status !== "active"
        || result.receipt.actorGrantId !== projectedViewer.grantId
        || !String(result.receipt.seatKey || "").trim()
        || (kind === "recovery" && result.receipt.seatKey !== projectedViewer.seatKey)
        || result.receipt.expiresAtAudit !== issued.artifact.expiresAtAudit
        || Number(preRevisions.roomRevision) !== Number(projectedRoom.roomRevision)
        || Number(preRevisions.stateRevision) !== Number(projectedRoom.stateRevision)
        || Number(preRevisions.seatRecoveryRevision) !== Number(projectedRoom.seatRecoveryRevision)
        || Number(postRevisions.roomRevision) !== Number(preRevisions.roomRevision) + 1
        || Number(postRevisions.stateRevision) !== Number(preRevisions.stateRevision)
        || Number(postRevisions.seatRecoveryRevision) !== Number(preRevisions.seatRecoveryRevision) + 1) {
        return rejection("ACCESS_RECEIPT_INVALID", { kind, capabilityBindingMismatch: true });
      }
      const receipt = accessReceiptReference(result.receipt, kind);
      publish({ accessReceipt: receipt, rejection: null });
      await refreshProjection(`${operation}_accepted`);
      return deepFreeze({
        ok: true,
        outcome: `${kind}_issued`,
        access: issued.artifact,
        credential: issued.credential,
        receipt,
        view: read(),
      });
    } catch (error) {
      return handleTransportFailure(error, operation);
    } finally {
      if (ephemeralToken && ephemeralToken !== bindingCredential) {
        sensitiveValues.delete(ephemeralToken);
      }
    }
  }

  async function confirmAndApply(intent) {
    const blocked = ensureOperational({ mutation: true });
    if (blocked) return rejection(blocked, { mutationAllowed: false });
    if (!internal.pendingPreview || internal.pendingPreview.previewId !== intent.previewId) {
      return rejection("PREVIEW_NOT_CURRENT", { previewId: intent.previewId });
    }
    const expectedStateRevision = currentStateRevision();
    const attempt = {
      previewId: intent.previewId,
      previewToken: internal.pendingPreview.previewToken,
      previewContentHash: internal.pendingPreview.previewSeal.contentHash,
      expectedStateRevision,
      idempotencyKey: createId("sc-client-apply"),
    };
    try {
      const confirmed = await request("confirm_preview", {
        previewId: attempt.previewId,
        previewToken: attempt.previewToken,
        previewContentHash: attempt.previewContentHash,
      });
      if (!confirmed?.ok) {
        if (AUTHENTICATION_CODES.has(confirmed?.reason)) return rejectAuthentication(confirmed.reason, { operation: "confirm_preview" });
        if (["REVISION_CONFLICT", "LEGAL_SPACE_STALE", "PREVIEW_NOT_FOUND", "PREVIEW_BINDING_MISMATCH"].includes(confirmed?.reason)) {
          const refreshed = await refreshProjection("confirmation_revision_rejected");
          if (!refreshed.ok) return refreshed;
        }
        return rejection(confirmed?.reason || "CONFIRMATION_REJECTED");
      }
      const control = await obtainControlLease({ force: false, refreshAfterClaim: false });
      if (!control?.ok) {
        return control;
      }
      const applyContext = { projection: internal.roomProjection, pendingPreview: internal.pendingPreview,
        controlLease: controlLeaseReference, idempotencyKey: attempt.idempotencyKey };
      publish({ phase: "applying", rejection: null });
      const applied = await request("apply_action", {
        previewId: attempt.previewId,
        confirmationId: confirmed.confirmation?.confirmationId,
        leaseId: controlLeaseReference?.leaseId,
        leaseFence: controlLeaseReference?.leaseFence,
        expectedStateRevision,
        idempotencyKey: attempt.idempotencyKey,
      });
      if (!applied?.ok) {
        if (AUTHENTICATION_CODES.has(applied?.reason)) return rejectAuthentication(applied.reason, { operation: "apply_action" });
        if (["REVISION_CONFLICT", "LEGAL_SPACE_STALE", "CONTROL_LEASE_FENCED"].includes(applied?.reason)) {
          if (applied.reason === "CONTROL_LEASE_FENCED") {
            controlLeaseReference = null;
            publish({ control: unclaimedControl("fenced") });
          }
          await refreshProjection("apply_revision_rejected");
        } else publish({ phase: "ready" });
        return rejection(applied?.reason || "APPLY_REJECTED");
      }
      if (!validApplyResponseBeforeRefresh(applied, applyContext)) {
        const recovery = await refreshProjection("invalid_apply_response_recovery");
        if (!recovery.ok) return recovery;
        return rejection("RECEIPT_RESPONSE_INVALID", { authoritativeOutcomeUncertain: true }, "ready");
      }
      const refreshed = await refreshProjection("accepted_receipt");
      if (!refreshed.ok) return refreshed;
      const matchesAppliedRevision = applyResponseMatchesRefreshedProjection(
        applied, internal.roomProjection,
      );
      const advancedByLaterAcceptedActions = !matchesAppliedRevision
        && applyResponsePrecedesRefreshedProjection(
          applied, internal.roomProjection,
        );
      if (!matchesAppliedRevision && !advancedByLaterAcceptedActions) {
        return rejection("RECEIPT_RESPONSE_INVALID", {
          authoritativeOutcomeUncertain: true,
          postApplyProjectionMismatch: true,
        }, "ready");
      }
      const reference = receiptReference(applied.receipt);
      const view = publish({ lastReceipt: reference, pendingPreview: null, rejection: null });
      return deepFreeze({
        ok: true,
        outcome: advancedByLaterAcceptedActions
          ? "authoritative_receipt_applied_projection_advanced"
          : "authoritative_receipt_applied",
        receipt: reference,
        projectionAdvancedAfterApply: advancedByLaterAcceptedActions,
        view,
      });
    } catch (error) {
      publish({
        phase: "recovering",
        recovery: { ...internal.recovery, authoritativeOutcomeUncertain: true, source: "operation_interrupted" },
      });
      return handleTransportFailure(error, "confirm_and_apply_preview", true);
    }
  }

  async function performTrustedCompanionProductOperation(input = {}) {
    if (!object(input) || !COMPANION_PRODUCT_OPERATIONS.has(input.operation)) {
      return deepFreeze({
        ok: false,
        reason: "COMPANION_PRODUCT_REQUEST_INVALID",
        trainingTruth: false,
      });
    }
    const transport = input.transport;
    try {
      assertStarcraftTmgCompanionProductTransportPort(transport);
    } catch {
      return deepFreeze({
        ok: false,
        reason: "COMPANION_PRODUCT_NOT_MOUNTED",
        trainingTruth: false,
      });
    }
    if (!binding) {
      return deepFreeze({
        ok: false,
        reason: "COMPANION_PRODUCT_BINDING_REQUIRED",
        trainingTruth: false,
      });
    }
    try {
      const result = await transport.execute({
        operation: input.operation,
        roomId: binding.roomId,
        seatToken: bindingCredential,
        ...(input.conversationId ? { conversationId: input.conversationId } : {}),
        ...(input.packageId ? { packageId: String(input.packageId) } : {}),
        ...(object(input.payload) ? { payload: clone(input.payload) } : {}),
      });
      return deepFreeze(clone(result));
    } catch (error) {
      const code = error instanceof StarcraftTmgCompanionProductTransportError
        || error instanceof StarcraftTmgClientTransportError
        ? error.code
        : String(error?.code || "COMPANION_PRODUCT_TRANSPORT_FAILED");
      return deepFreeze({
        ok: false,
        reason: code,
        details: scrubCredentialMaterial(
          safeErrorDetails(error, sensitiveValues),
          sensitiveValues,
        ),
        trainingTruth: false,
      });
    }
  }

  async function confirmTrustedRoleAgentPreview(input = {}) {
    const blocked = ensureOperational({ mutation: true });
    if (blocked) return rejection(blocked, { mutationAllowed: false });
    if (!object(input)) return rejection("AGENT_PREVIEW_INPUT_INVALID");
    try {
      assertExactKeys(input, ["preview", "expectedPreviewId"],
        "role agent preview ingress");
    } catch (error) {
      return rejection(error.code || "AGENT_PREVIEW_INPUT_INVALID");
    }
    const preview = input.preview;
    const expectedPreviewId = String(input.expectedPreviewId || "").trim();
    if (!object(preview)
      || !hasExactKeys(preview, ROLE_AGENT_PREVIEW_KEYS)
      || !expectedPreviewId
      || preview.previewId !== expectedPreviewId) {
      return rejection("AGENT_PREVIEW_NOT_CURRENT");
    }
    if (!internal.legalSpace
      || Number(internal.legalSpace.stateRevision) !== currentStateRevision()
      || internal.legalSpace.legalSpaceHash !== preview.legalSpaceHash) {
      const loaded = await loadLegalSpace();
      if (!loaded.ok) return loaded;
    }
    const identity = projectionAuthorityIdentity(
      internal.roomProjection,
      binding?.roomId,
    );
    const { previewProjectionHash, ...projectionCore } = preview;
    const expectedEntry = expectedPreviewEntry(
      internal.legalSpace,
      preview.proposal,
    );
    const token = String(preview.previewToken || "");
    const contentHash = String(preview.previewContentHash || "");
    const projectionValid = identity
      && expectedEntry
      && preview.schemaVersion
        === "starcraft_tmg_online_role_turn_runtime_v1.preview-projection"
      && previewProjectionHash === contractHash(projectionCore)
      && /^sc-preview-[A-Za-z0-9-]{8,128}$/u.test(String(preview.previewId || ""))
      && token.startsWith(`${preview.previewId}.`)
      && validContractHash(contentHash)
      && preview.roomId === identity.roomId
      && preview.matchBindingHash === identity.matchBindingHash
      && preview.expectedStateRevision === identity.stateRevision
      && preview.preStateHash === identity.stateHash
      && preview.legalSpaceHash === internal.legalSpace.legalSpaceHash
      && validContractHash(String(preview.candidateHash || ""))
      && preview.proposalHash === contractHash(preview.proposal)
      && (preview.proposal.kind !== "finite"
        || sameContract(preview.action, expectedEntry.action))
      && object(preview.result)
      && object(preview.confirmationPolicy)
      && preview.confirmationPolicy.requiresExplicitHuman === true
      && preview.confirmationRequired === true
      && preview.confirmationOwner === "human_outside_agent_runtime"
      && preview.modelMayConfirm === false
      && preview.modelMayApply === false
      && preview.trainingTruth === false;
    if (!projectionValid) {
      return rejection("AGENT_PREVIEW_RESPONSE_INVALID");
    }
    if (preview.proposal.kind === "finite"
      && preview.confirmationPolicy.baseClass !== expectedEntry.confirmationClass) {
      return rejection("AGENT_PREVIEW_RESPONSE_INVALID");
    }
    if (preview.proposal.kind === "parameterized"
      && (preview.action.actionType !== expectedEntry.actionType
        || preview.action.sideKey !== identity.sideKey
        || (expectedEntry.pieceId !== undefined
          && preview.action.pieceId !== expectedEntry.pieceId))) {
      return rejection("AGENT_PREVIEW_RESPONSE_INVALID");
    }

    // This private shape contains only the values needed by the existing
    // Confirm -> fenced Apply receipt verifier. It is never accepted as room
    // authority; the server verifies the opaque token and content hash again.
    internal.pendingPreview = clone({
      previewId: preview.previewId,
      previewToken: token,
      previewSeal: { contentHash },
      core: {
        legalSpaceHash: preview.legalSpaceHash,
        proposal: preview.proposal,
        proposalHash: preview.proposalHash,
        action: preview.action,
        result: preview.result,
        confirmationPolicy: preview.confirmationPolicy,
      },
    });
    return confirmAndApply({
      type: "confirm_and_apply_preview",
      previewId: preview.previewId,
    });
  }

  async function readReplay() {
    const blocked = ensureOperational();
    if (blocked) {
      if (internal.roomProjection) latchReplayIntegrity(blocked);
      return rejection(blocked, { mutationAllowed: false, integrityBlocked: Boolean(internal.roomProjection) });
    }
    try {
      const result = await request("read_replay");
      if (!result?.ok || result.matchesCurrent !== true) {
        const code = result?.reason || "REPLAY_MISMATCH";
        latchReplayIntegrity(code);
        return rejection(code, { integrityBlocked: true });
      }
      if (replayRevisionAheadOfProjection(
        result,
        internal.roomProjection,
        binding.roomId,
      )) {
        const refreshed = await refreshProjection("replay_revision_ahead");
        if (!refreshed.ok) {
          latchReplayIntegrity(
            refreshed.rejection?.code || "REPLAY_PROJECTION_REFRESH_FAILED",
          );
          return refreshed;
        }
      }
      if (!validReplayResponse(
        result,
        internal.roomProjection,
        binding.roomId,
      )) {
        latchReplayIntegrity("REPLAY_RESPONSE_INVALID");
        return rejection("REPLAY_RESPONSE_INVALID", { integrityBlocked: true });
      }
      const replay = replayReference(result);
      const view = publish({ replay, rejection: null });
      return deepFreeze({ ok: true, outcome: "replay_verified", replay, view });
    } catch (error) {
      const failed = await handleTransportFailure(error, "read_replay");
      if (internal.roomProjection) {
        latchReplayIntegrity(
          failed.rejection?.code || String(error?.code || "REPLAY_TRANSPORT_FAILED"),
        );
      }
      return failed;
    }
  }

  async function revalidateAuthority() {
    const blocked = ensureOperational();
    if (blocked) return rejection(blocked, { mutationAllowed: false });
    const refreshed = await refreshProjection("replay_integrity_revalidation");
    if (!refreshed.ok) {
      latchReplayIntegrity(refreshed.rejection?.code || "AUTHORITY_REFRESH_FAILED");
      return refreshed;
    }
    if (internal.integrity.replayBlocked === true) {
      publish({
        integrity: {
          ...internal.integrity,
          recoveryPhase: "replay_required",
        },
      });
    }
    try {
      const result = await request("read_replay");
      if (!result?.ok || result.matchesCurrent !== true || !validReplayResponse(
        result,
        internal.roomProjection,
        binding.roomId,
      )) {
        const code = result?.reason || (result?.matchesCurrent === false
          ? "REPLAY_MISMATCH" : "REPLAY_RESPONSE_INVALID");
        latchReplayIntegrity(code);
        return rejection(code, { integrityBlocked: true, revalidationFailed: true });
      }
      const replay = replayReference(result);
      const integrity = {
        schemaVersion: "starcraft_tmg_client_replay_integrity_latch_v1",
        replayBlocked: false,
        reason: null,
        blockedAtStateRevision: null,
        recoveryPhase: "clear",
        trainingTruth: false,
      };
      replayIntegrityByScope.delete(replayIntegrityRegistryKey(
        binding.roomId,
        binding.principalScopeHash,
      ));
      const view = publish({ integrity, replay, rejection: null });
      return deepFreeze({
        ok: true,
        outcome: "authority_revalidated",
        replay,
        view,
      });
    } catch (error) {
      const failed = await handleTransportFailure(error, "revalidate_authority");
      latchReplayIntegrity(failed.rejection?.code || "TRANSPORT_FAILED");
      return failed;
    }
  }

  async function handleTransportFailure(error, operation, outcomeUncertain = false) {
    const code = error instanceof StarcraftTmgClientTransportError ? error.code : String(error?.code || "TRANSPORT_FAILED");
    if (AUTHENTICATION_CODES.has(code)) {
      return rejectAuthentication(code, { operation, ...safeErrorDetails(error, sensitiveValues) });
    }
    if (RECOVERABLE_TRANSPORT_CODES.has(code)) {
      const cached = await recoverFromCache(code);
      if (outcomeUncertain) {
        publish({ recovery: { ...internal.recovery, authoritativeOutcomeUncertain: true, interruptedOperation: operation } });
      }
      return cached.ok ? deepFreeze({ ...cached, operation }) : cached;
    }
    return rejection(code, { operation, ...safeErrorDetails(error, sensitiveValues) });
  }

  async function handleAuxiliaryReadFailure(error, operation, patch = {}) {
    const code = error instanceof StarcraftTmgClientTransportError
      ? error.code : String(error?.code || "TRANSPORT_FAILED");
    if (AUTHENTICATION_CODES.has(code)) {
      return rejectAuthentication(code, {
        operation,
        ...safeErrorDetails(error, sensitiveValues),
      });
    }
    // A derived, read-only panel timing out does not prove that the room
    // authority is offline. Keep the last verified room projection usable and
    // degrade only that panel. Real lifecycle loss still enters the ordinary
    // offline cache path, and mutations retain stricter uncertainty handling.
    if (RECOVERABLE_TRANSPORT_CODES.has(code)
      && internal.roomProjection
      && operationalLifecycle(lifecycle.read())) {
      return rejection(code, {
        operation,
        auxiliaryReadUnavailable: true,
        roomProjectionRetained: true,
      }, "ready", patch);
    }
    return handleTransportFailure(error, operation);
  }

  async function updateCharacterPresentation(intent) {
    const operationalError = ensureOperational();
    if (operationalError) return rejection(operationalError);
    const current = internal.characterPresentation;
    if (!current
      || current.releaseChannel !== "development_internal"
      || current.capabilities?.selectPersona !== true) {
      return rejection("CHARACTER_SELECTION_UNAVAILABLE");
    }
    const expectedRevision = current.selector?.revision;
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      publish({
        characterPresentation: null,
        characterOfflineSnapshot: null,
        characterStatus: characterStatus("unavailable", {
          rejectionCode: "CHARACTER_PROJECTION_INVALID",
          readOnly: true,
        }),
      });
      return rejection("CHARACTER_PROJECTION_INVALID");
    }
    const spoilerIntent = intent.type === "set_character_spoiler_access";
    const operation = spoilerIntent
      ? "set_character_spoiler_access"
      : "select_character_persona";
    const payload = spoilerIntent
      ? { enabled: intent.enabled, expectedRevision }
      : { personaWorldbookId: intent.personaWorldbookId, expectedRevision };
    const responseContext = {
      operation: spoilerIntent ? "set_spoiler_access" : "select_persona",
      roomId: binding.roomId,
      principalScopeHash: binding.principalScopeHash,
      expectedRevision,
      previousStateHash: current.selector.stateHash,
      previousRoomRevision: currentRoomRevision(),
      previousSpoilerCeilingRank: current.selector.spoilerCeilingRank,
      previousKnowledgeCeilingRank: current.selector.knowledgeCeilingRank,
      previousFullCatalogueRevealed: current.selector.fullCatalogueRevealed,
      personaWorldbookId: spoilerIntent ? null : intent.personaWorldbookId,
      enabled: spoilerIntent ? intent.enabled : null,
    };
    if (spoilerIntent && intent.enabled === false) {
      await removeCharacterOfflineSnapshot();
    }
    publish({
      ...(spoilerIntent && intent.enabled === false
        ? { characterPresentation: null }
        : {}),
      characterStatus: characterStatus("updating", {
        lastSynchronizedAt: internal.characterStatus?.lastSynchronizedAt,
      }),
      rejection: null,
    });
    try {
      const result = await request(operation, payload);
      if (!result?.ok) {
        if (result?.reason === "stale_selector_revision") {
          await refreshProjection("character_selector_revision_conflict");
        }
        return rejection(result?.reason || "CHARACTER_SELECTION_REJECTED");
      }
      const validatedResponse = validateCharacterSelectionResponseV3(
        result,
        responseContext,
      );
      if (!validatedResponse) {
        await removeCharacterOfflineSnapshot();
        publish({
          characterPresentation: null,
          characterOfflineSnapshot: null,
          characterStatus: characterStatus("unavailable", {
            rejectionCode: "CHARACTER_SELECTION_RESPONSE_INVALID",
            readOnly: true,
          }),
        });
        return rejection("CHARACTER_SELECTION_RESPONSE_INVALID");
      }
      const refreshed = await refreshProjection("character_selection_applied");
      const refreshedCharacter = internal.characterPresentation;
      const refreshBound = refreshed.ok === true
        && internal.roomProjection?.room?.roomRevision === validatedResponse.roomRevision
        && refreshedCharacter?.releaseChannel === "development_internal"
        && refreshedCharacter.selector.revision === validatedResponse.transition.nextRevision
        && refreshedCharacter.selector.stateHash === validatedResponse.transition.nextStateHash
        && refreshedCharacter.selector.selectedPersonaWorldbookId
          === validatedResponse.projection.selector.selectedPersonaWorldbookId
        && refreshedCharacter.bindings.bindingHash
          === validatedResponse.projection.bindings.bindingHash;
      if (!refreshBound) {
        await removeCharacterOfflineSnapshot();
        publish({
          characterPresentation: null,
          characterOfflineSnapshot: null,
          characterStatus: characterStatus("unavailable", {
            rejectionCode: "CHARACTER_SELECTION_READBACK_MISMATCH",
            readOnly: true,
          }),
        });
        return rejection("CHARACTER_SELECTION_READBACK_MISMATCH", {
          refreshConfirmed: false,
        });
      }
      return deepFreeze({
        ok: true,
        outcome: spoilerIntent
          ? "character_spoiler_access_updated"
          : "character_persona_selected",
        refreshConfirmed: true,
        view: read(),
      });
    } catch (error) {
      if (String(error?.code || "") === "CHARACTER_PROJECTION_INVALID") {
        await removeCharacterOfflineSnapshot();
        publish({
          characterPresentation: null,
          characterOfflineSnapshot: null,
          characterStatus: characterStatus("unavailable", {
            rejectionCode: "CHARACTER_PROJECTION_INVALID",
            readOnly: true,
          }),
        });
        return rejection("CHARACTER_PROJECTION_INVALID");
      }
      return handleTransportFailure(error, operation, true);
    }
  }

  async function performDispatch(intentInput) {
    let intent;
    try {
      intent = validateIntent(
        intentInput,
        characterPresentationEnabled,
        sourceLocalizationEnabled,
      );
    } catch (error) {
      return rejection(error.code || "CLIENT_INPUT_INVALID", safeErrorDetails(error));
    }
    if (intent.type === "refresh_source_localization") {
      return refreshSourceLocalization("explicit_dispatch");
    }
    if (intent.type === "read_historical_rules") {
      return readHistoricalRulesDisplay();
    }
    if (intent.type === "refresh") return refreshProjection("explicit_dispatch");
    if (intent.type === "revalidate_authority") return revalidateAuthority();
    if (intent.type === "load_legal_space") return loadLegalSpace();
    if (intent.type === "load_battle_workbench") return loadBattleWorkbench();
    if (intent.type === "read_combat_timeline") return readCombatTimeline();
    if (intent.type === "read_model_los") return readModelLineOfSight(intent);
    if (intent.type === "preview_finite" || intent.type === "preview_parameterized") return previewIntent(intent);
    if (intent.type === "confirm_and_apply_preview") return confirmAndApply(intent);
    if (intent.type === "claim_control") return obtainControlLease({
      force: true,
      refreshAfterClaim: false,
    });
    if (intent.type === "issue_invite") return issueAccess("invite");
    if (intent.type === "issue_recovery") return issueAccess("recovery");
    if (intent.type === "select_character_persona"
      || intent.type === "set_character_spoiler_access") {
      if (!characterPresentationEnabled) {
        return rejection("CHARACTER_PRESENTATION_EXTENSION_NOT_ENABLED");
      }
      return updateCharacterPresentation(intent);
    }
    return readReplay();
  }

  function enqueue(operation) {
    const run = operationQueue.then(operation, operation);
    operationQueue = run.catch(() => {});
    return run;
  }

  function dispatch(intent) {
    if (["read_model_los", "read_combat_timeline"].includes(intent?.type)) return performDispatch(intent);
    if (intent?.type === "load_battle_workbench") {
      const run = auxiliaryReadQueue.then(
        () => performDispatch(intent),
        () => performDispatch(intent),
      );
      auxiliaryReadQueue = run.catch(() => {});
      return run;
    }
    return enqueue(() => performDispatch(intent));
  }

  function subscribe(listener) {
    if (typeof listener !== "function") throw new TypeError("Client Domain listener must be a function");
    listeners.add(listener);
    listener(read());
    return () => listeners.delete(listener);
  }

  let lifecycleAttached = options.startLifecycleDetached !== true;
  function bindLifecycle() {
    lifecycleUnsubscribe?.();
    lifecycleUnsubscribe = null;
    if (!lifecycleAttached) return;
    const onLifecycleChange = (snapshot) => {
      const wasOperational = operationalLifecycle(internal.lifecycle);
      const isOperational = operationalLifecycle(snapshot);
      publish({
        lifecycle: snapshot,
        ...(isOperational ? {} : {
          phase: internal.roomProjection ? "offline_read_only" : "unavailable",
          legalSpace: null,
          battleWorkbench: null,
          pendingPreview: null,
        }),
      });
      if (!wasOperational && isOperational && binding) {
        void enqueue(() => refreshProjection("lifecycle_resumed"));
      }
    };
    lifecycleUnsubscribe = lifecycle.subscribe(onLifecycleChange);
    const snapshot = lifecycle.read();
    if (snapshot.online !== internal.lifecycle.online || snapshot.visibility !== internal.lifecycle.visibility) {
      onLifecycleChange(snapshot);
    }
  }

  async function exchangeBootstrapAccess(roomId, access) {
    const operation = access.kind === "invite" ? "exchange_invite" : "exchange_recovery";
    const tokenField = access.kind === "invite" ? "inviteToken" : "recoveryToken";
    const accessAlreadyTracked = sensitiveValues.has(access.token);
    let exchangedSeatToken = "";
    sensitiveValues.add(access.token);
    try {
      const result = await transport.execute({
        operation,
        roomId,
        seatToken: "",
        payload: { [tokenField]: access.token },
      });
      if (!result?.ok) {
        return { ok: false, reason: result?.reason || "ACCESS_EXCHANGE_REJECTED" };
      }
      const seatToken = String(result.credential?.seatToken || "").trim();
      if (!hasExactKeys(result.credential, ["grantId", "seatKey", "roleMode", "seatToken"])
        || !ACCESS_TOKEN_PATTERN.test(seatToken)
        || !String(result.credential?.grantId || "").trim()
        || !String(result.credential?.seatKey || "").trim()
        || !String(result.credential?.roleMode || "").trim()) {
        return { ok: false, reason: "ACCESS_EXCHANGE_RESPONSE_INVALID" };
      }
      exchangedSeatToken = seatToken;
      const authorityOperation = access.kind === "invite" ? "exchange_invite" : "recover_seat";
      if (!structurallyValidAuthorityAccessReceipt(result.receipt, {
        kind: access.kind,
        operation: authorityOperation,
        roomId,
      })) {
        return { ok: false, reason: "ACCESS_EXCHANGE_RECEIPT_INVALID" };
      }
      const expectedAccessDigest = roomBoundTokenDigest(
        roomId,
        access.token,
        access.kind === "invite" ? "invite" : "seat_recovery",
      );
      const expectedSeatTokenDigest = roomBoundTokenDigest(roomId, seatToken, "seat_grant");
      if (result.receipt.tokenDigest !== expectedAccessDigest
        || result.receipt.issuedSeatTokenDigest !== expectedSeatTokenDigest
        || result.receipt.status !== "used"
        || !String(result.receipt.subjectId || "").trim()
        || result.credential?.grantId !== result.receipt.issuedGrantId
        || result.credential?.seatKey !== result.receipt.seatKey
        || result.credential?.roleMode !== result.receipt.issuedRoleMode) {
        return { ok: false, reason: "ACCESS_EXCHANGE_BINDING_INVALID" };
      }
      sensitiveValues.add(seatToken);
      return {
        ok: true,
        seatToken,
        accessReceipt: accessReceiptReference(result.receipt, access.kind),
        expectedViewer: {
          grantId: result.credential.grantId,
          seatKey: result.credential.seatKey,
          roleMode: result.credential.roleMode,
          grantRecoveryRevision: result.receipt.postRevisions.seatRecoveryRevision,
          matchBindingHash: result.receipt.matchBindingHash,
          refereeKeyId: result.receipt.refereeKeyId,
          refereePublicKeyFingerprint: result.receipt.refereePublicKeyFingerprint,
        },
      };
    } finally {
      if (!accessAlreadyTracked
        && access.token !== bindingCredential
        && access.token !== exchangedSeatToken) {
        sensitiveValues.delete(access.token);
      }
    }
  }

  async function performBootstrap(input) {
    let normalized;
    try {
      normalized = validateBootstrap(input);
    } catch (error) {
      return rejection(error.code || "CLIENT_INPUT_INVALID", safeErrorDetails(error, sensitiveValues), internal.phase);
    }
    if (bindingCredential && !normalized.seatToken && !normalized.access) {
      return rejection(
        "CLIENT_PRINCIPAL_DOWNGRADE_REQUIRES_EXPLICIT_CLEAR",
        { requestedRoomId: normalized.roomId },
        internal.phase,
      );
    }
    let seatToken = normalized.seatToken;
    let bootstrapAccessReceipt = null;
    let expectedViewer = null;
    if (normalized.access
      && replayIntegrityByScope.size >= MAX_REPLAY_INTEGRITY_SCOPES) {
      return rejection("REPLAY_INTEGRITY_REGISTRY_SATURATED", {
        blockedScopeCount: replayIntegrityByScope.size,
        requestedRoomId: normalized.roomId,
        accessKind: normalized.access.kind,
        accessExchangeAttempted: false,
        mutationAllowed: false,
      }, internal.phase);
    }
    if (normalized.access) {
      if (!binding) {
        publish({
          phase: "exchanging_access",
          locator: { roomId: normalized.roomId },
          surface: normalized.surface,
          locale: normalized.locale,
          rejection: null,
        });
      }
      try {
        const exchanged = await exchangeBootstrapAccess(normalized.roomId, normalized.access);
        if (!exchanged.ok) {
          return rejection(
            exchanged.reason,
            { kind: normalized.access.kind },
            binding ? internal.phase : "blocked",
          );
        }
        seatToken = exchanged.seatToken;
        bootstrapAccessReceipt = exchanged.accessReceipt;
        expectedViewer = exchanged.expectedViewer;
      } catch (error) {
        const code = error instanceof StarcraftTmgClientTransportError
          ? error.code
          : String(error?.code || "TRANSPORT_FAILED");
        return rejection(
          code,
          { operation: `exchange_${normalized.access.kind}`, ...safeErrorDetails(error, sensitiveValues) },
          binding
            ? internal.phase
            : RECOVERABLE_TRANSPORT_CODES.has(code) ? "unavailable" : "blocked",
        );
      }
    }
    if (seatToken) sensitiveValues.add(seatToken);
    const principalScopeHash = hashStarcraftTmgClientContract({
      schemaVersion: "starcraft_tmg_client_principal_scope_v1",
      roomId: normalized.roomId,
      seatToken: seatToken || "public",
    });
    const cacheKey = hashStarcraftTmgClientContract({
      schemaVersion: "starcraft_tmg_client_projection_cache_key_v1",
      roomId: normalized.roomId,
      principalScopeHash,
    });
    const integrityScopeKey = replayIntegrityRegistryKey(normalized.roomId, principalScopeHash);
    const currentIntegrityScopeKey = binding
      ? replayIntegrityRegistryKey(binding.roomId, binding.principalScopeHash)
      : null;
    if (integrityScopeKey !== currentIntegrityScopeKey
      && !replayIntegrityByScope.has(integrityScopeKey)
      && replayIntegrityByScope.size >= MAX_REPLAY_INTEGRITY_SCOPES) {
      if (seatToken && seatToken !== bindingCredential) sensitiveValues.delete(seatToken);
      return rejection("REPLAY_INTEGRITY_REGISTRY_SATURATED", {
        blockedScopeCount: replayIntegrityByScope.size,
        requestedRoomId: normalized.roomId,
        mutationAllowed: false,
      }, internal.phase);
    }
    binding = {
      roomId: normalized.roomId,
      surface: normalized.surface,
      locale: normalized.locale,
      principalScopeHash,
      cacheKey,
      expectedViewer,
    };
    const previousBindingCredential = bindingCredential;
    bindingCredential = seatToken;
    if (previousBindingCredential && previousBindingCredential !== seatToken) {
      sensitiveValues.delete(previousBindingCredential);
    }
    controlLeaseReference = null;
    const restoredIntegrity = clone(replayIntegrityByScope.get(integrityScopeKey) || {
      schemaVersion: "starcraft_tmg_client_replay_integrity_latch_v1",
      replayBlocked: false,
      reason: null,
      blockedAtStateRevision: null,
      recoveryPhase: "clear",
      trainingTruth: false,
    });
    internal = {
      clientRevision: internal.clientRevision,
      phase: "binding",
      locator: { roomId: normalized.roomId },
      principalScopeHash,
      surface: normalized.surface,
      locale: normalized.locale,
      lifecycle: clone(lifecycle.read()),
      roomProjection: null,
      characterPresentation: null,
      characterOfflineSnapshot: null,
      characterStatus: characterStatus("loading"),
      sourceLocalization: internal.sourceLocalization,
      sourceLocalizationStatus: internal.sourceLocalizationStatus,
      historicalRulesDisplay: null,
      historicalRulesStatus: historicalRulesStatus("not_loaded"),
      legalSpace: null,
      battleWorkbench: null,
      pendingPreview: null,
      lastReceipt: null,
      replay: null,
      control: unclaimedControl(),
      accessReceipt: bootstrapAccessReceipt,
      integrity: restoredIntegrity,
      rejection: null,
      recovery: {
        cacheStatus: "not_checked",
        source: "none",
        authoritativeOutcomeUncertain: false,
        lastSynchronizedAt: null,
      },
      trainingTruth: false,
    };
    publish();
    bindLifecycle();
    return refreshProjection("bootstrap");
  }

  function bootstrap(input) {
    return enqueue(() => performBootstrap(input));
  }

  if (sourceLocalizationEnabled) bindLifecycle();
  currentView = buildView();
  const clientDomain = Object.freeze({ bootstrap, read, dispatch, subscribe });
  ROLE_AGENT_PREVIEW_INGRESS.set(clientDomain, (input) =>
    enqueue(() => confirmTrustedRoleAgentPreview(input)));
  COMPANION_PRODUCT_INGRESS.set(clientDomain, (input) =>
    enqueue(() => performTrustedCompanionProductOperation(input)));
  CLIENT_LIFECYCLE_ATTACHMENT.set(clientDomain, attached => {
    if (lifecycleAttached === attached) return;
    lifecycleAttached = attached;
    if (binding || sourceLocalizationEnabled) bindLifecycle();
  });
  HOSTED_PHYSICAL_INGRESS.set(clientDomain, execute => enqueue(async () => {
    if (!binding || !bindingCredential) return { ok: false, reason: 'SEAT_BINDING_REQUIRED' };
    try { return deepFreeze(clone(await execute({ roomId: binding.roomId, seatToken: bindingCredential }))); }
    catch { return { ok: false, reason: 'PHYSICAL_OPERATION_TRANSPORT_FAILED' }; }
  }));
  return clientDomain;
}
