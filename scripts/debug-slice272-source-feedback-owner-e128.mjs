import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createRosterDecisionWorkspaceRunV1} from '../packages/roster-planning-workspace/roster-decision-workspace-run-v1.mjs';
import {rosterSourceReviewRepairStageV1} from '../packages/roster-strategist/roster-experiment-source-repair-v1.mjs';
import {projectRosterSourceCorrectionTargetContextV1} from '../packages/roster-strategist/roster-source-scope-extension-v1.mjs';
const root=new URL('../',import.meta.url).pathname,copy=structuredClone;
const nav=JSON.parse(await fs.readFile(root+'build/e128-current.json')),source=nav.workflowDirectory;
const out=await fs.mkdtemp(root+'build/slice272-source-feedback-owner-e128-');
const report={checks:[],providerCalls:0,nativeCalls:0,originalWrites:0};
const digest=v=>createHash('sha256').update(v).digest('hex');
const read=async ref=>JSON.parse(await fs.readFile(source+'/artifacts/'+ref+'.json'));
const bytes=await fs.readFile(source+'/workflow.json'),originalHash=digest(bytes);
let state=JSON.parse(bytes),memory=new Map(),captured=null,stop=false;
state.events=state.events.filter(e=>e.type==='dispatch');
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):read(ref);
const store={load:async()=>copy(state),save:async v=>{state=copy(v)},get,
 put:async v=>{const ref=digest(JSON.stringify(v));memory.set(ref,copy(v));return ref;}};
const make=()=>createRosterDecisionWorkspaceRunV1({workflowStore:store,scope:state.scope,sessionId:'e128-source-feedback',
 laboratory:{labDescriptor:()=>({sourceStateHash:state.scope.source,rulesRuntimeHash:state.scope.rules})},
 shouldStopReadQuery:()=>stop,onRequest:r=>{captured=copy(r);stop=true;},
 deliberation:{deliberate:()=>{report.providerCalls++;assert.fail('No Provider in engineering');}}});
const save=async name=>{await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
 if(name)await fs.writeFile(out+'/'+name+'.json.gz',gzipSync(JSON.stringify({state,memory:[...memory],captured})));};
const mark=async name=>{report.checks.push(name);await save(name);console.log(name);};
try{
 const target=state.work.find(w=>w.id===nav.nextAuthor.id),inputs=copy(target.inputs);
 for(const [key,input]of Object.entries(inputs))if(key==='sourceReview'||/^failedSourceClaim\d+$/u.test(key)){
   const entry=state.evidence.find(e=>e.id===input.id);assert.ok(entry);
   inputs[key]={...input,evidenceId:input.id,status:'read',value:await get(entry.artifactRef)};
 }
 const stage=rosterSourceReviewRepairStageV1(inputs);
 assert.equal(stage.pendingClaimCorrections.length,1,'Host aggregate is duplicated as a second independent criticism');
 if(!process.argv.includes('--red')){
  assert.equal(stage.pendingClaimCorrections[0].reviewEvidenceId,'role:'+nav.sourceWorkId);
  const missing=copy(inputs);delete missing.failedSourceClaim0;
  assert.ok(rosterSourceReviewRepairStageV1(missing).pendingClaimCorrections.some(c=>c.reviewEvidenceId==='role:'+nav.reviewRootId),
    'Missing concrete child feedback must not be erased by the aggregate filter');
  const hypothetical={id:'fixture-e128-next-condition',role:'roster_workflow_final_review',bindings:target.bindings,
    materialClaimReviewOf:target.id,inputs:{question:{value:{scope:'one_added_scope_condition'}}}};
  const context=projectRosterSourceCorrectionTargetContextV1({state:{...state,work:[...state.work,hypothetical]},workId:hypothetical.id});
  assert.equal(context.assertions.length,1);assert.equal(context.assertions[0].originalReviewWorkId,nav.sourceWorkId);
  await mark('host-aggregate-not-an-extra-claim-missing-detail-retained-next-correction-subject-exact');
  let run=await make();
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
  assert.equal(captured.roleCommunication.workId,target.id);
  const node=captured.promptNodes.find(n=>n.kind==='source_review_repair_stage');
  const assigned=captured.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs.sourceRepairStage.value;
  assert.equal(node.phase,'source_claim_correction');assert.equal(node.pendingClaimCorrections.length,1);
  assert.equal(node.necessaryQuestions.length,0);
  assert.deepEqual(assigned,node);
  assert.equal(state.draftRef,nav.draftRef);assert.equal(report.providerCalls,0);
  await mark('same-product-author-receives-one-exact-correction-and-no-new-investigation');
  const first=copy(captured),cold=JSON.parse(gunzipSync(await fs.readFile(out+'/same-product-author-receives-one-exact-correction-and-no-new-investigation.json.gz')));
  state=cold.state;memory=new Map(cold.memory);captured=null;stop=false;run=await make();
  await run.advance({concurrency:1,priorityComparisonPurposeWorkId:target.id});
  assert.equal(captured.contextHash,first.contextHash);assert.equal(report.providerCalls,0);
  assert.equal(digest(await fs.readFile(source+'/workflow.json')),originalHash);
  await mark('cold-author-request-identical-original-D-unchanged');
 }
 report.pass=true;
}catch(error){report.pass=false;report.error={message:error.message,code:error.code,stack:error.stack?.split('\n').slice(0,5)};process.exitCode=1;await save('failure');}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
