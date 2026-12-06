import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e127-live-current.json')),source=nav.workflowDirectory;
const out=await fs.mkdtemp(root+'build/slice272-source-delivery-e128-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex');
const read=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const bytes=await fs.readFile(source+'/workflow.json'),originalHash=digest(bytes);
let state=JSON.parse(bytes),memory=new Map(),captured=null,stop=false;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):read(ref);
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e128-source-delivery',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in this engineering gate');}}});
const save=async name=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
 if(name)await fs.writeFile(out+'/'+name+'.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));};
const mark=async name=>{report.checks.push(name);await save(name);console.log(name);};
try{
 let run=await make();
 await assert.doesNotReject(()=>run.revalidateRoleReply({workId:nav.activeWorkId,
  reason:'Concrete source-projection delivery defect; paid original input only, no model, no approval.'}),
  'Same Product cannot return already-delivered source citations without buying a fourth confirmation');
 await mark('saved-original-request-qualifies-paid-reply-without-reset-or-new-dispatch');
 if(!process.argv.includes('--red')){
 const prepared=JSON.parse(gunzipSync(await fs.readFile(out+'/saved-original-request-qualifies-paid-reply-without-reset-or-new-dispatch.json.gz')));
 const {projectRosterRequestCitationDeliveryV1}=await import('../packages/roster-strategist/roster-source-citation-delivery-v1.mjs');
 const request=await read(nav.latestRequestRef),assignment=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
 const projection=assignment.inputs.selectedSource1,original=projection.value;
 const number=request.roleCommunication.evidenceNumbers.find(e=>e.id===original.sourceEvidenceId).number;
 const small=()=>({...copy(request),promptNodes:[{kind:'workflow_role_assignment',inputs:{source:{
   ...copy(projection),value:{schema:original.schema,sourceEvidenceId:original.sourceEvidenceId,
    sourceArtifactRef:original.sourceArtifactRef,receiptScalars:{resultStatus:original.receiptScalars.resultStatus}}}}}]});
 let q=small(),delivery=await projectRosterRequestCitationDeliveryV1({request:q,directory:state.evidence,readArtifact:get,numbers:[number]});
 assert.deepEqual(delivery.rows.map(r=>r.pointer),['/receipt/resultStatus']);
 assert.equal(delivery.rows[0].wholeBodyDelivered,false);assert.equal(delivery.rows[0].factApproved,false);
 for(const mutation of [
   x=>{x.promptNodes=[];},
   x=>{x.promptNodes[0].inputs.source.value.receiptScalars={};},
   x=>{x.promptNodes[0].inputs.source.value.receiptScalars.resultStatus='invented';},
   x=>{x.promptNodes[0].inputs.source.value.sourceArtifactRef='wrong-source';},
 ]){
   q=small();mutation(q);
   assert.equal((await projectRosterRequestCitationDeliveryV1({request:q,directory:state.evidence,readArtifact:get,numbers:[number]})).rows.length,0);
 }
 const sourceId=original.sourceEvidenceId;
 q={...copy(request),promptNodes:[{kind:'exact_read_results',results:[{status:'read',evidenceId:sourceId,pointer:'/receipt/resultStatus',value:original.receiptScalars.resultStatus}]}]};
 assert.equal((await projectRosterRequestCitationDeliveryV1({request:q,directory:state.evidence,readArtifact:get,numbers:[number]})).rows[0].pointer,'/receipt/resultStatus');
 await mark('partial-fields-not-directory-omissions-altered-values-or-wrong-source-and-normal-direct-read');
 const before=copy(state.work.find(w=>w.id===nav.activeWorkId));
 await save('before-paid-revalidation');
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.activeWorkId});
 let actual=state.work.find(w=>w.id===nav.activeWorkId);
 assert.equal(actual.status,'evidence_ready');
 const outcome=await get(actual.resultRef);
 assert.equal(outcome.value.checks[0].verdict,'requires_revision');
 assert.equal(actual.operationState.calls.length,before.operationState.calls.length);
 assert.equal(actual.operationState.reads.length,before.operationState.reads.length);
 assert.equal(state.draftRef,nav.draftRef);assert.equal(report.providerCalls,0);
 const warmResult=actual.resultRef;
 await mark('same-product-paid-reply-completes-with-original-negative-verdict-no-extra-reads-or-provider');
 const ownerRevision=state.work.find(w=>w.experimentReviewOf===nav.sourceOwnerWorkId&&w.inputs?.sourceRepairStage?.value?.phase==='source_claim_correction');
 assert.ok(ownerRevision,'The failed source assertion must return to its fact author, not launch another investigation');
 assert.equal(ownerRevision.role,'roster_workflow_experiment_planner');
 assert.ok(ownerRevision.inputs.sourceRepairStage.value.pendingClaimCorrections.some(c=>c.reviewEvidenceId==='role:'+nav.activeWorkId));
 await mark('source-failure-fans-in-to-local-author-without-new-investigation-authority');
 state=prepared.state;memory=new Map(prepared.memory);captured=null;stop=false;run=await make();
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.activeWorkId});
 actual=state.work.find(w=>w.id===nav.activeWorkId);
 assert.equal(actual.resultRef,warmResult);assert.equal(actual.status,'evidence_ready');
 assert.equal(actual.operationState.calls.length,before.operationState.calls.length);
 assert.equal(state.draftRef,nav.draftRef);assert.equal(report.providerCalls,0);
 assert.ok(state.work.some(w=>w.id===ownerRevision.id&&w.inputs?.sourceRepairStage?.value?.phase==='source_claim_correction'));
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);
 await mark('cold-product-same-saved-reply-same-owner-original-D-unchanged');
 }
 report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
