// Actual product stop after calculation invalidation: ownership is control,
// while obsolete results must remain unusable as facts. No model/Native calls.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=new URL('../',import.meta.url).pathname,dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),memory=new Map(),copy=structuredClone;let durable=copy(original);
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(durable),get,put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;},save:async v=>{durable=copy(v);}};
const report={providerCalls:0,nativeCalls:0,productionWrites:0,restoredOrders:0};
try{
  const core=await createRosterDecisionWorkflowV1({store,execute:async()=>assert.fail('No execution')});
  await core.dispatch({type:'reconcile_calculation_results'});
  const state=await core.inspect(),author=state.work.find(w=>w.calculationRecoveryOf),goal=state.work.find(w=>w.id===author.investigationFrontierOf);
  report.goalStatus=goal.status;
  assert(createRosterWorkflowGraphV1(state).isFresh(goal.id),'Held investigation lost its control owner when numerical evidence was retracted');
  assert.equal(author.status,'waiting_dependency');
  const stale=state.evidence.filter(e=>e.calculationInvalidation);
  assert(stale.length&&stale.every(e=>e.validity==='historical'),'Retraction weakened');
  for(const owner of state.work.filter(w=>w.role==='roster_workflow_experiment_planner'&&w.resultRef)){
    const result=await get(owner.resultRef),orders=result.value.workOrders??[];
    for(const [index,order]of orders.entries()){
      const namespace=owner.id+':order'+index;
      const retained=order.steps.map(step=>state.work.find(w=>w.id===namespace+':'+step.stepId));
      if(!retained.length||retained.some(w=>!w)||!retained.some(w=>w.calculationInvalidation))continue;
      const restored=compileRosterWorkflowExperimentV1({order,scope:owner.preInvalidationBindings??owner.bindings,
        namespace,retainedWork:state.work,evidenceDirectory:state.evidence});
      assert.deepEqual(restored.map(w=>w.id),retained.map(w=>w.id));
      assert(restored.filter(w=>w.calculationInvalidation).every(w=>w.status==='superseded'));
      report.restoredOrders++;
    }
  }
  assert(report.restoredOrders>0,'No actual retained order checked');
  assert.equal(state.draftRef,original.draftRef);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-calculation-owner-c12-');await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
