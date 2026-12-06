// Concrete D evidence delivery: fetched 1.7MB receipts starve later sources.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterAuthorCommandV1} from '../packages/roster-strategist/roster-workflow-author-command-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-SHfF8N/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),out=await fs.mkdtemp(root+'/build/slice272-read-delivery-fairness-e60-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
let state=copy(original),stop=false,mode='capture',request;
const report={status:'running',checks:[],providerCalls:0,injectedCalls:0,nativeCalls:0,productionWrites:0};
const target=state.work.find(w=>w.id==="product:after-teach:r23:subject-v1:investigation:method:baeffc3cd572df44:strategy-frontier:investigation:method:d343f8964c2cf433:strategy-frontier:investigation:strategy-frontier:investigation:order-repair0:strategy-frontier:investigation:method:034f2a4de5ab899c:strategy-frontier:investigation:decision:investigation:decision:investigation:decision");
const numbers=[1585,1591,1594,1597,1600,1603,1606];const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 assert.ok(target);assert.equal(target.status,'needs_model_choice');
 const originalReply=await get(target.operationState.calls.at(-1).replyRef);
 const previousRequest=await get(target.operationState.calls.at(-1).requestRef);
 const normalizedReply=projectRosterAuthorCommandV1({request:previousRequest,output:originalReply.output});assert.deepEqual(normalizedReply.errors,[]);
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder');},participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),captureComparisonSnapshot:deny,restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e60-read-delivery-fairness',shouldStopReadQuery:()=>stop,laboratory,builderPort:{evaluateRosterCandidate:deny,enumerateArmyBuildingChoices:deny},createDraftContext:deny,createCandidateLaboratory:deny,onRequest:r=>{request=copy(r);if(mode==='capture')stop=true;},onReply:()=>{stop=true;},deliberation:{deliberate:async r=>{assert.equal(mode,'inject');report.injectedCalls++;const output=copy(r.responseFormat.schemaName==='roster_workflow_author_command_v1'?originalReply.output:normalizedReply.output);return {output,receipt:{sessionId:r.sessionId,roundKind:r.roundKind,roundIndex:r.roundIndex,contextHash:r.contextHash,outputHash:hash(output),outputContractRef:r.responseFormat.outputContractRef,injectedEngineeringFixture:true}};}}});
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(request.roleCommunication.workId,target.id);await fs.writeFile(out+'/engineering-request.json',JSON.stringify(request));
 const rows=request.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
 for(const number of numbers){const entry=state.evidence[number-1];
   for(const field of ['outcome','unitId','markerId','conditions','search','provesEarliestArrival','futureVictoryPointsProven']){
     const actual=rows.find(r=>r.evidenceId===entry.id&&r.status==='read'&&r.pointer==='/receipt/'+field);
     assert.ok(actual,'source '+number+' missing exact '+field+' after Host read');
     assert.deepEqual(actual.value,(await get(entry.artifactRef)).receipt[field]);
   }
   assert.ok(!rows.some(r=>r.evidenceId===entry.id&&r.status==='read'&&r.pointer===''),'do not grant full giant-root read');
 }
 report.checks.push('actual D request delivers all seven exact result/identity/conditions/search/bound fields, never whole-body read');await save();
 const captured=copy(request);await fs.writeFile(out+'/engineering-request.json',JSON.stringify(captured));
 const before=state.work.find(w=>w.id===target.id);assert.deepEqual(before.operationState.deliveredReads,target.operationState.deliveredReads,'request preparation alone cannot grant delivery');
 mode='inject';stop=false;run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 const work=state.work.find(w=>w.id===target.id);report.after={status:work.status,resultRef:work.resultRef,errors:work.operationState?.correction?.errors,failure:work.failure};
 const errors=work.operationState?.correction?.errors??[];assert.ok(!errors.some(e=>e.code==='evidence_not_read'&&numbers.includes(e.number)),'same paid reply still rejected for withheld source');
 for(const number of numbers)assert.ok(work.operationState.deliveredReads.some(r=>r.evidenceId===state.evidence[number-1].id&&r.pointer==='/receipt/outcome'));
 assert.equal(report.injectedCalls,1);assert.equal(state.draftRef,original.draftRef);assert.equal(state.acceptanceGranted,false);
 report.checks.push('same product receives injected original reply; actual delivered facts recorded, seven false unread errors gone, no query/Plan approval');await save();
 const delivery=copy(work.operationState.deliveredReads);run=await make();const cold=await run.inspect();
 assert.deepEqual(cold.work.find(w=>w.id===target.id).operationState.deliveredReads,delivery);assert.equal(cold.draftRef,original.draftRef);assert.equal(report.injectedCalls,1);
 report.checks.push('cold product reopen preserves exact partial delivery and original draft, no repeated model or Native work');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({out,...report}));
