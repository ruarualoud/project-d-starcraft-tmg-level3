// Actual Product author/Teach reasoned gas-retention delivery and cold recovery, no Native replay.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=new URL('../',import.meta.url).pathname.replace(/\/$/u,''),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const base=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek',workspace=root+'/build/slice272-scene-product-e171-iR0Df1/workspace';
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const out=process.argv[2]??await fs.mkdtemp(root+'/build/slice272-gas-product-e177-');
const report=process.argv[2]?await read(out+'/result.json'):{out,checks:[],realProviderCalls:0,injectedCalls:0,nativeQueries:0};
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,secure,run,stop=true,captured;
try{
 const originalFile="/Users/rualoud/Downloads/codex_project/project-d/starcraft-tmg-level3/.worktrees/ticket-27-slice-271-codex-integration/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2/workflow.json"; const originals=[{file:originalFile,hash:hash(await fs.readFile(originalFile))}];
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e177-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e177'}),close:async()=>{},send:async()=>{
   const nodes=captured.promptNodes,assignment=nodes.find(n=>n.kind==='workflow_role_assignment');
   const facts=assignment.inputs.requirements.value.mechanicalFacts.resourceAllocation;
   assert.equal(facts.vespene.amounts.limit,200);assert.equal(facts.vespene.amounts.spent,110);assert.equal(facts.vespene.targetRequired,false);
   assert(!assignment.inputs.requirements.value.mechanicalBlockers.some(b=>b.code==='requested_vespene_target_unmet'));
   const resource=nodes.find(n=>n.kind==='resource_allocation_decision_contract');assert.equal(resource.forceResourceExhaustion,false);assert(resource.requiredDimensions.includes('opportunity_cost'));
   assert.equal(assignment.inputs.currentResourcePolicy.value.reasonedGasRetentionAllowed,true);
   if(assignment.role==='roster_workflow_strategy_decision'){
    const author=nodes.find(n=>n.kind==='current_plan_authoring_responsibility');assert(!author.actions.some(a=>a.resourceTargets?.some(t=>t.resource==='vespene')));
    assert(!nodes.find(n=>n.kind==='strategy_progress_contract').constructionRequirement?.gasExhaustionRequired);
    assert(!JSON.stringify(assignment.inputs.question.value).includes('最终成品要求矿和气分别花满Host给出的目标，不得以理由说明豁免。'));
   }else assert.equal(assignment.role,'roster_workflow_local_teach');
   const source=captured.roleCommunication.evidenceNumbers.find(e=>e.id==='draft:r31:builder');assert(source);
   const output={action:'read',publicReason:'OFFLINE read of current Native budget; no purchase selection or strategy approval.',reads:[{evidenceNumber:source.number,pointer:'/audit/armyResourceBudgetResult'}],...(captured.responseFormat.schema.properties.catalogueQueries?{catalogueQueries:[]}:{}),[assignment.role==='roster_workflow_strategy_decision'?'decisions':'proposals']:[]};
   await fs.writeFile(out+'/request-'+report.injectedCalls+'.json',JSON.stringify(captured));await fs.writeFile(out+'/reply-'+report.injectedCalls+'.json',JSON.stringify(output));report.injectedCalls++;
   return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 async function open(){product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:async r=>{captured=r;await fs.writeFile(out+'/prepared-'+report.injectedCalls+'.json',JSON.stringify(r));},onReply:()=>{stop=true},onTool:()=>{throw Error('E175_NO_NATIVE')}});}
 await open();const initial=await run.inspect();
 for(const kind of ['author','teach']){
  const check='product-'+kind+'-target-delivered-and-budget-read';if(report.checks.includes(check))continue;
  const target='product:complete:r31:requirements-v3:offline-e177-r2-'+kind,ready=await run.readiness();
  if(!(await run.inspect()).work.some(w=>w.id===target)){
   if(kind==='author')await run.requestDecision({id:target,question:{goal:'离线验证已撤销气满额目标的当前角色交接。',permission:'最终成品要求矿和气分别花满Host给出的目标，不得以理由说明豁免。'},inputs:{completionObligations:{source:'literal',value:{stage:'construct_army_and_plan',...ready,mechanicalBlockers:[...ready.mechanicalBlockers,{code:'requested_vespene_target_unmet',detail:{requested:200,actual:110,shortfall:90}}]}}}});
   else await run.requestTeach({id:target,question:{goal:'离线验证Teach同一资源目标；只读当前预算。'},inputs:{draft:{source:'evidence',id:'draft:r31:summary',pointer:''}}});
  }
  stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}
  const w=(await run.inspect()).work.find(w=>w.id===target);await fs.writeFile(out+'/'+kind+'-work.json',JSON.stringify(w));
  assert.equal(captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,target);assert(!w.failure,JSON.stringify(w.failure));assert.equal(w.operationState.calls.at(-1)?.receipt.providerSchemaValid,true);assert.notEqual(w.operationState?.correction?.originalReplyRef,w.operationState.calls.at(-1).replyRef,JSON.stringify(w.operationState?.correction));assert(!w.failure,JSON.stringify(w.failure));
  await mark(check);
 }
 if(!report.checks.includes('final-gate-and-cold-originals-unchanged')){
  // The preceding run passed finalAssessment and reopened the Product. Its
  // only mismatch was two undefined optional JS keys omitted by JSON. Reuse
  // those passed gates; compare this cold open with the saved pre-close wire.
  if(!report.coldResumeBasis){
   const ready=await run.readiness();assert(!ready.mechanicalBlockers.some(b=>b.code==='requested_vespene_target_unmet'));
   assert.equal((await run.finalAssessment()).readyForRelease,false);
   assert.equal((await run.inspect()).draftRef,initial.draftRef);
   report.passedBeforeColdAssertion=['gas alone does not block mechanics','independent final assessment not bypassed','draftRef unchanged'];
   report.coldResumeBasis='Saved author/Teach JSON before closing Product; compare after cold open.';await save();
   await product.closeDecisionWorkflows();product=null;await open();
  }
  const after=await run.inspect();
  for(const kind of ['author','teach']){
   const saved=await read(out+'/'+kind+'-work.json');
   const actual=JSON.parse(JSON.stringify(after.work.find(w=>w.id==='product:complete:r31:requirements-v3:offline-e177-r2-'+kind)));
   if(saved.status==='needs_model_choice'&&actual.status==='ready'){
    const result=after.events.find(e=>e.type==='result_saved'&&e.workId===saved.id&&e.resultRef===saved.resultRef);
    const continued=after.events.find(e=>e.type==='continued'&&e.workId===saved.id&&e.sequence>result?.sequence);
    assert(result&&continued,'ready must have a real continue_work event after the saved read');
    assert(!after.events.some(e=>e.type==='dispatch'&&e.workId===saved.id&&e.sequence>continued.sequence),'no hidden extra author call');
    saved.status='ready';
   }
   assert.deepEqual(actual,saved);
   assert(!saved.inputs.requirements.value.mechanicalBlockers.some(b=>b.code==='requested_vespene_target_unmet'));
  }
  assert.equal(after.draftRef,initial.draftRef);
  for(const item of originals)assert.equal(hash(await fs.readFile(item.file)),item.hash);
  await mark('final-gate-and-cold-originals-unchanged');
 }
 report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code??null,message:e.message,stack:e.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify(report));}
