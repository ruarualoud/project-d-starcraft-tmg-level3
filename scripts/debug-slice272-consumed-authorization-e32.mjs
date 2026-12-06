// C fourth review consumed its one-off grant; a NEW user grant must work
// without renewing the old grant, dropping history or stacking active grants.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {rosterComparisonValueReviewWindowV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const base=path.join(root,'build/slice272-product-generation-v645-4NftZx/workspace');
const id='decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const dir=path.join(base,'decision-workflows',id),metadataPath=path.join(base,'decision-product-journeys',id,'journey.json');
const bytes=await fs.readFile(path.join(dir,'workflow.json')),metadataBytes=await fs.readFile(metadataPath);
const original=JSON.parse(bytes),out=await fs.mkdtemp(path.join(root,'build/slice272-consumed-authorization-e32-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 let state=copy(original),captured=null,stop=false,lastRun;state.events=[];
 const memory=new Map(),get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
 const store={load:async()=>copy(state),save:async s=>{state=copy(s);},
  get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
  put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 const deny=()=>{report.nativeCalls++;assert.fail('No Native execution');};
 const descriptor=await get(original.evidence.find(e=>e.id==='tool-contract:f78f94e6356987e1fe12599a20a1982055c55a6a0f3c4718df0f0b10a256e94f').artifactRef);
 const participants=await get(original.evidence.find(e=>e.id==='participant-source:366c1312c7abfff06fa5961aaed997a7cf323f5a9d134ab879d08cc721fa75bc').artifactRef);
 const lab={...Object.fromEntries(descriptor.operations.map(row=>[row.method,deny])),
  labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),
  describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),
  ...(descriptor.mapQueries?{describeMapQueries:()=>copy(descriptor.mapQueries)}:{})};
 const makeRun=async()=>lastRun=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e32-grant-only',
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},laboratory:lab,
  builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
  deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider execution');}}});
 const folder=path.join(out,'journeys',id);await fs.mkdir(folder,{recursive:true});await fs.writeFile(path.join(folder,'journey.json'),metadataBytes);
 const makeJourney=()=>createRosterDecisionProductJourneyV1({directory:path.dirname(folder),openWorkflow:makeRun,
  prepareSeed(){assert.fail('No initialization');},liveAvailable:()=>false});
 const journey=await makeJourney(),before=copy(state),view=await journey.read(id);
 assert.equal(view.strategyCycle.comparisonStopped,true);
 const policy={authorizationId:'engineering-e32-after-consumed-grant-once',
  sourceReviewResultRef:'5cb347191281148dde30eb4fb2b09010c1bb2595f9f0cb18bc1637749e74dd5c'};
 // --tail reconstructs only the in-memory setup; ZNEPVj already proved the
 // grant/window/history/idempotency assertions. Do not repeat those gates.
 const tailOnly=process.argv.includes('--tail');
 const response=await journey.recoverComparison(id,policy),recovery=response.recovery;
 const owner=state.work.find(w=>w.id===recovery.authorWorkId);
 await fs.writeFile(path.join(out,'grant-checkpoint.json'),JSON.stringify({state,artifacts:[...memory]})+'\n');
 if(!tailOnly){
 assert.equal(recovery.additionalReviewLimit,1);assert.equal(recovery.previousReviewCount,4);
 assert.equal(owner.inputs.comparisonOwnerReturn.value.decisionValueResultRef,policy.sourceReviewResultRef);
 const source=await resolveRosterComparisonDesignRequestV1({state:before,cycle:view.strategyCycle,readArtifact:store.get});
 const window=rosterComparisonValueReviewWindowV1({state,source:{...source,authorWorkId:owner.id}});
 assert.equal(window.nextAttempt,5);assert.equal(window.maximumAttempts,5);
 assert.deepEqual(state.work.filter(w=>w.id!==owner.id),before.work);assert.equal(state.draftRef,before.draftRef);
 report.checks.push('真实Product新授权仅新增当前作者和第5审额度，原四审/旧授权/稿逐值保持');
 const repeated=await journey.recoverComparison(id,policy);assert.equal(repeated.recovery.alreadyAuthorized,true);
 await assert.rejects(journey.recoverComparison(id,{...policy,sourceReviewResultRef:'wrong-source'}),{code:'ROSTER_COMPARISON_AUTHORIZATION_SOURCE_MISMATCH'});
 await assert.rejects(journey.recoverComparison(id,{...policy,authorizationId:'stacked-grant'}),{code:'ROSTER_COMPARISON_VALUE_ALREADY_AUTHORIZED'});
 report.checks.push('同授权幂等；错源和未消费授权叠加仍拒绝');
 }else report.reusedPassedEvidence='slice272-consumed-authorization-e32-ZNEPVj';
 // Restore only the isolated pre-grant fixture to demonstrate that a review
 // which did NOT consume the grant cannot open another allowance.
 const granted=copy(state);state=copy(before);
 const review=state.work.find(w=>w.resultRef===policy.sourceReviewResultRef);
 delete review.comparisonReviewAuthorizationId;
 await assert.rejects((await makeJourney()).recoverComparison(id,policy),{code:'ROSTER_COMPARISON_VALUE_ALREADY_AUTHORIZED'});
 state=granted;
 report.checks.push('没有源授权消费凭据的旧审核不能被当作已消费');
 await makeRun();await lastRun.advance({concurrency:1});
 await fs.writeFile(path.join(out,'checkpoint.json'),JSON.stringify({state,artifacts:[...memory],captured})+'\n');
 const assignment=captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(assignment?.workId,owner.id);assert.equal(assignment.inputs.wholeDraft.value.revision,15);
 assert.equal(assignment.inputs.comparisonOwnerReturn.value.decisionValueResultRef,policy.sourceReviewResultRef);
 assert.equal(assignment.inputs.comparisonReviewAuthorization.value.previousAttemptCount,4);
 const beforeCold=copy(state.work);await (await makeJourney()).read(id);
 assert.deepEqual(state.work,beforeCold);assert.equal(state.draftRef,before.draftRef);
 assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
 report.checks.push('实际作者请求收到r15全文与第四审意见；冷读取不重复调度/改稿');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);assert.deepEqual(await fs.readFile(metadataPath),metadataBytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));
