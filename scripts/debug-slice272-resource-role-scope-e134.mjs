import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {prepareRosterAtomicReviewRequestV1} from '../packages/roster-strategist/roster-atomic-review-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const source=JSON.parse(await fs.readFile(root+'build/e133-current.json')).workflowDirectory;
const out=await fs.mkdtemp(root+'build/slice272-resource-scope-e134-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const copy=structuredClone,digest=v=>createHash('sha256').update(v).digest('hex');
const baseline=JSON.parse(await fs.readFile(source+'/artifacts/3c85abbc1f35600198cd475f3cc270dcbba81305a3eea701f5688f8a3b18cd70.json'));
const assignment=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const resource=r=>r.promptNodes.find(n=>n.kind==='resource_allocation_decision_contract');
const facts=v=>{const f=copy(v);delete f.instruction;return f;};
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const focused=prepareRosterAtomicReviewRequestV1(baseline);
 assert.equal(resource(focused).adequateBasis,undefined,'Budget role still receives strategic adequacy criteria');
 assert.equal(resource(focused).calibration,undefined,'Budget role still receives strategic calibration');
 assert.ok(!resource(focused).resourceFacts.instruction.includes('Explain the role/synergy and opportunity cost'));
 assert.ok(!assignment(focused).inputs.mechanics.value.resourceAllocation.instruction.includes('Explain the role/synergy and opportunity cost'));
 assert.deepEqual(facts(resource(focused).resourceFacts),facts(resource(baseline).resourceFacts));
 assert.deepEqual(focused.responseFormat,baseline.responseFormat);
 assert.deepEqual(assignment(focused).inputs.review,assignment(baseline).inputs.review);
 for(const dimension of ['declared_choice','opportunity_cost']){
  const input=copy(baseline);assignment(input).inputs.atomicReviewItem.value.checkId='resource_allocation:'+dimension;
  const result=prepareRosterAtomicReviewRequestV1(input);
  assert.deepEqual(resource(result).requiredDimensions,[dimension]);
  assert.equal(Boolean(resource(result).adequateBasis),dimension==='opportunity_cost');
  assert.equal(Boolean(resource(result).calibration),dimension==='opportunity_cost');
  assert.deepEqual(facts(resource(result).resourceFacts),facts(resource(baseline).resourceFacts));
 }
 const purchase=copy(baseline);assignment(purchase).inputs.atomicReviewItem.value.checkId='component_facts:purchase_constraints';
 assert.equal(resource(prepareRosterAtomicReviewRequestV1(purchase)),undefined);
 const parent=copy(baseline);delete assignment(parent).inputs.atomicReviewItem;
 assert.deepEqual(prepareRosterAtomicReviewRequestV1(parent),parent);
 await mark('real-budget-conflict-and-owned-dimensions-facts-schema-preserved');

 const original=await fs.readFile(source+'/workflow.json'),beforeHash=digest(original);
 let state=JSON.parse(original),memory=new Map(),captured=null,stop=false;
 state.events=state.events.filter(e=>e.type==='dispatch');
 const target=state.work.find(w=>w.id==='final-review:r27:component_choices:check:3');
 target.status='ready';target.resultRef=null;
 for(const key of ['operationState','inputRef','attempt','failure','completedAt','startedAt'])delete target[key];
 const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
 const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
  put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e134-resource-role',
  laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
  deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured.roleCommunication.workId,target.id);
 assert.equal(resource(captured).adequateBasis,undefined);
 assert.equal(resource(captured).calibration,undefined);
 assert.deepEqual(resource(captured).requiredDimensions,['budget_facts']);
 assert.deepEqual(facts(resource(captured).resourceFacts),facts(resource(baseline).resourceFacts));
 assert.deepEqual(captured.responseFormat,baseline.responseFormat);
 assert.deepEqual(assignment(captured).inputs.review,assignment(baseline).inputs.review);
 assert.equal(report.providerCalls,0);
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('same-product-budget-request-with-exact-facts-and-original-obligation');

 const coldBytes=gzipSync(JSON.stringify({state,memory:[...memory]}));await fs.writeFile(out+'/cold.json.gz',coldBytes);
 const first=copy(captured),cold=JSON.parse(gunzipSync(coldBytes));state=cold.state;memory=new Map(cold.memory);
 captured=null;stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured.roleCommunication.workId,target.id);
 assert.deepEqual(resource(captured),resource(first));
 assert.deepEqual(captured.responseFormat,first.responseFormat);
 assert.deepEqual(assignment(captured).inputs.review,assignment(first).inputs.review);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),beforeHash);
 assert.equal(report.providerCalls,0);await mark('cold-preserves-scoped-request-original-D-unchanged');
 report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
