import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {ROSTER_SEMANTIC_PARAMETER_DEFINITIONS_V1,strictRosterSemanticSchemaV1,compileRosterSemanticValuesV1} from '../packages/roster-strategist/roster-semantic-parameters-v1.mjs';
import {assertJointTemporalInputV1,jointTemporalEntryParameterContractsV1} from '../packages/roster-strategist/pregame-joint-temporal-v1.mjs';
import {prepareRosterToolParameterCommandV1,projectRosterToolParameterCommandV1} from '../packages/roster-strategist/roster-tool-parameter-command-v1.mjs';
import {validateStarcraftTmgProviderJsonSchemaValueV1 as validate} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json');
const dir=c.base+'/workspace/decision-workflows/'+c.id+'/artifacts/';
const request=await read(dir+c.requests.at(-1)+'.json'),compiled=await read(out+'/compiled-1.json');
const order=compiled.output.workOrders[0],step=order.steps[0],args=JSON.parse(step.argumentsJson);
const destination=out+'/temporal-interface/green.json';
const report=await read(destination).catch(()=>({status:'running',checks:[],realProviderCalls:0,nativeCalls:0}));
if(report.failure){report.previousFailures=[...(report.previousFailures??[]),report.failure];delete report.failure;}
report.status='running';
const definition=ROSTER_SEMANTIC_PARAMETER_DEFINITIONS_V1.bounded_joint_temporal_parameters;
// Construct only the strict transport representation; selected values remain
// explicit offline fixtures and are never sent to a Native transition.
function strictValues(source,value){
 if(source.anyOf&&!source.type){const branch=source.anyOf.find(s=>s.type==='array'?Array.isArray(value):s.type==='object'&&value&&!Array.isArray(value)&&Object.entries(s.properties??{}).every(([k,p])=>!p.enum||!s.required?.includes(k)||p.enum.includes(value[k])));assert(branch);return strictValues(branch,value);}
 if(source.type==='array')return value.map(v=>strictValues(source.items,v));
 if(source.type==='object')return Object.fromEntries(Object.entries(source.properties).map(([key,s])=>[key,Object.hasOwn(value,key)?strictValues(s,value[key]):null]));
 return value;
}
try{
 assert(definition,'bounded_joint_temporal must have source-owned semantic parameters');
 const source=definition.source(),schema=strictRosterSemanticSchemaV1(source),{stateRef,...semantic}=structuredClone(args);
 const repair=jointTemporalEntryParameterContractsV1(args,{allowWorkflowReferences:true});
 let rejected;try{assertJointTemporalInputV1(args,{allowWorkflowReferences:true});}catch(e){rejected=e;}
 if(!report.checks.includes('all-three-original-entry-omissions-identified')){
  assert.equal(repair.slots.length,3);assert.deepEqual(repair.slots.map(s=>s.path),[0,1,2].map(i=>['actionSchedule',i,'entrySegmentId']));
  assert.equal(rejected.code,'PREGAME_JOINT_TEMPORAL_INPUT_INVALID');assert.equal(rejected.detail.issues.length,3);
  report.checks.push('all-three-original-entry-omissions-identified');
 }
 const invalid=strictValues(source,semantic);assert.equal(validate(schema,invalid).ok,false);
 const desired=structuredClone(semantic);for(const s of desired.actionSchedule)if(s.actionType==='deploy')s.entrySegmentId='offline-explicit-entry-not-executed';
 const values=strictValues(source,desired);assert.equal(validate(schema,values).ok,true);
 const output=definition.compile(compileRosterSemanticValuesV1(source,values));assert.deepEqual(output,desired);
 report.checks.push('source-schema-requires-deployment-entry-and-preserves-valid-schedule');
 const alternate=structuredClone(desired);alternate.actionSchedule[0]={...alternate.actionSchedule[0],actionType:'resolve_relocation_ability',ability:{definitionId:'offline-selected-ability',sourceInstanceId:'offline-selected-source'},edgeSide:'left'};delete alternate.actionSchedule[0].entrySegmentId;
 alternate.actionSchedule[0].formationIntent={preferredAnchor:{xMilliInches:0,yMilliInches:-1},maximumOptions:8,formationObjectives:[{kind:'screen'}]};
 assert.deepEqual(definition.compile(compileRosterSemanticValuesV1(source,strictValues(source,alternate))),alternate);
 report.checks.push('ability-and-coordinate-semantic-variants-preserved');
 const invalidOrder=structuredClone(desired);invalidOrder.actionSchedule.reverse();assert.throws(()=>definition.compile(invalidOrder),{code:'PREGAME_JOINT_TEMPORAL_INPUT_INVALID'});
 const invalidBound=structuredClone(desired);invalidBound.evaluation.round=1;assert.throws(()=>definition.compile(invalidBound),{code:'PREGAME_JOINT_TEMPORAL_INPUT_INVALID'});
 report.checks.push('source-order-and-checkpoint-validation-retained');
 const base={...request,responseFormat:request.strategyRepairState.originalResponseFormat,strategyRepairState:undefined,
  promptNodes:request.promptNodes.filter(n=>n.kind!=='experiment_operation_command').map(n=>n.kind==='workflow_role_assignment'?{...n,inputs:{...n.inputs,task:{source:'literal',value:{failedOrder:order,error:{code:rejected.code,detail:rejected.detail,dispatchOutcome:'not_dispatched'}}}}}:n)};
 const prepared=prepareRosterToolParameterCommandV1(base);assert(prepared);
 const supplied=Object.fromEntries(repair.slots.map(s=>[s.valueParameter,'offline-explicit-entry-not-executed']));
 const mapped=projectRosterToolParameterCommandV1({request:prepared,output:{publicReason:'OFFLINE explicit entry choices; no experiment execution or strategic approval.',command:{kind:'supply_parameters',values:supplied}}});
 assert.deepEqual(mapped.errors,[]);const expected=structuredClone(order);expected.steps[0].argumentsJson=JSON.stringify({...desired,stateRef:args.stateRef});
 const actualArgs=JSON.parse(mapped.output.workOrders[0].steps[0].argumentsJson);assert.deepEqual(actualArgs,{...desired,stateRef:args.stateRef});
 const {argumentsJson:oldJson,...oldStep}=order.steps[0],{argumentsJson:newJson,...newStep}=mapped.output.workOrders[0].steps[0];assert.deepEqual(newStep,oldStep);
 const {steps:oldSteps,...oldOrder}=order,{steps:newSteps,...newOrder}=mapped.output.workOrders[0];assert.deepEqual(newOrder,oldOrder);
 assert(prepared.promptNodes.some(n=>n.kind==='evidence_catalogue_search'));
 assert.equal(prepared.responseFormat.schema.properties.command.anyOf[0].properties.values.required.length,3);
 await fs.writeFile(out+'/temporal-interface/parameter-request.json',JSON.stringify(prepared));
 await fs.writeFile(out+'/temporal-interface/parameter-compiled.json',JSON.stringify(mapped));
 report.checks.push('one-source-owned-repair-only-changes-three-selected-entries');report.status='passed';
}catch(error){report.status='failed';report.failure={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(destination,JSON.stringify(report,null,2));console.log(JSON.stringify(report));
