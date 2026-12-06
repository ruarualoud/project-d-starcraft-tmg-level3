// Captured B v5 was accepted as a design although Native cannot buy its ability.
// Exercise the actual role executor; no Provider, Native action or Run writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {assessRosterComparisonParticipantPreflightV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const originalBytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(originalBytes),memory=new Map();
const get=async ref=>memory.has(ref)?copy(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const put=async value=>{const ref=hash(value);memory.set(ref,copy(value));return ref;};
const work=state.work.find(w=>w.id==='product:strategy-hypothesis:v1:a8d913e6ec452ca2d6d6:purpose:v5');
assert.equal(work.resultRef,'468360791e93041c5d51dcce73e2c1b3ea01cd6e09a8ff5265f695dd7c75b73f');
const call=work.operationState.calls.at(-1),assignment=await get(work.inputRef),originalReply=await get(call.replyRef);
const replyHash=hash(originalReply),request=await get(call.requestRef),out=await fs.mkdtemp(root+'/build/slice272-design-submission-c12-');
// inputRef precedes role preparation; replay the exact hydrated inputs the last
// paid call saw, not the earlier assignment's unread source placeholders.
assignment.inputs=copy(request.promptNodes.find(n=>n.kind==='workflow_role_assignment').inputs);
let operation={...copy(work.operationState),revalidateReplyRef:call.replyRef,savedRevalidationRequestRef:call.requestRef},providerCalls=0;
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],failures:[]};
async function check(name,fn){
  if(process.argv.includes('--submission-only')&&!name.startsWith('actual paid'))return;
  if(process.argv.includes('--failed-only')&&name.startsWith('addressable selection'))return;
  try{await fn();report.checks.push(name);}catch(e){report.failures.push({name,message:e.message,stack:e.stack});}}
const store={get,put,load:async()=>copy(state)};
const control={get operationState(){return copy(operation);},checkpointOperation:async value=>{operation=copy(value);},
  readEvidence:async(id,pointer)=>{const e=assignment.evidenceDirectory.find(e=>e.id===id);assert(e);let value=await get(e.artifactRef);
    for(const token of pointer.split('/').slice(1)){const key=token.replaceAll('~1','/').replaceAll('~0','~');assert(Object.hasOwn(value,key));value=value[key];}
    return {status:'read',evidenceId:id,pointer,kind:e.kind,conditions:e.conditions??[],validity:e.validity,value};},
  publishContext:async(value,metadata={})=>{const ref=await put(value),id='offline-design-submission:'+ref;
    let index=assignment.evidenceDirectory.findIndex(e=>e.id===id);
    if(index<0){index=assignment.evidenceDirectory.length;assignment.evidenceDirectory.push({id,artifactRef:ref,title:metadata.title??'Offline context',
      kind:metadata.kind??'interpretation',validity:'current',bindings:copy(assignment.scope),conditions:metadata.conditions??[],availability:'available',readPaths:[]});}
    return {...assignment.evidenceDirectory[index],evidenceNumber:index+1,...(metadata.includeDirectory?{evidenceDirectory:copy(assignment.evidenceDirectory)}:{})};}};
await check('actual paid v5 is returned to local author correction before becoming a design result',async()=>{
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:request.sessionId,
    deliberation:{deliberate:async()=>{providerCalls++;throw Error('NO_PROVIDER');}}});
  const result=await execute(assignment,control);
  assert.equal(result.value.status,'needs_local_correction','invalid purchase was accepted as a finished design');
  const error=result.value.errors.find(e=>e.code==='comparison_design_participants_invalid');assert(error);
  assert.equal(error.diagnostic.status,'mismatch');
  assert.equal(error.diagnostic.arms.find(a=>a.arm==='alternative').error.code,'ARMY_BUILDER_CANDIDATE_UPGRADE_UNKNOWN');
  assert.equal(error.diagnostic.planApproved,false);assert.equal(result.continuation,true);
  assert.equal(operation.correction.originalReplyRef,call.replyRef);
  assert.deepEqual(operation.calls,work.operationState.calls);assert.equal(providerCalls,0);
});
await check('old accepted v5 receives exactly one source-fix continuation, new contract cannot renew it',async()=>{
  const draft=await get(state.draftRef),cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get}),queued=[];
  assert.equal(cycle.comparisonParticipantContractRepair,true);
  await progressRosterProductComparisonV1({run:{readArtifact:get,requestStrategicComparisonDesign:async x=>queued.push(x)},state,draft,cycle});
  assert.equal(queued.length,1);assert.equal(queued[0].previousPurposeWorkId,work.id);assert.equal(queued[0].designRevision,6);
  const modern=copy(state);modern.work.find(w=>w.id===work.id).participantContractVersion=3;
  const next=await assessRosterProductHypothesisCycleV1({state:modern,draft,readArtifact:get});
  assert.equal(next.comparisonParticipantContractRepair,false);
  const again=[];await progressRosterProductComparisonV1({run:{readArtifact:get,requestStrategicComparisonDesign:async x=>again.push(x)},state:modern,draft,cycle:next});
  assert.deepEqual(again,[]);
});
await check('addressable selection remains conditional and frozen enemy/expired sources still reject',async()=>{
  const original=await get(work.resultRef),candidate=copy(original),alternative=candidate.value.proposals[0].comparisonPurpose.participantConfigurationsByArm.alternative;
  alternative.find(u=>u.unitInstanceId==='marauder-1').upgrades=[{upgradeName:'Kinetic Foam'}];
  const readArtifact=ref=>ref===work.resultRef?copy(candidate):get(ref);
  const result=await assessRosterComparisonParticipantPreflightV1({state,work,readArtifact});
  assert.equal(result.status,'matched');assert.equal(result.alternativeLegalityChecked,false);assert.equal(result.planApproved,false);
  alternative.find(u=>u.unitInstanceId==='player2-raptor').compositionKind='small';
  assert.equal((await assessRosterComparisonParticipantPreflightV1({state,work,readArtifact})).status,'mismatch');
  assert.equal((await assessRosterComparisonParticipantPreflightV1({state:{...state,scope:{...state.scope,map:'different'}},work,readArtifact})).status,'stale_source');
});
assert.equal(hash(await get(call.replyRef)),replyHash);assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),originalBytes);
report.providerCalls=providerCalls;report.status=report.failures.length?'failed':'passed';
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
if(report.failures.length)process.exitCode=1;
