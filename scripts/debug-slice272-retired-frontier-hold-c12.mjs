// A2002: source-review repair retired a child strategic frontier, but its
// parent hold still advertised that impossible-to-run decision as active.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes),checks=[];
try{
  const goal=state.work.find(w=>w.investigationHandoff&&state.work.find(d=>d.id===w.investigationHandoff.decisionId)?.reviewRepairSupersession);
  assert.ok(goal,'Actual stale hold required');
  const decision=state.work.find(w=>w.id===goal.investigationHandoff.decisionId),proof=decision.reviewRepairSupersession;
  assert.equal(decision.status,'superseded');
  const original=structuredClone(goal),graph=createRosterWorkflowGraphV1(state);
  assert.equal(graph.activeWork().some(w=>w.id===goal.id&&w.status==='awaiting_strategy_resolution'),false,
    'A source-retired strategic frontier is not an active wait');
  assert.equal(graph.isHeld(goal.id),true,'Retired inquiry cannot dispatch new Native work');
  const stillBlocks=mutate=>{const s=structuredClone(state);mutate(s);return createRosterWorkflowGraphV1(s).activeWork()
    .some(w=>w.id===goal.id&&w.status==='awaiting_strategy_resolution');};
  assert.equal(stillBlocks(s=>{s.events=s.events.filter(e=>e.type!=='source_review_repair_returned');}),true);
  assert.equal(stillBlocks(s=>{delete s.work.find(w=>w.id===decision.id).reviewRepairSupersession;}),true);
  assert.equal(stillBlocks(s=>{s.work.find(w=>w.id===decision.id).operationState.pending={requestRef:'injected-unresolved-request'};}),true);
  const pending=structuredClone(state),replacement=pending.work.find(w=>w.id===proof.replacementReviewId);
  replacement.status='ready';replacement.resultRef=null;
  assert.ok(createRosterWorkflowGraphV1(pending).activeWork().some(w=>w.id===replacement.id),'Replacement review remains required');
  assert.deepEqual(goal,original);assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'retired_wait_is_history_but_native_hold_and_replacement_review_remain',pass:true});
}catch(e){checks.push({name:'retired_wait_is_history_but_native_hold_and_replacement_review_remain',pass:false,message:e.message});}
const out=await fs.mkdtemp(path.resolve('build/slice272-retired-frontier-hold-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
