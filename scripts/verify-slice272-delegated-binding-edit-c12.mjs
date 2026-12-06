// Saved B compiler refusal: the author knows the right delegated identity but
// the step-only command cannot change the stale order-level binding.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {resolveRosterComparisonBindingV1} from '../packages/roster-strategist/roster-comparison-observation-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const out=await fs.mkdtemp(path.join(root,'build/slice272-delegated-binding-edit-c12-'));
const read=ref=>fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const original=await read('7e2b8369ae3d3085998de66a604e1ccdc24a70e013758d6bd2bd7db1632d968b');
const reply=await read('6077b2a73cfbdebaf1aa1bd72e791ce50f8b9afdd98878183ba258fa4cd50f83');
const state=JSON.parse(await fs.readFile(path.join(source,'workflow.json'),'utf8'));
const assignment=original.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const delegatedComparison=original.promptNodes.find(n=>n.kind==='pending_operation_choice_contract').delegatedComparison;
const args={scope:state.scope,evidenceDirectory:state.evidence.map((e,i)=>({...e,number:i+1})),
  comparisonPurpose:assignment.inputs.comparisonPurpose,delegatedComparison};
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const previous=projectRosterWorkOrderEditCommandV1({request:original,output:reply.output});
  assert.deepEqual(previous.errors,[]);
  assert.throws(()=>resolveRosterComparisonBindingV1({...args,order:previous.output.workOrders[0]}),
    error=>error.code==='ROSTER_COMPARISON_BINDING_INVALID'&&error.detail.reason==='delegated_prerequisite_identity_conflict');
  // Only model output is injected; it is not passed off as a new paid reply.
  const base={...structuredClone(original),responseFormat:structuredClone(original.strategyRepairState.originalResponseFormat),
    promptNodes:original.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};
  const q=prepareRosterWorkOrderEditCommandV1(base);
  assert(q.responseFormat.schema.properties.comparisonBindingEdit,'An explicit delegated binding edit must be expressible');
  const command={...structuredClone(reply.output),stepEdits:null,completionStepId:null,comparisonBindingEdit:'inherit_delegated'};
  const fixed=projectRosterWorkOrderEditCommandV1({request:q,output:command});
  assert.deepEqual(fixed.errors,[]);
  const expected=structuredClone(original.strategyRepairState.failedOrder);expected.experimentScope.comparisonBinding=null;
  assert.deepEqual(fixed.output.workOrders,[expected],'Only the requested Host binding changes, not the scene, purpose, participants or steps');
  const binding=resolveRosterComparisonBindingV1({...args,order:fixed.output.workOrders[0]});
  assert.equal(binding.stage,'prerequisite');assert.equal(binding.arm,'current');
  assert.deepEqual(binding.measurements.map(m=>m.number),[1,2]);
  assert.deepEqual(binding.observationStepIds,[]);assert.equal(binding.sourceApproved,false);
  report.checks.push('saved paid patch reproduces original refusal; explicit injected inheritance compiles through the SAME resolver, no endpoint approval');
  const keep=projectRosterWorkOrderEditCommandV1({request:q,output:{...command,stepEdits:{upsert:[],remove:[]},comparisonBindingEdit:null}});
  assert.deepEqual(keep.output.workOrders,[original.strategyRepairState.failedOrder]);
  const noParent=structuredClone(q);noParent.promptNodes=noParent.promptNodes.filter(n=>n.kind!=='pending_operation_choice_contract');
  assert.equal(projectRosterWorkOrderEditCommandV1({request:noParent,output:command}).errors[0].code,'work_order_edit_delegation_required');
  assert.equal(projectRosterWorkOrderEditCommandV1({request:q,output:{...command,action:'read'}}).errors[0].code,'work_order_edit_mixed_operations');
  const prepared=projectRosterWorkOrderEditCommandV1({request:q,output:{...command,reads:[{evidenceNumber:154,pointer:''}]}});
  assert(prepared.preparation);assert.equal(prepared.preparation.order.experimentScope.comparisonBinding,null);
  assert.deepEqual(prepared.output.workOrders,[]);
  report.checks.push('null preserves; no parent and mixed operation rejected; read+edit only saves unapproved proposal, never submits');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
