import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {prepareRosterAtomicReviewRequestV1} from '../packages/roster-strategist/roster-atomic-review-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e140-current.json'));
const source=nav.workflowDirectory,out=await fs.mkdtemp(root+'build/slice272-domain-resource-e142-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,
  fixture:'Read-only actual D r29 snapshot; isolated same Product Run. No injected model judgment or strategy proof.'};
const digest=v=>createHash('sha256').update(v).digest('hex');
const baseline=JSON.parse(await fs.readFile(source+'/artifacts/e06c735756ca2c46227fa1fa5d1ab4ad382134e5929335e7a499ccc0b8464beb.json'));
const assignment=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const resource=r=>assignment(r).inputs.mechanics.value.resourceAllocation;
const quantities=v=>{const f=copy(v);delete f.instruction;return f;};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
  const focused=prepareRosterAtomicReviewRequestV1(baseline);
  assert.ok(!resource(focused).instruction.includes('Explain the role/synergy and opportunity cost'),
    'Actual scoring request still assigns resource strategy to the scoring reviewer');
  assert.deepEqual(quantities(resource(focused)),quantities(resource(baseline)));
  assert.deepEqual(focused.responseFormat,baseline.responseFormat);
  assert.deepEqual(assignment(focused).inputs.review,assignment(baseline).inputs.review);
  for(const domainId of ['scoring_and_timing','map_and_arrival','combat_and_losses','opponent_and_counters','plan_continuity']){
    const sample=copy(baseline);assignment(sample).inputs.reviewScope.value.domainId=domainId;
    sample.promptNodes.push({kind:'resource_allocation_decision_contract',instruction:'Unrelated gas strategy assignment'});
    const result=prepareRosterAtomicReviewRequestV1(sample);
    assert.ok(!result.promptNodes.some(n=>n.kind==='resource_allocation_decision_contract'));
    assert.deepEqual(quantities(resource(result)),quantities(resource(baseline)));
  }
  for(const change of [r=>{r.roundKind='roster_workflow_strategy_decision';},
    r=>{assignment(r).role='roster_workflow_strategy_decision';},
    r=>{assignment(r).inputs.atomicReviewAggregate={value:{version:1}};},
    r=>{assignment(r).inputs.reviewScope.value.domainId='component_choices';}]){
    const unrelated=copy(baseline);change(unrelated);
    assert.deepEqual(prepareRosterAtomicReviewRequestV1(unrelated),unrelated);
  }
  await mark('actual-scope-conflict-five-domains-and-non-review-boundaries-exact-facts-kept');
  let state=JSON.parse(await fs.readFile(source+'/workflow.json')),memory=new Map(),captured=null,stop=false;
  const originalDraftRef=state.draftRef,originalDraftBytes=await fs.readFile(source+'/artifacts/'+state.draftRef+'.json');
  state.events=state.events.filter(e=>e.type==='dispatch');
  const target=state.work.find(w=>w.id==='final-review:r29:scoring_and_timing');
  // Reconstruct only this saved source-return boundary in the isolated fixture.
  // Original production may continue independently; its state is never written.
  const savedWork=copy(target);
  target.status='needs_model_choice';target.resultRef='3c3f97a237641367ca324ebeb23099f8c258975403f5b298166fc3f345a6a921';
  const firstCall=target.operationState.calls[0];
  target.operationState.calls=[firstCall];target.operationState.turn=1;
  target.operationState.pending=null;target.operationState.correction=null;
  target.operationState.consecutiveCorrections=0;target.failure=null;
  const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
  const store={load:async()=>copy(state),save:async s=>{state=copy(s)},get,
    put:async value=>{const ref=digest(JSON.stringify(value));memory.set(ref,copy(value));return ref;}};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e142-domain-resource',
    laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
    shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
    deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No real Provider in engineering');}}});
  let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
  assert.equal(captured?.roleCommunication.workId,target.id);
  assert.ok(!resource(captured).instruction.includes('Explain the role/synergy and opportunity cost'));
  assert.deepEqual(quantities(resource(captured)),quantities(resource(baseline)));
  assert.deepEqual(captured.responseFormat,baseline.responseFormat);
  assert.deepEqual(assignment(captured).inputs.review,assignment(baseline).inputs.review);
  for(const [key,value]of Object.entries(assignment(baseline).inputs))if(/^claim\d+$/.test(key))
    assert.deepEqual(assignment(captured).inputs[key].value,value.value);
  assert.deepEqual(state.work.find(x=>x.id===target.id).operationState.calls,[firstCall]);
  assert.equal(state.draftRef,originalDraftRef);
  await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
  await mark('same-product-source-return-keeps-original-claims-facts-output-and-paid-call');
  const coldBytes=gzipSync(JSON.stringify({state,memory:[...memory]}));await fs.writeFile(out+'/cold.json.gz',coldBytes);
  const first=copy(captured),cold=JSON.parse(gunzipSync(coldBytes));state=cold.state;memory=new Map(cold.memory);
  stop=false;captured=null;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
  assert.equal(captured?.roleCommunication.workId,target.id);
  assert.deepEqual(resource(captured),resource(first));
  assert.deepEqual(captured.responseFormat,first.responseFormat);
  assert.deepEqual(captured.promptNodes.find(n=>n.kind==='exact_read_results'),first.promptNodes.find(n=>n.kind==='exact_read_results'));
  assert.deepEqual(await fs.readFile(source+'/artifacts/'+originalDraftRef+'.json'),originalDraftBytes);
  assert.equal(state.draftRef,originalDraftRef);assert.equal(report.providerCalls,0);
  report.sourceCallsAtSnapshot=savedWork.operationState.calls.length;
  await mark('cold-same-role-read-values-and-immutable-source-draft');report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
