// Concrete event1940 regression: the runtime return must use the same small
// parameter Interface as compile failures, retaining the saved author's method.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const read=async ref=>JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const state=JSON.parse(await fs.readFile(path.join(source,'workflow.json'),'utf8'));
const failed=state.work.find(w=>w.resultRef==='aee7cac0590e5efc274a944188535d8b3ba2b5632c0f2d7951bc616860118ec0');
const work=state.work.find(w=>w.repairOf===failed.id),owner=state.work.find(w=>w.id===failed.experimentOwnerId);
const expected=structuredClone((await read(owner.resultRef)).value.workOrders[0]);
const out=await fs.mkdtemp(path.join(root,'build/slice272-runtime-parameter-c12-'));
const memory=new Map(),store={load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const inputs={};
for(const [name,input]of Object.entries(work.inputs)){
  if(input.source==='literal'){inputs[name]=structuredClone(input);continue;}
  assert.equal(input.source,'evidence');assert.equal(input.pointer,'');
  const entry=state.evidence.find(e=>e.id===input.id);assert(entry);
  inputs[name]={source:'evidence',evidenceId:entry.id,artifactRef:entry.artifactRef,pointer:'',value:await read(entry.artifactRef)};
}
let captured,result,error;
try{
  const execute=createRosterWorkflowReadRoleExecutorV1({store,sessionId:path.basename(out),onRequest:async r=>{captured=r;},
    deliberation:{deliberate:async request=>{
      assert(request.promptNodes.some(n=>n.kind==='tool_parameter_command'),'runtime repair still asks for a full method');
      const output={publicReason:'Injected runtime-return parameter probe.',command:{kind:'supply_parameters',values:{initiativeRolls:[2,2,2,2]}}};
      return {output,receipt:{contextHash:request.contextHash,sessionId:request.sessionId,roundKind:request.roundKind,
        roundIndex:request.roundIndex,outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,paidProviderCall:false}};
    }}});
  result=await execute({workId:work.id,role:work.role,scope:work.bindings,inputs,evidenceDirectory:state.evidence},
    {operationState:{version:1,turn:0,reads:[],calls:[],pending:null},checkpointOperation:async()=>{},
      readEvidence:async()=>{throw Error('UNEXPECTED_NEW_READ');}});
  assert.equal(result.value.failedWorkOrders.length,0);
  const args=JSON.parse(expected.steps[0].argumentsJson);args.initiativeOutcome={chanceReveals:[2,2,2,2]};
  expected.steps[0].argumentsJson=JSON.stringify(args);
  assert.deepEqual(result.value.workOrders,[expected]);
  assert.equal(result.value.acceptanceGranted,false);
}catch(e){error=e.stack;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify({status:error?'failed':'passed',error,
  sourceResultRef:failed.resultRef,providerCalls:0,nativeCalls:0,productionWrites:0,injectedReply:true},null,2));
if(captured)await fs.writeFile(path.join(out,'request.json'),JSON.stringify(captured,null,2));
if(result)await fs.writeFile(path.join(out,'projection.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({out,status:error?'failed':'passed',error}));if(error)process.exitCode=1;
