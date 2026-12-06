// Actual96 correctly described the missing binding, but no command could set it.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1}
  from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const qpath=base+'/request-96.json',rpath=base+'/reply-96.json';
const qb=await fs.readFile(qpath,'utf8'),rb=await fs.readFile(rpath,'utf8');
const q=JSON.parse(qb).request,reply=JSON.parse(rb).output;
const workflow=base+'/workspace/decision-workflows/native-design-owner-c12/workflow.json';
const before=await fs.readFile(workflow,'utf8');
const raw={...q,responseFormat:q.strategyRepairState.originalResponseFormat,
  promptNodes:q.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};delete raw.strategyRepairState;
const out=await fs.mkdtemp(root+'/build/slice272-assigned-comparison-edit-c12-');
const report={status:'running',actualRequest:96,providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
try{
  const request=prepareRosterWorkOrderEditCommandV1(raw);
  assert.ok(request.responseFormat.schema.properties.comparisonAssignmentEdit,
    'A missing assigned comparison must be explicitly bindable through the actual edit interface');
  const edit={arm:'shared',stage:'prerequisite',measurementNumbers:[1],observationStepIds:[]};
  const corrected={...reply,stepEdits:null,comparisonAssignmentEdit:edit};
  const projected=projectRosterWorkOrderEditCommandV1({request,output:corrected});
  assert.deepEqual(projected.errors,[]);
  const prior=q.strategyRepairState.failedOrder,order=projected.output.workOrders[0];
  assert.deepEqual(order.experimentScope.comparisonBinding,{purposeEvidenceNumber:829,...edit});
  const unchanged=structuredClone(order);unchanged.experimentScope.comparisonBinding=prior.experimentScope.comparisonBinding;
  assert.deepEqual(unchanged,prior);assert.equal(projected.projection.at(-1).nativeExecuted,false);
  report.checks.push('actual96 missing binding now expressible; source purpose fixed, explicit local role/stage, all method steps and assumptions unchanged');
  for(const output of [
    {...corrected,comparisonAssignmentEdit:{...edit,purposeEvidenceNumber:999}},
    {...corrected,comparisonAssignmentEdit:{...edit,observationStepIds:['not-a-step']}},
    {...corrected,comparisonAssignmentEdit:{...edit,measurementNumbers:[0]}},
    {...corrected,comparisonAssignmentEdit:{...edit,measurementNumbers:[1,1]}},
    {...corrected,action:'read'},
  ])assert.ok(projectRosterWorkOrderEditCommandV1({request,output}).errors.length);
  const noSource=structuredClone(raw);
  noSource.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task.value.error.detail.purposeEvidenceNumber=null;
  assert.equal(prepareRosterWorkOrderEditCommandV1(noSource).responseFormat.schema.properties.comparisonAssignmentEdit,undefined);
  const alreadyBound=structuredClone(raw);
  alreadyBound.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task.value.failedOrder.experimentScope.comparisonBinding={purposeEvidenceNumber:829,...edit};
  assert.equal(prepareRosterWorkOrderEditCommandV1(alreadyBound).responseFormat.schema.properties.comparisonAssignmentEdit,undefined);
  const prepared=projectRosterWorkOrderEditCommandV1({request,output:{...corrected,reads:[{evidenceNumber:829,pointer:''}]}});
  assert.deepEqual(prepared.errors,[]);assert.equal(prepared.output.workOrders.length,0);
  assert.equal(prepared.preparation.approved,false);assert.deepEqual(prepared.preparation.order,order);
  const confirmRequest=prepareRosterWorkOrderEditCommandV1({...raw,promptNodes:[...raw.promptNodes,{kind:'work_order_edit_preparation',...prepared.preparation}]});
  const confirmation={...reply,action:'confirm',stepEdits:null,comparisonStageEdit:null};
  const confirmed=projectRosterWorkOrderEditCommandV1({request:confirmRequest,output:confirmation});
  assert.deepEqual(confirmed.errors,[]);assert.deepEqual(confirmed.output.workOrders[0],order);
  assert.equal(await fs.readFile(qpath,'utf8'),qb);assert.equal(await fs.readFile(rpath,'utf8'),rb);
  assert.equal(await fs.readFile(workflow,'utf8'),before);
  report.checks.push('identity override, invalid references, duplicates and mixed operations rejected; prepared binding survives read/confirm; no source grants no operation; originals unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
