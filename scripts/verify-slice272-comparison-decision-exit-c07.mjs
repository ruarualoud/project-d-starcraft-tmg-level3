// Concrete C07 defect: an applied Plan revision with a necessary inquiry was
// treated as owner_returned, allowing premature comparison review. This is an
// explicitly injected control fixture, NOT new Native/model/strategy evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterProductHypothesisCycleIdV1,assessRosterProductHypothesisCycleV1,
  progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {ROSTER_COMPARISON_PURPOSE_SCHEMA_V1,ROSTER_COMPARISON_PREFLIGHT_OBLIGATIONS_V1,
  ROSTER_STRATEGIC_COMPARISON_OBLIGATIONS_V1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const directory=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c07-decision-exit-'));
const report={status:'running',fixture:'explicit injected same-cycle decision/review states; no actual strategic verdict',
  checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const onlyOwnerBinding=process.argv[2]==='owner-rebinding';
const remainingFrom=onlyOwnerBinding?null:process.argv[2]??null;
if(remainingFrom){
  const prior=JSON.parse(await fs.readFile(path.join(remainingFrom,'result.json'),'utf8'));
  assert.ok(prior.error?.message.startsWith('The existing inquiry owns continuation, not premature comparison review'));
  report.reusedPassedPrefix={directory:remainingFrom,assertionsReexecuted:false,
    assertions:['actual preflight and study are accepted in the fixture','pending revision ownerReturned=false',
      'pending revision comparisonResolved=false','necessary_investigation typed exit','original question retained']};
}
function fixture(){
  const scope={army:'injected-army',plan:'injected-plan',rules:'injected-rules',map:'injected-map',source:'injected-source'};
  const draft={mode:'fixed',revision:1,plan:{planHash:scope.plan}};
  const state={scope,draftRevision:1,evidence:[],work:[],reads:[],events:[]},artifacts=new Map();
  const id=rosterProductHypothesisCycleIdV1(state,draft),purposeId=id+':purpose:v1',studyId=purposeId+':study';
  const ref={id:'injected-native-observation',artifactRef:'injected-native-ref'};
  const check=checkId=>({checkId,verdict:'supported',publicReason:'Injected pass for control regression only',
    evidenceRefs:[ref],requiredData:[],dataQuestions:[]});
  const add=(work,value)=>{const w={status:'evidence_ready',bindings:scope,inputs:{},resultRef:work.id+':result',...work};
    artifacts.set(w.resultRef,{kind:'proposal',value});state.work.push(w);
    state.evidence.push({id:'role:'+w.id,artifactRef:w.resultRef,bindings:scope});return w;};
  add({id:id+':teach',role:'roster_workflow_local_teach'},{proposals:[{publicReason:'Injected local comparison'}]});
  const purpose=Object.fromEntries(Object.entries(ROSTER_COMPARISON_PURPOSE_SCHEMA_V1.properties)
    .map(([key,schema])=>[key,schema.type==='array'?['injected '+key]:'injected '+key]));
  const purposeWork=add({id:purposeId,role:'roster_workflow_local_teach',strategyComparisonDesignCycleId:id},
    {proposals:[{comparisonPurpose:purpose}]});
  const preflight=add({id:purposeId+':preflight',role:'roster_workflow_final_review',
    strategyComparisonDesignReviewCycleId:id,comparisonPurposeResultRef:purposeWork.resultRef,
    operationState:{calls:[{requestRef:'injected-preflight-request'}]}},
    {checks:ROSTER_COMPARISON_PREFLIGHT_OBLIGATIONS_V1.map(o=>check(o.checkId))});
  artifacts.set('injected-preflight-request',{promptNodes:[{kind:'workflow_role_assignment',inputs:{
    currentArmyConfiguration:{status:'read',scopeUsage:'current_dependency',pointer:'/candidateInput',evidenceId:ref.id,artifactRef:ref.artifactRef},
    currentArmyIdentity:{value:{candidateHash:scope.army}},review:{value:{measurementOriginContractVersion:1}},
    comparisonObservationSources:{value:{version:1,entries:[]}}}}]});
  const study=add({id:studyId,role:'roster_workflow_experiment_planner',experimentGoalId:studyId,
    inputs:{comparisonPurpose:{source:'evidence',id:'role:'+purposeId,pointer:''}}},
    {experimentConclusion:{status:'answered',answer:'Injected local result',conditions:['control fixture only']},unresolvedQuestions:[]});
  add({id:studyId+':source-review:v2',role:'roster_workflow_final_review',experimentSourceReviewOf:studyId},
    {checks:['source_fidelity','question_coverage'].map(check)});
  const baseDecision={disposition:'revise',publicReason:'Injected accepted revision with a still-needed new measurement',
    evidenceRefs:[ref],requiredData:[],dataQuestions:[],requiredDecisions:[],nextInvestigation:null,
    workflowBlocker:null,comparisonClosureRequest:null,comparisonDesignRequest:null};
  const owner=add({id:purposeId+':after-study:decision',role:'roster_workflow_strategy_decision',draftRevision:1,
    inputs:{comparisonPurpose:{source:'evidence',id:'role:'+purposeId,pointer:''},
      comparisonResult:{source:'evidence',id:'role:'+studyId,pointer:''},strategicHypothesisCycle:{source:'literal',value:{id}}},
    draftOutcomeRef:'injected-owner-outcome'},{decisions:[baseDecision]});
  const outcome={applied:true,status:'applied',decision:baseDecision,acceptanceGranted:false};
  artifacts.set(owner.draftOutcomeRef,outcome);
  const readArtifact=async key=>{assert.ok(artifacts.has(key),'Unknown injected source '+key);return copy(artifacts.get(key));};
  const reviewFor=work=>add({id:id+':comparison:plan-r1:round1',role:'roster_workflow_final_review',draftRevision:1,
    strategyComparisonCycleId:id,comparisonContractVersion:5,comparisonPurposeResultRef:purposeWork.resultRef,
    comparisonExperimentResultRef:study.resultRef,reviewRound:1,
    inputs:{ownerDecision:{source:'literal',value:{workId:work.id,outcomeRef:work.draftOutcomeRef}}}},
    {checks:ROSTER_STRATEGIC_COMPARISON_OBLIGATIONS_V1.map(o=>check(o.checkId))});
  const assess=()=>assessRosterProductHypothesisCycleV1({state,draft,readArtifact});
  return {state,draft,artifacts,owner,outcome,readArtifact,reviewFor,assess};
}
async function plannedWork(f,cycle){
  const calls=[];const run=new Proxy({}, {get:(_,name)=>name==='readArtifact'?f.readArtifact
    :async input=>{calls.push({name,input});return {scheduled:[]};}});
  await progressRosterProductComparisonV1({run,state:f.state,draft:f.draft,cycle,allowDecision:true});return calls;
}
try{
  if(onlyOwnerBinding){
    const f=fixture();f.outcome.applied=false;f.outcome.status='retain';f.outcome.decision.disposition='retain';
    f.reviewFor(f.owner);
    const next={...copy(f.owner),id:f.owner.id+':new-choice',resultRef:'new-choice-result',draftOutcomeRef:'new-choice-outcome'};
    f.artifacts.set(next.resultRef,{kind:'proposal',value:{decisions:[copy(f.outcome.decision)]}});
    f.artifacts.set(next.draftOutcomeRef,copy(f.outcome));f.state.work.push(next);
    const cycle=await f.assess(),calls=await plannedWork(f,cycle);
    assert.equal(calls.length,1);
    assert.equal(calls[0].name,'requestStrategicComparisonReview','A new completed decision needs its review, not another author');
    assert.equal(calls[0].input.ownerWorkId,next.id);assert.equal(calls[0].input.ownerOutcomeRef,next.draftOutcomeRef);
    assert.equal(calls[0].input.reviewRound,2,'Prior review budget is not reset');
    report.checks.push('new same-Plan owner decision schedules one bound review, not an unnecessary author rewrite');
  }else{
  const f=fixture();f.outcome.decision.requiredData=['Measure the changed route'];
  f.outcome.decision.dataQuestions=[{question:'Measure the changed route',classification:'necessary_fact'}];
  f.outcome.decision.nextInvestigation={questionNumbers:[1]};
  const first=await f.assess();
  if(!remainingFrom){
  assert.equal(first.comparisonPreflightAccepted,true,'Fixture must reach the real post-study gate');
  assert.equal(first.comparisonExperimentAccepted,true,'Fixture must have a reviewed local result');
  assert.equal(first.ownerReturned,false,'Applied revision with necessary inquiry must not count as a terminal choice');
  assert.equal(first.comparisonResolved,false);assert.equal(first.decisionExit.kind,'necessary_investigation');
  assert.deepEqual(first.decisionExit.questions,f.outcome.decision.dataQuestions);
  }
  assert.deepEqual(await plannedWork(f,first),[],'The existing inquiry owns continuation, not premature comparison review');
  report.checks.push('applied revision with necessary inquiry remains nonterminal; no premature review/duplicate author');

  for(const [kind,mutate] of [
    ['author_decision',d=>{d.dataQuestions=[{question:'Select an activation order',classification:'author_decision'}];}],
    ['engineering_blocker',d=>{d.workflowBlocker={kind:'capability_required',questionNumbers:[],reason:'Injected absent capability'};}],
    ['comparison_redesign',d=>{d.comparisonDesignRequest={reason:'Injected different local endpoint'};}],
  ]){const x=fixture();mutate(x.outcome.decision);const result=await x.assess();
    assert.equal(result.ownerReturned,false);assert.equal(result.comparisonResolved,false);assert.equal(result.decisionExit.kind,kind);
    assert.deepEqual(await plannedWork(x,result),[]);}
  report.checks.push('author choice, concrete engineering return and re-design cannot masquerade as terminal adoption');

  const x=fixture();x.outcome.decision.requiredData=['Current necessary fact'];
  x.outcome.decision.dataQuestions=[{question:'Current necessary fact',classification:'necessary_fact'}];
  x.outcome.applied=false;x.outcome.status='retain';x.outcome.decision.disposition='retain';
  const old=copy(x.owner);old.id+=':older';old.draftOutcomeRef='injected-old-outcome';old.resultRef='injected-old-result';
  x.artifacts.set(old.draftOutcomeRef,{applied:false,status:'retain',decision:{...copy(x.outcome.decision),requiredData:[],dataQuestions:[]}});
  x.artifacts.set(old.resultRef,{kind:'proposal',value:{decisions:[copy(x.artifacts.get(old.draftOutcomeRef).decision)]}});
  x.state.work.splice(x.state.work.indexOf(x.owner),0,old);x.reviewFor(old);
  const pending=await x.assess();assert.equal(pending.ownerReturned,false);assert.equal(pending.comparisonResolved,false);
  assert.equal(pending.decisionExit.sourceWorkId,x.owner.id,'Newest decision owns unresolved duties, not the older retain');
  report.checks.push('new necessary query cannot fall through to an old retain or inherit its passed review');

  for(const disposition of ['revise','retain']){
    const y=fixture();y.outcome.decision.disposition=disposition;y.outcome.applied=disposition==='revise';
    y.outcome.status=disposition==='revise'?'applied':'retain';
    // Retention can be based on a refuted alternative; Host does not choose it.
    y.outcome.decision.publicReason=disposition==='retain'?'Injected scoped refutation of alternative; keep current choice':'Injected adoption of observed alternative';
    const waiting=await y.assess();assert.equal(waiting.ownerReturned,true);assert.equal(waiting.comparisonResolved,false);
    const queued=await plannedWork(y,waiting);assert.equal(queued.length,1);assert.equal(queued[0].name,'requestStrategicComparisonReview');
    const review=y.reviewFor(y.owner);const accepted=await y.assess();assert.equal(accepted.comparisonResolved,true);
    assert.equal(accepted.strategyImprovementProven,false);assert.equal(accepted.ownerWorkId,y.owner.id);
    review.inputs.ownerDecision.value.outcomeRef='different-decision-outcome';
    const wrong=await y.assess();assert.equal(wrong.comparisonResolved,false,'Review must bind this actual decision, not only Plan revision');
  }
  report.checks.push('adoption and evidence-backed retain/refutation both require their exact owner review; no invented improvement');
  }
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(path.join(directory,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({directory,...report}));
