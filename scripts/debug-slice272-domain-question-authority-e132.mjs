import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {projectRosterWorkflowQuestionRouteV1} from '../packages/roster-strategist/roster-workflow-question-routing-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const source=JSON.parse(await fs.readFile(root+'build/e129-current.json')).workflowDirectory;
const out=await fs.mkdtemp(root+'build/slice272-domain-authority-e132-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,injectedHandoff:true};
const digest=v=>createHash('sha256').update(v).digest('hex'),copy=structuredClone;
const original=await fs.readFile(source+'/workflow.json'),beforeHash=digest(original);
let state=JSON.parse(original),memory=new Map();state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const result=await get('2a6acc624852df358a68fe279a6fad345b32a22becfaa5d3ae9408bc848385a6');
const workId='final-review:r27:map_and_arrival',evidenceId='role:'+workId;
const issues=result.value.checks.map(check=>({...copy(check),workId,
 dataQuestions:check.dataQuestions.map(q=>({...copy(q),origins:[{workId,reviewEvidenceId:evidenceId,checkId:check.checkId}]}))}));
const inputs={reviewIssues:{source:'literal',value:issues}};
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e132-domain-authority',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('Reviewer proposal must return before Provider or Native');}}});
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const route=projectRosterWorkflowQuestionRouteV1(inputs);
 assert.equal(route.kind,'review_scope_return','Domain reviewer still automatically authorizes its own query');
 assert.deepEqual(route.facts,issues[0].dataQuestions.filter(q=>q.classification==='necessary_fact'));
 assert.deepEqual(route.authorDecisions,issues[0].dataQuestions.filter(q=>q.classification==='author_decision'));
 const q=route.facts[0].question;
 const allowed={schema:'roster_factual_inquiry_question_v1',necessaryQuestions:[q],authorizationScope:'explicit_selected_predicates',
  authorization:{expectedNewObservation:q,stopWhen:'Return the bounded observation or stated unknown; no additional experiment.'}};
 const scoped={...inputs,question:{source:'literal',value:allowed}};
 assert.equal(projectRosterWorkflowQuestionRouteV1(scoped).kind,'fact_query');
 const unassigned=copy(scoped);unassigned.reviewIssues.value[0].dataQuestions[0].question='Will every future round win against any opponent action?';
 assert.equal(projectRosterWorkflowQuestionRouteV1(unassigned).kind,'review_scope_return');
 const sourceInputs={question:scoped.question,sourceReview:{source:'literal',value:{checks:unassigned.reviewIssues.value}}};
 assert.equal(projectRosterWorkflowQuestionRouteV1(sourceInputs).kind,'review_scope_return');
 await mark('real-domain-review-no-grant-exact-grant-and-cross-role-authority');
 let run=await make();const id='e132:domain-review-handoff';
 assert.ok(state.evidence.some(e=>e.id===evidenceId),'Real current reviewer source must exist');
 await run.enqueue([{id,role:'roster_workflow_experiment_planner',kind:'inquiry',bindings:state.scope,dependencies:[],inputs}]);
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:id});
 const returned=state.work.find(w=>w.id===id),value=(await get(returned.resultRef)).value;
 assert.equal(returned.status,'evidence_ready');assert.equal(value.coordination.kind,'review_scope_authorization_return');
 assert.equal(value.experimentConclusion.status,'strategy_required');assert.deepEqual(value.workOrders,[]);
 assert.deepEqual(new Set(value.unresolvedQuestions),new Set(issues[0].dataQuestions.map(q=>q.question)));
 assert.ok(value.experimentConclusion.evidenceRefs.some(e=>e.id===evidenceId));assert.equal(report.providerCalls,0);
 await fs.writeFile(out+'/return.json',JSON.stringify(value,null,2));
 await mark('same-product-preserves-real-questions-sources-no-query-or-approval');
 const snapshot=gzipSync(JSON.stringify({state,memory:[...memory]}));await fs.writeFile(out+'/cold.json.gz',snapshot);
 const cold=JSON.parse(gunzipSync(snapshot)),savedRef=returned.resultRef,savedDraft=state.draftRef;
 state=cold.state;memory=new Map(cold.memory);run=await make();const reloaded=await run.inspect();
 assert.equal(reloaded.work.find(w=>w.id===id).resultRef,savedRef);assert.equal(reloaded.draftRef,savedDraft);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),beforeHash);assert.equal(report.providerCalls,0);
 await mark('cold-keeps-author-return-original-D-unchanged');report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
