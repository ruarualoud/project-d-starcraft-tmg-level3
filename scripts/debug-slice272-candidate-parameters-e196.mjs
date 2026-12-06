import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {prepareRosterExperimentOperationCommandV1,projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
import {prepareRosterWorkOrderEditCommandV1,projectRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {ROSTER_SEMANTIC_PARAMETER_DEFINITIONS_V1 as defs} from '../packages/roster-strategist/roster-semantic-parameters-v1.mjs';
import {validateRosterMeasuredComparisonV1} from '../packages/roster-strategist/roster-measured-comparison-v1.mjs';
import {assertPregameSceneProjectionInputV1} from '../packages/roster-strategist/pregame-scene-projection-v1.mjs';
const raw=JSON.parse(await fs.readFile('build/e195-request-checkpoint.json','utf8')).raw;
const fixed=prepareRosterExperimentOperationCommandV1(raw);
assert(!JSON.stringify(fixed.responseFormat.schema).includes('candidate_delta_parameters'),'fixed authored arm must not gain editing authority');
assert(JSON.stringify(fixed.responseFormat.schema).includes('compare_scenes_parameters'));
// Explicit contract fixture: an unassigned ordinary candidate method, not a changed production work item.
const generic=structuredClone(raw);const assigned=generic.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const candidate=structuredClone(assigned.inputs.currentArmyConfiguration.value);delete assigned.inputs.currentArmyConfiguration;
const first=prepareRosterExperimentOperationCommandV1(generic),edit=prepareRosterWorkOrderEditCommandV1(generic);
const baseline=JSON.parse(await fs.readFile('build/e194-compiled-checkpoint.json','utf8'));
const node=first.promptNodes.find(n=>n.kind==='experiment_operation_command'),choices=node.savedSceneChoices;assert(choices.length);assert(choices.every(c=>c.proof?.fullSourceReadGranted!==true));
assert(!JSON.stringify(first.responseFormat.schema).includes('generic_math_'),'new wire uses existing direct operations, not duplicate math aliases');
const encode=(schema,value)=>!schema.type&&schema.anyOf?encode(schema.anyOf.find(s=>s.properties.kind.enum.includes(value.kind)),value):schema.type==='object'?Object.fromEntries(Object.entries(schema.properties).map(([k,s])=>[k,Object.hasOwn(value,k)?encode(s,value[k]):null])):schema.type==='array'?value.map(v=>encode(schema.items,v)):value;
const projection={changedUnits:[],unlistedUnits:'off_table',terrainPolicy:'require_equal'};
const comparison={metric:'expectedActivationSupplyLoss',operator:'greater_than',minimumDifference:0.5,reference:{source:{kind:'saved_result',evidenceNumber:2717},attackerUnitId:'player1-existing',targetUnitId:'player2-stalker-2'},candidate:{source:{kind:'prior_step',stepId:'comparison-measurement'},attackerUnitId:'player1-marine-5',targetUnitId:'player2-stalker-2'}};
const candidates={candidates:[{candidateRef:'current',candidateInput:candidate},{candidateRef:'alternative',candidateInput:{...structuredClone(candidate),units:candidate.units.slice(1)}}]};
const cases={reference_rosters_parameters:{sideKey:'player2'},mission_scoring_parameters:{},compare_armies_parameters:candidates,
 compare_observations_parameters:comparison,project_scene_parameters:projection,compare_scenes_parameters:{},
 candidate_input_parameters:{candidateInput:candidate},candidate_delta_parameters:{candidateEdits:{unitIdsToRemove:[candidate.units[0].unitInstanceId]}},
 candidate_input_with_projection:{candidateInput:candidate,comparisonScene:projection},candidate_delta_with_projection:{candidateEdits:{unitIdsToRemove:[candidate.units[0].unitInstanceId]},comparisonScene:projection}};
const checks=[];for(const [caseName,values]of Object.entries(cases)){
 const kind=caseName.replace('_with_projection','_parameters'),def=defs[kind];assert(def,kind);const step={kind,operation:def.operation,stepId:'e196-'+kind,guards:[],publicReason:'OFFLINE explicit semantic transport fixture, no new model strategy.'};
 if(Object.keys(def.source().properties).length)step.parameters=encode(def.source(),values);
 if(def.contextSelection)step.contextSource={kind:'formal_draft'};
 if(['project_scene','compare_scenes'].includes(def.operation))step.sceneSource={kind:'initial_state'};
 const hasReference=def.referencePointer&&(!def.referenceOptional||values.comparisonScene);
 if(def.referencePointer)step.referenceScene=hasReference?{kind:'saved_scene',sceneId:choices[0].sceneId}:{kind:'none'};
 const reply=structuredClone(baseline.authored);reply.command.stepEdits.upsert=[{step,beforeStepId:'alternative-scene'}];
 const mapped=projectRosterWorkOrderEditCommandV1({request:edit,output:reply});assert.deepEqual(mapped.errors,[],kind);
 const compiled=mapped.output.workOrders[0].steps.find(s=>s.stepId===step.stepId),args=JSON.parse(compiled.argumentsJson);let expected=def.compile(structuredClone(values));
 if(hasReference){const keys=def.referencePointer.slice(1).split('/');let at=expected;for(const key of keys.slice(0,-1))at=at[key];at[keys.at(-1)]=structuredClone(choices[0].stateRef);}
 if(step.sceneSource)expected.base={kind:'source'};assert.deepEqual(args,expected,kind);assert.deepEqual(compiled.bindings,[]);
 const firstReply={publicReason:step.publicReason,unresolvedQuestions:[],command:{kind:'submit_work_orders',workOrders:[{...baseline.compiled,steps:[step],completionStepId:''}]}};
 if(node.delegatedControl)delete firstReply.command.workOrders[0].experimentScope;
 const fm=projectRosterExperimentOperationCommandV1({request:first,output:firstReply});assert.deepEqual(fm.errors,[],kind);assert.deepEqual(fm.output.workOrders[0].steps[0],compiled,kind);
 if(hasReference){const prior=structuredClone(reply);prior.command.stepEdits.upsert[0].step.referenceScene={kind:'prior_step',stepId:'reference-scene'};
 const pm=projectRosterWorkOrderEditCommandV1({request:edit,output:prior});assert.deepEqual(pm.errors,[],kind);assert.deepEqual(pm.output.workOrders[0].steps.find(s=>s.stepId===step.stepId).bindings,[{argumentPointer:def.referencePointer,fromStepId:'reference-scene',fromEvidenceNumber:0,resultPointer:'/stateRef'}]);
 const invalid=structuredClone(reply);invalid.command.stepEdits.upsert[0].step.referenceScene.sceneId='invented';assert(projectRosterWorkOrderEditCommandV1({request:edit,output:invalid}).errors.length);}
 if(def.operation==='compare_observations'){assert.deepEqual(validateRosterMeasuredComparisonV1(args),args);assert.equal(args.left.fromEvidenceNumber,2717);assert.equal(args.right.fromStepId,'comparison-measurement');assert.equal(args.minimumDifference,0.5);}
 if(def.operation==='project_scene')assertPregameSceneProjectionInputV1(args);
 const invalid=structuredClone(reply);invalid.command.stepEdits.upsert[0].step.stateRef={madeUp:true};assert(projectRosterWorkOrderEditCommandV1({request:edit,output:invalid}).errors.length);
 checks.push(caseName);
}
await fs.writeFile('build/e196-local-result.json',JSON.stringify({status:'passed',kinds:checks,realProviderCalls:0,nativeCalls:0,sourceScopedCandidateLocked:true,schemaBytes:JSON.stringify(first.responseFormat).length},null,2));
await fs.writeFile('build/e196-request-checkpoint.json',JSON.stringify({raw,fixed,first,edit}));console.log(JSON.stringify({status:'passed',kinds:checks.length}));
