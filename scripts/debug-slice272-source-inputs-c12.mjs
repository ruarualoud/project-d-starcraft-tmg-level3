// Concrete fresh A/B failures. Offline transport injection, NOT Native or strategy proof.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {compileRosterWorkflowExperimentV1,createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {PREGAME_MAP_WORKFLOW_CONTRACTS_V1 as maps} from '../packages/roster-strategist/pregame-map-evidence-port-v1.mjs';
import {projectRosterWorkOrderEditCommandV1,prepareRosterWorkOrderEditCommandV1} from '../packages/roster-strategist/roster-work-order-edit-command-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const [aRoot,bRoot]=process.argv.slice(2),out=await fs.mkdtemp(path.resolve('build/slice272-source-inputs-c12-'));
const load=(root,ref)=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const aBytes=await fs.readFile(path.join(aRoot,'workflow.json')),bBytes=await fs.readFile(path.join(bRoot,'workflow.json'));
const a=JSON.parse(aBytes),b=JSON.parse(bBytes),failed=a.work.find(w=>w.failure?.code==='ROSTER_WORKFLOW_ROLE_NO_PROGRESS');
const call=failed.operationState.calls.at(-1),request=await load(aRoot,call.requestRef),reply=await load(aRoot,call.replyRef);
const retained=request.strategyRepairState.failedOrder,checks=[];
const priorFlag=process.argv.indexOf('--failed-from');
const prior=priorFlag<0?null:JSON.parse(await fs.readFile(process.argv[priorFlag+1],'utf8'));
const recoveryOnly=process.argv.includes('--recovery-only');
const scenarioOnly=process.argv.includes('--scenario-only');
const selectedChecks=scenarioOnly?new Set(['actual_flat_scenario_parameters_are_losslessly_enveloped']):recoveryOnly?new Set(['old_map_stop_gets_one_corrective_request_without_acceptance']):prior?new Set(prior.checks.filter(c=>!c.pass).map(c=>c.name)):null;
async function check(name,fn){if(selectedChecks&&!selectedChecks.has(name))return;
  try{await fn();checks.push({name,pass:true});}catch(e){checks.push({name,pass:false,code:e.code,message:e.message,detail:e.detail});}}
const compiled=()=>compileRosterWorkflowExperimentV1({order:retained,scope:a.scope,namespace:'offline-map-transport'});
const laboratory={labDescriptor:()=>({schema:'offline_transport_probe',sourceStateHash:a.scope.source})};
const baseStore={load:async()=>structuredClone(b),put:async v=>hash(v),get:ref=>load(bRoot,ref)};
const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory,store:baseStore});
await check('actual_flat_scenario_parameters_are_losslessly_enveloped',()=>{
  const mapped=projectRosterWorkOrderEditCommandV1({request,output:reply.output});assert.deepEqual(mapped.errors,[]);
  const step=mapped.output.workOrders[0].steps.find(s=>s.operation==='scenario');
  const flat=JSON.parse(step.argumentsJson);assert.equal(flat.kind,'hypothetical_geometry');assert.equal(flat.spec,undefined);
  const order={...mapped.output.workOrders[0],steps:[step],completionStepId:step.stepId};
  const compile=value=>compileRosterWorkflowExperimentV1({order:value,scope:a.scope,namespace:'offline-scenario-envelope',evidenceDirectory:a.evidence});
  const work=compile(order),sent=work[0].inputs.request.value;
  assert.deepEqual(sent.args.spec,flat);assert.ok(sent.argumentProjection.length);
  assert.equal(sent.bindings.length,1);assert.equal(sent.bindings[0].pointer,'/stateRef');
  const canonical=structuredClone(order);canonical.steps[0].argumentsJson=JSON.stringify({spec:flat});
  assert.deepEqual(compile(canonical)[0].inputs.request.value.args,sent.args);
  const competing=structuredClone(order);competing.steps[0].argumentsJson=JSON.stringify({...flat,spec:{...flat,preservePositions:false}});
  assert.throws(()=>compile(competing),/SCENARIO_ENVELOPE_AMBIGUOUS/);
  const dynamic=structuredClone(order);dynamic.steps[0].bindings.push({...step.bindings[0],argumentPointer:'/phase'});
  assert.throws(()=>compile(dynamic),/SCENARIO_ENVELOPE_AMBIGUOUS/);
  const forbidden=structuredClone(order);forbidden.steps[0].argumentsJson=JSON.stringify({...flat,kind:'rules_lifecycle',lifecycleSteps:1});
  assert.throws(()=>compile(forbidden),/AUTOMATIC_LIFECYCLE_FORBIDDEN/);
  assert.deepEqual(reply.output.stepEdits.upsert[0].step.argumentsJson,step.argumentsJson);
});
await check('old_map_stop_gets_one_corrective_request_without_acceptance',async()=>{
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work:failed,request,reply});
  assert.equal(recovery?.repairKind,'map_argument_feedback');
  const original={...structuredClone(request),responseFormat:request.strategyRepairState.originalResponseFormat,
    promptNodes:request.promptNodes.filter(n=>n.kind!=='work_order_edit_command')};
  const next=prepareRosterWorkOrderEditCommandV1(original);
  const node=next.promptNodes.find(n=>n.kind==='work_order_edit_command');
  assert.equal(node.mapArgumentContractVersion,2);
  assert.match(node.currentOperationInterfaces.map_route.parameterSemantics.baseId,/footprint/);
  assert.notEqual(next.contextHash,request.contextHash);
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:failed,request:next,reply}),null);
  const inFlight=structuredClone(failed);inFlight.operationState.pending={requestRef:'offline-inflight'};
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:inFlight,request,reply}),null);
  const wrong=structuredClone(request);wrong.promptNodes.find(n=>n.kind==='workflow_role_assignment').workId='wrong';
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:failed,request:wrong,reply}),null);
  let state=structuredClone(a);const memory=new Map();
  const store={load:async()=>structuredClone(state),save:async v=>{state=structuredClone(v);},
    get:ref=>memory.has(ref)?structuredClone(memory.get(ref)):load(aRoot,ref),put:async v=>{const id=hash(v);memory.set(id,structuredClone(v));return id;}};
  const graph=await createRosterDecisionWorkflowV1({store,execute:async()=>{throw Error('NO_DISPATCH_IN_RECOVERY_GATE');}});
  await graph.dispatch({type:'resume_role_correction',workId:failed.id,reason:'Offline map-input source-fix recovery gate; no Provider or tool dispatch.'});
  const resumed=state.work.find(w=>w.id===failed.id);
  assert.equal(resumed.status,'ready');assert.equal(resumed.operationState.correctionLimit,1);
  assert.deepEqual(resumed.operationState.calls,failed.operationState.calls);
  assert.deepEqual(resumed.failureHistory.at(-1).failure,failed.failure);
  assert.equal(state.draftRef,a.draftRef);assert.equal(state.acceptanceGranted,false);
  assert.deepEqual(await fs.readFile(path.join(aRoot,'workflow.json')),aBytes);
});
await check('declared_map_binding_counts_as_input_but_is_not_a_route_proof',async()=>{
  const work=compiled();assert.equal(work.length,4);
  const selected=work[1].inputs.request.value;
  const bound=executor.validateBindings(selected,Object.fromEntries(selected.bindings.map(x=>[x.name,{value:'round_32mm',workId:'offline-source'}])));
  assert.equal(bound.args.baseId,'round_32mm');assert.equal(bound.args.targetId,'mission-marker-5');
  assert.throws(()=>executor.validateBindings(selected,{}),/TOOL_BINDING_SOURCE_MISSING/);
  const absent=structuredClone(retained);absent.steps[1].bindings=[];
  assert.throws(()=>compileRosterWorkflowExperimentV1({order:absent,scope:a.scope,namespace:'offline-map-missing'}),/MAP_ARGUMENT_CONTRACT/);
  const wrong=structuredClone(retained);wrong.steps[1].argumentsJson=JSON.stringify({sideId:'player1',targetId:'mission-marker-5',objectiveRef:'invented'});
  assert.throws(()=>compileRosterWorkflowExperimentV1({order:wrong,scope:a.scope,namespace:'offline-map-wrong'}),/MAP_ARGUMENT_CONTRACT/);
});
await check('map_contract_names_physical_base_not_deployment_zone',()=>{
  assert.match(maps.map_route.parameterSemantics?.baseId??'',/footprint/i);
  assert.match(maps.map_deployment.purpose,/not.*baseId/i);
});
await check('actual_empty_patch_is_not_a_resubmitted_method',()=>{
  const p=projectRosterWorkOrderEditCommandV1({request,output:reply.output});
  assert.ok(p.errors.some(e=>e.code==='work_order_edit_empty_patch'));
  assert.equal(p.output,null);
});
const legalWork=b.work.find(w=>w.resultRef==='db22c0ea6c2a6f9a26fa8bfccba73fd722c96ab16910a0a80a84cfe1c86846f8');
const saved=await load(bRoot,legalWork.resultRef),candidate=saved.value.request.candidateInput;
const edits={unitIdsToRemove:[candidate.units.at(-1).unitInstanceId]};
let captured=null;
// Stop at the Builder boundary: no replacement legality result is produced.
const spyBuilder={evaluateRosterCandidate:async value=>{captured=structuredClone(value);throw Object.assign(Error('OFFLINE_BUILDER_BOUNDARY'),{code:'OFFLINE_BUILDER_BOUNDARY'});}};
const ex=createRosterWorkflowLaboratoryExecutorV1({laboratory,store:baseStore,builderPort:spyBuilder,getCandidateInput:async()=>({units:[],tacticalCardRecordKeys:[]})});
await check('saved_candidate_delta_reaches_builder_without_losing_cards_or_upgrades',async()=>{
  const args={candidateInput:structuredClone(candidate),candidateEdits:edits};
  const result=await ex.execute({workId:'offline-candidate-edit',scope:b.scope,inputs:{request:{value:{operation:'builder_audit',args,bindings:[],guards:[],resultGuards:[]}}}},
    {operationState:{},checkpointOperation:async()=>{}});
  assert.equal(result.value.code,'OFFLINE_BUILDER_BOUNDARY');
  assert.deepEqual(captured.tacticalCardRecordKeys,candidate.tacticalCardRecordKeys);
  assert.deepEqual(captured.units,candidate.units.slice(0,-1));
  assert.deepEqual(result.value.submittedArguments,args);
  assert.deepEqual(result.value.request.candidateInput,captured);
  assert.equal(result.value.inputBindings.find(x=>x.rule==='explicit_builder_candidate_delta_v1')?.sourceCandidateHash,hash(candidate));
});
await check('invalid_candidate_delta_does_not_fall_back_to_current_empty_draft',async()=>{
  captured=null;
  const result=await ex.execute({workId:'offline-candidate-bad-edit',scope:b.scope,inputs:{request:{value:{operation:'builder_audit',args:{candidateInput:structuredClone(candidate),candidateEdits:{unitIdsToRemove:['absent']}},bindings:[],guards:[],resultGuards:[]}}}},
    {operationState:{},checkpointOperation:async()=>{}});
  assert.equal(captured,null);assert.match(result.value.code,/UNIT_NOT_FOUND/);
});
await check('source_workflows_are_unchanged',async()=>{
  assert.deepEqual(await fs.readFile(path.join(aRoot,'workflow.json')),aBytes);
  assert.deepEqual(await fs.readFile(path.join(bRoot,'workflow.json')),bBytes);
});
const report={schema:'slice272_source_input_regression_v1',pass:checks.every(c=>c.pass),checks,
  sourceRequestRef:call.requestRef,sourceReplyRef:call.replyRef,sourceCandidateResultRef:legalWork.resultRef,
  providerCalls:0,nativeCalls:0,productionWrites:0,scope:'Explicit offline injection of transport values; no legality, reachability, strategy or Plan acceptance is asserted.'};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));if(!report.pass)process.exitCode=1;
