// Concrete DS45 root-scene ambiguity and K339 candidate/state binding regression.
// No Provider, Native sampling or production writes.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),id='decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const source=root+'/build/slice272-provider-convergence-e158-zB9Dje/kimi/workspace/decision-workflows/'+id+'/artifacts/';
const read=ref=>fs.readFile(source+ref+'.json','utf8').then(JSON.parse);
const saved=await read('6b05e6508ccdbe2e9740902dbf466905cf4e67c8233a9084ee4c397245cbb7cd');
const reply=(await read('76f9955731da3f189478b198221193833c85237892460802fb2640650c4b9ec3')).output;
const raw={...saved,responseFormat:saved.strategyRepairState.originalResponseFormat,promptNodes:saved.promptNodes.filter(n=>n.kind!=='experiment_operation_command')};delete raw.strategyRepairState;
const fresh=prepareRosterExperimentOperationCommandV1(raw),out=process.argv[3]??await fs.mkdtemp(root+'/build/slice272-method-inputs-e169-');
const dsBase=root+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const dsTurn=JSON.parse(await fs.readFile(dsBase+'/report.json','utf8')).turns.find(t=>t.index===41);
const dsArt=ref=>fs.readFile(dsBase+'/workspace/decision-workflows/'+id+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const dsSaved=await dsArt(dsTurn.after.lastCall.requestRef),dsReply=(await dsArt(dsTurn.after.lastCall.replyRef)).output;
const dsRaw={...dsSaved,responseFormat:dsSaved.strategyRepairState.originalResponseFormat,promptNodes:dsSaved.promptNodes.filter(n=>n.kind!=='experiment_operation_command')};delete dsRaw.strategyRepairState;
const dsFresh=prepareRosterExperimentOperationCommandV1(dsRaw),dsMapped=v=>projectRosterExperimentOperationCommandV1({request:dsFresh,output:v});
const report=process.argv[3]?JSON.parse(await fs.readFile(out+'/result.json','utf8')):{out,mode:process.argv[2],checks:[],realProviderCalls:0,nativeQueries:0};
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
const mapped=v=>projectRosterExperimentOperationCommandV1({request:fresh,output:v});
try{
 const ambiguous=structuredClone(dsReply),base=reply.command.workOrders[0].steps[0];
 ambiguous.command.workOrders[0].steps=[{...ambiguous.command.workOrders[0].steps[0],kind:'scene_inspection',operation:'inspect',argumentsJson:'{}',bindings:[],sceneSource:{kind:'authored_arguments'}}];
 ambiguous.command.workOrders[0].completionStepId='';
 const rejectRoot=dsMapped(ambiguous).errors.length>0;
 const node=fresh.promptNodes.find(n=>n.kind==='experiment_operation_command');
 const candidateChoice=node.comparisonCandidateChoices?.find(c=>c.choiceId==='comparison-alternative');
 report.reproduction={ambiguousRootRejected:rejectRoot,hostCandidateSelectionAvailable:Boolean(candidateChoice)};
 assert(rejectRoot,'DS45: authored_arguments + {} still silently inspects root');
 if(process.argv[2]==='red-scene')assert.fail('Root-scene reproduction unexpectedly passed');
 assert(candidateChoice,'K339: candidate construction still requires model-authored JSON and state bindings');
 assert(['green','editor'].includes(process.argv[2]));
 assert.deepEqual(projectRosterExperimentOperationCommandV1({request:saved,output:reply}).errors,[],'Old paid wire is immutable; it is still subject to the old compiler');
 const good=structuredClone(reply);
 good.command.workOrders[0].steps=[{stepId:base.stepId,kind:'comparison_candidate',operation:'candidate_context',candidateChoiceId:candidateChoice.choiceId,guards:base.guards,publicReason:'OFFLINE E169: select the author-approved alternative; Native legality remains required.'}];
 good.command.workOrders[0].completionStepId='';
 const projected=mapped(good);assert.deepEqual(projected.errors,[]);
 const candidate=JSON.parse(projected.output.workOrders[0].steps[0].argumentsJson).candidateInput;
 const prior=raw.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.currentArmyConfiguration.value;
 if(!report.checks.includes('author-selected-candidate-host-assembly-and-reject-mixed-state')){
 assert(!candidate.units.some(u=>u.unitInstanceId==='player1-branch-a778b39cffc2'));
 assert.equal(candidate.units.find(u=>u.unitInstanceId==='player1-marine-5').upgrades.length,6);
 assert.deepEqual(candidate.units.filter(u=>u.unitInstanceId!=='player1-marine-5'),prior.units.filter(u=>u.unitInstanceId!=='player1-branch-a778b39cffc2'));
 assert.deepEqual(candidate.tacticalCardRecordKeys,prior.tacticalCardRecordKeys);assert.equal(candidate.mineralBudget,2000);
 for(const change of [s=>s.bindings=[{argumentPointer:'/stateRef',fromStepId:'',fromEvidenceNumber:1395,resultPointer:'/stateRef'}],s=>s.argumentsJson='{}',s=>s.candidateChoiceId='invented']){
  const bad=structuredClone(good);change(bad.command.workOrders[0].steps[0]);assert(mapped(bad).errors.length);
 }
 report.checks.push('author-selected-candidate-host-assembly-and-reject-mixed-state');
 }
 if(!report.checks.includes('explicit-root-saved-and-prior-state-no-prose-default')){
 const inspect=structuredClone(ambiguous),step=inspect.command.workOrders[0].steps[0];
 const sceneNode=dsFresh.promptNodes.find(n=>n.kind==='experiment_operation_command');
 step.sceneSource={kind:'initial_state'};assert.deepEqual(dsMapped(inspect).errors,[]);assert.equal(JSON.parse(dsMapped(inspect).output.workOrders[0].steps[0].argumentsJson).base.kind,'source');
 step.sceneSource={kind:'saved_scene',sceneId:sceneNode.savedSceneChoices[0].sceneId};assert.deepEqual(dsMapped(inspect).errors,[]);
 assert.deepEqual(JSON.parse(dsMapped(inspect).output.workOrders[0].steps[0].argumentsJson).stateRef,sceneNode.savedSceneChoices[0].stateRef);
 step.sceneSource={kind:'prior_step',stepId:base.stepId};assert.deepEqual(dsMapped(inspect).errors,[]);
 assert.deepEqual(dsMapped(inspect).output.workOrders[0].steps[0].bindings,[{argumentPointer:'/stateRef',fromStepId:base.stepId,fromEvidenceNumber:0,resultPointer:'/stateRef'}]);
 step.argumentsJson='{"stateRef":{}}';assert(dsMapped(inspect).errors.length);
 report.checks.push('explicit-root-saved-and-prior-state-no-prose-default');
 }
 const editorRaw=structuredClone(raw);editorRaw.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task={source:'literal',value:{failedOrder:projectRosterExperimentOperationCommandV1({request:saved,output:reply}).output.workOrders[0],error:{code:'OFFLINE_E169_CANDIDATE_BINDING',dispatchOutcome:'not_dispatched'}}};
 editorRaw.promptNodes=editorRaw.promptNodes.filter(n=>n.kind!=='evidence_delivery_handoff');
 const editor=prepareRosterWorkOrderEditCommandV1(editorRaw),p=editor.responseFormat.schema.properties.command.anyOf.find(v=>v.properties.kind.enum.includes('patch')).properties;
 const command=Object.fromEntries(Object.keys(p).map(k=>[k,k==='kind'?'patch':['reads','catalogueQueries'].includes(k)?[]:null]));
 command.stepEdits={upsert:[{step:good.command.workOrders[0].steps[0],beforeStepId:null}],remove:[]};
 const edited=projectRosterWorkOrderEditCommandV1({request:editor,output:{publicReason:'OFFLINE E169: repair the failed candidate operation through the same selector.',command}});
 assert.deepEqual(edited.errors,[]);assert.deepEqual(JSON.parse(edited.output.workOrders[0].steps[0].argumentsJson).candidateInput,candidate);
 assert.deepEqual(edited.output.workOrders[0].steps[1],projectRosterExperimentOperationCommandV1({request:saved,output:reply}).output.workOrders[0].steps[1]);
 report.checks.push('method-and-editor-share-identical-candidate-contract');
 report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
