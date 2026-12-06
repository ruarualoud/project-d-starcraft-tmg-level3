// B's next real candidate is legal 1610, but still uncommitted. Native budget
// feedback must not disappear solely because the last edit is now legal.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {projectRosterPrivateBuilderRecoveryV1} from '../packages/roster-strategist/roster-private-builder-recovery-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes),checks=[];
const readArtifact=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
try{
  const audit=state.work.filter(w=>w.role==='roster_workflow_tool'&&w.inputs.request?.value?.operation==='builder_audit').at(-1);
  const value=(await readArtifact(audit.resultRef)).value;
  assert.equal(value.receipt.status,'legal');assert.equal(value.receipt.summary.mineralSpent,1610);
  const discovery=await projectRosterPrivateBuilderRecoveryV1({state,draft:await readArtifact(state.draftRef),readArtifact});
  assert.ok(discovery,'The newly legal private partial candidate needs its own constructive page');
  assert.equal(discovery.source.baselineEvidenceNumber,state.evidence.findIndex(e=>e.id==='tool:'+audit.id)+1);
  assert.equal(discovery.source.sourceCandidateHash,value.receipt.candidateHash);
  assert.notEqual(discovery.source.baselineEvidenceNumber,373,'Must not silently reuse the older 1450 baseline');
  assert.equal(discovery.source.choicesAdopted,false);
  checks.push({name:'actual_1610_legal_private_candidate_receives_exact_baseline_feedback_without_adoption',pass:true});
}catch(e){checks.push({name:'actual_1610_legal_private_candidate_receives_exact_baseline_feedback_without_adoption',pass:false,message:e.message});}
const out=await fs.mkdtemp(path.resolve('build/slice272-private-partial-feedback-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
