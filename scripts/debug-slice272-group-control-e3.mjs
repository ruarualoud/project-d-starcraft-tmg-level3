// Concrete C31 follow-through: a typed D author-candidate return survives the
// single-owner helper but is absent from a grouped author request. Exercise the
// actual Product Run + core + role input seam, not a second prompt builder.
// This is a focused, labelled scheduling fixture, NOT a recovered D production
// workflow or a new Native experiment. Original artifacts remain read-only.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const output=await fs.mkdtemp(path.join(root,'build/slice272-group-control-e3-'));
const originalBytes=await fs.readFile(path.join(source,'workflow.json'));
const original=JSON.parse(originalBytes),copy=structuredClone;
const artifacts=new Map();
const read=async ref=>artifacts.has(ref)?copy(artifacts.get(ref))
  :JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const summary=original.work.find(w=>w.resultRef==='5b277271567e7ae58d61769465e1e025f26a08ddb223cf82671804604d2bc84d');
const owner=original.work.find(w=>w.id===summary.experimentOwnerId);
const goal=original.work.find(w=>w.id===owner.experimentGoalId);
const sourceReturn=original.work.find(w=>w.resultRef==='6ad340ea6c09e62e73b23fb0c946e4b1b50fdecbad03d01fab52ded61cc3c11b');
const groupId='e3-injected-resolution-group';
// Prune unrelated scheduling, not source facts. The fixture retains original
// IDs/results/input links and the complete original evidence catalogue. Its
// event log starts empty: no historical Native branch is claimed rehydrated.
let state={...copy(original),work:[goal,owner,sourceReturn,summary].map(work=>copy(work)),events:[],reads:[],acceptanceGranted:false};
delete state.work[0].investigationHandoff;
state.work[0].resolutionGroupId=groupId;
state.work[0].draftRevision=state.draftRevision;
const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get:read,
  put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
const draft=await read(state.draftRef);
const descriptor=copy(owner.inputs.tools.value.laboratory);
let captures=[],stop=false;
const report={schema:'slice272_group_control_e3_debug_v1',status:'running',checks:[],steps:[],
  fixture:{kind:'focused_saved_source_scheduling_injection',sourceWorkflow:source,sourceWorkflowHash:hash(original),
    summaryRef:summary.resultRef,typedReturnRef:sourceReturn.resultRef,groupId,
    originalNativeResultsUnchanged:true,notProductionRecovery:true,notFullNativeRestore:true},
  providerCalls:0,nativeCalls:0,productionWrites:0};
const laboratory={labDescriptor:()=>copy(descriptor)};
const builderPort={evaluateRosterCandidate(){report.nativeCalls++;assert.fail('No candidate re-audit at this handoff boundary');}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,
  sessionId:'e3-offline-request-boundary',laboratory,builderPort,
  shouldStopReadQuery:()=>stop,
  deliberation:{deliberate:async request=>{
    captures.push(copy(request));stop=true;
    throw Object.assign(Error('E3_OFFLINE_REQUEST_CAPTURE_ONLY'),{dispatchOutcome:'not_dispatched'});
  }},createDraftContext(){assert.fail('A control handoff must not edit the draft');}});
const step=label=>report.steps.push({label,draftRef:state.draftRef,draftRevision:state.draftRevision,
  work:state.work.map(w=>({id:w.id,role:w.role,status:w.status,resultRef:w.resultRef??null})),
  acceptanceGranted:state.acceptanceGranted});
try{
  step('原D资料构成隔离汇合夹具；未执行原D');
  let run=await make();
  await run.advance({concurrency:1});
  step('同产品Run汇合后捕获实际作者请求；不调用Provider');
  assert.equal(captures.length,1);
  const request=captures[0],assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(assignment.role,'roster_workflow_strategy_decision');
  assert.equal(assignment.workId,groupId+':decision');
  const context=request.promptNodes.find(n=>n.kind==='resolved_inputs');
  const inputs=context?.inputs??assignment.inputs;
  assert.ok(inputs,'capture must identify actual product input node');
  const controls=inputs.authorCandidateRequests?.value;
  assert.equal(controls?.length,1,'group author must receive the original typed author-candidate return, not only its prose summary');
  assert.equal(controls[0].kind,'author_candidate_input_return');
  assert.equal(controls[0].nativeRetryAuthorized,false);
  assert.equal(controls[0].failure.error.code,'ROSTER_BUDGET_BRANCH_BASELINE_NOT_RULES_LEGAL');
  assert.deepEqual(controls[0].failure.error,(await read(sourceReturn.resultRef)).value.coordination.failure.error);
  // The later E2 owner-authority projection labels old method instructions as
  // history. Its independent concrete-source gate covers that projection;
  // the already-passed E3 routing/cold-restore command was not rerun for it.
  assert.deepEqual(inputs.wholeDraft.value.candidateInput,draft.candidateInput);
  assert.deepEqual(inputs.wholeDraft.value.plan,draft.plan);
  assert.equal(state.draftRef,original.draftRef);
  assert.equal(state.acceptanceGranted,false);
  report.checks.push('实际联合作者收到原typed回交＋当前完整军表/Plan；没有将摘要当Native成功');
  // No second model request, no rerun of the captured attempt. Reconstruct the
  // real Run on the persisted isolated state and stop before any dispatch.
  const before=copy(state),count=captures.length;
  run=await make();await run.advance({concurrency:1});
  assert.equal(captures.length,count);
  assert.equal(state.work.filter(w=>w.id===groupId+':decision').length,1);
  assert.equal(state.draftRef,before.draftRef);
  assert.equal(state.acceptanceGranted,false);
  assert.deepEqual(await read(sourceReturn.resultRef),JSON.parse(await fs.readFile(path.join(source,'artifacts',sourceReturn.resultRef+'.json'),'utf8')));
  step('冷重建同一产品Run：不重复作者、不重放Native、不丢原件');
  report.checks.push('产品冷重建保持单一作者/原草案/原typed记录；没有副作用或审批');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),originalBytes);
report.capturedRequests=captures.length;
report.captureSummary=captures.map(request=>({contextHash:request.contextHash,
  nodes:request.promptNodes.map(n=>({kind:n.kind,keys:Object.keys(n)}))}));
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,checks:report.checks,error:report.error,capturedRequests:captures.length}));
