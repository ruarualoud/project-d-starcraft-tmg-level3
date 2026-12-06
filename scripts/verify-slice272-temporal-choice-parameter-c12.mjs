// Reproduce event2259 with its real paid input. Injected model replies only;
// never execute Native, call a Provider, or mutate the production workflow.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {assertSingleUnitTemporalInput} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1,projectRosterWorkflowFeedbackRecoveryV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const read=async ref=>JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const originalBytes=await fs.readFile(path.join(source,'workflow.json'));
const state=JSON.parse(originalBytes);
const original=await read('6de2235a8220b0487355ff1d53885fc9cae2ff5ec1dd953538b1f2ceed2cb325');
const paid=await read('7db9113f789daa994497ebec2154f7f6ef292b01bf636a1775fbed749643ff76');
const assignment=original.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const work=state.work.find(w=>w.id===assignment.workId);
const order=assignment.inputs.task.value.failedOrder;
const out=await fs.mkdtemp(path.join(root,'build/slice272-temporal-choice-parameter-c12-'));
const checks=[];let captured,result;
async function check(name,fn){if(process.argv.includes('--remaining')&&name!=='actual product role asks only the missing independent choice and compiles the unchanged order')return;
  try{await fn();checks.push({name,status:'passed'});}catch(e){checks.push({name,status:'failed',reason:e.stack});}}
await check('source identifies a missing required choice, not a forbidden field',()=>{
  const args=JSON.parse(order.steps[0].argumentsJson);
  assert.throws(()=>assertSingleUnitTemporalInput(args,{allowWorkflowReferences:true}),e=>
    e.code==='PREGAME_TEMPORAL_INPUT_INVALID'&&e.detail.field==='phaseFirstActorSideKey'
    &&e.detail.reason==='required_parameter_missing'&&e.detail.expectedValues.join(',')==='player1,player2');
  assert.throws(()=>assertSingleUnitTemporalInput({...args,phaseFirstActorSideKey:'either'},{allowWorkflowReferences:true}),e=>
    e.detail.reason==='parameter_value_not_in_enum');
});
await check('actual product role asks only the missing independent choice and compiles the unchanged order',async()=>{
  const memory=new Map(),store={load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  const executor=createRosterWorkflowReadRoleExecutorV1({store,sessionId:path.basename(out),onRequest:async r=>{captured=r;},
    deliberation:{deliberate:async request=>{
      const n=request.promptNodes.find(n=>n.kind==='tool_parameter_command');
      assert(n,'the real product must use its parameter-only interface');
      assert.deepEqual(Object.keys(n.parameters),['phaseFirstActorSideKey','preferredAnchorXMilliInches','preferredAnchorYMilliInches','formationMaximumOptions']);
      assert.deepEqual(n.currentInputProblem.issues.map(i=>i.field),['phaseFirstActorSideKey','formationIntent']);
      assert.equal(n.unchangedArguments.seatKey,'player1');
      assert(!Object.hasOwn(n.unchangedArguments,'initiativeOutcome'));
      const output={publicReason:'Injected transport probe: player1 is the explicit conditional first actor; seatKey remains the queried unit owner, not a replacement field.',
        command:{kind:'supply_parameters',values:{phaseFirstActorSideKey:'player1',preferredAnchorXMilliInches:12000,preferredAnchorYMilliInches:24000,formationMaximumOptions:3}}};
      return {output,receipt:{contextHash:request.contextHash,sessionId:request.sessionId,roundKind:request.roundKind,
        roundIndex:request.roundIndex,outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,paidProviderCall:false}};
    }}});
  result=await executor({...assignment,evidenceDirectory:state.evidence},{operationState:{version:1,turn:0,
    reads:structuredClone(work.operationState.reads),calls:[],pending:null},checkpointOperation:async()=>{},
    readEvidence:async()=>{throw Error('UNEXPECTED_NEW_READ');}});
  assert.equal(result.value.failedWorkOrders.length,0);
  const expected=structuredClone(order),args=JSON.parse(expected.steps[0].argumentsJson);
  args.phaseFirstActorSideKey='player1';args.formationIntent={preferredAnchor:{xMilliInches:12000,yMilliInches:24000},maximumOptions:3};
  expected.steps[0].argumentsJson=JSON.stringify(args);
  assert.deepEqual(result.value.workOrders[0],expected);
  assert.equal(result.value.acceptanceGranted,false);
  assert(Buffer.byteLength(JSON.stringify(captured.promptNodes))<Buffer.byteLength(JSON.stringify(original.promptNodes))/4);
  assert(!JSON.stringify(captured.responseFormat.schema).includes('argumentsJson'));
  for(const values of [{phaseFirstActorSideKey:'either'},{phaseFirstActorSideKey:'player1',seatKey:'player2'},{}]){
    assert(projectRosterStrategyRepairOutputV1({request:captured,output:{publicReason:'Injected invalid input',command:{kind:'supply_parameters',values}}}).errors.length);
  }
  const other=projectRosterStrategyRepairOutputV1({request:captured,output:{publicReason:'Injected alternative choice, not a default.',command:{kind:'supply_parameters',values:{phaseFirstActorSideKey:'player2',preferredAnchorXMilliInches:12000,preferredAnchorYMilliInches:24000,formationMaximumOptions:3}}}});
  assert.equal(other.errors.length,0);assert.equal(JSON.parse(other.output.workOrders[0].steps[0].argumentsJson).phaseFirstActorSideKey,'player2');
});
await check('only the proven older stopped interface earns one post-fix recovery',()=>{
  const recovery=projectRosterWorkflowFeedbackRecoveryV1({work,request:original,reply:paid});
  assert(recovery,'the exact stopped work needs a typed post-fix recovery');
  assert.equal(recovery.additionalInvalidResultLimit,1);assert.equal(recovery.historyReset,false);
  assert.equal(recovery.nativeReplayed,false);assert.equal(recovery.finalApprovalGranted,false);
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,request:captured,reply:paid}),null);
  const busy=structuredClone(work);busy.operationState.pending={requestRef:'pending'};
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:busy,request:original,reply:paid}),null);
  const unrelated=structuredClone(work);unrelated.failure.detail.reason='other';
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work:unrelated,request:original,reply:paid}),null);
  const changed=structuredClone(original);changed.promptNodes.find(n=>n.kind==='workflow_role_assignment').scope.source='changed';
  assert.equal(projectRosterWorkflowFeedbackRecoveryV1({work,request:changed,reply:paid}),null);
});
assert.deepEqual(await fs.readFile(path.join(source,'workflow.json')),originalBytes);
assert.deepEqual(await read('7db9113f789daa994497ebec2154f7f6ef292b01bf636a1775fbed749643ff76'),paid);
const report={status:checks.every(c=>c.status==='passed')?'passed':'failed',checks,
  oldPromptBytes:Buffer.byteLength(JSON.stringify(original.promptNodes)),newPromptBytes:captured?Buffer.byteLength(JSON.stringify(captured.promptNodes)):null,
  providerCalls:0,nativeCalls:0,productionWrites:0,injectedReply:true,strategicEffectProven:false};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
if(captured)await fs.writeFile(path.join(out,'request.json'),JSON.stringify(captured,null,2));
if(result)await fs.writeFile(path.join(out,'result-projection.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({out,...report}));if(report.status!=='passed')process.exitCode=1;
