import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {projectRosterWorkflowReviewContextV1} from '../packages/roster-strategist/roster-workflow-review-context-v1.mjs';
import {prepareRosterMapReviewNavigationV1} from '../packages/roster-strategist/roster-role-communication-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const source=JSON.parse(await fs.readFile(root+'build/e134-current.json')).workflowDirectory;
const task=JSON.parse(await fs.readFile(root+'build/e135-owner-task.json'));
const out=await fs.mkdtemp(root+'build/slice272-map-owner-e135-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const productOnly=process.argv.includes('--product-only');
if(productOnly)report.reusedChecks={source:'build/slice272-map-owner-e135-TS7OKr/result.json',checks:['real-gap-current-original-facts-scope-and-navigation-boundaries']};
const digest=v=>createHash('sha256').update(v).digest('hex');
const original=await fs.readFile(source+'/workflow.json'),originalHash=digest(original);
let state=JSON.parse(original),memory=new Map(),stop=false,captured=null;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e135-map-owner',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const assigned=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const geometry=inputs=>Object.values(inputs).find(v=>v.source==='evidence'&&v.evidenceNumber===1570&&v.pointer==='/receipt/deploymentGeometry');
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 let run=await make();await run.requestDecision(task);
 const target=state.work.find(w=>w.id===task.id),assignment={...copy(target),workId:target.id,scope:state.scope};
 const receipt=await get('8f89a062f41f0f58392e5fb57318b5c5667dfde8e3c22b340b03526e832a3d54');
 if(!productOnly){
 const inputs=await projectRosterWorkflowReviewContextV1({assignment,state,readArtifact:get});
 assert.ok(geometry(inputs),'Map decision owner still receives review opinions without the existing current geometry');
 assert.deepEqual(geometry(inputs).value,receipt.receipt.deploymentGeometry);
 assert.ok(Object.values(inputs).some(v=>v.evidenceNumber===1570&&v.pointer==='/toolProofScope'&&v.status==='read'));
 assert.equal(inputs.currentMapEvidenceBoundary.value.geometryProvesJointArrival,false);
 const wrong=copy(assignment);wrong.inputs.reviewResolutionAuthorization.value.domains=[{domain:'component_choices'}];
 const wrongState=copy(state);wrongState.work[wrongState.work.findIndex(w=>w.id===target.id)]=wrong;
 assert.equal(geometry(await projectRosterWorkflowReviewContextV1({assignment:wrong,state:wrongState,readArtifact:get})),undefined);
 const mismatch=copy(state);mismatch.scope.map='other-map';
 assert.equal(geometry(await projectRosterWorkflowReviewContextV1({assignment,state:mismatch,readArtifact:get})),undefined);
 const oldRequest=JSON.parse(await fs.readFile(source+'/artifacts/299414d65b6bff4d0bd3999cce49531c2e863752b997ad73917d2acc648f2e7f.json'));
 const directory=state.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings??{}).every(([k,v])=>state.scope[k]===v)?'current':'historical'}));
 const nav=await prepareRosterMapReviewNavigationV1({request:oldRequest,directory,scope:state.scope,readArtifact:get});
 const node=nav.promptNodes.find(n=>n.kind==='map_geometry_source_navigation');
 assert.equal(node.entries.find(e=>e.evidenceNumber===1570).bodyRead,false);
 assert.equal(node.evidenceBodiesRead,false);assert.equal(node.entries.some(e=>e.evidenceNumber===1570),true);
 await mark('real-gap-current-original-facts-scope-and-navigation-boundaries');
 }
 await fs.writeFile(out+'/before-product.json.gz',gzipSync(JSON.stringify({state,memory:[...memory]})));
 const advanced=await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.ok(captured,JSON.stringify({advanced,target:state.work.find(w=>w.id===target.id)}));
 assert.equal(captured.roleCommunication.workId,target.id);
 assert.deepEqual(geometry(assigned(captured).inputs).value,receipt.receipt.deploymentGeometry);
 assert.deepEqual(assigned(captured).inputs.reviewIssues.value,task.inputs.reviewIssues.value);
 assert.equal(assigned(captured).inputs.currentMapEvidenceBoundary.value.geometryProvesJointArrival,false);
 assert.equal(captured.responseFormat.outputContractRef.id,'roster.workflow_strategy_decision');
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('same-product-exact-geometry-proof-scope-and-original-questions-delivered');
 const coldBytes=gzipSync(JSON.stringify({state,memory:[...memory]}));await fs.writeFile(out+'/cold.json.gz',coldBytes);
 const first=copy(captured),cold=JSON.parse(gunzipSync(coldBytes));state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;
 run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.deepEqual(geometry(assigned(captured).inputs),geometry(assigned(first).inputs));
 assert.deepEqual(captured.responseFormat,first.responseFormat);
 assert.deepEqual(assigned(captured).inputs.reviewIssues,assigned(first).inputs.reviewIssues);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.providerCalls,0);
 await mark('cold-delivery-identical-original-D-unchanged');report.pass=true;
}catch(error){await fs.writeFile(out+'/failure-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
