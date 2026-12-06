import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const workspace=c.testWorkspace,isolated=workspace+'/decision-workflows/'+c.id;
const originalBytes=await fs.readFile(source+'/workflow.json'),state=JSON.parse(originalBytes);
const previous=await read(out+'/product.json').catch(()=>null);
const tailOnly=previous?.checks?.includes('actual Product continuity request receives current domain judgment as exact source');
const report={status:'running',checks:tailOnly?[...previous.checks]:[],realProviderCalls:0,nativeExperiments:0,readOnlyQueries:[]};
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
let secure,product,run,stop=false,phase='first',captured;
try{
 // Reuse the saved E219 isolated pending reviewer; do not rebuild or alter its workflow.
 const env=await read(c.base+'/product-environment.json');
 const meta=await read(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e220-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:10000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'e220-offline'}),close:async()=>{},send:async()=>{report.realProviderCalls++;throw Error('NO_PROVIDER_ALLOWED');}})});
 const open=async()=>{
  product=await createRosterPlanningProductModuleV1({root:process.cwd(),fixtureRoot:env.fixtureRoot,dataDirectory:workspace,
   mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
  run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,
   shouldStopReadQuery:()=>stop,
   onTool:async v=>{if(['inspect','mission_scoring'].includes(v.operation))report.readOnlyQueries.push(v.operation);else{report.nativeExperiments++;throw Error('NO_NATIVE_EXPERIMENT_ALLOWED');}},
   onRequest:async request=>{captured=request;await fs.writeFile(out+'/'+phase+'-product-request.json',JSON.stringify(request));stop=true;/* Return normally: the production before_provider pause clears the unissued marker. */}});
 };
 if(!tailOnly){await open();await run.advance({concurrency:1});
 assert(captured,'Product must prepare the actual review request');
 assert.equal(captured.roleCommunication.workId,c.reviewId);}
 const actualReview=await read(source+'/artifacts/19e675b96f104ce5d41da66d019a76508c026b3c4395ac2231c3f618e16547c6.json');
 const inspectRequest=req=>{
  assert.equal(req.roleCommunication.workId,c.reviewId);
  const inputs=req.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  const context=inputs.currentDomainReviewContext?.value;assert(context);assert.equal(context.version,2);
  const map=context.entries.find(r=>r.domainId==='map_and_arrival');assert.equal(map?.availability,'delivered');
  const check=Object.values(inputs).find(v=>v.source==='evidence'&&v.evidenceId==='role:'+map.reviewWorkId&&v.pointer==='/checks/0');
  assert.deepEqual(check?.value,actualReview.value.checks[0]);assert.equal(context.reviewOpinionsAreFacts,false);assert.equal(context.acceptanceGranted,false);
  assert(inputs.currentQuestionDispositionContext.value.entries.some(r=>r.sourceWorkId===c.authorId&&r.decisionRecordedForCurrentDraft&&!r.draftMutatedByDecision));
  return {workId:req.roleCommunication.workId,map,check:check.value,version:context.version};
 };
 const first=inspectRequest(tailOnly?await read(out+'/first-product-request.json'):captured);
 if(!tailOnly){report.checks.push('actual Product continuity request receives current domain judgment as exact source');await save();await product.closeDecisionWorkflows();product=null;}
 stop=false;captured=null;phase='cold';
 await open();await run.advance({concurrency:1});assert(captured,'Cold product must prepare the same unissued reviewer');
 const cold=inspectRequest(captured);assert.deepEqual(cold,first);
 const fixture=await read(c.fixtureProvenance);assert.equal(hash(originalBytes),fixture.sourceHash);
 const persisted=await run.inspect();assert.equal(persisted.draftRef,state.draftRef);assert.equal(persisted.acceptanceGranted,false);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(originalBytes));
 assert.equal(report.realProviderCalls,0);assert.equal(report.nativeExperiments,0);
 report.checks.push('cold Product preserves domain judgment and unresolved original production');
 report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify(report));}
