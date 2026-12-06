// Real B's invalidated delegation must not invalidate a new decision consuming
// corrected facts. Exercise the production constructor and enqueue in memory.
// This transport test does NOT assert B's pending coverage review has passed.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterInvestigationDecisionWorkV1} from '../packages/roster-strategist/roster-workflow-investigation-decision-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),copy=structuredClone,memory=new Map();
let durable=copy(original);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(durable),get,put:async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;},save:async v=>{durable=copy(v);}};
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],boundary:'transport only; coverage approval remains pending'};
try{
  const id='product:strategy-hypothesis:v1:a8d913e6ec452ca2d6d6:purpose:v6:study:method:d84c6d7aa1ebf6ec:strategy-frontier:investigation';
  const investigator=original.work.find(w=>w.id===id);
  assert(original.evidence.find(e=>e.id==='role:'+id).calculationInvalidation);
  const factOwner=original.work.find(w=>w.id===id+':frontier-return:e75f0fada16402b4');
  assert.equal(factOwner.status,'evidence_ready');
  const summaryIds=[factOwner.id];
  assert.equal(createRosterInvestigationDecisionWorkV1({state:original,investigator,summaryIds:[]}),null);
  const job=createRosterInvestigationDecisionWorkV1({state:original,investigator,summaryIds});assert(job);
  let core=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No execution')});
  await core.dispatch({type:'enqueue',work:[job]});const after=await core.inspect();
  assert.equal(after.work.find(w=>w.id===job.id).status,'ready','Historical delegation must not invalidate the returned author');
  assert.equal(job.inputs.investigation.scopeUsage,'historical_reference');
  assert.equal(job.inputs.newFacts0.scopeUsage,undefined,'New facts remain current, not historical');
  assert.equal(job.inputs.investigationReturn.value.planApprovalGranted,false);
  assert.equal(job.inputs.investigationReturn.value.originalQuestionsResolvedByHost,false);
  assert.equal(after.draftRef,original.draftRef);
  for(const row of original.evidence.filter(e=>e.calculationInvalidation))assert.deepEqual(durable.evidence.find(e=>e.id===row.id),row);
  report.checks.push('actual old delegation is history; actual new fact is current; product enqueue ready; no fact/Plan approval');
  assert.equal(createRosterInvestigationDecisionWorkV1({state:durable,investigator,summaryIds}),null);
  report.checks.push('same return is idempotent');
  durable=copy(original);durable.evidence.find(e=>e.id==='role:'+factOwner.id).bindings.plan='wrong-plan';
  core=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No execution')});
  await core.dispatch({type:'enqueue',work:[job]});
  assert.equal((await core.inspect()).work.find(w=>w.id===job.id).status,'superseded');
  report.checks.push('changed Plan on returned facts still blocks the decision');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-investigation-decision-control-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
