// Actual fresh B: strategic owner asks a fact role to choose a different army.
// Inject explicit author choices at that same seam; never edit production data.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {rosterDecisionInvestigationErrorV1,projectRosterWorkflowFactInquiryV1} from '../packages/roster-strategist/roster-workflow-fact-inquiry-v1.mjs';
import {compileRosterWorkflowExperimentV1,createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {prepareRosterWorkflowMethodCompilationV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {rosterOrderRepairContextV1} from '../packages/roster-strategist/roster-source-review-repair-handoff-v1.mjs';
const root=process.argv[2],bytes=await fs.readFile(path.join(root,'workflow.json')),state=JSON.parse(bytes);
const load=ref=>fs.readFile(path.join(root,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const owner=state.work.find(w=>w.id===state.events.at(-1).workId);
const paid=await load(owner.operationState.calls.at(-1).replyRef),decision=paid.output.decisions[0];
const candidateWork=state.work.find(w=>w.resultRef==='db22c0ea6c2a6f9a26fa8bfccba73fd722c96ab16910a0a80a84cfe1c86846f8');
const source=state.evidence.find(e=>e.id==='tool:'+candidateWork.id),number=state.evidence.indexOf(source)+1;
const sourceBody=await load(source.artifactRef),candidate=sourceBody.request.candidateInput;
const method=state.work.filter(w=>w.role==='roster_workflow_experiment_planner').at(-1);
const orders=(await load(method.resultRef)).value.workOrders,order=structuredClone(orders[0]);
const query={operation:'builder_audit',baseEvidenceNumber:number,unitsToUpsert:[],unitIdsToRemove:[],tacticalCardEdits:{add:[],remove:[]}};
const report={sourceEvent:state.events.at(-1).sequence,sourceReplyRef:owner.operationState.calls.at(-1).replyRef,
  providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
const failedFrom=process.argv.indexOf('--failed-from');
const selected=failedFrom<0?null:new Set(JSON.parse(await fs.readFile(process.argv[failedFrom+1],'utf8')).checks.filter(c=>!c.pass).map(c=>c.name));
async function check(name,fn){if(selected&&!selected.has(name))return;try{await fn();report.checks.push({name,pass:true});}catch(e){report.checks.push({name,pass:false,message:e.message,code:e.code});}}
await check('actual_vague_candidate_audit_returns_to_author',()=>{
  assert.equal(rosterDecisionInvestigationErrorV1(decision,{requiredCandidateQueryVersion:1})?.code,
    'candidate_audit_requires_author_selection');
  assert.equal(rosterDecisionInvestigationErrorV1(decision),null,'Old paid contract remains readable');
});
await check('candidate_authority_is_preserved_in_fact_input',async()=>{
  const selected=structuredClone(decision);selected.nextInvestigation.candidateQuery=query;
  selected.evidenceNumbers=[...new Set([...selected.evidenceNumbers,number])];
  assert.equal(rosterDecisionInvestigationErrorV1(selected,{requiredCandidateQueryVersion:1}),null);
  const owned={id:'offline-owned-method',role:'roster_workflow_experiment_planner',bindings:state.scope,
    inputs:{decision:{source:'literal',value:{decisions:[selected]}}}};
  const inquiry=await projectRosterWorkflowFactInquiryV1({work:owned,state,readArtifact:load});
  assert.deepEqual(inquiry.builderCandidateAuthority.value.query,query);
  const context=await prepareRosterWorkflowMethodCompilationV1({work:owned,state:{...state,work:[...state.work,owned]},
    result:{value:{workOrders:[]}},readArtifact:load});
  assert.deepEqual(context.builderCandidateAuthority.query,query);
  assert.deepEqual(rosterOrderRepairContextV1(owned).decision,owned.inputs.decision);
});
await check('fact_method_cannot_replace_author_candidate',()=>{
  assert.throws(()=>compileRosterWorkflowExperimentV1({order,scope:state.scope,namespace:'offline-owner-boundary',
    evidenceDirectory:state.evidence,builderCandidateAuthority:{version:1,query}}),
    /BUILDER_CANDIDATE_AUTHOR_OWNERSHIP/);
});
await check('selected_saved_candidate_reaches_builder_unchanged',async()=>{
  const clean=structuredClone(order);clean.steps=[{...clean.steps.find(s=>s.operation==='builder_audit'),
    argumentsJson:'{}',bindings:[]}];clean.completionStepId=clean.steps[0].stepId;
  const job=compileRosterWorkflowExperimentV1({order:clean,scope:state.scope,namespace:'offline-owner-selected',
    evidenceDirectory:state.evidence,builderCandidateAuthority:{version:1,query}})[0];
  const sourceInput=job.inputs.binding0;assert.equal(sourceInput.source,'evidence');assert.equal(sourceInput.id,source.id);
  assert.equal(sourceInput.pointer,'/request/candidateInput');
  assert.deepEqual(compileRosterWorkflowExperimentV1({order:clean,scope:state.scope,namespace:'offline-owner-selected',
    evidenceDirectory:state.evidence,builderCandidateAuthority:{version:1,query},retainedWork:[job]})[0],job);
  let captured;
  const executor=createRosterWorkflowLaboratoryExecutorV1({laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source})},
    store:{load:async()=>state,get:load,put:async()=> 'offline-artifact'},builderPort:{evaluateRosterCandidate:input=>{captured=structuredClone(input);throw Object.assign(Error('OFFLINE_BUILDER_CAPTURE'),{code:'OFFLINE_BUILDER_CAPTURE'});}},
    getCandidateInput:()=>{throw Error('Must not fall back to empty draft');}});
  const inputs={request:job.inputs.request,binding0:{source:'evidence',value:candidate,evidenceId:source.id,status:'read',validity:'current'}};
  const result=await executor.execute({workId:job.id,scope:state.scope,inputs},{operationState:{},checkpointOperation:async()=>{}});
  assert.deepEqual(result.value.request.candidateInput,candidate);
  assert.ok(result.value.queryReuse||result.value.code==='OFFLINE_BUILDER_CAPTURE');
  if(!result.value.queryReuse)assert.deepEqual(captured,candidate);
  assert.equal(result.value.request.candidateInput.tacticalCardRecordKeys.length,3);
  assert.equal(result.value.request.candidateInput.units.length,7);assert.deepEqual(await fs.readFile(path.join(root,'workflow.json')),bytes);
});
report.status=report.checks.every(c=>c.pass)?'passed':'failed';
const out=await fs.mkdtemp(path.resolve('build/slice272-builder-owner-c12-'));
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
