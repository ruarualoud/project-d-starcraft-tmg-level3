// Operational recovery of one recorded reply, using the existing E26 Product
// cold-recovery path. No inference adapter, new query, or synthetic reply.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/kimi';
const id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const target='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:method:b3b12a389cbdb69c';
const expectedReply='76f9955731da3f189478b198221193833c85237892460802fb2640650c4b9ec3';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const out=root+'/build/e167-kimi-paid-reply-recovery.json';
const report={status:'initializing',pid:process.pid,target,expectedReply,newProviderCalls:0,newNativeQueries:0,startedAt:new Date().toISOString()};
const save=()=>fs.writeFile(out,JSON.stringify(report,null,2)+'\n');
let product;
try{
 const prior=await read(base+'/report.json');
 assert.equal(prior.turns.at(-1).index,39);
 assert.equal(prior.turns.at(-1).receipt.outputHash,'620cf6a88519b9ea187cd9acc15e4517cb229cbfc913e78189b5448f43847312');
 let state=await read(base+'/workspace/decision-workflows/'+id+'/workflow.json');
 const saved=state.work.find(w=>w.id===target);
 assert.equal(saved.status,'running');assert.equal(saved.operationState.pending,null);
 assert.equal(saved.operationState.calls.at(-1).replyRef,expectedReply);
 report.before={draftRef:state.draftRef,revision:state.draftRevision,calls:saved.operationState.calls.length,
   resultRef:saved.resultRef,requestRef:saved.operationState.calls.at(-1).requestRef};
 state=null;
 const env=await read(base+'/product-environment.json');
 const job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 await save();
 product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:base+'/workspace',
   mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:null});
 await product.decisionJourney.withWorkflowWriter(id,async()=>{
   const run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,
     onRequest(){report.newProviderCalls++;throw Error('E167_SAVED_REPLY_MUST_NOT_CALL_PROVIDER');},
     onTool(){report.newNativeQueries++;throw Error('E167_SAVED_REPLY_MUST_NOT_EXECUTE_NATIVE');}});
   let current=await run.inspect(),work=current.work.find(w=>w.id===target);
   assert.equal(work.status,'ready');assert.equal(work.operationState.revalidateReplyRef,expectedReply);
   report.coldRecoverySelectedSavedReply=true;await save();
   current=null;work=null;
   const result=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});
   assert(result.ran.every(w=>w.id===target));
   current=await run.inspect();work=current.work.find(w=>w.id===target);
   assert.equal(work.operationState.calls.length,report.before.calls);
   assert.equal(work.operationState.calls.at(-1).replyRef,expectedReply);
   assert.equal(work.operationState.pending,null);
   assert.equal(current.draftRef,report.before.draftRef);
   report.after={status:work.status,resultRef:work.resultRef,calls:work.operationState.calls.length,
     correction:work.operationState.correction,failure:work.failure,
     recent:current.work.slice(-5).map(w=>({id:w.id,role:w.role,status:w.status,resultRef:w.resultRef}))};
   if(work.resultRef)await fs.writeFile(root+'/build/e167-kimi-paid-reply-result.json',JSON.stringify(await run.readArtifact(work.resultRef),null,2));
   report.status='consumed_saved_reply';
 });
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();report.completedAt=new Date().toISOString();await save();console.log(JSON.stringify(report));}
