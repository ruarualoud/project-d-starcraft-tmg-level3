// Ticket 27 / Slice 272 — secure failure-forensics contract (0 Provider
// calls; authorization note: the project owner ruled that only the API key
// is a sensitive credential, so a FAILED round's credential-scanned raw
// model text and its FULL untruncated structural error paths may be
// persisted for next-round adjudication — but only inside a private
// 0700 directory with 0600 files, while public reports carry only hashes,
// summaries and costs).
//
// Contract:
//   - The raw output text is preserved BYTE-EXACT and unmodified. The only
//     exception is the credential tripwire: if the text contains a
//     credential-shaped string (the same `sk-…` pattern the acceptance
//     report scan uses), the text is NOT persisted at all — the artifact is
//     quarantined to hashes plus an explicit flag. The text is never
//     altered, redacted inline or "cleaned".
//   - Validation issues are persisted in FULL (every path/code pair, never
//     truncated to a fixed-length detail string), because the saved
//     fresh-attempt-3 failure was adjudication-blocked by a 300-character
//     detail truncation.
//   - Everything is hashed; the returned receipt is what public evidence
//     may reference. This module never touches Rooms, Rules, Providers or
//     credentials and never weakens legality. trainingTruth: false.

import { createHash } from "node:crypto";
import { chmod, mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import { hashStarcraftTmgContract } from
  "../authoritative-engine/referee-crypto-v1.mjs";

export const ROSTER_STRATEGIST_FAILURE_FORENSICS_SCHEMA =
  "starcraft_tmg_roster_strategist_failure_forensics_v1";
export const ROSTER_STRATEGIST_FAILURE_FORENSICS_RECEIPT_SCHEMA =
  "starcraft_tmg_roster_strategist_failure_forensics_receipt_v1";
export const ROSTER_STRATEGIST_FAILURE_FORENSICS_VERSION = "1.0.0";

// Same tripwire shape as the S272 acceptance artifact scan; the API key is
// the only sensitive credential, and it must never land in an artifact.
const CREDENTIAL_SHAPED_PATTERN = /sk-[A-Za-z0-9_-]{12,}/u;
const HASH_PATTERN = /^[a-f0-9]{64}$/u;

function fail(code, detail = "") {
  throw new Error(detail ? `${code}:${detail}` : code);
}
function object(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function freezeDeep(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freezeDeep(child);
  return Object.freeze(value);
}
function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}
function without(value, keys) {
  return Object.fromEntries(Object.entries(value).filter(([key]) => (
    !keys.includes(key))));
}

// Persists one failed round's forensic artifact. Returns a frozen receipt;
// the artifact file itself lives exclusively under `directory` (created
// 0700, file 0600). Never throws on the credential tripwire — quarantine is
// a recorded outcome, not an error.
export async function writeRosterStrategistFailureForensicsV1(input = {}) {
  const directory = path.resolve(String(input.directory || ""));
  const sessionId = String(input.sessionId || "");
  const roundKind = String(input.roundKind || "");
  const roundIndex = Number(input.roundIndex);
  const failureCode = String(input.failureCode || "");
  const rawOutputText = String(input.rawOutputText ?? "");
  if (!directory || !sessionId || !roundKind || !failureCode
    || !Number.isSafeInteger(roundIndex) || roundIndex < 0) {
    fail("ROSTER_FORENSICS_INPUT_INVALID");
  }
  const issues = Array.isArray(input.validationIssues)
    ? clone(input.validationIssues) : [];
  const quarantined = CREDENTIAL_SHAPED_PATTERN.test(rawOutputText);
  const rawOutputTextSha256 = createHash("sha256")
    .update(rawOutputText, "utf8").digest("hex");
  const body = {
    schema: ROSTER_STRATEGIST_FAILURE_FORENSICS_SCHEMA,
    version: ROSTER_STRATEGIST_FAILURE_FORENSICS_VERSION,
    sessionId,
    roundKind,
    roundIndex,
    failureCode,
    at: new Date().toISOString(),
    // FULL untruncated structural error paths — the adjudication material.
    validationIssues: issues,
    normalizationReceiptHash:
      typeof input.normalizationReceiptHash === "string"
        ? input.normalizationReceiptHash : null,
    rawOutputTextSha256,
    // Byte-exact original text, or null when the credential tripwire fired.
    rawOutputText: quarantined ? null : rawOutputText,
    rawTextQuarantined: quarantined,
    rawTextPolicy: quarantined
      ? "credential_shaped_string_detected_raw_text_not_persisted"
      : "byte_exact_unmodified",
    trainingTruth: false,
  };
  const forensicHash = hashStarcraftTmgContract(body);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  await chmod(directory, 0o700).catch(() => {});
  const fileName = `failure-${sessionId}-round-${roundIndex}-`
    + `${forensicHash.slice(0, 12)}.json`;
  const filePath = path.join(directory, fileName);
  await writeFile(filePath, `${JSON.stringify(body, null, 2)}\n`,
    { encoding: "utf8", mode: 0o600 });
  await chmod(filePath, 0o600).catch(() => {});
  const dirMode = (await stat(directory)).mode & 0o777;
  const fileMode = (await stat(filePath)).mode & 0o777;
  const receiptBody = {
    schema: ROSTER_STRATEGIST_FAILURE_FORENSICS_RECEIPT_SCHEMA,
    version: ROSTER_STRATEGIST_FAILURE_FORENSICS_VERSION,
    forensicHash,
    fileName,
    sessionId,
    roundKind,
    roundIndex,
    failureCode,
    issueCount: issues.length,
    rawOutputTextSha256,
    rawTextQuarantined: quarantined,
    directoryMode: dirMode,
    fileMode,
    trainingTruth: false,
  };
  return freezeDeep({
    ...receiptBody,
    receiptHash: hashStarcraftTmgContract(receiptBody),
    // Internal caller convenience; never part of the hashed receipt.
    filePath,
  });
}

export function verifyRosterStrategistFailureForensicsReceiptV1(value) {
  if (!object(value)
    || value.schema !== ROSTER_STRATEGIST_FAILURE_FORENSICS_RECEIPT_SCHEMA
    || value.version !== ROSTER_STRATEGIST_FAILURE_FORENSICS_VERSION
    || value.receiptHash !== hashStarcraftTmgContract(
      without(value, ["receiptHash", "filePath"]))
    || !HASH_PATTERN.test(String(value.forensicHash || ""))
    || !HASH_PATTERN.test(String(value.rawOutputTextSha256 || ""))
    || typeof value.fileName !== "string" || value.fileName.length < 8
    || !Number.isSafeInteger(value.issueCount) || value.issueCount < 0
    || typeof value.rawTextQuarantined !== "boolean"
    || (value.directoryMode !== undefined && value.directoryMode !== 0o700)
    || (value.fileMode !== undefined && value.fileMode !== 0o600)
    || value.trainingTruth !== false) {
    fail("ROSTER_FORENSICS_RECEIPT_INVALID");
  }
  return true;
}
