import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {planShadeParameterExhaustionReplanV1 as plan,applyShadeParameterExhaustionReplanV1 as apply} from '../packages/online-agent-session/shade-parameter-planner-handoff-v1.mjs';
const fixture=JSON.parse(await fs.readFile(new URL('../build/wave4-hosted-agent/stukov-taldarim-dual-authored/watch/shade-planner-handoff-fixture.public.json',import.meta.url),'utf8'));
const recovery=plan(fixture,fixture.authority);assert.ok(recovery);
for(const mutate of [c=>c.authority.stateRevision++,c=>c.status='generating',c=>c.shadeParameterExhaustionReplan={},c=>c.parameterRecoveryHistory.at(-1).totalRounds=2,c=>c.parameterRecoveryHistory.at(-1).feedback.rejectedCoordinate.xMilliInches++,c=>c.attempts[c.attemptKeys.at(-1)].status='provider_call_may_have_started',c=>c.mapQueryPromptRetry.authorization='not_approved',c=>c.queryReceipts[0].status='unknown',c=>c.queryReceipts[0].authority.stateHash='stale',c=>c.plannerResult.publicPlanSummary='{}',c=>c.plannerResult.assessment.currentGoal='new_current_shade_goal']){
  const changed=structuredClone(fixture);mutate(changed);assert.equal(plan(changed,fixture.authority),null);
}
const changed=structuredClone(fixture);apply(changed,recovery,'test');
for(const key of ['parameterRecoveryHistory','attemptKeys','processedAttemptKeys','attempts','queryReceipts','proposalValidationRounds','queryRounds','semanticCorrectionRounds','mapQueryPromptRetry'])assert.deepEqual(changed[key],fixture[key],key);
assert.equal(changed.plannerResult,null);assert.equal(changed.stage,'planning');assert.equal(changed.status,'generating');
assert.equal(changed.shadeParameterExhaustionReplan.additionalInvalidProposalAllowance,0);
assert.deepEqual(changed.failedPlannerResults.at(-1).plannerResult,fixture.plannerResult);
assert.deepEqual(changed.providerContinuationMessages.slice(0,-1),fixture.providerContinuationMessages);
assert.equal(plan(changed,fixture.authority),null);assert.throws(()=>apply(changed,recovery,'again'));
console.log(JSON.stringify({stage:'shade_planner_handoff_passed',source:'actual_r13_sanitized_failure_record',rejections:11,historyAndFeeLedgerPreserved:true,invalidProposalAllowance:0}));
