// One owner for the transport outcomes shared by explicit-resume admission
// and verified-Apply issue closure. This is not an automatic retry policy:
// dispatch settlement, credentials, budget and Rules remain separate gates.
export const STARCRAFT_TMG_RECOVERABLE_PROVIDER_FINDING_CODES_V1 = Object.freeze([
  "provider_worker_protocol_rejected",
  "provider_worker_failed",
  "provider_transport_failed",
  "provider_transport_timeout",
  // The Provider supervisor also emits this settled timeout status verbatim.
  // It is recoverable only as an older finding on an explicit later run.
  "timed_out",
  "provider_upstream_failed",
  "LIVE_DECISION_PROVIDER_OUTPUT_TRUNCATED",
]);

// Keep admission and post-Apply closure on the same typed decision outcomes.
// Admission never marks a finding resolved and applies only to an explicit
// later run. New failures and Rules/auth/budget failures remain blocking.
export const STARCRAFT_TMG_RECOVERABLE_DECISION_FINDING_CODES_V1 = Object.freeze([
  "LIVE_DECISION_ACTION_DID_NOT_CONVERGE",
  "LIVE_DECISION_PARAMETERIZED_PROPOSAL_DID_NOT_CONVERGE",
  "LIVE_DECISION_PLANNER_DID_NOT_CONVERGE",
  "LIVE_DECISION_PROVIDER_OUTPUT_INVALID",
  // A previously recorded missing-approval finding may be admitted only on
  // a later explicitly approved resume. A fresh finding still blocks, and
  // verified Apply resolves the old issue through the shared code list.
  "LIVE_DECISION_EXPLICIT_RETRY_REQUIRED",
  "LIVE_DECISION_SEMANTIC_CORRECTION_LIMIT_REACHED",
  "LIVE_DECISION_TERMINAL_TOOL_INVALID",
  ...STARCRAFT_TMG_RECOVERABLE_PROVIDER_FINDING_CODES_V1,
]);
const explicitResumeCodes = new Set(
  STARCRAFT_TMG_RECOVERABLE_DECISION_FINDING_CODES_V1);

export function isStarcraftTmgHistoricalResumeFindingV1(finding, input = {}) {
  return input.allowExistingRetryableFinding === true
    && explicitResumeCodes.has(String(finding?.code))
    && Date.parse(String(finding?.occurredAt || "")) < Date.parse(input.startedAt)
    && !finding?.resolvedAt;
}
