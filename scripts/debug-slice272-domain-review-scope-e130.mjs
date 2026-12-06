import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone,mode=process.argv[2];
const nav=JSON.parse(await fs.readFile(root+'build/e129-current.json')),source=nav.workflowDirectory;
const out=await fs.mkdtemp(root+'build/slice272-domain-review-e130-');
const report={mode,checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex');
const bytes=await fs.readFile(source+'/workflow.json'),originalHash=digest(bytes);
let state=JSON.parse(bytes),memory=new Map(),captured=null,stop=false;
state.events=state.events.filter(e=>e.type==='dispatch');
const target=state.work.find(w=>w.id==='final-review:r27:map_and_arrival');
assert.equal(target.status,'ready');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e130-domain-review',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const assigned=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const at=(v,p)=>p.split('/').slice(1).reduce((x,k)=>x[k.replaceAll('~1','/').replaceAll('~0','~')],v);
const readBackground=async(r,ref)=>{
 const entry=r.roleCommunication.evidenceNumbers.find(e=>e.number===ref.evidenceNumber);
 assert.ok(entry,'Background must be registered in ordinary evidence reader');
 return at(await get(entry.artifactRef),ref.pointer);
};
const save=async()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured.roleCommunication.workId,target.id);
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 await fs.writeFile(out+'/captured-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));
 const baseline=process.argv[3]?JSON.parse(gunzipSync(await fs.readFile(process.argv[3]+'/request.json.gz'))):null;
 report.currentQuestionCount=target.inputs.reviewScope.value.carriedQuestions.length;
 report.originalScopeChars=JSON.stringify(target.inputs.reviewScope.value).length;
 const input=assigned(captured).inputs;
 assert.equal(input.reviewScope.value.carriedQuestions,undefined,'Global historical obligations leaked into local map-review assignment');
 assert.equal(input.reviewScope.value.factBoundary,undefined);
 assert.equal(input.reviewScope.value.interpretationBoundary,undefined);
 const ctx=captured.promptNodes.find(n=>n.kind==='domain_review_context');
 assert.ok(ctx);assert.equal(ctx.workId,target.id);
 assert.deepEqual(input.review.value.obligations,assigned(baseline??captured).inputs.review.value.obligations);
 assert.deepEqual(input.reviewScope.value.claimPaths,target.inputs.reviewScope.value.claimPaths);
 const original=await readBackground(captured,ctx.originalScope);
 assert.deepEqual(original,target.inputs.reviewScope.value);
 const bg=await readBackground(captured,input.decisionEvidenceDirectory);
 assert.deepEqual(bg,assigned(baseline??captured).inputs.decisionEvidenceDirectory);
 assert.equal(report.providerCalls,0);
 if(baseline){
  assert.deepEqual(captured.responseFormat,baseline.responseFormat,'Role output/permission must not change');
  for(const [key,val]of Object.entries(assigned(baseline).inputs))if(/^claim\d+$/.test(key))
   assert.deepEqual(input[key].value,val.value,'Actual assigned claim must stay unchanged');
 }
 await mark('same-product-domain-only-assignment-exact-background-and-output-contract');
 const {rosterReviewScopeDeliveredV1}=await import('../packages/roster-strategist/roster-atomic-review-v1.mjs');
 assert.equal(rosterReviewScopeDeliveredV1({request:captured,consumer:target,contract:target.inputs.reviewScope.value}),true);
 if(baseline)assert.equal(rosterReviewScopeDeliveredV1({request:baseline,consumer:target,contract:target.inputs.reviewScope.value}),true);
 const wrong=copy(captured);assigned(wrong).inputs.reviewScope.value.claimPaths=['/unrelated'];
 assert.equal(rosterReviewScopeDeliveredV1({request:wrong,consumer:target,contract:target.inputs.reviewScope.value}),false);
 const wrongOwner=copy(captured);wrongOwner.promptNodes.find(n=>n.kind==='domain_review_context').workId='wrong';
 assert.equal(rosterReviewScopeDeliveredV1({request:wrongOwner,consumer:target,contract:target.inputs.reviewScope.value}),false);
 await mark('old-and-projected-delivery-identity-accepted-wrong-scope-or-owner-rejected');
 const coldBytes=gzipSync(JSON.stringify({state,memory:[...memory]}));
 await fs.writeFile(out+'/cold.json.gz',coldBytes);
 const first=copy(captured),cold=JSON.parse(gunzipSync(coldBytes));
 state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;run=await make();
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured.roleCommunication.workId,target.id);
 assert.deepEqual(captured.responseFormat,first.responseFormat);
 assert.deepEqual(assigned(captured).inputs.reviewScope,assigned(first).inputs.reviewScope);
 assert.deepEqual(await readBackground(captured,captured.promptNodes.find(n=>n.kind==='domain_review_context').originalScope),original);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.providerCalls,0);
 await mark('cold-same-scope-retrievable-history-original-D-unchanged');
 report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
