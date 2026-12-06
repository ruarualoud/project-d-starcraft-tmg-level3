// Actual A repair-child repeated inspection: routing must use the shared
// ownership graph, not require experimentGoalId on every descendant.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map();
let durable=copy(original);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(durable),get,put:async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;},save:async v=>{durable=copy(v);}};
const make=()=>createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No model execution')});
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const work=original.work.find(w=>w.status==='needs_repair'&&w.operationState?.noProgressStop?.reason==='repeated_inspection_only_batch');
  const owner=original.work.find(w=>w.id===work.experimentOwnerId),relation=createRosterWorkflowGraphV1(original).owner(owner.id);
  assert.equal(owner.experimentGoalId,undefined,'This fixture must exercise the real nested repair child');
  const command={type:'handoff_repeated_inspection',workId:work.id,expectedOwnerResultRef:owner.resultRef,
    engineeringChangeId:'v991-explicit-no-progress-owner-return',reason:'Return the actual stopped nested repair through its original ownership graph'};
  let core=await make();const returned=await core.dispatch(command),state=await core.inspect();
  const next=state.work.find(w=>w.id===returned.decisionId),graph=createRosterWorkflowGraphV1(state);
  assert.equal(next.investigationFrontierOf,relation.goalId);assert.equal(next.investigationOwnerId,owner.id);
  assert.equal(graph.canRun(next.id),true);assert.equal(graph.canRun(work.id),false);
  assert.deepEqual(durable.work.find(w=>w.id===owner.id),owner);
  assert.equal(next.inputs.noProgressBoundary.value.factsApproved,false);assert.equal(state.draftRef,original.draftRef);
  assert.equal(next.inputs.originalObservation.id,'tool:'+work.operationState.noProgressStop.originalWorkId);
  report.checks.push('real nested repair returns once to strategy; original owner, observations and Plan preserved');
  const saved=hash(durable);core=await make();assert.equal((await core.dispatch(command)).alreadyHeld,true);assert.equal(hash(durable),saved);
  report.checks.push('cold recovery is idempotent');
  durable=copy(original);core=await make();await assert.rejects(()=>core.dispatch({...command,expectedOwnerResultRef:'wrong'}),e=>e.code==='ROSTER_WORKFLOW_NO_PROGRESS_HANDOFF_INVALID');
  report.checks.push('wrong owner result rejected');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-nested-no-progress-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
