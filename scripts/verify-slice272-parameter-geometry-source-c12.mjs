// Concrete regression: paid18283d4e chose origin because the narrow parameter
// request omitted geometry that already existed in frozen discovery375.
// Model is injected; the reader returns exact saved values, not Native results.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const read=async ref=>JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const state=JSON.parse(await fs.readFile(path.join(source,'workflow.json'),'utf8'));
const original=await read('6de2235a8220b0487355ff1d53885fc9cae2ff5ec1dd953538b1f2ceed2cb325');
const promptAssignment=original.promptNodes.find(n=>n.kind==='workflow_role_assignment');
const work=state.work.find(w=>w.id===promptAssignment.workId);
// The scheduler qualifies evidence currency/access before invoking the role.
// Use that ACTUAL saved assignment, not raw state.evidence without validity.
const assignment=await read(work.inputRef);
const out=await fs.mkdtemp(path.join(root,'build/slice272-parameter-geometry-source-c12-'));
const memory=new Map(),reads=[],requests=[];let result,report;
const store={load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const executor=createRosterWorkflowReadRoleExecutorV1({store,sessionId:path.basename(out),onRequest:async r=>requests.push(r),
  deliberation:{deliberate:async request=>{
    const rows=request.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
    const geometry=rows.find(r=>r.status==='read'&&r.pointer==='/receipt/board/missionMarkers');
    assert(geometry,'the actual product parameter request must receive frozen marker geometry through the normal reader');
    const marker=geometry.value.find(m=>m.id==='mission-marker-1');
    assert.equal(marker.xInches,12);assert.equal(marker.yInches,24);
    const node=request.promptNodes.find(n=>n.kind==='tool_parameter_command');
    assert.equal(node.sourceGeometryReference.replacesSelectedSuccessor,false);
    assert.equal(node.sourceGeometryReference.approvesArrival,false);
    assert(request.promptNodes.find(n=>n.kind==='available_evidence_directory').entries.some(e=>e.number===geometry.evidenceNumber));
    const output={publicReason:'Injected transport probe uses the actually read frozen marker coordinate as search anchor, not a proven route.',
      command:{kind:'supply_parameters',values:{phaseFirstActorSideKey:'player1',preferredAnchorXMilliInches:marker.xInches*1000,
        preferredAnchorYMilliInches:marker.yInches*1000,formationMaximumOptions:3}}};
    return {output,receipt:{contextHash:request.contextHash,sessionId:request.sessionId,roundKind:request.roundKind,
      roundIndex:request.roundIndex,outputHash:hash(output),outputContractRef:request.responseFormat.outputContractRef,paidProviderCall:false}};
  }}});
try{
  result=await executor(assignment,{operationState:{version:1,turn:0,
    reads:structuredClone(work.operationState.reads),calls:[],pending:null},checkpointOperation:async()=>{},
    readEvidence:async(evidenceId,pointer)=>{
      const entry=state.evidence.find(e=>e.id===evidenceId);assert(entry);
      let value=await read(entry.artifactRef);
      for(const key of pointer.slice(1).split('/')){assert(Object.hasOwn(value,key));value=value[key];}
      reads.push({evidenceId,pointer});
      return {status:'read',evidenceId,pointer,kind:entry.kind,conditions:entry.conditions,validity:'current',value:structuredClone(value)};
    }});
  assert.equal(result.value.failedWorkOrders.length,0);
  const args=JSON.parse(result.value.workOrders[0].steps[0].argumentsJson);
  assert.deepEqual(args.formationIntent.preferredAnchor,{xMilliInches:12000,yMilliInches:24000});
  assert.deepEqual(result.value.workOrders[0].steps[0].bindings,assignment.inputs.task.value.failedOrder.steps[0].bindings);
  assert(reads.some(r=>r.pointer==='/receipt/board/missionMarkers'));
  assert(!reads.some(r=>r.pointer==='/receipt/board'));
  assert.equal(result.value.acceptanceGranted,false);
  assert(Buffer.byteLength(JSON.stringify(requests.at(-1).promptNodes))<50000);
  report={status:'passed'};
}catch(error){report={status:'failed',reason:error.stack};}
Object.assign(report,{reads,promptBytes:requests.at(-1)?Buffer.byteLength(JSON.stringify(requests.at(-1).promptNodes)):null,
  providerCalls:0,nativeCalls:0,productionWrites:0,injectedReply:true,injectedExactSourceReader:true,strategicEffectProven:false});
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
if(requests.length)await fs.writeFile(path.join(out,'request.json'),JSON.stringify(requests.at(-1),null,2));
if(result)await fs.writeFile(path.join(out,'result-projection.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({out,...report}));if(report.status!=='passed')process.exitCode=1;
