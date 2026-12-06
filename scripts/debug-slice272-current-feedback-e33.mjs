// Actual C current-Plan feedback must not trigger another old-Plan reminder.
// No Provider, Native execution, production writes or historical gate reruns.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {assessRosterProductHypothesisCycleV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {assessRosterComparisonValueReviewV1} from '../packages/roster-strategist/roster-comparison-value-review-v1.mjs';
import {rosterComparisonProgressDeliveryRepairV1} from '../packages/roster-strategist/roster-comparison-plan-continuity-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=path.join(root,'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2');
const bytes=await fs.readFile(path.join(dir,'workflow.json')),original=JSON.parse(bytes);
const out=await fs.mkdtemp(path.join(root,'build/slice272-current-feedback-e33-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
 let state=copy(original),captured=null,stop=false;state.events=[];
 const memory=new Map(),get=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
 const store={load:async()=>copy(state),save:async s=>{state=copy(s);},
  get:async ref=>memory.has(ref)?copy(memory.get(ref)):get(ref),
  put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 const draft=await store.get(state.draftRef),cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:store.get});
 const source=await resolveRosterComparisonDesignRequestV1({state,cycle,readArtifact:store.get});
 const value=await assessRosterComparisonValueReviewV1({state,draft,source,readArtifact:store.get});
 const completedOnly=process.argv.includes('--completed-review');
 if(completedOnly){
  assert.equal(value.status,'rejected','A newly completed review must not invalidate the earlier feedback delivered to its author');
  assert.equal(value.reviewAttempt,5);assert.equal(value.reviewWindow.maximumAttempts,5);
  assert.equal(value.reviewResultRef,'e29502465bc1e08bd6ef84e4c3e268b99156fd141de05e6cf9bf70e62f3122f9');
  report.checks.push('已完成第五审被识别为其实际未准出结论，不退回旧历史提醒');
 }else{
 assert.equal(value.status,'required','Current exact feedback was delivered; next stage must be the one authorized review');
 assert.equal(value.reviewWindow.nextAttempt,5);assert.equal(value.reviewWindow.maximumAttempts,5);
 report.checks.push('真实当前作者已接第四审，旧Plan历史不再重复退作者，第5审仍必须执行');
 for(const kind of ['wrong-feedback-ref','stale-plan','wrong-original-proposal']){
  const bad=copy(state),author=bad.work.find(w=>w.id===source.authorWorkId);
  if(kind==='wrong-feedback-ref')author.inputs.comparisonOwnerReturn.value.decisionValueResultRef='wrong';
  if(kind==='stale-plan')bad.work.find(w=>'role:'+w.id===author.inputs.decisionValueReview.id).bindings.plan='stale';
  if(kind==='wrong-original-proposal')author.inputs.comparisonOwnerReturn.value.originalDecision={wrong:true};
  assert(await rosterComparisonProgressDeliveryRepairV1({state:bad,source,readArtifact:store.get}),kind);
 }
 report.checks.push('错反馈来源、旧Plan、错原提案均不能豁免历史交付');
 }
 const deny=()=>{report.nativeCalls++;assert.fail('No Native');};
 const descriptor=await get(original.evidence.find(e=>e.id==='tool-contract:f78f94e6356987e1fe12599a20a1982055c55a6a0f3c4718df0f0b10a256e94f').artifactRef);
 const participants=await get(original.evidence.find(e=>e.id==='participant-source:366c1312c7abfff06fa5961aaed997a7cf323f5a9d134ab879d08cc721fa75bc').artifactRef);
 const lab={...Object.fromEntries(descriptor.operations.map(row=>[row.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),
  readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),
  ...(descriptor.mapQueries?{describeMapQueries:()=>copy(descriptor.mapQueries)}:{})};
 const makeRun=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e33-current-feedback',
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},laboratory:lab,
  builderPort:{evaluateRosterCandidate:deny},createDraftContext:deny,
  deliberation:{deliberate(){report.providerCalls++;assert.fail('No Provider');}}});
 const run=await makeRun(),before=copy(state.work),draftRef=state.draftRef;
 if(completedOnly){
  const id=state.id??path.basename(dir),folder=path.join(out,'journeys',id);
  await fs.mkdir(folder,{recursive:true});
  await fs.copyFile(path.join(dir,'../../decision-product-journeys',id,'journey.json'),path.join(folder,'journey.json'));
  const makeJourney=()=>createRosterDecisionProductJourneyV1({directory:path.dirname(folder),openWorkflow:makeRun,
   prepareSeed(){assert.fail('No initialization');},liveAvailable:()=>false});
  const view=await (await makeJourney()).read(id);
  assert.equal(view.strategyCycle.comparisonStopped,true);assert.equal(view.strategyCycle.comparisonStop.round,5);
  assert.equal(view.formalPlanAccepted,false);assert.equal(view.readyForRelease,false);
  const cold=await (await makeJourney()).read(id);assert.deepEqual(cold.strategyCycle,view.strategyCycle);
  assert.deepEqual(state.work,before);assert.equal(state.draftRef,draftRef);
  report.checks.push('同Product读取及冷恢复明确5/5停止；无第6审/重复作者/稿变化');
  report.status='passed';
 }else{
 const requested=await run.requestComparisonDecisionValueReview({cycleId:cycle.id,authorWorkId:source.authorWorkId});
 const review=state.work.find(w=>w.comparisonValueAuthorWorkId===source.authorWorkId);
 assert(review);assert.equal(review.reviewAttempt,5);assert.equal(review.comparisonReviewAuthorizationId,'user-authorized-C-post-E30-E32-once-20261030');
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:review.id});
 await fs.writeFile(path.join(out,'checkpoint.json'),JSON.stringify({state,artifacts:[...memory],captured})+'\n');
 const assignment=captured?.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(assignment?.workId,review.id);assert.equal(assignment.inputs.decisionValueContext.value.source.authorWorkId,source.authorWorkId);
 assert.deepEqual(assignment.inputs.decisionValueContext.value.proposal,source.request);
 for(const w of before)assert.deepEqual(state.work.find(row=>row.id===w.id),w);
 assert.equal(state.draftRef,draftRef);
 const cold=await makeRun(),coldState=await cold.inspect();assert.deepEqual(coldState.work,state.work);
 assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
 report.checks.push('实际Product复审入队与请求绑定新作者提案和第5审授权；旧待办/四审/稿保留，冷构造无执行');
 report.requested=requested;report.status='passed';
 }
}catch(e){report.status='failed';report.error={message:e.message,code:e.code,stack:e.stack?.split('\n').slice(0,6)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(dir,'workflow.json')),bytes);
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));
