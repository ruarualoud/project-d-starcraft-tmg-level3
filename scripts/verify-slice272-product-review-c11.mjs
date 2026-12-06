// C11 integration: requestFinalReviews must publish the current executable
// contract BEFORE freezing review scope. Actual Run.advance drains ready work;
// concurrency limits simultaneous work, not the number of jobs in the batch.
// Old C09 fixture predates this descriptor: six new reviews are justified,
// but they must all capture the SAME current boundary before dispatch.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-convergence-c09-review-reuse-eTsmMS');
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c11-product-review-'));
const store=createRosterDecisionWorkflowStoreV1({directory:path.join(output,'workflow')});
const priorStore=createRosterDecisionWorkflowStoreV1({directory:path.join(source,'workflow')}),ownGet=store.get;
store.get=async ref=>{try{return await ownGet(ref);}catch(error){if(error.code!=='ENOENT')throw error;return priorStore.get(ref);}};
const report={status:'running',checks:[],steps:[],injectedReplies:0,providerCalls:0,nativeCalls:0,productionWrites:0,
  source,scope:'Actual role dispatch/communication/cold scheduling; injected semantic passes are NOT a strategic acceptance'};
await store.save(JSON.parse(await fs.readFile(path.join(source,'prepared-checkpoint.json'),'utf8')));
const requests=[],calls=new Map();
const deliberation={deliberate:async request=>{
  const a=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(a.role,'roster_workflow_final_review');
  assert.ok(!calls.has(a.workId),'same role must not be called twice after a successful reply');
  calls.set(a.workId,1);requests.push(request);report.injectedReplies++;
  const read=request.promptNodes.find(n=>n.kind==='citation_access').directlyReadEvidenceNumbers;
  const source=request.promptNodes.find(n=>n.kind==='available_evidence_directory').entries.find(e=>read.includes(e.number)
    &&e.outline?.some(p=>p.pointer==='/revision'));
  assert.ok(source,'review must receive current actual draft');
  const response={action:'finish',publicReason:'明确离线注入，仅验证本审核任务的调度和证据传递，不是策略验收。',reads:[],catalogueQueries:[],
    checks:a.inputs.review.value.obligations.map(o=>({checkId:o.checkId,verdict:'supported',
      publicReason:'注入的审核通过，用于产品流转；未实际论证游戏策略。',evidenceNumbers:[source.number],conditions:['offline injected review only'],dataQuestions:[]}))};
  return {output:response,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
    contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(response)}};
}};
async function make(){
  const scope=(await store.load()).scope;
  return createRosterDecisionWorkspaceRunV1({workflowStore:store,scope,sessionId:'c11-product-review',deliberation,
    laboratory:{labDescriptor:()=>({schema:'starcraft_tmg_pregame_scene_laboratory_descriptor_v1',laboratoryId:'c11-review-injected',
      sourceStateHash:scope.source,rulesRuntimeHash:scope.rules}),describeQueryContext(){report.nativeCalls++;assert.fail('No Native query');}}});
}
async function trace(label,app){
  const s=await store.load();
  report.steps.push({label,draftRef:s.draftRef,draftRevision:s.draftRevision,work:s.work.map(w=>({id:w.id,status:w.status,draftRevision:w.draftRevision,
    reviewDomain:w.reviewDomain,resultRef:w.resultRef,calls:w.operationState?.calls,correction:w.operationState?.correction,failure:w.failure})),
    assessment:await app.finalAssessment()});
  await fs.writeFile(path.join(output,'trace.json'),JSON.stringify(report.steps,null,2)+'\n');
  console.log(JSON.stringify({label,calls:report.injectedReplies,work:report.steps.at(-1).work.map(w=>({id:w.id,status:w.status}))}));
  return s;
}
try{
  const before=await store.load(),originalResults=before.work.map(w=>({id:w.id,resultRef:w.resultRef}));
  let app=await make();await app.requestFinalReviews();
  const queued=await store.load(),contracts=queued.evidence.filter(e=>e.id.startsWith('tool-contract:'));
  assert.equal(contracts.length,1,'current executable tool contract must be published before freezing final-review scopes');
  for(const work of queued.work.filter(w=>w.draftRevision===queued.draftRevision))
    assert.ok(work.inputs.reviewScope.value.factBoundary.includes(contracts[0].artifactRef),'every scheduled review must capture the current capability boundary');
  report.checks.push('review scheduling snapshots the current published executable contract, not a pre-publication boundary');
  if(process.argv[2]!=='contract-capture'){
  await app.advance({concurrency:2});
  let state=await trace('同一当前合同下完成就绪审核；并发2不是总量2',app);
  assert.equal(report.injectedReplies,6);
  assert.equal(state.work.filter(w=>w.draftRevision===state.draftRevision&&w.status==='evidence_ready').length,6);
  const result=await app.finalAssessment();
  assert.equal(result.readyForRelease,true,JSON.stringify(result.semanticIssues));
  assert.equal(result.acceptanceGranted,false);
  assert.equal(result.reviewRefs.filter(r=>r.reuseProof).length,0,'legacy reviews without the current descriptor are not silently promoted');
  report.checks.push('all six actual role executions use the same current boundary; original legacy reviews are preserved, not retroactively upgraded');
  app=await make();await app.advance({concurrency:2});
  state=await trace('冷恢复未重新派发任何已完成审核',app);
  assert.equal(report.injectedReplies,6);
  assert.equal(state.work.filter(w=>w.draftRevision===state.draftRevision).length,6);
  assert.equal(state.draftRef,before.draftRef);
  for(const original of originalResults)assert.equal(state.work.find(w=>w.id===original.id).resultRef,original.resultRef);
  for(const request of requests){
    const role=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    assert.equal(request.contextHash,hash({workId:role.workId,role:role.role,promptNodes:request.promptNodes,contract:request.responseFormat.outputContractRef.hash}));
  }
  assert.deepEqual((await app.finalAssessment()).reviewRefs,result.reviewRefs);
  report.checks.push('cold product retains exact completed requests/results and unchanged draft; no redispatch or invented fresh review');
  }
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;}
report.requestRefs=[];for(const request of requests)report.requestRefs.push(await store.put(request));
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,checks:report.checks,error:report.error,injectedReplies:report.injectedReplies,providerCalls:0,nativeCalls:report.nativeCalls,productionWrites:0}));
