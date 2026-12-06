// Reproduces the E4 mixed-fact/author defect at the same multi-domain seam
// that dropped D's candidate ownership. No Provider/Native execution.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterAssignedAuthorControlsV1} from '../packages/roster-strategist/roster-workflow-experiment-owner-v1.mjs';

const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=path.join(root,'build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3');
const originalBytes=await fs.readFile(path.join(source,'workflow.json')),original=JSON.parse(originalBytes);
const output=await fs.mkdtemp(path.join(root,'build/slice272-mixed-obligations-e5-'));
const artifacts=new Map();
const read=async ref=>artifacts.has(ref)?copy(artifacts.get(ref)):JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const summary=original.work.find(w=>w.resultRef==='5b277271567e7ae58d61769465e1e025f26a08ddb223cf82671804604d2bc84d');
const owner=original.work.find(w=>w.id===summary.experimentOwnerId);
const goal=original.work.find(w=>w.id===owner.experimentGoalId);
const nativeReturn=original.work.find(w=>w.resultRef==='6ad340ea6c09e62e73b23fb0c946e4b1b50fdecbad03d01fab52ded61cc3c11b');
const groupId='e5-mixed-resolution';
const issue={workId:'e5-injected-component-review',checkId:'resource_allocation:opportunity_cost',code:'requires_revision',
  publicReason:'工程反例：Native合法性需查清，同时已声明的候选取舍理由不足；两者不是一项责任。',
  dataQuestions:[{question:'作者所选候选是否满足实际Core槽位限制？',classification:'necessary_fact',publicReason:'必须读Native结果，不可猜测。',evidenceNumbers:[]},
    {question:'候选合法性查清后，为何保留或替换该单位更符合当前目标？',classification:'authored_choice',publicReason:'已有选择，但尚缺收益与代价论证。',evidenceNumbers:[]}]};
let state={...copy(original),work:[goal,owner,nativeReturn,summary].map(w=>copy(w)),events:[],reads:[],acceptanceGranted:false};
delete state.work[0].investigationHandoff;
Object.assign(state.work[0],{resolutionGroupId:groupId,draftRevision:state.draftRevision,reviewDomain:'component_choices'});
state.work[0].inputs.reviewIssues={source:'literal',value:[copy(issue)]};
const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get:read,
  put:async value=>{const ref=hash(value);artifacts.set(ref,copy(value));return ref;}};
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,
  fixture:{source,typedReturnRef:nativeReturn.resultRef,mixedReviewInjected:true,
    factOutcome:'actual_saved_Native_rejection_not_new_measurement',notFullProductionRecovery:true,originalReviewNotModified:true}};
let captures=[],stop=false;
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e5-mixed-offline',
  laboratory:{labDescriptor:()=>copy(owner.inputs.tools.value.laboratory)},
  builderPort:{evaluateRosterCandidate(){assert.fail('This is a responsibility handoff, not a new audit');}},
  createDraftContext(){assert.fail('No army/Plan mutation at this gate');},shouldStopReadQuery:()=>stop,
  deliberation:{deliberate:async request=>{captures.push(copy(request));stop=true;
    throw Object.assign(Error('E5_OFFLINE_CAPTURE_ONLY'),{dispatchOutcome:'not_dispatched'});}}});
try{
  const run=await make();await run.advance({concurrency:1});assert.equal(captures.length,1);
  const a=captures[0].promptNodes.find(n=>n.kind==='workflow_role_assignment');
  assert.equal(a.workId,groupId+':decision');
  const projected=a.inputs.reviewResolutionObligations?.value;
  assert.ok(projected,'mixed factual completion must deliver original author rationale obligations, not just fact summaries');
  assert.equal(projected.version,1);assert.equal(projected.groups.length,1);
  const row=projected.groups[0];assert.equal(row.goalId,goal.id);
  assert.deepEqual(row.reviewIssues,[issue]);
  assert.equal(row.authorDecisions[0].resolutionRequired,'author_rationale_revision');
  assert.equal(row.authorDecisions[0].classification,'authored_choice');
  assert.equal(row.necessaryFacts[0].question,issue.dataQuestions[0].question);
  assert.equal(projected.factsApprovedByProjection,false);assert.equal(projected.authorObligationsResolved,false);
  report.checks.push('实际多域产品请求同时保留原必要事实/作者理由职责/当前稿；结果摘要不能关闭作者义务');
  const input=captures[0].promptNodes.find(n=>n.kind==='resolved_inputs')?.inputs??a.inputs;
  const historic=copy(input);
  for(const value of Object.values(historic))if(value.source==='evidence')value.scopeUsage='historical_reference';
  const excluded=await projectRosterAssignedAuthorControlsV1({assignment:{role:a.role,inputs:historic},state,readArtifact:read});
  assert.equal(excluded.reviewResolutionObligations,undefined);
  const factRole=await projectRosterAssignedAuthorControlsV1({assignment:{role:'roster_workflow_fact_summary',inputs:input},state,readArtifact:read});
  assert.deepEqual(factRole,{});
  report.checks.push('历史引用不重新创建当前义务，事实汇总角色不获得策略职责');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),originalBytes);
await fs.writeFile(path.join(output,'requests.json'),JSON.stringify(captures,null,2)+'\n');
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,checks:report.checks,error:report.error}));
