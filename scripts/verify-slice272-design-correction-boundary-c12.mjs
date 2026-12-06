// Actual149 is a paid malformed reply, followed by a local null-handle crash
// BEFORE the next request. Use the real core and read-role request assembler.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterUnissuedReadRoleRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const dir=base+'/workspace/decision-workflows/native-design-owner-c12';
const raw=await fs.readFile(dir+'/workflow.json','utf8'),actual=JSON.parse(raw);
const work=actual.work.find(w=>w.id.endsWith(':purpose:v20'));
const out=await fs.mkdtemp(root+'/build/slice272-design-correction-boundary-c12-');
const report={providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
let memory=structuredClone(actual),captured=null;const payloads=new Map();
const store={load:async()=>structuredClone(memory),save:async state=>{memory=structuredClone(state);},
  get:async ref=>payloads.has(ref)?structuredClone(payloads.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8')),
  put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');payloads.set(ref,structuredClone(value));return ref;}};
try{
  assert.equal(work.failure.code,"Cannot read properties of null (reading 'byHandle')");
  const recovery=await projectRosterUnissuedReadRoleRecoveryV1({state:actual,work,readArtifact:store.get});
  assert.equal(recovery?.kind,'read_role_before_provider','saved149 continuation must recover without reissuing paid149');
  assert.equal(recovery.previousReplyRef,work.operationState.correction.originalReplyRef);
  const uncertain=structuredClone(work);uncertain.operationState.pending={dispatchKey:'ambiguous'};
  assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state:actual,work:uncertain,readArtifact:store.get}),null);
  const unrelated=structuredClone(work);unrelated.failure.code='unrelated_unknown_failure';
  assert.equal(await projectRosterUnissuedReadRoleRecoveryV1({state:actual,work:unrelated,readArtifact:store.get}),null);
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:'no-provider-c12',
    deliberation:{deliberate:()=>{throw Error('PROVIDER_FORBIDDEN');}},
    onRequest:async request=>{captured=structuredClone(request);throw Error('CAPTURED_BEFORE_PROVIDER');}});
  const core=await createRosterDecisionWorkflowV1({store,execute,reconcileReadOnlyInterruption:projectRosterUnissuedReadRoleRecoveryV1});
  const recovered=(await core.inspect()).work.find(w=>w.id===work.id);
  assert.equal(recovered.status,'ready');
  assert.deepEqual(recovered.operationState.calls,work.operationState.calls);
  assert.equal(recovered.operationState.consecutiveCorrections,work.operationState.consecutiveCorrections);
  await core.dispatch({type:'run_ready',workIds:[work.id],concurrency:1});
  assert.ok(captured,'actual non-review correction must reach the provider boundary, not null handles');
  const feedback=captured.promptNodes.find(n=>n.kind==='local_contract_feedback');
  assert.ok(feedback.errors.some(e=>e.code==='provider_output_invalid'));
  assert.equal(feedback.originalReplyRef,work.operationState.correction.originalReplyRef);
  const end=(await core.inspect()).work.find(w=>w.id===work.id);
  assert.equal(end.failure.code,'CAPTURED_BEFORE_PROVIDER');
  assert.deepEqual(end.operationState.calls,work.operationState.calls,'no paid replay or fabricated reply');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),raw);
  report.checks.push('actual149 safely resumes next correction preparation; unknown pending is not retried',
    'actual local-teach request assembler works without review handles',
    'original syntax diagnostic/reply/counters/calls retained; zero Provider/Native');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
