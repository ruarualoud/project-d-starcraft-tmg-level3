import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone,source=root+'/build/slice272-product-generation-v645-4NftZx/workspace/decision-workflows/decision-37ee784a-09e2-4719-b7ed-93ee954d71d2';
const bytes=await fs.readFile(source+'/workflow.json'),original=JSON.parse(bytes),out=await fs.mkdtemp(root+'/build/slice272-review-failure-fan-in-e62-');
const memory=new Map(),get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json','utf8'));
const negativeOnly=process.argv.includes('--negative-only');
let state=copy(original),stop=false;const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0},save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 const parentId='final-review:r20:component_choices',ids=[parentId+':check:1',parentId+':check:2'],before=ids.map(id=>copy(state.work.find(w=>w.id===id)));
 assert.ok(before.every(w=>w.reviewDependencyReuse&&w.status==='evidence_ready'));assert.equal(state.work.find(w=>w.id===parentId).status,'ready');
 const descriptor=state.work.findLast(w=>w.inputs?.tools?.value?.laboratory).inputs.tools.value,participants=await get(state.evidence.findLast(e=>e.id.startsWith('participant-source:')).artifactRef);
 const store={load:async()=>copy(state),save:async next=>{state=copy(next);},get,put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');memory.set(ref,copy(value));return ref;}};
 const deny=()=>{report.nativeCalls++;assert.fail('No Native/Builder');},restore=async({receipt})=>assert.equal(typeof receipt.branchStateHash,'string');
 const laboratory={...Object.fromEntries(descriptor.operations.map(o=>[o.method,deny])),labDescriptor:()=>copy(descriptor.laboratory),readParticipantConfigurations:()=>copy(participants),describeComparisonInterventions:()=>copy(descriptor.nativeInterventions),describeMapQueries:()=>copy(descriptor.mapQueries),captureComparisonSnapshot:deny,restoreHypotheticalBranch:restore,restoreNativeActionBranch:restore,restoreFormationSelectionBranch:restore,restoreProjectedScenarioBranch:restore};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e62-review-failure-fan-in',shouldStopReadQuery:()=>stop,laboratory,builderPort:{evaluateRosterCandidate:deny,enumerateArmyBuildingChoices:deny},createDraftContext:deny,createCandidateLaboratory:deny,deliberation:{deliberate:async()=>{report.providerCalls++;assert.fail('No model in fan-in');}}});
 let run;
 if(!negativeOnly){run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:parentId});stop=true;
 const parent=state.work.find(w=>w.id===parentId);report.after={status:parent.status,resultRef:parent.resultRef};
 assert.equal(parent.status,'evidence_ready','failed aggregate erased itself after revoking its passing inputs');const result=await get(parent.resultRef);assert.ok(result.value.checks.some(c=>c.verdict==='requires_revision'));
 for(const prior of before){const now=state.work.find(w=>w.id===prior.id);assert.equal(now.resultRef,prior.resultRef);assert.deepEqual(now.reviewDependencyReuse,prior.reviewDependencyReuse);assert.equal(now.status,'evidence_ready');}
 const assessment=await run.finalAssessment();assert.equal(assessment.readyForRelease,false);assert.ok(assessment.semanticIssues.some(i=>i.workId===parentId&&i.checkId&&i.requiredData?.length));
 report.checks.push('same-product aggregate and assessment retain concrete failed check and unchanged passing source proofs; release blocked');await save();
 const selection=await run.requestFinalReviews();assert.ok(!selection.scheduled.some(id=>ids.includes(id)));assert.equal(state.work.find(w=>w.id===parentId).resultRef,parent.resultRef);
 run=await make();const cold=await run.finalAssessment();assert.equal(cold.readyForRelease,false);assert.ok(cold.semanticIssues.some(i=>i.workId===parentId&&i.checkId&&i.requiredData?.length));assert.equal(state.work.find(w=>w.id===parentId).resultRef,parent.resultRef);assert.equal(report.providerCalls,0);
 report.checks.push('request scheduling and cold product reopen preserve failure for its resolver without repeating passed children');await save();
 }else{const prior=JSON.parse(await fs.readFile(root+'/build/slice272-review-failure-fan-in-e62-fmed96/result.json','utf8'));assert.equal(prior.checks.length,2);report.priorPassedEvidence='slice272-review-failure-fan-in-e62-fmed96';stop=true;}
 const stable=copy(state);state.evidence.push({id:'e62-injected-native-change',kind:'tool_receipt',artifactRef:await store.put({injectedEngineeringFixture:true,newObservation:1}),title:'Concrete changed dependency negative',bindings:copy(state.scope),availability:'available',conditions:[],outline:[]});
 run=await make();const changed=await run.requestFinalReviews();assert.equal(changed.reused.length,0);assert.ok(ids.every(id=>!state.work.find(w=>w.id===id).reviewDependencyReuse));assert.equal(state.acceptanceGranted,false);
 report.checks.push('a real additional Native dependency still withdraws old derived approvals; no global exemption');
 state=copy(stable);const draft=await get(state.draftRef);draft.plan.componentPurposes[0].publicPurposeText+=' Injected changed claim.';state.draftRef=await store.put(draft);run=await make();const edited=await run.requestFinalReviews();assert.ok(!edited.reused.some(x=>ids.includes(x.appliesToWorkId)));assert.equal(state.acceptanceGranted,false);
 report.checks.push('actual claim mutation still prevents reuse; old failed result never becomes acceptance');report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code,detail:error.detail,stack:error.stack?.split('\n').slice(0,8)};process.exitCode=1;}
assert.deepEqual(await fs.readFile(source+'/workflow.json'),bytes);await save();console.log(JSON.stringify({out,...report}));
