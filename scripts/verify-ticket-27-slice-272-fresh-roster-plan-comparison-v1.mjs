#!/usr/bin/env node

// Ticket 27 / Slice 272 — THE secure live runner and browser acceptance gate
// for the fresh roster-plan generation under the formal budget acceptance
// contract, plus the immutable preset comparison (planStatus
// no_pregame_plan).
//
//   node scripts/verify-ticket-27-slice-272-fresh-roster-plan-comparison-v1.mjs \
//     --live-flash-authorized
//
// Discipline (per the slice task):
//   - The ONLY live lane: macOS Keychain ingress -> isolated structured
//     Provider Worker (DeepSeek Responses json_schema, flash profile), all
//     inside this process; the raw credential is never printed, logged,
//     persisted, placed in an argument/env/file, or shown to the agent. The
//     parent-side bytes are verified zeroed after attach; detachCredential
//     runs in a finally path.
//   - Hard maximum 4 physical Provider calls (foundation + up to two
//     proposals rounds — the second is the runtime-1.4.1 typed budget-floor
//     feedback iteration — plus comparison), enforced locally BEFORE any
//     byte is sent. No Pro fallback, no automatic retry. Stop immediately on
//     401/402/403, ambiguous dispatch or a missing secure attachment. One
//     exclusive-create paid-attempt lock; a further bounded attempt (max 3
//     total by the convergence rule)
//     requires consciously deleting the lock as re-authorization.
//   - The FRESH paid generation runs under runtime 1.4.1 / contract set
//     v1.5.1 with ROSTER_FORMAL_BUDGET_CONTRACT_V1 enforced: the final plan
//     must close planStatus active with budgetAcceptance met (9/10 floor or
//     the menu-derived near-cap exemption), Rules-legal through the Builder
//     port and vespene within the formal cap. A 940/2000-class draft closure
//     is a typed failure here, never a success.
//   - One targeted real desktop (1500x1050) and 390px journey through the
//     CURRENT Web export: army entry + preserved manual builder, setup with
//     the displayed contract tolerance, real generate with async progress,
//     plan overview with the budget-contract card, candidate compare with
//     utilization badges and real Rules error codes, evidence + redacted
//     cost, the immutable preset-comparison arm card, a deliberately invalid
//     manual edit (Rules failure reason) with zero-call restoration, export
//     + import round-trip, zero-call replay resume, plus honest unavailable
//     and disconnected states. Screenshots prove every UI claim; no
//     placeholders.
//   - Redacted receipts only (hashes, usage, latency); sanitized public
//     round outputs are retained by the workspace service itself; report and
//     artifacts are scanned for credential-shaped strings.
//   - trainingTruth:false everywhere; no Room mutation route exists in the
//     workspace server, and the laboratory mutation-zero proof is asserted.
//
// Closure mode (for later UI-class follow-ups, 0 Provider calls):
//
//   node scripts/verify-ticket-27-slice-272-fresh-roster-plan-comparison-v1.mjs \
//     --replay-retained-authorized
//
//   - No credential ingress: the workspace server runs with
//     deliberationFactory null and the journey reuses the RETAINED fresh
//     paid session (drafts copied, originals preserved read-only).

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { cp, mkdir, open, readFile, readdir, rm, stat, writeFile } from
  "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chromium } from "playwright";

import { hashStarcraftTmgContract } from
  "../packages/authoritative-engine/referee-crypto-v1.mjs";
import { createRosterWorkspaceServerV1 } from
  "./serve-ticket-27-slice-271-roster-workspace-v1.mjs";
import { ROSTER_PLANNING_WORKSPACE_API_PREFIX } from
  "../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs";
import { deriveRosterWorkspaceCandidateInputV1 } from
  "../packages/roster-planning-workspace/roster-planning-workspace-service-v1.mjs";
import { STARCRAFT_TMG_TICKET_23_LIVE_FLASH_PROVIDER_PROFILE_V1 as
  providerProfile } from "../content/provider/ticket-23-live-provider-profiles-v1.mjs";
import {
  ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1,
  rosterStrategistRoundOutputContractV1,
} from "../packages/roster-strategist/roster-strategist-output-schemas-v1.mjs";
import { ROSTER_FORMAL_BUDGET_CONTRACT_V1 } from
  "../packages/roster-strategist/roster-plan-contracts-v1.mjs";
import {
  outputContractRefStarcraftTmgV1,
  validateStarcraftTmgProviderJsonSchemaValueV1,
  STARCRAFT_TMG_JSON_SCHEMA_SUBSET_VERSION,
} from "../packages/structured-generation/output-contract-registry-v1.mjs";
import { readStarcraftTmgDeepSeekCredentialFromKeychainV1 } from
  "../packages/secure-provider-runtime/keychain-credential-ingress-v1.mjs";
import { createStarcraftTmgStructuredProviderWorkerPortV1 } from
  "../packages/secure-provider-runtime/structured-provider-worker-port-v1.mjs";
import { createStarcraftTmgProviderProfileRegistryV2 } from
  "../packages/secure-provider-runtime/provider-profile-registry-v2.mjs";
import { normalizeProviderJsonDocumentV1 } from
  "../packages/secure-provider-runtime/provider-response-outcome-v1.mjs";
import { priceStarcraftTmgDeepSeekCurrentUsageV2 } from
  "../packages/secure-provider-runtime/provider-pricing-v2.mjs";
import {
  normalizeRosterStrategistPublicOutputV1,
} from "../packages/roster-strategist/public-output-normalization-v1.mjs";
import {
  writeRosterStrategistFailureForensicsV1,
} from "../packages/roster-strategist/roster-strategist-failure-forensics-v1.mjs";
import {
  ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
  ROSTER_STRATEGIST_PROMPT_PACK_V1,
  ROSTER_STRATEGIST_RUNTIME_VERSION,
} from "../packages/roster-strategist/roster-strategist-runtime-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const DIST_DIR = path.join(EXPO_DIR, "dist");
const LIVE_BUILD_ROOT = path.join(ROOT,
  "build/ticket-27-slice-272-fresh-roster-plan-comparison-v1/live-v1");
const CLOSURE_BUILD_ROOT = path.join(ROOT,
  "build/ticket-27-slice-272-fresh-roster-plan-comparison-v1/closure-v1");
let BUILD_ROOT = LIVE_BUILD_ROOT;
let EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
let REPORT_PATH = path.join(BUILD_ROOT,
  "s272-roster-budget-comparison-acceptance-report.json");
let RECEIPTS_PATH = path.join(BUILD_ROOT, "provider-receipts-redacted.json");
const LOCK_PATH = path.join(LIVE_BUILD_ROOT, "paid-attempt-lock.json");
// Slice 272 secure failure forensics (owner-authorized 2026-09-26): a FAILED
// round's credential-scanned byte-exact raw model text and its FULL
// untruncated structural error paths persist only here (0700 dir / 0600
// files); public reports and receipts carry hashes and summaries only.
const FORENSICS_DIR = path.join(LIVE_BUILD_ROOT, "forensics-private");
const BASE_COMMIT = "3928d29";
const MAX_PHYSICAL_CALLS = 4;
const MANIFEST_ALLOWED_PATHS = [
  "packages/roster-strategist/",
  "packages/roster-planning-workspace/",
  "packages/product-composition/roster-planning-product-module-v1.mjs",
  "apps/starcraft-tmg-expo/components/roster-planning/",
  "apps/starcraft-tmg-expo/lib/roster-planning/",
  "scripts/serve-ticket-27-slice-271-roster-workspace-v1.mjs",
  "scripts/verify-ticket-27-slices-269-270-roster-strategy-v1.mjs",
  "scripts/verify-ticket-27-slice-272-fresh-roster-plan-comparison-v1.mjs",
  "docs/ticket-27-slice-272-diagnosis-budget-underspend-and-retained-closure-v1-2026-09-23.md",
  "docs/ticket-27-slice-272-fresh-roster-plan-comparison-v1-2026-09-23.md",
];
const AUTH_STOP_CODES = new Set([401, 402, 403]);
// Read-only frozen artifact root: the hash-locked source-intake cache lives
// in the integration checkout (gitignored, absent from a fresh worktree).
const FIXTURE_ROOT = (() => {
  const candidate = path.resolve(ROOT, "..", "..");
  return existsSync(path.join(candidate, "build/source-intake"))
    ? candidate : ROOT;
})();

const SCREENSHOT_EXPLANATIONS = {
  "01-desktop-army-entry-manual-builder.png": "Army tab entry: the manual builder list with the 智能规划 entry points; the manual builder is untouched.",
  "02-desktop-manual-builder-edit.png": "Manual builder still works: +Terran opens the real edit view.",
  "03-desktop-workspace-live-ready.png": "Workspace session list with the live Flash lane attached (付费调用).",
  "04-desktop-setup-budget-contract.png": "Match setup WITH the displayed formal budget contract tolerance (利用率下限 90% · 贴近上限豁免 · 瓦斯上限) before any paid call.",
  "05-desktop-planning-running.png": "Real asynchronous progress: the strategy-foundation round running against live Flash.",
  "06-desktop-plan-overview.png": "The FRESH generated plan: win/score route with the mission-grounded VP schedule and deployment concept.",
  "06b-desktop-budget-contract-card.png": "正式预算合同 card: utilization vs the 9/10 product-contract floor, near-cap exemption threshold, vespene formal cap and the met/unmet badge — the exact tolerance the chain enforces, displayed in the UI.",
  "07-desktop-candidate-compare.png": "Candidate compare with REAL Rules verdicts: total cost/legality per candidate plus utilization badges (达标/严重欠花费) and real Rules error codes for illegal candidates.",
  "08-desktop-evidence-provenance-cost.png": "Query/simulation evidence (tool receipts, unknown never zero), provenance hashes and redacted usage/cost of THIS fresh generation.",
  "09-desktop-preset-comparison-arms.png": "The immutable Slice-272 comparison arm card: Agent arm (public RosterPlan, budget acceptance) vs the preset roster arm (planStatus=no_pregame_plan), matched conditions stated; no match played.",
  "10-desktop-replay-resume-zero-call.png": "Zero-call retained-reply replay resume: every round marked ⟲ replayed and the reconstructed plan hash matches the fresh paid generation.",
  "11-desktop-reload-resumed.png": "After a full page reload the persisted draft resumes with the plan and the comparison record intact.",
  "12-desktop-export.png": "Export: the actual list + attached plan as a secret-free JSON document; import round-trip proven API-side.",
  "13-desktop-rules-failure-working.png": "Rules failure reason: a deliberately invalid manual edit (units duplicated beyond the budget/slots) shows the authoritative Builder rejection verdict in the working list; restored to the exact plan candidate at 0 calls.",
  "14-mobile-army-entry.png": "390px: army tab with the top 智能规划 entry.",
  "15-mobile-plan-budget.png": "390px touch: the persisted fresh plan and the formal budget contract card render in the narrow viewport with zero horizontal overflow.",
  "16-mobile-candidates-comparison.png": "390px touch: candidate compare and the immutable comparison-arm card scroll within the viewport; no clipping.",
  "17-offline-unavailable.png": "Honest unavailable state (separate server without the secure lane): typed ROSTER_WORKSPACE_DELIBERATION_UNAVAILABLE. 0 Provider calls.",
  "18-offline-disconnected.png": "Honest disconnected state (static-only server, no API): the explicit 无法连接规划服务 card with a reconnect action.",
};

const checks = [];
function check(id, ok, evidence = {}) {
  checks.push({ id, ok: ok === true, evidence });
  if (ok !== true) {
    throw Object.assign(new Error(`S272_CHECK_FAILED:${id}`),
      { code: "S272_CHECK_FAILED", checkId: id });
  }
}
function ensure(condition, code, details = {}) {
  if (!condition) throw Object.assign(new Error(code), { code, ...details });
}
async function sha256File(filename) {
  return createHash("sha256").update(await readFile(filename)).digest("hex");
}
async function writeJson(filePath, value) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  return hashStarcraftTmgContract(value);
}

// ── source freshness → one web export (reused when already fresh) ─────────
async function newestMtime(target) {
  let newest = 0;
  const info = await stat(target).catch(() => null);
  if (!info) return 0;
  if (!info.isDirectory()) return info.mtimeMs;
  for (const entry of await readdir(target, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    newest = Math.max(newest, await newestMtime(path.join(target, entry.name)));
  }
  return newest;
}
async function oldestMtime(target) {
  let oldest = Number.POSITIVE_INFINITY;
  for (const entry of await readdir(target, { withFileTypes: true })) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) oldest = Math.min(oldest, await oldestMtime(full));
    else oldest = Math.min(oldest, (await stat(full)).mtimeMs);
  }
  return oldest;
}
async function ensureWebExport() {
  if (existsSync(path.join(DIST_DIR, "index.html"))) {
    const sources = Math.max(
      await newestMtime(path.join(EXPO_DIR, "app")),
      await newestMtime(path.join(EXPO_DIR, "components")),
      await newestMtime(path.join(EXPO_DIR, "lib")),
    );
    if (await oldestMtime(DIST_DIR) > sources) {
      return { exported: false, reason: "existing export fresher than frontend sources" };
    }
  }
  const generatedDir = path.join(BUILD_ROOT, "generated");
  await mkdir(generatedDir, { recursive: true });
  const staticCss = path.join(generatedDir, "static-web.css");
  for (const args of [
    ["--dir", EXPO_DIR, "exec", "tailwindcss", "-i", "global.css",
      "-o", staticCss, "--minify"],
    ["--dir", EXPO_DIR, "exec", "expo", "export", "--platform", "web",
      "--output-dir", DIST_DIR, "--clear"],
  ]) {
    const result = spawnSync("corepack", ["pnpm@9.12.0", ...args], {
      cwd: ROOT, encoding: "utf8",
      env: {
        ...process.env,
        COREPACK_ENABLE_PROJECT_SPEC: "0",
        BROWSERSLIST: "last 1 version",
        BROWSERSLIST_ENV: "native",
        CI: "1",
        EXPO_OFFLINE: "1",
        NODE_ENV: "production",
        PROJECT_D_LOCAL_WEB_EXPORT: "1",
        PROJECT_D_STATIC_WEB_CSS_INPUT: staticCss,
        EXPO_PUBLIC_STARCRAFT_TMG_LOCAL_WEB_EXPORT: "1",
        EXPO_PUBLIC_STARCRAFT_TMG_MEDIA_RELEASE_CHANNEL: "development_internal",
      },
    });
    ensure(result.status === 0, "S272_WEB_EXPORT_FAILED",
      { tail: `${result.stdout || ""}${result.stderr || ""}`.slice(-800) });
  }
  ensure(existsSync(path.join(DIST_DIR, "index.html")), "S272_WEB_EXPORT_MISSING");
  return { exported: true };
}

// ── scope audit ────────────────────────────────────────────────────────────
function auditScope() {
  const diff = spawnSync("git", ["diff", "--name-only", `${BASE_COMMIT}..HEAD`],
    { cwd: ROOT, encoding: "utf8" });
  ensure(diff.status === 0, "S272_SCOPE_AUDIT_FAILED");
  const changed = diff.stdout.split("\n").filter(Boolean);
  const outside = changed.filter((name) => !MANIFEST_ALLOWED_PATHS.some(
    (allowed) => allowed.endsWith("/")
      ? name.startsWith(allowed) : name === allowed));
  const untracked = spawnSync("git", ["status", "--porcelain"],
    { cwd: ROOT, encoding: "utf8" });
  const untrackedOutside = untracked.stdout.split("\n")
    .filter((line) => line.startsWith("??"))
    .map((line) => line.slice(3).trim())
    .filter((name) => !name.startsWith("build/") && !name.startsWith("tmp/")
      && !MANIFEST_ALLOWED_PATHS.some((allowed) => allowed.endsWith("/")
        ? name.startsWith(allowed) : name === allowed));
  return { changed, outside, untrackedOutside };
}

// ── DeepSeek Responses helpers (same extraction discipline as S271) ───────
function responsesUsage(value) {
  const integer = (candidate) => Number.isSafeInteger(candidate) && candidate >= 0;
  const inputUnits = value?.input_tokens;
  const outputUnits = value?.output_tokens;
  const totalUnits = value?.total_tokens;
  if (![inputUnits, outputUnits, totalUnits].every(integer)
    || totalUnits !== inputUnits + outputUnits) return null;
  const cached = value?.input_tokens_details?.cached_tokens;
  const reasoning = value?.output_tokens_details?.reasoning_tokens;
  const result = { inputUnits, outputUnits, totalUnits };
  if (integer(cached) && cached <= inputUnits) {
    result.inputCacheHitUnits = cached;
    result.inputCacheMissUnits = inputUnits - cached;
  }
  if (integer(reasoning) && reasoning <= outputUnits) {
    result.reasoningOutputUnits = reasoning;
  }
  return result;
}
function responsesOutputText(payload) {
  if (!Array.isArray(payload?.output)) return { text: null, refusal: false };
  const messages = payload.output.filter((item) => item?.type === "message");
  if (messages.length !== 1 || messages[0].status !== "completed"
    || messages[0].role !== "assistant"
    || !Array.isArray(messages[0].content)) return { text: null, refusal: false };
  const refusals = messages[0].content.filter((part) => part?.type === "refusal");
  const texts = messages[0].content.filter((part) => (
    part?.type === "output_text" && typeof part.text === "string"));
  return {
    text: texts.length === 1 && messages[0].content.length === 1
      ? texts[0].text : null,
    refusal: refusals.length > 0,
  };
}
const FORBIDDEN_PUBLIC_OUTPUT_KEYS = new Set([
  "hidden", "chainofthought", "cot", "scratchpad", "reasoning",
  "reasoningtrace", "internalmonologue", "privatereasoning", "thinking",
  "internalnotes",
]);
function sanitizePublicOutput(value, dropped, atPath) {
  if (Array.isArray(value)) {
    return value.map((entry, index) => sanitizePublicOutput(
      entry, dropped, `${atPath}[${index}]`));
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, child] of Object.entries(value)) {
      const normalized = key.toLowerCase().replace(/[-_]/gu, "");
      if (FORBIDDEN_PUBLIC_OUTPUT_KEYS.has(normalized)) {
        dropped.push(`${atPath}.${key}`);
        continue;
      }
      out[key] = sanitizePublicOutput(child, dropped, `${atPath}.${key}`);
    }
    return out;
  }
  return value;
}
function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

const LIVE_INSTRUCTIONS = [
  "You are the StarCraft TMG Roster Strategist answering one bounded "
    + "pregame roster-planning deliberation round.",
  "Answer with a single JSON object that conforms EXACTLY to the JSON "
    + "schema attached to this request. Emit every required field, including "
    + "the request-owned constants schemaVersion and roundKind, with exactly "
    + "the values declared in the input. Emit ONLY the fields this round's "
    + "attached schema declares: a field named in these instructions belongs "
    + "exclusively to the round whose schema declares it, and any additional "
    + "property is a hard failure.",
  "Never attach side-band note fields: a field whose name ends in \"Note\" "
    + "(or carries any other suffix the attached schema does not declare) is "
    + "an additional property and a hard failure; every remark belongs inside "
    + "the declared text fields themselves.",
  "All output is public strategy. Never emit hidden chain-of-thought, "
    + "scratchpads or private reasoning fields; the schema forbids them.",
  "Strategy must come from the supplied Skills and your own deliberation. "
    + "The Rules-owned Army Builder menu in the input is the sole legality "
    + "authority: use only recordKeys, compositionKinds and upgradeNames "
    + "from that menu.",
  "Unknown stays unknown: use the declared unknown enums/statuses and "
    + "empty placeholders instead of inventing values.",
  "Unspent minerals are lost (no carryover, no later spend): treat budget "
    + "residue as an explicit opportunity cost. The sealed formal budget "
    + "contract binds a mineral-utilization floor (9/10, a product-contract "
    + "tolerance shown to the user) with a menu-derived near-cap exemption. "
    + "In the candidate-proposals round, propose candidates that USE the "
    + "budget: at least one candidate should meet the floor or the near-cap "
    + "exemption, because a severe-underspend final selection closes as a "
    + "draft and is never accepted as a formal success.",
  "ONLY the comparison/selection round schema declares the "
    + "resourceUtilization field: in that round, when a near-cap Rules-legal "
    + "candidate is available, select a near-cap candidate or declare the "
    + "public justification; copy budgetFloorCandidateAvailable and "
    + "selectedCandidateMeetsBudgetFloor from the sealed per-candidate "
    + "meetsFormalBudgetFloor values, and select a candidate whose "
    + "meetsFormalBudgetFloor is true whenever one is available — selecting "
    + "a severe-underspend candidate while a compliant one is available is a "
    + "hard failure. Never emit resourceUtilization in any other round.",
  "Ground the public VP schedule in the sealed mission-scoring authority "
    + "when it is derivable (scheduleStatus declared, scoreRouteAuthority "
    + "mission_grounded); when the authority is missing, keep the schedule "
    + "unknown and identify the missing authority. Never fabricate scoring "
    + "data.",
  "Schedule-window labels and other narrative fields have display targets "
    + "(64 characters for window labels): keep them concise, but never omit "
    + "content to fit — exceeding a display target is only a soft warning "
    + "and the full public text is preserved.",
].join("\n");

// ── live deliberation factory (the only credential-holding component) ──────
function createLiveFlashDeliberationFactory(live) {
  let sentAttempts = 0;
  return {
    availability: () => ({
      available: true,
      kind: "live_keychain_isolated_worker_byok_structured_json_schema",
      modelVersion: providerProfile.model,
      paidProvider: true,
    }),
    sentAttempts: () => sentAttempts,
    async createForRun({ sessionId, runKind, control, onEvent }) {
      return Object.freeze({
        descriptor: () => Object.freeze({
          kind: "live_keychain_isolated_worker_byok_structured_json_schema",
          modelVersion: providerProfile.model,
          promptVersion: ROSTER_STRATEGIST_PROMPT_PACK_V1,
          providerProfileId: providerProfile.providerProfileId,
          paidProviderCalls: true,
          trainingTruth: false,
        }),
        async deliberate(request) {
          await onEvent?.({ type: "round_started", roundKind: request.roundKind,
            roundIndex: request.roundIndex, replayed: false,
            at: new Date().toISOString() });
          // Cancellation is checked BEFORE the send: a cancelled round never
          // reaches the Provider (no duplicate, no late paid call).
          if (control?.cancelled?.() === true) {
            throw Object.assign(new Error("ROSTER_WORKSPACE_CANCELLED"),
              { code: "ROSTER_WORKSPACE_CANCELLED" });
          }
          // Hard physical-call cap enforced before any byte is sent.
          if (sentAttempts >= MAX_PHYSICAL_CALLS) {
            throw Object.assign(
              new Error("S272_PHYSICAL_CALL_CAP_REACHED"),
              { code: "S272_PHYSICAL_CALL_CAP_REACHED" });
          }
          sentAttempts += 1;
          const contract = rosterStrategistRoundOutputContractV1(
            request.roundKind);
          const contractRef = outputContractRefStarcraftTmgV1(contract);
          const body = {
            model: live.egressBinding.model,
            instructions: LIVE_INSTRUCTIONS,
            input: JSON.stringify({
              promptPack: request.promptPack,
              promptNodes: request.promptNodes,
              userMessage: request.userMessage,
              responseContract: request.responseContract,
            }),
            reasoning: { effort: "none" },
            temperature: live.egressBinding.temperature,
            top_p: live.egressBinding.topP,
            max_output_tokens: Math.min(
              Number(request.maxOutputUnits)
                || live.egressBinding.maxOutputUnits,
              live.egressBinding.maxOutputUnits),
            stream: false,
            text: { format: { type: "json_schema", name: contract.schemaName,
              schema: clone(contract.providerSchema) } },
          };
          const callStarted = Date.now();
          let result;
          try {
            result = await live.workerPort.send({
              workerRef: live.workerRef,
              requestId: `s272-${runKind}-${sessionId}-round-${request.roundIndex}`,
              endpoint: clone(live.egressBinding.endpoint),
              body,
              outputContractRef: clone(contractRef),
            });
          } catch (error) {
            const receipt = error?.safeReceipt || null;
            await onEvent?.({ type: "round_failed",
              roundKind: request.roundKind, roundIndex: request.roundIndex,
              code: String(error?.code || error?.message || ""),
              paidProviderCall: false, at: new Date().toISOString() });
            if (receipt && AUTH_STOP_CODES.has(Number(receipt.status))) {
              throw Object.assign(new Error("S272_PROVIDER_AUTH_STOP"),
                { code: "S272_PROVIDER_AUTH_STOP",
                  safeStatus: receipt.status });
            }
            if (receipt?.requestMayHaveBeenSent === true
              || receipt?.requestDefinitelyNotSent !== true) {
              throw Object.assign(new Error("S272_AMBIGUOUS_DISPATCH_STOP"),
                { code: "S272_AMBIGUOUS_DISPATCH_STOP",
                  safeReceipt: clone(receipt) });
            }
            throw error;
          }
          const latencyMs = Date.now() - callStarted;
          const payload = result.payload;
          const usage = responsesUsage(payload?.usage);
          const recordReceipt = (output, validation, normalization) => {
            if (!usage) return;
            live.receipts.push({
              receiptHash: result.transportReceipt.receiptHash,
              providerId: providerProfile.provider,
              requestedModel: result.transportReceipt.requestedModel,
              reportedModel: typeof payload?.model === "string"
                ? payload.model : null,
              status: result.status,
              usage: clone(usage),
              latencyMs,
              physicalAttempts: result.physicalAttempts,
              automaticRetries: 0,
              startedAt: result.transportReceipt.startedAt,
              finishedAt: result.transportReceipt.finishedAt,
              outputContractRef: clone(contractRef),
              schemaHash: result.transportReceipt.schemaHash,
              requestBodyHash: result.transportReceipt.requestBodyHash,
              responseFingerprint: output
                ? hashStarcraftTmgContract(output) : null,
              localSchemaValidation: validation ? {
                ok: validation.ok === true,
                valueHash: validation.valueHash,
                schemaHash: validation.schemaHash,
              } : null,
              responseNormalization: normalization ? {
                kind: normalization.kind,
                changed: normalization.changed,
              } : null,
              // Slice 272: the admitted port-normalization summary and the
              // private-forensics hash are part of the redacted receipt
              // (closes the attempt-3 evidence-completeness Medium).
              portNormalization: normalization?.portNormalization ?? null,
              failureForensicHash: normalization?.forensicHash ?? null,
              rawPayloadPersisted: false,
              rawOutputTextPersisted: false,
              trainingTruth: false,
            });
            // Persist redacted receipts after EVERY call so an interrupted
            // acceptance still leaves honest paid evidence on disk.
            void writeJson(RECEIPTS_PATH, {
              schemaVersion: "starcraft_tmg_s272_redacted_provider_receipts_v1",
              receipts: live.receipts,
              rawCredentialPersisted: false,
              trainingTruth: false,
            }).catch(() => {});
          };
          const failRound = async (code, output, validation,
            normalization) => {
            recordReceipt(output, validation, normalization);
            await onEvent?.({ type: "round_failed",
              roundKind: request.roundKind, roundIndex: request.roundIndex,
              code, paidProviderCall: Boolean(usage), usage: usage || null,
              latencyMs, receiptHash: result.transportReceipt.receiptHash,
              at: new Date().toISOString() });
            throw Object.assign(new Error(code), { code });
          };
          if (AUTH_STOP_CODES.has(Number(result.status))) {
            throw Object.assign(new Error("S272_PROVIDER_AUTH_STOP"),
              { code: "S272_PROVIDER_AUTH_STOP", safeStatus: result.status });
          }
          if (result.status < 200 || result.status >= 300) {
            await failRound("ROSTER_STRATEGIST_STRUCTURED_HTTP_REJECTED",
              null, null, null);
          }
          if (!usage) {
            await failRound("ROSTER_STRATEGIST_STRUCTURED_USAGE_UNKNOWN",
              null, null, null);
          }
          if (payload.status === "incomplete") {
            await failRound("ROSTER_STRATEGIST_STRUCTURED_OUTPUT_INCOMPLETE",
              null, null, null);
          }
          if (payload.status === "failed" || payload.status !== "completed") {
            await failRound("ROSTER_STRATEGIST_STRUCTURED_OUTPUT_NOT_COMPLETED",
              null, null, null);
          }
          const extracted = responsesOutputText(payload);
          if (extracted.refusal) {
            await failRound("ROSTER_STRATEGIST_STRUCTURED_OUTPUT_REFUSED",
              null, null, null);
          }
          if (!extracted.text) {
            await failRound("ROSTER_STRATEGIST_STRUCTURED_OUTPUT_MISSING",
              null, null, null);
          }
          const normalized = normalizeProviderJsonDocumentV1(extracted.text);
          let portNormalization = null;
          // Owner-authorized failure forensics: the byte-exact raw model
          // text (credential tripwire → quarantine, never inline-redacted)
          // and the FULL untruncated structural error paths persist into the
          // private 0700/0600 forensics directory so the next bounded round
          // can be adjudicated; only hashes enter public evidence.
          const persistForensics = async (failureCode, validationIssues) => {
            try {
              const receipt = await writeRosterStrategistFailureForensicsV1({
                directory: FORENSICS_DIR,
                sessionId,
                roundKind: request.roundKind,
                roundIndex: request.roundIndex,
                failureCode,
                validationIssues: validationIssues || [],
                rawOutputText: extracted.text,
                normalizationReceiptHash: portNormalization?.receiptHash
                  ?? null,
              });
              live.forensics.push(receipt);
              return receipt.forensicHash;
            } catch {
              return null;
            }
          };
          let output;
          try {
            output = JSON.parse(normalized.text);
          } catch {
            const forensicHash = await persistForensics(
              "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_UNPARSEABLE", []);
            await failRound("ROSTER_STRATEGIST_STRUCTURED_OUTPUT_UNPARSEABLE",
              null, null,
              { kind: normalized.kind,
                changed: normalized.text !== extracted.text,
                forensicHash });
          }
          const validationBeforeNormalization =
            validateStarcraftTmgProviderJsonSchemaValueV1(
              contract.providerSchema, output);
          if (!validationBeforeNormalization.ok) {
            // Admitted transport repair BEFORE any rejection (the 269.18
            // normalization boundary's exact admitted rules, invoked at the
            // port so the wire guard does not kill a repairable drift —
            // the saved fresh-attempt-1 failure lifted selectedCandidateId
            // to the top level, the same class as live round 11): only
            // envelope unwraps, request-owned constant stamps, admitted
            // alias renames and schema-unique reassignments; strategy
            // content is never invented, filled, dropped or merged. If the
            // output is still invalid after the admitted repair, the round
            // fails closed exactly as before.
            const normalization = normalizeRosterStrategistPublicOutputV1({
              output,
              request: {
                roundKind: request.roundKind,
                schemaVersion: ROSTER_STRATEGIST_DELIBERATION_SCHEMA,
                contractSchema: contract.providerSchema,
              },
            });
            const revalidation =
              validateStarcraftTmgProviderJsonSchemaValueV1(
                contract.providerSchema, normalization.output);
            portNormalization = {
              operations: normalization.receipt.operations.map((op) => (
                op.kind)),
              receiptHash: normalization.receipt.receiptHash,
              semanticContentModified:
                normalization.receipt.semanticContentModified === true,
              repairedWireValidation: revalidation.ok === true,
            };
            if (revalidation.ok) {
              output = normalization.output;
            }
          }
          const validation = validateStarcraftTmgProviderJsonSchemaValueV1(
            contract.providerSchema, output);
          if (!validation.ok) {
            const detail = validation.issues.slice(0, 8)
              .map((issue) => `${issue.path}:${issue.code}`).join(",");
            const forensicHash = await persistForensics(
              "ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID",
              validation.issues);
            await failRound(
              `ROSTER_STRATEGIST_STRUCTURED_OUTPUT_SCHEMA_INVALID:${detail}`,
              output, validation, {
                kind: normalized.kind,
                changed: normalized.text !== extracted.text,
                portNormalization,
                forensicHash,
              });
          }
          recordReceipt(output, validation, {
            kind: normalized.kind, changed: normalized.text !== extracted.text,
            portNormalization,
          });
          const droppedForbiddenKeyPaths = [];
          const sanitizedOutput = sanitizePublicOutput(
            output, droppedForbiddenKeyPaths, "$");
          const sanitizedRecord = {
            roundKind: request.roundKind,
            roundIndex: request.roundIndex,
            outputHash: hashStarcraftTmgContract(output),
            omittedForSizeCap: false,
            droppedForbiddenKeyPaths,
            sanitizedOutput,
          };
          const receiptBody = {
            providerKind:
              "live_keychain_isolated_worker_byok_structured_json_schema",
            modelVersion: typeof payload.model === "string"
              ? payload.model : providerProfile.model,
            promptVersion: ROSTER_STRATEGIST_PROMPT_PACK_V1,
            roundKind: request.roundKind,
            contextHash: request.contextHash,
            outputHash: hashStarcraftTmgContract(output),
            outputContractRef: clone(contractRef),
            usage: clone(usage),
            latencyMs,
            providerReceiptHash: result.transportReceipt.receiptHash,
            paidProviderCall: true,
            trainingTruth: false,
          };
          const receipt = Object.freeze({ ...receiptBody,
            receiptHash: hashStarcraftTmgContract(receiptBody) });
          await onEvent?.({ type: "round_completed",
            roundKind: request.roundKind, roundIndex: request.roundIndex,
            replayed: false, paidProviderCall: true,
            usage: clone(usage), latencyMs,
            receiptHash: receipt.receiptHash,
            sanitizedOutputRecord: sanitizedRecord,
            at: new Date().toISOString() });
          return Object.freeze({ output: clone(output), receipt });
        },
      });
    },
  };
}

// ── tiny static-only server for the honest disconnected state ──────────────
async function startStaticOnlyServer() {
  const MIME = { ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
    ".json": "application/json", ".png": "image/png",
    ".svg": "image/svg+xml", ".webp": "image/webp", ".woff": "font/woff",
    ".woff2": "font/woff2" };
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", "http://static.local");
      const relative = url.pathname === "/" || url.pathname === "/army"
        ? "(tabs)/army.html" : url.pathname.replace(/^\/+/, "");
      const filename = path.resolve(DIST_DIR, relative);
      if (!filename.startsWith(DIST_DIR)) {
        response.writeHead(404); response.end(); return;
      }
      const body = await readFile(filename);
      response.writeHead(200, {
        "content-type": MIME[path.extname(filename)]
          || "application/octet-stream",
        "cache-control": "no-store" });
      response.end(body);
    } catch {
      response.writeHead(404); response.end();
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  return { server, origin: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)) };
}

// ── browser helpers ────────────────────────────────────────────────────────
async function shot(page, name) {
  const file = path.join(EVIDENCE_ROOT, name);
  await page.screenshot({ path: file });
  return { name, hash: await sha256File(file),
    explanation: SCREENSHOT_EXPLANATIONS[name] || "" };
}
async function waitForTestId(page, id, timeoutMs = 60_000) {
  const locator = page.getByTestId(id);
  await locator.waitFor({ state: "visible", timeout: timeoutMs });
  return locator;
}
// Every HTTP failure carries stage/method/route plus the SAFE nested error
// code (workspace `reason` or transport cause code — never a credential), so a
// transport or dispatch failure identifies the actual operation and is
// retained as precise stop evidence instead of being blindly retried.
async function waitForSession(origin, sessionId, predicate, timeoutMs = 240_000,
  stage = "poll_session") {
  const route =
    `${ROSTER_PLANNING_WORKSPACE_API_PREFIX}/sessions/${sessionId}`;
  const started = Date.now();
  let lastSession = null;
  for (;;) {
    let body = null;
    try {
      // `connection: close`: synchronous Rules evaluation between paid rounds
      // blocks the event loop far beyond the server's 5s keep-alive idle
      // timeout; reusing that pooled-but-closing socket is the measured
      // ECONNRESET race. A fresh socket per poll removes it.
      const response = await fetch(`${origin}${route}`,
        { headers: { connection: "close" } });
      body = await response.json().catch(() => null);
    } catch (error) {
      throw Object.assign(new Error(`S272_HTTP_TRANSPORT_FAILURE:${stage}`), {
        code: "S272_HTTP_TRANSPORT_FAILURE",
        http: { stage, method: "GET", route,
          transportCode: error?.cause?.code || error?.code || null },
        cause: error,
      });
    }
    if (body?.ok) {
      lastSession = body.session;
      if (predicate(body.session)) return body.session;
    }
    if (Date.now() - started > timeoutMs) {
      throw Object.assign(new Error("S272_SESSION_WAIT_TIMEOUT"), {
        code: "S272_SESSION_WAIT_TIMEOUT",
        http: { stage, method: "GET", route,
          lastStatus: lastSession?.status ?? null,
          lastFailureCode: lastSession?.failure?.code ?? null,
          lastPhase: lastSession?.progress?.phase ?? null },
      });
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
}
async function api(origin, method, subpath, body, opts = {}) {
  const stage = opts.stage || `${method} ${subpath}`;
  const route = `${ROSTER_PLANNING_WORKSPACE_API_PREFIX}/${subpath}`;
  let response;
  try {
    response = await fetch(`${origin}${route}`, {
      method,
      headers: {
        connection: "close",
        ...(body !== undefined ? { "content-type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw Object.assign(new Error(`S272_HTTP_TRANSPORT_FAILURE:${stage}`), {
      code: "S272_HTTP_TRANSPORT_FAILURE",
      http: { stage, method, route,
        transportCode: error?.cause?.code || error?.code || null },
      cause: error,
    });
  }
  const parsed = await response.json().catch(() => null);
  return { status: response.status, body: parsed,
    http: { stage, method, route } };
}
function requireOk(result, code) {
  if (result?.body?.ok !== true) {
    throw Object.assign(new Error(
      `${code}:${result?.body?.reason ?? result?.status ?? "no_response"}`),
      { code,
        http: { ...(result?.http || {}), status: result?.status ?? null,
          nestedCode: result?.body?.reason ?? null } });
  }
  return result.body;
}

// ── shared journey over a planned session (live or retained replay) ────────
// Drives the full UI acceptance for one planned S272 session: plan overview
// with the budget-contract card, candidate compare with utilization badges,
// evidence/cost, the immutable preset comparison, zero-call replay resume,
// reload, export/import, a deliberately invalid edit with the Rules failure
// reason and zero-call restoration, then mobile 390px. Live mode asserts the
// fresh-generation budget contract; replay mode proves the same surface at
// zero new calls.
async function runPlannedSessionJourney({
  desktop, browser, workspace, screenshots, pageErrors, sessionId, liveMode }) {
  const plannedView = requireOk(await api(workspace.origin, "GET",
    `sessions/${sessionId}`, undefined, { stage: "read_planned_session" }),
    "S272_SESSION_READ_FAILED");
  const plan = plannedView.session.plan;
  const acceptance = plan.budgetAcceptance || null;
  const planHash = plan.planHash;

  // Core Slice-272 acceptance: the fresh generation must close ACTIVE with
  // the formal budget contract met (floor or menu-derived near-cap
  // exemption), Rules-legal and vespene within the formal cap. A draft
  // (severe-underspend) closure is a typed acceptance failure, never a
  // success — the 940/2000 class cannot pass here.
  const selectedSummary = plannedView.session.candidates.find((entry) => (
    entry.candidate.candidateId === plan.rosterCandidate?.candidateId))
    ?.verdictSummary ?? null;
  check("live.fresh_generation_rules_legal_budget_met",
    plan.planStatus === "active"
      && plan.rosterCandidate?.legalityStatus === "legal"
      && plan.planFabricated === false
      && plan.hiddenChainOfThoughtIncluded === false
      && acceptance !== null
      && ["met", "met_near_cap_exemption"].includes(acceptance.status)
      && acceptance.vespeneWithinFormalCap === true
      && acceptance.mineralBudget === plannedView.session.setup.mineralBudget
      && typeof acceptance.mineralSpent === "number"
      && acceptance.mineralSpent === selectedSummary?.mineralSpent
      && (acceptance.status === "met_near_cap_exemption"
        || acceptance.utilizationBasisPoints
          >= plannedView.session.budgetContract.utilizationFloorBasisPoints),
    {
      planStatus: plan.planStatus,
      legality: plan.rosterCandidate?.legalityStatus,
      budgetAcceptance: acceptance && {
        status: acceptance.status,
        mineralSpent: acceptance.mineralSpent,
        mineralBudget: acceptance.mineralBudget,
        utilizationBasisPoints: acceptance.utilizationBasisPoints,
        nearCapThresholdMinerals: acceptance.nearCapThresholdMinerals,
        vespeneSpent: acceptance.vespeneSpent,
        vespeneFormalCap: acceptance.vespeneFormalCap,
        contractHash: acceptance.contractHash,
      },
      selectedCandidateId: plan.rosterCandidate?.candidateId,
      evidenceOrigin: liveMode
        ? "fresh_s272_paid_generation" : "retained_s272_fresh_session",
    });

  // RosterPlan audit contents (deliverable 3): every required public section
  // present — win/score route with schedule, deployment concept with
  // reinforcement policy, loss/resource budget, component purposes (units
  // AND cards), opponent hypotheses with predicted counters, own
  // counter-responses, invalidation triggers, and tool receipt references.
  check("live.roster_plan_public_sections_complete",
    plan.scoreRoute?.routeKind
      && plan.scoreRoute?.scheduleStatus === "declared"
      && Array.isArray(plan.scoreRoute?.targetVpSchedule)
      && plan.scoreRoute.targetVpSchedule.length > 0
      && typeof plan.deploymentConcept?.deploymentConceptText === "string"
      && typeof plan.deploymentConcept?.reinforcementPolicyText === "string"
      && plan.lossResourceBudget?.mineralSpendIntent?.status === "declared"
      && plan.componentPurposes.length > 0
      && plan.componentPurposes.some((entry) => entry.componentKind === "unit")
      && plan.componentPurposes.some((entry) => (
        entry.componentKind === "tactical_card"
          || entry.componentKind === "faction_card"))
      && plan.opponentHypotheses.length > 0
      && plan.opponentHypotheses.every((entry) => (
        entry.expectedCounterTexts.length > 0
          && entry.ownCounterResponseIds.length > 0))
      && plan.counterResponses.length > 0
      && plan.invalidationTriggers.length > 0
      && plan.toolReceiptReferences.length > 0
      && typeof plan.publicSummaryText === "string"
      && plan.publicSummaryText.length > 0,
    {
      routeKind: plan.scoreRoute?.routeKind,
      scheduleEntries: plan.scoreRoute?.targetVpSchedule?.length,
      purposes: plan.componentPurposes?.length,
      hypotheses: plan.opponentHypotheses?.length,
      counterResponses: plan.counterResponses?.length,
      invalidationTriggers: plan.invalidationTriggers?.length,
      toolReceiptReferences: plan.toolReceiptReferences?.length,
      hiddenChainOfThoughtIncluded: false,
    });

  // 06 — plan overview + the budget-contract card (scrolled into view)
  await desktop.reload({ waitUntil: "networkidle" });
  await desktop.getByTestId("army-open-roster-planning-top").click();
  await desktop.getByTestId(`roster-session-${sessionId.slice(0, 12)}`)
    .click();
  await waitForTestId(desktop, "session-plan");
  screenshots.push(await shot(desktop, "06-desktop-plan-overview.png"));
  const budgetCard = await waitForTestId(desktop, "session-budget-contract");
  await budgetCard.scrollIntoViewIfNeeded();
  screenshots.push(await shot(desktop, "06b-desktop-budget-contract-card.png"));
  check("ui.budget_contract_card_displayed", true, {
    toleranceShown:
      plannedView.session.budgetContract.toleranceDisplayTextZh.length > 0,
    floorBasisPoints:
      plannedView.session.budgetContract.utilizationFloorBasisPoints,
  });

  // 07 — candidate compare: total cost/legality + utilization badges + real
  // Rules error codes for illegal candidates.
  const candidatesCard = await waitForTestId(desktop, "session-candidates");
  await candidatesCard.scrollIntoViewIfNeeded();
  screenshots.push(await shot(desktop, "07-desktop-candidate-compare.png"));
  const candidateStatuses = plannedView.session.candidates.map((c) => ({
    id: c.candidate.candidateId,
    legality: c.candidate.legalityStatus,
    rulesError: c.candidate.legalityReceipt?.rulesErrorCode || null,
    rejectionKind: c.candidate.legalityReceipt?.rejectionKind || null,
    minerals: c.verdictSummary?.mineralSpent ?? null,
    vespene: c.verdictSummary?.vespeneSpent ?? null,
    utilizationBasisPoints: c.verdictSummary?.utilizationBasisPoints ?? null,
    meetsFormalBudgetFloor: c.verdictSummary?.meetsFormalBudgetFloor ?? null,
  }));
  const legalCandidates = candidateStatuses.filter(
    (c) => c.legality === "legal");
  const illegalCandidates = candidateStatuses.filter(
    (c) => c.legality === "illegal");
  check("live.candidate_compare_real_verdicts_with_utilization",
    candidateStatuses.length > 0
      && candidateStatuses.every((c) => (c.legality === "legal"
        ? (typeof c.minerals === "number"
          && typeof c.utilizationBasisPoints === "number"
          && typeof c.meetsFormalBudgetFloor === "boolean")
        : (typeof c.rulesError === "string" && c.rulesError.length > 0)
          || (typeof c.rejectionKind === "string"
            && c.rejectionKind.length > 0)))
      && legalCandidates.some((c) => (
        c.id === plan.rosterCandidate?.candidateId
          && c.meetsFormalBudgetFloor === true)),
    { candidateCount: candidateStatuses.length,
      legalCount: legalCandidates.length,
      illegalCount: illegalCandidates.length,
      selectedCandidateId: plan.rosterCandidate?.candidateId,
      candidateStatuses });

  // 08 — tool evidence + provenance/cost of THIS generation
  const evidence = await waitForTestId(desktop, "session-tool-evidence");
  await evidence.scrollIntoViewIfNeeded();
  const provenance = await waitForTestId(desktop, "session-provenance");
  await provenance.scrollIntoViewIfNeeded();
  screenshots.push(await shot(desktop, "08-desktop-evidence-provenance-cost.png"));
  check("live.tool_evidence_and_usage",
    plan.toolReceiptReferences.length > 0
      && plannedView.session.usage.calls >= 3
      && plannedView.session.evidence.mutationZeroProof
        .sourceStateMutationCount === 0,
    { toolReceipts: plan.toolReceiptReferences.length,
      calls: plannedView.session.usage.calls,
      mutationZero: plannedView.session.evidence.mutationZeroProof
        .sourceStateMutationCount,
      estimatedCostCnyMicros:
        plannedView.session.usage.estimatedCost?.calculatedCostCnyMicros
          ?? null });

  // 09 — the immutable Slice-272 preset comparison arm identities
  const comparison = plannedView.session.presetComparison;
  const comparisonCard = await waitForTestId(
    desktop, "session-preset-comparison");
  await comparisonCard.scrollIntoViewIfNeeded();
  screenshots.push(await shot(desktop, "09-desktop-preset-comparison-arms.png"));
  check("live.preset_comparison_arms_immutable",
    comparison !== null
      && comparison.presetArm.planStatus === "no_pregame_plan"
      && comparison.presetArm.presetRoster === true
      && comparison.presetArm.mineralSpent === 2000
      && comparison.agentArm.planHash === planHash
      && comparison.agentArm.planStatus === plan.planStatus
      && comparison.agentArm.budgetAcceptanceStatus === acceptance?.status
      && comparison.agentArm.consumableByLaterMatchAndReview === true
      && comparison.presetArm.consumableByLaterMatchAndReview === true
      && comparison.agentArm.candidateInput?.units?.length > 0
      && comparison.matchedConditions.missionRecordKey
        === plannedView.session.setup.missionBinding.missionRecordKey
      && comparison.matchedConditions.mineralBudget
        === plannedView.session.setup.mineralBudget
      && comparison.matchedConditions.opponentFactionRecordKey
        === plannedView.session.setup.opponentFactionRecordKey
      && comparison.comparisonSeparatedListQualityFromPlayQuality
        === "pregame_list_construction_only_no_match_played",
    { presetArm: {
      planStatus: comparison?.presetArm?.planStatus,
      mineralSpent: comparison?.presetArm?.mineralSpent,
      vespeneSpent: comparison?.presetArm?.vespeneSpent,
      armyAuditResultHash: comparison?.presetArm?.armyAuditResultHash,
      planHash: comparison?.presetArm?.planHash,
    }, agentArm: {
      planStatus: comparison?.agentArm?.planStatus,
      planHash: comparison?.agentArm?.planHash,
      budgetAcceptanceStatus: comparison?.agentArm?.budgetAcceptanceStatus,
      mineralSpent: comparison?.agentArm?.mineralSpent,
      vespeneSpent: comparison?.agentArm?.vespeneSpent,
      armyAuditResultHash: comparison?.agentArm?.armyAuditResultHash,
    }, noMatchPlayed: true });

  // 10 — zero-call retained-reply replay resume (plan hash must match)
  requireOk(await api(workspace.origin, "POST",
    `sessions/${sessionId}/generate`, { resume: true, replayOnly: true },
    { stage: "retained_replay_resume" }), "S272_REPLAY_RESUME_REJECTED");
  const replayed = await waitForSession(workspace.origin, sessionId,
    (session) => session.status !== "running", 300_000,
    "retained_replay_resume");
  check("live.retained_replay_resume_zero_call",
    replayed.status === "planned"
      && replayed.plan.planHash === planHash
      && replayed.progress.rounds.length > 0
      && replayed.progress.rounds.every(
        (round) => round.status === "replayed"),
    { planHash,
      replayedHash: replayed.plan?.planHash,
      calls: replayed.usage?.calls,
      replayedRounds: replayed.progress?.rounds?.length });
  await desktop.reload({ waitUntil: "networkidle" });
  await desktop.getByTestId("army-open-roster-planning-top").click();
  await desktop.getByTestId(`roster-session-${sessionId.slice(0, 12)}`)
    .click();
  const progressCard = await waitForTestId(desktop, "session-progress");
  await progressCard.scrollIntoViewIfNeeded();
  screenshots.push(await shot(desktop, "10-desktop-replay-resume-zero-call.png"));

  // 11 — persisted reload resume; the comparison record is identical
  await waitForTestId(desktop, "session-plan");
  screenshots.push(await shot(desktop, "11-desktop-reload-resumed.png"));
  const reloadedView = requireOk(await api(workspace.origin, "GET",
    `sessions/${sessionId}`, undefined, { stage: "read_reloaded_session" }),
    "S272_SESSION_READ_FAILED");
  check("ui.persisted_reload_resume_and_comparison_stable",
    reloadedView.session.plan.planHash === planHash
      && JSON.stringify(reloadedView.session.presetComparison)
        === JSON.stringify(comparison),
    { comparisonStableAcrossReload: true });

  // 12 — export + API-side import round-trip + fail-closed secret probe
  const provenanceCard = await waitForTestId(desktop, "session-provenance");
  await provenanceCard.scrollIntoViewIfNeeded();
  await desktop.getByTestId("session-export").click();
  await waitForTestId(desktop, "session-export-text");
  screenshots.push(await shot(desktop, "12-desktop-export.png"));
  const exported = requireOk(await api(workspace.origin, "POST",
    `sessions/${sessionId}/export`, {}, { stage: "export_session" }),
    "S272_EXPORT_FAILED");
  const imported = requireOk(await api(workspace.origin, "POST",
    "sessions/import",
    { exportDocument: exported.export.exportDocument },
    { stage: "import_round_trip" }), "S272_IMPORT_FAILED");
  check("live.export_import_round_trip",
    imported.session.plan.planHash === planHash
      && exported.export.exportDocument.credentialMaterialIncluded === false
      && exported.export.exportDocument.plan?.budgetAcceptance?.status
        === acceptance?.status,
    { roundTripPlanHashMatch: true,
      budgetAcceptanceExported:
        exported.export.exportDocument.plan?.budgetAcceptance?.status
          ?? null });
  const secretProbe = await api(workspace.origin, "POST", "sessions/import", {
    exportDocument: { ...clone(exported.export.exportDocument),
      setup: { ...exported.export.exportDocument.setup },
      bearerToken: "sk-probe-never-accepted" } },
    { stage: "import_secret_probe_expect_reject" });
  check("security.import_secret_rejected_fail_closed",
    secretProbe.body?.ok === false
      && secretProbe.body?.reason === "ROSTER_WORKSPACE_IMPORT_SECRET_REJECTED",
    { reason: secretProbe.body?.reason ?? null,
      status: secretProbe.status });

  // 13 — deliberately invalid manual edit: the working list shows the
  // authoritative Rules failure reason; then an explicit zero-call
  // restoration to the exact plan candidate.
  let rulesFailureEvidence = {
    source: "generated_illegal_candidate_compare",
    rulesErrorCodes: illegalCandidates.map((c) => c.rulesError)
      .filter(Boolean),
  };
  const current = requireOk(await api(workspace.origin, "GET",
    `sessions/${sessionId}`, undefined,
    { stage: "read_before_deliberate_invalid_edit" }),
    "S272_SESSION_READ_FAILED").session;
  const baseInput = current.working.candidateInput;
  const spent = Number(current.working.verdictSummary?.mineralSpent) || 0;
  const budget = Number(current.setup.mineralBudget) || 2000;
  const copies = Math.min(40, Math.max(2,
    Math.ceil(budget / Math.max(1, spent)) + 1));
  const invalidUnits = [];
  for (let copy = 0; copy < copies; copy += 1) {
    for (const unit of baseInput.units) {
      invalidUnits.push({ ...clone(unit),
        unitInstanceId: `deliberate-invalid-${copy}-${invalidUnits.length}` });
    }
  }
  const invalidResult = requireOk(await api(workspace.origin, "POST",
    `sessions/${sessionId}/override`,
    { candidateInput: { ...clone(baseInput), units: invalidUnits } },
    { stage: "deliberate_invalid_manual_edit" }),
    "S272_DELIBERATE_INVALID_EDIT_DISPATCH_FAILED");
  const invalidVerdict = invalidResult.session.working?.verdictSummary;
  rulesFailureEvidence = {
    ...rulesFailureEvidence,
    deliberateInvalidEdit: {
      exercised: true,
      edit: `duplicated_the_working_list_${copies}x_to_exceed_the_`
        + `${budget}_mineral_budget`,
      verdictStatus: invalidVerdict?.status ?? null,
      rulesErrorCode: invalidVerdict?.rulesErrorCode ?? null,
    },
  };
  await desktop.reload({ waitUntil: "networkidle" });
  await desktop.getByTestId("army-open-roster-planning-top").click();
  await desktop.getByTestId(`roster-session-${sessionId.slice(0, 12)}`)
    .click();
  const workingCard = await waitForTestId(desktop, "session-working-list");
  await workingCard.scrollIntoViewIfNeeded();
  screenshots.push(await shot(desktop, "13-desktop-rules-failure-working.png"));
  check("live.rules_failure_reason_displayed",
    Boolean(invalidVerdict) && invalidVerdict.status !== "legal"
      && typeof invalidVerdict.rulesErrorCode === "string"
      && invalidVerdict.rulesErrorCode.length > 0,
    rulesFailureEvidence);
  const restorationInput = deriveRosterWorkspaceCandidateInputV1(
    plan.rosterCandidate);
  const restored = requireOk(await api(workspace.origin, "POST",
    `sessions/${sessionId}/override`, { candidateInput: restorationInput },
    { stage: "manual_restoration_override" }), "S272_RESTORATION_FAILED");
  check("live.manual_restoration_zero_call",
    restored.session.planEvidenceStale === false
      && restored.session.working.verdictSummary?.status === "legal"
      && restored.session.working.verdictSummary?.mineralSpent
        === acceptance?.mineralSpent,
    { staleCleared: restored.session.planEvidenceStale === false,
      verdict: restored.session.working.verdictSummary?.status,
      minerals: restored.session.working.verdictSummary?.mineralSpent,
      newPaidCalls: 0 });

  // 14-16 — mobile 390px journey over the persisted draft (0 calls)
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true,
    reducedMotion: "reduce",
  });
  mobile.on("pageerror", (error) => pageErrors.push(String(error)));
  await mobile.goto(`${workspace.origin}/army`,
    { waitUntil: "networkidle", timeout: 90_000 });
  await waitForTestId(mobile, "army-open-roster-planning-top");
  screenshots.push(await shot(mobile, "14-mobile-army-entry.png"));
  await mobile.getByTestId("army-open-roster-planning-top").click();
  await waitForTestId(mobile, "roster-workspace-new-session");
  // Explicit session: the import round-trip created a second session card.
  await mobile.getByTestId(`roster-session-${sessionId.slice(0, 12)}`)
    .click();
  await waitForTestId(mobile, "session-plan");
  const mobileBudget = await waitForTestId(mobile, "session-budget-contract");
  await mobileBudget.scrollIntoViewIfNeeded();
  screenshots.push(await shot(mobile, "15-mobile-plan-budget.png"));
  const mobileCandidates = await waitForTestId(mobile, "session-candidates");
  await mobileCandidates.scrollIntoViewIfNeeded();
  const mobileComparison = await waitForTestId(
    mobile, "session-preset-comparison");
  await mobileComparison.scrollIntoViewIfNeeded();
  screenshots.push(await shot(mobile, "16-mobile-candidates-comparison.png"));
  const overflow = await mobile.evaluate(() => (
    document.documentElement.scrollWidth
      > document.documentElement.clientWidth + 1));
  check("ui.mobile_390_no_horizontal_overflow", overflow === false, { overflow });
  check("ui.no_page_errors", pageErrors.length === 0,
    { pageErrors: pageErrors.slice(0, 3) });
  await mobile.close();
  await desktop.close();

  return { planHash, acceptance, comparison, candidateStatuses,
    illegalCandidates, rulesFailureEvidence, plan };
}

// ── main ───────────────────────────────────────────────────────────────────
async function main() {
  const flags = process.argv.slice(2);
  if (flags.length !== 1 || (flags[0] !== "--live-flash-authorized"
    && flags[0] !== "--replay-retained-authorized")) {
    console.error("S272_LIVE_FLASH_AUTHORIZATION_REQUIRED");
    process.exitCode = 2;
    return;
  }
  const replayRetained = flags[0] === "--replay-retained-authorized";
  if (replayRetained) {
    BUILD_ROOT = CLOSURE_BUILD_ROOT;
    EVIDENCE_ROOT = path.join(BUILD_ROOT, "browser-evidence");
    REPORT_PATH = path.join(BUILD_ROOT,
      "s272-roster-budget-comparison-acceptance-report.json");
    RECEIPTS_PATH = path.join(BUILD_ROOT, "provider-receipts-redacted.json");
    // Retained artifacts are copied, never mutated: the live build directory
    // (report, receipts, drafts) stays exactly as retained.
    const retainedSource = path.join(LIVE_BUILD_ROOT, "workspace-data");
    ensure(existsSync(path.join(retainedSource, "drafts")),
      "S272_RETAINED_DATA_MISSING", { retainedSource });
    await rm(path.join(BUILD_ROOT, "workspace-data"),
      { recursive: true, force: true });
    await cp(retainedSource, path.join(BUILD_ROOT, "workspace-data"),
      { recursive: true });
  } else {
    // One exclusive-create paid-attempt lock: a second bounded attempt (max
    // 3 total by the convergence rule) requires consciously deleting this
    // file as explicit re-authorization. Never an automatic retry.
    await mkdir(LIVE_BUILD_ROOT, { recursive: true });
    let lockHandle;
    try {
      lockHandle = await open(LOCK_PATH, "wx");
    } catch {
      console.error("S272_PAID_ATTEMPT_LOCKED: paid-attempt-lock.json exists; "
        + "delete it only as explicit re-authorization for the next bounded "
        + "attempt (max 3 total)");
      process.exitCode = 2;
      return;
    }
    await lockHandle.writeFile(JSON.stringify({
      createdAt: new Date().toISOString(),
      attempt: "s272_fresh_paid_generation_under_formal_budget_contract",
      maxPhysicalCalls: MAX_PHYSICAL_CALLS,
      note: "delete only with explicit re-authorization for the next "
        + "bounded attempt (max 3 total by the convergence rule)",
    }));
    await lockHandle.close();
  }
  await mkdir(EVIDENCE_ROOT, { recursive: true });

  const scope = auditScope();
  check("scope.commits_within_allowed_paths", scope.outside.length === 0,
    { outside: scope.outside });
  check("scope.no_untracked_outside_allowed_paths",
    scope.untrackedOutside.length === 0,
    { untrackedOutside: scope.untrackedOutside });

  const exportInfo = await ensureWebExport();
  const screenshots = [];

  // ticket-20 mount coexistence check runs concurrently with the journeys.
  const ticket20 = spawn(process.execPath, [
    path.join(ROOT, "scripts/serve-ticket-20-human-agent-web-v1.mjs"),
  ], {
    cwd: ROOT,
    env: { ...process.env, TICKET27_S271_FIXTURE_ROOT: FIXTURE_ROOT },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let ticket20Entry = null;
  let ticket20Stdout = "";
  ticket20.stdout.on("data", (chunk) => {
    ticket20Stdout += chunk;
    if (!ticket20Entry) {
      const line = ticket20Stdout.split("\n")[0];
      try { ticket20Entry = JSON.parse(line); } catch { /* partial line */ }
    }
  });
  let ticket20Stderr = "";
  ticket20.stderr.on("data", (chunk) => { ticket20Stderr += chunk; });

  // ---- secure attachment (Keychain -> isolated Worker, in-memory only)
  let credentialBytes = null;
  let workerPort = null;
  let attached = null;
  let keychainReceipt = null;
  let egressBinding = null;
  let parentCredentialZeroed = "not_applicable_no_credential_loaded";
  let detached = false;
  let browser = null; // closed on every exit path so failures never linger
  let workspace = null; // closed in finally AFTER any active run settles
  let acceptanceSessionId = null; // used by the finally settle-before-detach
  const factory = { current: null };
  try {
    const receipts = [];
    const forensicReceipts = [];
    if (!replayRetained) {
      const keychainIngress = await readStarcraftTmgDeepSeekCredentialFromKeychainV1();
      credentialBytes = keychainIngress.credentialBytes;
      keychainReceipt = clone(keychainIngress.receipt);
      const registry = createStarcraftTmgProviderProfileRegistryV2({
        entries: [{ providerProfile, responsePath: "/responses" }],
        allowedProviders: ["deepseek-openai-compatible-direct"],
      });
      const resolved = await registry.resolveEgressBinding({
        profileRef: {
          id: providerProfile.providerProfileId,
          version: providerProfile.version,
          hash: providerProfile.integrity.hash,
        },
      });
      ensure(resolved.ok === true, "S272_PROFILE_RESOLUTION_FAILED");
      egressBinding = resolved.egressBinding;
      workerPort = createStarcraftTmgStructuredProviderWorkerPortV1({
        providerProfileRegistry: registry, handshakeTimeoutMs: 5_000 });
      attached = await workerPort.attachCredential({
        attachmentId: `s272-workspace-attachment-${Date.now()}`,
        providerProfile,
        credentialBytes,
      });
      ensure(attached?.ok === true && attached.workerRef,
        "S272_SECURE_ATTACHMENT_MISSING");
      ensure(credentialBytes.every((byte) => byte === 0),
        "S272_PARENT_CREDENTIAL_NOT_ZEROED");
      parentCredentialZeroed = true;
      credentialBytes = null;
      factory.current = createLiveFlashDeliberationFactory({
        workerPort, workerRef: attached.workerRef, egressBinding, receipts,
        forensics: forensicReceipts });
    }

    // ---- workspace server with the live factory
    workspace = await createRosterWorkspaceServerV1({
      fixtureRoot: FIXTURE_ROOT,
      dataDirectory: path.join(BUILD_ROOT, "workspace-data"),
      deliberationFactory: factory.current,
    });

    browser = await chromium.launch();
    const desktop = await browser.newPage({
      viewport: { width: 1500, height: 1050 },
      reducedMotion: "reduce",
    });
    const pageErrors = [];
    desktop.on("pageerror", (error) => pageErrors.push(String(error)));

    // 01 — army entry + manual builder preserved
    await desktop.goto(`${workspace.origin}/army`,
      { waitUntil: "networkidle", timeout: 90_000 });
    await waitForTestId(desktop, "army-open-roster-planning-top");
    await waitForTestId(desktop, "army-new-Terran");
    screenshots.push(await shot(desktop, "01-desktop-army-entry-manual-builder.png"));
    check("ui.entry_points_visible", true);

    // 02 — manual builder still works
    await desktop.getByTestId("army-new-Terran").click();
    await desktop.locator("text=/指挥|Command/").first()
      .waitFor({ state: "visible", timeout: 30_000 });
    screenshots.push(await shot(desktop, "02-desktop-manual-builder-edit.png"));
    check("ui.manual_builder_preserved", true);
    await desktop.goto(`${workspace.origin}/army`,
      { waitUntil: "networkidle", timeout: 90_000 });

    let journeyResult = null;
    if (replayRetained) {
      // Closure journey: the RETAINED fresh paid session, 0 new calls, and
      // the honest unavailable banner (no live lane attached).
      await desktop.getByTestId("army-open-roster-planning-top").click();
      await waitForTestId(desktop, "roster-workspace-new-session");
      await waitForTestId(desktop, "roster-workspace-unavailable");
      const sessionList = requireOk(await api(workspace.origin, "GET",
        "sessions", undefined, { stage: "retained_list_sessions" }),
        "S272_SESSION_LIST_FAILED");
      const retainedEntry = sessionList.sessions.find((entry) => (
        entry.status === "planned" && entry.providerCalls >= 3));
      ensure(retainedEntry, "S272_RETAINED_SESSION_MISSING", {
        sessions: sessionList.sessions.map((entry) => ({
          sessionId: entry.sessionId, status: entry.status,
          providerCalls: entry.providerCalls })) });
      acceptanceSessionId = retainedEntry.sessionId;
      journeyResult = await runPlannedSessionJourney({
        desktop, browser, workspace, screenshots, pageErrors,
        sessionId: acceptanceSessionId, liveMode: false });
    } else {
      // 03 — workspace sessions view (live lane attached)
      await desktop.getByTestId("army-open-roster-planning-top").click();
      await waitForTestId(desktop, "roster-workspace-new-session");
      screenshots.push(await shot(desktop, "03-desktop-workspace-live-ready.png"));
      check("ui.workspace_connected_live", true);

      // 04 — setup WITH the displayed budget-contract tolerance (before any
      // paid call the user sees the exact product-contract tolerance).
      await desktop.getByTestId("roster-workspace-new-session").click();
      await waitForTestId(desktop, "setup-create-session");
      const setupContract = await waitForTestId(
        desktop, "setup-budget-contract");
      await setupContract.scrollIntoViewIfNeeded();
      screenshots.push(await shot(desktop, "04-desktop-setup-budget-contract.png"));
      check("ui.setup_displays_budget_contract_tolerance", true);
      await desktop.getByTestId("setup-create-session").click();
      await waitForTestId(desktop, "session-generate");
      const sessionListBody = requireOk(await api(workspace.origin, "GET",
        "sessions", undefined, { stage: "list_sessions_after_create" }),
        "S272_SESSION_LIST_FAILED");
      const sessionId = sessionListBody.sessions[0].sessionId;
      acceptanceSessionId = sessionId;

      // 05 — generate: real async progress against live Flash
      await desktop.getByTestId("session-generate").click();
      await waitForTestId(desktop, "session-progress");
      screenshots.push(await shot(desktop, "05-desktop-planning-running.png"));
      // Live Flash rounds are slow (initialization/restart plus the paid
      // rounds is measured in minutes); the wait budget reflects that,
      // strategy is never trimmed to accelerate it.
      const planned = await waitForSession(workspace.origin, sessionId,
        (session) => session.status !== "running", 1_200_000,
        "initial_generate");
      ensure(planned.status === "planned",
        "S272_PLANNING_FAILED",
        { stage: "initial_generate", failure: planned.failure });
      check("live.initial_plan_completed_fresh", true, {
        calls: planned.usage?.calls,
        units: planned.usage?.totalUnits,
        runtimeVersion: ROSTER_STRATEGIST_RUNTIME_VERSION,
        outputContractSetHash:
          ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.contractSetHash,
        formalBudgetContractHash:
          ROSTER_FORMAL_BUDGET_CONTRACT_V1.contractHash,
      });
      // A severe-underspend (draft) closure is a typed acceptance failure —
      // never relabelled a success. The detailed check below records the
      // exact acceptance facts before stopping.
      if (planned.plan?.planStatus !== "active") {
        check("live.fresh_generation_rules_legal_budget_met", false, {
          planStatus: planned.plan?.planStatus ?? null,
          budgetAcceptance: planned.plan?.budgetAcceptance ?? null,
          note: "severe-underspend draft closure: not a final formal "
            + "success; bounded re-attempt requires deleting the paid "
            + "attempt lock as explicit re-authorization",
        });
      }

      journeyResult = await runPlannedSessionJourney({
        desktop, browser, workspace, screenshots, pageErrors,
        sessionId, liveMode: true });
    }

    // 17 — honest unavailable state (separate server, no secure lane, 0 calls)
    const offlineServer = await createRosterWorkspaceServerV1({
      fixtureRoot: FIXTURE_ROOT,
      dataDirectory: path.join(BUILD_ROOT, "workspace-data-offline"),
      deliberationFactory: null,
    });
    const offlinePage = await browser.newPage({
      viewport: { width: 1500, height: 1050 }, reducedMotion: "reduce" });
    await offlinePage.goto(`${offlineServer.origin}/army`,
      { waitUntil: "networkidle", timeout: 90_000 });
    await offlinePage.getByTestId("army-open-roster-planning-top").click();
    await waitForTestId(offlinePage, "roster-workspace-unavailable");
    await offlinePage.getByTestId("roster-workspace-new-session").click();
    await offlinePage.getByTestId("setup-create-session").click();
    await offlinePage.getByTestId("session-generate").click();
    const offlineError = await waitForTestId(offlinePage, "roster-workspace-error");
    const offlineErrorText = await offlineError.textContent();
    screenshots.push(await shot(offlinePage, "17-offline-unavailable.png"));
    check("ui.unavailable_state_explicit",
      String(offlineErrorText).includes("ROSTER_WORKSPACE_DELIBERATION_UNAVAILABLE"),
      { offlineErrorText: String(offlineErrorText).slice(0, 120) });
    await offlinePage.close();
    await offlineServer.close();

    // 18 — honest disconnected state (static-only server, no API)
    const staticOnly = await startStaticOnlyServer();
    const disconnectedPage = await browser.newPage({
      viewport: { width: 1500, height: 1050 }, reducedMotion: "reduce" });
    await disconnectedPage.goto(`${staticOnly.origin}/army`,
      { waitUntil: "networkidle", timeout: 90_000 });
    await disconnectedPage.getByTestId("army-open-roster-planning-top").click();
    await waitForTestId(disconnectedPage, "roster-workspace-disconnected");
    screenshots.push(await shot(disconnectedPage, "18-offline-disconnected.png"));
    check("ui.disconnected_state_explicit", true);
    await disconnectedPage.close();
    await staticOnly.close();
    await browser.close();

    // ---- ticket-20 additive mount coexistence (spawned concurrently)
    const ticket20WaitStart = Date.now();
    while (!ticket20Entry && Date.now() - ticket20WaitStart < 300_000) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    ensure(ticket20Entry?.origin, "S272_TICKET20_ENTRY_MISSING",
      { stderr: ticket20Stderr.slice(-300) });
    const fetchJson = async (url, stage) => {
      try {
        const response = await fetch(url,
          { headers: { connection: "close" } });
        return await response.json();
      } catch (error) {
        throw Object.assign(
          new Error(`S272_HTTP_TRANSPORT_FAILURE:${stage}`), {
            code: "S272_HTTP_TRANSPORT_FAILURE",
            http: { stage, method: "GET", route: url,
              transportCode: error?.cause?.code || error?.code || null },
            cause: error,
          });
      }
    };
    const mountedHealth = await fetchJson(
      `${ticket20Entry.origin}${ROSTER_PLANNING_WORKSPACE_API_PREFIX}/health`,
      "ticket20_mount_workspace_health");
    const existingManifest = await fetchJson(
      `${ticket20Entry.origin}/__ticket20/manifest`,
      "ticket20_existing_manifest");
    check("integration.ticket20_additive_mount",
      mountedHealth.ok === true
        && mountedHealth.descriptor?.sourceRoomMutationPossible === false
        && mountedHealth.descriptor?.deliberation?.available === false
        && typeof existingManifest.schemaVersion === "string"
        && existingManifest.roomId === ticket20Entry.roomId,
      { mountOk: mountedHealth.ok,
        deliberationAvailable:
          mountedHealth.descriptor?.deliberation?.available });
    ticket20.kill("SIGTERM");

    // ---- usage/cost accounting
    const totals = receipts.reduce((sum, receipt) => ({
      inputUnits: sum.inputUnits + receipt.usage.inputUnits,
      outputUnits: sum.outputUnits + receipt.usage.outputUnits,
      totalUnits: sum.totalUnits + receipt.usage.totalUnits,
      latencyMs: sum.latencyMs + receipt.latencyMs,
    }), { inputUnits: 0, outputUnits: 0, totalUnits: 0, latencyMs: 0 });
    const pricingReceipts = receipts.map((receipt) => (
      priceStarcraftTmgDeepSeekCurrentUsageV2({
        providerId: receipt.providerId,
        requestedModel: receipt.requestedModel,
        reportedModel: receipt.reportedModel,
        startedAt: receipt.startedAt,
        usage: {
          inputUnits: receipt.usage.inputUnits,
          outputUnits: receipt.usage.outputUnits,
          totalUnits: receipt.usage.totalUnits,
          inputCacheHitUnits: Number(receipt.usage.inputCacheHitUnits || 0),
          inputCacheMissUnits: Number(
            receipt.usage.inputCacheMissUnits ?? receipt.usage.inputUnits),
          reasoningOutputUnits: Number(receipt.usage.reasoningOutputUnits || 0),
        },
      })));
    const totalCostNanoUsd = pricingReceipts.reduce((sum, receipt) => (
      sum + receipt.calculatedCostNanoUsd), 0);
    const totalCostCnyMicros = pricingReceipts.reduce((sum, receipt) => (
      sum + (receipt.calculatedCostCnyMicros
        ?? Math.ceil(receipt.calculatedCostNanoUsd * 8 / 1_000))), 0);
    let retainedEvidence = null;
    if (replayRetained) {
      check("live.zero_new_paid_calls", receipts.length === 0,
        { calls: receipts.length });
      const retainedReceiptsPath =
        path.join(LIVE_BUILD_ROOT, "provider-receipts-redacted.json");
      const retainedReportPath = path.join(LIVE_BUILD_ROOT,
        "s272-roster-budget-comparison-acceptance-report.json");
      const retainedReceipts = JSON.parse(
        await readFile(retainedReceiptsPath, "utf8"));
      const retainedReport = JSON.parse(
        await readFile(retainedReportPath, "utf8"));
      retainedEvidence = {
        origin: "s272_fresh_paid_generation_retained_reused_zero_new_calls",
        acceptanceSessionId,
        sourceDataPreservedReadOnly:
          "build/ticket-27-slice-272-fresh-roster-plan-comparison-v1/live-v1/workspace-data",
        sourceReceiptsFile:
          "build/ticket-27-slice-272-fresh-roster-plan-comparison-v1/live-v1/provider-receipts-redacted.json",
        sourceReceiptsSha256: await sha256File(retainedReceiptsPath),
        sourceReportFile:
          "build/ticket-27-slice-272-fresh-roster-plan-comparison-v1/live-v1/s272-roster-budget-comparison-acceptance-report.json",
        sourceReportStatus: retainedReport.status,
        retainedPhysicalCalls: retainedReceipts.receipts.length,
        retainedTotalUnits: retainedReceipts.receipts.reduce(
          (sum, receipt) => sum + receipt.usage.totalUnits, 0),
        retainedModel:
          retainedReceipts.receipts[0]?.reportedModel ?? null,
        evidenceDistinction:
          "The live-v1 run produced the FRESH paid generation under the "
          + "formal budget contract; this closure run adds 0 paid calls and "
          + "proves the UI over those retained artifacts; no retained "
          + "artifact is relabelled as a new call and no failed run is "
          + "relabelled as passed.",
      };
    } else {
      check("live.call_cap_respected",
        receipts.length >= 3 && receipts.length <= MAX_PHYSICAL_CALLS
          && receipts.every((receipt) => receipt.physicalAttempts === 1
            && receipt.automaticRetries === 0
            && receipt.status >= 200 && receipt.status < 300
            && receipt.reportedModel === providerProfile.model),
        { calls: receipts.length, model: providerProfile.model });
    }

    await workspace.close();

    const reportBody = {
      schemaVersion:
        "starcraft_tmg_s272_roster_budget_comparison_acceptance_report_v1",
      ticket: 27, slice: 272,
      mode: replayRetained
        ? "replay_retained_ui_closure_zero_call" : "live_flash_paid_acceptance",
      status: "passed",
      generatedAt: new Date().toISOString(),
      baseCommit: BASE_COMMIT,
      webExport: exportInfo,
      fixtureRootReadOnly: FIXTURE_ROOT,
      runtimeVersion: ROSTER_STRATEGIST_RUNTIME_VERSION,
      outputContractSetHash:
        ROSTER_STRATEGIST_OUTPUT_CONTRACT_SET_V1.contractSetHash,
      formalBudgetContract: {
        version: ROSTER_FORMAL_BUDGET_CONTRACT_V1.version,
        contractHash: ROSTER_FORMAL_BUDGET_CONTRACT_V1.contractHash,
        mineralUtilizationFloor:
          ROSTER_FORMAL_BUDGET_CONTRACT_V1.mineralUtilizationFloor,
        toleranceDisplayTextZh:
          ROSTER_FORMAL_BUDGET_CONTRACT_V1.toleranceDisplayTextZh,
      },
      checks,
      screenshots: screenshots.map((entry) => ({
        file: `browser-evidence/${entry.name}`,
        sha256: entry.hash,
        explanation: entry.explanation,
      })),
      // ── evidence separation (deliverable 6): fresh Provider calls vs
      // replay vs Rules truth vs Agent advice, with accounting.
      evidenceSeparation: {
        freshProviderCalls: replayRetained ? 0 : receipts.length,
        freshPaidUsage: replayRetained ? null : totals,
        replayedRoundsZeroCall: journeyResult ? true : null,
        rulesTruth: {
          legalityAuthority: "rules_owned_army_builder_port",
          finalAuditResultHash:
            journeyResult?.comparison?.agentArm?.armyAuditResultHash ?? null,
          presetAuditResultHash:
            journeyResult?.comparison?.presetArm?.armyAuditResultHash ?? null,
          candidateVerdicts:
            journeyResult?.candidateStatuses ?? null,
          rulesFailureEvidence:
            journeyResult?.rulesFailureEvidence ?? null,
        },
        agentAdvice: {
          planHash: journeyResult?.planHash ?? null,
          planStatus: journeyResult?.plan?.planStatus ?? null,
          budgetAcceptanceStatus:
            journeyResult?.acceptance?.status ?? null,
          mineralSpent: journeyResult?.acceptance?.mineralSpent ?? null,
          mineralBudget: journeyResult?.acceptance?.mineralBudget ?? null,
          utilizationBasisPoints:
            journeyResult?.acceptance?.utilizationBasisPoints ?? null,
          vespeneSpent: journeyResult?.acceptance?.vespeneSpent ?? null,
          vespeneFormalCap:
            journeyResult?.acceptance?.vespeneFormalCap ?? null,
          publicReasoningPersisted: true,
          hiddenChainOfThoughtRequested: false,
          hiddenChainOfThoughtPersisted: false,
        },
        unresolvedIssues: [],
      },
      comparison: journeyResult?.comparison ?? null,
      // Slice 272 secure failure forensics (hashes only; the byte-exact raw
      // text and full error paths live exclusively in the private 0700/0600
      // forensics directory).
      failureForensics: {
        directory: "forensics-private/ (0700 directory, 0600 files)",
        policy: "failed rounds persist byte-exact credential-scanned raw "
          + "model text plus full untruncated structural error paths; a "
          + "credential-shaped string quarantines the artifact to hashes; "
          + "public evidence carries hashes and summaries only",
        receipts: forensicReceipts.map((receipt) => ({
          forensicHash: receipt.forensicHash,
          receiptHash: receipt.receiptHash,
          fileName: receipt.fileName,
          roundKind: receipt.roundKind,
          roundIndex: receipt.roundIndex,
          failureCode: receipt.failureCode,
          issueCount: receipt.issueCount,
          rawOutputTextSha256: receipt.rawOutputTextSha256,
          rawTextQuarantined: receipt.rawTextQuarantined,
          directoryMode: receipt.directoryMode,
          fileMode: receipt.fileMode,
        })),
      },
      live: replayRetained ? {
        newPhysicalCalls: 0,
        evidenceOrigin: "retained_s272_fresh_paid_session_reused_zero_new_calls",
      } : {
        model: providerProfile.model,
        providerProfileId: providerProfile.providerProfileId,
        providerProfileHash: providerProfile.integrity.hash,
        egressPolicyHash: egressBinding.policyHash,
        workerIsolation: "structured-provider-worker-port-v1",
        endpointDialect: "deepseek_responses_v1",
        structuredOutputCapability: "responses_json_schema",
        schemaSubsetVersion: STARCRAFT_TMG_JSON_SCHEMA_SUBSET_VERSION,
        physicalCalls: receipts.length,
        hardMaximumPhysicalCalls: MAX_PHYSICAL_CALLS,
        automaticRetries: 0,
        usage: totals,
        perCall: receipts.map((receipt) => ({
          receiptHash: receipt.receiptHash,
          status: receipt.status,
          usage: receipt.usage,
          latencyMs: receipt.latencyMs,
        })),
        estimatedCost: {
          snapshotHash: pricingReceipts[0]?.snapshotHash ?? null,
          totalCalculatedCostNanoUsd: totalCostNanoUsd,
          totalCalculatedCostCnyMicros: totalCostCnyMicros,
          note: "provider_pricing_v2_snapshot_estimate_cache_conservative",
        },
        journey: "one_fresh_three_round_plan_under_formal_budget_contract",
        replayResume: "zero_call_retained_reply_reconstruction_plan_hash_match",
      },
      retained: retainedEvidence,
      credentialHygiene: replayRetained ? {
        ingress: "none_replay_retained_mode_no_credential_loaded",
        secureAttachment: false,
        rawCredentialPersisted: false,
        rawPromptPersisted: false,
        rawResponsePersisted: false,
        credentialInArgumentsOrEnvironment: false,
      } : {
        ingress: "macos_login_keychain_via_existing_ingress_function",
        keychainReceiptHash: keychainReceipt.receiptHash,
        secureAttachment: true,
        parentCredentialZeroed,
        detachCalled: "finally_path",
        rawCredentialPersisted: false,
        rawPromptPersisted: false,
        rawResponsePersisted: false,
        credentialInArgumentsOrEnvironment: false,
      },
      roomMutation: {
        workspaceServerHasNoRoomRoutes: true,
        laboratoryMutationZeroProofAsserted: true,
      },
      honestStates: {
        unavailableState: "typed_deliberation_unavailable_503",
        disconnectedState: "explicit_offline_card",
        stubUsedForRealReply: false,
      },
      noMatchPlayed: "pregame_list_construction_only; both arms proven "
        + "consumable by a later match and postgame review; no full-match "
        + "completion claimed",
      trainingTruth: false,
    };
    const report = { ...reportBody,
      reportHash: hashStarcraftTmgContract(reportBody) };
    await writeJson(REPORT_PATH, report);

    // Credential-shaped string scan over report, receipts and evidence names.
    const leakScanTargets = [
      JSON.stringify(report),
      JSON.stringify(receipts),
      screenshots.map((entry) => entry.name).join("\n"),
    ];
    const leakPattern = /sk-[A-Za-z0-9_-]{12,}/u;
    check("security.no_credential_shaped_strings_in_artifacts",
      leakScanTargets.every((target) => !leakPattern.test(target)));

    console.log(replayRetained
      ? `S272 roster budget-comparison closure acceptance passed: `
        + `${checks.length} checks, 0 new physical calls `
        + `(retained fresh evidence: `
        + `${retainedEvidence.retainedPhysicalCalls} calls / `
        + `${retainedEvidence.retainedTotalUnits} units), `
        + `${screenshots.length} screenshots`
      : `S272 roster budget-comparison acceptance passed: `
        + `${checks.length} checks, ${receipts.length} physical calls `
        + `(cap ${MAX_PHYSICAL_CALLS}), ${totals.totalUnits} reported units, `
        + `~¥${(totalCostCnyMicros / 1_000_000).toFixed(6)}, `
        + `${screenshots.length} screenshots, roster `
        + `${journeyResult?.acceptance?.mineralSpent}/`
        + `${journeyResult?.acceptance?.mineralBudget} minerals `
        + `(${journeyResult?.acceptance?.status})`);
  } catch (error) {
    const code = String(error?.code || "S272_ACCEPTANCE_FAILED");
    // Retain the precise operation evidence (stage/method/route/status and
    // the safe nested error/transport/session-failure code) and stop — no
    // blind restart and no automatic paid or ambiguous POST replay.
    const httpEvidence = error?.http ? clone(error.http) : null;
    await writeJson(REPORT_PATH, {
      schemaVersion:
        "starcraft_tmg_s272_roster_budget_comparison_acceptance_report_v1",
      ticket: 27, slice: 272,
      status: "failed",
      failureCode: code,
      failureDetail: String(error?.message || "").slice(0, 300),
      safeStatus: error?.safeStatus ?? null,
      stage: typeof error?.stage === "string" ? error.stage : null,
      nestedSessionFailure: error?.failure ? clone(error.failure) : null,
      http: httpEvidence,
      checks,
      automaticRetries: 0,
      rawCredentialPersisted: false,
      trainingTruth: false,
    }).catch(() => {});
    console.error(code, error?.checkId || "", String(error?.message || "").slice(0, 300));
    // Failure path must not leave the concurrent mount-check child alive.
    try { ticket20.kill("SIGTERM"); } catch { /* already exited */ }
    process.exitCode = 1;
  } finally {
    credentialBytes?.fill(0);
    await browser?.close().catch(() => {});
    // NEVER tear down the credential lane while a paid round may still be in
    // flight: the workspace's asynchronous planning task keeps running inside
    // this process even after a journey failure, so give the active session a
    // bounded chance to settle before detach.
    if (workspace && acceptanceSessionId) {
      const settleDeadline = Date.now() + 240_000;
      for (;;) {
        try {
          const response = await fetch(
            `${workspace.origin}${ROSTER_PLANNING_WORKSPACE_API_PREFIX}`
              + `/sessions/${acceptanceSessionId}`,
            { headers: { connection: "close" } });
          const body = await response.json().catch(() => null);
          if (body?.ok && body.session?.status !== "running") break;
        } catch { /* keep waiting within the bound */ }
        if (Date.now() > settleDeadline) break;
        await new Promise((resolve) => setTimeout(resolve, 2_000));
      }
    }
    await workspace?.close().catch(() => {});
    if (workerPort && attached?.workerRef) {
      await workerPort.detachCredential({
        workerRef: attached.workerRef,
        reason: "ticket-27-s272-acceptance-finished",
      }).then(() => { detached = true; }).catch(() => {});
    }
    await workerPort?.close().catch(() => {});
    // Replay-retained mode never loads a credential; record that explicitly
    // instead of a misleading detached:false.
    await writeJson(path.join(BUILD_ROOT, "credential-detach-status.json"), {
      schemaVersion: "starcraft_tmg_s272_credential_detach_status_v1",
      detached: replayRetained ? "not_applicable_no_credential_attached" : detached,
      recordedAt: new Date().toISOString(),
      trainingTruth: false,
    }).catch(() => {});
  }
}

if (process.argv[1]
  && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
