// Concrete source contract gap: the actual D author received a deterministic
// author_candidate_input_return, but the shared owner projection recognized
// other return kinds only. Old method-only instructions remained unclassified.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {projectRosterIncomingAuthorContextV1} from '../packages/roster-strategist/roster-workflow-strategy-owner-context-v1.mjs';
import {projectRosterAssignedAuthorControlsV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const out=await fs.mkdtemp(path.join(root,'build/slice272-candidate-owner-e2-'));
const filename=path.join(dir,'artifacts/40fdbb85c79231a10efc5daec634071d855ac2f40306f5960a14a61156643b5c.json');
const bytes=await fs.readFile(filename),assignment=JSON.parse(bytes);
const report={status:'running',checks:[],sourceInputRef:path.basename(filename,'.json'),providerCalls:0,nativeCalls:0,productionWrites:0};
if(process.argv.includes('--assigned-scope-only')){
  // Separate concrete defect in the new projection: a historical read must
  // not become current routing authority merely because bindings still match.
  const state=JSON.parse(await fs.readFile(path.join(dir,'workflow.json'),'utf8'));
  const readArtifact=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
  const active={...assignment,inputs:{fact:assignment.inputs.batchFacts0}};
  const historical=structuredClone(active);
  historical.inputs.fact.validity='historical';historical.inputs.fact.scopeUsage='historical_reference';
  try{
    assert.deepEqual(await projectRosterAssignedAuthorControlsV1({assignment:historical,state,readArtifact}),{},
      'a historical read with unchanged bindings is not a current control return');
    const fresh=await projectRosterAssignedAuthorControlsV1({assignment:active,state,readArtifact});
    assert.equal(fresh.authorCandidateRequests.value.length,1);
    const duplicate={...active,inputs:{...active.inputs,alias:active.inputs.fact}};
    assert.deepEqual(await projectRosterAssignedAuthorControlsV1({assignment:duplicate,state,readArtifact}),fresh);
    assert.deepEqual(await projectRosterAssignedAuthorControlsV1({assignment:{...active,role:'roster_workflow_fact_summary'},state,readArtifact}),{});
    report.checks.push('新共享投影：历史已读来源不转当前权限；当前真实来源正常、别名去重、事实角色不扩权');
    report.status='passed';
  }catch(error){report.status='failed';report.error={message:error.message};process.exitCode=1;}
  assert.deepEqual(await fs.readFile(filename),bytes);
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({out,...report}));
}else{
try{
  const row=assignment.inputs.authorCandidateRequests.value[0];
  assert.equal(row.kind,'author_candidate_input_return');
  const projected=projectRosterIncomingAuthorContextV1(assignment);
  assert.equal(projected?.node?.returnKind,'author_candidate_requires_revision',
    'actual typed author return must have a current-owner contract, not inherit method-only restrictions');
  assert.equal(projected.node.factApprovalGranted,false);
  assert.equal(projected.node.planApprovalGranted,false);
  assert.equal(projected.node.hostAuthoredPlanValues,false);
  assert.equal(projected.node.rosterEditAuthority,'agent_may_reselect_after_evidence');
  assert.deepEqual(projected.inputs.wholeDraft,assignment.inputs.wholeDraft);
  assert.deepEqual(projected.history.originalTask,assignment.inputs.originalTask);
  const current=projected.inputs.authorCandidateRequests.value[0];
  assert.equal(current.failure.originalRequest,undefined,'method instructions belong to history, not current owner restrictions');
  assert.deepEqual(current.failure.error,row.failure.error,'negative Native result and repair diagnosis stay exact');
  assert.deepEqual(current.previousAuthorCandidate,row.failure.originalRequest.builderCandidateAuthority.query);
  assert.deepEqual(projected.history.authorCandidateMethod0.value,row.failure,
    'separating authority must not erase the old method/observed failure');
  report.checks.push('真实D入口：候选失败回交→当前作者权限；旧方法归历史；Native拒绝及原候选完整保留');
  const fixed=structuredClone(assignment);
  fixed.inputs.wholeDraft.value.mode='fixed';fixed.inputs.wholeDraft.value.rosterEditAuthority='preset_immutable';
  const fixedProjection=projectRosterIncomingAuthorContextV1(fixed);
  assert.equal(fixedProjection.node.rosterEditAuthority,'preset_immutable');
  assert.deepEqual(fixedProjection.inputs.wholeDraft,fixed.inputs.wholeDraft);
  assert.equal(projectRosterIncomingAuthorContextV1({...assignment,role:'roster_workflow_experiment_planner'}),null);
  const forged=structuredClone(assignment);forged.inputs.authorCandidateRequests.value[0].origin='model_proposal';
  assert.equal(projectRosterIncomingAuthorContextV1(forged),null,'a model proposal cannot grant the typed Host return');
  report.checks.push('同一合同尊重固定表权限；事实角色和伪造origin不能借回交扩权');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(filename),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
}
