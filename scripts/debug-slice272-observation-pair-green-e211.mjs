import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {assertRosterSavedObservationPairV1} from '../packages/roster-strategist/roster-comparison-observation-v1.mjs';
import {createRosterComparisonSceneGateV1} from '../packages/roster-strategist/roster-comparison-scene-entry-v1.mjs';
import {compareRosterMeasuredObservationsV1} from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
import {projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json');
const source=c.base+'/workspace/decision-workflows/'+c.id,readArtifact=r=>read(source+'/artifacts/'+r+'.json');
const report=await read(out+'/green.json').catch(()=>({checks:[],realProviderCalls:0,nativeCalls:0})); if(report.failure){(report.previousFailures??=[]).push(report.failure);delete report.failure;}report.status='running';
const save=()=>fs.writeFile(out+'/green.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
const work=report.checks.includes('actual-saved-pair-compiles-with-unchanged-parameters')?await read(out+'/compiled.json'):compileRosterWorkflowExperimentV1(c.options);await fs.writeFile(out+'/compiled.json',JSON.stringify(work));
assert.equal(work.length,1);const selected=work[0].inputs.request.value,binding=selected.comparisonBinding,spec=selected.args;
if(!report.checks.includes('actual-saved-pair-compiles-with-unchanged-parameters')){
assert.equal(binding.participantBindingMode,'saved_observation_pair_v1');
assert.deepEqual(spec,JSON.parse(c.options.order.steps[0].argumentsJson));await mark('actual-saved-pair-compiles-with-unchanged-parameters');}
if(!report.checks.includes('physical-shared-scene-still-rejects-different-arm-participants')){
const physical=structuredClone(c.options);physical.order.steps[0].operation='native_action';
assert.throws(()=>compileRosterWorkflowExperimentV1(physical),e=>e.code==='ROSTER_COMPARISON_BINDING_INVALID'&&e.detail.reason==='purpose_participant_configuration_mismatch');
await mark('physical-shared-scene-still-rejects-different-arm-participants');}
if(!report.checks.includes('both-actual-sources-validated-arithmetic-correct-wrong-arm-and-config-rejected')){
const sources={};for(const [side,n]of [['left',2843],['right',2833]]){const e=c.options.evidenceDirectory[n-1];const saved=await readArtifact(e.artifactRef);sources[side]={value:saved.kind?saved.value:saved,artifactRef:e.artifactRef,evidenceId:e.id};}
const proof=assertRosterSavedObservationPairV1({binding,sources,spec});assert.equal(proof.status,'matched');
assert(createRosterComparisonSceneGateV1().sourcesMatch(binding,[{value:sources.left.value,arm:'current'},{value:sources.right.value,arm:'alternative'}]));
assert.throws(()=>assertRosterSavedObservationPairV1({binding,spec,sources:{left:sources.right,right:sources.left}}),e=>e.detail.reason==='saved_observation_arm_or_configuration_mismatch');
const altered=structuredClone(sources);altered.left.value.participantConfigurationCheck.expectedConfigurations[0].upgrades=[];
assert.throws(()=>assertRosterSavedObservationPairV1({binding,spec,sources:altered}),e=>e.detail.reason==='saved_observation_arm_or_configuration_mismatch');
const arithmetic=compareRosterMeasuredObservationsV1({spec,sources});assert.equal(arithmetic.resultStatus,'ok');
assert.equal(arithmetic.observation.referenceValue,0.55859375);assert.equal(arithmetic.observation.candidateValue,0.09765625);
assert.equal(arithmetic.observation.difference,-0.4609375);assert.equal(arithmetic.strategyApprovalGranted,false);
await fs.writeFile(out+'/saved-source-arithmetic.json',JSON.stringify({proof,arithmetic},null,2));await mark('both-actual-sources-validated-arithmetic-correct-wrong-arm-and-config-rejected');}
const request=await readArtifact('6d6c5e79eac135341ccda2a9a45b5db286baa24e44790e5044b1def31f7c28ac'),reply=await readArtifact('e060373d5dfb33ff29383f86c59a9dd0b3477ff27f7dd89564a2b69b0553ad9e');
const mapped=projectRosterWorkOrderEditCommandV1({request,output:reply.output});await fs.writeFile(out+'/saved-edit-projection.json',JSON.stringify(mapped));
assert.deepEqual(mapped.errors,[]);assert.equal(mapped.output.workOrders.length,1);const edited=compileRosterWorkflowExperimentV1({...c.options,order:mapped.output.workOrders[0]});assert.deepEqual(edited[0].inputs.request.value.args,spec);assert(mapped.projection.some(p=>p.rule==='source_semantic_parameters_unwrapped_v1'));
const conflict=structuredClone(reply.output);conflict.command.stepEdits.upsert[0].step.parameters={metric:'different'};
assert(projectRosterWorkOrderEditCommandV1({request,output:conflict}).errors.length);
const bound=structuredClone(reply.output);bound.command.stepEdits.upsert[0].step.bindings=[{argumentPointer:'/x'}];
assert(projectRosterWorkOrderEditCommandV1({request,output:bound}).errors.length);
await mark('actual-saved-edit-unwrapped-losslessly-conflicting-channels-rejected');
report.status='passed';
}catch(e){report.status='failed';report.failure={code:e.code,message:e.message,detail:e.detail,stack:e.stack};process.exitCode=1;}
await save();console.log(JSON.stringify({out,status:report.status,checks:report.checks,failure:report.failure}));
