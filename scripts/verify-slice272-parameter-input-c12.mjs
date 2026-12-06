// Actual E7Jbhw malformed inner dice + full-order rewrite regression.
// All model values below are injected probes, never a production decision.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {assertSingleUnitTemporalInput} from '../packages/roster-strategist/pregame-single-unit-temporal-v1.mjs';
import {compileRosterWorkflowExperimentV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {projectRosterStrategyRepairOutputV1} from '../packages/roster-strategist/roster-workflow-semantic-repair-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const read=async ref=>JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const state=JSON.parse(await fs.readFile(path.join(source,'workflow.json'),'utf8'));
const original=await read('ef957ef29fa76ae6887bf380a4b4a6892a2afb7488abec4d11acba3032166d77');
const reply=await read('ebf4b38de92a62a78f69b2839bdc6a9d4bc8b94b3c96ff673948bd8e7a24c78d');
const assignment=original.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const originalOrder=assignment.inputs.task.value.failedOrder;
const out=await fs.mkdtemp(path.join(root,'build/slice272-parameter-input-c12-'));
const checks=[];let captured,compiledResult;
async function check(name,fn){if(process.argv.includes('--role-only')&&!name.startsWith('actual product'))return;
  try{await fn();checks.push({name,status:'passed'});}catch(e){checks.push({name,status:'failed',reason:e.stack});}}
await check('actual nested dice error is rejected before Native search',()=>{
  const order=reply.output.command.workOrders[0],args=JSON.parse(order.steps[0].argumentsJson);
  assert.throws(()=>assertSingleUnitTemporalInput(args,{allowWorkflowReferences:true}),e=>e.code==='PREGAME_TEMPORAL_INPUT_INVALID');
  assert.throws(()=>compileRosterWorkflowExperimentV1({order,scope:assignment.scope,namespace:'injected-preflight',
    evidenceDirectory:state.evidence.map((e,i)=>({number:i+1,...e}))}),e=>e.code==='PREGAME_TEMPORAL_INPUT_INVALID'&&e.dispatchOutcome==='not_dispatched');
});
await check('actual product role accepts only parameter values and retains the method',async()=>{
  const memory=new Map();const store={load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
    put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
  const work=state.work.find(w=>w.id===assignment.workId);
  const executor=createRosterWorkflowReadRoleExecutorV1({store,sessionId:path.basename(out),onRequest:async r=>{captured=r;},
    deliberation:{deliberate:async request=>{
      assert(request.promptNodes.some(n=>n.kind==='tool_parameter_command'),'real product request must expose a parameter-only command');
      const output={publicReason:'Injected parameter transport check; no strategy judgment.',command:{kind:'supply_parameters',values:{initiativeRolls:[2,2,2,2]}}};
      return {output,receipt:{contextHash:request.contextHash,sessionId:request.sessionId,roundKind:request.roundKind,
        roundIndex:request.roundIndex,outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,paidProviderCall:false}};
    }}});
  compiledResult=await executor({...assignment,evidenceDirectory:state.evidence},{operationState:{version:1,turn:0,
    reads:structuredClone(work.operationState.reads),calls:[],pending:null},checkpointOperation:async()=>{},
    readEvidence:async()=>{throw Error('UNEXPECTED_NEW_READ');}});
  assert.equal(compiledResult.value.failedWorkOrders.length,0);
  const actual=compiledResult.value.workOrders[0],expected=structuredClone(originalOrder);
  const args=JSON.parse(expected.steps[0].argumentsJson);args.initiativeOutcome={chanceReveals:[2,2,2,2]};
  expected.steps[0].argumentsJson=JSON.stringify(args);
  assert.deepEqual(actual,expected,'only the explicit parameter may change, not the method or bindings');
  assert(Buffer.byteLength(JSON.stringify(captured.promptNodes))<Buffer.byteLength(JSON.stringify(original.promptNodes))/4);
  assert(!JSON.stringify(captured.responseFormat.schema).includes('argumentsJson'),'model must not serialize executable JSON');
  for(const values of [{initiativeRolls:[{kind:'dice',faces:6,count:4,results:[2,2,2,2]}]},
    {initiativeRolls:['2',2,2,2]},{initiativeRolls:[2,2,2,2],unitId:'other-unit'}]){
    assert(projectRosterStrategyRepairOutputV1({request:captured,output:{publicReason:'Injected rejection',command:{kind:'supply_parameters',values}}}).errors.length>0);
  }
  assert.equal(compiledResult.value.acceptanceGranted,false);
  assert.deepEqual(await read('ef957ef29fa76ae6887bf380a4b4a6892a2afb7488abec4d11acba3032166d77'),original);
});
const passed=checks.every(c=>c.status==='passed');
await fs.writeFile(path.join(out,'result.json'),JSON.stringify({status:passed?'passed':'failed',checks,
  oldPromptBytes:Buffer.byteLength(JSON.stringify(original.promptNodes)),newPromptBytes:captured?Buffer.byteLength(JSON.stringify(captured.promptNodes)):null,
  providerCalls:0,nativeCalls:0,productionWrites:0,injectedReply:true,strategicEffectProven:false},null,2));
if(captured)await fs.writeFile(path.join(out,'request.json'),JSON.stringify(captured,null,2));
if(compiledResult)await fs.writeFile(path.join(out,'result-projection.json'),JSON.stringify(compiledResult,null,2));
console.log(JSON.stringify({out,status:passed?'passed':'failed',checks}));if(!passed)process.exitCode=1;
