// Two actual stops: C repeats a Native definition across selected/opportunity
// roles; D cannot select a concrete candidate after a typed strategy return.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as choice from '../packages/roster-strategist/roster-comparison-owner-choice-v1.mjs';
import * as questions from '../packages/roster-strategist/roster-author-question-contract-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {rosterComparisonRedesignErrorsV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {projectSchemaOwnedParentFieldsV1} from '../packages/structured-generation/schema-owned-field-projection-v1.mjs';
const roots=process.argv.slice(2),read=async(p,ref)=>JSON.parse(await fs.readFile(`${p}/artifacts/${ref}.json`,'utf8'));
const originals=await Promise.all(roots.map(p=>fs.readFile(p+'/workflow.json','utf8')));
const states=originals.map(JSON.parse),failures=[],checks=[];
async function check(name,fn){try{await fn();checks.push(name);}catch(e){failures.push({name,error:e.message});}}
const cw=states[0].work.find(w=>w.id==='product:strategy-hypothesis:v1:02ff82a708c8ac9741a3:question:decision');
const cq=await read(roots[0],cw.operationState.calls.at(-1).requestRef),cr=await read(roots[0],cw.operationState.correction.originalReplyRef);
const cc=cq.promptNodes.find(n=>n.kind==='comparison_redesign_contract');
// Real read-role execution applies parent-field relocation after semantic
// projection. This exact paid reply nests its no-edit fields and citations;
// preserve their values through the shared projector, never hand-fill them.
const projectedC=projectRosterStrategyRepairOutputV1({request:cq,output:cr.output});
const cd=projectSchemaOwnedParentFieldsV1(projectedC.output,cq.responseFormat.schema).output.decisions[0],request=cd.comparisonDesignRequest,source=cc.choiceSource;
await check('C real selected ability and same opportunity share a fact, not a duplicate error',()=>{
  const facts=choice.resolveRosterComparisonTradeoffFactsV1({request,source});
  assert.equal(facts.status,'bound');assert.equal(facts.facts.length,2);
  assert.equal(facts.resourceAllocation.opportunities.length,2);
  assert.deepEqual(facts.resourceAllocation.opportunities.map(o=>o.factIndex),[0,1]);
  assert.equal(facts.paymentCompetitionProven,false);assert.equal(facts.strategyApproved,false);
  assert.deepEqual(rosterComparisonRedesignErrorsV1({contract:cc,decision:cd}),[]);
});
await check('C repeated opportunity still validates phase, definition and budget',()=>{
  const phase=structuredClone(request);phase.tradeoff.opportunities[0].assumedPhase='made_up';
  assert.equal(choice.resolveRosterComparisonTradeoffFactsV1({request:phase,source}).errors[0].code,'comparison_opportunity_phase_mismatch');
  const missing=structuredClone(request);missing.tradeoff.opportunities[0].definitionId='missing';
  assert.equal(choice.resolveRosterComparisonTradeoffFactsV1({request:missing,source}).errors[0].code,'comparison_rule_premise_source_unresolved');
  const budget=structuredClone(request);budget.tradeoff.maximumSpend=0;
  assert.equal(choice.resolveRosterComparisonTradeoffFactsV1({request:budget,source}).errors[0].code,'comparison_resource_budget_inconsistent');
});
await check('C exact paid reply qualifies only for deterministic source revalidation',()=>{
  assert.equal(typeof choice.projectRosterComparisonResourceRevalidationV1,'function');
  const input={state:states[0],work:cw,reply:cr,request:cq};
  const plan=choice.projectRosterComparisonResourceRevalidationV1(input);
  assert.equal(plan.repairKind,'comparison_resource_fact_identity');assert.equal(plan.newProviderCall,false);
  assert.equal(choice.projectRosterComparisonResourceRevalidationV1({...input,
    work:{...cw,operationState:{...cw.operationState,correction:{...cw.operationState.correction,errors:[{code:'unrelated'}]}}}}),null);
});
const dw=states[1].work.find(w=>w.status==='needs_repair');
const dq=await read(roots[1],dw.operationState.calls.at(-1).requestRef),dr=await read(roots[1],dw.operationState.correction.originalReplyRef);
const inputSource=states[1].evidence.find(e=>e.id===dw.inputs.originalStrategicDecision.id);
const sourceDecision=await read(roots[1],inputSource.artifactRef);
const assignment={role:dw.role,inputs:{...structuredClone(dw.inputs),originalStrategicDecision:{...dw.inputs.originalStrategicDecision,
  status:'read',validity:'current',evidenceId:inputSource.id,value:sourceDecision}}};
const dd=projectRosterStrategyRepairOutputV1({request:dq,output:dr.output}).output.decisions[0];
await check('D typed Builder strategy return permits candidate selection, never implies legality',()=>{
  const contract=questions.rosterAuthorOriginalQuestionContractV1(assignment);
  assert.equal(contract.version,3);assert.equal(contract.builderCandidateChoice.nativeAuditStillRequired,true);
  assert.equal(questions.rosterAuthorOriginalQuestionCoverageErrorV1({contract,decision:dd}),null);
  assert.equal(dd.mutation.unitsToUpsert.length,1); // original choice, not Host replacement
  const retained={...structuredClone(dd),disposition:'retain',mutation:null,strategicChanges:[]};
  assert.equal(questions.rosterAuthorOriginalQuestionCoverageErrorV1({contract,decision:retained}).code,'factual_question_replaced_by_choice');
  const erased=structuredClone(dd);erased.dataQuestions=erased.dataQuestions.filter(q=>!contract.questions.includes(q.question));
  assert.equal(questions.rosterAuthorOriginalQuestionCoverageErrorV1({contract,decision:erased}).code,'author_original_question_coverage');
  const legacy=dq.promptNodes.find(n=>n.kind==='author_original_question_contract');
  assert.equal(questions.rosterAuthorOriginalQuestionCoverageErrorV1({contract:legacy,decision:dd}).code,'factual_question_replaced_by_choice');
  const untyped=structuredClone(assignment);untyped.inputs.investigationFrontier.value.returnReason='bounded_window';
  const old=questions.rosterAuthorOriginalQuestionContractV1(untyped);
  assert.equal(old.version,2);assert.equal(questions.rosterAuthorOriginalQuestionCoverageErrorV1({contract:old,decision:dd}).code,'factual_question_replaced_by_choice');
});
await check('D source fix grants one new-contract correction, not old-reply acceptance',async()=>{
  assert.equal(typeof questions.projectRosterBuilderChoiceFeedbackRecoveryV1,'function');
  const input={state:states[1],work:dw,request:dq,readArtifact:ref=>read(roots[1],ref)};
  const recovery=await questions.projectRosterBuilderChoiceFeedbackRecoveryV1(input);
  assert.equal(recovery.newCorrectiveProviderRequest,true);assert.equal(recovery.additionalInvalidResultLimit,1);
  const current=structuredClone(dq);current.promptNodes=current.promptNodes.map(n=>n.kind==='author_original_question_contract'
    ?questions.rosterAuthorOriginalQuestionContractV1(assignment):n);
  assert.equal(await questions.projectRosterBuilderChoiceFeedbackRecoveryV1({...input,request:current}),null);
});
for(let i=0;i<roots.length;i++)assert.equal(await fs.readFile(roots[i]+'/workflow.json','utf8'),originals[i]);
const out=await fs.mkdtemp(path.resolve('build/slice272-owner-boundaries-c24-'));
const report={passed:failures.length===0,checks,failures,providerCalls:0,nativeCalls:0,productionWrites:0,
  sources:{C:cw.operationState.correction.originalReplyRef,D:dw.operationState.correction.originalReplyRef},
  limitation:'Real source/role validators and recovery selectors. No candidate legality, strategy quality or final acceptance proved.'};
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
if(failures.length)process.exitCode=1;
