// Reproduce the actual A/B correction failures. No Provider, Native or product writes.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import * as repair from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {prepareRosterAuthorCommandV1,projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {projectRosterCatalogueEnvelopeV1} from '../packages/roster-strategist/roster-workflow-role-envelope-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1 as recovery} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dirs={A:root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0',
  B:root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7'};
const get=(arm,ref)=>fs.readFile(dirs[arm]+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const base=request=>{const copy=structuredClone(request);return {...copy,responseFormat:repair.rosterStrategyOriginalResponseFormatV1(copy),
  promptNodes:copy.promptNodes.filter(n=>n!==repair.rosterStrategyRepairNodeV1(copy))};};
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],failures:[]};
const check=async(name,fn)=>{try{await fn();report.checks.push(name);}catch(e){report.failures.push({name,error:e.stack});}};
const a=await get('A','4238d4a56818d8734af4b61440dd69aceda5efb629b0c06344878b5c35aff869');
const b=await get('B','467dcbc3981a9f3ddae7905d00b41494ccfca5df0be528786af70584915add04');
const rejected=await get('B','03e930bb094c6b2cd47a53fba66f02115a94d6880fb4c3a3129b953a29b8db78');
const oldFallback=await get('B','f69b3c95fec76c35906db60736b311cbd3f3fcf3f50a1f978ad65424b0c10707');
for(const [arm,saved]of[['A',a],['B',b]])await check(arm+' actual author receives an explicit operation command',()=>{
  const raw=JSON.stringify(saved),next=repair.prepareRosterStrategyRepairRequestV1(base(saved));
  assert.equal(repair.rosterStrategyRepairNodeV1(next)?.version,3);
  assert.deepEqual(next.strategyRepairState.originalOutput.decisions,saved.promptNodes.find(n=>n.kind==='local_contract_feedback').originalOutput.decisions);
  assert.deepEqual(next.strategyRepairState.originalOutput.catalogueQueries,[]);
  assert.equal(JSON.stringify(saved),raw,'immutable request is not rewritten');
});
await check('rejected patch keeps semantic defect and rejected wire in separate lanes',()=>{
  const projected=repair.projectRosterStrategyRepairOutputV1({request:b,output:rejected.output});
  assert(projected.errors.length,'actual saved patch must fail; substantive extra fields are not discarded');
  const correction={originalReplyRef:'03e930bb094c6b2cd47a53fba66f02115a94d6880fb4c3a3129b953a29b8db78',errors:projected.errors};
  // Before the fix, production used these protocol errors with the old full
  // baseline; it did not preserve the original semantic error as a separate lane.
  const continuation=repair.projectRosterStrategyRepairContinuationV1?.({request:b,reply:rejected,correction,projection:projected});
  const feedback=continuation??oldFallback.promptNodes.find(n=>n.kind==='local_contract_feedback');
  assert.deepEqual(feedback.errors,b.promptNodes.find(n=>n.kind==='local_contract_feedback').errors);
  assert.equal(feedback.originalReplyRef,b.promptNodes.find(n=>n.kind==='local_contract_feedback').originalReplyRef);
  assert.equal(feedback.repairAttempt.rejectedReplyRef,correction.originalReplyRef);
  assert.deepEqual(feedback.repairAttempt.rejectedOutput,rejected.output);
  const request=base(b);request.promptNodes=request.promptNodes.map(n=>n.kind==='local_contract_feedback'?{...n,...feedback}:n);
  assert.equal(repair.rosterStrategyRepairNodeV1(repair.prepareRosterStrategyRepairRequestV1(request))?.version,3);
});
await check('normal and correction paths share only the inert missing-query default',()=>{
  const original=b.promptNodes.find(n=>n.kind==='local_contract_feedback').originalOutput;
  const normal=projectRosterCatalogueEnvelopeV1({output:original,enabled:true});
  const next=prepareRosterAuthorCommandV1(base(b));
  assert.deepEqual(normal.output,next.strategyRepairState.originalOutput);
  assert.deepEqual(normal.projection,next.strategyRepairState.inertEnvelopeProjection);
  for(const value of [null,[],{...original,catalogueQueries:null},{...original,catalogueQueries:[{query:'keep'}]}]){
    assert.strictEqual(projectRosterCatalogueEnvelopeV1({output:value,enabled:true}).output,value);
  }
  const invalid=base(b);delete invalid.promptNodes.find(n=>n.kind==='local_contract_feedback').originalOutput.decisions[0].disposition;
  assert.equal(prepareRosterAuthorCommandV1(invalid),null,'no strategic defaults');
  const wrongRole=base(b);wrongRole.promptNodes.find(n=>n.kind==='workflow_role_assignment').role='roster_workflow_fact_summary';
  assert.equal(prepareRosterAuthorCommandV1(wrongRole),null,'optional markers cannot grant another role author authority');
});
await check('explicit operation and numbered updates preserve every unmentioned question',()=>{
  const request=prepareRosterAuthorCommandV1(base(b)),node=repair.rosterStrategyRepairNodeV1(request);
  const decision=structuredClone(request.strategyRepairState.originalOutput.decisions[0]);delete decision.dataQuestions;
  decision.disposition='investigate';decision.nextInvestigation=structuredClone(rejected.output.inquiryAuthorization);
  const output={action:'decide',publicReason:rejected.output.publicReason,reads:[],catalogueQueries:[],
    questionUpdates:structuredClone(rejected.output.questionRepairs),newQuestions:[],decision};
  const result=projectRosterAuthorCommandV1({request,output});assert.deepEqual(result.errors,[]);
  assert.equal(result.output.decisions[0].disposition,'investigate');
  assert.deepEqual(result.output.decisions[0].nextInvestigation,decision.nextInvestigation);
  const expected=node.questions.map(({questionNumber,...q})=>{
    const patch=output.questionUpdates.find(p=>p.questionNumber===questionNumber);
    if(!patch)return q;const {questionNumber:ignored,...update}=patch;return {...q,...update};
  });
  assert.deepEqual(result.output.decisions[0].dataQuestions,expected);
  assert.equal(result.acceptanceGranted,undefined,'projection is not a semantic acceptance');
  assert(projectRosterAuthorCommandV1({request,output:{...output,dataQuestions:[]}}).errors.length,'substantive extra fields still fail');
  assert.equal(repair.projectRosterStrategyRepairContinuationV1({request:b,reply:rejected,correction:{},projection:{errors:[]}}),null);
});
for(const [arm,dir]of Object.entries(dirs))await check(arm+' exact legacy stop gets one new-protocol request, not paid-reply replay',async()=>{
  const state=JSON.parse(await fs.readFile(dir+'/workflow.json','utf8'));
  const work=state.work.find(w=>w.status==='needs_repair'&&w.role==='roster_workflow_strategy_decision');assert(work);
  const original=JSON.stringify(work),call=work.operationState.calls.at(-1),request=await get(arm,call.requestRef),reply=await get(arm,call.replyRef);
  const grant=recovery({work,reply,request});assert(grant);
  assert.equal(grant.feedbackVersion,'c12-author-command-v2');assert.equal(grant.additionalInvalidResultLimit,1);
  assert.equal(grant.originalReplyRef,call.replyRef);assert.equal(grant.nativeReplayed,false);
  assert.equal(grant.historyReset,false);assert.equal(grant.finalApprovalGranted,false);
  const modern=repair.prepareRosterStrategyRepairRequestV1(base(arm==='A'?a:b));
  assert.equal(recovery({work,reply,request:modern}),null,'already command-form request cannot renew this upgrade');
  assert.equal(JSON.stringify(work),original,'history and accounting are unchanged');
});
report.status=report.failures.length?'failed':'passed';process.exitCode=report.failures.length?1:0;
const out=await fs.mkdtemp(root+'build/slice272-author-command-continuity-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
