// Actual event2486: a corrected query and reviewed answer finished, but the
// source-fix author lost the original held frontier. No production writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterWorkflowFrontierReturnsV1} from '../packages/roster-strategist/roster-workflow-frontier-return-v1.mjs';
import {rosterWorkflowFrontierResponseV1,createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const out=await fs.mkdtemp(path.join(root,'build/slice272-source-fix-parent-return-c12-'));
const originalBytes=await fs.readFile(path.join(base,'workflow.json'));
const original=JSON.parse(originalBytes),memory=new Map();
let state=structuredClone(original);
const read=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,trainingTruth:false};
try{
  assert.equal(original.events.at(-1).sequence,2486,'Use the exact stopped source fixture, not a later run');
  const notification=state.work.find(w=>w.inputs?.implementationCorrection&&w.id===w.inputs.implementationCorrection.value.id);
  const correction=notification.inputs.implementationCorrection.value;
  const frontier=state.work.find(w=>w.id===correction.ownerWorkId);
  const response=state.work.find(w=>w.id===original.events.at(-1).workId);
  const route=rosterWorkflowFrontierResponseV1({state,frontier,response});
  assert.equal(route?.kind,'child_response','Actual source-fix child response must reconnect to its original frontier');
  assert.equal(route.child.investigationFor,notification.id);
  assert(route.facts.length>=2,'Forward actual conclusion and independent source review');
  report.checks.push('actual corrected child answer is routed to the exact original owner');
  for(const field of ['ownerResultRef','sourceResultRef','ownerWorkId','sourceEvidenceId']){
    const bad=structuredClone(state);
    bad.work.find(w=>w.id===notification.id).inputs.implementationCorrection.value[field]='wrong';
    assert.equal(rosterWorkflowFrontierResponseV1({state:bad,frontier:bad.work.find(w=>w.id===frontier.id),response:bad.work.find(w=>w.id===response.id)}),null,field);
  }
  const pending=structuredClone(state);
  pending.work.find(w=>w.id===notification.id).operationState.pending={requestRef:'unknown'};
  assert.equal(rosterWorkflowFrontierResponseV1({state:pending,frontier,response}),null);
  const foreign=structuredClone(state);
  foreign.work.find(w=>w.id===notification.id).bindings.map='different-map';
  assert.equal(rosterWorkflowFrontierResponseV1({state:foreign,frontier,response}),null);
  report.checks.push('wrong source/owner identities, pending call and changed map cannot establish the edge');
  const jobs=await createRosterWorkflowFrontierReturnsV1({state,readArtifact:read});
  const next=jobs.find(w=>w.completedStrategicDecisionId===response.id);
  assert(next,'Product return scheduler must construct the original-owner continuation');
  assert.equal(next.resumesStrategyFrontierOf,frontier.id);
  assert.equal(next.methodContinuationOf,frontier.investigationOwnerId);
  assert(next.inputs.returnedQuestionFact0);
  const store={load:async()=>structuredClone(state),save:async s=>{state=structuredClone(s);},get:read,
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,structuredClone(value));return ref;}};
  const workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('NO_PROVIDER_OR_NATIVE');}});
  await workflow.dispatch({type:'enqueue',work:[next]});
  const after=await workflow.inspect();
  const goal=after.work.find(w=>w.id===next.experimentGoalId);
  assert.equal(goal.investigationHandoff,undefined);
  assert.equal(goal.investigationHandoffHistory.at(-1).completedStrategicDecisionId,response.id);
  assert(createRosterWorkflowGraphV1(after).canRun(next.id),'Owner must be runnable through normal product scheduler');
  assert.equal(after.draftRef,original.draftRef);
  assert.equal(after.acceptanceGranted,false);
  for(const work of original.work)assert.equal(after.work.find(w=>w.id===work.id).resultRef,work.resultRef);
  assert.deepEqual(await fs.readFile(path.join(base,'workflow.json')),originalBytes);
  report.checks.push('actual core enqueue resumes only the original owner, preserves all results and draft, grants no fact/Plan approval');
  report.returnedWorkId=next.id;report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message,detail:error.detail};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
