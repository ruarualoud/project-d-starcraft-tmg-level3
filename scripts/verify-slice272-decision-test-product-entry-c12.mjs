// The actual public Run admission and child-review handoff, with in-memory
// injected responses. No previously-passed pure validator test is repeated.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {rosterComparisonPurposeFromProposalV1,rosterComparisonDecisionContractV1} from '../packages/roster-strategist/roster-comparison-purpose-v1.mjs';
import {blockedRosterComparisonWorkIdsV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {createRosterSourceClaimReviewV1} from '../packages/roster-strategist/roster-workflow-source-claims-v1.mjs';
import {projectRosterOriginalInvestigationInputsV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';
import {rosterOrderRepairContextV1} from '../packages/roster-strategist/roster-source-review-repair-handoff-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(path.join(base,'workflow.json'),'utf8'),original=JSON.parse(bytes);
const getOriginal=ref=>fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const memory=new Map();let state=structuredClone(original);
const store={load:async()=>structuredClone(state),save:async next=>{state=structuredClone(next);},
  get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):getOriginal(ref),
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const purposeWork=state.work.findLast(w=>w.strategyComparisonDesignCycleId&&w.resultRef),studyId=purposeWork.id+':study';
const preflight=state.work.findLast(w=>w.strategyComparisonDesignReviewCycleId===purposeWork.strategyComparisonDesignCycleId&&w.comparisonPurposeResultRef===purposeWork.resultRef);
state.events=[];state.work=state.work.filter(w=>!w.id.startsWith(studyId));
const inputs={comparisonPurpose:{source:'evidence',id:'role:'+purposeWork.id,pointer:''},designPreflight:{source:'evidence',id:'role:'+preflight.id,pointer:''}};
const open=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'decision-contract-injected-entry',
  laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
  deliberation:{deliberate:async()=>{throw Error('NO_PROVIDER');}}});
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,semanticStrategyApproved:false};
const out=await fs.mkdtemp(path.join(root,'build/slice272-decision-test-product-entry-c12-'));
try{
  let run=await open();
  await assert.rejects(()=>run.requestExperiment({id:studyId,question:{goal:'injected entry check'},inputs}),
    e=>e.message==='ROSTER_COMPARISON_DECISION_PREFLIGHT_REQUIRED');
  assert.ok(!state.work.some(w=>w.id===studyId));
  report.checks.push('public product method rejects actual old design despite its saved green preflight');
  const raw=await store.get(purposeWork.resultRef),purpose=rosterComparisonPurposeFromProposalV1(raw);
  // Controlled transport fixture. No semantic/game-result approval is claimed.
  purpose.decisionTest={version:1,hypothesis:'Declared alternative changes the observed local endpoint',decisionTarget:'plan',
    decisionSubject:'One conditional use of the selected unit',scenarioRelevance:'Transport fixture; model review still required',
    controlledConditions:['Declared frozen configuration and local scene'],changedFactor:'One explicit intervention',
    measurements:[{id:'endpoint',toolOperation:'probability',observable:'expectedCasualties',endpoint:'Declared single attack',criterion:'Compare actual estimates in their declared direction'}],
    outcomes:{supports:{finding:'Supported',choiceEffect:'revise_plan',consequence:'Use the observed conditional benefit'},
      refutes:{finding:'Refuted',choiceEffect:'discard_rationale',consequence:'Remove this benefit from the reason for selection'},
      no_material_difference:{finding:'Equal',choiceEffect:'retain_plan',consequence:'No differentiation on this criterion'}},claimBoundary:'Only the declared local effect'};
  raw.value.proposals[0].comparisonPurpose=purpose;memory.set(purposeWork.resultRef,raw);
  const contract=rosterComparisonDecisionContractV1({purpose,designResultRef:purposeWork.resultRef});
  const review=await store.get(preflight.resultRef);
  review.value.checks.push({checkId:'decision_value',verdict:'requires_revision',publicReason:'Injected rejection, not real semantic review',
    dataQuestions:[],requiredData:[],evidenceRefs:[{id:'role:'+purposeWork.id,artifactRef:purposeWork.resultRef}]});
  memory.set(preflight.resultRef,review);
  state.work.find(w=>w.id===preflight.id).inputs.comparisonDecisionContract={source:'literal',value:contract};
  run=await open();
  await assert.rejects(()=>run.requestExperiment({id:studyId,question:{goal:'injected entry check'},inputs}),
    e=>e.message==='ROSTER_COMPARISON_DECISION_PREFLIGHT_REQUIRED');
  review.value.checks.at(-1).verdict='supported';memory.set(preflight.resultRef,review);
  run=await open();
  await run.requestExperiment({id:studyId,question:{goal:'injected entry check'},inputs});
  const scheduled=state.work.find(w=>w.id===studyId);
  assert.ok(scheduled);assert.deepEqual(scheduled.inputs.comparisonDecisionContract.value,contract);
  assert.ok(!(await blockedRosterComparisonWorkIdsV1({state,readArtifact:store.get})).includes(studyId));
  const tampered=structuredClone(state);tampered.work.find(w=>w.id===studyId).inputs.comparisonDecisionContract.value.decisionTest.hypothesis='Another test';
  assert.ok((await blockedRosterComparisonWorkIdsV1({state:tampered,readArtifact:store.get})).includes(studyId));
  report.checks.push('public method requires decision-value pass and carries exact table; cold scheduling refuses a replaced contract');
  assert.deepEqual(projectRosterOriginalInvestigationInputsV1({state,goalId:studyId}).comparisonDecisionContract,scheduled.inputs.comparisonDecisionContract);
  assert.deepEqual(rosterOrderRepairContextV1(scheduled).comparisonDecisionContract,scheduled.inputs.comparisonDecisionContract);
  const reviewRoot={id:'injected-source-review',inputs:{comparisonPurpose:inputs.comparisonPurpose,
    comparisonDecisionContract:scheduled.inputs.comparisonDecisionContract,question:{source:'literal',value:{goal:'fixed local claim'}},
    review:{source:'literal',value:{obligations:[{checkId:'source_fidelity',criterion:'Check the exact assertion'},
      {checkId:'question_coverage',criterion:'Answer the declared test only'}]}}}};
  const split=await createRosterSourceClaimReviewV1({state:{work:[],evidence:[]},
    owner:{id:'injected-owner',resultRef:'injected-result',bindings:state.scope},
    conclusion:{answer:'这是接线夹具，不是实验结论。',conditions:['仅验证合同传递']},sources:[],root:reviewRoot,store});
  for(const job of [split,...split.claimReviews])assert.deepEqual(job.inputs.comparisonDecisionContract,scheduled.inputs.comparisonDecisionContract);
  report.checks.push('root investigation, method repair, coverage review and atomic source review preserve the same table');
  assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
