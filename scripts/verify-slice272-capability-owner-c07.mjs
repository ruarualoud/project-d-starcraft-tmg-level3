// A concrete C02/C07 bug: correctable=false proof capability returns still
// enter the JSON/semantic correction queue. Real workflow + role + file store;
// model replies are explicit injections, never native facts or production.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterDecisionWorkflowStoreV1} from '../packages/roster-planning-workspace/roster-decision-workflow-store-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterWorkflowNonRevisionOutcomeV1} from '../packages/roster-strategist/roster-workflow-decision-records-v1.mjs';
import {STARCRAFT_TMG_SPATIAL_QUERY_CONTRACTS_V1} from '../packages/online-agent-session/spatial-query-contracts-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c07-owner-'));
const report={status:'running',checks:[],providerCalls:0,nativeActions:0,productionWrites:0,injectedReplies:0};
const resumeFrom=process.argv[2]?path.resolve(process.argv[2]):null;
if(resumeFrom&&!resumeFrom.startsWith(path.join(root,'build/slice272-convergence-c07-owner-')))
  throw Error('C07_RESUME_FIXTURE_PATH_INVALID');
const history=JSON.parse(await fs.readFile(path.join(root,'docs/handoffs/2026-10-24-roster-plan-optimization/evidence/latest-request.json'),'utf8'));
const question=history.promptNodes.find(n=>n.kind==='author_original_question_contract').questions[0];
const descriptor={schema:'roster_workflow_tools_v1',experimentScopeContract:{policy:'Current round only, no complete match.'},
  operations:[{operation:'inspect',scope:'read_only'},{operation:'spatial',scope:'read_only',queryContracts:copy(STARCRAFT_TMG_SPATIAL_QUERY_CONTRACTS_V1)}]};
const original={disposition:'investigate',publicReason:'Explicit test injection: original unresolved arrival predicate',
  evidenceNumbers:[],alternatives:[],strategicChanges:[],mutation:null,workflowBlocker:null,
  comparisonDesignRequest:null,comparisonClosureRequest:null,
  dataQuestions:[{question,classification:'necessary_fact',publicReason:'A future arrival predicate still lacks proof',evidenceNumbers:[]}],
  nextInvestigation:{questionNumbers:[1],decisionToEnable:'Choose conditional route timing',whyExistingEvidenceInsufficient:'Current action does not establish future arrival',
    expectedNewObservation:'Bounded arrival witness',stopWhen:'Return at the assigned predicate, no whole game',
    proofContract:{version:1,obligations:[{questionNumber:1,planClaimPath:'/plan/deploymentConcept',observation:'arrival_round',
      proofRequirement:'conditional_witness',conditions:['Frozen test map/army, opponent choices not assumed'],
      roundScope:{kind:'bounded_rounds',throughRound:2},ifSupported:'Support conditional timing',ifRefuted:'Revise actual route/timing'}]}}};
function reply(decision){return {action:'finish',publicReason:decision.publicReason,reads:[],catalogueQueries:[],decisions:[copy(decision)]};}
async function setup(name,{missingDescriptor=false,restoreFrom=null}={}){
  if(restoreFrom)await fs.cp(path.join(restoreFrom,'different-supported-inquiry'),path.join(output,name),{recursive:true,errorOnExist:true,force:false});
  const store=createRosterDecisionWorkflowStoreV1({directory:path.join(output,name)}),requests=[];
  let next=original,calls=0;
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'c07-'+name,
    deliberation:{deliberate:async request=>{
      requests.push(copy(request));calls++;report.injectedReplies++;
      const result=reply(next);
      return {output:result,receipt:{providerKind:'offline_injection',paidProviderCall:false,
        contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,
        roundIndex:request.roundIndex,outputHash:hash(result)}};
    }}});
  const make=()=>createRosterDecisionWorkflowV1({store,execute});
  const workflow=await make(),scope={army:'c07-army',plan:'c07-plan',rules:'c07-rules',map:'c07-map',source:'c07-source'};
  if(!restoreFrom){await workflow.dispatch({type:'initialize',scope});
  if(!missingDescriptor)await workflow.dispatch({type:'publish_evidence',id:'c07-tool-contract',kind:'capability_result',bindings:{},
    title:'Actual Native query contracts in an explicit current-round test descriptor',value:descriptor,conditions:['Capability is not a measured result']});
  await workflow.dispatch({type:'enqueue',work:[{id:'author',role:'roster_workflow_strategy_decision',draftRevision:0,bindings:scope,
    inputs:{question:{source:'literal',value:{goal:'Resolve the explicit bounded proof requirement'}},
      ...(!missingDescriptor?{tools:{source:'evidence',id:'c07-tool-contract',pointer:''}}:{})}}]});}
  return {workflow,store,requests,make,get calls(){return calls;},setNext:v=>{next=v;}};
}
try{
  const lane=await setup('different-supported-inquiry',{restoreFrom:resumeFrom});
  let state,work;
  if(!resumeFrom){
  await lane.workflow.dispatch({type:'run_ready',concurrency:1});
  state=await lane.workflow.inspect();work=state.work.find(w=>w.id==='author');
  assert.equal(work.operationState.correction,null,'unsupported deterministic proof is an owner decision, not a format correction');
  assert.equal(work.operationState.authorDecisionHandoff?.reason,'proof_capability_unsupported');
  assert.equal(work.operationState.consecutiveCorrections,0);
  assert.deepEqual(work.operationState.authorDecisionHandoff.questions,original.dataQuestions);
  assert.equal(lane.calls,1);
  report.checks.push('unsupported proof returns exact questions and capability diagnostic to strategic owner, no format retry');
  }else report.reusedPassedPrefix={directory:resumeFrom,step:'unsupported proof owner handoff',reexecuted:false};
  const different=copy(original);
  different.publicReason='Keep the unproved future timing pending; separately measure present control before choosing a supported route';
  different.dataQuestions.push({question:'Which side controls this marker in the selected current state?',classification:'necessary_fact',
    publicReason:'A different decision-relevant current-state measurement',evidenceNumbers:[]});
  different.nextInvestigation.questionNumbers=[2];different.nextInvestigation.decisionToEnable='Choose a present-control fallback';
  different.nextInvestigation.whyExistingEvidenceInsufficient='This is a different currently measurable predicate, not the unavailable future arrival proof';
  different.nextInvestigation.expectedNewObservation='Actual current marker-control verdict';
  different.nextInvestigation.proofContract.obligations=[{...copy(original.nextInvestigation.proofContract.obligations[0]),
    questionNumber:2,observation:'marker_control',proofRequirement:'state_verdict',roundScope:{kind:'current_state',throughRound:null}}];
  lane.setNext(different);
  const cold=await lane.make();
  // Same continuation edge used by the product Run.advance; run_ready alone
  // deliberately does not auto-resume needs_model_choice work.
  await cold.dispatch({type:'continue_work',workId:'author'});
  await cold.dispatch({type:'run_ready',concurrency:1});
  state=await cold.inspect();work=state.work.find(w=>w.id==='author');
  assert.equal(work.status,'evidence_ready',JSON.stringify(work.failure??work.operationState.correction));
  const ownerRequest=lane.requests.at(-1),handoff=ownerRequest.promptNodes.find(n=>n.kind==='strategy_author_handoff');
  assert.equal(handoff.reason,'proof_capability_unsupported');
  assert.deepEqual(handoff.capabilityDiagnostic.unmetProofObligations,original.nextInvestigation.proofContract.obligations);
  assert(!ownerRequest.promptNodes.some(n=>n.kind==='local_contract_feedback'));
  const decision=(await lane.store.get(work.resultRef)).value.decisions[0];
  assert.deepEqual(decision.dataQuestions[0],original.dataQuestions[0]);
  const outcome=createRosterWorkflowNonRevisionOutcomeV1(decision);
  assert.deepEqual(outcome.inquiryDispatch.authorizedQuestionNumbers,[2]);
  assert.equal(outcome.inquiryDispatch.pendingFacts.length,2);
  assert.equal(outcome.acceptanceGranted,false);
  report.checks.push('cold recovery resumes owner phase; different supported inquiry admitted without erasing original unknown');
  const repeated=await setup('unchanged-unsupported',{restoreFrom:resumeFrom});
  if(!resumeFrom)await repeated.workflow.dispatch({type:'run_ready'});
  await repeated.workflow.dispatch({type:'continue_work',workId:'author'});
  await repeated.workflow.dispatch({type:'run_ready'});
  const stopped=(await repeated.workflow.inspect()).work.find(w=>w.id==='author');
  assert.equal(stopped.failure?.code,'ROSTER_WORKFLOW_ROLE_NO_PROGRESS');
  assert.equal(stopped.operationState.noProgressStop.reason,'unsupported_proof_reauthorized');
  assert.equal(repeated.calls,resumeFrom?1:2);
  const stoppedCold=await repeated.make();
  await assert.rejects(()=>stoppedCold.dispatch({type:'run_ready'}),e=>e.code==='ROSTER_WORKFLOW_NO_PROGRESS_STOP');
  assert.equal(repeated.calls,resumeFrom?1:2);
  report.checks.push('repeating unsupported proof stops immediately and cold recovery dispatches nothing');
  const missing=await setup('missing-contract',{missingDescriptor:true});
  await missing.workflow.dispatch({type:'run_ready'});
  const missingWork=(await missing.workflow.inspect()).work.find(w=>w.id==='author');
  assert.equal(missingWork.failure?.code,'ROSTER_WORKFLOW_CAPABILITY_CONTRACT_MISSING');
  assert.equal(missingWork.operationState.correction,null);
  assert.equal(missing.calls,1);
  report.checks.push('missing host contract is engineering failure, not model formatting repair');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,...report}));
