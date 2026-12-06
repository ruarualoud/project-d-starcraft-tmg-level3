import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectRosterWorkflowQuestionRouteV1} from '../packages/roster-strategist/roster-workflow-question-routing-v1.mjs';
import {prepareRosterSourceReviewRequestV1} from '../packages/roster-strategist/roster-source-review-presentation-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),nav=JSON.parse(await fs.readFile(root+'/build/e123-live-current.json')),source=nav.workflowDirectory;
const resumeDir=process.argv[2],out=resumeDir??await fs.mkdtemp(root+'/build/slice272-role-authority-e124-');
const report=resumeDir?JSON.parse(await fs.readFile(out+'/result.json')):{checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,injectedFixtures:true};
if(resumeDir){report.previousErrors=[...(report.previousErrors??[]),report.error];delete report.error;delete report.stack;delete report.pass;}
const original=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const originalBytes=await fs.readFile(source+'/workflow.json'),originalHash=hash(originalBytes.toString());
let state=JSON.parse(originalBytes);state.events=state.events.filter(e=>e.type==='dispatch');
let memory=new Map(),stop=false,captured=null;
if(resumeDir){const c=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint.json.gz')));state=c.state;memory=new Map(c.memory);}
const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):original(ref),put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const save=async()=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));await fs.writeFile(out+'/checkpoint.json.gz',gzipSync(JSON.stringify({state,memory:[...memory]})));};
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e124-role-authority-isolated',laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},shouldStopReadQuery:()=>stop,onRequest:r=>{captured=structuredClone(r);stop=true;},deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('No real or injected Provider response is needed for the control handoff');}}});
const q='四支Marine在指定第二回合检查点是否同时控制marker1和3？';
const extra='今后每一回合在任意敌方反制下是否始终控制全部目标并获胜？';
const inquiry={schema:'roster_factual_inquiry_question_v1',necessaryQuestions:[q],authorizationScope:'explicit_selected_predicates',authorization:{expectedNewObservation:q,stopWhen:'Return a bounded round-two result, including unknown.'}};
const review={checks:[{checkId:'claim:2',verdict:'needs_evidence',publicReason:'工程异常注入：审核扩大成全未来证明',dataQuestions:[{question:extra,classification:'necessary_fact',publicReason:'工程注入',evidenceNumbers:[]}]}]};
const inputs={question:{source:'literal',value:inquiry},sourceReview:{source:'literal',value:review}};
try{
 if(!report.checks.includes('new-reviewer-question-is-not-authority-existing-authorized-predicate-and-source-correction-preserved')){
 const route=projectRosterWorkflowQuestionRouteV1(inputs);
 assert.equal(route.kind,'review_scope_return','Reviewer-created question still automatically authorizes factual investigation');
 assert.deepEqual(route.unassignedQuestions.map(x=>x.question),[extra]);
 const scoped=structuredClone(inputs);scoped.sourceReview.value.checks[0].dataQuestions[0].question=q;
 assert.equal(projectRosterWorkflowQuestionRouteV1(scoped).kind,'fact_query');
 const missingScope=structuredClone(inputs);delete missingScope.question;
 assert.equal(projectRosterWorkflowQuestionRouteV1(missingScope).kind,'review_scope_return');
 const corrected=structuredClone(inputs);corrected.sourceReview.value.checks[0].dataQuestions=[];
 assert.equal(projectRosterWorkflowQuestionRouteV1(corrected).kind,'source_correction');
 await mark('new-reviewer-question-is-not-authority-existing-authorized-predicate-and-source-correction-preserved');
 }
 if(!report.checks.includes('atomic-source-judge-cannot-author-another-investigation')){
 const old=await original('eb68d073c0fc6f15edb6226413f7d6a11a4cdea54d2461c0cd86a7f284f0242f');
 const focused=prepareRosterSourceReviewRequestV1(old);
 assert.equal(focused.responseFormat.schema.properties.checks.items.properties.dataQuestions.maxItems,0);
 assert.equal(focused.atomicQuestionAuthorityVersion,1);
 assert.ok(focused.userMessage.includes('dataQuestions=[]'));
 await mark('atomic-source-judge-cannot-author-another-investigation');
 }
 let run=await make();const id='e124-scope-probe',evidenceId='e124:injected-review';
 if(!state.evidence.some(e=>e.id===evidenceId))await run.publishEvidence({id:evidenceId,title:'工程注入：越权审核问题',kind:'interpretation',bindings:state.scope,value:review,conditions:['Explicit engineering fixture; not a real reviewer or fact.']});
 await run.enqueue([{id,role:'roster_workflow_experiment_planner',kind:'inquiry',bindings:state.scope,dependencies:[],inputs:{question:inputs.question,sourceReview:{source:'evidence',id:evidenceId,pointer:''}}}]);
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 const work=state.work.find(w=>w.id===id);assert.equal(work.status,'evidence_ready');
 const value=(await store.get(work.resultRef)).value;
 assert.equal(value.experimentConclusion.status,'strategy_required');assert.equal(value.coordination.kind,'review_scope_authorization_return');
 assert.equal(value.workOrders.length,0);assert.deepEqual(value.unresolvedQuestions,[extra]);assert.equal(captured,null);assert.equal(report.providerCalls,0);
 assert.ok(value.coordination.diagnostic.questions.some(x=>x.question===extra));
 report.returnWorkId=id;report.returnResultRef=work.resultRef;
 await mark('same-product-missing-authority-returns-unchanged-question-to-owner-without-provider-or-tools');
 // Exercise fresh request assembly through the same Product, without sending a
 // Provider call. These are new affected role fields, not reruns of prior gates.
 stop=false;captured=null;run=await make();
 const sourceTarget=nav.parentMethodId+':source-recheck:source-presentation-v3:claim:2';
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:sourceTarget});
 assert.equal(captured?.atomicQuestionAuthorityVersion,1);
 const schema=captured.responseFormat.schema;
 // Narrow repair forms retain the source form in their explicit original contract.
 assert.equal(schema.properties.checks?.items?.properties?.dataQuestions?.maxItems,0);
 await mark('same-product-source-request-enforces-no-new-question-form');
 stop=false;captured=null;run=await make();
 const summary=state.work.find(w=>w.id===nav.summaryId),summaryId='e124-summary-probe';
 await run.enqueue([{id:summaryId,role:summary.role,bindings:state.scope,dependencies:[],inputs:structuredClone(summary.inputs)}]);
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:summaryId});
 assert.equal(captured?.roundKind,'roster_workflow_fact_summary');
 const a=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(a.workId,summaryId);assert.equal(a.inputs.localObligation.value.assignedTask.workId,summaryId);
 assert.equal(a.inputs.localObligation.value.newExperimentAuthority,'none');
 assert.ok(!captured.promptNodes.some(n=>n.kind==='authoritative_decision_facts'));
 assert.ok(!Object.hasOwn(a.inputs,'authoritativeDecisionFacts'));
 assert.deepEqual(a.inputs.question.value,summary.inputs.question.value);
 assert.ok(captured.promptNodes.some(n=>n.kind==='role_responsibility_boundary'));
 await fs.writeFile(out+'/summary-product-request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('same-product-summary-keeps-local-question-sources-and-has-no-strategic-author-packet');

 const draft=state.draftRef,ref=work.resultRef;state=JSON.parse(JSON.stringify(state));stop=true;run=await make();const cold=(await run.inspect()).work.find(w=>w.id===id);
 assert.equal(cold.resultRef,ref);assert.equal(state.draftRef,draft);assert.equal(hash((await fs.readFile(source+'/workflow.json')).toString()),originalHash);
 await mark('cold-product-keeps-unresolved-scope-return-and-original-D-unchanged');report.pass=true;
}catch(e){report.pass=false;report.error=e.message;report.stack=e.stack?.split('\n').slice(0,8);process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
