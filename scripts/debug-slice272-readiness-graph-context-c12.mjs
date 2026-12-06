// Actual product readiness strips state down to {work}; a source repair
// decision needs the retained event/identity context, not only work rows.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {assessRosterWorkflowReadinessV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes),checks=[];
try{
  const goal=state.work.find(w=>w.investigationHandoff&&state.work.find(d=>d.id===w.investigationHandoff.decisionId)?.reviewRepairSupersession);
  assert.ok(goal);
  const result=assessRosterWorkflowReadinessV1({state,work:state.work,draft:null,verdict:null});
  assert.equal(result.activeWork.some(w=>w.id===goal.id&&w.status==='awaiting_strategy_resolution'),false);
  assert.ok(result.mechanicalBlockers.some(b=>b.code==='plan_missing'),'Inventory change grants no Plan approval');
  const legacy=assessRosterWorkflowReadinessV1({work:state.work,draft:null,verdict:null});
  assert.ok(legacy.activeWork.some(w=>w.id===goal.id&&w.status==='awaiting_strategy_resolution'),
    'Missing context must stay unresolved without crashing');
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'product_inventory_uses_full_graph_context_and_legacy_input_fails_closed_without_throwing',pass:true});
}catch(e){checks.push({name:'product_inventory_uses_full_graph_context_and_legacy_input_fails_closed_without_throwing',pass:false,message:e.message});}
const out=await fs.mkdtemp(path.resolve('build/slice272-readiness-graph-context-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
