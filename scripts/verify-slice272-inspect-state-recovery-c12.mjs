// Remaining integration gate for the actual wrong-scene bug. Do not repeat
// the normalization/executor checks already passed in FuqoUD.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=process.cwd(),dir=root+'/build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),memory=new Map();
let saved=structuredClone(original),saves=0;const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>structuredClone(saved),save:async value=>{saved=structuredClone(value);saves++;},get,
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const report={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const flow=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('No model/tool execution in state-machine gate');}});
  const result=await flow.dispatch({type:'reconcile_calculation_results'});
  assert.equal(result.scheduled.length,2,'one exact inspect and its original author');
  const correction=await get(result.reportRef);assert.equal(correction.recoveryKind,'selected_state_identity');
  const query=saved.work.find(w=>w.id===result.scheduled[0]),author=saved.work.find(w=>w.id===result.scheduled[1]);
  assert.equal(query.status,'ready');assert.equal(author.status,'waiting_dependency');
  const old=saved.work.find(w=>w.resultRef==='9e8b68149a63f421e512a3f62bcc361019d65d5662540017174c3bebf6bcc3da');
  assert.equal(old.status,'superseded');assert(old.calculationInvalidation);
  const goal=saved.work.find(w=>w.id===author.investigationFrontierOf);
  assert.equal(goal.investigationHandoff.decisionId,author.id);
  assert.equal(saved.draftRef,original.draftRef);assert.equal(saved.draftRevision,original.draftRevision);
  for(const id of correction.affectedInterpretationIds){const item=saved.work.find(w=>w.id===id);if(item.role!=='roster_workflow_experiment_planner')assert.equal(item.status,'superseded');}
  const cold=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('No external execution');}});
  const again=await cold.dispatch({type:'reconcile_calculation_results'});assert.equal(again.scheduled.length,0);
  assert.equal(saved.work.filter(w=>result.scheduled.includes(w.id)).length,2);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.checks=['actual core checkpoint retires wrong inspect and derived summary','corrected exact query ready; original author waits and holds correct goal','draft/immutable source unchanged; cold reopen does not duplicate repair'];report.inMemorySaves=saves;
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'/build/slice272-inspect-state-recovery-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
