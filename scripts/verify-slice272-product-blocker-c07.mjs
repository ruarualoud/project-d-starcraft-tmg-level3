// Reproduce a typed author blocker being consumed as ordinary retention by the
// real product Run. Explicit saved-decision injection; no Provider or Native.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterWorkflowNonRevisionOutcomeV1} from '../packages/roster-strategist/roster-workflow-decision-records-v1.mjs';
import {assessRosterWorkflowFinalReviewsV1,createRosterWorkflowReviewAssignmentsV1} from '../packages/roster-strategist/roster-workflow-readiness-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c07-blocker-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const prepared=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c06-commit-k000hn/prepared.json'),'utf8'));
const draft=copy(prepared.initial),scope={army:hash(draft.candidateInput),plan:draft.plan.planHash,rules:'c07-test-rules',map:'c07-test-map',source:'c07-test-source'};
const memory=new Map();
const put=async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;};
const question='当前采用的跨轮到达主张缺少可执行证明能力';
const decision={disposition:'retain',publicReason:'工程注入：保留草案但不发布，必须先解决该必要事实的能力缺口',mutation:null,
  strategicChanges:[],evidenceRefs:[{id:'capability-test',artifactRef:'explicit-test-placeholder-not-native-evidence'}],
  evidenceNumbers:[1],alternatives:[],comparisonDesignRequest:null,comparisonClosureRequest:null,nextInvestigation:null,
  dataQuestions:[{question,classification:'necessary_fact',publicReason:'未测，不等于不可能',evidenceNumbers:[]}],requiredData:[question],requiredDecisions:[],
  workflowBlocker:{kind:'capability_unavailable',questionNumbers:[1],explanation:'Explicit injected missing bounded arrival capability',evidenceNumbers:[1]}};
let current={schema:'roster_decision_workflow_v1',scope,draftRef:await put(draft),draftRevision:0,
  evidence:[],events:[],reads:[],acceptanceGranted:false,work:[{id:'author',role:'roster_workflow_strategy_decision',bindings:scope,
    draftRevision:0,status:'evidence_ready',inputs:{},resultRef:await put({kind:'proposal',value:{decisions:[decision]}}),
    draftOutcomeRef:await put(createRosterWorkflowNonRevisionOutcomeV1(decision))}]};
const store={load:async()=>copy(current),save:async v=>{current=copy(v);},put,
  get:async ref=>{assert(memory.has(ref),'No original history read');return copy(memory.get(ref));}};
const options={workflowStore:store,scope,sessionId:'c07-product-blocker',
  laboratory:{labDescriptor:()=>({schema:'starcraft_tmg_pregame_scene_laboratory_descriptor_v1',laboratoryId:'c07-product-blocker',
    sourceStateHash:scope.source,rulesRuntimeHash:scope.rules}),describeQueryContext(){report.nativeCalls++;assert.fail('No Native query permitted');}},
  deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('No Provider call permitted');}}};
try{
  let product=await createRosterDecisionWorkspaceRunV1(options),readiness=await product.readiness();
  assert.equal(readiness.workflowBlockers?.length,1,'typed blocker must be visible separately from a retained strategy');
  const blocked=readiness.workflowBlockers[0];
  assert.equal(blocked.owner,'engineering');assert.equal(blocked.verifiedCapabilityAbsence,false);
  assert.deepEqual(blocked.questions,[question]);assert.equal(blocked.sourceWorkId,'author');
  report.checks.push('real product readiness exposes original blocker, exact predicate, provenance and responsible owner');
  const before=copy(current);
  await assert.rejects(()=>product.advance(),e=>e.code==='ROSTER_DECISION_WORKFLOW_BLOCKED'&&e.workflowBlockers[0].sourceWorkId==='author');
  assert.deepEqual(current,before);assert.equal(report.nativeCalls+report.providerCalls,0);
  product=await createRosterDecisionWorkspaceRunV1(options);
  await assert.rejects(()=>product.advance(),e=>e.code==='ROSTER_DECISION_WORKFLOW_BLOCKED');
  assert.equal(report.nativeCalls+report.providerCalls,0);
  report.checks.push('normal and cold product advance stop before scheduling/queries, without rewriting source decision');
  const reviewState={...copy(current),work:[],evidence:[]};
  const mechanicallyReady={...readiness,mechanicalReady:true,mechanicalBlockers:[],activeWork:[],strategyQuestions:[]};
  const assignments=createRosterWorkflowReviewAssignmentsV1({state:reviewState,readiness:mechanicallyReady});
  const reviews=assignments.map(w=>({workId:w.id,resultRef:'injected-review',value:{checks:w.inputs.review.value.obligations.map(o=>({
    checkId:o.checkId,verdict:'supported',publicReason:'Explicit injected supported check',requiredData:[],requiredDecisions:[],evidenceRefs:[{id:'injected',artifactRef:'test-only'}]}))}}));
  const final=assessRosterWorkflowFinalReviewsV1({state:reviewState,readiness:mechanicallyReady,reviews});
  assert.equal(final.semanticIssues.length,0);assert.equal(final.readyForRelease,false);
  assert.equal(final.workflowBlockers.length,1);
  report.checks.push('a declared current blocker cannot be waived by otherwise supported review checks');
  current={...copy(before),draftRevision:1};
  product=await createRosterDecisionWorkspaceRunV1(options);
  assert.deepEqual((await product.readiness()).workflowBlockers,[]);
  report.checks.push('historical prior-revision blocker is not promoted to an unconditional current stop');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,...report}));
