import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
const ap=process.cwd()+'/build/slice272-provider-convergence-e158-zB9Dje/deepseek/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3/artifacts/';
const saved=JSON.parse(await fs.readFile(ap+'a046a386e381a86bb6573745f471034e0b5c58b029e5e046e63f3b10fd2f2933.json','utf8'));
const raw={...saved,responseFormat:saved.strategyRepairState.originalResponseFormat};delete raw.strategyRepairState;raw.promptNodes=raw.promptNodes.filter(n=>!['work_order_edit_command','experiment_operation_command'].includes(n.kind));
const request=prepareRosterExperimentOperationCommandV1(raw);
const command=request.responseFormat.schema.properties.command.anyOf.find(s=>s.properties.kind.enum[0]==='submit_work_orders');
const variants=command.properties.workOrders.items.properties.steps.items.anyOf;
for(const kind of ['map_summary_parameters','map_route_parameters','math_integer_sum_parameters','builder_choices_parameters'])assert(variants.some(s=>s.properties.kind.enum[0]===kind),'missing engineering-owned parameter interface: '+kind);
await fs.writeFile(process.cwd()+'/build/e195-request-checkpoint.json',JSON.stringify({request,raw}));
const {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1}=await import('../packages/roster-strategist/roster-work-order-edit-command-v1.mjs');
const {validateStarcraftTmgProviderJsonSchemaValueV1:validate}=await import('../packages/structured-generation/output-contract-registry-v1.mjs');
const {ROSTER_SEMANTIC_PARAMETER_DEFINITIONS_V1:defs,strictRosterSemanticSchemaV1}=await import('../packages/roster-strategist/roster-semantic-parameters-v1.mjs');
const {inspectPregameMapWorkflowArgumentsV1}=await import('../packages/roster-strategist/pregame-map-evidence-port-v1.mjs');
const edit=prepareRosterWorkOrderEditCommandV1(raw);
const baseline=JSON.parse(await fs.readFile(process.cwd()+'/build/e194-compiled-checkpoint.json','utf8'));
const encode=(schema,value)=>schema.type==='object'?Object.fromEntries(Object.entries(schema.properties).map(([k,s])=>[k,Object.hasOwn(value,k)?encode(s,value[k]):null])):schema.type==='array'?value.map(v=>encode(schema.items,v)):value;
const candidate={sideKey:'player1',scaleId:'standard',mineralBudget:2000,factionRecordKey:'fixture-faction',tacticalCardRecordKeys:[],units:[{unitInstanceId:'fixture-unit',recordKey:'fixture-unit-profile',compositionKind:'small',upgrades:[]}]};
const samples={map_summary:{},map_deployment:{},map_route:{unitId:'fixture-unit',targetId:'fixture-marker'},map_access:{baseId:'round_32mm',targetId:'fixture-marker'},roster_route:{sideId:'player1',candidateInput:candidate},
 budget_fit:{mineralBudget:2000,mineralSpent:1950,vespeneSpent:170,vespeneLimitNumerator:1,vespeneLimitDenominator:10},
 integer_sum:{values:Array.from({length:256},(_,i)=>i%2?-i:i)},vp_schedule_delta:{planned:[{window:'round2',plannedCumulativeVp:6}],projected:[{window:'round2',cumulativeVp:4}]},
 mission_marker_schedule:{sideKey:'player1',windows:[{round:2,controlledMarkersBySide:{player1:[1],player2:[3]}}]},
 builder_choices:{scaleId:'standard',mineralBudget:2000},builder_audit:{candidateInput:candidate,candidateEdits:{tacticalCardEdits:{add:['fixture-card'],remove:[]}}},
 builder_branches:{candidateInput:candidate,maximumEvaluations:256,maximumMutationDepth:6,startOffset:0,generationPolicy:'breadth_first_v3'}};
const results=[];
for(const [kind,definition]of Object.entries(defs).filter(([kind])=>!['scenario_parameters','inspection_parameters','ranged_activation_parameters'].includes(kind))){
 const key=definition.operation==='math'?kind.slice('generic_math_'.length,-'_parameters'.length):definition.operation.startsWith('math_')?definition.operation.slice(5):definition.operation;
 const source=definition.source(),value=samples[key];assert(value,'missing explicit fixture '+kind);
 const step={kind,stepId:'e195-'+kind,operation:definition.operation,guards:[],publicReason:'OFFLINE explicit parameter values; no facts/strategy claimed.'};
 if(Object.keys(source.properties).length)step.parameters=encode(source,value);
 if(definition.contextSelection)step.contextSource={kind:'formal_draft'};
 const output=structuredClone(baseline.authored);
 output.command.stepEdits.upsert=[{step,beforeStepId:'alternative-scene'}];
 const mapped=projectRosterWorkOrderEditCommandV1({request:edit,output});assert.deepEqual(mapped.errors,[],kind);
 const compiled=mapped.output.workOrders[0].steps.find(s=>s.stepId===step.stepId);
 assert.deepEqual(JSON.parse(compiled.argumentsJson),definition.operation==='math'?{mathKind:key,inputs:value}:value,kind);assert.deepEqual(compiled.bindings,[]);
 if(kind.startsWith('map_')||kind==='roster_route_parameters')assert.equal(inspectPregameMapWorkflowArgumentsV1(definition.operation,JSON.parse(compiled.argumentsJson)),null);
 const firstOutput={publicReason:step.publicReason,unresolvedQuestions:[],command:{kind:'submit_work_orders',workOrders:[{...baseline.compiled,steps:[step],completionStepId:''}]}};
 if(request.promptNodes.find(n=>n.kind==='experiment_operation_command')?.delegatedControl)delete firstOutput.command.workOrders[0].experimentScope;
 const first=projectRosterExperimentOperationCommandV1({request,output:firstOutput});assert.deepEqual(first.errors,[],kind);assert.deepEqual(first.output.workOrders[0].steps[0],compiled);
 if(definition.contextSelection){
  const prior=structuredClone(output);prior.command.stepEdits.upsert[0].step.contextSource={kind:'prior_candidate',stepId:'alternative-candidate'};
  const p=projectRosterWorkOrderEditCommandV1({request:edit,output:prior});assert.deepEqual(p.errors,[]);assert.deepEqual(p.output.workOrders[0].steps.find(s=>s.stepId===step.stepId).bindings,[{argumentPointer:'/contextRef',fromStepId:'alternative-candidate',fromEvidenceNumber:0,resultPointer:'/contextRef'}]);
  const conflict=structuredClone(output);conflict.command.stepEdits.upsert[0].step.contextRef='made-up';assert(projectRosterWorkOrderEditCommandV1({request:edit,output:conflict}).errors.length);
 }
 results.push(kind);
}
const sumSchema=strictRosterSemanticSchemaV1(defs.math_integer_sum_parameters.source());
assert(validate(sumSchema,{values:[Number.MAX_SAFE_INTEGER,Number.MIN_SAFE_INTEGER]}).ok);
assert(!validate(sumSchema,{values:Array(257).fill(1)}).ok);
const route=structuredClone(baseline.authored);route.command.stepEdits.upsert=[{step:{kind:'map_route_parameters',stepId:'missing-choice',operation:'map_route',contextSource:{kind:'formal_draft'},parameters:encode(defs.map_route_parameters.source(),{targetId:'fixture-marker'}),guards:[],publicReason:'OFFLINE missing semantic selector'},beforeStepId:'alternative-scene'}];
assert(projectRosterWorkOrderEditCommandV1({request:edit,output:route}).errors.some(e=>e.code==='ROSTER_PARAMETER_SEMANTIC_CHOICE_REQUIRED'));
await fs.writeFile(process.cwd()+'/build/e195-local-result.json',JSON.stringify({status:'passed',kinds:results,realProviderCalls:0,nativeCalls:0,checks:['source schemas compile at both entries','parameter values and explicit candidate source preserved','missing semantic choice and invented identity refused','Native 256-item / safe-integer domain retained'],schemaBytes:JSON.stringify(request.responseFormat).length},null,2));
console.log(JSON.stringify({status:'passed',kinds:results.length,schemaBytes:JSON.stringify(request.responseFormat).length}));
