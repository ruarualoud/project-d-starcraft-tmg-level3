// One real product-role turn against an immutable saved task. No production
// workflow writes, Native searches, games, auto retry, or hand-edited replies.
import fs from 'node:fs/promises';
import path from 'node:path';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterPlanningSecureDeliberationFactoryV1} from '../packages/roster-planning-workspace/roster-planning-secure-deliberation-factory-v1.mjs';
import {createRosterWorkflowProviderBoundaryV1} from '../packages/roster-planning-workspace/roster-workflow-provider-boundary-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const out=await fs.mkdtemp(path.join(root,'build/slice272-parameter-input-live-c12-'));
console.log(JSON.stringify({stage:'created',out}));
await fs.mkdir(path.join(out,'artifacts'));
const read=async ref=>JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
let state=JSON.parse(await fs.readFile(path.join(source,'workflow.json'),'utf8'));
const sourceIndex=process.argv.indexOf('--source-request');
const sourceRequestRef=sourceIndex<0?'ef957ef29fa76ae6887bf380a4b4a6892a2afb7488abec4d11acba3032166d77':process.argv[sourceIndex+1];
if(!/^[a-f0-9]{64}$/u.test(sourceRequestRef??''))throw Error('EXACT_SOURCE_REQUEST_REQUIRED');
const savedRequest=await read(sourceRequestRef);
const sent=savedRequest.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const work=state.work.find(w=>w.id===sent.workId),memory=new Map();
const allowSavedReads=process.argv.includes('--read-saved-evidence');
const assignment=allowSavedReads?await read(work.inputRef):{...sent,evidenceDirectory:state.evidence};
const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},
  get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
  put:async value=>{const ref=hash(value);if(!memory.has(ref)){
    await fs.writeFile(path.join(out,'artifacts',ref+'.json'),JSON.stringify(value,null,2),{flag:'wx'});
    memory.set(ref,structuredClone(value));}return ref;}};
let adapter,request,reply,events=0,calls=0;
try{
  // This reader has only an in-memory checkpoint and immutable source fallback;
  // no run_ready, room, Native or original-workflow mutation is exposed.
  const reader=allowSavedReads?await createRosterDecisionWorkflowV1({store,
    execute:async()=>{throw Error('ISOLATED_EVIDENCE_READER_CANNOT_EXECUTE');}}):null;
  adapter=await createRosterPlanningSecureDeliberationFactoryV1();
  const port=await createRosterWorkflowProviderBoundaryV1({factory:adapter.factory,sessionId:path.basename(out),
    runKind:'teach-framework',networkRecoveryPolicy:null,onEvent:async event=>{
      await fs.writeFile(path.join(out,`provider-event-${++events}.json`),JSON.stringify(event,null,2),{flag:'wx'});
    }});
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:path.basename(out),
    deliberation:{deliberate:async value=>{if(++calls>1)throw Error('SINGLE_REAL_TURN_ONLY');return port.deliberate(value);}},
    onRequest:async value=>{request=value;await fs.writeFile(path.join(out,'request.json'),JSON.stringify(value,null,2),{flag:'wx'});},
    onReply:async value=>{reply=value;await fs.writeFile(path.join(out,'reply.json'),JSON.stringify(value,null,2),{flag:'wx'});}});
  const result=await execute(assignment,
    {operationState:{version:1,turn:0,reads:structuredClone(work.operationState.reads),calls:[],pending:null},
      checkpointOperation:async value=>{await store.put({kind:'isolated_operation_checkpoint',value});},
      readEvidence:async(evidenceId,pointer)=>{if(!reader)throw Error('ONE_TURN_READ_NOT_EXECUTED');
        return reader.dispatch({type:'read_evidence',consumer:assignment.workId,evidenceId,pointer});}});
  const record={status:result.value?.failedWorkOrders?.length?'rejected':'returned',sourceRequestRef,
    result,usage:reply?.receipt?.usage??null,latencyMs:reply?.receipt?.latencyMs??null,
    promptBytes:request?Buffer.byteLength(JSON.stringify(request.promptNodes)):null,
    providerCalls:calls,nativeCalls:0,productionWrites:0,strategicEffectProven:false};
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(record,null,2),{flag:'wx'});
  console.log(JSON.stringify({stage:'finished',out,status:record.status,command:reply?.output?.command?.kind,usage:record.usage,latencyMs:record.latencyMs}));
}catch(error){
  await fs.writeFile(path.join(out,'failure.json'),JSON.stringify({code:error.code??error.message,detail:error.detail??null,
    dispatchOutcome:error.dispatchOutcome??null,providerCalls:calls,knownUsage:reply?.receipt?.usage??null,
    nativeCalls:0,productionWrites:0,automaticRetry:false},null,2),{flag:'wx'});
  console.log(JSON.stringify({stage:'failed',out,code:error.code??error.message}));process.exitCode=1;
}finally{await adapter?.close();}
