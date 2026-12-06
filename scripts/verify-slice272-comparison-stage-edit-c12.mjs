// Actual75 was asked to correct comparison stage/step references, but its
// incremental command could edit only steps, not those local binding fields.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1}
  from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const qfile=base+'/request-75.json',rfile=base+'/reply-75.json';
const qb=await fs.readFile(qfile,'utf8'),rb=await fs.readFile(rfile,'utf8');
const q=JSON.parse(qb).request,reply=JSON.parse(rb).output;
const before=await fs.readFile(base+'/workspace/decision-workflows/native-design-owner-c12/workflow.json','utf8');
const raw={...q,responseFormat:q.strategyRepairState.originalResponseFormat,
  promptNodes:q.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};delete raw.strategyRepairState;
const out=await fs.mkdtemp(root+'/build/slice272-comparison-stage-edit-c12-');
const report={status:'running',actualRequest:75,providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
try{
  const request=prepareRosterWorkOrderEditCommandV1(raw);
  assert.ok(request.responseFormat.schema.properties.comparisonStageEdit,'Actual failed metadata must be explicitly editable without changing strategic scope');
  const corrected={...reply,stepEdits:null,comparisonStageEdit:{stage:'prerequisite',observationStepIds:[]}};
  const p=projectRosterWorkOrderEditCommandV1({request,output:corrected});assert.deepEqual(p.errors,[]);
  const prior=q.strategyRepairState.failedOrder,order=p.output.workOrders[0];
  assert.deepEqual(order.steps,prior.steps);assert.equal(order.completionStepId,prior.completionStepId);
  assert.deepEqual(order.experimentScope.comparisonBinding,{...prior.experimentScope.comparisonBinding,stage:'prerequisite',observationStepIds:[]});
  const unchanged=structuredClone(order);unchanged.experimentScope.comparisonBinding=prior.experimentScope.comparisonBinding;
  assert.deepEqual(unchanged,prior);assert.equal(p.projection.at(-1).nativeExecuted,false);
  report.checks.push('explicit stage/reference-only command; same purpose, arms, metrics, participants, assumptions, steps and completion target');
  const bad={...corrected,comparisonStageEdit:{stage:'prerequisite',observationStepIds:['not-a-step']}};
  assert.ok(projectRosterWorkOrderEditCommandV1({request,output:bad}).errors.length);
  const widened={...corrected,comparisonStageEdit:{...corrected.comparisonStageEdit,arm:'alternative'}};
  assert.ok(projectRosterWorkOrderEditCommandV1({request,output:widened}).errors.length);
  const readOnly={...corrected,action:'read'};assert.ok(projectRosterWorkOrderEditCommandV1({request,output:readOnly}).errors.length);
  const prepared=projectRosterWorkOrderEditCommandV1({request,output:{...corrected,reads:[{evidenceNumber:829,pointer:''}]}});
  assert.deepEqual(prepared.errors,[]);assert.equal(prepared.output.workOrders.length,0);
  assert.deepEqual(prepared.preparation.order.experimentScope.comparisonBinding,order.experimentScope.comparisonBinding);
  assert.equal(prepared.preparation.approved,false);
  assert.equal(await fs.readFile(qfile,'utf8'),qb);assert.equal(await fs.readFile(rfile,'utf8'),rb);
  assert.equal(await fs.readFile(base+'/workspace/decision-workflows/native-design-owner-c12/workflow.json','utf8'),before);
  report.checks.push('wrong references, scope widening and mixed operations rejected; read preparation preserves explicit metadata without submission; originals unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
