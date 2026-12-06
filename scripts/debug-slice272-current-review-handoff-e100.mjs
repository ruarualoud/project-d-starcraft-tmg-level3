import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterWorkflowReviewContextV1} from '../packages/roster-strategist/roster-workflow-review-context-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const source="/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3",id="review-resolution:r24:combat_and_losses:method:df868c88d381eaf7:source-revision:order0:scene-reduced-1:input-repair:repair-policy-owner:v1:investigation:method:250062295e6a4ed5:source-revision:strategy-frontier:investigation:decision";
const reviewId='final-review:r24:combat_and_losses:round2';
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-current-review-handoff-e100-');
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
report.status='running';delete report.error;const memory=new Map();let state,captured,bytes;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const save=async()=>{if(state)await fs.writeFile(out+'/checkpoint.json',JSON.stringify(state));await fs.mkdir(out+'/artifacts',{recursive:true});for(const[ref,v]of memory)await fs.writeFile(out+'/artifacts/'+ref+'.json',JSON.stringify(v));if(captured)await fs.writeFile(out+'/request.json',JSON.stringify(captured));await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 bytes=await fs.readFile(source+'/workflow.json');const original=JSON.parse(bytes);
 state=process.argv[2]?JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8')):copy(original);
 if(process.argv[2])for(const f of await fs.readdir(out+'/artifacts'))memory.set(f.slice(0,-5),JSON.parse(await fs.readFile(out+'/artifacts/'+f,'utf8')));
 const review=original.work.find(w=>w.id===reviewId),entry=original.evidence.find(e=>e.id==='role:'+reviewId),reviewBody=await get(entry.artifactRef);
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder execution in review input handoff test');};
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async value=>{state=copy(value)},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 let stop=false;
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e100-current-review',laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('Capture only; no Provider');}}});
 const findInputs=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
 const assertDelivery=inputs=>{
  assert.ok(inputs.currentDomainReview0,'Current accepted domain review missing from actual author input');
  assert.equal(inputs.currentDomainReview0.artifactRef,entry.artifactRef);assert.equal(inputs.currentDomainReview0.pointer,'/checks');assert.deepEqual(inputs.currentDomainReview0.value,reviewBody.checks);
  const context=inputs.currentDomainReviewContext.value;assert.equal(context.entries.length,1);assert.equal(context.entries[0].domainId,'combat_and_losses');assert.equal(context.entries[0].reviewWorkId,reviewId);assert.equal(context.entries[0].reviewResultRef,review.resultRef);assert.equal(context.entries[0].availability,'delivered');assert.equal(context.acceptanceGranted,false);
 };
 let run=await make();
 if(!report.checks.includes('product-current-review-delivery')){
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});await save();assert.equal(captured.roleCommunication.workId,id);assertDelivery(findInputs(captured));
  const work=state.work.find(w=>w.id===id);assert.deepEqual(work.inputs,original.work.find(w=>w.id===id).inputs);assert.equal(work.status,'ready');assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);await mark('product-current-review-delivery');
 }
 if(!report.checks.includes('latest-review-unavailable-no-stale-fallback')){
  const checkUnavailable=async(mutator,expected)=>{const s=copy(original);mutator(s);const inputs=await projectRosterWorkflowReviewContextV1({assignment:{workId:id,inputs:s.work.find(w=>w.id===id).inputs},state:s,readArtifact:get});assert.equal(inputs.currentDomainReview0,undefined);assert.equal(inputs.currentDomainReviewContext.value.entries[0].availability,expected);};
  await checkUnavailable(s=>{s.work.find(w=>w.id===reviewId).status='ready';},'pending');
  await checkUnavailable(s=>{s.work.find(w=>w.id===reviewId).bindings.plan='different-plan';},'scope_mismatch');
  await checkUnavailable(s=>{s.evidence.find(e=>e.id==='role:'+reviewId).artifactRef=s.evidence.find(e=>e.id==='role:final-review:r24:combat_and_losses').artifactRef;},'result_mismatch');
  // A future/other draft is not the current domain's replacement.
  const s=copy(original);s.work.push({...copy(review),id:'injection-other-draft',draftRevision:25,reviewRound:99,status:'ready'});
  assertDelivery(await projectRosterWorkflowReviewContextV1({assignment:{workId:id,inputs:s.work.find(w=>w.id===id).inputs},state:s,readArtifact:get}));
  await mark('latest-review-unavailable-no-stale-fallback');
 }
 if(!report.checks.includes('cold-product-current-review-delivery')){
  const before=copy(captured);await save();state=JSON.parse(await fs.readFile(out+'/checkpoint.json','utf8'));run=await make();stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});await save();assertDelivery(findInputs(captured));
  for(const key of ['currentDomainReview0','currentDomainReviewContext'])assert.deepEqual(findInputs(captured)[key],findInputs(before)[key]);
  assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);assert.equal(state.work.find(w=>w.id===reviewId).resultRef,review.resultRef);assert.equal(report.nativeCalls,0);assert.equal(report.providerCalls,0);await mark('cold-product-current-review-delivery');
 }
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
if(bytes)assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({directory:out,...report}));
