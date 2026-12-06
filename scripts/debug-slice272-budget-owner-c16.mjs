// D r5 received the budget facts but the structured author-responsibility
// projection omitted the roster completion action. Preserve model selection.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as readiness from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
import '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-budget-owner-c16-');
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
  const work=state.work.find(w=>w.id==='product:after-teach:r5:subject-v1');
  const call=work.operationState.calls.at(-1);
  assert.equal(call.replyRef,'91945f6dfcda6d5281029233848c270d0390092cf9829b19188cbfae553aca0d');
  const request=JSON.parse(await fs.readFile(dir+'/artifacts/'+call.requestRef+'.json'));
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  const contract=readiness.rosterWorkflowPlanAuthoringContractV1(assignment);
  const budget=contract?.actions.find(a=>a.ownerAction==='complete_requested_roster_and_plan');
  assert.ok(budget,'actual D budget shortfall has no explicit strategic-author completion responsibility');
  assert.deepEqual(budget.budget,{requested:2000,actual:730,shortfall:1270});
  assert.equal(budget.toolProvidesStrategyRanking,false);
  assert.equal(budget.globalOptimalityRequired,false);
  assert.equal(budget.hostSelectsCandidate,false);
  const fixed=structuredClone(assignment);fixed.inputs.wholeDraft.value.rosterEditAuthority='preset_immutable';fixed.inputs.wholeDraft.value.mode='fixed';
  assert.ok(!readiness.rosterWorkflowPlanAuthoringContractV1(fixed)?.actions.some(a=>a.ownerAction==='complete_requested_roster_and_plan'));
  const filled=structuredClone(assignment);filled.inputs.requirements.value.mechanicalBlockers=filled.inputs.requirements.value.mechanicalBlockers.filter(b=>b.code!=='requested_mineral_target_unmet');
  assert.ok(!readiness.rosterWorkflowPlanAuthoringContractV1(filled)?.actions.some(a=>a.ownerAction==='complete_requested_roster_and_plan'));
  assert.equal(readiness.rosterWorkflowPlanAuthoringContractV1({...assignment,role:'roster_workflow_fact_summary'}),null);
  report.checks.push('actual target retained and assigned to author; no chosen units, tool ranking or global-optimality requirement; fixed/full/fact-role cases do not acquire edit authority');
  const recovery=readiness.projectRosterBudgetOwnerRecoveryV1({state,work,request});
  assert.equal(recovery?.repairKind,'budget_author_responsibility');
  assert.equal(recovery.sourceReplyRef,call.replyRef);
  assert.equal(recovery.acceptanceGranted,false);
  const delivered=structuredClone(request);delivered.promptNodes.push({...contract,budgetCompletionVersion:1});
  assert.equal(readiness.projectRosterBudgetOwnerRecoveryV1({state,work,request:delivered}),null);
  assert.equal(readiness.projectRosterBudgetOwnerRecoveryV1({state,work:{...work,operationState:{...work.operationState,pending:{requestRef:'x'}}},request}),null);
  assert.equal(readiness.projectRosterBudgetOwnerRecoveryV1({state:{...state,scope:{...state.scope,army:'changed'}},work,request}),null);
  assert.equal(readiness.projectRosterBudgetOwnerRecoveryV1({state,work:{...work,operationState:{...work.operationState,correction:{errors:[{code:'unrelated'}]}}},request}),null);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('one current-budget/old-contract author correction only; stale, in-flight, unrelated and already-delivered failures excluded; no old answer approval');
  report.status='passed';report.recovery=recovery;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
