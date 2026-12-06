import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterExperimentSourceReviewV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
import {assessRosterSourceClaimReviewV1} from '../packages/roster-strategist/roster-workflow-source-claims-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const source="/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3",ownerId="review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision:order0:scene-reduced-1:input-repair:repair-policy-owner:v1:investigation:frontier-return:0388166f2c433507",priorId="review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision:order0:scene-reduced-1:input-repair:repair-policy-owner:v1:investigation:method:250062295e6a4ed5:source-revision:strategy-frontier:investigation:method:23d35005e84a552e:source-review:v2:source-batch:0";
const oldRootId=ownerId+':source-review:v2',newRootId=ownerId+':source-recheck:source-cache-v10';
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-source-claim-reuse-e101-');
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
report.status='running';delete report.error;const memory=new Map();let state,captured,bytes;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const save=async()=>{if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 bytes=await fs.readFile(source+'/workflow.json');const original=JSON.parse(bytes),owner=original.work.find(w=>w.id===ownerId),result=await get(owner.resultRef);
 const prior=original.work.find(w=>w.id===priorId),oldRoot=original.work.find(w=>w.id===oldRootId);
 state=process.argv[2]?JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')):copy(original);
 if(process.argv[2])for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 const factory=async(s,r=result)=>createRosterExperimentSourceReviewV1({state:s,owner:s.work.find(w=>w.id===ownerId),result:r,store:{get},reviewId:ownerId+':source-recheck:e101-isolated-probe'});
 if(!report.checks.includes('exact-passed-claims-reused')){
  const built=await factory(original);assert.equal(built.materialClaims.length,4);assert.equal(built.materialClaims.filter(c=>c.reusedResultRef).length,2,'Two exact passed assertions are requeued because the parent coverage question changed');
  for(const c of built.materialClaims.slice(2)){assert.equal(c.reviewId,priorId);assert.equal(c.reusedResultRef,prior.resultRef);assert.equal(c.text,oldRoot.materialClaims.find(x=>x.text===c.text).text);}
  assert.equal(built.claimReviews.length,1);assert.equal(built.claimReviews[0].inputs.claimBatch.value.assertions.length,2);
  const changed=copy(result);changed.value.experimentConclusion.conditions.push('INJECTION: different geometry and future round, no shared applicability');
  assert.equal((await factory(original,changed)).materialClaims.filter(c=>c.reusedResultRef).length,0);
  const failed=copy(original);failed.work.find(w=>w.id===priorId).status='needs_model_choice';assert.equal((await factory(failed)).materialClaims.filter(c=>c.reusedResultRef).length,0);
  const different=copy(original);different.work.find(w=>w.id===ownerId).bindings.map='different-map';assert.equal((await factory(different)).materialClaims.filter(c=>c.reusedResultRef).length,0);
  // A dispatched current audit must keep its existing request/identity.
  const dispatched=copy(original);dispatched.work.find(w=>w.id===oldRoot.materialClaimReviewIds[0]).operationState={calls:[{requestRef:'injected-sent-request'}]};
  assert.equal(await createRosterExperimentSourceReviewV1({state:dispatched,owner:dispatched.work.find(w=>w.id===ownerId),result,store:{get}}),null);
  await mark('exact-passed-claims-reused');
 }
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution in source-cache gate');};
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async value=>{state=copy(value)},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 let stop=false;
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e101-source-reuse',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering gate');}}});
 const selectedInputs=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
 let run=await make();
 if(!report.checks.includes('product-queued-review-refresh')){
  // A synchronize call runs product reconciliation but cannot dispatch.
  stop=true;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:oldRootId});await save();
  const current=state.work.find(w=>w.id===newRootId);assert.ok(current,'Product failed to replace unissued duplicate source audit');
  assert.equal(current.materialClaims.filter(c=>c.reusedResultRef).length,2);assert.equal(state.work.find(w=>w.id===oldRootId).status,'superseded');
  for(const id of new Set(oldRoot.materialClaimReviewIds))assert.equal(state.work.find(w=>w.id===id).status,'superseded','Unused duplicate transport must not remain runnable');
  assert.deepEqual(state.work.find(w=>w.id===priorId),prior);assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
  const unique=current.materialClaimReviewIds.filter(id=>id!==priorId);report.newBatchId=unique[0];assert.ok(report.newBatchId);
  assert.equal((await assessRosterSourceClaimReviewV1({state,review:current,store})).status,'awaiting_source_review');
  stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:report.newBatchId});await save();
  assert.equal(captured.roleCommunication.workId,report.newBatchId);const inputs=selectedInputs(captured);
  assert.equal(inputs.claimBatch.value.assertions.length,2);assert.equal(inputs.review.value.obligations.length,2);
  for(const c of current.materialClaims.slice(2))assert.ok(!inputs.claimBatch.value.assertions.some(x=>x.exactText===c.text));
  await mark('product-queued-review-refresh');
 }
 if(!report.checks.includes('cold-product-partial-source-review')){
  const first=copy(captured);await save();state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();stop=false;
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:report.newBatchId});await save();
  for(const key of ['claimBatch','claimScope','review'])assert.deepEqual(selectedInputs(captured)[key],selectedInputs(first)[key]);
  assert.deepEqual(captured.responseFormat,first.responseFormat);assert.equal(state.work.find(w=>w.id===priorId).resultRef,prior.resultRef);assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);await mark('cold-product-partial-source-review');
 }
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
if(bytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({directory:out,...report}));
