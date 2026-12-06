// Actual A2000 -> A2073: final author received old Teach, not the completed
// same-revision root inquiry decision. Verify delivery, not its truth/verdict.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes),checks=[];
const readArtifact=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
try{
  const {projectRosterCompletedInquiryInputsV1,projectRosterInquiryHandoffReconsiderationV1}=await import('../packages/roster-strategist/roster-completed-inquiry-handoff-v1.mjs');
  const owner=state.work.find(w=>w.id==='product:after-teach:r2:subject-v1');
  const sourceWork=state.work.find(w=>w.id===state.events.find(e=>e.sequence===2000).workId);
  const inputs=await projectRosterCompletedInquiryInputsV1({state,work:owner,readArtifact});
  const source=Object.values(inputs).find(i=>i.id==='role:'+sourceWork.id);
  assert.ok(source,'Completed root decision must be handed to the later root author');
  assert.equal(source.source,'evidence');assert.equal(source.pointer,'/decisions');
  assert.equal(inputs.completedInquiryHandoff.value.planApproved,false);
  const repair=await projectRosterInquiryHandoffReconsiderationV1({state,readArtifact});
  assert.equal(repair.reconsidersDecisionOf,owner.id);assert.equal(repair.inputs.completedInquiryHandoff.value.planApproved,false);
  const duplicate=structuredClone(state);duplicate.work.push({...repair,status:'evidence_ready'});
  assert.equal(await projectRosterInquiryHandoffReconsiderationV1({state:duplicate,readArtifact}),null);
  const stale=structuredClone(state);stale.scope.map='changed';
  assert.deepEqual(await projectRosterCompletedInquiryInputsV1({state:stale,work:owner,readArtifact}),{});
  assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
  checks.push({name:'actual_completed_same_revision_root_handoff_reaches_author_once_no_automatic_fact_or_plan_approval',pass:true});
}catch(e){checks.push({name:'actual_completed_same_revision_root_handoff_reaches_author_once_no_automatic_fact_or_plan_approval',pass:false,message:e.message});}
const out=await fs.mkdtemp(path.resolve('build/slice272-completed-inquiry-handoff-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
