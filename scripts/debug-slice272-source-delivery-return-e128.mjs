import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e127-live-current.json')),source=nav.workflowDirectory;
const previous=root+'build/slice272-source-delivery-e128-9wygz7',out=await fs.mkdtemp(root+'build/slice272-source-delivery-return-e128-');
const report={checks:[],reusedPassedEvidence:previous+'/result.json',providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex');
const read=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const originalHash=digest(await fs.readFile(source+'/workflow.json'));
const saved=JSON.parse(gunzipSync(await fs.readFile(previous+'/same-product-paid-reply-completes-with-original-negative-verdict-no-extra-reads-or-provider.json.gz')));
let state=saved.state,memory=new Map(saved.memory),captured=null,stop=false;
const warm=copy(state.work.find(w=>w.id===nav.activeWorkId));
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):read(ref);
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e128-source-delivery',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const save=async name=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
 if(name)await fs.writeFile(out+'/'+name+'.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));};
const mark=async name=>{report.checks.push(name);await save(name);console.log(name);};
try{
 let run=await make();
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.reviewRootId});
 assert.ok(captured===null,'Completed atomic rejection still asks a model to restate the parent review before returning to author');
 const parent=state.work.find(w=>w.id===nav.reviewRootId);
 assert.equal(parent.status,'evidence_ready');
 const composed=await get(parent.resultRef);
 assert.equal(composed.value.sourceFidelityAggregation?.origin,'host_composed_completed_source_checks');
 assert.equal(composed.value.sourceFidelityAggregation.coverageAssessed,false);
 const owner=state.work.find(w=>w.experimentReviewOf===nav.sourceOwnerWorkId&&w.inputs?.sourceRepairStage?.value?.phase==='source_claim_correction');
 assert.ok(owner,'No local author was created for completed source contradiction');
 assert.ok(owner.inputs.sourceRepairStage.value.pendingClaimCorrections.some(c=>c.reviewEvidenceId==='role:'+nav.activeWorkId));
 assert.equal(state.draftRef,nav.draftRef);assert.equal(report.providerCalls,0);
 await mark('failed-source-host-fanin-to-local-author-without-coverage-model-or-new-experiment');
 if(!process.argv.includes('--parent-red')){
 const cold=JSON.parse(gunzipSync(await fs.readFile(previous+'/saved-original-request-qualifies-paid-reply-without-reset-or-new-dispatch.json.gz')));
 state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;run=await make();
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.activeWorkId});
 let actual=state.work.find(w=>w.id===nav.activeWorkId);
 assert.equal(actual.status,'evidence_ready');assert.equal(actual.resultRef,warm.resultRef);
 assert.equal(actual.operationState.calls.length,warm.operationState.calls.length);
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.reviewRootId});
 assert.equal(captured,null);assert.equal(state.work.find(w=>w.id===nav.reviewRootId).resultRef,parent.resultRef);
 assert.ok(state.work.some(w=>w.id===owner.id&&w.inputs?.sourceRepairStage?.value?.phase==='source_claim_correction'));
 assert.equal(state.draftRef,nav.draftRef);assert.equal(report.providerCalls,0);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);
 await mark('cold-product-same-negative-verdict-parent-return-original-D-unchanged');
 }
 report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;await save('failure');}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
