// Reproduce A r3 reopening the completed r2 map inquiry after a Plan-only edit.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterCompletedInquiryInputsV1} from '../packages/roster-strategist/roster-completed-inquiry-handoff-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json'));
const state=JSON.parse(bytes),checks=[];
const readArtifact=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
try{
  const work=state.work.find(w=>w.id==='product:strategy-hypothesis:v1:397b0368ac0eb03b766e:question:decision:followup:r3');
  const completed=state.work.find(w=>w.id==='product:after-teach:r1:subject-v1:followup:r2:decision');
  assert.equal(work.status,'ready');assert.equal(work.inputRef,undefined);
  const inputs=await projectRosterCompletedInquiryInputsV1({state,work,readArtifact});
  assert.ok(inputs.completedInquiryHandoff,'Unstarted follow-up must receive the completed inquiry, even after a Plan-only edit');
  assert.equal(inputs.completedInquiryHandoff.value.sources.length,1,'Nested frontier decisions must not be copied as root outcomes');
  const source=inputs.completedInquiryHandoff.value.sources[0];
  assert.equal(source.workId,completed.id);assert.equal(source.scopeUsage,'historical_reference');
  assert.equal(inputs[source.input].scopeUsage,'historical_reference');
  assert.equal(inputs.completedInquiryHandoff.value.planApproved,false);
  assert.equal(inputs.completedInquiryHandoff.value.interpretationIsNativeFact,false);
  const body=await readArtifact(source.artifactRef);
  assert.deepEqual(body.decisions,(await readArtifact(completed.resultRef)).value.decisions);
  const author={...work,role:'roster_workflow_strategy_decision'};
  assert.ok((await projectRosterCompletedInquiryInputsV1({state,work:author,readArtifact})).completedInquiryHandoff,
    'Strategic authors without a teach-named input must receive the same handoff');
  const teacher={...work,role:'roster_workflow_local_teach'};
  assert.ok((await projectRosterCompletedInquiryInputsV1({state,work:teacher,readArtifact})).completedInquiryHandoff);
  for(const domain of ['army','map','rules','source']){
    const changed=structuredClone(state);changed.scope[domain]='changed';
    assert.deepEqual(await projectRosterCompletedInquiryInputsV1({state:changed,
      work:{...work,bindings:changed.scope},readArtifact}),{},'Changed factual scope must not be presented as reusable');
  }
  const unfinished=structuredClone(state);
  unfinished.work.find(w=>w.id===completed.id).draftOutcomeRef=null;
  assert.deepEqual(await projectRosterCompletedInquiryInputsV1({state:unfinished,work,readArtifact}),{});
  assert.deepEqual(await projectRosterCompletedInquiryInputsV1({state,
    work:{...work,role:'roster_workflow_fact_summary'},readArtifact}),{},'Local fact roles do not acquire global strategy history');
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'actual_r3_followup_and_strategic_roles_receive_exact_historical_root_without_rebinding_or_scope_expansion',pass:true});
}catch(error){checks.push({name:'actual_r3_followup_and_strategic_roles_receive_exact_historical_root_without_rebinding_or_scope_expansion',pass:false,message:error.message});}
const out=await fs.mkdtemp(path.resolve('build/slice272-cross-stage-inquiry-handoff-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
