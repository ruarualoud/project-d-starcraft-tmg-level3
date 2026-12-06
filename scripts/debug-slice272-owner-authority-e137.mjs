import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {finalizeRosterRoleRequestV1} from '../packages/roster-strategist/roster-role-communication-v1.mjs';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterStrategyProgressErrorsV1} from '../packages/roster-strategist/roster-strategy-progress-contract-v1.mjs';
import {encodeRosterProviderInputV1,projectRosterProviderOutputReferencesV1} from '../packages/roster-strategist/roster-prompt-evidence-encoding-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e136-current.json'));
const source=nav.workflowDirectory,original=await fs.readFile(source+'/workflow.json');
const hash=v=>createHash('sha256').update(v).digest('hex'),originalHash=hash(original);
const out=await fs.mkdtemp(root+'build/slice272-owner-authority-e137-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,
 fixture:'Read-only original D; isolated store and onRequest stop before Provider. No native receipt fabricated.'};
let state=JSON.parse(original),memory=new Map(),stop=false,captured=null;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async s=>{state=copy(s)},get,
 put:async value=>{const ref=hash(JSON.stringify(value));memory.set(ref,copy(value));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e137-authority',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const mark=async name=>{report.checks.push(name);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(name);};
const assignmentOf=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const factOf=r=>r.promptNodes.find(n=>n.kind==='authoritative_decision_facts');
const checkWire=request=>{
 const encoded=encodeRosterProviderInputV1(request),wire=JSON.parse(encoded.input);
 const alias=assignmentOf(wire).inputs.authoritativeDecisionFacts.value;
 assert.equal(alias.kind,'same_request_evidence_reference_v1');
 assert.equal(alias.targetJsonPointer,`/promptNodes/${wire.promptNodes.findIndex(n=>n.kind==='authoritative_decision_facts')}`);
 const expanded=projectRosterProviderOutputReferencesV1({request,output:{factPacket:alias}});
 assert.deepEqual(expanded.errors,[]);assert.deepEqual(expanded.output.factPacket,factOf(request));
 return {encoding:encoded.version,beforeCharacters:encoded.beforeCharacters,afterCharacters:encoded.afterCharacters,
   exactFactsReference:alias,claim:'Characters, not billed tokens; existing encoder already deduplicated this packet.'};
};
try{
 if(process.argv.includes('--egress-only')){
   // Continue only the changed egress after removing the redundant new alias.
   // Authority, mismatched-value/role and empty-next-step gates already passed.
   const cold=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-owner-authority-e137-VKC2cD/cold.json.gz')));
   state=cold.state;memory=new Map(cold.memory);
   let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
   assert.ok(captured,'Final product request absent');
   assert.equal(assignmentOf(captured).inputs.reviewResolutionAuthorization.value.instructionScope,
     'review_return_provenance_current_task_in_question');
   assert.deepEqual(assignmentOf(captured).inputs.authoritativeDecisionFacts.value,factOf(captured));
   report.savedRequestWire=checkWire(await get(nav.lastLive.requestRef));report.finalRequestWire=checkWire(captured);
   await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
   await mark('final-product-existing-provider-encoder-resolves-complete-facts-no-new-alias');
   const bytes=gzipSync(JSON.stringify({state,memory:[...memory]}));await fs.writeFile(out+'/cold.json.gz',bytes);
   const first=copy(captured),next=JSON.parse(gunzipSync(bytes));state=next.state;memory=new Map(next.memory);
   captured=null;stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
   assert.ok(captured);assert.deepEqual(checkWire(captured),report.finalRequestWire);
   assert.deepEqual(assignmentOf(captured).inputs.reviewResolutionAuthorization,assignmentOf(first).inputs.reviewResolutionAuthorization);
   assert.deepEqual(captured.responseFormat,first.responseFormat);
   assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.providerCalls,0);
   await mark('final-cold-egress-preserves-facts-contract-original-D');report.pass=true;
 }else{
 const before=copy(state.work.find(w=>w.id===nav.taskId)),saved=await get(nav.lastLive.requestRef);
 let run=await make();
 await run.resumeRoleCorrection({workId:nav.taskId,reason:'Isolated E137 engineering of actual conflicting author permission and duplicate facts. No live request permitted.'});
 const advanced=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 assert.ok(captured,JSON.stringify({message:'same product must reach author',advanced,
   failure:state.work.find(w=>w.id===nav.taskId)?.failure}));
 const sent=assignmentOf(captured),authority=sent.inputs.reviewResolutionAuthorization.value;
 const factualInput=sent.inputs.authoritativeDecisionFacts.value;
 report.observed={authorityInstructionScope:authority.instructionScope??null,
   duplicateBodyPresentBeforeEgress:JSON.stringify(factualInput)===JSON.stringify(factOf(captured))};
 assert.equal(authority.instructionScope,'review_return_provenance_current_task_in_question',
   'Corrected author still receives old review-return prose as current task authority');
 report.finalRequestWire=checkWire(captured);
 assert.deepEqual(factOf(captured),factOf(saved),'No factual values may be changed by duplicate removal');
 assert.deepEqual(sent.inputs.wholeDraft,assignmentOf(saved).inputs.wholeDraft);
 assert.deepEqual(sent.inputs.reviewIssues.value,before.inputs.reviewIssues.value);
 assert.deepEqual(sent.inputs.question.value,before.inputs.question.value);
 for(const key of ['domains','authorChoosesInquiry','reviewerAuthorizesExperiments','factsApproved','planApproved'])
   assert.deepEqual(authority[key],before.inputs.reviewResolutionAuthorization.value[key]);
 assert.deepEqual(captured.responseFormat,saved.responseFormat);
 assert.deepEqual(state.work.find(w=>w.id===nav.taskId).operationState.calls,before.operationState.calls);
 assert.deepEqual(state.work.find(w=>w.id===nav.taskId).assignmentCorrectionHistory,before.assignmentCorrectionHistory);
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 report.requestCharacters=JSON.stringify(captured.promptNodes).length;
 report.savedRequestCharacters=JSON.stringify(saved.promptNodes).length;
 await mark('same-product-current-authority-single-facts-original-plan-ledger-schema-preserved');
 // Only the two changed view transformations are injected. No inferred
 // permission, no choice between mismatched fact packets, no discarded ledger.
 const finalize=r=>finalizeRosterRoleRequestV1(r,{assignment:assignmentOf(r),directory:[]});
 const mismatch=copy(saved);assignmentOf(mismatch).inputs.authoritativeDecisionFacts.value={...factOf(mismatch),version:999};
 const mismatchValue=copy(assignmentOf(mismatch).inputs.authoritativeDecisionFacts.value);
 assert.deepEqual(assignmentOf(finalize(mismatch)).inputs.authoritativeDecisionFacts.value,mismatchValue);
 const noPermission=copy(saved);assignmentOf(noPermission).inputs.reviewResolutionAuthorization.value.authorChoosesInquiry=false;
 const noPermissionAuth=copy(assignmentOf(noPermission).inputs.reviewResolutionAuthorization);
 assert.deepEqual(assignmentOf(finalize(noPermission)).inputs.reviewResolutionAuthorization,noPermissionAuth);
 const otherRole=copy(saved);otherRole.roundKind='roster_workflow_fact_summary';assignmentOf(otherRole).role=otherRole.roundKind;
 const otherRoleAuth=copy(assignmentOf(otherRole).inputs.reviewResolutionAuthorization);
 assert.deepEqual(assignmentOf(finalize(otherRole)).inputs.reviewResolutionAuthorization,otherRoleAuth);
 const noCorrection=copy(saved);delete assignmentOf(noCorrection).inputs.assignmentCorrection;
 const noCorrectionAuth=copy(assignmentOf(noCorrection).inputs.reviewResolutionAuthorization);
 assert.deepEqual(assignmentOf(finalize(noCorrection)).inputs.reviewResolutionAuthorization,noCorrectionAuth);
 const reply=await get(nav.lastLive.replyRef);
 const projected=projectRosterAuthorCommandV1({request:captured,output:reply.output});
 assert.deepEqual(projected.errors,[]);
 assert.ok(rosterStrategyProgressErrorsV1({contract:captured.promptNodes.find(n=>n.kind==='strategy_progress_contract'),
   decision:projected.output.decisions[0]}).some(e=>e.code==='strategy_required_work_has_no_next_step'));
 await mark('mismatched-facts-and-ineligible-roles-preserved-old-empty-next-step-still-rejected');
 const bytes=gzipSync(JSON.stringify({state,memory:[...memory]}));await fs.writeFile(out+'/cold.json.gz',bytes);
 const first=copy(captured),cold=JSON.parse(gunzipSync(bytes));state=cold.state;memory=new Map(cold.memory);
 captured=null;stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.taskId});
 assert.ok(captured,'Cold product request absent');
 for(const key of ['question','assignmentCorrection','reviewResolutionAuthorization','authoritativeDecisionFacts','wholeDraft','reviewIssues'])
   assert.deepEqual(assignmentOf(captured).inputs[key],assignmentOf(first).inputs[key]);
 assert.deepEqual(factOf(captured),factOf(first));assert.deepEqual(captured.responseFormat,first.responseFormat);
 assert.equal(state.draftRef,JSON.parse(original).draftRef);
 assert.equal(hash(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.providerCalls,0);
 await mark('cold-product-same-authority-facts-output-contract-original-D-bytes-unchanged');report.pass=true;
 }
}catch(error){await fs.writeFile(out+'/failure-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));
 report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
