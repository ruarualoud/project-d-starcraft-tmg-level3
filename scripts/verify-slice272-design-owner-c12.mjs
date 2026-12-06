// Reproduce the real event1284 child design return being treated as a normal
// fact batch, which scheduled another method instead of the strategic owner.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as ownerPort from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const run=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(path.join(run,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const readArtifact=ref=>fs.readFile(path.join(run,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const child=state.work.find(w=>w.resultRef==='52cf3b4d82180af7495b4caa554e563b47906208861e008a5fba1c0934d9a710');
const owner=state.work.find(w=>w.id===child.orderRepairOf),result=await readArtifact(owner.resultRef);
const out=await fs.mkdtemp(path.join(root,'build/slice272-design-owner-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  // Before the fix the dispatcher has no design-return branch: its exact
  // returnReason for this real child is undefined. Exercise that actual owner
  // constructor outcome, not merely the presence of a new exported function.
  const controls=ownerPort.projectRosterExperimentControlReturnsV1
    ?await ownerPort.projectRosterExperimentControlReturnsV1({state,summaryIds:[child.id],readArtifact})
    :{returnReason:undefined,comparisonDesignRequests:[]};
  const job=ownerPort.createRosterExperimentOwnerContinuationV1({state,owner,result,summaryIds:[child.id],
    draft:await readArtifact(state.draftRef),requirements:null,returnReason:controls.returnReason});
  assert.equal(job.role,'roster_workflow_strategy_decision');
  assert.equal(controls.returnReason,'comparison_design_required');
  assert.equal(controls.comparisonDesignRequests.length,1);
  assert.equal(controls.comparisonDesignRequests[0].resultRef,child.resultRef);
  assert.equal(job.inputs.investigationFrontier.value.returnReason,'comparison_design_required');
  assert.equal(job.inputs.investigationFrontier.value.acceptanceGranted,false);
  assert.equal(job.inputs.batchFacts0.id,'role:'+child.id);
  assert.equal((await ownerPort.projectRosterExperimentControlReturnsV1({state,summaryIds:[],readArtifact})).returnReason,undefined);
  assert.equal(await fs.readFile(path.join(run,'workflow.json'),'utf8'),bytes);
  report.checks.push('actual child source and original parent select strategy owner immediately; original diagnostic remains referenced; empty batches do not invent design failures; no workflow writes');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
