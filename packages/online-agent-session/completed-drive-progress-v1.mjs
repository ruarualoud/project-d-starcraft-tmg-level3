// Preserve only the current pause boundary, not the full historical receipt list.
// Both Web job status and the outer driver consume this same typed projection.
export function hasInitializedRoundCheckpointV1(manifest, requestedRound) {
  if (requestedRound === null || requestedRound === undefined
    || Number(manifest?.state?.round || 0) < requestedRound
    || manifest?.state?.phase !== "movement") return false;
  const transition = manifest?.recentAcceptedTransitions?.at(-1);
  const action = transition?.action ?? transition?.receipt?.action;
  return action?.actionType === "choose_first_actor";
}

export function projectCompletedAgentDriveResultV1(result) {
  return {
    status: result.status,
    appliedActionCount: result.appliedActionCount,
    failureAccounting: result.failureAccounting,
    pauseReceipt: result.status === "paused"
      ? structuredClone(result.pauseReceipts?.at(-1) || null) : null,
  };
}

// Observe completed jobs only: a long-running model/tool call is not a stall.
// Unknown stalls retain the bounded stop. A known, fresh DNS transport pause
// is not an engine stall and must wait before the next same-state submission.
function isFreshDnsPause(current) {
  const job = current.driveJob;
  const requestedAt = Date.parse(job?.requestedAt || "");
  const completedAt = Date.parse(job?.completedAt || "");
  if (job?.status !== "completed" || job.result?.status !== "paused"
    || job.failure || !Number.isFinite(requestedAt)
    || !Number.isFinite(completedAt) || completedAt < requestedAt) return false;
  const findings = job.result?.failureAccounting?.findings;
  if (!Array.isArray(findings)) return false;
  // Accounting contains old jobs too. Never let an old network finding waive
  // a new deadlock, Rules, credentials, or an unknown outcome.
  const fresh = findings.filter((finding) => {
    const at = Date.parse(finding.occurredAt || "");
    return Number.isFinite(at) && at >= requestedAt && at <= completedAt;
  });
  return fresh.some((finding) => finding.code === "provider_dns_resolution_failed")
    && fresh.every((finding) => finding.stateRevision === current.stateRevision
      && finding.integrationBlocking === false
      && finding.severity !== "High" && finding.severity !== "Critical"
      && ["provider_dns_resolution_failed", "A2A_NO_PROGRESS_AT_CURRENT_STATE"]
        .includes(finding.code));
}

// A completed drive may intentionally pause after zero or several actions.
// Its typed outcome owns continuation; old accounting must not turn a current
// pause into a retry or waive a new High.
function completedDriveHalt(current, progressed) {
  const job = current.driveJob;
  if (job?.status !== "completed" || job.result?.status !== "paused") return null;
  const from = Date.parse(job.requestedAt || "");
  const to = Date.parse(job.completedAt || "");
  const fresh = (job.result.failureAccounting?.findings || []).filter(finding => {
    const at = Date.parse(finding.occurredAt || "");
    return Number.isFinite(from) && Number.isFinite(to)
      && Number.isFinite(at) && at >= from && at <= to;
  });
  const blocking = Boolean(job.failure) || fresh.some(finding =>
    finding.integrationBlocking === true
    || ["High", "Critical"].includes(finding.severity));
  const pause = job.result.pauseReceipt;
  const pausedAt = Date.parse(pause?.pausedAt || "");
  const normalBatchBoundary = progressed && !blocking && fresh.length === 0
    && pause?.atomicBoundary === true
    && ["requested_atomic_action_checkpoint", "run_action_batch_complete"]
      .includes(pause.reason)
    && Number.isFinite(from) && Number.isFinite(to)
    && Number.isFinite(pausedAt) && pausedAt >= from && pausedAt <= to
    && pause.stateRevision === current.stateRevision
    && pause.appliedActionCount === current.actionCount
    && pause.appliedActionCount === job.result.appliedActionCount;
  if (normalBatchBoundary) return null;
  return { status: blocking ? "blocked" : "paused", jobId: job.jobId || null,
    codes: [...new Set(fresh.map(finding => finding.code).filter(Boolean))],
    reason: "drive_reported_pause", automaticRetryAuthorized: false };
}

export function advanceCompletedDriveProgressV1(previous, current) {
  const progressed = current.stateRevision > previous.stateRevision
    || current.actionCount > previous.actionCount;
  if (!progressed && isFreshDnsPause(current)) {
    const transportFailureCompletions = Number(
      previous.transportFailureCompletions || 0) + 1;
    return { stateRevision: current.stateRevision, actionCount: current.actionCount,
      noProgressCompletions: previous.noProgressCompletions,
      transportFailureCompletions,
      retryAfterMs: Math.min(60_000,
        5_000 * 2 ** Math.min(transportFailureCompletions - 1, 4)) };
  }
  const halt = completedDriveHalt(current, progressed);
  if (halt) return { stateRevision: current.stateRevision, actionCount: current.actionCount,
    noProgressCompletions: progressed ? 0 : previous.noProgressCompletions,
    transportFailureCompletions: 0, retryAfterMs: 0, halt };
  const noProgressCompletions = progressed ? 0
    : previous.noProgressCompletions + 1;
  if (noProgressCompletions >= 3) {
    const code = "SLICE248_COMPLETED_DRIVES_WITHOUT_PROGRESS";
    throw Object.assign(new Error(code), { code, severity: "High",
      stateRevision: current.stateRevision, noProgressCompletions,
      automaticRetryAuthorized: false });
  }
  return { stateRevision: current.stateRevision, actionCount: current.actionCount,
    noProgressCompletions, transportFailureCompletions: 0, retryAfterMs: 0 };
}
