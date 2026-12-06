// Actual207 reserves a shared resource for a source-defined Any-phase reaction.
// That is a conditional budget alternative, not a request to execute at "Any".
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {resolveRosterComparisonTradeoffFactsV1} from '../packages/roster-strategist/roster-comparison-owner-choice-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const request=(await read(base+'/request-207.json')).request,reply=await read(base+'/reply-207.json');
const source=request.promptNodes.find(n=>n.kind==='comparison_redesign_contract').choiceSource;
const proposal=reply.output.operation.request;
const out=await fs.mkdtemp(root+'/build/slice272-budget-any-window-c12-');
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,originalWrites:0};
try{
  const result=resolveRosterComparisonTradeoffFactsV1({request:proposal,source});
  assert.equal(result.status,'bound','Any is a valid hypothetical reservation for an Any definition, not a concrete execution phase');
  const life=result.resourceAllocation.opportunities.find(o=>o.definitionId==='ability:2f0e28f182350f575cea366f');
  assert.equal(life.sameDefinitionPhase,true,'Any must not be projected as disjoint from Assault');
  assert.equal(life.actualEligibilityProven,false);assert.equal(result.paymentCompetitionProven,false);
  const illegal=structuredClone(proposal);illegal.tradeoff.opportunities[0].assumedPhase='any';
  assert.ok(resolveRosterComparisonTradeoffFactsV1({request:illegal,source}).errors.some(e=>e.code==='comparison_opportunity_phase_mismatch'));
  const nonsense=structuredClone(proposal);nonsense.tradeoff.opportunities[1].assumedPhase='invented_phase';
  assert.ok(resolveRosterComparisonTradeoffFactsV1({request:nonsense,source}).errors.length);
  const state=await read(base+'/workspace/decision-workflows/native-design-owner-c12/workflow.json');
  const work=state.work.find(w=>w.id.endsWith(':source-owned-resource:v1'));
  const recovery=projectRosterWorkflowSavedSchemaRevalidationV1({state,work,reply,request});
  assert.equal(recovery?.repairKind,'comparison_budget_any_window');assert.equal(recovery.providerReplayed,false);
  assert.equal(recovery.finalApprovalGranted,false);
  report.checks.push('actual207 unchanged budget reference accepted; Any overlaps Assault, no eligibility/payment inference; fixed phase cannot become Any; same mapper permits exact saved reply revalidation only');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
