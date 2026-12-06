import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {isRosterSourceClaimCorrectionV1} from '../packages/roster-strategist/roster-role-responsibility-v1.mjs';
import {projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e128-current.json')),source=nav.workflowDirectory;
const out=await fs.mkdtemp(root+'build/slice272-source-role-e129-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex');
const read=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const bytes=await fs.readFile(source+'/workflow.json'),originalHash=digest(bytes);
let state=JSON.parse(bytes),memory=new Map(),captured=null,stop=false;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):read(ref);
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e129-source-role',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const save=async name=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
 if(name)await fs.writeFile(out+'/'+name+'.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));};
const mark=async name=>{report.checks.push(name);await save(name);console.log(name);};
const assignment=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const node=(r,k)=>r.promptNodes.find(n=>n.kind===k);
const at=(body,pointer)=>pointer.split('/').slice(1).reduce((v,k)=>v[k.replaceAll('~1','/').replaceAll('~0','~')],body);
async function deferredBody(r,input){
 const entry=r.roleCommunication.evidenceNumbers.find(e=>e.number===input.evidenceNumber);
 assert.ok(entry);return at(await get(entry.artifactRef),input.pointer);
}
try{
 const target=state.work.find(w=>w.id===nav.nextAuthor.id),stage=target.inputs.sourceRepairStage.value;
 assert.equal(isRosterSourceClaimCorrectionV1(stage),true);
 for(const other of [null,{...stage,phase:'missing_fact_investigation'},{...stage,necessaryQuestions:[{question:'actual missing fact'}]},
  {...stage,authorDecisions:[{}]},{...stage,classificationConflicts:[{}]}])assert.ok(!isRosterSourceClaimCorrectionV1(other));
 await mark('only-local-source-correction-narrows-authority');
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured.roleCommunication.workId,target.id);
 const selected=node(captured,'experiment_operation_command');
 assert.deepEqual(selected.allowedCommands,['read','catalogue','conclude']);
 assert.ok(!node(captured,'authoritative_decision_facts'));
 assert.ok(!node(captured,'builder_menu_source_coverage'));
 const input=assignment(captured).inputs;
 assert.equal(input.authoritativeDecisionFacts.source,'deferred_context');
 const bg=await deferredBody(captured,input.authoritativeDecisionFacts);
 const old=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-source-feedback-owner-e128-RjbQz1/failure.json.gz'))).captured;
 assert.deepEqual(bg,assignment(old).inputs.authoritativeDecisionFacts,'Exact army facts must remain retrievable');
 assert.deepEqual(input.previousMethod,assignment(old).inputs.previousMethod);
 assert.deepEqual(input.failedSourceClaim0,assignment(old).inputs.failedSourceClaim0);
 assert.equal(node(captured,'source_review_repair_stage').pendingClaimCorrections.length,1);
 assert.equal(node(captured,'fact_method_context').assignmentKind,'source_claim_correction');
 assert.equal(node(captured,'fact_method_context').newExperimentAuthorized,false);
 assert.ok(node(captured,'role_responsibility_boundary').mayNot.includes('Submit a new experiment or Native action'));
 const illegal=projectRosterExperimentOperationCommandV1({request:captured,output:{
  publicReason:'engineering injected unauthorized experiment',unresolvedQuestions:[],
  command:{kind:'submit_work_orders',workOrders:[]}}});
 assert.ok(illegal.errors.length>0);assert.equal(illegal.output,null);
 const conclusion={status:'blocked',answer:'Engineering fixture only: return an exact unresolved local source conflict.',
  evidenceNumbers:[],nativeFacts:[],conditions:['No observation, strategic conclusion or approval is asserted.'],hypothesisAssessments:[]};
 const valid=projectRosterExperimentOperationCommandV1({request:captured,output:{
  publicReason:'Engineering fixture local return',unresolvedQuestions:['Exact source conflict retained'],
  command:{kind:'conclude',conclusion}}});
 assert.deepEqual(valid.errors,[]);assert.equal(valid.output.action,'conclude');assert.deepEqual(valid.output.workOrders,[]);
 report.promptCharsBefore=JSON.stringify(old.promptNodes).length;
 report.promptCharsAfter=JSON.stringify(captured.promptNodes).length;
 await mark('same-product-local-input-exact-background-recoverable-and-no-new-experiment-output');
 const first=copy(captured),cold=JSON.parse(gunzipSync(await fs.readFile(out+'/same-product-local-input-exact-background-recoverable-and-no-new-experiment-output.json.gz')));
 state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;run=await make();
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured.roleCommunication.workId,target.id);
 assert.deepEqual(captured.responseFormat,first.responseFormat);
 for(const kind of ['source_review_repair_stage','role_responsibility_boundary','experiment_operation_command'])
  assert.deepEqual(node(captured,kind),node(first,kind));
 for(const key of ['previousMethod','failedSourceClaim0','rejectedConclusion'])
  assert.deepEqual(assignment(captured).inputs[key],assignment(first).inputs[key]);
 assert.deepEqual(await deferredBody(captured,assignment(captured).inputs.authoritativeDecisionFacts),bg);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.providerCalls,0);
 await mark('cold-same-authority-and-claim-recoverable-background-original-D-unchanged');
 report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;await save('failure');}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));