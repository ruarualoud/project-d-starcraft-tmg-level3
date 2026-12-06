import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e136-current.json'));
const source=nav.workflowDirectory,original=await fs.readFile(source+'/workflow.json');
const hash=v=>createHash('sha256').update(v).digest('hex'),originalHash=hash(original);
const out=await fs.mkdtemp(root+'build/slice272-assignment-history-e136-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
let state=JSON.parse(original),memory=new Map(),stop=false,captured=null;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async s=>{state=copy(s)},get,
 put:async value=>{const ref=hash(JSON.stringify(value));memory.set(ref,copy(value));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e136-history',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const mark=async name=>{report.checks.push(name);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(name);};
try{
 const before=copy(state.work.find(w=>w.id===nav.taskId));
 let run=await make();
 await run.resumeRoleCorrection({workId:nav.taskId,reason:'Isolated engineering fixture: concrete current/history assignment projection defect. One post-fix allowance; no live calls.'});
 const advanced=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 assert.ok(captured,JSON.stringify({message:'same product must reach selected author',advanced,
   failure:state.work.find(w=>w.id===nav.taskId)?.failure}));
 const sent=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(Object.hasOwn(sent.inputs.assignmentCorrection.value,'previousQuestion'),false,'Superseded task prohibition is still carried as current literal assignment input');
 assert.equal(Object.hasOwn(sent.inputs.assignmentCorrection.value,'previousCorrection'),false);
 assert.equal(sent.inputs.question.value,before.inputs.question.value);
 assert.equal(sent.inputs.assignmentCorrection.value.version,2);
 assert.deepEqual(sent.inputs.reviewIssues.value,before.inputs.reviewIssues.value);
 const repair=captured.promptNodes.find(n=>n.kind==='strategy_semantic_repair');
 assert.equal(repair.priorProposalIsTaskAuthority,false);
 assert.equal(repair.assignmentAuthority,'workflow_role_assignment.inputs.question');
 assert.deepEqual(state.work.find(w=>w.id===nav.taskId).assignmentCorrectionHistory,before.assignmentCorrectionHistory);
 assert.deepEqual(state.work.find(w=>w.id===nav.taskId).operationState.calls,before.operationState.calls);
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('same-product-current-instructions-only-history-and-required-questions-preserved');
 const bytes=gzipSync(JSON.stringify({state,memory:[...memory]}));await fs.writeFile(out+'/cold.json.gz',bytes);
 const first=copy(captured),cold=JSON.parse(gunzipSync(bytes));
 state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;
 run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 const next=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.deepEqual(next.inputs.assignmentCorrection,first.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.assignmentCorrection);
 assert.deepEqual(next.inputs.question,first.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.question);
 assert.deepEqual(captured.responseFormat,first.responseFormat);
 assert.equal(state.draftRef,JSON.parse(original).draftRef);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.providerCalls,0);
 await mark('cold-projection-stable-original-D-and-output-contract-unchanged');report.pass=true;
}catch(error){await fs.writeFile(out+'/failure-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));
 report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
