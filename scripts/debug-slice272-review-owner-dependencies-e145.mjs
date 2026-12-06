import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {projectRosterWorkflowReviewContextV1} from '../packages/roster-strategist/roster-workflow-review-context-v1.mjs';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const source=JSON.parse(await fs.readFile(root+'build/e144-current.json')).workflowDirectory;
const targetId='review-resolution:r29:decision';
const out=await fs.mkdtemp(root+'build/slice272-review-owner-dependencies-e145-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex'),original=await fs.readFile(source+'/workflow.json'),originalHash=digest(original);
let state=JSON.parse(original),memory=new Map(),stop=false,captured=null;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e145-review-owner',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const assigned=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const geometry=inputs=>Object.entries(inputs).filter(([k])=>/^currentMapGeometry/.test(k)).map(([,v])=>v);
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const target=state.work.find(w=>w.id===targetId);assert.equal(target.status,'ready');
 const assignment={...copy(target),workId:target.id,scope:state.scope};
 assert.equal(assignment.inputs.reviewResolutionAuthorization.value.domains.some(d=>d.domain==='map_and_arrival'),false);
 const entry=state.evidence[1558],receipt=await get(entry.artifactRef);
 const expected=receipt.operation==='map_deployment'?receipt.receipt.deploymentGeometry:receipt.receipt;
 const inputs=await projectRosterWorkflowReviewContextV1({assignment,state,readArtifact:get});
 assert.ok(geometry(inputs).some(row=>row.evidenceNumber===1559),'Actual continuity review-return author still loses its explicitly cited current map facts because the domain is not map_and_arrival');
 assert.deepEqual(geometry(inputs).find(row=>row.evidenceNumber===1559).value,expected);
 assert.equal(inputs.currentMapEvidenceBoundary.value.geometryProvesJointArrival,false);
 assert.ok(Object.values(inputs).some(v=>v.evidenceNumber===1559&&v.pointer==='/toolProofScope'&&v.status==='read'));
 const checkVariant=async mutate=>{const variant={...state,scope:{...state.scope},work:state.work.map(v=>v.id===targetId?copy(v):v)};mutate(variant);const a={...variant.work.find(v=>v.id===targetId),workId:targetId,scope:variant.scope};return projectRosterWorkflowReviewContextV1({assignment:a,state:variant,readArtifact:get});};
 assert.equal(geometry(await checkVariant(s=>{s.scope.map='wrong-map';})).length,0);
 assert.equal(geometry(await checkVariant(s=>{s.work.find(v=>v.id===targetId).role='roster_workflow_fact_summary';})).length,0);
 assert.equal(geometry(await checkVariant(s=>{const x=s.work.find(v=>v.id===targetId);for(const k of Object.keys(x.inputs))if(/^domainReview/.test(k))delete x.inputs[k];})).length,0);
 assert.equal(geometry(await checkVariant(s=>{s.work=s.work.map(v=>v.id.startsWith('final-review:r29:')?{...v,status:'ready'}:v);})).length,0);
 assert.equal(geometry(await checkVariant(s=>{const x=s.work.find(v=>v.id===targetId);x.inputs.reviewResolutionAuthorization.value.domains=x.inputs.reviewResolutionAuthorization.value.domains.map(d=>({...d,reviewId:'wrong-review'}));})).length,0);
 await mark('actual-owner-gap-exact-cited-map-proof-and-role-scope-review-identity-boundaries');
 state.events=state.events.filter(e=>e.type==='dispatch');
 await fs.writeFile(out+'/before-product.json.gz',gzipSync(JSON.stringify({state,memory:[...memory]})));
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:targetId});
 assert.equal(captured?.roleCommunication.workId,targetId);
 const delivered=geometry(assigned(captured).inputs).find(v=>v.evidenceNumber===1559);
 assert.deepEqual(delivered.value,expected);assert.equal(delivered.status,'read');
 assert.ok(captured.promptNodes.find(n=>n.kind==='citation_access').directlyReadEvidenceNumbers.includes(1559));
 assert.equal(assigned(captured).inputs.currentMapEvidenceBoundary.value.geometryProvesJointArrival,false);
 assert.equal(captured.roundKind,'roster_workflow_strategy_decision');
 const reviews=copy(assigned(captured).inputs.reviewIssues),format=copy(captured.responseFormat),facts=copy(delivered);
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 await mark('same-product-current-owner-receives-original-map-and-proof-as-read');
 const bytes=gzipSync(JSON.stringify({state,memory:[...memory]}));await fs.writeFile(out+'/cold.json.gz',bytes);
 const cold=JSON.parse(gunzipSync(bytes));state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;
 run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:targetId});
 assert.deepEqual(geometry(assigned(captured).inputs).find(v=>v.evidenceNumber===1559),facts);
 assert.deepEqual(captured.responseFormat,format);assert.deepEqual(assigned(captured).inputs.reviewIssues,reviews);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);assert.equal(report.providerCalls,0);
 await mark('cold-owner-delivery-review-issues-and-original-D-preserved');report.pass=true;
}catch(error){await fs.writeFile(out+'/failure-state.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
