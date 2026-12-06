import {projectRosterFinalFactPolicyAssignmentV1,withRosterFinalFactPolicyV1} from '../packages/roster-strategist/roster-final-fact-policy-v1.mjs';
import fs from 'node:fs/promises';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {projectRosterReviewObligationsV1} from '../packages/roster-strategist/roster-role-communication-v1.mjs';
import {withRosterCurrentQuestionHistoryV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const rebuild=process.argv.includes('--rebuild-unfinished-fixture'),factPolicy=process.argv.includes('--fact-policy');
const queued=process.argv.includes('--queued-policy');
const reportFile=out+(queued?'/product-queued-policy.json':factPolicy?'/product-fact-policy.json':'/product.json');
const workspace=out+(queued?'/product-queued-policy/workspace':factPolicy?'/product-fact-policy/workspace':rebuild?'/product-rebuilt/workspace':'/product/workspace'),isolated=workspace+'/decision-workflows/'+c.id,journeyDirectory=workspace+'/decision-product-journeys';
const previous=await read(reportFile).catch(()=>null);
const report={...previous,status:'running',checks:previous?.checks??[],realProviderCalls:0,nativeExperiments:0,readOnlyQueries:previous?.readOnlyQueries??0,injectedCalls:previous?.injectedCalls??0};delete report.failure;
const save=()=>fs.writeFile(reportFile,JSON.stringify(report,null,2));
const mark=async s=>{report.checks.push(s);await save();console.log(s);};
let product,journey,secure,run,phase='positive',latestRequest,stop=false;
const versions={positive:queued?'final-review:r31:plan_continuity:round6':'final-review:r31:plan_continuity:round5',negative:'final-review:r31:map_and_arrival:round4'};
try{
 const originalBytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(originalBytes);
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  await fs.mkdir(journeyDirectory+'/'+c.id,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',journeyDirectory+'/'+c.id+'/journey.json');
  await fs.writeFile(out+(factPolicy?'/fixture-policy-provenance.json':rebuild?'/fixture-rebuilt-provenance.json':'/fixture-provenance.json'),JSON.stringify({source,sourceHash:hash(originalBytes),offlineOnly:true,productionAuthorization:false,rebuildOf:rebuild?out+'/product/workspace':null,originalFailedFixturePreserved:true}));
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(journeyDirectory+'/'+c.id+'/journey.json');
 const originalReply=(await read(source+'/artifacts/5d9a0baa1fd4cac64b52fab051dce9cc4e0d64a6ec893e176106d1aac6599db0.json')).output;
 const counts={positive:0,negative:0};
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e221-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'e221-offline'}),close:async()=>{},send:async()=>{
   assert(++counts[phase]<=3,'Offline source-read/confirmation fixture must not loop');
    // Retained feedback is historical; verify this response against the actual saved request below.
   const inputs=latestRequest.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
   const assigned=inputs.review.value.obligations;
   const nativeInputs=(await read(isolated+'/workflow.json')).work.find(w=>w.id===versions[phase]).inputs;
   const handles=projectRosterReviewObligationsV1({role:'roster_workflow_final_review',inputs:nativeInputs});
   let output;
   if(phase==='positive'){
    const checks=assigned.map(o=>{const nativeId=handles.byHandle.get(o.checkId);const check=originalReply.checks.find(q=>q.checkId===nativeId);assert(check,'No saved answer for '+o.checkId);return {...structuredClone(check),checkId:o.checkId,...(factPolicy?{assessment:{kind:nativeId==='plan_continuity'?'strategy_advice':'consistent',claimQuote:''},...(nativeId==='plan_continuity'?{verdict:'requires_revision',publicReason:'OFFLINE policy calibration: reviewer prefers a different strategy, but identifies no current factual error. Preserve this opinion without a release veto.'}:{})}:{})};});
    assert(checks.every(q=>!q.dataQuestions?.some(d=>d.classification==='necessary_fact'||d.classification==='author_decision')));
    output={action:'finish',publicReason:'OFFLINE E221 injection: reuse the exact saved answers for unchanged assigned facts; current future conditions remain unproven. This is engineering evidence, not a real model verdict.',reads:[],catalogueQueries:[],checks};
   }else{
    assert.equal(assigned.length,1);
     const st=await read(isolated+'/workflow.json'),draft=await read(isolated+'/artifacts/'+st.draftRef+'.json');
     const builderNumber=st.evidence.findIndex(e=>e.id==='draft:r31:builder')+1;
     assert(builderNumber>0);
    output={action:'finish',publicReason:'OFFLINE NEGATIVE INJECTION: reject a current map fact. Author future-condition labels must not waive this current-domain rejection.',reads:[],catalogueQueries:[],checks:[{
     checkId:assigned[0].checkId,verdict:'requires_revision',publicReason:'OFFLINE NEGATIVE INJECTION: a current map assertion conflicts with its source. This synthetic rejection tests the current-domain release gate; it does not report an actual map error.',evidenceNumbers:factPolicy?[builderNumber]:[],conditions:[],dataQuestions:[],
      ...(factPolicy?{assessment:{kind:'current_fact_conflict',claimQuote:draft.plan.publicSummaryText}}:{})}]};
   }
   const shape=validate(latestRequest.responseFormat.schema,output);assert(shape.ok,JSON.stringify(shape.issues));
   console.log(JSON.stringify({stage:'offline-reply',phase,call:counts[phase],checks:output.checks.length}));
   report.injectedCalls++;await fs.writeFile(out+'/'+(factPolicy?'policy-':rebuild?'rebuilt-':'')+phase+'-reply-'+counts[phase]+'.json',JSON.stringify(output));await save();
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root:process.cwd(),fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onTool:async v=>{if(['inspect','mission_scoring'].includes(v.operation))report.readOnlyQueries++;else{report.nativeExperiments++;throw Error('NO_NATIVE_EXPERIMENT_ALLOWED');}},
   onRequest:async request=>{
    assert.equal(request.roleCommunication.workId,versions[phase],'Only the affected review can request an offline reply');
    latestRequest=request;await fs.writeFile(out+'/'+(rebuild?'rebuilt-':'')+phase+'-request-'+(counts[phase]+1)+'.json',JSON.stringify(request));
    if(phase==='positive'&&!queued&&!report.checks.includes('actual v3 request receives current author dispositions and all five domain reviews')){
     const inputs=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
     assert.equal(inputs.review.value.carriedQuestionResolutionVersion,3);
      if(factPolicy){assert.equal(request.finalFactReviewState?.version,1);assert.equal(inputs.review.value.finalFactPolicyVersion,1);assert(request.userMessage.includes('不是策略考试'));assert.equal(inputs.review.value.obligations.length,14);}
     const ledger=inputs.carriedQuestionHistory.value;assert.equal(ledger.factsApproved,false);
     const future=ledger.entries.filter(e=>e.currentDisposition?.classification==='future_condition');assert.equal(future.length,4);
     for(const q of future){assert(!inputs.review.value.obligations.some(o=>o.question===q.question));
      const delivered=inputs.currentQuestionDispositionContext.value.entries.find(e=>e.question===q.question);
      assert.equal(delivered?.sourceWorkId,q.currentDisposition.sourceWorkId);assert.equal(delivered?.availability,'delivered');assert.equal(delivered.decisionRecordedForCurrentDraft,true);
     }
     assert.equal(inputs.currentDomainReviewContext.value.entries.filter(e=>e.availability==='delivered').length,5);
     await mark('actual v3 request receives current author dispositions and all five domain reviews');
    }
   }});
  journey=await createRosterDecisionProductJourneyV1({directory:journeyDirectory,liveAvailable:()=>true,openWorkflow:async()=>run});
 };
 const drive=async()=>{await journey.start(c.id);const until=Date.now()+600000;while((await journey.read(c.id)).running&&Date.now()<until)await new Promise(r=>setTimeout(r,300));const status=await journey.read(c.id);assert(!status.running,'Offline product must reach a durable boundary');return status;};
 await open();
 if(queued){
  assert(factPolicy,'Reuse only the saved policy fixture, not a fresh historical copy');
  const before=await run.inspect(),old=before.work.find(w=>w.id==='final-review:r31:plan_continuity:round5');
  assert(old?.resultRef);const inputs=structuredClone(old.inputs);
  delete inputs.review.value.finalFactPolicyVersion;delete inputs.review.value.releasePolicy;
  const assignment={role:old.role,inputs};
  for(const legacy of [{version:1,turn:1,calls:[{requestRef:'old'}]},
    {version:1,turn:0,calls:[],pending:{requestRef:'unreturned-old'}},
    {version:1,turn:0,calls:[],revalidateReplyRef:'saved-old'}]){
    assert.equal(projectRosterFinalFactPolicyAssignmentV1(assignment,legacy),assignment);
    assert.equal(legacy.finalFactPolicyVersion,undefined);
  }
  if(!before.work.some(w=>w.id===versions.positive))await journey.withWorkflowWriter(c.id,()=>run.enqueue([{
    id:versions.positive,role:old.role,reviewDomain:old.reviewDomain,reviewRound:6,
    draftRevision:before.draftRevision,bindings:before.scope,inputs}]));
  await drive();const after=await run.inspect(),work=after.work.find(w=>w.id===versions.positive);
  assert.equal(work.status,'evidence_ready');assert.equal(work.inputs.review.value.finalFactPolicyVersion,undefined);
  assert.equal(work.operationState.finalFactPolicyVersion,1);
  for(const call of work.operationState.calls){const req=await read(isolated+'/artifacts/'+call.requestRef+'.json');
    assert.equal(req.finalFactReviewState.version,1);
    assert.equal(req.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.review.value.finalFactPolicyVersion,1);}
  const body=await read(isolated+'/artifacts/'+work.resultRef+'.json');
  assert(body.value.checks.every(q=>q.releaseAssessment?.version===1));
  await mark('queued first-dispatch adopts current policy and retains it through product reply consumption');
  assert.equal((await run.finalAssessment()).readyForRelease,true,'The isolated queue has no unrelated injected factual veto');
  await mark('old paid/pending/revalidation contracts preserved; queued review reaches outer product boundary');
  await journey.close();journey=null;await product.closeDecisionWorkflows();product=null;await open();
  const cold=await run.inspect();assert.equal(cold.work.find(w=>w.id===versions.positive).resultRef,work.resultRef);
  assert.equal(cold.work.find(w=>w.id===versions.positive).operationState.finalFactPolicyVersion,1);
  assert.equal(cold.draftRef,before.draftRef);assert.equal(cold.acceptanceGranted,false);
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(originalBytes));
  await mark('cold product keeps adopted version and original production untouched');
 }else{
 if(!report.checks.includes('product consumes v3 review and reaches ready_for_release without recreating historical questions')){
  const state=await run.inspect(),old=state.work.find(w=>w.id===c.reviewId),readiness=await run.readiness();
  const currentInputs=withRosterCurrentQuestionHistoryV1(old.inputs,{state,readiness});
   const inputs=factPolicy?withRosterFinalFactPolicyV1(currentInputs):currentInputs;
  if(!state.work.some(w=>w.id===versions.positive))await journey.withWorkflowWriter(c.id,()=>run.enqueue([{id:versions.positive,role:old.role,reviewDomain:old.reviewDomain,reviewRound:5,draftRevision:state.draftRevision,bindings:state.scope,inputs}]));
  const transportState=(await run.inspect()).work.find(w=>w.id===versions.positive)?.operationState;
  if(transportState?.pending&&!transportState.retryProviderDispatch){await journey.recoverProvider(c.id,{authorizationId:'e221-offline-fixture-source-projector-recovery-once',allowUnknownCharge:true});}
  const status=await drive(),assessment=await run.finalAssessment();
  await fs.writeFile(out+(factPolicy?'/policy-positive-assessment.json':'/positive-assessment.json'),JSON.stringify({status,assessment}));
  assert.equal(status.status,'ready_for_release',JSON.stringify(status.failure??assessment.semanticIssues));assert.equal(assessment.readyForRelease,true);
  const stateAfter=await run.inspect(),review=stateAfter.work.find(w=>w.id===versions.positive);assert.equal(review.status,'evidence_ready');
  assert.equal(assessment.reviewRefs.length,6);assert.equal(stateAfter.draftRef,original.draftRef);assert.equal(stateAfter.acceptanceGranted,false);
  report.positiveResultRef=review.resultRef;report.positiveDraftRef=stateAfter.draftRef;
  if(factPolicy){const body=await read(isolated+'/artifacts/'+review.resultRef+'.json');const opinion=body.value.checks.find(c=>c.checkId==='plan_continuity');assert.equal(opinion.verdict,'requires_revision');assert.equal(opinion.releaseAssessment.blocking,false);assert.equal(opinion.releaseAssessment.kind,'strategy_advice');}
  await mark('product consumes v3 review and reaches ready_for_release without recreating historical questions');
 }
 if(!report.checks.includes('cold product preserves ready boundary, original unknowns and six current domain reviews')){
  await journey.close();journey=null;await product.closeDecisionWorkflows();product=null;await open();
  const cold=await run.finalAssessment(),state=await run.inspect();assert.equal(cold.readyForRelease,true);assert.equal(cold.reviewRefs.length,6);
  assert.equal(state.work.find(w=>w.id===versions.positive).resultRef,report.positiveResultRef);
  assert.equal(state.draftRef,report.positiveDraftRef);assert.equal(state.acceptanceGranted,false);
  await mark('cold product preserves ready boundary, original unknowns and six current domain reviews');
 }
 phase='negative';
 if(!report.checks.includes('current-domain factual rejection still blocks product release despite author conditions')){
  const state=await run.inspect(),old=state.work.filter(w=>w.reviewDomain==='map_and_arrival'&&w.role==='roster_workflow_final_review'&&w.draftRevision===state.draftRevision&&!w.atomicReviewParentId).sort((a,b)=>(b.reviewRound??1)-(a.reviewRound??1))[0];
  assert(old?.resultRef,'Reuse the actual domain assignment');
  if(!state.work.some(w=>w.id===versions.negative))await journey.withWorkflowWriter(c.id,()=>run.enqueue([{id:versions.negative,role:old.role,reviewDomain:old.reviewDomain,reviewRound:4,draftRevision:state.draftRevision,bindings:state.scope,inputs:factPolicy?withRosterFinalFactPolicyV1(old.inputs):old.inputs}]));
  const pending=(await run.inspect()).work.find(w=>w.id===versions.negative)?.operationState;
  if(pending?.pending&&!pending.retryProviderDispatch)await journey.recoverProvider(c.id,{authorizationId:'e221-offline-saved-negative-request-after-fixture-failure',allowUnknownCharge:true});
  const status=await drive(),assessment=await run.finalAssessment();await fs.writeFile(out+(factPolicy?'/policy-negative-assessment.json':'/negative-assessment.json'),JSON.stringify({status,assessment}));
  assert.equal(status.status,'blocked');assert.equal(assessment.readyForRelease,false);assert(assessment.semanticIssues.some(i=>i.workId===versions.negative&&i.code==='requires_revision'));
  assert.equal((await run.inspect()).acceptanceGranted,false);
  await mark('current-domain factual rejection still blocks product release despite author conditions');
 }
 if(!report.checks.includes('cold product keeps rejection and immutable production evidence')){
  await journey.close();journey=null;await product.closeDecisionWorkflows();product=null;await open();
  const assessment=await run.finalAssessment(),state=await run.inspect();assert.equal(assessment.readyForRelease,false);assert(assessment.semanticIssues.some(i=>i.workId===versions.negative));
  for(const old of original.work.filter(w=>w.resultRef))assert.equal(state.work.find(w=>w.id===old.id).resultRef,old.resultRef);
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(originalBytes));assert.equal(report.realProviderCalls,0);assert.equal(report.nativeExperiments,0);
  await mark('cold product keeps rejection and immutable production evidence');
 }
 }
 report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,failure:report.failure?.message}));}
