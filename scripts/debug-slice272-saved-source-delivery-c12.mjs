// Concrete step68 regression: completed evidence selected by number must not
// depend on a retired producer. Offline scheduler only; no Native or Provider.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-comparison-product-step-c12-TuWd9D');
const original=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const out=await fs.mkdtemp(path.join(root,'build/slice272-saved-source-delivery-c12-'));
const read=async name=>JSON.parse(gunzipSync(await fs.readFile(path.join(source,name+'.json.gz'))));
const state=await read('isolated-checkpoint'),memory=new Map(await read('new-artifacts'));
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(path.join(original,'artifacts',ref+'.json'),'utf8'));
const report={source,event:state.events.at(-1).sequence,providerCalls:0,nativeCalls:0,productionWrites:0,gates:[]};
try{
  const owner=state.work.find(w=>w.id.endsWith('purpose:v3:study'));
  const orders=(await get(owner.resultRef)).value.workOrders;
  const request=await read('step-65-request');
  const comparisonPurpose=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonPurpose;
  const directory=state.evidence.map((e,i)=>({...e,number:i+1}));
  const jobs=orders.flatMap((order,i)=>compileRosterWorkflowExperimentV1({order,scope:owner.bindings,
    namespace:owner.id+':order'+i,evidenceDirectory:directory,comparisonPurpose}));
  const raw=state.evidence[650],view=state.evidence[651];
  assert.deepEqual(jobs[0].inputs.binding0,{source:'evidence',id:raw.id,pointer:'/stateRef'},
    'Saved menu evidence must bind its immutable full receipt, not the retired producer');
  report.gates.push('saved_view_binds_immutable_native_receipt');
  for(const change of ['missing_raw','wrong_rules','unavailable']){
    const altered=structuredClone(directory);
    if(change==='missing_raw')altered.splice(altered.findIndex(e=>e.id===raw.id),1);
    else if(change==='wrong_rules')altered.find(e=>e.id===raw.id).bindings.rules='wrong';
    else altered.find(e=>e.id===raw.id).availability='unavailable';
    assert.throws(()=>compileRosterWorkflowExperimentV1({order:orders[0],scope:owner.bindings,
      namespace:owner.id+':order0',evidenceDirectory:altered,comparisonPurpose}));
    report.gates.push(change+'_rejected');
  }
  const frozen=JSON.stringify(state),oldProducer=state.work.find(w=>'tool:'+w.id===raw.id);
  let copy=structuredClone(state);const store={load:async()=>structuredClone(copy),save:async s=>{copy=structuredClone(s);},get,
    put:async()=>{throw Error('This transport repair must not manufacture artifacts');}};
  await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('No dispatch allowed');}});
  const recovered=jobs.map(j=>copy.work.find(w=>w.id===j.id));
  assert.ok(recovered.every(w=>w.status==='waiting_dependency'||w.status==='ready'));
  assert.ok(recovered.every(w=>createRosterWorkflowGraphV1(copy).isFresh(w.id)));
  assert.ok(recovered.every(w=>!w.resultRef&&!w.attempt));
  assert.deepEqual(copy.work.find(w=>w.id===oldProducer.id),oldProducer);
  assert.deepEqual(copy.evidence,state.evidence);
  assert.equal(copy.work.find(w=>w.id===owner.id).resultRef,owner.resultRef);
  report.gates.push('two_unissued_tasks_recovered','old_producer_and_evidence_unchanged','no_fabricated_execution');
  const count=copy.events.filter(e=>e.type==='saved_native_source_rebound').length;
  assert.equal(count,2);
  await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('No dispatch allowed');}});
  assert.equal(copy.events.filter(e=>e.type==='saved_native_source_rebound').length,count);
  report.gates.push('recovery_idempotent');
  const {projectRosterSavedNativeSourceRepairsV1}=await import('../packages/roster-strategist/roster-saved-native-source-v1.mjs');
  for(const change of ['issued','retired_owner','wrong_source','missing_receipt','changed_args']){
    const altered=structuredClone(state),job=altered.work.find(w=>w.id===jobs[0].id);
    // Remove the second independent positive case so each negative is scoped.
    altered.work=altered.work.filter(w=>w.id!==jobs[1].id);
    if(change==='issued')job.attempt=1;
    if(change==='retired_owner')altered.work.find(w=>w.id===owner.id).status='superseded';
    if(change==='wrong_source')job.bindings.source='wrong';
    if(change==='missing_receipt')altered.evidence=altered.evidence.filter(e=>e.id!==raw.id);
    if(change==='changed_args')job.inputs.request.value.args.seatKey='player2';
    assert.equal((await projectRosterSavedNativeSourceRepairsV1({state:altered,readArtifact:get})).length,0);
    report.gates.push(change+'_not_restored');
  }
  assert.equal(JSON.stringify(state),frozen);
  report.status='passed';report.recovered=recovered.map(w=>({id:w.id,status:w.status,input:w.inputs.binding0}));
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
