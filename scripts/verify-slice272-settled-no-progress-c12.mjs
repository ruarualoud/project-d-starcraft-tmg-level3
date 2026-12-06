// Actual A completed its child inquiry and author decision, but the retained
// repeated-inspection stop blocks its already validated parent return.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const file=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0/workflow.json';
const bytes=await fs.readFile(file,'utf8'),state=JSON.parse(bytes),copy=structuredClone;
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const stopped=state.work.find(w=>w.noProgressHandoffRef&&w.status==='needs_repair');assert(stopped);
  const graph=createRosterWorkflowGraphV1(state),goal=state.work.find(w=>w.id===graph.owner(stopped.id).goalId);
  const returned=goal.investigationHandoffHistory.find(h=>h.reportRef===stopped.noProgressHandoffRef);assert(returned);
  assert.equal(graph.isBlockingFailure(stopped.id),false,'The actual completed child return must settle the old control stop');
  assert(!graph.activeWork().some(w=>w.id===stopped.id),'The retained failure is history, not active work');
  assert.equal(graph.canRun(returned.returnedByWorkId),true);
  report.checks.push('actual child inquiry and author settled old stop; parent return is runnable; failure remains preserved');
  for(const [label,mutate] of [
    ['missing return',s=>s.work.splice(s.work.findIndex(w=>w.id===returned.returnedByWorkId),1)],
    ['wrong report',s=>{s.work.find(w=>w.id===goal.id).investigationHandoffHistory[0].reportRef='wrong';}],
    ['wrong author edge',s=>{s.work.find(w=>w.id===returned.returnedByWorkId).completedStrategicDecisionId='wrong';}],
  ]){const bad=copy(state);mutate(bad);assert.equal(createRosterWorkflowGraphV1(bad).isBlockingFailure(stopped.id),true,label);}
  report.checks.push('missing return, wrong report and wrong author edge do not settle a stop');
  const nextFailure=copy(state),next=nextFailure.work.find(w=>w.id===returned.returnedByWorkId);
  next.status='needs_repair';next.failure={code:'CONCRETE_NEW_FAILURE'};
  assert.equal(createRosterWorkflowGraphV1(nextFailure).isBlockingFailure(next.id),true);
  report.checks.push('a new downstream failure still blocks independently');
  assert.equal(await fs.readFile(file,'utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-settled-no-progress-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
