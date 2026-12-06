// C r19: a conditional author-only obligation must not erase unrelated proofs.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes);
const out=await fs.mkdtemp(root+'/build/slice272-author-obligation-reuse-e59-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
let state=copy(original),stop=true;
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const record=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value;
 const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder');};
 const participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),captureComparisonSnapshot:deny,restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e59-author-obligation-reuse',shouldStopReadQuery:()=>stop,laboratory,builderPort:{evaluateRosterCandidate:deny,enumerateArmyBuildingChoices:deny},createDraftContext:deny,createCandidateLaboratory:deny,deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('No model before engineer proof');}}});
 const lossId='final-review:r19:combat_and_losses',lossBefore=copy(state.work.find(w=>w.id===lossId));
 assert.equal(lossBefore.resultRef,'3c90f73879d8646420b81b9891546a81a0916d778a4c9111daf9dfaafcc55f1d');
 let run=await make(),selection=await run.requestFinalReviews();
 assert.ok(selection.reused.some(x=>x.reviewDomain==='scoring_and_timing'),'author-only missing explanation erased unchanged score proof');
 assert.equal(selection.reused.length,6);assert.deepEqual(state.work.find(w=>w.id===lossId),lossBefore);
 report.checks.push('six dependency-identical proofs retained while original combat author obligation unchanged');await record();
 stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:'final-review:r19:component_choices'});stop=true;
 const parent=state.work.find(w=>w.id==='final-review:r19:component_choices');assert.equal(parent.status,'evidence_ready');
 let resolution=await run.resolveFinalReviews();report.resolution=resolution.scheduled;
 const investigator=state.work.find(w=>w.id==='review-resolution:r19:combat_and_losses');assert.ok(investigator,'author obligation must reach its normal domain owner');
 stop=false;await run.advance({concurrency:1,priorityComparisonPurposeWorkId:investigator.id});stop=true;
 const returned=state.work.find(w=>w.id===investigator.id);assert.equal(returned.status,'evidence_ready');
 assert.equal(returned.operationState.calls.length,0);assert.equal(returned.operationState.controlReturns[0].kind,'author_decision_return');
 const author=state.work.find(w=>w.id==='review-resolution:r19:decision');assert.ok(author,'same-product joint author handoff missing');
 assert.equal(author.status,'ready');assert.equal(state.draftRef,original.draftRef);
 report.checks.push('same product zero-model aggregation and deterministic author-only handoff queue actual author; draft unchanged');await record();
 run=await make();const assessment=await run.finalAssessment();
 assert.equal(assessment.readyForRelease,false);assert.ok(assessment.semanticIssues.some(i=>i.workId===lossId&&i.requiredDecisions?.length));
 assert.deepEqual(state.work.find(w=>w.id===lossId),lossBefore);assert.equal(state.work.find(w=>w.id===author.id).status,'ready');
 report.checks.push('cold reopen keeps author pending and final approval blocked; no original failed verdict rewritten');await record();
 for(const variant of ['necessary_fact','requires_revision','missing_checks']){
   state=copy(original);const work=state.work.find(w=>w.id===lossId),body=await get(work.resultRef);
   if(variant==='missing_checks')body.value.checks=[];
   else if(variant==='requires_revision')body.value.checks[0].verdict='requires_revision';
   else {body.value.checks[0].dataQuestions[0].classification='necessary_fact';body.value.checks[0].requiredData=body.value.checks[0].requiredDecisions;body.value.checks[0].requiredDecisions=[];}
   work.resultRef=await store.put(body);run=await make();const picked=await run.requestFinalReviews();assert.equal(picked.reused.length,0,variant+' must not be treated as author-only');
 }
 report.checks.push('actual missing fact, adverse verdict and incomplete result still prevent reuse; no weakened fact gate');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await record();console.log(JSON.stringify({out,...report}));
