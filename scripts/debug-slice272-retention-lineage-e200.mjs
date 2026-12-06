import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {prepareRosterProductNextStageV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {createRosterWorkflowGraphV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
const root=process.cwd(),out=process.argv[2],base=root+'/build/slice272-resource-author-c28-hRrUeR';
const id='decision-37ee784a-09e2-4719-b7ed-93ee954d71d2',cycleId='product:strategy-hypothesis:v1:b3b1ea59fcf8ded0a4c6',goalId=cycleId+':purpose:v1:study';
const source=base+'/workspace/decision-workflows/'+id,workspace=out+'/workspace',dir=workspace+'/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
let report=await read(out+'/result.json').catch(()=>({status:'running',checks:[],realProviderCalls:0,nativeCalls:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2)),mark=async name=>{report.checks.push(name);await save();console.log(name);};
let product,run,stop=true,actual;
try{
 const bytes=await fs.readFile(source+'/workflow.json'),originalHash=hash(bytes);
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});const names=await fs.readdir(a);for(let i=0;i<names.length;i+=128)await Promise.all(names.slice(i,i+128).map(n=>fs.symlink(a+'/'+n,b+'/'+n).catch(e=>{if(e.code!=='EEXIST')throw e;})));};
 if(!await fs.stat(dir+'/workflow.json').then(()=>true,()=>false)){
  await link(source+'/artifacts',dir+'/artifacts');await fs.writeFile(dir+'/workflow.json',bytes);
  await link(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
  const state=JSON.parse(bytes),goal=state.work.find(w=>w.id===goalId);
  await fs.writeFile(out+'/before.json',JSON.stringify({originalHash,draftRef:state.draftRef,goal,calls:state.work.filter(w=>w.operationState?.calls?.length).map(w=>({id:w.id,calls:w.operationState.calls}))}));
 }
 const before=await read(out+'/before.json'),env=await read(base+'/product-environment.json'),journey=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const factory={availability:()=>({available:true}),async createForRun(){return {async deliberate(){report.realProviderCalls++;throw Error('UNEXPECTED_PROVIDER');}};}};
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:factory});run=await product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:r=>{actual=r;stop=true;},onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');}});};
 await open();
 const ownerId=cycleId+':purpose:v1:closure-reconsider:r24';
 if(!report.checks.includes('outer-stage-queues-current-retention-review')){
  await prepareRosterProductNextStageV1(run,journey);
  const state=await run.inspect(),owner=state.work.find(w=>w.id===ownerId);
  const reviewer=state.work.find(w=>w.initialRetentionOf===ownerId);
  assert(reviewer,'current explicit retention must reach its existing typed review lane');
  assert.equal(reviewer.draftRevision,24);assert.equal(reviewer.initialRetentionResultRef,owner.resultRef);
  assert.equal(reviewer.reviewRound,3);assert.equal(state.draftRef,before.draftRef);
  assert.equal(state.work.find(w=>w.id===goalId).status,'superseded');
  report.reviewId=reviewer.id;report.ownerResultRef=owner.resultRef;await mark('outer-stage-queues-current-retention-review');
 }
 if(!report.checks.includes('actual-review-request-carries-current-choice-and-prior-question')){
  actual=await read(out+'/next-request.json').catch(()=>null);
  if(!actual){stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:report.reviewId});}finally{stop=true;}
   if(actual)await fs.writeFile(out+'/next-request.json',JSON.stringify(actual));}
  assert(actual,'actual product review request required');
  const assignment=actual.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment.workId,report.reviewId);assert.equal(actual.roundKind,'roster_workflow_final_review');
  const scope=assignment.inputs.initialRetentionScope.value;
  assert.equal(scope.authorWorkId,ownerId);assert.equal(scope.authorResultRef,report.ownerResultRef);
  assert.equal(scope.initialQuestion.cycleId,cycleId);assert.equal(scope.heldComparison.goalId,goalId);
  assert.equal(scope.acceptanceGranted,false);assert(scope.unresolvedHypotheses.length>0);
  report.nextContextHash=actual.contextHash;assert.equal(report.realProviderCalls,0);assert.equal(report.nativeCalls,0);
  await mark('actual-review-request-carries-current-choice-and-prior-question');
 }
 if(!report.checks.includes('cold-store-preserves-current-lineage-and-history')){
  const state=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
  for(const workId of [goalId,ownerId,report.reviewId])assert.deepEqual(cold.work.find(w=>w.id===workId),state.work.find(w=>w.id===workId));
  assert.equal(cold.draftRef,before.draftRef);
  for(const old of before.calls)assert.deepEqual(cold.work.find(w=>w.id===old.id).operationState.calls,old.calls);
  assert.equal(hash(await fs.readFile(source+'/workflow.json')),before.originalHash);
  await mark('cold-store-preserves-current-lineage-and-history');
 }
 report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message,stack:error.stack};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,nextRole:report.nextRole,failure:report.failure?.message}));}
