// Concrete E156 defect: same product interface, injected model transport only.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assertPregameScenarioIntentV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {assertRosterLocalScenarioPlacementsV1} from '../packages/roster-strategist/roster-experiment-scope-v1.mjs';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),pair=root+'/build/slice272-provider-convergence-e156-y4JqGe';
const base=pair+'/kimi',id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const source=base+'/workspace/decision-workflows/'+id;
const original=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/'+id;
const workId='product:strategy-hypothesis:v1:3bd6662e29c07a8c687a:purpose:v1:study:order-repair0:order-repair0';
const resume=process.argv[2]??null;
if(resume&&!resume.startsWith(root+'/build/slice272-tool-contract-e157-'))throw Error('Invalid resume');
const out=resume??await fs.mkdtemp(root+'/build/slice272-tool-contract-e157-'),workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
const read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const report={status:'running',out,checks:[],providerCalls:0,injectedCalls:0,nativeCalls:0,originalWrites:0,
  boundary:'Parameter diagnosis, interface delivery, command mapping, product queue and cold recovery. No Native scene legality/damage or model-strategy claim.'};
if(resume){const prior=await read(out+'/result.json');await fs.writeFile(out+'/prior-failure-'+Date.now()+'.json',JSON.stringify(prior,null,2));report.checks=prior.checks;report.injectedCalls=prior.injectedCalls;report.reusedPassedChecks=true;}
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
await fs.writeFile(root+'/build/e157-current.json',JSON.stringify({out,phase:'green',pid:process.pid},null,2));
let product,run,secure,captured,stop=true;
const sourceBytes=await fs.readFile(source+'/workflow.json'),originalHash=hash(await fs.readFile(original+'/workflow.json'));
const oldRequest=await read(pair+'/deepseek/workspace/decision-workflows/'+id+'/artifacts/fb4011f86f70b5a4ffc87c18194a217cab44b846fe644033cc97942bd40a0f96.json');
const badOrder=oldRequest.strategyRepairState.failedOrder;
function wire(request,action,fields={}){
 const variant=request.responseFormat.schema.properties.command.anyOf.find(s=>s.properties.kind.enum.includes(action));
 assert(variant,'Requested fixture operation must actually be offered');
 const command=Object.fromEntries(Object.keys(variant.properties).map(k=>[k,['reads','catalogueQueries','unresolvedQuestions'].includes(k)?[]:null]));
 return {publicReason:'Explicit offline repair fixture for the observed interface defect; no Native outcome asserted.',command:{...command,kind:action,...fields}};
}
function correctedSteps(order){
 const scene=structuredClone(order.steps.find(s=>s.operation==='scenario'));
 scene.argumentsJson=JSON.stringify({spec:{kind:'hypothetical_geometry',preservePositions:false,phase:'assault',activeSideKey:'player1',
  placements:[{pieceId:order.experimentScope.participantUnitIds[0],xInches:6,yInches:6},
    {pieceId:order.experimentScope.participantUnitIds[1],xInches:13,yInches:6}]}});
 scene.publicReason='Offline explicit coordinate fixture, not a proven base-edge distance or legal Native scene.';
 const attack=structuredClone(order.steps.find(s=>s.operation==='spatial'));
 const args=JSON.parse(attack.argumentsJson);attack.argumentsJson=JSON.stringify({queryKind:args.queryKind,queryArguments:args.argumentsJson});
 attack.bindings=[{argumentPointer:'/stateRef',fromStepId:scene.stepId,fromEvidenceNumber:0,resultPointer:'/stateRef'}];
 const inspection={stepId:'read-current-scene',operation:'inspect',argumentsJson:'{}',
  bindings:[{argumentPointer:'/stateRef',fromStepId:scene.stepId,fromEvidenceNumber:0,resultPointer:'/stateRef'}],guards:[],
  publicReason:'Explicit saved-scene inspection added by the injected method author; no result is invented.'};
 return {upsert:[{step:scene,beforeStepId:null},{step:inspection,beforeStepId:attack.stepId},{step:attack,beforeStepId:null}],remove:[]};
}
async function open(env,job){
 product=await createRosterPlanningProductModuleV1({root,fixtureRoot:env.fixtureRoot,dataDirectory:workspace,
  mapConfiguration:env.mapConfiguration,referenceArmyRecipes:env.referenceArmyRecipes,deliberationFactory:secure.factory});
 run=await product.openDecisionWorkflow({runId:id,setup:job.seed.setup,candidateInput:job.seed.candidateInput,
  shouldStopReadQuery:()=>stop,onRequest:r=>{captured=r;},onReply:()=>{stop=true;},onTool:()=>{report.nativeCalls++;assert.fail('No Native execution authorized in this gate');}});
}
try{
 const edits=correctedSteps(badOrder);
 if(!report.checks.includes('actual-bad-placement-correctly-classified-with-valid-and-unauthorized-boundaries')){
 const args=JSON.parse(badOrder.steps[0].argumentsJson);
 let diagnostic;try{assertPregameScenarioIntentV1(args.spec);}catch(e){diagnostic=e;}
 assert.equal(diagnostic?.code,'PREGAME_LAB_PLACEMENT_INPUT_INVALID');
 assert(diagnostic.queryRepair.failureTargets.some(t=>t.requestPointer.endsWith('/pieceId')));
 assert.equal(diagnostic.queryRepair.coordinateContext.sourceGeometryAvailable,false);
 const fixed=JSON.parse(edits.upsert[0].step.argumentsJson);
 assertPregameScenarioIntentV1(fixed.spec);assertRosterLocalScenarioPlacementsV1({scope:badOrder.experimentScope,args:fixed});
 const unauthorized=structuredClone(fixed);unauthorized.spec.placements[0].pieceId='explicit-undeclared-fixture';
 assertPregameScenarioIntentV1(unauthorized.spec);
 assert.throws(()=>assertRosterLocalScenarioPlacementsV1({scope:badOrder.experimentScope,args:unauthorized}),{code:'ROSTER_EXPERIMENT_UNDECLARED_PARTICIPANT'});
 for(const spec of [{...fixed.spec,placements:[{pieceId:'x',xInches:-1,yInches:1}]},
  {...fixed.spec,placements:[{pieceId:'x',xInches:1,yInches:NaN}]},
  {...fixed.spec,placements:[{pieceId:'x',modelPositions:[{xInches:1,yInches:1}]}]}])
   assert.throws(()=>assertPregameScenarioIntentV1(spec),{code:'PREGAME_LAB_PLACEMENT_INPUT_INVALID'});
 await fs.writeFile(out+'/parameter-diagnostic.json',JSON.stringify({code:diagnostic.code,queryRepair:diagnostic.queryRepair},null,2));
 await mark('actual-bad-placement-correctly-classified-with-valid-and-unauthorized-boundaries');
 }
 const raw={...oldRequest,responseFormat:oldRequest.strategyRepairState.originalResponseFormat,
  promptNodes:oldRequest.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};delete raw.strategyRepairState;
 const typed=prepareRosterWorkOrderEditCommandV1(raw);
 const readCommand=wire(typed,'read');assert.deepEqual(projectRosterWorkOrderEditCommandV1({request:typed,output:readCommand}).errors,[]);
 const conclusion=wire(typed,'conclude',{conclusion:{status:'blocked',answer:'Offline unexecuted fixture; no outcome claimed.',evidenceNumbers:[],nativeFacts:[],conditions:[],hypothesisAssessments:[]},unresolvedQuestions:['No Native measurement executed.']});
 assert.deepEqual(projectRosterWorkOrderEditCommandV1({request:typed,output:conclusion}).errors,[]);
 const nested=structuredClone(conclusion);nested.command.conclusion.unresolvedQuestions=['incorrect nesting'];
 assert(projectRosterWorkOrderEditCommandV1({request:typed,output:nested}).errors.length);
 const injected=wire(typed,'patch',{stepEdits:edits});
 assert.deepEqual(projectRosterWorkOrderEditCommandV1({request:typed,output:injected}).errors,[]);
 await mark('operation-specific-commands-map-without-inactive-field-guessing');
 await fs.mkdir(isolated+'/artifacts',{recursive:true});
 for(const n of await fs.readdir(source+'/artifacts'))if(/^[a-f0-9]{64}\.json$/.test(n))await fs.symlink(source+'/artifacts/'+n,isolated+'/artifacts/'+n);
 await fs.mkdir(workspace+'/laboratory-sources',{recursive:true});
 for(const n of await fs.readdir(base+'/workspace/laboratory-sources'))if(/^[a-f0-9]{64}\.json\.gz$/.test(n))await fs.symlink(base+'/workspace/laboratory-sources/'+n,workspace+'/laboratory-sources/'+n);
 await fs.writeFile(isolated+'/workflow.json',sourceBytes);
 const env=await read(base+'/product-environment.json'),job=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 secure=await createRosterPlanningSecureDeliberationFactoryV1({profile:{providerProfileId:'e157-offline',version:'1',integrity:{hash:'a'.repeat(64)},provider:'fake',model:'fake'},
  readCredential:async()=>({credentialBytes:Buffer.from('offline-fixture-not-a-key')}),
  createRegistry:()=>({resolveEgressBinding:async()=>({ok:true,egressBinding:{endpoint:{url:'https://example.invalid/responses'},model:'fake',temperature:0,topP:1,maxOutputUnits:12000}})}),
  createWorker:()=>({attachCredential:async()=>({ok:true,workerRef:'offline-e157'}),close:async()=>{},send:async()=>{
   assert(report.injectedCalls<2,'Only patch and its source confirmation');
   const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
   assert(captured.promptNodes.some(n=>n.kind==='work_order_repair_context'));
   assert.equal(assignment.inputs.draft.source,'deferred_context');
   const contracts=assignment.inputs.selectedMethodContracts.value.contracts;
   assert(contracts.some(c=>c.operation==='scenario'&&c.contract));
   assert(captured.promptNodes.find(n=>n.kind==='work_order_edit_command').commandFormVersion===1);
   if(!report.injectedCalls){assert(assignment.inputs.currentMethodParameterDiagnostics.value.issues.some(e=>e.code==='PREGAME_LAB_PLACEMENT_INPUT_INVALID'));}
   const output=report.injectedCalls?wire(captured,'confirm'):wire(captured,'patch',{stepEdits:correctedSteps(captured.strategyRepairState.failedOrder)});
   const number=report.injectedCalls+1;await fs.writeFile(out+'/request-'+number+'.json',JSON.stringify(captured));await fs.writeFile(out+'/injected-reply-'+number+'.json',JSON.stringify(output,null,2));
   report.injectedCalls++;return {status:200,transportReceipt:{receiptHash:hash(JSON.stringify(output))},payload:{status:'completed',usage:{input_tokens:1,output_tokens:1,total_tokens:2},output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output)}]}]}};
  }})});
 await open(env,job);stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});stop=true;
 let state=await run.inspect(),work=state.work.find(w=>w.id===workId);
 await fs.writeFile(out+'/after-patch-work.json',JSON.stringify(work,null,2));
 const result=await run.readArtifact(work.resultRef);await fs.writeFile(out+'/after-patch-result.json',JSON.stringify(result,null,2));
 assert.equal(result.value.status,'evidence_reads_pending_recheck',JSON.stringify(work.operationState?.correction??work.failure));
 assert(work.operationState.workOrderEditPreparation);
 assert(work.operationState.evidenceReadHandoffs.at(-1).priorErrors.some(e=>e.reason==='selected_operation_contract_not_delivered'));
 assert.equal(state.work.filter(w=>w.id.startsWith(workId+':order')&&w.role==='roster_workflow_tool').length,0);
 await mark('same-product-new-operation-auto-delivery-preserves-unexecuted-proposal');
 // Cold recovery at the real source-return boundary, not a hand-written state.
 const boundary=await fs.readFile(isolated+'/workflow.json');
 await product.closeDecisionWorkflows();product=null;run=null;await open(env,job);
 assert.deepEqual(await fs.readFile(isolated+'/workflow.json'),boundary);
 stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:workId});stop=true;
 state=await run.inspect();work=state.work.find(w=>w.id===workId);
 await fs.writeFile(out+'/after-confirm-work.json',JSON.stringify(work,null,2));
 const final=await run.readArtifact(work.resultRef);await fs.writeFile(out+'/after-confirm-result.json',JSON.stringify(final,null,2));
 assert.equal(work.status,'evidence_ready',JSON.stringify(work.operationState?.correction??work.failure));
 assert.equal(final.value.failedWorkOrders.length,0);assert.equal(final.value.workOrders.length,1);
 const jobs=state.work.filter(w=>w.id.startsWith(workId+':order'));
 assert.equal(jobs.filter(w=>w.role==='roster_workflow_tool').length,3);
 assert(jobs.some(w=>w.role==='roster_workflow_fact_summary'&&w.status==='waiting_dependency'));
 await fs.writeFile(out+'/compiled-jobs.json',JSON.stringify(jobs,null,2));
 await mark('cold-source-confirmation-compiles-original-product-parent-queue');
 const draftRef=state.draftRef,events=state.events.length;
 await product.closeDecisionWorkflows();product=null;run=null;await open(env,job);
 state=await run.inspect();assert.equal(state.draftRef,draftRef);assert.equal(state.events.length,events);
 assert.deepEqual(state.work.filter(w=>w.id.startsWith(workId+':order')),jobs);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(sourceBytes));
 assert.equal(hash(await fs.readFile(original+'/workflow.json')),originalHash);assert.equal(report.nativeCalls,0);
 await mark('cold-final-queue-original-d-and-source-copy-preserved');report.status='passed';
}catch(error){report.status='failed';report.failure={code:error.code??null,message:error.message.slice(0,12000),detail:error.detail??null};process.exitCode=1;}
finally{await product?.closeDecisionWorkflows();await secure?.close();await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure}));}
