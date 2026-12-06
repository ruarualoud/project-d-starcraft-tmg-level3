// Reproduce the v3 spatial-selection/parent conflict and unselected probability root.
// Saved request only; no Provider, Native dispatch or production writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=root+'/build/slice272-provider-convergence-e158-zB9Dje/kimi/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/';
const read=ref=>fs.readFile(source+ref+'.json','utf8').then(JSON.parse);
const saved=await read('6b05e6508ccdbe2e9740902dbf466905cf4e67c8233a9084ee4c397245cbb7cd');
const reply=(await read('76f9955731da3f189478b198221193833c85237892460802fb2640650c4b9ec3')).output;
const raw={...saved,responseFormat:saved.strategyRepairState.originalResponseFormat,promptNodes:saved.promptNodes.filter(n=>n.kind!=='experiment_operation_command')};delete raw.strategyRepairState;
const request=prepareRosterExperimentOperationCommandV1(raw);
const map=output=>projectRosterExperimentOperationCommandV1({request,output});
const out=await fs.mkdtemp(root+'/build/slice272-scene-ownership-e171-');
const report={out,checks:[],realProviderCalls:0,nativeQueries:0};
try{
 const output=structuredClone(reply),order=output.command.workOrders[0];
 const step={stepId:'selected-threat',kind:'spatial_query',operation:'spatial',
  sceneSource:{kind:'action_selection'},argumentsJson:JSON.stringify({queryKind:'action_specific_threat',
   selection:{fromStepId:'inspect-chosen-scene',kind:'domain',index:0},queryArguments:{parameters:{targetUnitId:'player2-stalker-2'}}}),
  bindings:[],guards:[],publicReason:'OFFLINE: query this explicitly selected Native menu action; Host owns its scene.'};
 order.steps=[step];order.completionStepId='';
 const selected=map(output);report.reproduction={selectedMenuErrors:selected.errors};
 assert.deepEqual(selected.errors,[],'A valid Native menu selector has no representable v3 sceneSource; every v3 choice competes with its parent');
 const canonical=JSON.parse(selected.output.workOrders[0].steps[0].argumentsJson);
 assert.deepEqual(canonical,JSON.parse(step.argumentsJson));assert.deepEqual(selected.output.workOrders[0].steps[0].bindings,[]);
 for(const sceneSource of [{kind:'initial_state'},{kind:'prior_step',stepId:'another-scene'}]){
  const bad=structuredClone(output);bad.command.workOrders[0].steps[0].sceneSource=sceneSource;assert(map(bad).errors.length,'Do not combine an action-menu parent with an independent parent');
 }
 const noSelector=structuredClone(output);noSelector.command.workOrders[0].steps[0].argumentsJson='{"queryKind":"map.inspect","queryArguments":{}}';assert(map(noSelector).errors.length);
 report.checks.push('native-menu-is-the-only-parent-and-conflicts-rejected');
 const {ROSTER_WORKFLOW_OPERATIONS_V1:registry}=await import('../packages/roster-strategist/roster-workflow-operation-contracts-v1.mjs');
 assert.equal(Object.keys(registry).length,31);
 for(const [operation,contract] of Object.entries(registry)){
  if(contract.parentMode!=='explicit_scene'&&contract.parentMode!=='scene_or_action_selection')continue;
  const value=structuredClone(output),s=value.command.workOrders[0].steps[0];
  Object.assign(s,{operation,kind:operation==='spatial'?'spatial_query':operation==='inspect'?'scene_inspection':'scene_tool',argumentsJson:'{}'});
  delete s.sceneSource;assert(map(value).errors.length,operation+' must not silently default to root');
  s.sceneSource={kind:'initial_state'};const projected=map(value);assert.deepEqual(projected.errors,[],operation);
  assert.deepEqual(JSON.parse(projected.output.workOrders[0].steps[0].argumentsJson),{base:{kind:'source'}});
  s.sceneSource={kind:'prior_step',stepId:'created-context'};const bound=map(value);assert.deepEqual(bound.errors,[],operation);
  assert.deepEqual(bound.output.workOrders[0].steps[0].bindings,[{argumentPointer:'/stateRef',fromStepId:'created-context',fromEvidenceNumber:0,resultPointer:'/stateRef'}]);
 }
 report.checks.push('all-registry-explicit-scene-operations-share-source-policy');
 const editorRaw=structuredClone(raw);editorRaw.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.task={source:'literal',value:{failedOrder:projectRosterExperimentOperationCommandV1({request:saved,output:reply}).output.workOrders[0],error:{code:'OFFLINE_E171_SCENE_CONFLICT',dispatchOutcome:'not_dispatched'}}};
 editorRaw.promptNodes=editorRaw.promptNodes.filter(n=>n.kind!=='evidence_delivery_handoff');
 const editor=prepareRosterWorkOrderEditCommandV1(editorRaw),p=editor.responseFormat.schema.properties.command.anyOf.find(v=>v.properties.kind.enum.includes('patch')).properties;
 const command=Object.fromEntries(Object.keys(p).map(k=>[k,k==='kind'?'patch':['reads','catalogueQueries'].includes(k)?[]:null]));
 command.stepEdits={upsert:[{step:{...step,stepId:reply.command.workOrders[0].steps[0].stepId},beforeStepId:null}],remove:[]};
 const edited=projectRosterWorkOrderEditCommandV1({request:editor,output:{publicReason:step.publicReason,command}});assert.deepEqual(edited.errors,[]);
 assert.deepEqual(JSON.parse(edited.output.workOrders[0].steps[0].argumentsJson),canonical);
 assert.deepEqual(projectRosterExperimentOperationCommandV1({request:saved,output:reply}).errors,[],'Saved paid versions retain their original interpretation');
 report.checks.push('first-method-and-repair-agree-old-paid-input-unchanged');report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
