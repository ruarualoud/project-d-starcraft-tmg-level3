// Actual C: a root-selected delta removes old candidate IDs from an empty
// formal baseline. Fact-method repairs cannot change that author-owned delta.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {createRosterWorkflowToolReturnWorkV1} from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
import {projectRosterWorkflowToolRepairV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),source=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-builder-author-return-c13-');
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const read=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
try{
  const failed=source.work.filter(w=>w.role==='roster_workflow_tool'&&w.status==='needs_model_choice');
  const leaf=failed.at(-1),failure=(await read(leaf.resultRef)).value;
  assert.equal(failure.code,'ROSTER_WORKFLOW_CANDIDATE_UNIT_NOT_FOUND');
  assert.equal(leaf.repairGeneration,3);
  const make=(work,state=source,value=failure)=>createRosterWorkflowToolReturnWorkV1({state,work,failure:value,
    queryRepair:projectRosterWorkflowToolRepairV1(value),toolDescriptor:{},sourceInputs:{}});
  const job=make(leaf);
  assert.ok(job?.inputs.orderFailureReturn,'author-owned candidate failure must return control, not remain stranded at repair limit');
  assert.equal(job.repairGeneration,3,'control return does not grant another retry');
  assert.equal(job.inputs.orderFailureReturn.value.failure.error.queryRepair.failureClass,'author_candidate_input_invalid');
  assert.equal(make(leaf,{...source,work:[...source.work,job]}),null);
  const first=failed[0],fresh={...source,work:source.work.filter(w=>!w.id.startsWith(first.id+':'))};
  assert.ok(make(first,fresh).inputs.orderFailureReturn,'first failure must return without three wasted repairs');
  const ordinary=structuredClone(first);delete ordinary.inputs.request.value.builderCandidateAuthority;
  assert.ok(make(ordinary,{...fresh,work:fresh.work.map(w=>w.id===ordinary.id?ordinary:w)}).inputs.task,
    'ordinary method-owned delta retains its existing input repair');
  assert.equal(make(leaf,source,{...failure,executed:true}),null,'unknown/executed action cannot gain this return');
  const mismatched=structuredClone(leaf);mismatched.inputs.request.value.builderCandidateAuthority.query.unitIdsToRemove=[];
  assert.equal(make(mismatched),null,'different authored query cannot inherit this failure');
  report.checks.push('actual exhausted and fresh author-owned errors route once; no extra retry; unrelated/executed/mismatched failures excluded');

  let state=structuredClone(source);const artifacts=new Map();
  const store={load:async()=>structuredClone(state),save:async next=>{state=structuredClone(next);},
    get:async ref=>artifacts.has(ref)?structuredClone(artifacts.get(ref)):read(ref),
    put:async value=>{const ref=hash(value);artifacts.set(ref,structuredClone(value));return ref;}};
  const run=await createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'actual-builder-author-return',
    laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules}),
      restoreHypotheticalBranch:async()=>{},restoreFormationSelectionBranch:async()=>{},restoreProjectedScenarioBranch:async()=>{},restoreNativeActionBranch:async()=>{}},
    builderPort:{evaluateRosterCandidate:()=>{report.nativeCalls++;throw Error('NO_NATIVE_REPLAY');}},
    deliberation:{deliberate:async()=>{report.providerCalls++;throw Error('NO_PROVIDER_DURING_CONTROL_RETURN');}}});
  await run.advance({concurrency:1});
  const after=await run.inspect();
  for(const old of failed){const current=after.work.find(w=>w.id===old.id);
    assert.equal(current.status,'returned_to_owner');assert.equal(current.resultRef,old.resultRef);
    assert.equal(current.attempt,old.attempt);assert.ok(current.branchReturnRef);}
  const returned=after.work.find(w=>w.id===job.id);
  assert.equal(returned.status,'evidence_ready');
  const result=await store.get(returned.resultRef);
  assert.equal(result.value.experimentConclusion.status,'strategy_required');
  assert.equal(result.value.coordination.nativeRetryAuthorized,false);
  assert.equal(result.value.coordination.hostAuthoredPlanValues,false);
  assert.deepEqual(after.scope,source.scope);assert.equal(after.draftRef,source.draftRef);
  assert.ok(after.events.some(e=>e.type==='experiment_branch_returned'));
  report.checks.push('real product Run advances exact C snapshot without Provider/Native; entire failed chain returned with sources, draft and counters unchanged');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  assert.equal(report.providerCalls,0);assert.equal(report.nativeCalls,0);
  report.status='passed';report.returnedWorkId=job.id;report.event=after.events.at(-1)?.sequence;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
