// Concrete B defect: a completed focused repair Run is not a product Journey.
// Same Product Module and immutable real B evidence, isolated checkpoint only.
// Capture-only Provider is not a model result or a strategy acceptance proof.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {ROSTER_PLANNING_WORKSPACE_API_PREFIX as prefix} from '../packages/roster-planning-workspace/roster-planning-workspace-http-v1.mjs';
import {assessRosterProductHypothesisCycleV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const sourceRun=root+'/build/slice272-resource-author-c28-FQEHDv';
const runId='resource-author-slice272-resource-author-c28-FQEHDv';
const source=sourceRun+'/workspace/decision-workflows/'+runId;
const read=file=>fs.readFile(file,'utf8').then(JSON.parse);
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const sourceInfo=await read(sourceRun+'/source.json');
const parent=sourceInfo.source.split('/workspace/')[0],parentId=path.basename(sourceInfo.source);
const parentMeta=await read(parent+'/workspace/decision-product-journeys/'+parentId+'/journey.json');
const config=await read(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json');
const setup=parentMeta.seed.setup;
const dispatchOnly=process.argv[2]==='--dispatch-isolated';
const continuation=process.argv[2]==='--continue-from'?path.resolve(process.argv[3]??''):null;
if(continuation)assert.ok(continuation.startsWith(root+'/build/slice272-product-registration-e10-'),'only an E10 isolated fixture may be continued');
const output=continuation??await fs.mkdtemp(root+'/build/slice272-product-registration-e10-');
const dataDirectory=output+'/workspace',target=dataDirectory+'/decision-workflows/'+runId;
if(!continuation){
await fs.mkdir(target+'/artifacts',{recursive:true});
await fs.copyFile(source+'/workflow.json',target+'/workflow.json');
for(const name of await fs.readdir(source+'/artifacts')){
  if(/^[a-f0-9]{64}\.json$/u.test(name))await fs.link(source+'/artifacts/'+name,target+'/artifacts/'+name);
}
await fs.mkdir(dataDirectory+'/laboratory-sources',{recursive:true});
for(const name of await fs.readdir(sourceRun+'/workspace/laboratory-sources'))
  await fs.link(sourceRun+'/workspace/laboratory-sources/'+name,dataDirectory+'/laboratory-sources/'+name);
}
const report={schema:'slice272_product_registration_e10_v1',status:'running',source,sourceDraftRef:original.draftRef,
  sourceRevision:original.draftRevision,checks:[],providerCalls:0,productionWrites:0,roomStarted:false,
  actualSavedBUsed:true,acceptedPlanProduced:false};
let product,captured=0,pauseRequested;
const factory={createForRun:async()=>({deliberate:async request=>{
  captured++;
  const ordinal=captured;
  // Do not await a Run read from inside the operation holding that Run.
  pauseRequested??=product.decisionJourney.pause(runId);
  await fs.writeFile(output+(ordinal===1?'/next-request.json':`/next-request-${ordinal}.json`),JSON.stringify(request,null,2));
  // A labelled injected transport boundary: no synthetic strategic reply.
  throw Object.assign(Error('E10_OFFLINE_REQUEST_CAPTURE'),{code:'E10_OFFLINE_REQUEST_CAPTURE',dispatchOutcome:'not_dispatched'});
}})};
const options={root,dataDirectory,fixtureRoot:config.fixtureRoot,mapConfiguration:await read(config.mapConfigurationFile),deliberationFactory:factory};
const note=(name,details={})=>report.checks.push({name,...details});
const http=(method,suffix,body)=>product.handle({method,pathname:prefix+'/workflows/'+runId+suffix,...(body?{body}:{})});
try{
  product=await createRosterPlanningProductModuleV1(options);
  const input={runId,setup,expectedRevision:original.draftRevision,expectedDraftRef:original.draftRef};
  if(!dispatchOnly){
  if(!continuation){
  const missing=await http('GET','');
  assert.equal(missing.response.reason,'ROSTER_DECISION_JOURNEY_NOT_FOUND');
  note('actual_product_cannot_read_existing_repair_run',{httpStatus:missing.status});
  const run=await product.openDecisionWorkflow({runId,setup});
  const state=await run.inspect(),draft=await run.currentDraft();
  const assessment=await run.finalAssessment();
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:run.readArtifact});
  await fs.writeFile(output+'/before-assessment.json',JSON.stringify({assessment,cycle},null,2));
  note('actual_current_comparison_not_complete',{comparisonResolved:cycle.comparisonResolved,ownerReturned:cycle.ownerReturned});
  assert.equal(typeof product.registerExistingDecisionWorkflow,'function','B needs the product-owned existing-Run registration, not a hand-written journey.json');
  await assert.rejects(()=>product.registerExistingDecisionWorkflow({...input,expectedRevision:state.draftRevision-1}),/ROSTER_DECISION_REGISTRATION_STALE/u);
  await assert.rejects(()=>product.registerExistingDecisionWorkflow({...input,expectedDraftRef:'0'.repeat(64)}),/ROSTER_DECISION_REGISTRATION_STALE/u);
  await assert.rejects(()=>product.registerExistingDecisionWorkflow({...input,setup:{...setup,opponentFactionRecordKey:'tactical_cards:daelaam'}}));
  assert.equal((await http('GET','')).status,404,'invalid admission must not create a job');
  assert.deepEqual(await product.decisionJourney.list(),[],'a rejected registration must not break product listing');
  const beforeRegistration=await fs.readFile(target+'/workflow.json');
  const activeFixture=JSON.parse(beforeRegistration);
  const activeWork=activeFixture.work.find(work=>work.status==='evidence_ready');
  activeWork.status='running';
  await fs.writeFile(target+'/workflow.json',JSON.stringify(activeFixture));
  try{
    await assert.rejects(()=>product.registerExistingDecisionWorkflow(input),/ROSTER_DECISION_REGISTRATION_WRITER_BUSY/u);
  }finally{await fs.writeFile(target+'/workflow.json',beforeRegistration);}
  note('wrong_identity_setup_and_active_writer_refused',{injectedActiveWork:true});
  const registered=await product.registerExistingDecisionWorkflow(input);
  assert.equal(registered.workflowId,runId);
  assert.equal(registered.draftRevision,original.draftRevision);
  assert.deepEqual(registered.draft,await read(source+'/artifacts/'+original.draftRef+'.json'));
  const after=await read(target+'/workflow.json');
  assert.equal(after.draftRef,original.draftRef);
  assert.equal(after.work.length,state.work.length);
  for(const old of state.work)assert.deepEqual(after.work.find(w=>w.id===old.id),old,'registration cannot change any work/counter/result');
  assert.equal(captured,0);
  note('registration_preserves_actual_draft_and_all_work',{revision:after.draftRevision,workCount:after.work.length});
  }else{
    const previous=await read(output+'/result.json');
    assert.equal(previous.status,'failed');
    assert.ok(previous.checks.some(check=>check.name==='registration_preserves_actual_draft_and_all_work'));
    note('resume_failed_tail_only',{passedPrefix:'result.json',previousError:previous.error.message});
  }
  await product.registerExistingDecisionWorkflow(input);
  await product.registerExistingDecisionWorkflow(input);
  const trace=await product.decisionJourney.trace(runId);
  assert.equal(trace.filter(e=>e.kind==='existing_workflow_registered').length,1);
  const rejected=await http('POST','/accept',{expectedRevision:original.draftRevision});
  assert.equal(rejected.response.reason,'ROSTER_DECISION_STRATEGY_COMPARISON_REQUIRED','six review returns cannot bypass unresolved comparison');
  note('existing_release_gate_preserves_unfinished_comparison',{reason:rejected.response.reason});
  await product.closeDecisionWorkflows();
  product=await createRosterPlanningProductModuleV1(options);
  const cold=await http('GET','');
  assert.equal(cold.response.workflow.draftRevision,original.draftRevision);
  assert.equal(cold.response.workflow.formalPlanAccepted,false);
  assert.equal(captured,0);
  note('cold_product_read_same_run_no_model_or_initialization');
  }else{
    // Reusing only a snapshot would replay the old fixture's pending journal.
    // Keep that failed fixture intact. This fresh isolated setup has no such
    // journal; registration here is setup, not a repeat of its passed gates.
    await product.registerExistingDecisionWorkflow(input);
    note('dispatch_only_fresh_isolation',{priorPassedChecks:'registered/idempotent/release-refusal/cold-read',
      originalCheckpointCopied:true,oldFixtureRewritten:false});
  }
  const started=await http('POST','/run');
  assert.equal(started.status,202);
  const deadline=Date.now()+120000;
  while(captured===0&&Date.now()<deadline){
    const current=await http('GET','');
    if(!current.response.workflow.running)throw Error('E10_NO_NEXT_ROLE: '+JSON.stringify(current.response.workflow.failure));
    await delay(100);
  }
  assert.ok(captured>=1&&captured<=2,'capture only the current product batch; no later work or real Provider');
  await product.closeDecisionWorkflows();
  await pauseRequested;
  const request=await read(output+'/next-request.json');
  assert.equal(request.sessionId,runId);
  const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.ok(assignment?.workId&&assignment.role);
  note('same_http_scheduler_dispatches_next_role',{workId:assignment.workId,role:assignment.role,
    capturedOnly:true,providerReplyInjected:false});
  assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes,'original B must remain byte-for-byte unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code??error.message,message:error.message,
  stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
finally{
  await product?.closeDecisionWorkflows();
  report.capturedRequests=captured;
  report.sourceStateUnchanged=createHash('sha256').update(await fs.readFile(source+'/workflow.json')).digest('hex')===createHash('sha256').update(bytes).digest('hex');
  await fs.writeFile(output+(dispatchOnly?'/result-dispatch.json':continuation?'/result-continuation.json':'/result.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({output,...report}));
}
