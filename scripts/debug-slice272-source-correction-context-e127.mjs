import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e126-live-current.json')),source=nav.workflowDirectory;
const out=await fs.mkdtemp(root+'build/slice272-source-correction-context-e127-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex');
const read=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const getInputs=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs;
let state,memory=new Map(),captured=null,stop=false;
const bytes=await fs.readFile(source+'/workflow.json'),originalHash=digest(bytes);
try{
 state=JSON.parse(bytes);state.events=state.events.filter(e=>e.type==='dispatch');
 const target=state.work.find(w=>w.id===nav.activeWorkId),owner=state.work.find(w=>w.id===nav.sourceOwnerWorkId);
 const correction=owner.inputs.sourceRepairStage.value.pendingClaimCorrections[0];
 const prior=state.work.find(w=>w.id===correction.reviewEvidenceId.replace(/^role:/u,''));
 const exact=prior.inputs.claim.value.exactText;
 if(process.argv.includes('--red')){
   const last=await read(target.operationState.calls.at(-1).requestRef);
   assert.ok(getInputs(last).sourceCorrectionTargetContext?.value?.assertions.some(a=>a.exactText===exact),
     'Real correction reviewer did not receive the exact assertion being retracted');
 }else{
 const get=async ref=>memory.has(ref)?copy(memory.get(ref)):read(ref);
 const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
   put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
 const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e127-correction-subject',
   laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
   shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
   deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('Provider forbidden in engineering');}}});
 const save=async()=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
   await fs.writeFile(out+'/checkpoint.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));};
 const mark=async name=>{report.checks.push(name);await save();console.log(name);};
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured.roleCommunication.workId,target.id);
 const context=getInputs(captured).sourceCorrectionTargetContext?.value;
 assert.ok(context,'Same Product still omits the original correction subject');
 assert.deepEqual(context.assertions.map(a=>a.exactText),[exact]);
 assert.equal(context.independentEvidence,false);assert.equal(context.prescribedVerdict,null);
 assert.equal(context.assertions[0].sourceEvidenceId,'role:'+owner.experimentReviewOf);
 assert.equal(captured.responseFormat.schema.properties.checks.items.properties.dataQuestions.maxItems,0);
 assert.ok(!captured.promptNodes.some(n=>n.kind==='authoritative_decision_facts'));
 assert.equal(state.draftRef,nav.draftRef);assert.equal(report.providerCalls,0);
 await mark('same-product-exact-original-assertion-context-without-verdict-or-new-question-authority');
 const {projectRosterSourceCorrectionTargetContextV1}=await import('../packages/roster-strategist/roster-source-scope-extension-v1.mjs');
 const currentPrior=state.work.find(w=>w.id===prior.id);
 const previous=currentPrior.materialClaimReviewOf;currentPrior.materialClaimReviewOf='another-author';
 assert.equal(projectRosterSourceCorrectionTargetContextV1({state,workId:target.id}),null);
 currentPrior.materialClaimReviewOf=previous;
 await mark('wrong-author-correction-subject-is-not-guessed');
 const first=copy(captured),cold=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint.json.gz')));
 state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;run=await make();
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured.contextHash,first.contextHash);
 assert.deepEqual(getInputs(captured).sourceCorrectionTargetContext,getInputs(first).sourceCorrectionTargetContext);
 assert.equal(state.draftRef,nav.draftRef);assert.equal(report.providerCalls,0);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);
 await mark('cold-product-retains-exact-subject-reads-draft-and-original-D');
 }
 report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
