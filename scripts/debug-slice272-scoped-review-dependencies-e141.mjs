// WITHDRAWN DIAGNOSTIC — do not rerun. The positive assertion assumes unchanged r27→r29 text,
// disproved by build/e141-withdrawn-premise.json (r28 changed summary and component purposes).
// No production reuse defect was proven; no production reuse code was changed.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {selectReusableRosterReviewsV1} from '../packages/roster-strategist/roster-review-reuse-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e140-current.json'));
const source=nav.workflowDirectory,bytes=await fs.readFile(source+'/workflow.json');
const digest=v=>createHash('sha256').update(v).digest('hex'),originalHash=digest(bytes);
const out=await fs.mkdtemp(root+'build/slice272-scoped-review-e141-');
let state=JSON.parse(bytes),memory=new Map();
state.events=state.events.filter(e=>e.type==='dispatch');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0,
 fixture:'Original D r29 read-only. Same Product review scheduling and saved actual reviewer/source receipts. Negative injections are engineering faults, not Native or model evidence.'};
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async s=>{state=copy(s)},get,
 put:async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e141-scoped-reuse',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>true,deliberation:{deliberate:async()=>{throw Error('REAL_OR_INJECTED_MODEL_NOT_ALLOWED');}}});
const mark=async name=>{report.checks.push(name);await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
 await fs.writeFile(out+'/checkpoint.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],report})));
 console.log(name);};
const target='final-review:r29:component_choices:check:1',priorId='final-review:r27:component_choices:check:1';
try{
 assert.equal(state.draftRevision,29);
 const prior=state.work.find(w=>w.id===priorId),mapBefore=copy(state.work.find(w=>w.id==='final-review:r29:map_and_arrival'));
 const callsBefore=state.work.reduce((n,w)=>n+(w.operationState?.calls?.length??0),0),draftBefore=state.draftRef;
 let run=await make();const first=await run.requestFinalReviews();
 await fs.writeFile(out+'/review-selection.json',JSON.stringify(first,null,2));
 assert.ok(first.reused.some(r=>r.appliesToWorkId===target),
  'Unchanged supported inventory review is invalidated solely by unrelated historical map questions');
 const actual=state.work.find(w=>w.id===target);
 assert.equal(actual.reviewDependencyReuse.originResultRef,prior.resultRef);
 assert.equal(actual.status,'evidence_ready');
 assert.deepEqual(await get(actual.resultRef),await get(prior.resultRef));
 assert.deepEqual(state.work.find(w=>w.id===mapBefore.id),mapBefore);
 assert.equal(state.acceptanceGranted,false);assert.equal(state.draftRef,draftBefore);
 assert.equal(state.work.reduce((n,w)=>n+(w.operationState?.calls?.length??0),0),callsBefore);
 await mark('same-product-reuses-unchanged-inventory-original-receipt-without-new-call-or-map-review');
 const readiness=await run.readiness();
 const select=(s=state,read=get,assignment=actual)=>selectReusableRosterReviewsV1({state:s,readiness,
  assignments:[assignment],readArtifact:read,
  readDependencies:async id=>s.reads.filter(r=>r.consumer===id)});
 const rawRefs=new Set(prior.operationState.calls.map(c=>c.requestRef));
 const rawRead=async ref=>{const body=await get(ref);if(!rawRefs.has(ref))return body;
  const request=copy(body),node=request.promptNodes.find(n=>n.kind==='workflow_role_assignment'&&n.workId===prior.id);
  assert.ok(node);node.inputs.reviewScope.value=copy(prior.inputs.reviewScope.value);return request;};
 const raw=await select(state,rawRead);assert.equal(raw.reused.length,0);
 assert.ok(raw.invalidated.some(r=>r.reason==='review_carried_history_was_delivered'));
 const changed=copy(actual);changed.inputs.review.value.obligations[0].question+=' ENGINEERING FAULT: changed obligation';
 assert.equal((await select(state,get,changed)).reused.length,0);
 const assigned=copy(actual);assigned.inputs.reviewScope.value.obligations[0].originQuestionIds=['engineering-assigned-history'];
 assigned.inputs.review.value.obligations=copy(assigned.inputs.reviewScope.value.obligations);
 assert.equal((await select(state,get,assigned)).reused.length,0);
 const sourceRow=state.evidence.find(e=>e.kind==='tool_receipt');assert.ok(sourceRow);
 const missing={...state,evidence:state.evidence.filter(e=>e.artifactRef!==sourceRow.artifactRef)};
 assert.equal((await select(missing)).reused.length,0);
 await mark('delivered-history-assigned-obligation-and-missing-original-facts-still-invalidate');
 const cold=JSON.parse(gunzipSync(await fs.readFile(out+'/checkpoint.json.gz')));state=cold.state;memory=new Map(cold.memory);
 run=await make();await run.requestFinalReviews();
 const after=state.work.find(w=>w.id===target);
 assert.equal(after.reviewDependencyReuse.originResultRef,prior.resultRef);
 assert.deepEqual(state.work.find(w=>w.id===mapBefore.id),mapBefore);
 assert.equal(state.work.reduce((n,w)=>n+(w.operationState?.calls?.length??0),0),callsBefore);
 assert.equal(state.acceptanceGranted,false);assert.equal(state.draftRef,draftBefore);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);
 await mark('cold-product-reuse-keeps-original-judgment-current-map-and-production-bytes');report.pass=true;
}catch(error){await fs.writeFile(out+'/failure-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],report})));
 report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,6)};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
