import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const source=JSON.parse(await fs.readFile(root+'build/e129-current.json')).workflowDirectory;
const out=await fs.mkdtemp(root+'build/slice272-map-review-e131-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex'),copy=structuredClone;
const original=await fs.readFile(source+'/workflow.json'),originalHash=digest(original);
let state=JSON.parse(original),memory=new Map(),captured=null,stop=false;
state.events=state.events.filter(e=>e.type==='dispatch');
const target=state.work.find(w=>w.id==='final-review:r27:map_and_arrival');
assert.equal(target.status,'needs_model_choice');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e131-map-navigation',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const assigned=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const navigation=r=>r.promptNodes.find(n=>n.kind==='map_geometry_source_navigation');
const at=(v,p)=>p.split('/').slice(1).reduce((x,k)=>x[k.replaceAll('~1','/').replaceAll('~0','~')],v);
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
const mark=async name=>{report.checks.push(name);await save();console.log(name);};
try{
 const before=JSON.parse(await fs.readFile(source+'/artifacts/299414d65b6bff4d0bd3999cce49531c2e863752b997ad73917d2acc648f2e7f.json'));
 let run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.equal(captured?.roleCommunication.workId,target.id);
 await fs.writeFile(out+'/request.json.gz',gzipSync(JSON.stringify(captured)));
 assert.ok(navigation(captured),'Current map review has no typed configured-map source navigation');
 const nav=navigation(captured);
 const deployment=nav.entries.find(e=>e.operation==='map_deployment'&&e.evidenceNumber===1570);
 assert.ok(deployment,'Current exact deployment receipt must be discoverable');
 const entry=captured.roleCommunication.evidenceNumbers.find(e=>e.number===1570);
 const artifact=await get(entry.artifactRef);
 assert.equal(entry.artifactRef,'8f89a062f41f0f58392e5fb57318b5c5667dfde8e3c22b340b03526e832a3d54');
 for(const read of deployment.reads)assert.notEqual(at(artifact,read.pointer),undefined);
 assert.deepEqual(deployment.proofScope,artifact.toolProofScope);
 assert.equal(nav.evidenceBodiesRead,false);assert.equal(nav.acceptanceGranted,false);
 const oldMapNumber=captured.roleCommunication.evidenceNumbers.find(e=>e.artifactRef==='d9168893454b53f13e5bcd996af0b9bba3a6d4339e90e829c9d5b7ac2ca68c53')?.number;
 assert.ok(oldMapNumber);assert.equal(nav.entries.some(e=>e.evidenceNumber===oldMapNumber),false);
 assert.deepEqual(assigned(captured).inputs.review.value.obligations,assigned(before).inputs.review.value.obligations);
 assert.deepEqual(captured.responseFormat,before.responseFormat);
 for(const [key,value]of Object.entries(assigned(before).inputs))if(/^claim\d+$/.test(key))
  assert.deepEqual(assigned(captured).inputs[key].value,value.value);
 assert.ok(captured.promptNodes.find(n=>n.kind==='evidence_catalogue_search').querySemantics.sourceKinds.tool_receipt);
 await mark('same-product-current-map-source-handles-original-contract-unchanged');
 const {prepareRosterMapReviewNavigationV1}=await import('../packages/roster-strategist/roster-role-communication-v1.mjs');
 const directory=state.evidence.map((e,i)=>({...e,number:i+1,
  validity:Object.entries(e.bindings??{}).every(([k,v])=>state.scope[k]===v)?'current':'historical'}));
 const plain=copy(captured);plain.promptNodes=plain.promptNodes.filter(n=>n.kind!=='map_geometry_source_navigation');
 const mismatch=await prepareRosterMapReviewNavigationV1({request:plain,directory,
  scope:{...state.scope,map:'other-map'},readArtifact:get});
 assert.equal(navigation(mismatch).entries.length,0);
 const wrong=copy(plain);assigned(wrong).inputs.reviewScope.value.domainId='combat_and_losses';
 assert.equal(navigation(await prepareRosterMapReviewNavigationV1({request:wrong,directory,scope:state.scope,readArtifact:get})),undefined);
 const otherRole=copy(plain);assigned(otherRole).role='roster_workflow_fact_summary';
 assert.equal(navigation(await prepareRosterMapReviewNavigationV1({request:otherRole,directory,scope:state.scope,readArtifact:get})),undefined);
 await mark('wrong-binding-other-domain-and-other-role-not-promoted');
 const saved=gzipSync(JSON.stringify({state,memory:[...memory]}));await fs.writeFile(out+'/cold.json.gz',saved);
 const first=copy(captured),cold=JSON.parse(gunzipSync(saved));state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;
 run=await make();await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
 assert.deepEqual(navigation(captured),navigation(first));
 assert.deepEqual(captured.responseFormat,first.responseFormat);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.providerCalls,0);
 await mark('cold-product-same-navigation-original-D-unchanged');report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;}
await save();console.log(JSON.stringify({out,...report}));
