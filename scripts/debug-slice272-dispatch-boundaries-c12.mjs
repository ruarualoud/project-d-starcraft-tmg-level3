// Deterministic single-step checks for the live pause-before-dispatch defect.
// Real core + read-role; explicit injected replies, no external Provider/Rules.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const out=await fs.mkdtemp(path.join(path.resolve(import.meta.dirname,'..'),'build/slice272-dispatch-boundaries-c12-'));
const report={status:'running',checks:[],trace:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedReplies:true};
async function scenario(kind){
  let state=null,stopped=false,once=false,calls=0;const memory=new Map();
  const store={load:async()=>structuredClone(state),save:async value=>{state=structuredClone(value);},
    get:async ref=>structuredClone(memory.get(ref)),put:async value=>{
      const ref=hash(value);memory.set(ref,structuredClone(value));
      if(kind==='after_assignment'&&!once&&value.schema==='roster_decision_workflow_v1'&&value.workId){stopped=true;once=true;}
      return ref;
    }};
  const executor=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'c12-offline-boundary',shouldStop:()=>stopped,
    onRequest:async()=>{if(kind==='request_prepared'&&!once){stopped=true;once=true;}},
    onReply:async()=>{if(kind==='reply_received')stopped=true;},
    deliberation:{deliberate:async request=>{
      calls++;report.trace.push({scenario:kind,step:'injected_provider',call:calls,request});
      const output={action:'finish',publicReason:'离线注入：只读取已交付测试值，不是规则或策略证明。',reads:[],
        findings:[{statement:'注入来源的value为7。',status:'observed',evidenceNumbers:[1],conditions:['offline fixture only']}]};
      return {output,receipt:{providerKind:'offline_injection',paidProviderCall:false,trainingTruth:false,
        contextHash:request.contextHash,roundKind:request.roundKind,sessionId:request.sessionId,roundIndex:request.roundIndex,outputHash:hash(output)}};
    }}});
  const open=()=>createRosterDecisionWorkflowV1({store,execute:executor,shouldStop:()=>stopped});
  let core=await open();const scope={army:'a'.repeat(64),plan:'b'.repeat(64),source:'c'.repeat(64),rules:'d'.repeat(64),map:'e'.repeat(64)};
  await core.dispatch({type:'initialize',scope});
  await core.dispatch({type:'publish_evidence',id:'fixture',title:'明确注入的测试值',kind:'official_source',conditions:['offline fixture'],bindings:scope,value:{value:7}});
  await core.dispatch({type:'enqueue',work:['first','second'].map(id=>({id,role:'roster_workflow_fact_summary',bindings:scope,
    inputs:{question:{source:'literal',value:'仅汇总交付的测试值，不推导策略。'},fact:{source:'evidence',id:'fixture',pointer:''}}}))});
  if(kind==='before_queue')stopped=true;
  await core.dispatch({type:'run_ready',concurrency:1});
  const after=await core.inspect(),first=after.work.find(w=>w.id==='first'),second=after.work.find(w=>w.id==='second');
  report.trace.push({scenario:kind,step:'stopped_snapshot',calls,work:after.work,events:after.events});
  assert.equal(calls,kind==='reply_received'?1:0,'stop must prevent every unissued call, not wait until whole advance ends');
  assert.equal(second.status,'ready');assert.equal(second.attempt??0,0);
  assert.equal(first.operationState?.pending??null,null,'a prepared request is not an unknown-charge dispatch');
  assert.equal(first.failure??null,null,'pause is not model failure');
  if(kind==='reply_received'){
    assert.equal(first.status,'evidence_ready');assert.equal(first.operationState.calls.length,1);
    const saved=first.resultRef;stopped=false;core=await open();
    await core.dispatch({type:'run_ready',workIds:['second'],concurrency:1});
    const resumed=await core.inspect();assert.equal(resumed.work.find(w=>w.id==='first').resultRef,saved);
    assert.equal(calls,2,'cold continuation must not replay first paid/injected response');
  }else{
    assert.equal(first.status,'ready');const attempts=first.attempt??0;
    stopped=false;core=await open();await core.dispatch({type:'run_ready',workIds:['first'],concurrency:1});
    const resumed=await core.inspect(),done=resumed.work.find(w=>w.id==='first');
    assert.equal(calls,1);assert.equal(done.status,'evidence_ready');assert.equal(done.operationState.calls.length,1);
    assert.equal(done.attempt,attempts+1,'retained dispatch attempt history must not be cleared');
  }
  report.trace.push({scenario:kind,step:'cold_resume_complete',calls,acceptanceGranted:(await core.inspect()).acceptanceGranted});
}
for(const kind of ['before_queue','after_assignment','request_prepared','reply_received']){
  try{await scenario(kind);report.checks.push({step:kind,passed:true});}
  catch(error){report.checks.push({step:kind,passed:false,error:{code:error.code,message:error.message,detail:error.detail}});}
}
report.status=report.checks.every(c=>c.passed)?'passed':'failed';
await fs.writeFile(path.join(out,'result.json'),JSON.stringify({...report,trace:undefined},null,2));
await fs.writeFile(path.join(out,'step-trace.json'),JSON.stringify(report.trace,null,2));
console.log(JSON.stringify({out,...report,trace:undefined}));if(report.status!=='passed')process.exitCode=1;
