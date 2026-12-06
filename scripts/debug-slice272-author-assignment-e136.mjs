import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e135-current.json'));
const correction=JSON.parse(await fs.readFile(root+'build/e136-assignment-correction.json'));
const source=nav.workflowDirectory,original=await fs.readFile(source+'/workflow.json');
const hash=v=>createHash('sha256').update(v).digest('hex'),originalHash=hash(original);
const out=await fs.mkdtemp(root+'build/slice272-author-assignment-e136-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
let state=JSON.parse(original),memory=new Map(),stop=false,captured=null;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async s=>{state=copy(s)},get,
 put:async value=>{const ref=hash(JSON.stringify(value));memory.set(ref,copy(value));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e136-assignment',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const mark=async name=>{report.checks.push(name);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(name);};
try{
 const before=copy(state.work.find(w=>w.id===correction.workId));
 let run=await make();
 if(!process.argv.includes('--red')){
   await assert.rejects(()=>run.correctDecisionAssignment({...correction,expectedReplyRef:'wrong'}),/ASSIGNMENT_CORRECTION_INVALID/);
   assert.deepEqual(state.work.find(w=>w.id===correction.workId),before);
   await run.correctDecisionAssignment(correction);
   const changed=state.work.find(w=>w.id===correction.workId);
   assert.deepEqual(changed.operationState,before.operationState);
   assert.equal(changed.resultRef,before.resultRef);assert.equal(state.draftRef,JSON.parse(original).draftRef);
   assert.deepEqual(changed.inputs.reviewIssues,before.inputs.reviewIssues);
   assert.equal(changed.assignmentCorrectionHistory.length,(before.assignmentCorrectionHistory?.length??0)+1);
   await assert.rejects(()=>run.correctDecisionAssignment(correction),/ASSIGNMENT_CORRECTION_INVALID/);
   await mark('exact-assignment-correction-retains-calls-counters-questions-draft-and-rejects-duplicate');
 }
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:correction.workId});
 assert.ok(captured,'same product must reach the selected author request');
 const assignment=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.equal(assignment.inputs.question.value,correction.question,'Actual next author request still contains the old no-experiment restriction');
 assert.equal(assignment.inputs.assignmentCorrection.value.factApprovalGranted,false);
 assert.deepEqual(assignment.inputs.reviewIssues.value,before.inputs.reviewIssues.value);
 assert.ok(captured.promptNodes.some(n=>n.kind==='local_contract_feedback'));
 assert.equal(captured.responseFormat.outputContractRef.id,'roster.workflow_author_command');
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('same-product-next-request-delivers-corrected-task-with-original-semantic-feedback');
 const coldBytes=gzipSync(JSON.stringify({state,memory:[...memory]}));
 await fs.writeFile(out+'/cold.json.gz',coldBytes);
 const first=copy(captured),cold=JSON.parse(gunzipSync(coldBytes));
 state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;
 run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:correction.workId});
 const next=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 assert.deepEqual(next.inputs.question,first.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.question);
 assert.deepEqual(next.inputs.assignmentCorrection,first.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.assignmentCorrection);
 assert.deepEqual(captured.responseFormat,first.responseFormat);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.providerCalls,0);
 await mark('cold-request-preserves-correction-identity-contract-and-original-D');report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
