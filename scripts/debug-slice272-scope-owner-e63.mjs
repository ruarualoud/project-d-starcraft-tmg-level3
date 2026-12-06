// Actual D E61 scope diagnostic must return ownership, not consume format retries.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
import {projectRosterAuthorDecisionHandoffV1,enterRosterAuthorDecisionHandoffV1} from '../packages/roster-strategist/roster-workflow-author-handoff-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone,source=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),out=await fs.mkdtemp(root+'/build/slice272-scope-owner-e63-');
let state=copy(original),stop=false,capture=true,request;const memory=new Map(),report={status:'running',checks:[],providerCalls:0,nativeCalls:0,injectedReplies:0,productionWrites:0};
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
const target=state.work.find(w=>w.operationState?.correction?.originalReplyRef==='7ce6503a2557bc535515ad77e9583eee6741fab2b2921d3003c497f1f8faa86c');
const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
const deny=()=>{report.nativeCalls++;assert.fail('Unexpected Native/Builder');},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),captureComparisonSnapshot:deny,restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
const baseRequest=await get('2e8c40909a6fbb62eee0090377e190d59a92ac7af08b28963f5d0a2e4a0b6787'),baseReply=await get('56aefb6b802ad305debc3c435d942444f1ba1d9bc33a8dbf09bd6e708c9b3cdb');
const baseline=projectRosterStrategyRepairOutputV1({request:baseRequest,output:baseReply.output}).output.decisions[0];
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e63-scope-owner',shouldStopReadQuery:()=>stop,laboratory,builderPort:{evaluateRosterCandidate:deny,enumerateArmyBuildingChoices:deny},createDraftContext:deny,createCandidateLaboratory:deny,onRequest:r=>{request=copy(r);if(capture)stop=true;},onReply:()=>{stop=true;},deliberation:{deliberate:async r=>{report.injectedReplies++;assert.equal(capture,false);const decision=copy(baseline);decision.workflowBlocker={kind:'capability_unavailable',questionNumbers:[1],explanation:'ENGINEERING INJECTION: the delivered single-unit temporal contract and observed independent receipts do not provide the required joint future witness. Preserve the original unanswered predicate; no factual or Plan approval.',evidenceNumbers:[357]};delete decision.dataQuestions;const output={action:'decide',publicReason:'ENGINEERING INJECTION ONLY: preserve draft and declare supported capability gap.',reads:[],catalogueQueries:[],questionUpdates:[],newQuestions:[],decision};return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,contextHash:r.contextHash,roundKind:r.roundKind,sessionId:r.sessionId,roundIndex:r.roundIndex,outputHash:hash(output)}};}}});
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 assert.equal(target.status,'needs_repair');let run,work,handoff;
 if(process.argv.includes('--remaining-only')){
  // Fixture construction only: first two product gates already passed in yVws98.
  handoff=await projectRosterAuthorDecisionHandoffV1({role:target.role,operation:target.operationState,store});
  enterRosterAuthorDecisionHandoffV1(target.operationState,handoff);target.status='ready';target.failure=null;
  report.reusedPassedEvidence={directory:'slice272-scope-owner-e63-yVws98',checks:[1,2],revalidated:false};
 }else{
 run=await make();await run.handoffStrategyAuthor({workId:target.id});
 work=state.work.find(w=>w.id===target.id);handoff=work.operationState.authorDecisionHandoff;
 assert.equal(work.status,'ready');assert.equal(handoff.reason,'proof_capability_unsupported');assert.equal(handoff.scopeDiagnostic.code,'investigation_same_question_scope_changed');assert.equal(handoff.capabilityDiagnostic.code,'investigation_capability_unsupported');assert.deepEqual(work.operationState.calls,target.operationState.calls);assert.deepEqual(handoff.previousCorrection,target.operationState.correction);assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 report.checks.push('same Product converts actual stopped scope error to one owner handoff with both exact diagnostics, preserving paid history and draft');await save();
 run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});assert.equal(request.roleCommunication.workId,target.id);const node=request.promptNodes.find(n=>n.kind==='strategy_author_handoff');assert.deepEqual(node.scopeDiagnostic,handoff.scopeDiagnostic);assert.deepEqual(node.capabilityDiagnostic,handoff.capabilityDiagnostic);assert(!request.promptNodes.some(n=>n.kind==='local_contract_feedback'));await fs.writeFile(out+'/owner-request.json',JSON.stringify(request));
 report.checks.push('cold product request delivers both diagnostics and a fresh owner command, not another formatter loop');await save();
 }
 capture=false;stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});work=state.work.find(w=>w.id===target.id);assert.equal(work.status,'evidence_ready',JSON.stringify(work.failure??work.operationState.correction));const result=await get(work.resultRef);assert.equal(result.value.decisions[0].workflowBlocker.kind,'capability_unavailable');assert.equal(result.value.decisions[0].dataQuestions[0].classification,'necessary_fact');assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 report.checks.push('injected explicit owner blocker survives ordinary product validation; unresolved fact/draft retained, no tool dispatch or release');await save();
 run=await make();const cold=await run.inspect();assert.equal(cold.work.find(w=>w.id===target.id).resultRef,work.resultRef);await assert.rejects(()=>run.handoffStrategyAuthor({workId:target.id}));assert.equal(report.injectedReplies,1);assert.equal(report.nativeCalls,0);report.checks.push('cold saved outcome preserved; no second owner reset or hidden retry');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({out,...report}));
