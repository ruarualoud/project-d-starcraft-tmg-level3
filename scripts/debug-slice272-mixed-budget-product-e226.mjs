import {projectRosterUnissuedReadRoleRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {hashStarcraftTmgContract as contractHash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterDecisionProductJourneyV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const remaining=process.argv.includes('--remaining'),out=process.argv[2],root=process.cwd(),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const c=await read(out+'/case.json'),source=c.base+'/workspace/decision-workflows/'+c.id;
const workspace=out+'/product/workspace',isolated=workspace+'/decision-workflows/'+c.id,jdir=workspace+'/decision-product-journeys';
const report={status:'running',checks:[],realProviderCalls:0,queryOperations:[]};let product,secure,run,journey,stopped=false,request;
const save=()=>fs.writeFile(out+'/product.json',JSON.stringify(report,null,2));
try{
 const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 if(!remaining){
 await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
 await link(c.base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 await fs.mkdir(jdir+'/'+c.id,{recursive:true});await fs.copyFile(c.base+'/workspace/decision-product-journeys/'+c.id+'/journey.json',jdir+'/'+c.id+'/journey.json');
 }
 const env=await read(c.base+'/product-environment.json'),meta=await read(jdir+'/'+c.id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e226-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},readCredential:async()=>({credentialBytes:Buffer.from('offline-not-a-key')}),createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e226'}),close:async()=>{},send:async()=>{throw Error('NO_PROVIDER_CALL_ALLOWED');}})});
 const open=async()=>{
 product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
 run=await product.openDecisionWorkflow({runId:c.id,setup:meta.seed.setup,candidateInput:meta.seed.candidateInput,shouldStopReadQuery:()=>stopped,onTool:async v=>{assert(!remaining,'already completed query must not replay');assert(['inspect','mission_scoring','builder_branches'].includes(v.operation),'unexpected Native operation '+v.operation);report.queryOperations.push(v.operation);},onRequest:async r=>{request=r;await fs.writeFile(out+'/successor-request.json',JSON.stringify(r));stopped=true;journey?.pause(c.id).catch(()=>{});throw new RosterWorkflowDispatchPause('e226_successor_boundary');}});
 };
 if(remaining){const saved=await read(out+'/prepared-ready-work.json');assert.equal((await projectRosterUnissuedReadRoleRecoveryV1({state:{scope:saved.scope},work:saved.work,readArtifact:ref=>read(isolated+'/artifacts/'+ref+'.json')}))?.kind,'read_role_prepared_request');}
 await open();journey=await createRosterDecisionProductJourneyV1({directory:jdir,liveAvailable:()=>true,openWorkflow:async()=>run});
 await journey.start(c.id);while((await journey.read(c.id)).running)await new Promise(r=>setTimeout(r,200));await journey.close();journey=null;
 const state=await read(isolated+'/workflow.json'),recovered=state.work.find(w=>w.id===c.workId);
 report.boundary=await read(jdir+'/'+c.id+'/journey.json');report.recovered={status:recovered.status,resultRef:recovered.resultRef};await save();

 assert(request,'Product must reach the actual stopped author with new facts');
 const assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(assignment.workId,c.workId);
 const completed=state.work.filter(w=>w.role==='roster_workflow_tool'&&w.id.startsWith('budget-options:mixed_breadth_first_v4:')&&w.resultRef);
 assert.equal(completed.length,1);
 const receipt=(await read(isolated+'/artifacts/'+completed[0].resultRef+'.json')).value;
 if(!remaining){assert.equal(receipt.operation,'builder_branches');assert.equal(receipt.status,'completed');
 assert.equal(receipt.receipt.generationPolicy,'mixed_breadth_first_v4');
 assert(receipt.receipt.branches.some(b=>b.exactBudget));}
 const draft=await read(source+'/artifacts/'+original.draftRef+'.json');
 assert.equal(receipt.receipt.sourceCandidateHash,contractHash(draft.candidateInput));
 assert.deepEqual(receipt.receipt.branches[0].candidateInput.tacticalCardRecordKeys,draft.candidateInput.tacticalCardRecordKeys);
 const options=assignment.inputs.currentBudgetOptions;
 assert(options&&options.status==='read','new factual options actually delivered');
 assert(JSON.stringify(options.value).includes('compound:'),'actual branches, not only capability prose');
 assert(JSON.stringify(options.value.toolProofScope).includes('mixed_breadth_first_v4'),'matching current search scope delivered');
 assert.equal(report.boundary.feedbackRecoveries.filter(r=>r.repairKind==='budget_search_capability').length,1);
 assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 assert.equal(recovered.operationState.calls.length,original.work.find(w=>w.id===c.workId).operationState.calls.length);
 report.receipt={workId:completed[0].id,resultRef:completed[0].resultRef,sourceCandidateHash:receipt.receipt.sourceCandidateHash,exactCandidates:receipt.receipt.branches.filter(b=>b.exactBudget).length};
 report.checks.push('Product current search → Native exact options → one owner recovery → actual new prompt; no automatic army/Plan edit');await save();
 const before=await run.inspect();await product.closeDecisionWorkflows();product=null;await open();const cold=await run.inspect();
 const coldOwner=cold.work.find(w=>w.id===c.workId);assert.equal(coldOwner.status,'ready');assert.equal(coldOwner.operationState.pending,null);assert.deepEqual(coldOwner.operationState.calls,before.work.find(w=>w.id===c.workId).operationState.calls);assert(coldOwner.interruptionRecoveries.some(r=>r.kind==='read_role_prepared_request'));
 assert.deepEqual(cold.work.find(w=>w.id===completed[0].id),before.work.find(w=>w.id===completed[0].id));
 assert.equal(cold.draftRef,original.draftRef);assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(bytes));
 assert.equal((await read(jdir+'/'+c.id+'/journey.json')).feedbackRecoveries.filter(r=>r.repairKind==='budget_search_capability').length,1);report.checks.push('cold-recovery-preserves-new-facts-single-recovery-and-original-production');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
finally{stopped=true;await journey?.close();await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({status:report.status,checks:report.checks,failure:report.failure?.message}));}
