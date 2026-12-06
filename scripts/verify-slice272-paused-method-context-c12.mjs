// Concrete event2288: paused at five states, author raises 20k to 200k while
// preserving origin anchor. Check source delivery and the unused-bound guard.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowReadRoleExecutorV1} from '../packages/roster-strategist/roster-workflow-read-role-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
import {findRepeatedTemporalMissingPremiseV1} from '../packages/roster-strategist/roster-experiment-progress-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),source=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const read=async ref=>JSON.parse(await fs.readFile(path.join(source,'artifacts',ref+'.json'),'utf8'));
const state=JSON.parse(await fs.readFile(path.join(source,'workflow.json'),'utf8'));
const assignment=await read('89e4abd1fc3c981f728d13d2c69e7f7fd2897c9e3fd31876379f7f9c3ef5a4a3');
const original=(await read('8f5e2e0b819abf03d25b7abb9f6f8e6dd3c472d2919899a19a4ee01155de5c31')).value;
const proposed=(await read('9449c8c50353d8111c634c04a87b6818cce424db63a309d229f723ae349020b5')).output;
const out=await fs.mkdtemp(path.join(root,'build/slice272-paused-method-context-c12-'));
const memory=new Map(),requests=[],reads=[];
const store={load:async()=>structuredClone(state),get:async ref=>memory.has(ref)?structuredClone(memory.get(ref)):read(ref),
  put:async value=>{const ref=hash(value);memory.set(ref,structuredClone(value));return ref;}};
const report={status:'running',checks:[],errors:[],providerCalls:0,nativeCalls:0,productionWrites:0,injectedModel:true};
try{
  const executor=createRosterWorkflowReadRoleExecutorV1({store,sessionId:path.basename(out),onRequest:async r=>requests.push(r),
    deliberation:{deliberate:async request=>{
      const rows=request.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1);
      const geometry=rows.find(r=>r.status==='read'&&r.pointer==='/receipt/board/missionMarkers');
      assert(geometry,'Method reconsideration must receive frozen target geometry, not only missing-parameter correction');
      const marker=geometry.value.find(m=>m.id==='mission-marker-1');
      assert.deepEqual([marker.xInches,marker.yInches],[12,24]);
      return {output:proposed,receipt:{contextHash:request.contextHash,sessionId:request.sessionId,
        roundKind:request.roundKind,roundIndex:request.roundIndex,outputHash:hash(proposed),
        outputContractRef:request.responseFormat.outputContractRef,paidProviderCall:false}};
    }}});
  await executor(assignment,{operationState:{version:1,turn:0,reads:[],calls:[],pending:null},checkpointOperation:async()=>{},
    readEvidence:async(evidenceId,pointer)=>{const entry=state.evidence.find(e=>e.id===evidenceId);assert(entry);
      let value=await read(entry.artifactRef);
      if(pointer)for(const raw of pointer.slice(1).split('/')){const key=raw.replaceAll('~1','/').replaceAll('~0','~');assert(Object.hasOwn(value,key));value=value[key];}
      reads.push({evidenceId,pointer});return {status:'read',evidenceId,pointer,kind:entry.kind,
        conditions:entry.conditions,validity:'current',value:structuredClone(value)};}});
  report.checks.push('Actual method-role request receives exact frozen marker coordinates via ordinary reader');
}catch(e){report.errors.push({case:'method_geometry',message:e.message});}
try{
  const args={...original.request,maximumStates:JSON.parse(proposed.command.workOrders[0].steps[0].argumentsJson).maximumStates};
  const input={operation:'bounded_unit_temporal',store,descriptor:{version:original.receipt.laboratoryVersion,
    sourceStateHash:original.receipt.sourceStateHash,rulesRuntimeHash:original.receipt.rulesRuntimeHash,
    builderBundleHash:original.receipt.builderBundleHash},
    args,contextRef:original.contextRef,scope:assignment.scope,excludeWorkId:'not-original'};
  const found=await findRepeatedTemporalMissingPremiseV1(input);
  assert.equal(found?.reason,'paused_search_unused_budget_expansion','Pause with unspent budget is not a reason to expand identical search bounds');
  assert.equal(found.originalRequest.maximumStates,20000);
  assert.equal(found.newObservation,false);
  assert.equal(await findRepeatedTemporalMissingPremiseV1({...input,args:{...original.request}}),null,'Same-budget restart is not forbidden by this guard');
  assert.equal(await findRepeatedTemporalMissingPremiseV1({...input,args:{...args,formationIntent:{...args.formationIntent,
    preferredAnchor:{xMilliInches:12000,yMilliInches:24000}}}}),null,'A genuinely changed explicit method is not the same paused search');
  report.checks.push('Actual 20k->200k unchanged paused method returns original reason; same bounds and changed anchor are not blocked');
}catch(e){report.errors.push({case:'unused_budget',message:e.message});}
report.status=report.errors.length?'failed':'passed';report.reads=reads;
if(requests.length)await fs.writeFile(path.join(out,'request.json'),JSON.stringify(requests.at(-1)));
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));if(report.errors.length)process.exitCode=1;
