// Actual B deferred its comparison, but a nested stop still blocked budget completion.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {projectRosterComparisonClosureV1} from '../packages/roster-strategist/roster-comparison-closure-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes),copy=structuredClone;
const readArtifact=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const stopped=state.work.find(w=>w.status==='needs_repair'&&w.noProgressHandoffRef);assert(stopped);
  const goal=state.work.find(w=>w.comparisonClosure?.deferredHypothesisRef==='c9441cf2a69628a67169fc24009a9c564ed58ffce4d0212a0acb4b221edeb383');assert(goal);
  const graph=createRosterWorkflowGraphV1(state);
  assert.notEqual(graph.owner(stopped.id).goalId,goal.id,'The regression really is a nested investigation, not a direct child');
  assert.equal(graph.isBlockingFailure(stopped.id),false,'An independently closed parent comparison must settle its nested control stop');
  assert.equal(graph.isActive(stopped.id),false);assert.equal(graph.canRun(stopped.id),false);
  assert(!createRosterWorkflowGraphV1({work:state.work}).activeWork().some(w=>w.id===stopped.id),
    'Final readiness uses the same persisted work graph without a separate event log');
  const memberIds=graph.experimentSubtree(goal.id).map(w=>w.id);assert(memberIds.includes(stopped.id));
  const purpose=state.work.find(w=>w.id===goal.inputs.comparisonPurpose.id.slice(5));
  const cycle={id:purpose.strategyComparisonDesignCycleId,comparisonPurposeWorkId:purpose.id,
    comparisonPurposeResultRef:purpose.resultRef,comparisonExperimentId:goal.id};
  const proof=await projectRosterComparisonClosureV1({state,cycle,readArtifact});
  assert(proof?.memberIds.includes(stopped.id),'The normal closure writer must use the SAME nested membership');
  assert.equal(proof.planApproved,false);assert.equal(proof.nativeQueryAutomaticallyResolved,false);
  report.checks.push('actual B historical nested stop inactive; fresh closure includes same nested subtree; no fact or Plan approval');
  for(const [label,mutate] of [
    ['missing independent closure',s=>{delete s.work.find(w=>w.id===goal.id).comparisonClosure;}],
    ['wrong reviewer result',s=>{s.work.find(w=>w.id===goal.id).comparisonClosure.reviewResultRef='wrong';}],
    ['broken delegation',s=>{delete s.work.find(w=>w.id===graph.owner(stopped.id).goalId).investigationFor;}],
  ]){const bad=copy(state);mutate(bad);assert.equal(createRosterWorkflowGraphV1(bad).isActive(stopped.id),true,label);}
  report.checks.push('absent proof, wrong review, and missing explicit delegation do not settle a stop');
  const sibling=copy(state);sibling.work.push({id:goal.id+':lookalike-only',role:'roster_workflow_tool',status:'needs_repair',failure:{code:'NEW_FAILURE'}});
  assert.equal(createRosterWorkflowGraphV1(sibling).isBlockingFailure(goal.id+':lookalike-only'),true,'No ID-prefix ownership guess');
  const pending=copy(state),active=pending.work.find(w=>w.id===stopped.id);active.status='running';active.operationState.pending={dispatchKey:'still-pending'};
  assert.equal(createRosterWorkflowGraphV1(pending).isActive(active.id),true);
  assert.equal(await projectRosterComparisonClosureV1({state:pending,cycle,readArtifact}),null,'Never retire an unreconciled nested dispatch');
  report.checks.push('unrelated failure still blocks; in-flight nested dispatch stays visible and prevents closure');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.failedHistoryPreserved=true;report.strategyImprovementProven=false;
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-nested-comparison-closure-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
