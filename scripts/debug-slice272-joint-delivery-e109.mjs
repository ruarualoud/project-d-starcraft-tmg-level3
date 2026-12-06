// Regression for joint-source delivery; injected transport data are NOT Native facts.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectPregameTemporalRepairInputsV1,projectPregameTemporalOutcomeV1} from '../packages/roster-strategist/pregame-temporal-outcome-v1.mjs';
const root=new URL('../',import.meta.url).pathname,out=await fs.mkdtemp(root+'build/slice272-joint-delivery-e109-');
const receipt={schema:'pregame_joint_temporal_receipt_v1',version:'1.0.0',outcome:'bounded_search_no_witness',resultStatus:'unknown',unknownReason:'bounded_search_no_witness',failures:[{reason:'no_legal_action_for_declared_schedule',scheduleIndex:1}],search:{maximumStates:10,exploredStates:2,boundReached:false},participants:[{unitId:'INJECTED_ONLY',markerId:'INJECTED_ONLY'}],observations:[{injected:true}],nativeTransitions:[],randomness:{policy:'exact_native_initiative_cases_v1',randomDraws:0,chancePoints:[],conditionalWitnessPolicyComplete:false}};
const value={operation:'bounded_joint_temporal',receipt},input={observed:{source:'evidence',status:'read',evidenceId:'INJECTED-TRANSPORT-ONLY',pointer:'',value}};
const report={checks:[],providerCalls:0,nativeCalls:0,injectedTransportOnly:true};
try{
 const projected=projectPregameTemporalRepairInputsV1(input);
 assert.equal(projected.observed.value.receipt.schema,'pregame_temporal_receipt_directory_v1','Joint results must use the same exact-source directory instead of dumping unbounded transitions into role prompts');
 assert.equal(projected.observed.value.receipt.sourceSchema,receipt.schema);
 assert.equal(projected.observed.value.receipt.deferredSections.observations.pointer,'/receipt/observations');
 assert.equal(projected.observed.value.receipt.outcomeDiagnostics.originalQuestionAnswered,false);
 assert.equal(projected.observed.value.receipt.outcomeDiagnostics.failureReasons[0].reason,receipt.failures[0].reason);
 assert.deepEqual(input.observed.value,value);report.checks.push('joint exact-source diagnostic projection preserves original failures and pointers');
 assert.deepEqual(projectPregameTemporalRepairInputsV1({observed:{...input.observed,status:'unread'}}),{observed:{...input.observed,status:'unread'}});
 assert.equal(projectPregameTemporalOutcomeV1(receipt).negativeReachabilityProven,false);report.checks.push('unread sources remain unread; no-witness is not unreachable');
 report.status='passed';
}catch(e){report.status='failed';report.error=e.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
