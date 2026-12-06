// C concrete false-positive: source claim accepted "four" for Native 32 -> 29.
// Product recovery must replace only that claim without editing paid replies.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-builder-review-recheck-e42-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
let state=copy(original),captured,stop=false;
try{
  const old=state.work.find(w=>w.id.endsWith('method:28243b1124ca7115:source-review:v2'));
  const claim=state.work.find(w=>w.id===old.id+':claim:4');
  const base=state.evidence.find(e=>e.id==='draft:r15:builder');
  const alternative=state.evidence.find(e=>e.id.startsWith('tool:')&&e.id.endsWith(':removal-only-audit'));
  const call=claim.operationState.calls.at(-1);
  const oldResult=await get(claim.resultRef);
  assert.equal(oldResult.value.checks[0].verdict,'supported');
  assert.match(claim.inputs.claim.value.exactText,/four starting models/);
  const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
  const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
  const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder or draft mutation');};
  const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
  const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
  const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
    labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
    describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
    restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,
    restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
  const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
    sessionId:'e42-numeric-recheck',shouldStopReadQuery:()=>stop,laboratory,
    builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
    deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}},
    onRequest:request=>{captured=copy(request);stop=true;}});
  const run=await make();
  assert.equal(typeof run.requestBuilderFactSourceRecheck,'function','The product cannot yet replace this one false-positive check after the fact-delivery fix');
  const args={reviewId:old.id,claimReviewId:claim.id,expectedClaimResultRef:claim.resultRef,
    expectedRequestRef:call.requestRef,auditEvidenceIds:[base.id,alternative.id],
    reportedIssue:'The saved claim says four starting models while its cited Native counts are 32 and 29. Reassess only this assertion against the shared numeric facts; do not invent a replacement army.'};
  const scheduled=await run.requestBuilderFactSourceRecheck(args);
  assert.equal(scheduled.scheduled.length,2);
  const after=await run.inspect(),replacement=after.work.find(w=>w.id===scheduled.reviewId),child=after.work.find(w=>w.id===scheduled.claimReviewId);
  assert.equal(after.work.find(w=>w.id===old.id).status,'superseded');
  assert.equal(createRosterWorkflowGraphV1(after).canRun(old.id),false);
  assert.deepEqual(replacement.materialClaims.filter(c=>c.reviewId!==child.id),old.materialClaims.filter(c=>c.reviewId!==claim.id));
  assert.deepEqual(child.inputs.claim,claim.inputs.claim);
  assert.equal(child.materialClaimSourceHash,claim.materialClaimSourceHash);
  assert.equal((await get(claim.resultRef)).value.checks[0].verdict,'supported','Old wrong verdict remains immutable history');
  assert.equal(replacement.sourceReviewRepairHandoff.staleRequests[0].workId,claim.id);
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:child.id});
  assert.equal(captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,child.id);
  const facts=captured.promptNodes.find(n=>n.kind==='builder_audit_numeric_facts');
  assert.equal(facts.comparisons[0].values.startingModelCount.afterMinusBefore,-3);
  assert.equal(facts.comparisons[0].values.mineralSpent.afterMinusBefore,-220);
  await fs.writeFile(out+'/recheck-request.json',JSON.stringify(captured)+'\n');
  report.checks.push('新数值检查实际Product请求具备−3/−220；原七项复用、旧覆盖不可调度、原声明不手改');
  const cold=await make();
  assert.deepEqual((await cold.requestBuilderFactSourceRecheck(args)).scheduled,[]);
  const final=await cold.inspect();assert.equal(final.draftRef,original.draftRef);
  for(const w of original.work)assert.deepEqual(final.work.find(x=>x.id===w.id)?.operationState?.calls,w.operationState?.calls);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.checks.push('冷恢复可定位同一重审、重复调用不新排队、保留原调用/稿/费用');
  report.status='passed';report.reviewId=replacement.id;report.claimReviewId=child.id;
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
