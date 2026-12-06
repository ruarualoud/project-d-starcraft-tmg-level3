// Reproduce B1679: an explicitly selected legal private baseline is not the
// still-empty formal draft. No model/production writes; injected branch below
// is a selector fixture, NOT an asserted Native search result.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {resolveRosterWorkflowBudgetSelectionV1} from '../packages/roster-strategist/roster-workflow-budget-selection-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes),checks=[];
const readArtifact=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const draft=await readArtifact(state.draftRef),baseline=await readArtifact(state.evidence[372].artifactRef);
try{
  const {projectRosterPrivateBuilderRecoveryV1}=await import('../packages/roster-strategist/roster-private-builder-recovery-v1.mjs');
  const discovery=await projectRosterPrivateBuilderRecoveryV1({state,draft,readArtifact});
  assert.equal(discovery.source.baselineEvidenceNumber,373);
  assert.equal(discovery.source.sourceCandidateHash,hash(baseline.request.candidateInput));
  assert.equal(discovery.work.length,1);
  const job=discovery.work[0];assert.equal(job.role,'roster_workflow_tool');
  assert.equal(job.inputs.request.value.operation,'builder_branches');
  assert.ok(Object.values(job.inputs).some(i=>i.source==='evidence'&&i.id===state.evidence[372].id));
  assert.equal(await projectRosterPrivateBuilderRecoveryV1({state,draft:{...draft,mode:'fixed'},readArtifact}),null);
  const next=structuredClone(state);next.work.push(...discovery.work);
  const reused=await projectRosterPrivateBuilderRecoveryV1({state:next,draft,readArtifact});
  assert.equal(reused.work.length,0,'No repeated discovery on cold resume');
  checks.push({name:'actual_B_rejection_selects_only_author_legal_baseline_and_one_idempotent_native_page',pass:true});
}catch(e){checks.push({name:'actual_B_rejection_selects_only_author_legal_baseline_and_one_idempotent_native_page',pass:false,message:e.message});}
try{
  const candidate=baseline.request.candidateInput;
  const value={operation:'builder_branches',status:'completed',request:{candidateInput:candidate},
    receipt:{sourceCandidateHash:hash(candidate),branches:[{branchId:'selector-fixture',candidateInput:candidate,candidateHash:hash(candidate)}]}};
  const entry={id:'tool:private-branch-fixture',kind:'tool_receipt',artifactRef:'test-branch',bindings:state.scope};
  const selectedState={...state,evidence:[...state.evidence,entry]};
  const work={operationState:{deliveredReads:[{evidenceId:entry.id,resultRef:'test-read'}]}};
  const store={get:async ref=>ref==='test-branch'?value:ref==='test-read'?{status:'read',value:candidate}:readArtifact(ref)};
  const decision={mutation:{rosterBranchSelection:{sourceEvidenceNumber:selectedState.evidence.length,branchId:'selector-fixture'},
    unitsToUpsert:[],unitIdsToRemove:[],tacticalCardRecordKeys:null}};
  const args={decision,draft,state:selectedState,work,store};
  const selected=await resolveRosterWorkflowBudgetSelectionV1(args);
  assert.deepEqual(selected.candidateInput,candidate);assert.equal(selected.receipt.builderRecheckRequired,true);
  assert.equal(selected.receipt.strategyApprovalGranted,false);
  await assert.rejects(()=>resolveRosterWorkflowBudgetSelectionV1({...args,draft:{...draft,mode:'fixed'}}),/FIXED_ARMY/);
  await assert.rejects(()=>resolveRosterWorkflowBudgetSelectionV1({...args,work:{}}),/NOT_DELIVERED/);
  await assert.rejects(()=>resolveRosterWorkflowBudgetSelectionV1({...args,state:{...selectedState,scope:{...state.scope,rules:'changed'}}}),/STALE/);
  const wrong=structuredClone(value);wrong.receipt.sourceCandidateHash='wrong';
  await assert.rejects(()=>resolveRosterWorkflowBudgetSelectionV1({...args,store:{get:async ref=>ref==='test-branch'?wrong:store.get(ref)}}),/STALE|MISMATCH/);
  checks.push({name:'exact_private_branch_can_be_selected_without_rebase_but_fixed_stale_unread_rejected',pass:true});
}catch(e){checks.push({name:'exact_private_branch_can_be_selected_without_rebase_but_fixed_stale_unread_rejected',pass:false,message:e.message});}
assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
const out=await fs.mkdtemp(path.resolve('build/slice272-private-builder-branches-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0,selectorFixtureIsNativeProof:false};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
