import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {blockedRosterComparisonWorkIdsV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
const root=process.cwd(),out=process.argv[2],id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/kimi',source=base+'/workspace/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),state=await read(source+'/workflow.json');
const target='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:plan-revision-return:r32';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const report=await read(out+'/result.json');if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}report.status='running';const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
const hash=b=>createHash('sha256').update(b).digest('hex');
let product,secure,journey,run,stop=false,seenResolve;
const seen=new Promise(resolve=>{seenResolve=resolve;});
const originalHash=hash(await fs.readFile(source+'/workflow.json'));
const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
try{
 const readArtifact=ref=>read(source+'/artifacts/'+ref+'.json');
 if(!report.checks.includes('frozen-admission-survives-plan-only-revision-and-rejects-changed-facts')){
 const blocked=await blockedRosterComparisonWorkIdsV1({state,readArtifact});
 assert(!blocked.includes(target),'unchanged frozen experiment must retain its exact prior admission after Plan-only revision');
 for(const kind of ['changed-army','changed-approval']){
  const mutant=structuredClone(state);
  if(kind==='changed-army')mutant.scope.army='0'.repeat(64);
  else mutant.work.find(w=>w.id===target.split(':study:')[0]).inputs.decisionValueApproval.value.reviewResultRef='0'.repeat(64);
  assert((await blockedRosterComparisonWorkIdsV1({state:mutant,readArtifact})).includes(target),kind+' must remain blocked');
 }
 await mark('frozen-admission-survives-plan-only-revision-and-rejects-changed-facts');}

 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;});};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
 await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
 await link(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 await fs.mkdir(workspace+'/decision-product-journeys/'+id,{recursive:true});
 await fs.copyFile(base+'/workspace/decision-product-journeys/'+id+'/journey.json',workspace+'/decision-product-journeys/'+id+'/journey.json');}

 const env=await read(base+'/product-environment.json'),meta=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e203-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e203'}),close:async()=>{},send:async()=>{report.realProviderCalls++;throw Error('UNEXPECTED_PROVIDER');}})});
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,
   onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');},
   onRequest:async request=>{
    const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    report.requestBoundary={workId:assignment.workId,role:assignment.role,contextHash:request.contextHash};
    await fs.writeFile(out+'/request-boundary.json',JSON.stringify(request));
    stop=true;await journey.pause(id);seenResolve();throw new RosterWorkflowDispatchPause('e203_observed_request_boundary');
   }});
 };
 await open();
 const saved=await run.inspect();const prepared=saved.events.findLast(e=>e.type==='work_paused_before_external_dispatch'&&e.workId===target&&e.detail?.stage==='request_prepared');
 assert(prepared?.detail?.requestRef,'use the existing outer Product prepared-request boundary, never rerun it');
 const request=await run.readArtifact(prepared.detail.requestRef);const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 report.requestBoundary={workId:assignment.workId,role:assignment.role,contextHash:request.contextHash,requestRef:prepared.detail.requestRef,observedAt:'durable_request_prepared',priorObservationTimeout:true};
 await fs.writeFile(out+'/request-boundary.json',JSON.stringify(request));
 assert.equal(report.requestBoundary.workId,target);assert.equal(report.requestBoundary.role,'roster_workflow_experiment_planner');
 assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
 const before=await run.inspect();const work=before.work.find(w=>w.id===target);
 assert.equal(before.draftRef,state.draftRef);assert.equal(work.resultRef,null);
 assert.deepEqual(work.operationState?.calls??[],state.work.find(w=>w.id===target).operationState?.calls??[]);
 await mark('outer-product-reaches-correct-return-request-without-new-query');
 await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 assert.deepEqual(cold.work.find(w=>w.id===target),work);assert.equal(cold.draftRef,state.draftRef);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert(!(await blockedRosterComparisonWorkIdsV1({state:cold,readArtifact:run.readArtifact})).includes(target));
 await mark('cold-recovery-keeps-pending-return-and-original-history');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
