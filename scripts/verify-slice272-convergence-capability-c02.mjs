// Concrete v999 mismatch: current-round tools were asked to prove a future
// arrival. Exercise the real role executor with injected replies, no Provider.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {STARCRAFT_TMG_SPATIAL_QUERY_CONTRACTS_V1} from '../packages/online-agent-session/spatial-query-contracts-v1.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dir=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c02-'));
const memory=new Map(),copy=structuredClone,checks=[];
const get=async ref=>{assert(memory.has(ref),'No external history reads');return copy(memory.get(ref));};
const put=async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;};
const descriptor={schema:'roster_workflow_tools_v1',
  experimentScopeContract:{policy:'Native successors cannot cross the current round; no complete match.'},
  operations:[{operation:'inspect',scope:'read_only'},
    {operation:'spatial',scope:'read_only',queryContracts:copy(STARCRAFT_TMG_SPATIAL_QUERY_CONTRACTS_V1)},
    {operation:'map_route',scope:'read_only'},{operation:'native_action',scope:'private_clone_only'},
    {operation:'math_mission_marker_schedule',scope:'read_only'}]};
const old=JSON.parse(await fs.readFile(path.join(root,'docs/handoffs/2026-10-24-roster-plan-optimization/evidence/latest-request.json'),'utf8'));
const assigned=old.promptNodes.find(n=>n.kind==='author_original_question_contract');
assert(assigned?.questions?.length);
const decision={disposition:'investigate',publicReason:'Offline injection of the actual unresolved arrival predicate',
  evidenceNumbers:[],alternatives:[],strategicChanges:[],mutation:null,workflowBlocker:null,
  comparisonDesignRequest:null,comparisonClosureRequest:null,
  dataQuestions:[{question:assigned.questions[0],classification:'necessary_fact',publicReason:'Still requires a bounded arrival proof',evidenceNumbers:[]}],
  nextInvestigation:{questionNumbers:[1],decisionToEnable:'Choose the conditional route and timing',
    whyExistingEvidenceInsufficient:'A current action menu cannot establish a future round arrival',
    expectedNewObservation:'One scoped legal arrival witness',stopWhen:'Return the scoped result; no whole match',
    proofContract:{version:1,obligations:[{questionNumber:1,planClaimPath:'/plan/deploymentConcept',
      observation:'arrival_round',proofRequirement:'conditional_witness',conditions:['Offline fixed map/army; no assumed opponent choices'],
      roundScope:{kind:'bounded_rounds',throughRound:2},ifSupported:'Support this conditional route',ifRefuted:'Revise the route or timing'}]}}};
async function run(label,proposal,tools=descriptor){
  let operation=null,captured,calls=0;
  const assignment={workId:'offline-c02-'+label,role:'roster_workflow_strategy_decision',scope:{},bindings:{},
    inputs:{question:{source:'literal',value:{goal:'Offline proof-capability preflight'}},tools:{source:'literal',value:copy(tools)}},evidenceDirectory:[]};
  const state={version:1,scope:{},draftRevision:0,work:[{id:assignment.workId,role:assignment.role,bindings:{},inputs:copy(assignment.inputs),status:'ready'}],evidence:[],events:[]};
  const control={get operationState(){return copy(operation);},checkpointOperation:async v=>{operation=copy(v);},
    readEvidence:async()=>assert.fail('No evidence read expected'),
    publishContext:async(value,metadata={})=>{const artifactRef=await put(value),id='offline-context:'+artifactRef;
      let index=assignment.evidenceDirectory.findIndex(e=>e.id===id);
      if(index<0){index=assignment.evidenceDirectory.length;assignment.evidenceDirectory.push({id,artifactRef,
        title:metadata.title??'Offline source',kind:metadata.kind??'interpretation',validity:'current',bindings:{},conditions:[],availability:'available',readPaths:[]});}
      return {...assignment.evidenceDirectory[index],evidenceNumber:index+1,
        ...(metadata.includeDirectory?{evidenceDirectory:copy(assignment.evidenceDirectory)}:{})};}};
  const execute=createRosterWorkflowReadRoleExecutorV1({store:{get,put,load:async()=>copy(state)},sessionId:assignment.workId,
    deliberation:{deliberate:async request=>{captured=request;calls++;
      const output={action:'finish',publicReason:proposal.publicReason,reads:[],catalogueQueries:[],decisions:[copy(proposal)]};
      return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:request.contextHash,
        roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(output)}};}}});
  const result=await execute(assignment,control);
  assert.equal(calls,1);
  return {captured,result,errors:operation?.correction?.errors??[]};
}
try{
  const bad=await run('arrival',decision);
  assert(bad.errors.some(e=>e.code==='investigation_capability_unsupported'),
    'Actual role executor admitted cross-round arrival despite only current-round capabilities; codes='+bad.errors.map(e=>e.code).join(','));
  checks.push('actual_executor_rejects_unavailable_arrival_before_method_dispatch');
  const controlQuery=copy(decision);
  controlQuery.dataQuestions[0].question='At this selected snapshot, which side qualifies for marker control?';
  const obligation=controlQuery.nextInvestigation.proofContract.obligations[0];
  obligation.observation='marker_control';obligation.proofRequirement='state_verdict';
  obligation.roundScope={kind:'current_state',throughRound:null};
  const good=await run('current-control',controlQuery);
  assert.deepEqual(good.errors,[]);
  const admission=good.captured.promptNodes.find(n=>n.kind==='investigation_capability_contract');
  assert(admission?.offers.some(o=>o.observation==='marker_control'));
  assert.equal(admission.toolResultsAlreadyObserved,false);
  checks.push('current_control_tool_is_available_but_not_a_proven_result');
  const absent=copy(descriptor);absent.operations=absent.operations.filter(o=>o.operation!=='spatial');
  const missing=await run('control-tool-absent',controlQuery,absent);
  assert(missing.errors.some(e=>e.code==='investigation_capability_unsupported'));
  checks.push('absent_current_tool_not_filled_from_global_or_historical_catalogue');
  const best=copy(decision);best.nextInvestigation.proofContract.obligations[0].observation='earliest_arrival';
  best.nextInvestigation.proofContract.obligations[0].proofRequirement='optimality_proof';
  const earliest=await run('earliest',best);
  assert(earliest.errors.some(e=>e.code==='investigation_capability_unsupported'));
  checks.push('single_path_and_arithmetic_do_not_prove_earliest_arrival');
  const result={status:'passed',checks,fixture:'actual v999 original question + explicit injected proposals/current descriptor with real Native query contracts',
    injectedModelReplies:4,realModelCalls:0,nativeActions:0,productionWrites:0,trainingTruth:false,
    limitations:['Only pre-dispatch capability admission','No implemented future-arrival solver yet','No real model convergence or Plan approval']};
  await fs.writeFile(path.join(dir,'result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({dir,...result},null,2));
}catch(error){await fs.writeFile(path.join(dir,'result.json'),JSON.stringify({status:'failed',checks,error:error.message,realModelCalls:0,nativeActions:0,productionWrites:0},null,2)+'\n');
  console.error(JSON.stringify({dir,error:error.message}));throw error;}
