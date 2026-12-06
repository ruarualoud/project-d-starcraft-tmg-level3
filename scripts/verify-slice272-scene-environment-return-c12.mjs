// B repeated a boardHash mismatch while correcting units. Exercise its exact
// saved failure -> scheduler child -> deterministic owner return -> parent fan-in.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterWorkflowToolRepairV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterWorkflowToolReturnWorkV1} from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
import {createRosterWorkOrderCapabilityReturnV1} from '../packages/roster-strategist/roster-workflow-order-failure-v1.mjs';
import * as orderReturns from '../packages/roster-strategist/roster-workflow-order-failure-v1.mjs';
import {projectRosterExperimentControlReturnsV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const ref='9b1e955bcb8adce2dffc3fa4370cb7cd1bb2414e518dc8688cf653c8728df1f3';
const failure=JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')).value;
const original=state.work.find(w=>w.resultRef===ref),work={...structuredClone(original),status:'needs_model_choice'};
const result={providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 if(process.argv.includes('--queued-only')){
  const queued=state.work.find(w=>w.role==='roster_workflow_experiment_planner'&&w.status==='ready'
    &&w.repairOf&&w.inputs.task?.value?.failure?.code==='PREGAME_LAB_SCENE_PROJECTION_ENVIRONMENT_MISMATCH');
  assert(queued,'actual old queued child exists');
  assert.equal(typeof orderReturns.projectRosterQueuedEnvironmentReturnV1,'function','already queued child also needs source-owned routing');
  const returned=await orderReturns.projectRosterQueuedEnvironmentReturnV1({assignment:{...queued,workId:queued.id},state,
    directory:state.evidence.map((e,i)=>({...e,number:i+1,validity:'current'})),
    readArtifact:async h=>JSON.parse(await fs.readFile(dir+'/artifacts/'+h+'.json','utf8'))});
  assert.equal(returned?.value.experimentConclusion.status,'strategy_required');
  assert.equal(returned.value.coordination.nativeRetryAuthorized,false);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  result.status='passed';result.control=returned.value.coordination;
 }else{
  const queryRepair=projectRosterWorkflowToolRepairV1(failure);
  assert.equal(queryRepair.failureClass,'scene_environment_mismatch','board mismatch must not prescribe participant/footprint corrections');
  assert.deepEqual(queryRepair.environmentFields,['boardHash']);
  assert.equal(queryRepair.correctable,false);
  const child=createRosterWorkflowToolReturnWorkV1({state:{...state,work:state.work.filter(w=>w.id!==work.id+':input-repair')},
    work,failure,queryRepair,toolDescriptor:{},sourceInputs:{}});
  assert(child.inputs.orderFailureReturn,'return to method owner without another parameter-repair model request');
  const directory=state.evidence.map((e,i)=>({...e,number:i+1}));
  const returned=createRosterWorkOrderCapabilityReturnV1({assignment:child,directory});
  assert.equal(returned.value.experimentConclusion.status,'strategy_required');
  assert.equal(returned.value.coordination.nativeRetryAuthorized,false);
  assert.equal(returned.value.coordination.kind,'work_order_scope_return');
  const fanIn=await projectRosterExperimentControlReturnsV1({state:{work:[{id:'returned',resultRef:'test-control'}]},summaryIds:['returned'],
    readArtifact:async()=>returned});
  assert.equal(fanIn.returnReason,'experimental_scope_requires_revision');
  assert.equal(fanIn.scopeRevisionRequests.length,1);
  assert.equal(failure.detail.candidateReceipt.audit.status,'legal','existing legal candidate remains a saved result');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  result.status='passed';result.control=returned.value.coordination;
 }
}catch(error){result.status='failed';result.error=error.message;process.exitCode=1;}
const out=await fs.mkdtemp(root+'build/slice272-scene-environment-return-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(result,null,2));console.log(JSON.stringify({out,status:result.status,error:result.error,providerCalls:0,nativeCalls:0,productionWrites:0}));
