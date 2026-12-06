import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterPlanningProductModuleV1} from '../packages/product-composition/roster-planning-product-module-v1.mjs';
import {projectRosterUnissuedReadRoleRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterSemanticParameterStepV1} from '../packages/roster-strategist/roster-semantic-parameters-v1.mjs';
import {RosterWorkflowDispatchPause} from '../packages/roster-strategist/roster-workflow-dispatch-control-v1.mjs';
const root=process.cwd(),[base,out]=process.argv.slice(2),read=p=>fs.readFile(p,'utf8').then(JSON.parse),hash=b=>createHash('sha256').update(b).digest('hex');
const report={checks:[],providerCalls:0,status:'running'},meta=await read(base+'/product-run.json'),id=meta.workflowId,source=base+'/workspace/decision-workflows/'+id;
const originalBytes=await fs.readFile(source+'/workflow.json'),state=JSON.parse(originalBytes),target='product:initial-army-and-plan:investigation',work=state.work.find(w=>w.id===target);
const artifact=ref=>read(source+'/artifacts/'+ref+'.json');
let product,request;
try{
 const proof=await projectRosterUnissuedReadRoleRecoveryV1({state,work,readArtifact:artifact});assert.equal(proof?.engineeringChangeId,'e233-factored-candidate-contract');
 for(const altered of [{...work,operationState:{...work.operationState,pending:{phase:'provider_entered'}}},{...work,interruptionRecoveries:[proof]}])
  assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state,work:altered,readArtifact:artifact}),null);
 report.checks.push('exact unissued failure recoverable once; in-flight and repeated recovery rejected');
 const savedGate=await read(root+'/build/slice272-unknown-roster-product-ceTm9Y/workspace/decision-workflows/e233-hypothesis/workflow.json');
 const savedDraft=await read(root+'/build/slice272-unknown-roster-product-ceTm9Y/workspace/decision-workflows/e233-hypothesis/artifacts/'+savedGate.draftRef+'.json');
 const candidate=savedDraft.candidateInput;
 for(const mode of ['input','delta']){
  const choice=mode==='input'?{kind:mode,candidateInput:candidate}:{kind:mode,candidateEdits:{unitIdsToRemove:[]}};
  const common={stepId:'candidate',operation:'candidate_context',referenceScene:{kind:'none'}};
  const result=projectRosterSemanticParameterStepV1({...common,kind:'candidate_context_parameters',parameters:{candidate:choice,opponentCandidateInput:candidate}},3);
  assert.deepEqual(result.errors,[]);const args=JSON.parse(result.step.argumentsJson);
  assert.deepEqual(args.opponentCandidateInput,candidate);assert.deepEqual(args[mode==='input'?'candidateInput':'candidateEdits'],choice[mode==='input'?'candidateInput':'candidateEdits']);
  const legacy=projectRosterSemanticParameterStepV1({...common,kind:'candidate_'+mode+'_parameters',parameters:{...args}},3);
  assert.deepEqual(legacy.errors,[]);assert.deepEqual(JSON.parse(legacy.step.argumentsJson),args);
 }
 report.checks.push('factored full/delta candidates preserve values; legacy reply compilation unchanged');
 const workspace=out+'/workspace',isolated=workspace+'/decision-workflows/'+id;
 const link=async(a,b)=>{await fs.mkdir(b,{recursive:true});for(const n of await fs.readdir(a))await fs.symlink(a+'/'+n,b+'/'+n);};
 await link(source+'/artifacts',isolated+'/artifacts');await fs.copyFile(source+'/workflow.json',isolated+'/workflow.json');
 await link(base+'/workspace/laboratory-sources',workspace+'/laboratory-sources');
 const env=await read(base+'/product-environment.json'),journey=await read(base+'/workspace/decision-product-journeys/'+id+'/journey.json');
 const input={root,fixtureRoot:env.fixtureRoot,mapConfiguration:env.mapConfiguration,dataDirectory:workspace,referenceArmyRecipes:env.referenceArmyRecipes,
  deliberationFactory:{availability:()=>({available:true,modelVersion:'offline',paidProvider:false}),createForRun:async()=>({deliberate:async()=>{throw Error('MUST_NOT_DISPATCH');}})}};
 const open=async()=>{product=await createRosterPlanningProductModuleV1(input);return product.openDecisionWorkflow({runId:id,setup:journey.seed.setup,candidateInput:journey.seed.candidateInput,
  onRequest:async value=>{request=value;await fs.writeFile(out+'/request.json',JSON.stringify(value));throw new RosterWorkflowDispatchPause('e233-request-construction-proven');}});};
 let run=await open();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target});
 assert(request,'product did not reach request');assert.equal(request.roundKind,'roster_workflow_experiment_planner');
 report.schemaBytes=Buffer.byteLength(JSON.stringify(request.responseFormat.schema));assert(report.schemaBytes<=128*1024);
 assert(!JSON.stringify(request).includes('hidden-roster-canary-'));
 const after=await run.inspect();assert.equal(after.work.find(w=>w.id==='product:initial-army-and-plan').resultRef,state.work.find(w=>w.id==='product:initial-army-and-plan').resultRef);
 assert.equal(after.work.find(w=>w.id===target).operationState.calls.length,0);assert.equal(after.draftRevision,0);
 report.checks.push('outer product resumes failed investigation to current request; paid parent result reused');
 await product.closeDecisionWorkflows();product=null;run=await open();const cold=await run.inspect();
 assert.equal(cold.work.find(w=>w.id===target).operationState.calls.length,0);assert.equal(cold.draftRef,state.draftRef);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),hash(originalBytes));
 report.checks.push('cold product restore; original workflow and draft untouched');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1;}
finally{if(product)await product.closeDecisionWorkflows();await fs.writeFile(out+'/gate.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
