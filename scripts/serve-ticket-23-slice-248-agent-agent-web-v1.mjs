#!/usr/bin/env node

import http from "node:http";
import { generateKeyPairSync, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync } from "node:fs";
import { appendFile, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  createStarcraftTmgLevel3HttpAdapter,
  STARCRAFT_TMG_LEVEL3_API_PREFIX,
} from "../packages/http-adapter/handler-v1.mjs";
import {
  STARCRAFT_TMG_HOSTED_BOT_SEAT_API_PREFIX,
  STARCRAFT_TMG_HOSTED_BOT_SEAT_HTTP_VERSION,
} from "../packages/client-domain/hosted-bot-seat-transport-v1.mjs";
import { createStarcraftTmgRefereeCrypto } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createStarcraftTmgLiveOpponentProviderStackV1 } from
  "../packages/online-agent-session/live-opponent-provider-stack-v1.mjs";
import { createSqliteStarcraftTmgHostedBotSeatStoreV1 } from
  "../packages/online-agent-session/sqlite-hosted-bot-seat-store-v1.mjs";
import { createSqliteStarcraftTmgMatchDecisionJournalV1 } from
  "../packages/online-agent-session/sqlite-match-decision-journal-v1.mjs";
import { createOfficialCompetitiveMapConfiguratorV1 } from
  "../packages/product-composition/official-competitive-map-configurator-v1.mjs";
import { createStarcraftTmgPrivatePayloadCodec } from
  "../packages/room-store/room-store-v1.mjs";
import { createSqliteStarcraftTmgRoomStore } from
  "../packages/room-store/sqlite-room-store-v1.mjs";
import { createStarcraftTmgLiveMatchEvolutionExportV1 } from
  "../packages/training-data/live-match-evolution-export-v1.mjs";
import { createTicket20AgentAgentDemoFixtureV1 } from
  "./support/ticket20-human-agent-demo-fixture-v1.mjs";
import { STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 } from
  "../content/provider/ticket-23-live-provider-profiles-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIVE_ROOT = path.join(ROOT,
  "build/ticket-23-slice-248-standard-2000-aa-live-v1");
const CURRENT_WEB_ROOT = path.join(ROOT, "apps/starcraft-tmg-expo/dist");
const PRODUCT_WEB_ROOT = CURRENT_WEB_ROOT;
const WEB_SOURCE_ROOT = path.join(ROOT, "apps/starcraft-tmg-expo");
const WEB_SOURCE_DIRECTORIES = Object.freeze([
  "app", "assets", "components", "constants", "hooks", "lib",
]);
const WEB_SOURCE_FILES = Object.freeze([
  "app.config.ts", "babel.config.js", "global.css", "metro.config.js",
  "package.json", "tailwind.config.js", "tsconfig.json",
]);
// Expo resolves these workspace modules into the static browser bundle. A
// source-only timestamp check used to miss them, allowing a newer viewer
// projection contract to be served to an older browser validator.
const WEB_TRANSITIVE_SOURCE_PATHS = Object.freeze([
  path.join(ROOT, "packages/client-domain"),
  path.join(ROOT,
    "packages/online-agent-session/portable-credential-material-v1.mjs"),
  path.join(ROOT,
    "packages/online-agent-session/portable-http-wire-v1.mjs"),
  path.join(ROOT,
    "content/official-faq-f3-movement-battlefield-deployment-binding-v1.mjs"),
  path.join(ROOT,
    "content/official-faq-f4-ability-tactical-keyword-binding-v1.mjs"),
]);
const PRODUCT_WEB_DOCUMENTS = new Map([
  ["/", "index.html"], ["/index.html", "index.html"],
  ["/army", "army.html"], ["/match", "match.html"],
  ["/tools", "tools.html"], ["/settings", "settings.html"],
  ["/(tabs)", "(tabs)/index.html"],
  ["/(tabs)/army", "(tabs)/army.html"],
  ["/(tabs)/match", "(tabs)/match.html"],
  ["/(tabs)/tools", "(tabs)/tools.html"],
  ["/(tabs)/settings", "(tabs)/settings.html"],
]);
const MIME_TYPES = Object.freeze({
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp",
  ".woff": "font/woff", ".woff2": "font/woff2",
});
const PUBLIC_BROWSER_CONTENT_MODULES = new Set([
  "official-faq-f3-movement-battlefield-deployment-binding-v1.mjs",
  "official-faq-f4-ability-tactical-keyword-binding-v1.mjs",
]);
const MAX_BODY_BYTES = 256 * 1024;
const SEATS = Object.freeze(["player1", "player2"]);

function sourceDomain(value) {
  return value?.sourceDomain || value;
}

function sourceAction(value) {
  let current = value;
  while (current?.sourceAction) current = current.sourceAction;
  return current || {};
}

function actionIdentity(value) {
  const action = sourceAction(value);
  return {
    actionType: action.actionType || null,
    sideKey: action.sideKey || null,
    phase: action.phase || null,
    pieceId: action.pieceId || null,
    abilityName: action.abilityName || null,
    effectKind: action.effectKind
      || action.abilityPlan?.effectKind
      || action.characteristicStatusPlan?.effectKind || null,
    definitionId: action.definitionId || null,
    chosenFirstActorSideKey: action.chosenFirstActorSideKey || null,
  };
}

function sameActionIdentity(left, right) {
  const a = actionIdentity(left);
  const b = actionIdentity(right);
  const core = ["actionType", "sideKey", "phase", "pieceId"];
  if (!core.every((key) => a[key] === b[key])) return false;
  // Accepted executable actions may intentionally omit presentation-only
  // identity fields retained by their source parameter domain. Match every
  // discriminator preserved by the historical action, then require the caller
  // to prove the result is unique instead of treating an omitted label as a
  // different Rules action.
  return ["abilityName", "effectKind", "definitionId",
    "chosenFirstActorSideKey"].every((key) => (
    b[key] === null || a[key] === b[key]
  ));
}

async function loadForkSource(sourceDirectory, throughRevision) {
  const sourcePrivate = JSON.parse(await readFile(path.join(sourceDirectory,
    "runner-private.json"), "utf8"));
  const sourceRunId = path.basename(sourceDirectory);
  const sourceStore = createSqliteStarcraftTmgRoomStore({
    filename: path.join(sourceDirectory, "room.sqlite"),
    privatePayloadCodec: createStarcraftTmgPrivatePayloadCodec({
      key: sourcePrivate.storeEncryptionKeyBase64,
      keyId: `ticket23-slice248-room-store-${sourceRunId}`,
      trustLevel: "development_persistent",
    }),
  });
  try {
    const bundle = await sourceStore.loadReplayBundle(sourcePrivate.roomId);
    const receipts = (bundle.privateJournal || [])
      .filter((entry) => entry.payload?.type === "accepted_transition")
      .map((entry) => entry.payload.payload.receipt)
      .filter((receipt) => Number(receipt.postStateRevision) <= throughRevision)
      .sort((left, right) => Number(left.postStateRevision)
        - Number(right.postStateRevision));
    if (receipts.length !== throughRevision
      || Number(receipts.at(-1)?.postStateRevision || 0) !== throughRevision) {
      throw new Error("SLICE265_FORK_PREFIX_INCOMPLETE");
    }
    const sourceActions = (await readFile(path.join(sourceDirectory,
      "actions.ndjson"), "utf8")).split(/\r?\n/gu).filter(Boolean)
      .map((line) => JSON.parse(line))
      .filter((entry) => Number(entry.postStateRevision) <= throughRevision)
      .sort((left, right) => Number(left.postStateRevision)
        - Number(right.postStateRevision));
    return { sourceRunId, sourceRoomId: sourcePrivate.roomId,
      sourceDirectory, receipts, sourceActions };
  } finally {
    sourceStore.close();
  }
}

async function seedForkContinuity({ fixture, roomId, forkSource, fork }) {
  const seatBindings = {
    player1: {
      seatToken: fixture.createdRoom.credentials.human.seatToken,
      scope: fixture.player1Scope,
      continuity: fixture.player1Continuity,
    },
    player2: {
      seatToken: fixture.createdRoom.credentials.bot.seatToken,
      scope: fixture.botScope,
      continuity: fixture.continuity,
    },
  };
  const seeds = [];
  for (const [sideKey, binding] of Object.entries(seatBindings)) {
    const source = forkSource.sourceActions.filter((entry) =>
      entry.sideKey === sideKey && entry.modelDecision === true).at(-1);
    if (!source) continue;
    const room = await fixture.roomRuntime.readRoom({ roomId,
      seatToken: binding.seatToken });
    const legal = await fixture.roomRuntime.legalSpace({ roomId,
      seatToken: binding.seatToken });
    if (!room?.ok || !legal?.ok) {
      throw new Error(`SLICE265_FORK_MEMORY_AUTHORITY_FAILED:${sideKey}`);
    }
    const sourcePlan = source.planRevision || {};
    const sourceIntent = source.intent || {};
    const planId = `fork-prefix-${sideKey}-${fork.sourceRunId}-r${
      fork.throughStateRevision}`;
    const persisted = await binding.continuity.record({
      scope: binding.scope,
      roomProjection: room.projection,
      legalSpace: legal.legalSpace,
      turnPlan: {
        planId,
        sourcePlanId: sourcePlan.planId || null,
        objective: sourcePlan.objective || sourceIntent.purpose || null,
        currentGoal: sourcePlan.currentGoal || sourceIntent.currentGoal || null,
        strategicApproach: structuredClone(sourcePlan.strategicApproach || []),
        activationPriorities: structuredClone(
          sourcePlan.activationPriorities || []),
        resourcePolicy: structuredClone(sourcePlan.resourcePolicy || []),
        initiativePolicy: structuredClone(sourcePlan.initiativePolicy || []),
        reservePolicy: structuredClone(sourcePlan.reservePolicy || []),
        reviseIf: structuredClone(sourcePlan.reviseIf
          || sourceIntent.stopOrReplanTriggers || []),
        opponentModel: structuredClone(sourcePlan.opponentModel || []),
        status: "active",
        revisionReason:
          "last legal high-strategy prefix replayed into a fresh branch",
        forkSourceRunId: fork.sourceRunId,
        forkThroughStateRevision: fork.throughStateRevision,
        eligibleForTraining: false,
        trainingTruth: false,
      },
      decision: {
        candidateId: null,
        planId,
        intentId: null,
        currentGoal: sourceIntent.currentGoal || sourcePlan.currentGoal || null,
        selectedReason: sourceIntent.selectedReason || null,
        decisionSummary: sourceIntent.decisionSummary || null,
        planContinuity:
          "Recovered from the last legal high-strategy prefix; reassess from current Rules authority before selecting a new candidate.",
        scoreOrPositionValue: sourceIntent.scoreOrPositionValue || null,
        expectedOwnOutcome: sourceIntent.expectedOwnOutcome || null,
        predictedOpponentResponses: structuredClone(
          sourceIntent.predictedOpponentResponses || []),
        tradeoffs: structuredClone(sourceIntent.tradeoffs || []),
        risks: structuredClone(sourceIntent.risks || []),
        fallbacks: structuredClone(sourceIntent.fallbacks || []),
        unitIds: structuredClone(sourceIntent.unitIds || []),
        abilitiesIntended: structuredClone(
          sourceIntent.abilitiesIntended || []),
        resourcesIntended: structuredClone(
          sourceIntent.resourcesIntended || []),
        nextDecisionFocus: sourceIntent.nextDecisionFocus || null,
        rejectedAlternatives: structuredClone(
          sourceIntent.rejectedAlternatives || []),
      },
      decisionStatus: "fork_prefix_replayed_reassessment_required",
      outcome: {
        status: "fork_prefix_replayed_and_replay_verified",
        receiptHash: fork.replayedTransitions.at(-1)?.branchJournalHash || null,
        resultSummary: `Replayed accepted source prefix through revision ${
          fork.throughStateRevision}; invalid suffix was not copied.`,
        observedSignals: ["authoritative_prefix_replayed",
          "invalid_suffix_excluded"],
        planImpact: "reassess_against_fresh_legal_space",
        sourceRunId: fork.sourceRunId,
        sourceStateRevision: Number(source.postStateRevision),
        eligibleForTraining: false,
        trainingTruth: false,
      },
    });
    seeds.push({ sideKey, sourceStateRevision: Number(source.postStateRevision),
      recordCount: persisted.recorded, status: "seeded_for_reassessment" });
  }
  return seeds;
}

async function replayForkPrefix({ fixture, roomId, forkSource }) {
  const seatTokens = {
    player1: fixture.createdRoom.credentials.human.seatToken,
    player2: fixture.createdRoom.credentials.bot.seatToken,
  };
  const replayedTransitions = [];
  for (const sourceReceipt of forkSource.receipts) {
    const seatKey = sourceReceipt.applyingSeatKey;
    const seatToken = seatTokens[seatKey];
    const aggregate = await fixture.roomRuntime.roomStore.loadRoom(roomId);
    const legal = await fixture.roomRuntime.legalSpace({ roomId, seatToken });
    if (!legal?.ok) throw new Error(`SLICE265_FORK_LEGALSPACE_FAILED:${
      legal?.reason || seatKey}`);
    const sourceProposal = sourceReceipt.proposal;
    let previewInput;
    if (sourceProposal.kind === "finite") {
      const candidate = (legal.legalSpace.finiteActions || []).find((entry) =>
        sameActionIdentity(entry.action, sourceReceipt.action));
      if (!candidate) throw new Error(
        `SLICE265_FORK_FINITE_ACTION_MISSING:${sourceReceipt.postStateRevision}`);
      previewInput = { candidateId: candidate.actionKey };
    } else {
      const domains = (legal.legalSpace.parameterDomains || []).filter((entry) =>
        sameActionIdentity(sourceDomain(entry), sourceReceipt.action));
      const domainMatchStatus = domains.length === 0 ? "MISSING" : "AMBIGUOUS";
      if (domains.length !== 1) throw new Error(
        "SLICE265_FORK_DOMAIN_" + domainMatchStatus + ":"
          + sourceReceipt.postStateRevision + ":" + domains.length);
      const [domain] = domains;
      previewInput = { proposal: { kind: "parameterized",
        domainId: domain.domainId,
        parameters: structuredClone(sourceProposal.parameters) } };
    }
    const preview = await fixture.roomRuntime.previewAction({
      roomId, seatToken, ...previewInput,
      expectedMatchBindingHash: fixture.createdRoom.matchBinding.bindingHash,
      expectedLegalSpaceHash: legal.legalSpace.legalSpaceHash,
      expectedStateRevision: aggregate.stateRevision,
      expectedStateHash: aggregate.envelope.stateHash,
    });
    if (!preview?.ok) throw new Error(`SLICE265_FORK_PREVIEW_FAILED:${
      sourceReceipt.postStateRevision}:${JSON.stringify({
        reason: preview?.reason || "unknown",
        message: preview?.message || null,
        rulesReason: preview?.rulesReason || null,
        field: preview?.field || null,
        actionIdentity: actionIdentity(sourceReceipt.action),
      })}`);
    let confirmationId = null;
    if (preview.confirmationRequired) {
      const confirmed = await fixture.roomRuntime.confirmPreview({
        roomId, seatToken,
        previewId: preview.preview.previewId,
        previewToken: preview.preview.previewToken,
        previewContentHash: preview.preview.previewSeal.contentHash,
      });
      if (!confirmed?.ok) throw new Error(`SLICE265_FORK_CONFIRM_FAILED:${
        sourceReceipt.postStateRevision}:${confirmed?.reason || "unknown"}`);
      confirmationId = confirmed.confirmation.confirmationId;
    }
    const control = await fixture.roomRuntime.claimControl({
      roomId, seatToken,
      sessionId: `slice265-fork-prefix:${roomId}:${seatKey}`,
    });
    if (!control?.ok) throw new Error(`SLICE265_FORK_CONTROL_FAILED:${
      sourceReceipt.postStateRevision}:${control?.reason || "unknown"}`);
    const applied = await fixture.roomRuntime.applyAction({
      roomId, seatToken,
      previewId: preview.preview.previewId,
      confirmationId,
      leaseId: control.controlLease.leaseId,
      leaseFence: control.controlLease.leaseFence,
      expectedStateRevision: aggregate.stateRevision,
      idempotencyKey: `slice265-fork-prefix:${sourceReceipt.postStateRevision}`,
    });
    if (!applied?.ok) throw new Error(`SLICE265_FORK_APPLY_FAILED:${
      sourceReceipt.postStateRevision}:${applied?.reason || "unknown"}`);
    replayedTransitions.push({
      sourceStateRevision: sourceReceipt.postStateRevision,
      sourceJournalHash: sourceReceipt.journalHash,
      branchStateRevision: applied.receipt.postStateRevision,
      branchJournalHash: applied.receipt.journalHash,
      branchStateHash: applied.receipt.postStateHash,
      actionType: applied.receipt.action.actionType,
      sideKey: seatKey,
    });
  }
  return {
    schema: "ticket25_slice265_high_strategy_fork_v1",
    sourceRunId: forkSource.sourceRunId,
    sourceRoomId: forkSource.sourceRoomId,
    throughStateRevision: forkSource.receipts.length,
    replayedTransitions,
    providerCalls: 0,
    paidCostCny: 0,
    invalidSuffixCopied: false,
    trainingTruth: false,
  };
}

function safeFile(root, relativePath) {
  const target = path.resolve(root, relativePath);
  return target === root || target.startsWith(`${root}${path.sep}`)
    ? target : null;
}

function staticCandidate(pathname) {
  if (pathname.startsWith("/packages/")) return {
    root: path.join(ROOT, "packages"),
    relativePath: pathname.slice("/packages/".length),
  };
  if (pathname.startsWith("/content/")) {
    const relativePath = pathname.slice("/content/".length);
    return PUBLIC_BROWSER_CONTENT_MODULES.has(relativePath)
      ? { root: path.join(ROOT, "content"), relativePath } : null;
  }
  if (pathname.startsWith("/assets/client/")) return {
    root: path.join(ROOT, "assets/client"),
    relativePath: pathname.slice("/assets/client/".length),
  };
  if (PRODUCT_WEB_DOCUMENTS.has(pathname)) return {
    root: PRODUCT_WEB_ROOT,
    relativePath: PRODUCT_WEB_DOCUMENTS.get(pathname),
  };
  if (pathname === "/room" || pathname.startsWith("/room/")) return {
    root: PRODUCT_WEB_ROOT, relativePath: "room/[roomId].html",
  };
  return { root: PRODUCT_WEB_ROOT,
    relativePath: pathname.replace(/^\/+/, "") };
}

async function serveFile(response, descriptor, extraHeaders = {}) {
  if (!descriptor) return false;
  const filename = safeFile(descriptor.root, descriptor.relativePath);
  if (!filename) return false;
  try {
    const info = await stat(filename);
    if (!info.isFile()) return false;
    const body = await readFile(filename);
    response.writeHead(200, {
      "cache-control": "no-store",
      "content-length": String(body.byteLength),
      "content-type": MIME_TYPES[path.extname(filename)]
        || "application/octet-stream",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      ...extraHeaders,
    });
    response.end(body);
    return true;
  } catch {
    return false;
  }
}

function sendJson(response, status, body) {
  const bytes = Buffer.from(JSON.stringify(body), "utf8");
  response.writeHead(status, {
    "cache-control": "private, no-store, max-age=0",
    "content-length": String(bytes.byteLength),
    "content-type": "application/json; charset=utf-8",
    "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
  });
  response.end(bytes);
}

async function readRequestBody(request) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.byteLength;
    if (bytes > MAX_BODY_BYTES) throw new Error("PAYLOAD_TOO_LARGE");
    chunks.push(chunk);
  }
  const rawBody = Buffer.concat(chunks);
  return { rawBody, body: rawBody.byteLength
    ? JSON.parse(rawBody.toString("utf8")) : {}, bodyBytes: rawBody.byteLength };
}

function authorizeRunner(request, runnerToken) {
  const supplied = Buffer.from(String(
    request.headers["x-ticket23-runner-token"] || ""), "utf8");
  const expected = Buffer.from(runnerToken, "utf8");
  return supplied.byteLength === expected.byteLength
    && timingSafeEqual(supplied, expected);
}

function authorizeUiControl(request, uiControlToken) {
  const cookie = String(request.headers.cookie || "").split(";")
    .map((entry) => entry.trim()).find((entry) => (
      entry.startsWith("ticket23_a2a_ui=")
    ));
  const supplied = Buffer.from(cookie
    ? decodeURIComponent(cookie.slice("ticket23_a2a_ui=".length)) : "", "utf8");
  const expected = Buffer.from(uiControlToken, "utf8");
  return supplied.byteLength === expected.byteLength
    && timingSafeEqual(supplied, expected);
}

async function newestFileMtime(target) {
  if (!existsSync(target)) return 0;
  const info = await stat(target);
  if (info.isFile()) return info.mtimeMs;
  let newest = 0;
  for (const entry of await readdir(target, { withFileTypes: true })) {
    if (entry.name === "dist" || entry.name === "node_modules") continue;
    newest = Math.max(newest, await newestFileMtime(path.join(
      target, entry.name)));
  }
  return newest;
}

async function verifyCurrentWebBundle() {
  const indexPath = path.join(CURRENT_WEB_ROOT, "index.html");
  if (!existsSync(indexPath)) {
    throw new Error("SLICE248_CURRENT_WEB_EXPORT_MISSING");
  }
  const sourceMtimes = await Promise.all([
    ...WEB_SOURCE_DIRECTORIES.map((entry) => newestFileMtime(path.join(
      WEB_SOURCE_ROOT, entry))),
    ...WEB_SOURCE_FILES.map((entry) => newestFileMtime(path.join(
      WEB_SOURCE_ROOT, entry))),
    ...WEB_TRANSITIVE_SOURCE_PATHS.map(newestFileMtime),
  ]);
  const newestSourceMtimeMs = Math.max(...sourceMtimes);
  const indexMtimeMs = (await stat(indexPath)).mtimeMs;
  if (indexMtimeMs < newestSourceMtimeMs) {
    throw Object.assign(new Error("SLICE248_CURRENT_WEB_EXPORT_STALE"), {
      indexMtimeMs,
      newestSourceMtimeMs,
    });
  }
  return {
    root: path.relative(ROOT, CURRENT_WEB_ROOT),
    entry: path.relative(ROOT, indexPath),
    indexMtimeMs,
    newestSourceMtimeMs,
    currentSourceNotNewer: true,
  };
}

function sumUsage(projections) {
  const rows = Object.values(projections).map((entry) => entry?.usage || {});
  return {
    providerCalls: rows.reduce((sum, entry) =>
      sum + Number(entry.providerCalls || 0), 0),
    inputUnits: rows.reduce((sum, entry) =>
      sum + Number(entry.inputUnits || 0), 0),
    outputUnits: rows.reduce((sum, entry) =>
      sum + Number(entry.outputUnits || 0), 0),
    totalUnits: rows.reduce((sum, entry) =>
      sum + Number(entry.totalUnits || 0), 0),
    estimatedCostCnyMicros: rows.reduce((sum, entry) =>
      sum + Number(entry.estimatedCostCnyMicros || 0), 0),
  };
}

function compactTrace(trace = {}) {
  return Object.fromEntries([
    "applyReceiptHash", "actionType", "authorityActionType", "candidateId",
    "pieceId", "postStateRevision", "postStateHash",
    "publicDecisionSummary", "decisionMaterialEvidence", "plan", "assessment",
    "planRevision", "intent",
    "plannerResult", "lifecycleAssessment",
    "formationSelection", "assetPlacementSelection", "placementRationales",
    "selectedReason", "risk", "providerCalls", "providerInputUnits",
    "providerOutputUnits", "providerTotalUnits", "matchEstimatedCostCnyMicros",
    "replayMatchesCurrent",
  ].filter((key) => trace[key] !== undefined).map((key) => [key, trace[key]]));
}

function compactSeatProjection(projection = {}) {
  const bot = projection.bot || projection;
  return {
    bot: {
      lifecycle: bot.lifecycle || null,
      driveStatus: bot.driveStatus || null,
      actionCount: Number(bot.actionCount || 0),
      issues: Array.isArray(bot.issues) ? bot.issues : [],
      recentTraces: (bot.recentTraces || []).slice(-4).map(compactTrace),
    },
    notificationIssues: Array.isArray(projection.notificationIssues)
      ? projection.notificationIssues : [],
  };
}

function compactProviderProjection(projection = {}) {
  return {
    lifecycle: projection.lifecycle || null,
    issues: Array.isArray(projection.issues) ? projection.issues : [],
    usage: projection.usage || {},
  };
}

async function main() {
  const forkPreflightOnly = process.argv.includes("--fork-preflight-only");
  const requestedAssaultChoiceTeachPatch = process.argv.includes(
    "--assault-choice-skill=v1");
  const webBundle = forkPreflightOnly ? {
    status: "skipped_for_rules_only_fork_preflight",
    sourceRefreshPerformed: false,
    trainingTruth: false,
  } : await verifyCurrentWebBundle();
  const resumeArgument = process.argv.find((entry) =>
    entry.startsWith("--resume-directory="));
  const requestedResumeDirectory = resumeArgument
    ? path.resolve(resumeArgument.slice("--resume-directory=".length)) : null;
  if (requestedResumeDirectory
    && requestedResumeDirectory !== LIVE_ROOT
    && !requestedResumeDirectory.startsWith(`${LIVE_ROOT}${path.sep}`)) {
    throw new Error("SLICE248_RESUME_DIRECTORY_OUTSIDE_LIVE_ROOT");
  }
  const forkSourceArgument = process.argv.find((entry) =>
    entry.startsWith("--fork-source-directory="));
  const requestedForkSourceDirectory = forkSourceArgument
    ? path.resolve(forkSourceArgument.slice("--fork-source-directory=".length))
    : null;
  const forkRevisionArgument = process.argv.find((entry) =>
    entry.startsWith("--fork-through-revision="));
  const forkThroughRevision = forkRevisionArgument
    ? Number(forkRevisionArgument.slice("--fork-through-revision=".length))
    : null;
  if (requestedResumeDirectory && requestedForkSourceDirectory) {
    throw new Error("SLICE265_FORK_AND_RESUME_MUTUALLY_EXCLUSIVE");
  }
  if (requestedForkSourceDirectory
    && (requestedForkSourceDirectory === LIVE_ROOT
      || !requestedForkSourceDirectory.startsWith(`${LIVE_ROOT}${path.sep}`)
      || !Number.isSafeInteger(forkThroughRevision)
      || forkThroughRevision < 1)) {
    throw new Error("SLICE265_FORK_SOURCE_INVALID");
  }
  const forkSource = requestedForkSourceDirectory
    ? await loadForkSource(requestedForkSourceDirectory, forkThroughRevision)
    : null;
  if (forkPreflightOnly && !forkSource) {
    throw new Error("SLICE265_FORK_PREFLIGHT_SOURCE_REQUIRED");
  }
  const retryProviderOnResume = process.argv.includes(
    "--retry-provider-on-resume");
  const providerTimeoutArgument = process.argv.find((entry) =>
    entry.startsWith("--provider-supervisor-timeout-ms="));
  const providerSupervisorTimeoutMs = providerTimeoutArgument
    ? Number(providerTimeoutArgument.split("=")[1]) : 150_000;
  if (!Number.isSafeInteger(providerSupervisorTimeoutMs)
    || providerSupervisorTimeoutMs < 1
    || providerSupervisorTimeoutMs > 300_000) {
    throw new Error("SLICE248_PROVIDER_SUPERVISOR_TIMEOUT_INVALID");
  }
  let resumeRetryApprovalPending = retryProviderOnResume;
  const runId = requestedResumeDirectory
    ? path.basename(requestedResumeDirectory)
    : new Date().toISOString().replace(/[^0-9]/gu, "");
  const dataDirectory = requestedResumeDirectory || path.join(LIVE_ROOT, runId);
  await mkdir(dataDirectory, { recursive: true, mode: 0o700 });
  let privateState = null;
  if (requestedResumeDirectory) {
    privateState = JSON.parse(await readFile(path.join(dataDirectory,
      "runner-private.json"), "utf8"));
    if (!privateState?.roomId
      || !privateState?.resumeCredentials?.human?.seatToken
      || !privateState?.resumeCredentials?.bot?.seatToken) {
      throw new Error("SLICE248_RESUME_CREDENTIALS_UNAVAILABLE");
    }
  }
  const roomId = privateState?.roomId || `ticket23-slice248-aa-${runId}`;
  if (!privateState) {
    const keyPair = generateKeyPairSync("ed25519");
    privateState = {
      schema: "ticket23_slice248_live_server_private_state_v1",
      roomId,
      refereePrivateKeyPem: keyPair.privateKey.export({
        type: "pkcs8", format: "pem",
      }).toString(),
      refereePublicKeyPem: keyPair.publicKey.export({
        type: "spki", format: "pem",
      }).toString(),
      refereeHmacSecret: randomBytes(32).toString("base64url"),
      storeEncryptionKeyBase64: randomBytes(32).toString("base64"),
      resumeCredentials: null,
      assaultChoiceTeachPatch: requestedAssaultChoiceTeachPatch,
      apiCredentialStored: false,
      trainingTruth: false,
    };
    await writeFile(path.join(dataDirectory, "runner-private.json"),
      `${JSON.stringify(privateState, null, 2)}\n`, {
        encoding: "utf8", mode: 0o600,
      });
  }
  const persistedAssaultChoiceTeachPatch =
    privateState.assaultChoiceTeachPatch === true;
  if (requestedResumeDirectory && requestedAssaultChoiceTeachPatch
    !== persistedAssaultChoiceTeachPatch
    && requestedAssaultChoiceTeachPatch) {
    throw new Error("SLICE248_RESUME_SKILL_MODE_MISMATCH");
  }
  // A match freezes its strategy snapshot. A control-plane restart inherits
  // that persisted mode; a caller may not silently upgrade an old match by
  // adding a launch flag later.
  const assaultChoiceTeachPatch = requestedResumeDirectory
    ? persistedAssaultChoiceTeachPatch : requestedAssaultChoiceTeachPatch;
  const runnerToken = randomBytes(32).toString("base64url");
  const uiControlToken = randomBytes(32).toString("base64url");
  const refereeCrypto = createStarcraftTmgRefereeCrypto({
    privateKey: privateState.refereePrivateKeyPem,
    publicKey: privateState.refereePublicKeyPem,
    hmacSecret: privateState.refereeHmacSecret,
    keyId: `ticket23-slice248-referee-${runId}`,
    trustLevel: "development_persistent",
  });
  const privatePayloadCodec = createStarcraftTmgPrivatePayloadCodec({
    key: privateState.storeEncryptionKeyBase64,
    keyId: `ticket23-slice248-room-store-${runId}`,
    trustLevel: "development_persistent",
  });
  const roomStore = createSqliteStarcraftTmgRoomStore({
    filename: path.join(dataDirectory, "room.sqlite"),
    privatePayloadCodec,
  });
  const seatRoots = Object.fromEntries(SEATS.map((seatKey) => [seatKey,
    path.join(dataDirectory, "seats", seatKey)]));
  await Promise.all(Object.values(seatRoots).map((directory) =>
    mkdir(directory, { recursive: true, mode: 0o700 })));
  const botStores = Object.fromEntries(SEATS.map((seatKey) => [seatKey,
    createSqliteStarcraftTmgHostedBotSeatStoreV1({
      filename: path.join(seatRoots[seatKey], "bot-seat.sqlite"),
    })]));
  const memoryJournals = Object.fromEntries(SEATS.map((seatKey) => [seatKey,
    createSqliteStarcraftTmgMatchDecisionJournalV1({
      filename: path.join(seatRoots[seatKey], "match-memory.sqlite"),
    })]));
  const providerPorts = { player1: null, player2: null };
  const deferred = Object.fromEntries(SEATS.map((seatKey) => [seatKey,
    Object.freeze({
      async decide(input) {
        if (!providerPorts[seatKey]) return { ok: false,
          reason: "LIVE_SELFPLAY_PROVIDER_NOT_READY",
          findingSeverity: "High", trainingTruth: false };
        return providerPorts[seatKey].decide(input);
      },
    })]));
  const physicalAgentPort = Object.freeze({
    async execute(task) {
      return { completed: true,
        evidenceRefs: [`web-virtual-table:${task.taskId}:authoritative-projection`] };
    },
  });
  const performanceEvents = [];
  const observePerformance = (stage, detail = {}) => {
    performanceEvents.push({
      schemaVersion: "ticket23_slice248_live_performance_event_v1",
      stage,
      recordedAt: new Date().toISOString(),
      ...detail,
    });
  };
  const fixture = await createTicket20AgentAgentDemoFixtureV1({
    root: ROOT,
    roomId,
    roomProfile: "standard_2000_live",
    mapConfiguration: {
      seedId: "sc1_lost_temple_v1",
      elementSelections: [], passageSelections: [],
    },
    maxAppliedActions: 180,
    checkpointInterval: 4,
    enableSpatialPreexecution: true,
    autoDriveIntervalMs: 2_500,
    attachBot: false,
    autoDrive: false,
    roomStore,
    refereeCrypto,
    resumeRoom: Boolean(requestedResumeDirectory),
    resumeCredentials: privateState.resumeCredentials,
    botDecisionPort: deferred.player2,
    botStore: botStores.player2,
    matchDecisionJournal: memoryJournals.player2,
    physicalAgentPort,
    player1DecisionPort: deferred.player1,
    player1BotStore: botStores.player1,
    player1MatchDecisionJournal: memoryJournals.player1,
    player1PhysicalAgentPort: physicalAgentPort,
    title: "Ticket 23 · Standard 2000 · Agent vs Agent",
    surfaceMode: "agent_agent_live_evidence",
    assaultChoiceTeachPatch,
    observeFormationProgress: (event) => observePerformance(
      "formation_search", { search: event }),
    observeBotPerformance: (event) => observePerformance(
      "bot_seat", { timing: event }),
  });
  const fork = forkSource ? await replayForkPrefix({
    fixture, roomId, forkSource,
  }) : null;
  if (fork) {
    fork.continuitySeeds = await seedForkContinuity({
      fixture, roomId, forkSource, fork,
    });
    privateState.fork = fork;
    await writeFile(path.join(dataDirectory, "fork-provenance.json"),
      `${JSON.stringify(fork, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  }
  if (!requestedResumeDirectory) {
    privateState.resumeCredentials = {
      human: { seatToken: fixture.createdRoom.credentials.human.seatToken },
      bot: { seatToken: fixture.createdRoom.credentials.bot.seatToken },
    };
    await writeFile(path.join(dataDirectory, "runner-private.json"),
      `${JSON.stringify(privateState, null, 2)}\n`, {
        encoding: "utf8", mode: 0o600,
      });
  }
  if (forkPreflightOnly) {
    const roomRead = await fixture.roomRuntime.readRoom({ roomId,
      seatToken: fixture.createdRoom.credentials.human.seatToken });
    const preflightResult = {
      schemaVersion: "ticket25_slice265_fork_preflight_v1",
      roomId,
      dataDirectory,
      stateRevision: roomRead?.projection?.room?.stateRevision ?? null,
      stateHash: roomRead?.projection?.room?.stateHash ?? null,
      fork,
      assaultChoiceTeachPatch,
      strategyPackDerivationReceipt:
        fixture.strategyPackDerivationReceipt || null,
      strategySkillRefsBySeat: fixture.routedSkillRefsBySeat,
      providerCalls: 0,
      providerStacksCreated: false,
      webServerCreated: false,
      sourceRefreshPerformed: false,
      trainingTruth: false,
    };
    await writeFile(path.join(dataDirectory, "fork-preflight-result.json"),
      `${JSON.stringify(preflightResult, null, 2)}\n`, {
        encoding: "utf8", mode: 0o600,
      });
    process.stdout.write(`${JSON.stringify(preflightResult)}\n`);
    try { await fixture.player1Runtime.close(); } catch {}
    try { await fixture.botRuntime.close(); } catch {}
    for (const seatKey of SEATS) {
      try { memoryJournals[seatKey].close(); } catch {}
      try { botStores[seatKey].close(); } catch {}
    }
    try { roomStore.close(); } catch {}
    return;
  }
  const providerStacks = {
    player1: await createStarcraftTmgLiveOpponentProviderStackV1({
      roomId, seatKey: "player1",
      providerProfiles: [STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1],
      allowUnstartedProfileReselection: true,
      matchBinding: fixture.createdRoom.matchBinding,
      spatialQueryPort: fixture.player1SpatialRuntime,
      memoryQueryPort: fixture.player1Continuity,
      strategyEntries: fixture.strategySkillEntries,
      ownFaction: fixture.factionRecordKeysBySeat.player1,
      opponentFaction: fixture.factionRecordKeysBySeat.player2,
      dataDirectory: path.join(seatRoots.player1, "provider"),
      matchMode: "agent_vs_agent",
      budgetLimitCnyMicros: 80_000_000,
      maxProviderCalls: 1_024,
      providerTimeoutMs: providerSupervisorTimeoutMs,
    }),
    player2: await createStarcraftTmgLiveOpponentProviderStackV1({
      roomId, seatKey: "player2",
      providerProfiles: [STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1],
      allowUnstartedProfileReselection: true,
      matchBinding: fixture.createdRoom.matchBinding,
      spatialQueryPort: fixture.spatialRuntime,
      memoryQueryPort: fixture.continuity,
      strategyEntries: fixture.strategySkillEntries,
      ownFaction: fixture.factionRecordKeysBySeat.player2,
      opponentFaction: fixture.factionRecordKeysBySeat.player1,
      dataDirectory: path.join(seatRoots.player2, "provider"),
      matchMode: "agent_vs_agent",
      budgetLimitCnyMicros: 80_000_000,
      maxProviderCalls: 1_024,
      providerTimeoutMs: providerSupervisorTimeoutMs,
    }),
  };
  providerPorts.player1 = providerStacks.player1.decisionPort;
  providerPorts.player2 = providerStacks.player2.decisionPort;
  const evolutionExportRuntime =
    createStarcraftTmgLiveMatchEvolutionExportV1({
      authorityEngine: fixture.authorityEngine,
      roomStore: fixture.roomRuntime.roomStore,
    });
  const selectedModels = Object.fromEntries(SEATS.map((seatKey) => [seatKey,
    providerStacks[seatKey].selectedProfile.model]));
  await fixture.orchestrator.start();
  let providerMatchesFinalized = false;
  const existingEvolutionSummaryPath = path.join(dataDirectory,
    "training/summary.json");
  let evolutionExportSummary = existsSync(existingEvolutionSummaryPath)
    ? JSON.parse(await readFile(existingEvolutionSummaryPath, "utf8")) : null;
  if (evolutionExportSummary?.roomId !== roomId
    || evolutionExportSummary?.terminal !== true) {
    evolutionExportSummary = null;
  }
  let evolutionExportPromise = null;
  let driveJobSequence = 0;
  let driveJob = null;

  async function writeTerminalEvolutionArtifacts(orchestratorResult) {
    if (evolutionExportSummary) return evolutionExportSummary;
    if (evolutionExportPromise) return evolutionExportPromise;
    evolutionExportPromise = (async () => {
      if (orchestratorResult?.status !== "completed"
        || orchestratorResult?.replayMatchesCurrent !== true
        || orchestratorResult?.state?.terminal !== true) {
        throw Object.assign(new Error(
          "terminal replay-verified orchestrator result is required"), {
          code: "SLICE263_TERMINAL_EVOLUTION_SOURCE_INVALID",
          severity: "High",
        });
      }
      const compiled = await evolutionExportRuntime.compile({
        roomId,
        episodeId: `${roomId}:terminal`,
        decisionBindings: orchestratorResult.trajectory,
        experimentCell: orchestratorResult.experimentCell,
        reviewContext: {
          evaluationSplit: "development",
          scalePoints: 2_000,
          modelSnapshotsBySeat: selectedModels,
          promptPackSnapshotsBySeat: {
            player1: "selfplay_agent_prompt",
            player2: "selfplay_agent_prompt",
          },
        },
        requireTerminal: true,
      });
      const directory = path.join(dataDirectory, "training");
      await mkdir(directory, { recursive: true, mode: 0o700 });
      const files = {
        trajectory: "training/trajectory.json",
        ndjson: "training/trajectory.ndjson",
        muzero: "training/trajectory.muzero.json",
        rlds: "training/trajectory.rlds.json",
        audit: "training/leak-audit.json",
        eligibility: "training/eligibility.json",
        roundTrips: "training/round-trips.json",
        postgameReviewEpisode: "training/postgame-review-episode.json",
        summary: "training/summary.json",
      };
      await Promise.all([
        writeFile(path.join(dataDirectory, files.trajectory),
          `${JSON.stringify(compiled.trajectory)}\n`, { mode: 0o600 }),
        writeFile(path.join(dataDirectory, files.ndjson),
          compiled.exports.ndjson, { mode: 0o600 }),
        writeFile(path.join(dataDirectory, files.muzero),
          `${JSON.stringify(compiled.exports.muzero)}\n`, { mode: 0o600 }),
        writeFile(path.join(dataDirectory, files.rlds),
          `${JSON.stringify(compiled.exports.rlds)}\n`, { mode: 0o600 }),
        writeFile(path.join(dataDirectory, files.audit),
          `${JSON.stringify(compiled.audit, null, 2)}\n`, { mode: 0o600 }),
        writeFile(path.join(dataDirectory, files.eligibility),
          `${JSON.stringify(compiled.eligibility, null, 2)}\n`, { mode: 0o600 }),
        writeFile(path.join(dataDirectory, files.roundTrips),
          `${JSON.stringify(compiled.roundTrips, null, 2)}\n`, { mode: 0o600 }),
        writeFile(path.join(dataDirectory, files.postgameReviewEpisode),
          `${JSON.stringify(compiled.reviewEpisode, null, 2)}\n`, { mode: 0o600 }),
      ]);
      evolutionExportSummary = {
        ...compiled.summary,
        files,
      };
      await writeFile(path.join(dataDirectory, files.summary),
        `${JSON.stringify(evolutionExportSummary, null, 2)}\n`, { mode: 0o600 });
      return evolutionExportSummary;
    })();
    try {
      return await evolutionExportPromise;
    } catch (error) {
      evolutionExportPromise = null;
      throw error;
    }
  }

  async function completePendingPhysicalTasks() {
    const runtimes = { player1: fixture.player1Runtime,
      player2: fixture.botRuntime };
    for (const seatKey of SEATS) {
      const read = await runtimes[seatKey].read({
        scope: seatKey === "player1" ? fixture.player1Scope : fixture.botScope,
      });
      for (const task of read?.projection?.physicalOperation?.tasks || []) {
        if (task.status !== "pending_human") continue;
        await runtimes[seatKey].delegatePhysicalTask({
          scope: seatKey === "player1" ? fixture.player1Scope : fixture.botScope,
          taskId: task.taskId,
        });
      }
    }
  }

  async function driveOne(retryProviderApproved = false) {
    const driveStarted = performance.now();
    try {
      const before = await fixture.orchestrator.read();
      observePerformance("orchestrator_read", {
        elapsedMs: Math.round(performance.now() - driveStarted),
        status: before.status,
      });
      let result = before;
      if (before.status === "paused") {
        result = await fixture.orchestrator.resume({
          maxAdditionalActions: 1, pauseAfterAppliedActions: 1,
          retryProviderApproved,
        });
      } else if (before.status === "running") {
        result = await fixture.orchestrator.run({
          maxAdditionalActions: 1, pauseAfterAppliedActions: 1,
          retryProviderApproved,
        });
      }
      observePerformance("orchestrator_action_complete", {
        elapsedMs: Math.round(performance.now() - driveStarted),
        status: result.status,
        appliedActionCount: result.appliedActionCount,
      });
      await completePendingPhysicalTasks();
      observePerformance("physical_tasks_complete", {
        elapsedMs: Math.round(performance.now() - driveStarted),
      });
      if (result.status === "completed" && !providerMatchesFinalized) {
        providerMatchesFinalized = true;
        await Promise.all(SEATS.map((seatKey) =>
          providerStacks[seatKey].finalizeMatch()));
      }
      if (result.status === "completed") {
        await writeTerminalEvolutionArtifacts(result);
      }
      return result;
    } finally {
      observePerformance("drive_complete", {
        elapsedMs: Math.round(performance.now() - driveStarted),
      });
      const events = performanceEvents.splice(0);
      if (events.length) {
        try {
          await appendFile(path.join(dataDirectory,
            "performance-timings.ndjson"), events.map((event) =>
            `${JSON.stringify(event)}\n`).join(""), { encoding: "utf8" });
        } catch {
          process.stderr.write("SLICE248_PERFORMANCE_TRACE_UNAVAILABLE\n");
        }
      }
    }
  }

  function publicDriveJob() {
    if (!driveJob) return null;
    return {
      schemaVersion: "ticket23_slice248_async_drive_job_v1",
      jobId: driveJob.jobId,
      status: driveJob.status,
      requestedAt: driveJob.requestedAt,
      startedAt: driveJob.startedAt,
      completedAt: driveJob.completedAt,
      result: driveJob.result,
      failure: driveJob.failure,
      trainingTruth: false,
    };
  }

  function queueDrive({ retry = false } = {}) {
    if (driveJob?.status === "queued" || driveJob?.status === "running") {
      return publicDriveJob();
    }
    const retryProviderApproved = retry === true
      || resumeRetryApprovalPending;
    resumeRetryApprovalPending = false;
    driveJobSequence += 1;
    driveJob = {
      jobId: `slice248-drive-${String(driveJobSequence).padStart(4, "0")}`,
      status: "queued",
      requestedAt: new Date().toISOString(),
      startedAt: null,
      completedAt: null,
      result: null,
      failure: null,
    };
    setImmediate(async () => {
      driveJob.status = "running";
      driveJob.startedAt = new Date().toISOString();
      try {
        const result = await driveOne(retryProviderApproved);
        driveJob.result = {
          status: result.status,
          appliedActionCount: result.appliedActionCount,
          failureAccounting: result.failureAccounting,
        };
        driveJob.status = "completed";
      } catch (error) {
        driveJob.failure = {
          code: String(error?.code || error?.name || "SLICE248_DRIVE_FAILED"),
          message: String(error?.message || error),
          severity: String(error?.severity || "High"),
        };
        driveJob.status = "failed";
      } finally {
        driveJob.completedAt = new Date().toISOString();
      }
    });
    return publicDriveJob();
  }

  async function buildManifest() {
    const roomRead = await fixture.roomRuntime.readRoom({ roomId });
    const seatReads = {
      player1: await fixture.player1Runtime.read({ scope: fixture.player1Scope }),
      player2: await fixture.botRuntime.read({ scope: fixture.botScope }),
    };
    const providerReads = {
      player1: await providerStacks.player1.decisionPort.read({
        scope: fixture.player1Scope,
      }),
      player2: await providerStacks.player2.decisionPort.read({
        scope: fixture.botScope,
      }),
    };
    const providers = Object.fromEntries(SEATS.map((seatKey) => [seatKey,
      compactProviderProjection(providerReads[seatKey]?.projection || {})]));
    const recentAcceptedTransitions = (await fixture.roomRuntime.roomStore
      .readJournal(roomId, "public", 0))
      .filter((entry) => entry.payload?.type === "accepted_transition")
      .map((entry) => entry.payload.payload).slice(-64);
    const state = roomRead.projection.state || {};
    return {
      schemaVersion: "ticket23_slice248_standard_2000_aa_live_manifest_v1",
      roomId,
      room: roomRead.projection.room,
      state: {
        round: state.round ?? null,
        phase: state.phase ?? null,
        activeSideKey: state.activeSideKey ?? null,
        terminal: state.terminal === true,
        gameOver: state.gameOver === true,
        winner: state.winner || "",
        terminalReason: state.terminalReason || "",
        scores: state.scores || null,
      },
      map: state.board?.battlefieldMapManifest ? {
        ...state.board.battlefieldMapManifest,
        roomFreezeSummary: state.board.competitiveMapRoomFreezeSummary || null,
      } : null,
      coverage: fixture.coverage,
      orchestrator: ((orchestrator) => ({
        status: orchestrator.status || null,
        experimentCell: orchestrator.experimentCell || null,
        failureAccounting: orchestrator.failureAccounting || null,
      }))(await fixture.orchestrator.read()),
      driveJob: publicDriveJob(),
      seats: Object.fromEntries(SEATS.map((seatKey) => [seatKey,
        compactSeatProjection(seatReads[seatKey]?.projection || {})])),
      providers,
      usage: sumUsage(providers),
      selectedModels,
      strategySkillRefsBySeat: fixture.routedSkillRefsBySeat,
      strategyPackMode: {
        assaultChoiceTeachPatch,
        derivationReceipt: fixture.strategyPackDerivationReceipt || null,
        frozenForMatch: true,
      },
      recentAcceptedTransitions,
      isolation: {
        independentScopeKeys:
          fixture.player1Scope.seatKey !== fixture.botScope.seatKey,
        independentBotStores: true,
        independentMatchDecisionJournals: true,
        independentProviderAttemptAndDecisionStores: true,
        independentBudgetLimitCnyMicrosBySeat: {
          player1: 80_000_000, player2: 80_000_000,
        },
        sharedRoomOnly: true,
      },
      promptPackBySeat: {
        player1: "selfplay_agent_prompt", player2: "selfplay_agent_prompt",
      },
      dataWiringAudit: {
        status: fixture.rulesRuntime.descriptor
          .dataWiringAuditBlockingFindingCount === 0 ? "passed" : "blocked",
        schema: fixture.rulesRuntime.descriptor.dataWiringAuditSchema || null,
        hash: fixture.rulesRuntime.descriptor.dataWiringAuditHash || null,
        blockingFindingCount: fixture.rulesRuntime.descriptor
          .dataWiringAuditBlockingFindingCount ?? null,
      },
      webBundle,
      fork,
      evolutionExport: evolutionExportSummary,
      serviceProcess: {
        pid: process.pid,
        uptimeSeconds: Number(process.uptime().toFixed(3)),
        memoryUsageBytes: process.memoryUsage(),
        resourceUsage: process.resourceUsage(),
      },
      sourceRefreshPerformed: false,
      trainingTruth: false,
    };
  }

  const roomAdapter = createStarcraftTmgLevel3HttpAdapter({
    roomRuntime: fixture.roomRuntime,
    assetRoot: ROOT,
    mapConfigurationPort: createOfficialCompetitiveMapConfiguratorV1(),
  });
  const server = http.createServer(async (request, response) => {
    try {
      const origin = `http://${request.headers.host || "127.0.0.1"}`;
      const url = new URL(request.url || "/", origin);
      const hasBody = ["POST", "PUT", "PATCH"].includes(
        request.method || "GET");
      const requestBody = hasBody ? await readRequestBody(request)
        : { rawBody: Buffer.alloc(0), body: {}, bodyBytes: 0 };
      if (url.pathname === "/__ticket23/a2a/drive") {
        if (request.method !== "POST") {
          sendJson(response, 405, { ok: false, reason: "METHOD_NOT_ALLOWED" });
          return;
        }
        if (!authorizeRunner(request, runnerToken)) {
          sendJson(response, 403, { ok: false,
            reason: "RUNNER_A2A_DRIVE_FORBIDDEN" });
          return;
        }
        const job = queueDrive({
          retry: requestBody.body.retry === true,
        });
        sendJson(response, 202, { ok: true, job });
        return;
      }
      if (url.pathname === "/__ticket23/a2a/ui-drive") {
        if (request.method !== "POST") {
          sendJson(response, 405, { ok: false, reason: "METHOD_NOT_ALLOWED" });
          return;
        }
        if (!authorizeUiControl(request, uiControlToken)) {
          sendJson(response, 403, { ok: false,
            reason: "UI_A2A_DRIVE_FORBIDDEN" });
          return;
        }
        const job = queueDrive();
        sendJson(response, 202, { ok: true, job });
        return;
      }
      if (url.pathname === "/__ticket23/a2a/ui-status") {
        if (request.method !== "GET") {
          sendJson(response, 405, { ok: false, reason: "METHOD_NOT_ALLOWED" });
          return;
        }
        if (!authorizeUiControl(request, uiControlToken)) {
          sendJson(response, 403, { ok: false,
            reason: "UI_A2A_STATUS_FORBIDDEN" });
          return;
        }
        sendJson(response, 200, {
          ok: true,
          job: publicDriveJob(),
          manifest: await buildManifest(),
        });
        return;
      }
      if (url.pathname === "/__ticket23/a2a/drive-status") {
        if (request.method !== "GET") {
          sendJson(response, 405, { ok: false, reason: "METHOD_NOT_ALLOWED" });
          return;
        }
        if (!authorizeRunner(request, runnerToken)) {
          sendJson(response, 403, { ok: false,
            reason: "RUNNER_A2A_DRIVE_STATUS_FORBIDDEN" });
          return;
        }
        sendJson(response, 200, { ok: true, job: publicDriveJob() });
        return;
      }
      if (url.pathname === "/__ticket23/a2a/manifest") {
        sendJson(response, 200, await buildManifest());
        return;
      }
      if (url.pathname.startsWith(STARCRAFT_TMG_LEVEL3_API_PREFIX)
        || url.pathname.startsWith(
          "/starcraft-tmg-level3/assets/v1/character/")) {
        const result = await roomAdapter.handle({
          method: request.method, pathname: url.pathname,
          query: url.searchParams, headers: request.headers, ...requestBody,
        });
        if (result.binary) {
          response.writeHead(result.status, result.headers);
          response.end(result.body);
        } else sendJson(response, result.status, result.response);
        return;
      }
      const botMatch = url.pathname.match(new RegExp(
        `^${STARCRAFT_TMG_HOSTED_BOT_SEAT_API_PREFIX}/rooms/([^/]+)$`, "u"));
      if (botMatch) {
        const requestedRoomId = decodeURIComponent(botMatch[1]);
        if (request.method !== "GET" || requestedRoomId !== roomId) {
          sendJson(response, request.method === "GET" ? 404 : 405, {
            schemaVersion: STARCRAFT_TMG_HOSTED_BOT_SEAT_HTTP_VERSION,
            result: { ok: false, reason: request.method === "GET"
              ? "BOT_SEAT_NOT_FOUND" : "METHOD_NOT_ALLOWED" },
          });
          return;
        }
        const result = await fixture.botRuntime.read({ scope: fixture.botScope });
        sendJson(response, 200, {
          schemaVersion: STARCRAFT_TMG_HOSTED_BOT_SEAT_HTTP_VERSION,
          result,
        });
        return;
      }
      const roomEntry = request.method === "GET"
        && (url.pathname === "/room" || url.pathname.startsWith("/room/"));
      const staticHeaders = roomEntry ? {
        "set-cookie": `ticket23_a2a_ui=${encodeURIComponent(uiControlToken)}; HttpOnly; SameSite=Strict; Path=/__ticket23/a2a; Max-Age=21600`,
      } : {};
      if (await serveFile(response, staticCandidate(url.pathname),
        staticHeaders)) return;
      const body = Buffer.from("Not found", "utf8");
      response.writeHead(404, { "content-length": String(body.byteLength),
        "content-type": "text/plain; charset=utf-8" });
      response.end(body);
    } catch (error) {
      sendJson(response, error?.message === "PAYLOAD_TOO_LARGE" ? 413 : 500, {
        ok: false, error: error instanceof Error ? error.message : String(error),
      });
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address !== "object") {
    throw new Error("SLICE248_SERVER_LISTEN_FAILED");
  }
  const origin = `http://127.0.0.1:${address.port}`;
  const startupProviderReads = await Promise.all(SEATS.map((seatKey) => (
    providerStacks[seatKey].decisionPort.read({
      scope: seatKey === "player1" ? fixture.player1Scope : fixture.botScope,
    })
  )));
  const startupUsage = sumUsage(Object.fromEntries(SEATS.map(
    (seatKey, index) => [seatKey,
      startupProviderReads[index]?.projection || null],
  )));
  process.stdout.write(`${JSON.stringify({
    schemaVersion: "ticket23_slice248_standard_2000_aa_live_entry_v1",
    origin,
    url: `${origin}/room/${encodeURIComponent(roomId)}`,
    productSurface: "starcraft_tmg_expo_web_public_observer",
    roomId,
    runnerToken,
    dataDirectory,
    selectedModels,
    webBundle,
    budgetLimitCny: 160,
    providerCalls: startupUsage.providerCalls,
    totalUnits: startupUsage.totalUnits,
    costCny: startupUsage.estimatedCostCnyMicros / 1_000_000,
    assaultChoiceTeachPatch,
    strategyPackDerivationReceipt:
      fixture.strategyPackDerivationReceipt || null,
    resumed: Boolean(requestedResumeDirectory),
    providerSupervisorTimeoutMs,
    fork,
  })}\n`);
  let closing = false;
  const close = async () => {
    if (closing) return;
    closing = true;
    try { await fixture.player1Runtime.close(); } catch {}
    try { await fixture.botRuntime.close(); } catch {}
    for (const seatKey of SEATS) {
      try { await providerStacks[seatKey].close(); } catch {}
      try { memoryJournals[seatKey].close(); } catch {}
      try { botStores[seatKey].close(); } catch {}
    }
    try { roomStore.close(); } catch {}
    server.close(() => process.exit(0));
  };
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
}

main().catch((error) => {
  // A failed startup has no HTTP shutdown handler yet. IPC workers otherwise
  // keep the process alive and hide the real error until the outer 10m timeout.
  process.stderr.write(`${error.stack || error}\n`, () => process.exit(1));
});
