// Reproduces actual uninitialised source with joint query. No Native execution.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {evaluateJointTemporalV1} from '../packages/roster-strategist/pregame-joint-temporal-v1.mjs';
import {rosterWorkflowChoiceContractV1,rosterWorkflowDelegatedStepKindV1} from '../packages/roster-strategist/roster-workflow-graph-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=new URL('../',import.meta.url).pathname,out=await fs.mkdtemp(root+'build/slice272-joint-preparation-e109-');
const original=root+'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const inspected=(await read(original+'/artifacts/dc803f5a130ae4bbf3238d5a43b8bd1e9ce7732e2659972cb9e8430af98a6d8a.json')).value;
const fixture=await read(root+'build/slice272-joint-native-e109-lbol0M/input.json');
const args={...fixture.args,base:{kind:'source'}};
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
try{
 let error;try{await evaluateJointTemporalV1({query:args,ports:{inspect:()=>inspected.receipt}});}catch(e){error=e;}
 assert.equal(error?.code,'PREGAME_JOINT_TEMPORAL_INPUT_INVALID');
 assert.equal(error.detail.reason,'native_start_not_initialized');
 assert.equal(error.detail.searchStarted,false,'Failure must retain the same no-search source binding used by the product repair contract');
 assert.equal(error.detail.baseStateHash,inspected.stateRef.stateHash);report.checks.push('real saved setup returns exact uninitialised source without Native execution');
 const request={operation:'bounded_joint_temporal',args};
 const failure={operation:request.operation,code:error.code,queryRepair:error.queryRepair,submittedArguments:{...args,stateRef:inspected.stateRef}};
 const state={scope:fixture.work.bindings,work:[{id:'joint',inputs:{request:{value:request}}},{id:'repair',repairOf:'joint',inputs:{task:{value:{failure}}}}]};
 const choice=rosterWorkflowChoiceContractV1({state,workId:'repair'});
 assert.ok(choice.allowedOperations.includes('scenario'),'Joint source repair must permit the exact Native initialisation prerequisite');
 assert.equal(choice.completionOperation.operation,'bounded_joint_temporal');
 const init=inspected.receipt.scenarioConstruction.firstRoundInitialization.workflowArguments;
 assert.equal(rosterWorkflowDelegatedStepKindV1(choice,{operation:'scenario',args:init}),'prerequisite');
 assert.equal(rosterWorkflowDelegatedStepKindV1(choice,{operation:'native_action',args:{}}),'outside');
 assert.equal(rosterWorkflowDelegatedStepKindV1(choice,{operation:'scenario',args:{spec:{...init.spec,phase:'movement'}}}),'outside');
 const [compiled]=compileRosterWorkflowExperimentV1({scope:fixture.work.bindings,namespace:'joint-preparation',choiceContract:choice,evidenceDirectory:[],order:{orderId:'prepare',purpose:'Same exact source only',experimentScope:fixture.work.inputs.request.value.experimentScope??fixture.work.experimentScope,scenarioAssumptions:[],stopAndReturnToModelWhen:'Prepare only; joint result still pending',steps:[{stepId:'prepare',operation:'scenario',argumentsJson:JSON.stringify({...init,stateRef:inspected.stateRef}),bindings:[],guards:[],publicReason:'Native source prerequisite'}]}});
 assert.ok(compiled.inputs.request.value.guards.some(g=>g.name==='temporalInitializationSource'));
 report.checks.push('same product allows exact private preparation, denies teleport/Native scope expansion');
 assert.deepEqual(rosterWorkflowChoiceContractV1({state:JSON.parse(JSON.stringify(state)),workId:'repair'}),choice);report.checks.push('cold contract preserves target, source and completion responsibility');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,detail:e.detail??null,stack:e.stack?.split('\n').slice(0,4)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
