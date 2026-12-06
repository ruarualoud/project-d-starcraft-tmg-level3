import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
const base=process.cwd()+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/';
const read=id=>fs.readFile(base+id+'.json','utf8').then(JSON.parse);
const saved=await read('a046a386e381a86bb6573745f471034e0b5c58b029e5e046e63f3b10fd2f2933');
const old=await read('e957dd871891c7fec5d38a108f5fbef160a85c786282fb8bc0dfd034d9e4e607');
const raw={...saved,responseFormat:saved.strategyRepairState.originalResponseFormat};
raw.promptNodes=raw.promptNodes.filter(n=>!['work_order_edit_command','experiment_operation_command'].includes(n.kind));
delete raw.strategyRepairState;
const remaining=process.argv.includes('--remaining');
const edit=prepareRosterWorkOrderEditCommandV1(raw);
if(!remaining)assert.equal(edit.promptNodes.find(n=>n.kind==='work_order_edit_command')?.semanticParameterVersion,1,'fresh editor still exposes transport JSON instead of source-defined semantic parameters');
const first=prepareRosterExperimentOperationCommandV1(raw);
if(!remaining)assert.equal(first.promptNodes.find(n=>n.kind==='experiment_operation_command')?.semanticParameterVersion,1);
if(!remaining)console.log('shared semantic interface exposed by both method consumers');
await fs.writeFile(process.cwd()+'/build/e194-interface-checkpoint.json',JSON.stringify({edit,first}));
const {ROSTER_SEMANTIC_PARAMETER_DEFINITIONS_V1:defs}=await import('../packages/roster-strategist/roster-semantic-parameters-v1.mjs');
const encode=(schema,value)=>schema.type==='object'?Object.fromEntries(Object.entries(schema.properties).map(([k,s])=>[k,Object.hasOwn(value,k)?encode(s,value[k]):null])):schema.type==='array'?value.map(v=>encode(schema.items,v)):value;
const authored=structuredClone(old.output);
for(const entry of authored.command.stepEdits.upsert){
 const step=entry.step;
 if(step.kind==='comparison_candidate'){delete step.argumentsJson;delete step.bindings;continue;}
 const args=JSON.parse(step.argumentsJson);
 if(step.operation==='scenario'){step.kind='scenario_parameters';step.parameters=encode(defs.scenario_parameters.source(),args);}
 else if(step.operation==='spatial'){
  const a=args.queryArguments??JSON.parse(args.argumentsJson);
  const {casualtyPolicy,steps,...rest}=a;
  assert(steps.every(s=>Object.keys(s.parameters).join(',')==='targetUnitId'),'fixture must retain actual target-only weapon parameters');
  step.kind='ranged_activation_parameters';
  step.parameters=encode(defs.ranged_activation_parameters.source(),{...rest,shots:steps.map(s=>({profileKey:s.profileKey,targetUnitId:s.parameters.targetUnitId})),casualtyPreferences:Object.entries(casualtyPolicy.byTarget).map(([targetUnitId,modelIds])=>({targetUnitId,modelIds}))});
 }else throw Error('unexpected source operation');
 delete step.argumentsJson;delete step.bindings;
}
const mapped=projectRosterWorkOrderEditCommandV1({request:edit,output:authored});
assert.deepEqual(mapped.errors,[]);
assert(mapped.output.workOrders.length===1);
const compiled=mapped.output.workOrders[0];
const sourceSteps=old.output.command.stepEdits.upsert.map(e=>e.step);
for(const step of compiled.steps.filter(s=>sourceSteps.some(p=>p.stepId===s.stepId&&p.operation!=='candidate_context'))){
 const previous=sourceSteps.find(p=>p.stepId===step.stepId);const expected=JSON.parse(previous.argumentsJson);
 assert.deepEqual(JSON.parse(step.argumentsJson),expected);
 // The old proposal duplicated /stateRef in both bindings and sceneSource.
 // The new interface has exactly one Host-produced dependency.
 assert.equal(step.bindings.filter(b=>b.argumentPointer==='/stateRef').length,1);
}
await fs.writeFile(process.cwd()+'/build/e194-compiled-checkpoint.json',JSON.stringify({edit,first,authored,compiled}));
console.log('actual selected scenes, placements, policies and weapon order retained; Host owns serialization and parent binding');
const firstOutput={publicReason:authored.publicReason,unresolvedQuestions:[],command:{kind:'submit_work_orders',workOrders:[{...structuredClone(compiled),steps:authored.command.stepEdits.upsert.map(e=>e.step)}]}};
if(first.promptNodes.find(n=>n.kind==='experiment_operation_command')?.delegatedControl)delete firstOutput.command.workOrders[0].experimentScope;
const submitted=projectRosterExperimentOperationCommandV1({request:first,output:firstOutput});
assert.deepEqual(submitted.errors,[]);
for(const step of submitted.output.workOrders[0].steps)assert.deepEqual(step,compiled.steps.find(s=>s.stepId===step.stepId));
const conflict=structuredClone(authored);conflict.command.stepEdits.upsert.find(e=>e.step.kind==='scenario_parameters').step.parameters.stateRef={madeUp:true};
assert(projectRosterWorkOrderEditCommandV1({request:edit,output:conflict}).errors.length>0);
const historical=projectRosterWorkOrderEditCommandV1({request:saved,output:old.output});
assert(!saved.promptNodes.find(n=>n.semanticParameterVersion));
assert.deepEqual(historical.errors.map(e=>e.code),['saved_scene_source_conflict']);
console.log('first/edit compilers agree; undeclared source values rejected; saved paid wire is not reinterpreted');
