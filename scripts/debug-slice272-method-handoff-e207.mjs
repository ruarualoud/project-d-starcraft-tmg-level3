import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {projectRosterWorkflowDelegatedScenesV1} from '../packages/roster-strategist/roster-workflow-state-reference-v1.mjs';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
const out=process.argv[2],mode=process.argv[3],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json'),p=c.base+'/workspace/decision-workflows/'+c.id;
const state=await read(p+'/workflow.json'),request=await read(p+'/artifacts/'+c.requestRef+'.json'),reply=await read(p+'/artifacts/'+c.replyRef+'.json');
const report={checks:[],failures:[],realProviderCalls:0,nativeCalls:0};
if(!mode.startsWith('remainder'))for(const [name,fn]of [
 ['successful-same-study-scene-selectable',async()=>{const scenes=await projectRosterWorkflowDelegatedScenesV1({state,workId:c.target,readArtifact:r=>read(p+'/artifacts/'+r+'.json')});assert(scenes.some(s=>s.stateRef.stateHash===c.sceneStateHash));}],
 ['actual-parameter-diagnostic-not-host-tag',async()=>{let result=projectRosterExperimentOperationCommandV1({request,output:reply.output});assert.equal(result.errors[0]?.code,'operation_step_parameters_invalid');assert(result.errors[0].alternatives.some(a=>a.required.includes('sceneSource')));assert(!result.errors[0].alternatives.some(a=>a.required.includes('kind')));}]
])try{await fn();report.checks.push(name);}catch(e){report.failures.push({name,message:e.message});}

if(mode==='green'||mode.startsWith('remainder'))try{
 const scenes=await projectRosterWorkflowDelegatedScenesV1({state,workId:c.target,readArtifact:r=>read(p+'/artifacts/'+r+'.json')});
 const {strategyRepairState,...base}=request;
 base.responseFormat=strategyRepairState.originalResponseFormat;
 base.promptNodes=base.promptNodes.filter(n=>!['experiment_operation_command','operation_step_parameter_repair','delegated_scene_identities'].includes(n.kind)).map(n=>n.kind==='local_contract_feedback'?{...n,originalOutput:reply.output,originalReplyRef:c.replyRef}:n);
 base.promptNodes.push({kind:'delegated_scene_identities',scenes});
 const prepared=prepareRosterExperimentOperationCommandV1(base);assert(prepared.operationStepRepairState);
 const chosen=prepared.promptNodes.find(n=>n.kind==='experiment_operation_command').savedSceneChoices.find(s=>s.stateRef.stateHash===c.sceneStateHash);assert(chosen);
 const parameters={pieceId:'player1-branch-a778b39cffc2',shots:['Haywire Missiles','Autocannon','Scatter Missiles'].map(n=>({profileKey:'army_units:goliath::assault::'+n,targetUnitId:'player2-stalker-2'})),sampleCount:256,seed:'goliath-vs-marine-stalker-1',precisionPolicy:'maximize_hits',reactionPolicy:'pass_all_optional',finishPolicy:'finish_after_list',casualtyPreferences:[{targetUnitId:'player2-stalker-2',modelIds:['player2-stalker-2-model-1','player2-stalker-2-model-2']}]};
 const output={publicReason:'OFFLINE explicit original semantic choices, not a strategy verdict.',unresolvedQuestions:reply.output.unresolvedQuestions,
 command:{kind:'repair_steps',repairs:{step1:{operation:'spatial',sceneSource:{kind:'saved_scene',sceneId:chosen.sceneId},parameters}}}};
 const mapped=projectRosterExperimentOperationCommandV1({request:prepared,output});assert.deepEqual(mapped.errors,[]);
 const order=mapped.output.workOrders[0],old=reply.output.command.workOrders[0],args=JSON.parse(order.steps[0].argumentsJson);
 await fs.writeFile(out+'/compiled-step.json',JSON.stringify({output,mapped,parameters},null,2));
 assert.equal(args.stateRef.stateHash,c.sceneStateHash);assert.deepEqual(args.queryArguments.steps,parameters.shots.map(({profileKey,targetUnitId})=>({profileKey,parameters:{targetUnitId}})));assert.equal(args.queryArguments.sampleCount,256);
 assert.deepEqual(args.queryArguments.casualtyPolicy,{kind:'ordered_model_ids',byTarget:Object.fromEntries(parameters.casualtyPreferences.map(p=>[p.targetUnitId,p.modelIds]))});
 for(const key of Object.keys(old).filter(k=>k!=='steps'))assert.deepEqual(order[key],old[key]);assert.equal(order.steps[0].stepId,old.steps[0].stepId);
 const conflict=structuredClone(output);conflict.command.repairs.step1.stepId='different';assert(projectRosterExperimentOperationCommandV1({request:prepared,output:conflict}).errors.length);
 const absent=structuredClone(output);delete absent.command.repairs.step1.sceneSource;assert(projectRosterExperimentOperationCommandV1({request:prepared,output:absent}).errors.length);
 const changed=structuredClone(state);changed.work.find(w=>w.id===c.target).bindings.rules='0'.repeat(64);
 const blocked=await projectRosterWorkflowDelegatedScenesV1({state:changed,workId:c.target,readArtifact:r=>read(p+'/artifacts/'+r+'.json')});assert(!blocked.some(s=>s.stateRef.stateHash===c.sceneStateHash));
 await fs.writeFile(out+'/semantic-fixture.json',JSON.stringify({parameters,sourceStateHash:c.sceneStateHash,unresolvedQuestions:reply.output.unresolvedQuestions}));
 report.checks.push('scoped-repair-retains-method-and-source','conflicts-missing-source-and-changed-facts-refused');
}catch(e){report.failures.push({name:'scoped-parameter-repair',message:e.message,stack:e.stack});}
report.status=report.failures.length?'failed':'passed';await fs.writeFile(out+'/'+mode+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(report.failures.length)process.exitCode=1;
