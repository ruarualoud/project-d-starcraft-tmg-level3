// Actual A reply followed a retain/unresolved sentence contradicted by the
// simultaneous progress contract. Verify one scoped control policy, not tactics.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import * as progress from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const get=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const request=await get('1f582f354db8958c783295a06cb412874e703dc29f0db5717bf2ca18caae114b');
const reply=await get('e2a535206793998c3f19dc543cfe2899b57ea1cec6ec12aff5b30655ccace8c1');
const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const output=projectRosterStrategyRepairOutputV1({request,output:reply.output}).output;
const contract=progress.rosterStrategyProgressContractV1(assignment),errors=progress.rosterStrategyProgressErrorsV1({contract,decision:output.decisions[0]});
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  assert(errors.some(e=>e.code==='strategy_required_work_has_no_next_step'));
  const instruction=progress.rosterInvestigationDispatchContractV1?.().instruction
    ??request.promptNodes.find(n=>n.kind==='investigation_dispatch_contract').instruction;
  assert(!instruction.includes('retain or a genuine revise returns the unresolved obligations without dispatching them'),
    'The actual dispatch prompt must not promise the exact return that the shared progress validator rejects');
  assert.equal(progress.rosterInvestigationDispatchContractV1().pendingAssignedWorkRequiresNextStep,true);
  const decided=structuredClone(output.decisions[0]);decided.dataQuestions=decided.dataQuestions.map(q=>['author_decision','necessary_fact'].includes(q.classification)?{...q,classification:'optional_probe'}:q);
  assert.deepEqual(progress.rosterStrategyProgressErrorsV1({contract,decision:decided}),[],'optional hypotheses do not require endless investigation');
  const local={...contract,assignedQuestions:['a different local question']};
  assert.deepEqual(progress.rosterStrategyProgressErrorsV1({contract:local,decision:output.decisions[0]}),[],'unrelated parent ledger is not a local blocker');
  const work={id:assignment.workId,role:assignment.role,status:'needs_repair',failure:{code:'ROSTER_WORKFLOW_ROLE_CORRECTION_NOT_CONVERGED',dispatchOutcome:'completed_invalid'},
    operationState:{correction:{errors,originalReplyRef:'e2a535206793998c3f19dc543cfe2899b57ea1cec6ec12aff5b30655ccace8c1'}}};
  const grant=projectRosterWorkflowFeedbackRecoveryV1({work,reply,request});assert(grant);
  assert.equal(grant.feedbackVersion,'c12-investigation-progress-v4');assert.equal(grant.finalApprovalGranted,false);
  const current=structuredClone(request);Object.assign(current.promptNodes.find(n=>n.kind==='investigation_dispatch_contract'),progress.rosterInvestigationDispatchContractV1());
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply,request:current}),null,'current policy never renews the source-fix grant');
  report.checks.push('actual contradictory sentence removed; assigned required work, optional hypotheses and unrelated parent obligations remain distinct','one old-prompt correction only; no approval or new-policy renewal');
  report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-investigation-progress-contract-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
