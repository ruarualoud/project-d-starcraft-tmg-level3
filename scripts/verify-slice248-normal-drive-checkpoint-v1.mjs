import fs from 'node:fs/promises';import assert from 'node:assert/strict';import * as runtime from '../packages/online-agent-session/completed-drive-progress-v1.mjs';
const out=process.argv[2];const report={status:'running',checks:[],modelCalls:0};
const previous={stateRevision:387,actionCount:387,noProgressCompletions:0};
const raw={status:'paused',appliedActionCount:388,failureAccounting:{findings:[]},pauseReceipts:[{reason:'requested_atomic_action_checkpoint',appliedActionCount:388,stateRevision:388,pausedAt:'2026-11-08T04:23:04.000Z',atomicBoundary:true}]};
const job=result=>({stateRevision:388,actionCount:388,driveJob:{jobId:'slice248-drive-0001',status:'completed',requestedAt:'2026-11-08T04:22:00.000Z',completedAt:'2026-11-08T04:23:05.000Z',result,failure:null}});
try {
 const candidate={...raw,pauseReceipt:raw.pauseReceipts[0]};delete candidate.pauseReceipts;
 assert.equal(runtime.advanceCompletedDriveProgressV1(previous,job(candidate)).halt,undefined,'fresh successful atomic checkpoint must continue');
 const projected=runtime.projectCompletedAgentDriveResultV1(raw);assert.deepEqual(projected,candidate);
 assert.equal(runtime.advanceCompletedDriveProgressV1(previous,job(projected)).halt,undefined);report.checks.push('Host small-result projection preserves current typed receipt; actual runner classifier admits successful next action');
 for(const reason of ['manual_pause','recoverable_failure_budget_exhausted']){const changed=structuredClone(raw);changed.pauseReceipts[0].reason=reason;assert.equal(runtime.advanceCompletedDriveProgressV1(previous,job(runtime.projectCompletedAgentDriveResultV1(changed))).halt.status,'paused');}
 report.checks.push('Same successful progress does not waive manual or recoverable-failure pause');
 const high=structuredClone(raw);high.failureAccounting.findings=[{code:'CURRENT_RULES_ERROR',severity:'High',integrationBlocking:true,occurredAt:'2026-11-08T04:23:03.000Z'}];assert.equal(runtime.advanceCompletedDriveProgressV1(previous,job(runtime.projectCompletedAgentDriveResultV1(high))).halt.status,'blocked');
 const stale=structuredClone(raw);stale.pauseReceipts[0].pausedAt='2026-11-08T04:21:00.000Z';assert.equal(runtime.advanceCompletedDriveProgressV1(previous,job(runtime.projectCompletedAgentDriveResultV1(stale))).halt.status,'paused');
 const noReceipt={...candidate,pauseReceipt:null};assert.equal(runtime.advanceCompletedDriveProgressV1(previous,job(noReceipt)).halt.status,'paused');
 const noProgress=job(projected);assert.equal(runtime.advanceCompletedDriveProgressV1({stateRevision:388,actionCount:388,noProgressCompletions:0},noProgress).halt.status,'paused');
 report.checks.push('High, stale/missing receipt and no progress remain stopped');report.status='passed';
}catch(e){report.status='failed';report.error=e.message;}await fs.writeFile(out,JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);
