import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import * as choices from '../packages/roster-strategist/roster-workflow-tool-choice-v1.mjs';
import {projectRosterWorkflowReturnedMethodFactsV1} from '../packages/roster-strategist/roster-workflow-tool-return-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0');
const bytes=await fs.readFile(path.join(base,'workflow.json'),'utf8'),original=JSON.parse(bytes);
const read=ref=>fs.readFile(path.join(base,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const pending=original.work.find(w=>w.id.endsWith(':s-low-apply'));
const chooser=original.work.find(w=>w.choiceOf===pending.id);
const out=await fs.mkdtemp(path.join(root,'build/slice272-empty-choice-return-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
let state=structuredClone(original),executions=0;const artifacts=new Map();
const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},
  get:async ref=>artifacts.has(ref)?structuredClone(artifacts.get(ref)):read(ref),
  put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');artifacts.set(ref,structuredClone(value));return ref;}};
try{
  const workflow=await createRosterDecisionWorkflowV1({store,execute:async()=>{executions++;throw Error('No dispatch allowed');}});
  const returned=await workflow.dispatch({type:'return_empty_formation_branch',workId:pending.id});
  assert.equal(returned.returned,true,'A zero-option static source must return the method without purchasing a model citation');
  const saved=await store.get(returned.reportRef);
  assert.equal(saved.kind,'tool_branch_return_not_native_success');assert.equal(saved.originalModelWorkId,null);
  assert.equal(saved.controlSource.kind,'empty_static_formation_options');assert.equal(saved.controlSource.optionCount,0);
  assert.equal(saved.controlSource.noLegalFormationProven,false);assert.equal(saved.conclusion.status,'blocked');
  assert.equal(saved.planApproved,false);assert.equal(saved.nativeActionSucceeded,false);
  const after=await workflow.inspect(),retired=after.work.find(w=>w.id===chooser.id);
  assert.equal(retired.status,'returned_to_owner');assert.deepEqual(retired.operationState,chooser.operationState);
  assert.deepEqual(retired.failure,chooser.failure);assert.equal(retired.resultRef,chooser.resultRef);
  assert.equal(after.work.find(w=>w.id===pending.id).resultRef,pending.resultRef);
  assert.equal(after.draftRef,original.draftRef);assert.equal(after.acceptanceGranted,false);
  assert.equal((await workflow.dispatch({type:'return_empty_formation_branch',workId:pending.id})).alreadyReturned,true);
  const reportId=`branch-return:${returned.ownerWorkId}:${returned.orderIndex}`;
  await workflow.dispatch({type:'publish_evidence',id:reportId,kind:'proposal',title:'Test control report',bindings:pending.bindings,value:saved,conditions:['not Native success']});
  const facts=await projectRosterWorkflowReturnedMethodFactsV1({state:await workflow.inspect(),readArtifact:store.get,
    assignment:{inputs:{returnScope:{source:'literal',value:{completeReportEvidenceId:reportId}}}}});
  const solve=facts.methods[0].steps.find(s=>s.stepId==='s-low-solve');
  assert.ok(solve.actualResultRef);assert.equal(solve.status,'evidence_ready');assert.equal(solve.resolvedThroughRecordedSuccess,false);
  report.checks.push('actual A zero-option branch returns via product command; old invalid replies/unknowns retained, solver fact delivered, no selection/replay/Plan approval; repeat command is idempotent');
  const proof=await choices.projectRosterEmptyFormationChoiceV1({state:original,workId:pending.id,readArtifact:read});
  assert.equal(proof.optionCount,0);
  const source=original.work.find(w=>w.id===proof.sourceWorkId),raw=await read(source.resultRef);
  for(const kind of ['nonempty','unknown','wrongParent','stale','pending','unregistered']){
    const copy=structuredClone(original),modified=structuredClone(raw);
    if(kind==='nonempty'){modified.value.receipt.queryReceipt.result.optionCount=1;modified.value.receipt.queryReceipt.result.formationOptions=[{testOnly:true}];}
    if(kind==='unknown')modified.value.receipt.resultStatus='unknown';
    if(kind==='wrongParent')modified.value.receipt.baseStateHash='different-parent';
    if(kind==='stale')copy.work.find(w=>w.id===source.id).bindings.rules='different-rules';
    if(kind==='pending')copy.work.find(w=>w.id===chooser.id).operationState.pending={requestRef:'in-flight'};
    if(kind==='unregistered')copy.evidence=copy.evidence.filter(e=>e.id!==`tool:${source.id}`);
    const probe=await choices.projectRosterEmptyFormationChoiceV1({state:copy,workId:pending.id,
      readArtifact:async ref=>ref===source.resultRef?modified:read(ref)});
    assert.equal(probe,null,kind);
  }
  assert.equal(executions,0);assert.equal(await fs.readFile(path.join(base,'workflow.json'),'utf8'),bytes);
  report.checks.push('nonempty/unknown/stale/wrong-parent/unregistered sources and in-flight chooser cannot be auto-returned; original source checkpoint unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
