// Actual reviewer rejected the tradeoff but supported the broad checks. That
// is a rejected review for its author, not an endless reviewer-format retry.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assessRosterComparisonPremisesV1} from '../packages/roster-strategist/roster-comparison-premises-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterWorkflowSavedSchemaRevalidationV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {assessRosterComparisonClosureV1} from '../packages/roster-strategist/roster-comparison-closure-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes);
const read=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=original.work.find(w=>w.id.endsWith(':purpose:v2:preflight:v1:strategic-scope:decision:closure-review:v1'));
const ref=work.operationState.correction.originalReplyRef,call=work.operationState.calls.find(c=>c.replyRef===ref);
const request=await read(call.requestRef),reply=await read(ref);
const contract=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.comparisonPremises.value;
const out=await fs.mkdtemp(root+'/build/slice272-premise-aggregate-handoff-c12-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const mapped=projectRosterStrategyRepairOutputV1({request,output:reply.output});assert.equal(mapped.errors.length,0);
  const assess=audit=>assessRosterComparisonPremisesV1({contract,audit,checks:mapped.output.checks});
  const assessment=assess(mapped.output.premiseAudit);
  assert.deepEqual(assessment.errors,[],'valid substantive rejection must return to author, not reviewer correction');
  assert.equal(assessment.accepted,false);assert.equal(assessment.tradeoff.verdict,'requires_revision');
  assert.equal(assessment.aggregateConflict,true);
  assert.deepEqual(assessment.tradeoff,mapped.output.premiseAudit.tradeoff);
  const bad=structuredClone(mapped.output.premiseAudit);bad.rows.pop();assert.ok(assess(bad).errors.some(e=>e.code==='comparison_premise_coverage'));
  const unsupported=structuredClone(mapped.output.premiseAudit);unsupported.tradeoff.retainedComponentQuotes=['not authored here'];
  assert.ok(assess(unsupported).errors.some(e=>e.code==='comparison_tradeoff_quote_not_authored'));
  const denied=structuredClone(mapped.output.premiseAudit);denied.rows[0].verdict='needs_evidence';
  assert.equal(assess(denied).accepted,false);assert.equal(assess(denied).rejectedPremises.length,1);
  report.checks.push('detail rejection dominates acceptance, exact reason retained; missing coverage and invented quotes still fail');
  const recovery=projectRosterWorkflowSavedSchemaRevalidationV1({state:original,work,reply,request});
  assert.ok(recovery);assert.equal(recovery.repairKind,'premise_aggregate_author_handoff');
  assert.equal(recovery.finalApprovalGranted,false);assert.equal(recovery.originalReplyRef,ref);
  for(const mutate of [w=>w.operationState.pending={requestRef:'pending'},w=>w.operationState.correction.errors.push({code:'other_error'})]){
    const changed=structuredClone(work);mutate(changed);assert.equal(projectRosterWorkflowSavedSchemaRevalidationV1({state:original,work:changed,reply,request}),null);
  }
  let state=structuredClone(original);const memory=new Map();
  for(const w of state.work){if(w.id!==work.id){if(!w.resultRef){w.status='superseded';w.inputRef??='controlled-not-dispatchable';}continue;}
    w.status='ready';w.failure=null;w.operationState.revalidateReplyRef=ref;}
  const store={load:async()=>structuredClone(state),save:async next=>{state=structuredClone(next);},
    get:async id=>memory.has(id)?structuredClone(memory.get(id)):read(id),
    put:async value=>{const id=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(id,structuredClone(value));return id;}};
  const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:request.sessionId,
    laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules}),
      restoreHypotheticalBranch:async()=>{},restoreFormationSelectionBranch:async()=>{},restoreProjectedScenarioBranch:async()=>{},restoreNativeActionBranch:async()=>{}},
    builderPort:{evaluateRosterCandidate:()=>{throw Error('NO_BUILDER_REQUERY');}},
    deliberation:{deliberate:async()=>{report.providerCalls++;throw Error('NO_PROVIDER_REPURCHASE');}}});
  await run.advance({concurrency:1});const after=state.work.find(w=>w.id===work.id);
  assert.equal(after.status,'evidence_ready');assert.equal(after.operationState.calls.length,work.operationState.calls.length);
  const result=await store.get(after.resultRef);assert.deepEqual(result.value.premiseAudit,mapped.output.premiseAudit);
  const scope=work.inputs.closureScope.value;
  const closure=await assessRosterComparisonClosureV1({state,cycle:{id:scope.cycleId,comparisonPurposeWorkId:scope.purposeWorkId,
    comparisonPurposeResultRef:scope.purposeResultRef},readArtifact:store.get});
  assert.equal(closure.accepted,false);assert.equal(closure.review.status,'evidence_ready');
  assert.deepEqual(closure.premises.errors,[]);assert.equal(closure.premises.tradeoff.verdict,'requires_revision');
  assert.equal(report.providerCalls,0);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.status='passed';report.checks.push('same product executor consumes original paid reply with unchanged rejection; closure remains rejected for author feedback, not approved');
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
