// Reproduce B's actual obsolete HP probability remaining a current fact.
// Memory-only checkpoints; original artifacts/Provider replies never changed.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),copy=structuredClone;
const source=original.work.find(w=>w.resultRef==='76eca150cf714c73f62efc91e79b0ee41c2a2411c7abc36b7e61abac0c36556e');
const sourceId='tool:'+source.id,report={providerCalls:0,nativeCalls:0,productionWrites:0};
const memory=new Map(),cache=new Map();let durable=copy(original);
const get=async ref=>{if(memory.has(ref))return copy(memory.get(ref));if(!cache.has(ref))cache.set(ref,JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')));return copy(cache.get(ref));};
const store={load:async()=>copy(durable),get,put:async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;},save:async v=>{durable=copy(v);}};
try{
  const workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No execution allowed')});
  if(process.argv.includes('--reconcile'))report.recovery=await workflow.dispatch({type:'reconcile_calculation_results'});
  const state=await workflow.inspect(),entry=state.evidence.find(e=>e.id===sourceId);
  report.observedValidity=entry.validity;
  assert.equal(entry.validity,'historical','Known obsolete HP result is still current and can support the old retain decision');
  assert.equal(entry.artifactRef,original.evidence.find(e=>e.id===sourceId).artifactRef,'Original receipt rewritten');
  assert.equal(state.draftRef,original.draftRef,'Engineering repair chose a Plan');
  assert.equal(state.draftRevision,original.draftRevision);
  const prior=original.work.at(-1),retained=state.work.find(w=>w.id===prior.id);
  assert.equal(retained.status,'superseded','Old author decision remains applicable');
  assert.deepEqual(retained.operationState,prior.operationState,'Paid calls/counters changed');
  const replacement=state.work.find(w=>w.calculationRecoveryOf===prior.id);
  assert(replacement,'No author reconsideration scheduled');
  assert.equal(replacement.status,'waiting_dependency','Author must wait for real recalculation');
  assert.equal(state.work.find(w=>w.id===prior.investigationFrontierOf).investigationHandoff.decisionId,replacement.id);
  const jobs=state.work.filter(w=>w.calculationRecoveryQuery);
  assert(jobs.length>0&&jobs.every(w=>['probability','threat_exchange'].includes(w.inputs.request.value.operation)));
  report.recalculationJobs=jobs.map(w=>({id:w.id,operation:w.inputs.request.value.operation}));
  const geometry=original.work.filter(w=>w.role==='roster_workflow_tool'&&w.status==='evidence_ready'&&!['probability','threat_exchange'].includes(w.inputs?.request?.value?.operation));
  for(const w of geometry)assert.deepEqual(state.work.find(r=>r.id===w.id).bindings,w.bindings,'Unrelated geometry invalidated');
  const again=await workflow.dispatch({type:'reconcile_calculation_results'});
  assert.equal(again.scheduled.length,0,'Recovery duplicated');
  const cold=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No execution allowed')});
  assert.equal((await cold.inspect()).evidence.find(e=>e.id===sourceId).validity,'historical','Cold load resurrected invalid fact');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-calculation-retraction-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
