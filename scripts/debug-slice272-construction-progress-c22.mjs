// Actual C1920: decided_here closed the question ledger without completing
// construction or selecting a next operation. Real role/core; transport injected.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {rosterStrategyProgressContractV1,rosterStrategyProgressErrorsV1,
  projectRosterStrategyProgressReconsiderationV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const out=await fs.mkdtemp(root+'build/slice272-construction-progress-c22-');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),source=JSON.parse(bytes),copy=structuredClone;
const disk=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const report={checks:[],providerCalls:0,nativeCalls:0,productionWrites:0,transportInjected:true};
try{
  const original=source.work.find(w=>w.id==='product:complete:r6:requirements-v2:3640da40e6b93688');
  const result=await disk(original.resultRef),decision=result.value.decisions[0];
  const call=original.operationState.calls.at(-1),request=await disk(call.requestRef);
  const wire=projectRosterAuthorCommandV1({request,output:(await disk(call.replyRef)).output});
  assert.deepEqual(wire.errors,[]);
  const inputs=request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
  const assignment={role:original.role,inputs},contract=rosterStrategyProgressContractV1(assignment);
  const code='construction_required_work_has_no_next_step';
  assert.ok(rosterStrategyProgressErrorsV1({contract,decision}).some(e=>e.code===code),
    'actual decided_here retain1920 escapes deterministic construction responsibility');
  assert.equal(contract.constructionRequirement.budget.shortfall,80);
  assert.deepEqual(rosterStrategyProgressErrorsV1({contract:request.promptNodes.find(n=>n.kind==='strategy_progress_contract'),decision}),[],
    'historical delivered contract must not be rewritten');
  const unrelated=copy(assignment);delete unrelated.inputs.completionObligations;
  assert.deepEqual(rosterStrategyProgressErrorsV1({contract:rosterStrategyProgressContractV1(unrelated),decision}),[]);
  const fixed=copy(assignment);fixed.inputs.wholeDraft.value.mode='preset_immutable';
  fixed.inputs.wholeDraft.value.rosterEditAuthority='fixed_roster_no_edits';
  assert.deepEqual(rosterStrategyProgressErrorsV1({contract:rosterStrategyProgressContractV1(fixed),decision}),[]);
  const full=copy(assignment);full.inputs.completionObligations.value.mechanicalBlockers=[];
  assert.deepEqual(rosterStrategyProgressErrorsV1({contract:rosterStrategyProgressContractV1(full),decision}),[],
    'gas-only remainder must not create a forced-spending action');
  assert.deepEqual(rosterStrategyProgressErrorsV1({contract,decision:{...decision,disposition:'revise',
    mutation:{unitsToUpsert:[{fixture:true}]},strategicChanges:[{intentPath:'/candidateInput',reason:'injected partial redesign'}]}}),[]);
  const blocked=copy(decision);blocked.dataQuestions[1].classification='necessary_fact';
  blocked.workflowBlocker={kind:'external_input_required',questionNumbers:[2],
    explanation:'Injected missing externally supplied construction constraint',evidenceNumbers:[]};
  assert.deepEqual(rosterStrategyProgressErrorsV1({contract,decision:blocked}),[]);
  report.checks.push('actual mislabeled completion rejected; historical contract, local work, fixed roster, gas-only remainder and explicit next actions preserved');
  let state=copy(source);const memory=new Map(),requests=[];
  const store={load:async()=>copy(state),save:async s=>{state=copy(s);},get:async ref=>memory.has(ref)?copy(memory.get(ref)):disk(ref),
    put:async v=>{const ref=hash(v);memory.set(ref,copy(v));return ref;}};
  const work=state.work.find(w=>w.id===original.id);work.status='ready';work.failure=null;
  delete work.resultRef;delete work.draftOutcomeRef;work.operationState={version:1,turn:0,reads:[],calls:[],correction:null,consecutiveCorrections:0,pending:null};
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:source.id??request.sessionId,
    deliberation:{deliberate:async q=>{requests.push(q);
      const output=copy(wire.output);
      return {output,
        receipt:{fixture:true,contextHash:q.contextHash,roundKind:q.roundKind,sessionId:q.sessionId,
          roundIndex:q.roundIndex,outputHash:hash(output)}};}}});
  const core=await createRosterDecisionWorkflowV1({store,execute:(a,c)=>execute({...a,inputs:copy(inputs)},c)});
  await core.dispatch({type:'run_ready',workIds:[work.id],concurrency:1});
  const after=state.work.find(w=>w.id===work.id);
  assert.ok(after.operationState.correction?.errors.some(e=>e.code===code),
    JSON.stringify({status:after.status,failure:after.failure,correction:after.operationState.correction}));
  assert.equal(after.status,'needs_model_choice');assert.equal(state.draftRef,source.draftRef);
  assert.ok(requests[0].promptNodes.some(n=>n.kind==='strategy_progress_contract'&&n.constructionRequirement));
  report.checks.push('real role executor returns model-owned retain to existing bounded correction; no draft mutation, query or release');
  const next=await projectRosterStrategyProgressReconsiderationV1({state:source,readArtifact:disk});
  assert.equal(next?.reconsidersDecisionOf,original.id);
  const recovery=copy(source);recovery.work.push({...copy(next),status:'ready'});
  assert.equal(await projectRosterStrategyProgressReconsiderationV1({state:recovery,readArtifact:disk}),null);
  const recoveryStore={...store,load:async()=>copy(source),save:async s=>{state=copy(s);}};
  const recoveryCore=await createRosterDecisionWorkflowV1({store:recoveryStore,execute:async()=>{throw Error('NO_MODEL');}});
  await recoveryCore.dispatch({type:'enqueue',work:[next]});
  assert.equal(state.work.find(w=>w.id===original.id).draftOutcomeRef,original.draftOutcomeRef);
  assert.ok(state.work.some(w=>w.id===next.id));
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('one source-derived product reconsideration enqueues through real core; original reply/outcome and production state unchanged');
  report.status='passed';report.recoveryId=next.id;report.sourceReply=call.replyRef;
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
