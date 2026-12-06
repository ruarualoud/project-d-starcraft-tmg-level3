// Same ProductModule/storage/scheduler as production, with explicitly synthetic
// observation inputs in the existing E171 isolated engineering workspace only.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {decisionVersionFixture} from './debug-slice272-decision-version-e171.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const isolated=root+'/build/slice272-scene-product-e171-iR0Df1';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[2]??await fs.mkdtemp(root+'/build/slice272-decision-product-e171-');
const report=process.argv[2]?await read(out+'/result.json'):{out,checks:[],realProviderCalls:0,nativeQueries:0,toolCalculations:0,syntheticArithmeticOnly:true};
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true;
try{
 const originalFile=base+'/workspace/decision-workflows/'+id+'/workflow.json',originalHash=hash(await fs.readFile(originalFile));
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const fixture=await decisionVersionFixture(),target='offline-e171-v6-decision',parentId=target+':summary';
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e171-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e171'}),close:async()=>{},send:async()=>{assert.fail('No model may run in E171 engineering');}})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:isolated+'/workspace',mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onTool:()=>{report.toolCalculations++;stop=true}});}
 await open();let state=await run.inspect();
 if(!state.work.some(w=>w.id===target)){
  const prior=state.work.find(w=>w.id==='offline-e171-selected-domain:query');assert(prior);
  const request={...structuredClone(prior.inputs.request.value),operation:'compare_observations',args:fixture.spec,
   comparisonBinding:fixture.binding,publicReason:'OFFLINE E171 injected arithmetic only; not a game observation or strategy proof.'};
  delete request.queryActionSource;delete request.modelChoiceSources;
  await run.enqueue([{id:target,role:'roster_workflow_tool',bindings:structuredClone(prior.bindings),inputs:{
   request:{source:'literal',value:request},observation_left:{source:'literal',value:fixture.sources.left.value},observation_right:{source:'literal',value:fixture.sources.right.value}}},
   {id:parentId,role:'roster_workflow_fact_summary',bindings:structuredClone(prior.bindings),inputs:{question:{source:'literal',value:'OFFLINE E171 engineering fixture; no strategy approval.'},receipt0:{source:'work',id:target,pointer:'/value'}}}]);
 }
 if(!report.checks.includes('product-v6-evaluation-saved-and-parent-ready')){
  if((await run.inspect()).work.find(w=>w.id===target).status!=='evidence_ready'){
   stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}
  }
  state=await run.inspect();const work=state.work.find(w=>w.id===target),result=await run.readArtifact(work.resultRef);
  await fs.writeFile(out+'/synthetic-product-result.json',JSON.stringify(result));
  assert.equal(work.status,'evidence_ready',JSON.stringify(result));
  const evaluated=result.value.comparisonDecisionEvaluation;assert(evaluated,'Product must not drop v6 at its own version allowlist');
  assert.equal(evaluated.status,'classified');assert.equal(evaluated.branch,'supports');assert.equal(evaluated.directionalDifference,1);
  assert.deepEqual(evaluated.declaredConsequence,fixture.binding.decisionTest.decisionPolicy.outcomes.supports);
  assert.equal(evaluated.strategyApproved,false);assert.equal(evaluated.controlledConditionsVerified,false);
  assert.equal(state.work.find(w=>w.id===parentId).status,'ready');await mark('product-v6-evaluation-saved-and-parent-ready');
 }
 if(!report.checks.includes('cold-restores-v6-evaluation-original-production-unchanged')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const after=await run.inspect();
  for(const workId of [target,parentId])assert.deepEqual(after.work.find(w=>w.id===workId),before.work.find(w=>w.id===workId));
  assert.equal(after.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(originalFile)),originalHash);await mark('cold-restores-v6-evaluation-original-production-unchanged');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify(report));}
