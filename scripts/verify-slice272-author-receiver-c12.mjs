// Actual paid A/B commands stopped after persistence, before reply consumption.
// Replay only local postprocessing in memory; never re-buy or approve the choice.
import fs from 'node:fs/promises';import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterUnissuedReadRoleRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dirs=[['A',root+'build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0'],
  ['B',root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7']];
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[],failures:[]};
const check=async(name,fn)=>{try{await fn();report.checks.push(name);}catch(e){report.failures.push({name,error:e.stack});}};
for(const [arm,dir]of dirs){
  let state=JSON.parse(await fs.readFile(dir+'/workflow.json','utf8'));const originalHash=hash(state);
  const work=state.work.find(w=>w.failure?.code==='Assignment to constant variable.'&&w.role==='roster_workflow_strategy_decision');assert(work);
  const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
  await check(arm+' completed paid command is eligible for zero-Provider local consumption',async()=>{
    const proof=await projectRosterUnissuedReadRoleRecoveryV1({state,work,readArtifact:get});assert(proof);
    assert.equal(proof.kind,'read_role_saved_reply');assert.equal(proof.replyRef,work.operationState.calls.at(-1).replyRef);
    assert.equal(proof.providerReplayed,false);assert.equal(proof.factsApproved,false);
    assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state,work:{...work,operationState:{...work.operationState,pending:{requestRef:'in-flight'}}},readArtifact:get}),null);
    assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state,work:{...work,failure:{...work.failure,code:'unrelated unknown failure'}},readArtifact:get}),null);
    const used={...work,interruptionRecoveries:[{kind:'read_role_saved_reply',replyRef:proof.replyRef}]};
    assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state,work:used,readArtifact:get}),null);
  });
  await check(arm+' real executor consumes original command without constant assignment failure',async()=>{
    const call=work.operationState.calls.at(-1),request=await get(call.requestRef),paid=await get(call.replyRef),raw=JSON.stringify(paid);
    const calls=structuredClone(work.operationState.calls),draft=state.draftRef,memory=new Map();
    work.status='ready';work.failure=null;work.operationState.revalidateReplyRef=call.replyRef;
    work.operationState.savedRevalidationRequestRef=call.requestRef;
    const store={load:async()=>structuredClone(state),save:async v=>{state=structuredClone(v);},
      get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):get(ref),
      put:async v=>{const ref=hash(v);memory.set(ref,structuredClone(v));return ref;}};
    const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'c12-author-receiver-offline',
      deliberation:{deliberate:async()=>{report.providerCalls++;throw Error('NO_PROVIDER');}}});
    const delivered=request.promptNodes.find(n=>n.kind==='workflow_role_assignment');
    const graph=await createRosterDecisionWorkflowV1({store,execute:(assignment,control)=>execute({
      ...assignment,inputs:structuredClone(delivered.inputs),scope:structuredClone(delivered.scope)},control)});
    await graph.dispatch({type:'run_ready',workIds:[work.id],concurrency:1});
    const after=state.work.find(w=>w.id===work.id);
    assert.notEqual(after.failure?.dispatchOutcome,'unknown',JSON.stringify(after.failure));
    assert(after.operationState.revalidations.some(r=>r.replyRef===call.replyRef));
    assert.deepEqual(after.operationState.calls,calls);assert.equal(state.draftRef,draft);
    assert.equal(JSON.stringify(await get(call.replyRef)),raw);assert.equal(report.providerCalls,0);
    assert.equal(hash(JSON.parse(await fs.readFile(dir+'/workflow.json','utf8'))),originalHash);
    report[arm]={status:after.status,failure:after.failure,semanticErrors:after.operationState.correction?.errors?.map(e=>e.code),
      originalPaidReplyRef:call.replyRef,formalPlanApproved:false};
  });
}
report.status=report.failures.length?'failed':'passed';process.exitCode=report.failures.length?1:0;
const out=await fs.mkdtemp(root+'build/slice272-author-receiver-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
