// Concrete C r15 status handoff bug. Actual Product Journey/Run, isolated
// memory store; saved history is read-only and no Provider/Native may execute.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {assessRosterComparisonValueReviewV1,rosterComparisonValueReviewWindowV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const bytesRef=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const base=path.join(root,'build/slice272-product-generation-v645-4NftZx/workspace');
const id='decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const dir=path.join(base,'decision-workflows',id),metadataPath=path.join(base,'decision-product-journeys',id,'journey.json');
const bytes=await fs.readFile(path.join(dir,'workflow.json')),metadataBytes=await fs.readFile(metadataPath);
const out=await fs.mkdtemp(path.join(root,'build/slice272-comparison-stop-e29-'));
const original=JSON.parse(bytes),report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const tailArg=process.argv.find(arg=>arg.startsWith('--continuation-tail='));
const tailDirectory=tailArg?path.resolve(tailArg.slice('--continuation-tail='.length)):null;
try{
 let state=copy(original),captured=null,stop=false,lastRun;state.events=[]; // no Native history hydration in this isolated gate
 const memory=new Map(),get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
 if(tailDirectory){
  assert.equal(path.dirname(tailDirectory),path.join(root,'build'));assert(path.basename(tailDirectory).startsWith('slice272-comparison-stop-e29-'));
  const saved=JSON.parse(await fs.readFile(path.join(tailDirectory,'continuation-checkpoint.json'),'utf8'));
  assert.equal(saved.state.draftRef,original.draftRef);assert.deepEqual(saved.state.scope,original.scope);
  state=copy(saved.state);for(const [ref,value]of saved.artifacts){assert([hash(value),bytesRef(value)].includes(ref));memory.set(ref,copy(value));}
  const owner=state.work.find(w=>w.id.endsWith(':authorized-value-revision'));
  assert.equal(owner.failure?.code,'ROSTER_NATIVE_INTERVENTION_SOURCE_MISSING');
  assert.equal(owner.operationState?.calls?.length??0,0);
  // Fixture-only pre-Provider replay of the missing descriptor. Preserve the
  // original failed checkpoint and production records; no grant is reissued.
  owner.status='ready';delete owner.failure;
  report.resumedTailFrom=tailDirectory;
 }
 const retainedBytes=new Map([...memory].map(([ref,value])=>[bytesRef(value),ref]));
 const store={load:async()=>copy(state),save:async s=>{state=copy(s);},
  get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
  put:async value=>{const byteHash=bytesRef(value);
   // Same byte-address contract as the Product store. Saved production bodies
   // retain their exact address; earlier fixture-only addresses stay readable.
   try{await fs.access(path.join(dir,'artifacts',byteHash+'.json'));return byteHash;}
   catch(error){if(error.code!=='ENOENT')throw error;}
   const ref=retainedBytes.get(byteHash)??byteHash;memory.set(ref,copy(value));retainedBytes.set(byteHash,ref);return ref;}};
 const deny=()=>{report.nativeCalls++;assert.fail('Native execution is forbidden');};
 const contractSource=original.evidence.find(e=>e.id==='tool-contract:f78f94e6356987e1fe12599a20a1982055c55a6a0f3c4718df0f0b10a256e94f');
 const savedDescriptor=await get(contractSource.artifactRef);
 const participantSource=original.evidence.find(e=>e.id==='participant-source:366c1312c7abfff06fa5961aaed997a7cf323f5a9d134ab879d08cc721fa75bc');
 const savedParticipants=await get(participantSource.artifactRef);
 // Actual current C descriptor, exposed for preparing the role input only.
 // Every advertised execution method still fails if this gate calls it.
 const lab={...Object.fromEntries(savedDescriptor.operations.map(row=>[row.method,deny])),
  labDescriptor:()=>copy(savedDescriptor.laboratory),
  readParticipantConfigurations:()=>copy(savedParticipants),
  describeComparisonInterventions:()=>copy(savedDescriptor.nativeInterventions),
  ...(savedDescriptor.mapQueries?{describeMapQueries:()=>copy(savedDescriptor.mapQueries)}:{})};
 const makeRun=async()=>lastRun=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e29-status-only',
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
  laboratory:lab,
  builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
  deliberation:{deliberate(){report.providerCalls++;assert.fail('Provider execution is forbidden');}}});
 const folder=path.join(out,'journeys',id);await fs.mkdir(folder,{recursive:true});
 await fs.writeFile(path.join(folder,'journey.json'),metadataBytes);
 const makeJourney=()=>createRosterDecisionProductJourneyV1({directory:path.dirname(folder),openWorkflow:makeRun,
  prepareSeed(){assert.fail('No initialization');},liveAvailable:()=>false});
 const journey=await makeJourney(),view=await journey.read(id),draft=await store.get(state.draftRef);
 const source=await resolveRosterComparisonDesignRequestV1({state,cycle:view.strategyCycle,readArtifact:store.get});
 const inner=await assessRosterComparisonValueReviewV1({state,draft,source,readArtifact:store.get});
 report.observed={inner:{status:inner.status,window:inner.reviewWindow},cycle:view.strategyCycle,failure:view.failure};
 if(process.argv.includes('--continuation-only')||tailDirectory){
  report.phase='authorized_current_proposal_continuation';
  const policy={authorizationId:'engineering-e29-current-proposal-once',
   sourceReviewResultRef:'5f26cd7658aec29e0e194cbac9424f9fe8014cce0670d4bc7b792072690b3331'};
  const previousWork=copy(state.work),previousDraft=state.draftRef;
  const response=tailDirectory?null:await journey.recoverComparison(id,policy),recovery=response?.recovery;
  const owner=tailDirectory?state.work.find(w=>w.id.endsWith(':authorized-value-revision')):state.work.find(w=>w.id===recovery.authorWorkId);
  if(!tailDirectory){
  assert.equal(recovery.additionalReviewLimit,1);assert.equal(recovery.previousReviewCount,3);
  assert.equal(owner.inputs.decisionValueReview.scopeUsage,'historical_reference');
  assert.equal(owner.inputs.comparisonOwnerReturn.value.decisionValueResultRef,policy.sourceReviewResultRef);
  assert(owner.inputs.comparisonOwnerReturn.value.findings.some(c=>c.requiredDecisions?.some(q=>q.includes('concrete Builder-legal'))));
  assert.equal(owner.inputs.comparisonReviewAuthorization.value.expectedPlanHash,state.scope.plan);
  const window=rosterComparisonValueReviewWindowV1({state,source:{...source,authorWorkId:owner.id}});
  assert.equal(window.nextAttempt,4);assert.equal(window.maximumAttempts,4);
  assert.deepEqual(state.work.filter(w=>w.id!==owner.id),previousWork);assert.equal(state.draftRef,previousDraft);
  const repeated=await journey.recoverComparison(id,policy);assert.equal(repeated.recovery.alreadyAuthorized,true);
  assert.equal(state.work.filter(w=>w.inputs?.comparisonReviewAuthorization?.value?.authorizationId===policy.authorizationId).length,1);
  report.checks.push('当前r15与superseded r13最后审核精确绑定，仅一个作者和第4次审核额度，重复同授权幂等');
  }else report.checks.push('复用iQwlAz已过授权/窗口/幂等前段，仅续原作者请求尾；不重发授权');
  await lastRun.advance({concurrency:1});
  await fs.writeFile(path.join(out,'continuation-checkpoint.json'),JSON.stringify({state,artifacts:[...memory],captured})+'\n');
  const assignment=captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment?.workId,owner.id);assert.equal(assignment.inputs.wholeDraft.value.revision,15);
  assert.equal(assignment.inputs.comparisonOwnerReturn.value.decisionValueResultRef,policy.sourceReviewResultRef);
  assert(assignment.inputs.comparisonOwnerReturn.value.findings.some(c=>c.requiredDecisions?.length));
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  const beforeCold=copy(state.work),cold=await makeJourney();await cold.read(id);
  assert.deepEqual(state.work,beforeCold);assert.equal(state.draftRef,previousDraft);
  report.checks.push('实际作者请求含当前完整r15及未答替代选择；Provider前停止，冷读取无重派发/改稿');
  report.status='passed';
 }else{
 assert.equal(inner.status,'stopped');assert.equal(inner.reviewWindow.nextAttempt,4);assert.equal(inner.reviewWindow.maximumAttempts,3);
 assert.equal(view.strategyCycle.comparisonStopped,true,'Actual stopped value review must reach Product status');
 assert.equal(view.strategyCycle.status,'comparison_stopped');
 assert.equal(view.strategyCycle.comparisonStop.reason,'comparison_value_review_limit');
 assert.equal(view.strategyCycle.comparisonStop.authorWorkId,source.authorWorkId);
 assert.equal(view.strategyCycle.comparisonStop.round,3);
 assert.equal(view.failure.code,'ROSTER_DECISION_RECONCILIATION_REQUIRED');
 assert.equal(view.failure.previousFailure.code,'ROSTER_DECISION_NO_READY_WORK');
 assert.equal(view.readyForRelease,false);assert.equal(view.formalPlanAccepted,false);
 report.checks.push('原C停止的3次比较价值审核→同源cycle→实际Product读取；保留旧NO_READY，不误报等待作者/批准');
 const run=await makeRun(),beforeWork=copy(state.work),beforeDraft=state.draftRef;
 const progress=await progressRosterProductComparisonV1({run,state,draft,cycle:view.strategyCycle,allowDecision:true});
 assert.deepEqual(progress.scheduled,[]);assert.equal(progress.decisionValueStatus,'stopped');
 assert.deepEqual(state.work,beforeWork);assert.equal(state.draftRef,beforeDraft);
 const cold=await makeJourney(),coldView=await cold.read(id);
 assert.deepEqual(coldView.strategyCycle,view.strategyCycle);assert.deepEqual(coldView.failure,view.failure);
 assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
 report.checks.push('同Product推进不增加第四次审核、不改稿/队列；冷读取仍准确停止，无模型/工具执行');
 // A stale author cannot make the current Plan inherit this stop just because
 // its historical cycle id happens to match. No fabricated passed review.
 const stale=copy(state),author=stale.work.find(w=>w.id===source.authorWorkId);author.bindings.plan='stale';
 const staleCycle=await assessRosterProductHypothesisCycleV1({state:stale,draft,readArtifact:store.get});
 assert.equal(staleCycle.comparisonStop?.reason=== 'comparison_value_review_limit',false);
 report.checks.push('错Plan来源负例不冒充当前提案的比较停止');report.status='passed';
 }
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);assert.deepEqual(await fs.readFile(metadataPath),metadataBytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,status:report.status,checks:report.checks,error:report.error}));
