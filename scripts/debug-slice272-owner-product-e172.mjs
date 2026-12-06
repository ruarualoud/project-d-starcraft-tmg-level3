// Exact saved author context, injected author choice, same ProductModule and
// storage. Never updates E158 or promotes this engineering policy to production.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=new URL('../',import.meta.url).pathname.replace(/\/$/u,''),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',workspace=root+'/build/slice272-scene-product-e171-iR0Df1/workspace';
const source=base+'/workspace/decision-workflows/'+id,read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[2]??await fs.mkdtemp(root+'/build/slice272-owner-product-e172-');
const report=process.argv[2]?await read(out+'/result.json'):{out,checks:[],realProviderCalls:0,injectedCalls:0,nativeQueries:0};
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,captured,stop=true;
try{
 const originalHash=hash(await fs.readFile(source+'/workflow.json'));
 const saved=await read(source+'/artifacts/9921f6824dfb746834defc5616f5054aacd645e129ceba5792840a78c406703b.json');
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const authorId='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:question:decision',target='offline-e172-author-criterion',parent=target+':summary';
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e172-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e172'}),close:async()=>{},send:async()=>{
   assert(report.injectedCalls<2,'One submission and, if needed, one saved-source confirmation');
   assert.equal(captured.comparisonOwnerCriterionState?.version,1);
   const output=structuredClone(saved.output),policy=output.decisions[0].comparisonDesignRequest.decisionPolicy;
   // Explicitly selected by this OFFLINE author fixture, never a production fix.
   policy.criterion.intent='decrease_quantity';delete policy.criterion.hypothesis;
   await fs.writeFile(out+'/request-'+report.injectedCalls+'.json',JSON.stringify(captured));await fs.writeFile(out+'/reply-'+report.injectedCalls+'.json',JSON.stringify(output));report.injectedCalls++;
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r},onReply:()=>{stop=true},onTool:()=>{throw Error('E172_NO_NATIVE')}});}
 await open();let state=await run.inspect();
 if(!state.work.some(w=>w.id===target)){
  const actual=state.work.find(w=>w.id===authorId);assert(actual);
  await run.enqueue([{id:target,role:actual.role,bindings:structuredClone(actual.bindings),inputs:structuredClone(actual.inputs)},
   {id:parent,role:'roster_workflow_fact_summary',bindings:structuredClone(actual.bindings),inputs:{question:{source:'literal',value:'OFFLINE E172 handoff fixture only'},author:{source:'work',id:target,pointer:'/value'}}}]);
 }
 if(!report.checks.includes('owner-wire-product-projection-and-parent')){
  for(let i=0;i<2;i++){
   stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}
   state=await run.inspect();const work=state.work.find(w=>w.id===target);const result=work.resultRef?await run.readArtifact(work.resultRef):null;
   await fs.writeFile(out+'/product-work.json',JSON.stringify(work));await fs.writeFile(out+'/product-result.json',JSON.stringify(result));
   if(result?.value?.status==='evidence_reads_pending_recheck')continue;
   assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));
   const policy=result.value.decisions[0].comparisonDesignRequest.decisionPolicy;
   assert.match(policy.criterion.hypothesis,/alternative.*lower than current/u);
   assert.deepEqual(policy.outcomes,saved.output.decisions[0].comparisonDesignRequest.decisionPolicy.outcomes);
   assert.equal(state.work.find(w=>w.id===parent).status,'ready');report.resultRef=work.resultRef;
   await mark('owner-wire-product-projection-and-parent');break;
  }
  assert(report.checks.includes('owner-wire-product-projection-and-parent'));
 }
 if(!report.checks.includes('cold-restores-projection-parent-and-immutable-original')){
  const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const after=await run.inspect();
  for(const key of [target,parent])assert.deepEqual(after.work.find(w=>w.id===key),before.work.find(w=>w.id===key));
  assert.equal(after.draftRef,before.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
  await mark('cold-restores-projection-parent-and-immutable-original');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify(report));}
