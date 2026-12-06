import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterExperimentSourceReviewV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
import {assessRosterSourceClaimReviewV1} from '../packages/roster-strategist/roster-workflow-source-claims-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e125-live-current.json')),source=nav.workflowDirectory;
const ownerId=nav.workPrefix.replace(/:source-recheck:source-presentation-v3$/u,':source-revision:review-v10:presentation-v3');
const oldRootId=ownerId+':source-review:v2';
const out=process.argv[2]??await fs.mkdtemp(root+'build/slice272-source-scope-dependencies-e126-');
const report=process.argv[2]?JSON.parse(await fs.readFile(out+'/result.json')):{checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
report.pass=false;if(report.error){report.previousErrors=[...(report.previousErrors??[]),report.error];delete report.error;}
const original=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
let state,memory=new Map(),captured,stop=true;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):original(ref);
const save=async()=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));if(state)await fs.writeFile(out+'/checkpoint.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
const bytes=await fs.readFile(source+'/workflow.json'),originalHash=hash(bytes.toString());

if(process.argv.includes('--finish-saved')){
 const previousError=report.previousErrors?.at(-1);
 assert.ok(previousError?.message.includes("'q1'")&&previousError.message.includes("'question_coverage'"),'Only the saved alias-assertion stop may use this remainder');
 assert.equal(report.checks.length,4);
 const savedBytes=await fs.readFile(out+'/checkpoint.json.gz');
 const saved=JSON.parse(gunzipSync(savedBytes)),r=saved.captured;
 const selected=r.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
 const canonical=selected.review.value.obligations.map(o=>
   r.roleCommunication.reviewHandles.find(h=>h.handle===o.checkId)?.checkId??o.checkId);
 assert.equal(r.roleCommunication.workId,ownerId+':source-recheck:scope-dependencies-v1');
 assert.deepEqual(canonical,['question_coverage']);
 assert.equal(selected.review.value.obligations.length,1);
 assert.equal(saved.state.acceptanceGranted,false);
 assert.equal(saved.state.draftRef,report.originalDraftRef);
 assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);assert.equal(report.originalWrites,0);
 report.checks.push('guard-failure-blocks-and-source-success-enables-only-parent-coverage');
 report.injectedRoleVerdicts=3;
 report.savedCompletion={checkpointHash:hash(savedBytes.toString('base64')),contextHash:r.contextHash,
   reviewHandles:r.roleCommunication.reviewHandles,productReplayed:false,onlyPreviouslyUnpassedAssertions:true};
 report.pass=true;await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify({out,pass:true,checks:report.checks,providerCalls:0,nativeCalls:0,productReplayed:false}));
 process.exit(0);
}

try{
 if(process.argv[2]){const c=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint.json.gz')));state=c.state;memory=new Map(c.memory);captured=c.captured;}else{state=JSON.parse(bytes);state.events=state.events.filter(e=>e.type==='dispatch');}
 const owner=state.work.find(w=>w.id===ownerId),result=await get(owner.resultRef),oldRoot=state.work.find(w=>w.id===oldRootId);
 const savedChanged=copy(state.work.find(w=>w.id===oldRootId+':source-batch:2'));
 const factory=(s=state,r=result)=>createRosterExperimentSourceReviewV1({state:s,owner:s.work.find(w=>w.id===ownerId),result:r,store:{get},reviewId:ownerId+':source-recheck:e126-probe'});
 if(!report.checks.includes('changed-premises-binding-failed-proof-and-dispatched-job-are-not-reused')){
 const built=await factory();
 const numeric=built.materialClaims.find(c=>c.text.startsWith('All four attempts'));
 assert.equal(numeric?.reusedResultRef,nav.numericClaimResultRef,'Unchanged source-backed numeric assertion is requeued solely because the author appended a correction condition');
 assert.ok(built.sourceScopeExtension?.addedConditions.length);
 const guard=built.materialClaims.find(c=>c.kind==='scope_extension_condition');
 assert.ok(guard,'Additive scope MUST have an independent blocking assertion');
 const guardJob=built.claimReviews.find(w=>w.id===guard.reviewId);
 assert.ok(guardJob);assert.ok(!guardJob.inputs.claimScope.value.conditions.includes(guard.text),'The added condition cannot be its own premise');
 assert.ok(built.materialClaims.filter(c=>c.reviewId===savedChanged.id).length===2);
 await mark('real-unchanged-numeric-pass-reused-with-independent-condition-guard');

 // Changing/removing an old premise, authority, or source must not inherit a pass.
 const scopeMatch=await import('../packages/roster-strategist/roster-source-scope-extension-v1.mjs');
 for(const change of ['replace','delete','reorder']){
   const altered=copy(result),cs=altered.value.experimentConclusion.conditions;
   if(change==='replace')cs[0]='INJECTION: different opponent and future round';
   if(change==='delete')cs.splice(0,1);
   if(change==='reorder')[cs[0],cs[2]]=[cs[2],cs[0]];
   assert.equal(await scopeMatch.rosterSourceScopeExtensionV1({state,owner,root:oldRoot,conclusion:altered.value.experimentConclusion,readArtifact:get}),null);
 }
 const priorNumeric=state.work.find(w=>w.resultRef===nav.numericClaimResultRef),oldStatus=priorNumeric.status;
 priorNumeric.status='needs_model_choice';
 assert.ok(!(await factory()).materialClaims.find(c=>c.text.startsWith('All four attempts')).reusedResultRef);
 priorNumeric.status=oldStatus;
 const oldMap=owner.bindings.map;owner.bindings.map='INJECTION: another map';
 assert.ok(!(await factory()).sourceScopeExtension);owner.bindings.map=oldMap;
 const sent=state.work.find(w=>w.id===oldRootId+':claim:1'),savedOperation=sent.operationState;
 sent.operationState={calls:[{requestRef:'INJECTION: paid request must stay untouched'}]};
 assert.equal(await createRosterExperimentSourceReviewV1({state,owner,result,store:{get}}),null);
 sent.operationState=savedOperation;
 await mark('changed-premises-binding-failed-proof-and-dispatched-job-are-not-reused');
 }
 if(!report.checks.includes('same-product-refresh-preserves-paid-checks-and-blocks-unchecked-condition')){
   // Prior failed fixture checkpoint used canonical contract hashes as artifact addresses.
   // Keep it as evidence; reconstruct ONLY the never-passed product stage using byte hashes.
   if(process.argv[2])await fs.copyFile(out+'/checkpoint.json.gz',out+'/failed-store-checkpoint.json.gz');
   state=JSON.parse(bytes);state.events=state.events.filter(e=>e.type==='dispatch');memory=new Map();captured=null;
 }
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const deny=()=>{report.nativeCalls++;assert.fail('Native forbidden in this scope gate');};
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),
   labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
   describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),
   restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const store={load:async()=>copy(state),save:async s=>{state=copy(s)},get,
   put:async v=>{const ref=createHash('sha256').update(JSON.stringify(v)).digest('hex');memory.set(ref,copy(v));return ref;}};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e126-scope-dependency',
   laboratory,builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,shouldStopReadQuery:()=>stop,
   onRequest:r=>{captured=copy(r);stop=true;},deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('Provider forbidden');}}});
 const inputs=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
 const currentId=ownerId+':source-recheck:scope-dependencies-v1';
 let run=await make();
 if(!report.checks.includes('same-product-refresh-preserves-paid-checks-and-blocks-unchecked-condition')){
   stop=true;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:oldRootId});
   await save();
   const current=state.work.find(w=>w.id===currentId);
   assert.ok(current,'Product did not replace the unissued duplicate transport');
   assert.equal(state.work.find(w=>w.id===oldRootId).status,'superseded');
   assert.equal(state.work.find(w=>w.id===oldRootId+':claim:1').status,'superseded');
   assert.deepEqual(state.work.find(w=>w.id===savedChanged.id),savedChanged);
   assert.equal(state.draftRef,JSON.parse(bytes).draftRef);assert.equal(state.acceptanceGranted,false);
   const guard=current.materialClaims.find(c=>c.kind==='scope_extension_condition');
   report.guardId=guard.reviewId;
   assert.equal((await assessRosterSourceClaimReviewV1({state,review:current,store})).acceptedForStrategy,false);
   stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:report.guardId});
   assert.equal(captured.roleCommunication.workId,report.guardId);
   assert.equal(inputs(captured).claim.value.exactText,guard.text);
   assert.ok(!inputs(captured).claimScope.value.conditions.includes(guard.text));
   assert.equal(captured.sourceQuestionAuthorityVersion,1);
   report.originalDraftRef=state.draftRef;
   await mark('same-product-refresh-preserves-paid-checks-and-blocks-unchecked-condition');
 }
 if(!report.checks.includes('cold-product-keeps-identical-guard-and-dependencies')){
   const first=copy(captured);await save();
   const restored=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint.json.gz')));
   state=restored.state;memory=new Map(restored.memory);captured=null;stop=false;run=await make();
   await run.advance({concurrency:1,priorityComparisonPurposeWorkId:report.guardId});
   assert.equal(captured.contextHash,first.contextHash);
   assert.equal(state.draftRef,report.originalDraftRef);assert.equal(state.acceptanceGranted,false);
   await mark('cold-product-keeps-identical-guard-and-dependencies');
 }
 if(!report.checks.includes('guard-failure-blocks-and-source-success-enables-only-parent-coverage')){
   const current=state.work.find(w=>w.id===currentId),guard=state.work.find(w=>w.id===report.guardId);
   // Restore only this fixture's prior failed injections, never an original result.
   for(const id of new Set(current.materialClaimReviewIds)){const w=state.work.find(x=>x.id===id);
     if(w?.resultRef&&(await get(w.resultRef)).kind==='engineering_injected_role_result'){w.status='ready';w.resultRef=null;}
   }
   await fs.writeFile(out+'/before-fanin-injection.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));
   const priorGuard=copy(guard),priorRoot=copy(current);
   // Explicit engineering injection of role verdicts, not a Provider answer or Native receipt.
   // All other clauses have real recorded checks. Only this new guard is injected.
   const pendingOthers=current.materialClaims.filter(c=>c.reviewId!==report.guardId)
     .filter(c=>state.work.find(w=>w.id===c.reviewId)?.status!=='evidence_ready');
   assert.equal(pendingOthers.length,1,'Keep the actually rewritten conclusion as a separate new audit');
   const otherWork=state.work.find(w=>w.id===pendingOthers[0].reviewId);
   const injectedOther=copy((await get(nav.numericClaimResultRef)).value.checks[0]);
   injectedOther.checkId='source_fidelity';
   injectedOther.publicReason='ENGINEERING FIXTURE ONLY: simulated supported reply for the separately rewritten unknown-result assertion; not a real new review.';
   otherWork.status='evidence_ready';otherWork.resultRef=await store.put({kind:'proposal',conditions:['ENGINEERING FIXTURE: simulated review, not real Provider evidence'],value:{checks:[injectedOther]}});
   const originalCheck=(await get(savedChanged.resultRef)).value.checks[1];
   const verdict=kind=>({kind:'proposal',conditions:['ENGINEERING FIXTURE: simulated review, not real Provider evidence'],value:{checks:[{...copy(originalCheck),checkId:'source_fidelity',
      verdict:kind,publicReason:'ENGINEERING FIXTURE ONLY: dependency consumption, not a real new reviewer verdict.'}]}});
   guard.status='evidence_ready';guard.resultRef=await store.put(verdict('requires_revision'));
   let a=await assessRosterSourceClaimReviewV1({state,review:current,store});
   assert.equal(a.acceptedForStrategy,false);assert.ok(a.failedClaimReviewIds.includes(guard.id));
   // With the injected supported guard, all source assertions may pass; independent coverage is still required.
   guard.resultRef=await store.put(verdict('supported'));
   a=await assessRosterSourceClaimReviewV1({state,review:current,store});
   assert.equal(a.acceptedForStrategy,false);assert.equal(a.failedClaimReviewIds.length,0);
   run=await make();stop=false;captured=null;
   await run.advance({concurrency:1,priorityComparisonPurposeWorkId:currentId});
   assert.equal(captured?.roleCommunication.workId,currentId);
   assert.deepEqual(inputs(captured).review.value.obligations.map(o=>captured.roleCommunication.reviewHandles.find(h=>h.handle===o.checkId)?.checkId??o.checkId),['question_coverage']);
   assert.equal(state.acceptanceGranted,false);assert.equal(state.draftRef,report.originalDraftRef);
   // Persist injection provenance in this isolated checkpoint. Production remains byte-identical.
   report.injectedRoleVerdicts=3;
   await mark('guard-failure-blocks-and-source-success-enables-only-parent-coverage');
 }

 report.pass=true;
}catch(error){report.error={message:error.message,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
assert.equal(hash((await fs.readFile(source+'/workflow.json')).toString()),originalHash);
await save();console.log(JSON.stringify({out,...report}));
