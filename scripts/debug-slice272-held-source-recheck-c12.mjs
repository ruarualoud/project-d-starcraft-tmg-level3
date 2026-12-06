// Actual A1588: a source-fix recheck is ready, but its already-returned parent
// goal holds ordinary experiments and inadvertently holds the recheck too.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const event=state.events.find(e=>e.sequence===1587),work=state.work.find(w=>w.id===event.replacementReviewId),checks=[];
try{
  assert.equal(work.role,'roster_workflow_final_review');assert.equal(work.status,'ready');
  const graph=createRosterWorkflowGraphV1(state);
  assert.equal(graph.dependenciesReady(work.id),true);assert.equal(graph.isFresh(work.id),true);
  assert.equal(graph.canRun(work.id),true,'Exact Host-authorized source recheck must be schedulable');
  const noReceipt=structuredClone(state);noReceipt.events=noReceipt.events.filter(e=>e!==noReceipt.events.find(x=>x.sequence===1587));
  assert.equal(createRosterWorkflowGraphV1(noReceipt).canRun(work.id),false);
  const tool=structuredClone(state);tool.work.find(w=>w.id===work.id).role='roster_workflow_tool';
  assert.equal(createRosterWorkflowGraphV1(tool).canRun(work.id),false,'No Native tool bypass of a held investigation');
  const unbounded=structuredClone(state);unbounded.work.find(w=>w.id===work.id).controlledRecovery.historyReset=true;
  assert.equal(createRosterWorkflowGraphV1(unbounded).canRun(work.id),false);
  assert.deepEqual(state.work.filter(w=>w.investigationHandoff).map(w=>w.investigationHandoff),
    JSON.parse(bytes).work.filter(w=>w.investigationHandoff).map(w=>w.investigationHandoff));
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'host_authorized_source_review_not_ordinary_held_tools_can_run',pass:true});
}catch(e){checks.push({name:'host_authorized_source_review_not_ordinary_held_tools_can_run',pass:false,message:e.message,code:e.code});}
const out=await fs.mkdtemp(path.resolve('build/slice272-held-source-recheck-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
