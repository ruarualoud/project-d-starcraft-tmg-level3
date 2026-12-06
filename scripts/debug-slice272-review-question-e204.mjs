import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {prepareRosterReviewRepairRequestV1} from '../packages/roster-strategist/roster-workflow-review-repair-v1.mjs';
const out=process.argv[2],root=process.cwd(),id='decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const base=root+'/build/slice272-resource-author-c28-hRrUeR',source=base+'/workspace/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const req=await read(source+'/artifacts/16339ff1a0f5a8ca0e0d7196ff76ed69a44fccc83d41eed40853bb0b73f077f0.json');
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterReviewRepairOutputV1} from '../packages/roster-strategist/roster-workflow-review-repair-v1.mjs';
const target='final-review:r26:plan_continuity',hash=x=>createHash('sha256').update(x).digest('hex');
const state=await read(source+'/workflow.json'),original=state.work.find(w=>w.id===target),originalHash=hash(await fs.readFile(source+'/workflow.json'));
const report=await read(out+'/result.json');if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}report.status='running';const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));const mark=async name=>{report.checks.push(name);await save();console.log(name);};
const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
let secure,product,run,journey,stop=true,captured;
try{
 if(!report.checks.includes('exact-question-selects-one-check-preserving-all-other-checks')){
 const next=prepareRosterReviewRepairRequestV1(req);assert(next);assert.deepEqual(next.promptNodes.find(n=>n.kind==='review_semantic_repair').flaggedCheckIds,['q9']);
 const change=request=>{const feedback=request.promptNodes.find(n=>n.kind==='local_contract_feedback');const node=request.promptNodes.find(n=>n.kind==='review_semantic_repair');assert.deepEqual(node.flaggedCheckIds,['q9']);
  const replacement=structuredClone(feedback.originalOutput.checks.find(c=>c.checkId==='q9'));
  replacement.verdict='conditional';replacement.publicReason='OFFLINE fixture: source 2225 declines the optional comparison now. It does not authorize two work orders or prove a measured winner.';
  replacement.dataQuestions[0].classification='optional_probe';replacement.dataQuestions[0].publicReason='The method redesign stays optional because the recorded author explicitly declines reopening this unmeasured comparison; no current Plan declaration is asserted.';
  return {action:'repair',publicReason:'OFFLINE single-check correction; other checks preserved.',reads:[],catalogueQueries:[],checkPatches:[{checkId:'q9',reasonKind:'reported_error',changeReason:'Exact source classification, not an invented method choice.',replacement}]};};
 const patch=change(next),projected=projectRosterReviewRepairOutputV1({request:next,output:patch});assert.deepEqual(projected.errors,[]);
 const savedChecks=req.promptNodes.find(n=>n.kind==='local_contract_feedback').originalOutput.checks;
 for(const check of savedChecks.filter(c=>c.checkId!=='q9'))assert.deepEqual(projected.output.checks.find(c=>c.checkId===check.checkId),check);
 await mark('exact-question-selects-one-check-preserving-all-other-checks');}

 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 if(!await fs.stat(isolated+'/workflow.json').then(()=>true,()=>false)){
 await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');await link(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 await fs.mkdir(workspace+'/decision-product-journeys/'+id,{recursive:true});await fs.copyFile(base+'/workspace/decision-product-journeys/'+id+'/journey.json',workspace+'/decision-product-journeys/'+id+'/journey.json');}

 const env=await read(base+'/product-environment.json'),meta=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e204-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
 createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e204'}),close:async()=>{},send:async()=>{assert.equal(report.injectedCalls,0);throw Error('UNEXPECTED_NEW_INJECTION');const output=null;await fs.writeFile(out+'/injected-reply.json',JSON.stringify(output));report.injectedCalls++;return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};}})});
 const open=async()=>{product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});run=await product.openDecisionWorkflow({runId:id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stop,onRequest:async request=>{captured=request;assert.equal(request.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId,target);await fs.writeFile(out+'/request.json',JSON.stringify(request));},onReply:()=>{stop=true;},onTool:()=>{report.nativeCalls++;throw Error('UNEXPECTED_NATIVE');}});};
 await open();
 const current=(await run.inspect()).work.find(w=>w.id===target);
 assert.equal(current.operationState.calls.length,original.operationState.calls.length+1);
 assert.equal(current.operationState.calls.at(-1).receipt.modelVersion,'fake');
 await run.revalidateRoleReply({workId:target,reason:'E204 explicit Host null-question baseline restoration: consume only the saved OFFLINE injected reply; no new Provider/Native and no reset.'});
 stop=false;try{await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});}finally{stop=true;}
 const after=await run.inspect(),work=after.work.find(w=>w.id===target);
 await fs.writeFile(out+'/after-work.json',JSON.stringify(work));
 assert.equal(work.failure,null);assert.equal(work.status,'evidence_ready');assert.equal(report.injectedCalls,1);
 assert.deepEqual(work.operationState.calls.slice(0,original.operationState.calls.length),original.operationState.calls);
 assert.equal(after.draftRef,state.draftRef);
 report.resultRef=work.resultRef;await mark('product-consumes-single-check-correction-without-roster-plan-change');
 await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();assert.deepEqual(cold.work.find(w=>w.id===target),work);assert.equal(cold.draftRef,state.draftRef);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.nativeCalls,0);
 const latest=work.operationState.calls.at(-1);assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,reply:await run.readArtifact(latest.replyRef),request:await run.readArtifact(latest.requestRef)}),null);
 await mark('cold-recovery-preserves-results-fees-and-original-source');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stop=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure?.message}));}
