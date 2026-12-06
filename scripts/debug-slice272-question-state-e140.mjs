import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterStrategyProgressErrorsV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e139-current.json'));
const source=nav.workflowDirectory,original=await fs.readFile(source+'/workflow.json');
const byteHash=v=>createHash('sha256').update(v).digest('hex'),originalHash=byteHash(original);
const out=await fs.mkdtemp(root+'build/slice272-question-state-e140-');
const report={checks:[],providerCalls:0,injectedReplies:0,nativeCalls:0,originalWrites:0,
 fixture:'Original D read-only. Same Product Run and saved real sources. Explicit offline conditional-decision injection is NOT model evidence or accepted strategy.'};
let state=JSON.parse(original),memory=new Map(),stop=false,captured=null,mode='capture',chosen=null;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async s=>{state=copy(s)},get,
 put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e140-question-state',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);if(mode==='capture')stop=true;},onReply:()=>{stop=true;},
 deliberation:{deliberate:async request=>{
   assert.equal(mode,'inject-once');assert.equal(++report.injectedReplies,1);
   return {output:copy(chosen),receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
     contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(chosen)}};
 }}});
const mark=async name=>{report.checks.push(name);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
 await fs.writeFile(out+'/checkpoint.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured,chosen,report})));
 console.log(name);};
const assignmentOf=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const states=[
 ['unresolved_fact','required_for_current_decision','necessary_fact'],
 ['unresolved_fact','conditional_future','future_condition'],
 ['unresolved_fact','optional_investigation','optional_probe'],
 ['answered_from_sources','answer_available','answered_fact'],
 ['author_choice','choice_still_required','author_decision'],
 ['author_choice','already_declared_in_plan','authored_choice'],
 ['author_choice','chosen_now','decided_here']];
const convert=output=>{const value=copy(output);for(const patch of value.questionUpdates){
 const [knowledge,decisionRole]=states.find(s=>s[2]===patch.classification);delete patch.classification;
 patch.questionState={knowledge,decisionRole};}return value;};
try{
 const before=copy(state.work.find(w=>w.id===nav.taskId)),saved=await get(nav.lastLive.requestRef),paid=await get(nav.lastLive.replyRef);
 let run=await make();
 await run.resumeRoleCorrection({workId:nav.taskId,reason:'E140 isolated two-axis interface reproduction; no real Provider or original mutation.'});
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 assert.ok(captured,'Actual product author request absent');
 assert.equal(captured.strategyRepairState.questionStateVersion,1,'The product still asks a single classification to encode knowledge and current decision dependency');
 assert.equal(captured.responseFormat.outputContractRef.version,'1.10.0');
 assert.deepEqual(assignmentOf(captured).inputs.wholeDraft,assignmentOf(saved).inputs.wholeDraft);
 assert.deepEqual(captured.promptNodes.find(n=>n.kind==='authoritative_decision_facts'),saved.promptNodes.find(n=>n.kind==='authoritative_decision_facts'));
 assert.deepEqual(captured.strategyRepairState.originalResponseFormat,saved.strategyRepairState.originalResponseFormat);
 assert.deepEqual(state.work.find(w=>w.id===nav.taskId).operationState.calls,before.operationState.calls);
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('same-product-two-axis-command-keeps-current-plan-facts-and-original-ledger-contract');
 const wire=convert(paid.output),pending=wire.questionUpdates.find(p=>p.questionNumber===5);
 for(const [knowledge,decisionRole,expected]of states){
   const input=copy(wire);input.questionUpdates.find(p=>p.questionNumber===5).questionState={knowledge,decisionRole};
   const mapped=projectRosterAuthorCommandV1({request:captured,output:input});assert.deepEqual(mapped.errors,[]);
   assert.equal(mapped.output.decisions[0].dataQuestions[4].classification,expected);
   assert.equal(mapped.output.decisions[0].dataQuestions[4].question,before.operationState.correction.errors[0].questions[0]);
   assert.ok(mapped.projection.some(p=>p.rule==='model_authored_question_state_v1'&&p.value===expected));
 }
 for(const questionState of [{knowledge:'unresolved_fact',decisionRole:'answer_available'},
  {knowledge:'answered_from_sources',decisionRole:'required_for_current_decision'},
  {knowledge:'invented',decisionRole:'conditional_future'}]){
   const invalid=copy(wire);invalid.questionUpdates.find(p=>p.questionNumber===5).questionState=questionState;
   assert.ok(projectRosterAuthorCommandV1({request:captured,output:invalid}).errors.length);
 }
 const oldReplay=projectRosterAuthorCommandV1({request:saved,output:paid.output});assert.deepEqual(oldReplay.errors,[]);
 assert.equal(oldReplay.output.decisions[0].dataQuestions[4].classification,'necessary_fact');
 const required=projectRosterAuthorCommandV1({request:captured,output:wire});assert.deepEqual(required.errors,[]);
 assert.ok(rosterStrategyProgressErrorsV1({contract:captured.promptNodes.find(n=>n.kind==='strategy_progress_contract'),decision:required.output.decisions[0]})
  .some(e=>e.code==='strategy_required_work_has_no_next_step'));
 await mark('all-seven-explicit-state-pairs-invalid-cross-pairs-old-paid-replay-and-required-fact-gate');
 chosen=copy(wire);const p=chosen.questionUpdates.find(p=>p.questionNumber===5);
 p.questionState={knowledge:'unresolved_fact',decisionRole:'conditional_future'};
 p.publicReason='工程注入的控制分支：联合到达仍未证。当前Plan的条件目标不声称实际未来控制或VP；保留原问题及2304的失败触发条件，不能把这次注入当真实策略判断或通过事实。';
 chosen.publicReason='OFFLINE INJECTION: verify separate unresolved knowledge and conditional intent; not an actual model decision or strategy proof.';
 chosen.decision.publicReason=chosen.publicReason;
 mode='inject-once';stop=false;captured=null;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 const work=state.work.find(w=>w.id===nav.taskId);
 assert.equal(work.status,'evidence_ready',JSON.stringify({status:work.status,failure:work.failure,correction:work.operationState.correction}));
 const result=await get(work.resultRef),decision=result.value.decisions[0];
 assert.equal(decision.dataQuestions.length,oldReplay.output.decisions[0].dataQuestions.length);
 assert.equal(decision.dataQuestions[4].classification,'future_condition');
 assert.deepEqual(decision.dataQuestions.map(q=>q.question),oldReplay.output.decisions[0].dataQuestions.map(q=>q.question));
 assert.equal(state.draftRef,JSON.parse(original).draftRef);
 assert.equal(state.acceptanceGranted,false);
 assert.ok(work.draftOutcomeRef,'Same-product parent did not record the retain outcome');
 const outcome=await get(work.draftOutcomeRef);
 assert.equal(outcome.status,'retain');assert.equal(outcome.applied,false);
 assert.equal(outcome.acceptanceGranted,false);
 assert.equal(outcome.decision.dataQuestions[4].classification,'future_condition');
 const readiness=await run.readiness();
 assert.equal(readiness.acceptanceGranted,false);
 assert.ok(readiness.requiredSemanticReviews.some(domain=>(domain.id??domain)==='map_and_arrival'));
 await fs.writeFile(out+'/parent-handoff.json',JSON.stringify({outcome,readiness},null,2));
 await mark('same-product-explicit-conditional-decision-retains-unknown-original-question-and-plan-without-release');
 const cold=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint.json.gz')));state=cold.state;memory=new Map(cold.memory);
 mode='capture';stop=true;captured=null;run=await make();await run.advance({concurrency:1});
 const cw=state.work.find(w=>w.id===nav.taskId),cr=await get(cw.resultRef);
 assert.equal(cr.value.decisions[0].dataQuestions[4].classification,'future_condition');
 assert.equal(cw.operationState.calls.length,before.operationState.calls.length+1);
 assert.equal(state.draftRef,JSON.parse(original).draftRef);
 assert.equal(state.acceptanceGranted,false);
 assert.deepEqual(await get(cw.draftOutcomeRef),outcome);
 assert.deepEqual((await run.readiness()).requiredSemanticReviews,readiness.requiredSemanticReviews);
 assert.equal(byteHash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.providerCalls,0);assert.equal(report.injectedReplies,1);
 await mark('cold-product-return-preserves-unresolved-conditional-question-prior-calls-and-original-D');report.pass=true;
}catch(error){await fs.writeFile(out+'/failure-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured,chosen,report})));
 report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
