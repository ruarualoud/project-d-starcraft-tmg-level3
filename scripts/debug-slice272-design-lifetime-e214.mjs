import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectRosterFrozenDesignReferenceRepairsV1 as repairs} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {assessRosterProductHypothesisCycleV1 as assess} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id,readArtifact=ref=>read(source+'/artifacts/'+ref+'.json');
let report=await read(out+'/green.json').catch(()=>({checks:[],realProviderCalls:0,nativeCalls:0,injectedCalls:0}));
if(report.failure){(report.previousFailures??=[]).push(report.failure);delete report.failure;}report.status='running';
const save=()=>fs.writeFile(out+'/green.json',JSON.stringify(report,null,2)),mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,journey,stop=false,captured,pausePromise;
try{
 const bytes=await fs.readFile(source+'/workflow.json'),state=JSON.parse(bytes),originalHash=hash(bytes),original=state.work.find(w=>w.id===c.purposeId);
 if(!report.checks.includes('exact-admission-reference-and-negative-cases')){
  const found=await repairs({state,readArtifact});assert.equal(found.length,1);assert.equal(found[0].workId,c.purposeId);
  const repaired=structuredClone(state),p=repaired.work.find(w=>w.id===c.purposeId);p.inputs[found[0].inputName]=found[0].after;p.status='evidence_ready';
  const cycle=await assess({state:repaired,draft:await readArtifact(state.draftRef),readArtifact});
  assert.equal(cycle.comparisonPurposeReady,true);assert.equal(cycle.comparisonExperimentAccepted,true);
  for(const kind of ['army','approval','authorization','other-input']){
   const mutant=structuredClone(state),p=mutant.work.find(w=>w.id===c.purposeId);
   if(kind==='army')mutant.scope.army='0'.repeat(64);
   if(kind==='approval')p.inputs.decisionValueApproval.value.reviewResultRef='0'.repeat(64);
   if(kind==='authorization')p.comparisonAuthorizationSuperseded={reason:'OFFLINE explicit replacement'};
   if(kind==='other-input')p.inputs.unresolvedCurrentPlan={source:'evidence',id:'draft:r31:summary',pointer:''};
   assert.equal((await repairs({state:mutant,readArtifact})).length,0,kind+' must not be revived');
  }
  await fs.writeFile(out+'/recovery-proof.json',JSON.stringify(found,null,2));await fs.writeFile(out+'/cycle-after-reference.json',JSON.stringify(cycle,null,2));
  await mark('exact-admission-reference-and-negative-cases');
 }
 if(!report.checks.includes('execution-and-completion-share-frozen-admission')){
  const proof=(await read(out+'/recovery-proof.json'))[0],projected=structuredClone(state),p=projected.work.find(w=>w.id===c.purposeId);
  p.inputs[proof.inputName]=proof.after;p.status='evidence_ready';
  const cycle=await assess({state:projected,draft:await readArtifact(state.draftRef),readArtifact});
  await fs.writeFile(out+'/cycle-after-admission.json',JSON.stringify(cycle,null,2));
  assert.equal(cycle.comparisonPreflightAccepted,true,cycle.comparisonDecisionPreflight?.status);
  assert.equal(cycle.comparisonExperimentAccepted,true);assert.equal(cycle.comparisonAdmissionContext.currentPlanApproved,false);
  assert.notEqual(cycle.comparisonAdmissionContext.planHash,state.scope.plan);
  await mark('execution-and-completion-share-frozen-admission');
 }
 const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id,journeyDirectory=workspace+'/decision-product-journeys';
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;});};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
  await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');await fs.mkdir(journeyDirectory+'/'+c.id,{recursive:true});
  await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',journeyDirectory+'/'+c.id+'/journey.json');
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(journeyDirectory+'/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e214-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e214'}),close:async()=>{},send:async()=>{report.realProviderCalls++;throw Error('UNEXPECTED_PROVIDER');}})});
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');},
   onRequest:async request=>{captured=request;await fs.writeFile(out+'/actual-successor-request.json',JSON.stringify(request));stop=true;pausePromise=journey.pause(c.id);pausePromise.catch(()=>{});throw new RosterWorkflowDispatchPause('e214_observed_successor_request');}});
 };
 await open();
 if(!report.checks.includes('outer-product-successor-input')){
  journey=await createRosterDecisionProductJourneyV1({directory:journeyDirectory,liveAvailable:()=>true,openWorkflow:async()=>run});
  await journey.start(c.id);
  while((await journey.read(c.id)).running)await new Promise(r=>setTimeout(r,500));
  await pausePromise;
  const status=await journey.read(c.id);await fs.writeFile(out+'/journey-boundary.json',JSON.stringify(status));
  await journey.close();journey=null;
  assert(captured,'outer product must actually prepare a successor: '+JSON.stringify(status.failure));
  const node=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert(node.workId.startsWith(c.purposeId+':plan-context:')||node.workId===c.purposeId+':after-study:decision',node.workId);
  const current=await run.inspect(),p=current.work.find(w=>w.id===c.purposeId);
  assert.equal(p.status,'evidence_ready');assert.equal(p.resultRef,original.resultRef);assert.deepEqual(p.operationState,original.operationState);
  assert.equal(current.draftRef,state.draftRef);assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
  report.successor={workId:node.workId,role:node.role,contextHash:captured.contextHash};
  await fs.writeFile(out+'/successor-work.json',JSON.stringify(current.work.find(w=>w.id===node.workId)));
  await mark('outer-product-successor-input');
 }
 if(!report.checks.includes('cold-recovery-keeps-source-and-next-role')){
  const before=await run.inspect(),p=before.work.find(w=>w.id===c.purposeId),next=before.work.find(w=>w.id===report.successor.workId);
  assert(before.events.some(e=>e.type==='frozen_design_reference_retained'&&e.workId===c.purposeId));
  await product.closeDecisionWorkflows();await open();const cold=await run.inspect();
  assert.deepEqual(cold.work.find(w=>w.id===c.purposeId),p);assert.equal(cold.draftRef,before.draftRef);
  const nextCold=cold.work.find(w=>w.id===next.id);assert.deepEqual(nextCold.inputs,next.inputs);assert.deepEqual(nextCold.bindings,next.bindings);
  assert.equal(cold.events.filter(e=>e.type==='frozen_design_reference_retained'&&e.workId===c.purposeId).length,1);
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  await mark('cold-recovery-keeps-source-and-next-role');
 }
 report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code,message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
