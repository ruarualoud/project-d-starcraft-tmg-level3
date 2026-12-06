// Actual paid B stop, projected through the product's command boundary.
// Subsequent choices are labelled test injections, never model/strategy evidence.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {prepareRosterStrategyRepairRequestV1,projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {rosterComparisonRedesignErrorsV1,projectRosterComparisonDesignHandoffV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {assertStarcraftTmgProviderJsonSchemaSubsetV1} from '../packages/structured-generation/output-contract-registry-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const run=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const read=ref=>fs.readFile(path.join(run,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const bytes=await fs.readFile(path.join(run,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const out=await fs.mkdtemp(path.join(root,'build/slice272-design-operation-c12-'));
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  const old=await read('ec90758baae91172f3ec9d30133925a58175d1fc0aa0ae23417a2a4b01443cbc');
  const replyRef='d8804de114d6d2717f2b128847814bd475562a2d304948e08a02a6abdb09eab5';
  const reply=await read(replyRef),paidBefore=JSON.stringify(reply);
  const original=projectRosterStrategyRepairOutputV1({request:old,output:reply.output});
  assert.deepEqual(original.errors,[]);
  const prior=original.output.decisions[0];
  const contract=old.promptNodes.find(n=>n.kind==='comparison_redesign_contract');
  assert.equal(rosterComparisonRedesignErrorsV1({contract,decision:prior})[0]?.code,'comparison_redesign_requires_scoped_control_request');
  const request=structuredClone(old);request.responseFormat=structuredClone(old.strategyRepairState.originalResponseFormat);
  delete request.strategyRepairState;
  request.promptNodes=request.promptNodes.filter(n=>n.kind!=='strategy_semantic_repair');
  const feedback=request.promptNodes.find(n=>n.kind==='local_contract_feedback');
  feedback.originalOutput=original.output;feedback.originalReplyRef=replyRef;
  const before=structuredClone(request),next=prepareRosterStrategyRepairRequestV1(request);
  assert.equal(next.promptNodes.find(n=>n.kind==='strategy_semantic_repair')?.version,5,
    'actual redesign conflict still falls back to generic decide instead of a single typed operation');
  assert.deepEqual(request,before);
  const ambiguous=structuredClone(next.responseFormat.schema);
  const variants=ambiguous.properties.operation.anyOf[0].anyOf;
  variants[1].properties.kind.enum=structuredClone(variants[0].properties.kind.enum);
  assert.throws(()=>assertStarcraftTmgProviderJsonSchemaSubsetV1(ambiguous),/uniquely kind-tagged/);
  const open=structuredClone(next.responseFormat.schema);
  open.properties.operation.anyOf[0].anyOf[0].additionalProperties=true;
  assert.throws(()=>assertStarcraftTmgProviderJsonSchemaSubsetV1(open),/close additional/);
  assert.deepEqual(next.strategyRepairState.originalOutput.decisions[0].mutation,prior.mutation);
  report.checks.push('actual mixed-command failure enters one-operation wire; rejected Plan proposal remains immutable and accessible');
  const base={action:'operate',publicReason:'Injected author choice: request design first, leave Plan proposal unapplied',
    reads:[],catalogueQueries:[],questionUpdates:[],newQuestions:[],evidenceNumbers:prior.evidenceNumbers,
    alternatives:prior.alternatives,operation:{kind:'redesign',request:prior.comparisonDesignRequest}};
  const projected=projectRosterStrategyRepairOutputV1({request:next,output:base});
  assert.deepEqual(projected.errors,[]);
  const decision=projected.output.decisions[0];
  assert.equal(decision.disposition,'retain');assert.equal(decision.mutation,null);
  assert.deepEqual(decision.strategicChanges,[]);assert.deepEqual(decision.dataQuestions,prior.dataQuestions);
  assert.deepEqual(rosterComparisonRedesignErrorsV1({contract,decision}),[]);
  assert.equal(projectRosterComparisonDesignHandoffV1({contract,decision,replyRef:'injected-not-paid'})?.designChanged,false);
  const revision={mutation:prior.mutation,strategicChanges:prior.strategicChanges};
  const revise=projectRosterStrategyRepairOutputV1({request:next,output:{...base,operation:{kind:'revise_strategy',...revision}}});
  assert.deepEqual(revise.errors,[]);assert.deepEqual(revise.output.decisions[0].mutation,prior.mutation);
  assert.equal(revise.output.decisions[0].comparisonDesignRequest,null);
  assert.deepEqual(rosterComparisonRedesignErrorsV1({contract,decision:revise.output.decisions[0]}),[]);
  report.checks.push('explicit redesign and explicit revision project separately; neither approves Plan/facts or silently adopts the other proposal');
  for(const bad of [{...base,operation:{...base.operation,revision}},
    {...base,operation:[base.operation,{kind:'revise_strategy',revision}]},
    {...base,operation:{kind:'redesign',request:null}},
    {...base,operation:null},{...base,action:'read'},
    {...base,questionUpdates:[{questionNumber:1,classification:'necessary_fact',publicReason:'Still unknown',evidenceNumbers:[]},
      {questionNumber:1,classification:'necessary_fact',publicReason:'Duplicate',evidenceNumbers:[]}]}])
    assert.ok(projectRosterStrategyRepairOutputV1({request:next,output:bad}).errors.length);
  const onlyRead={...base,action:'read',reads:[{evidenceNumber:154,pointer:'/'}],operation:null,
    evidenceNumbers:[],alternatives:[]};
  assert.deepEqual(projectRosterStrategyRepairOutputV1({request:next,output:onlyRead}).errors,[]);
  report.checks.push('mixed operations, unknown payloads, missing selection and duplicate ledger patches rejected; source reads retained');
  const work=state.work.findLast(w=>w.status==='needs_repair'&&w.role==='roster_workflow_strategy_decision');
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work,request:old,reply});
  assert.equal(recovery?.repairKind,'comparison_operation_discriminator');
  assert.equal(recovery.additionalInvalidResultLimit,1);assert.equal(recovery.historyReset,false);
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,request:next,reply}),null);
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:{...work,operationState:{...work.operationState,pending:{requestRef:'inflight'}}},request:old,reply}),null);
  assert.equal(JSON.stringify(reply),paidBefore);assert.equal(await fs.readFile(path.join(run,'workflow.json'),'utf8'),bytes);
  report.checks.push('one old-contract recovery only; no pending-call duplication, new-contract renewal, history reset or production write');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
