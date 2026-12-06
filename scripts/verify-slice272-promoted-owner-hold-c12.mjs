// Actual current fact->strategy producer binds Plan; hold incorrectly compares
// that owner scope to the fact-only scope for whole-object equality.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes);
const decision=original.work.find(w=>w.id.endsWith('method:6e1160a33ddd6b64:source-revision:strategy-frontier'));
const goal=original.work.find(w=>w.id===decision.investigationFrontierOf);
const out=await fs.mkdtemp(root+'/build/slice272-promoted-owner-hold-c12-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
async function fixture(mutate=()=>{}){
  let saved=copy(original);mutate(saved);const memory=new Map();
  const store={load:async()=>copy(saved),save:async s=>{saved=copy(s);},
    get:async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')),
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
  const workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('NO_EXECUTION');}});
  return {workflow,store};
}
const command={type:'hold_experiment_for_strategy',goalId:goal.id,decisionId:decision.id,reason:'Use actual fact-only goal and current Plan-bound strategic owner.'};
try{
  assert.equal(goal.bindings.plan,undefined);assert.equal(decision.bindings.plan,original.scope.plan);
  const f=await fixture(),held=await f.workflow.dispatch(command);
  assert.equal(held.planApproved,false);
  const after=await f.workflow.inspect();
  assert.equal(after.work.find(w=>w.id===goal.id).investigationHandoff.decisionId,decision.id);
  assert.equal(after.draftRef,original.draftRef);
  assert.deepEqual(after.work.find(w=>w.id===decision.id).inputs,decision.inputs);
  assert.equal((await f.workflow.dispatch(command)).alreadyHeld,true);
  const cold=await createRosterDecisionWorkflowV1({store:f.store,execute:async()=>{throw Error('NO_EXECUTION');}});
  assert.equal((await cold.dispatch(command)).alreadyHeld,true);
  report.checks.push('actual promoted owner holds fact-only goal, preserves draft/inputs and resumes idempotently');
  for(const mutate of [
    s=>s.work.find(w=>w.id===decision.id).bindings.plan='other',
    s=>s.work.find(w=>w.id===decision.id).bindings.map='other',
    s=>delete s.work.find(w=>w.id===decision.id).inputs.wholeDraft,
    s=>s.work.find(w=>w.id===decision.id).inputs.wholeDraft.value.revision++,
    s=>s.work.find(w=>w.id===decision.id).inputs.wholeDraft.value.plan.planHash='other',
    s=>s.work.find(w=>w.id===decision.id).investigationFrontierOf='other',
  ]){
    const bad=await fixture(mutate);
    await assert.rejects(bad.workflow.dispatch(command),{code:'ROSTER_WORKFLOW_INVESTIGATION_HANDOFF_INVALID'});
  }
  const busy=await fixture(s=>{const child=s.work.find(w=>w.id.startsWith(goal.id+':')&&w.role==='roster_workflow_tool');child.operationState={pending:{contextHash:'pending'}};});
  await assert.rejects(busy.workflow.dispatch(command),{code:'ROSTER_WORKFLOW_GOAL_HAS_UNRECONCILED_DISPATCH'});
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('stale/missing Plan, changed facts, wrong owner and in-flight dispatch remain rejected; original unchanged');
  report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
