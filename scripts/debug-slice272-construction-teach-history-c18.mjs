import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {rosterProductConstructionTeachInputV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const out=await fs.mkdtemp(root+'build/slice272-construction-teach-history-c18-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
  const teacher=state.work.find(w=>w.id==='product:strategy-hypothesis:v1:a9e68ced256f0f4febec:teach');
  assert.equal(teacher.status,'superseded');
  const task={id:'debug-construction-reference',role:'roster_workflow_strategy_decision',status:'ready',bindings:state.scope,
    inputs:{earlyTeach:rosterProductConstructionTeachInputV1(teacher)}};
  const graph=createRosterWorkflowGraphV1({...state,work:[...state.work,task]});
  assert.equal(graph.isFresh(task.id),true,'completed early Teach must stay readable across Plan-only revision');
  assert.equal(task.inputs.earlyTeach.scopeUsage,'historical_reference');
  assert.equal(rosterProductConstructionTeachInputV1({...teacher,status:'evidence_ready'}).scopeUsage,'current_dependency');
  const wrong={...task,inputs:{earlyTeach:{...task.inputs.earlyTeach,scopeUsage:'current_dependency'}}};
  assert.equal(createRosterWorkflowGraphV1({...state,work:[...state.work,wrong]}).isFresh(task.id),false);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.source=teacher.resultRef;report.originalBindingsPreserved=true;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
