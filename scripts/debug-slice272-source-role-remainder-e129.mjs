import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {projectRosterExperimentOperationCommandV1} from '../packages/roster-strategist/roster-experiment-operation-command-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e128-current.json')),source=nav.workflowDirectory;
const prior=root+'build/slice272-source-role-e129-tWvpm7';
const saved=JSON.parse(gunzipSync(await fs.readFile(prior+'/failure.json.gz')));
const out=await fs.mkdtemp(root+'build/slice272-source-role-remainder-e129-');
const report={checks:[],reuses:prior,providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex');
const read=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const originalHash=digest(await fs.readFile(source+'/workflow.json'));
let state=saved.state,memory=new Map(saved.memory),captured=saved.captured,stop=false;
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):read(ref);
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e129-source-role',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const save=async name=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
 if(name)await fs.writeFile(out+'/'+name+'.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));};
const mark=async name=>{report.checks.push(name);await save(name);console.log(name);};
const assignment=r=>r.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const node=(r,k)=>r.promptNodes.find(n=>n.kind===k);
const at=(body,pointer)=>pointer.split('/').slice(1).reduce((v,k)=>v[k.replaceAll('~1','/').replaceAll('~0','~')],body);
async function deferredBody(r,input){
 const entry=r.roleCommunication.evidenceNumbers.find(e=>e.number===input.evidenceNumber);
 assert.ok(entry);return at(await get(entry.artifactRef),input.pointer);
}
try{
 // Prior checks reached the valid local-return mapper; do not prepare Product
 // or re-run the already passed input/background/unauthorized-command checks.
 const conclusion={status:'blocked',answer:'Engineering fixture only: return an exact unresolved local source conflict.',
  evidenceNumbers:[],nativeFacts:[],conditions:['No observation, strategic conclusion or approval is asserted.'],hypothesisAssessments:[]};
 const valid=projectRosterExperimentOperationCommandV1({request:captured,output:{
  publicReason:'Engineering fixture local return',unresolvedQuestions:['Exact source conflict retained'],
  command:{kind:'conclude',conclusion}}});
 assert.deepEqual(valid.errors,[]);assert.equal(valid.output.action,'conclude');assert.deepEqual(valid.output.workOrders,[]);
 const old=JSON.parse(gunzipSync(await fs.readFile(root+'build/slice272-source-feedback-owner-e128-RjbQz1/failure.json.gz'))).captured;
 report.promptCharsBefore=JSON.stringify(old.promptNodes).length;
 report.promptCharsAfter=JSON.stringify(captured.promptNodes).length;
 await mark('saved-product-local-input-and-output-mapper-complete');
 const first=copy(captured),bg=await deferredBody(first,assignment(first).inputs.authoritativeDecisionFacts);
 captured=null;stop=false;const run=await make();
 await run.advance({concurrency:1,priorityComparisonPurposeWorkId:nav.nextAuthor.id});
 assert.equal(captured.roleCommunication.workId,nav.nextAuthor.id);
 assert.deepEqual(captured.responseFormat,first.responseFormat);
 for(const kind of ['source_review_repair_stage','role_responsibility_boundary','experiment_operation_command'])
  assert.deepEqual(node(captured,kind),node(first,kind));
 for(const key of ['previousMethod','failedSourceClaim0','rejectedConclusion'])
  assert.deepEqual(assignment(captured).inputs[key],assignment(first).inputs[key]);
 assert.deepEqual(await deferredBody(captured,assignment(captured).inputs.authoritativeDecisionFacts),bg);
 assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);
 assert.equal(report.providerCalls,0);
 await mark('cold-same-authority-and-claim-recoverable-background-original-D-unchanged');
 report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,4)};process.exitCode=1;await save('failure');}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));