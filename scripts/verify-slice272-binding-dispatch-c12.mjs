// Replay the real B binding at the executor boundary, stopping BEFORE Native.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),original=JSON.parse(bytes),memory=new Map();
let saved=structuredClone(original),nativeCalls=0;
const get=async ref=>memory.has(ref)?structuredClone(memory.get(ref)):JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const store={load:async()=>structuredClone(saved),save:async x=>{saved=structuredClone(x);},get,
 put:async x=>{const ref=hash(x);memory.set(ref,structuredClone(x));return ref;}};
const work=original.work.find(w=>w.failure?.code==='ROSTER_WORKFLOW_TOOL_POINTER_MISSING'&&w.failure.detail==='/branchIdRef');
assert(work,'The real unissued B failure must be present');
const selected=work.inputs.request.value,parent=original.work.find(w=>w.id===work.inputs.binding0.id);
const source=await get(parent.resultRef),stateRef=source.value.stateRef;
const draft=await get(original.draftRef);
const assignment={workId:work.id,scope:work.bindings,inputs:{request:{value:selected},
 binding0:{source:'work',workId:parent.id,resultRef:parent.resultRef,value:stateRef}}};
const laboratory={labDescriptor:()=>({...source.value.receipt,sourceStateHash:stateRef.sourceStateHash}),
 readParticipantConfigurations:()=>structuredClone(source.value.receipt.participantSource),
 runScenarioBranch:async()=>{nativeCalls++;throw Error('Native must not run in this gate');}};
const tool=createRosterWorkflowLaboratoryExecutorV1({laboratory,store,getCandidateInput:async()=>structuredClone(draft.candidateInput)});
const report={providerCalls:0,productionWrites:0,checks:[]};
try{
 let sent;
 await assert.rejects(async()=>{const returned=await tool.execute(assignment,{operationState:null,checkpointOperation:async op=>{
   assert(op.pending);sent=await get(op.pending.requestRef);throw Object.assign(Error('BEFORE_NATIVE'),{code:'BEFORE_NATIVE'});
 }});throw Object.assign(Error('Returned before Native: '+JSON.stringify(returned)),{code:'EARLY_RETURN'});},e=>e.code==='BEFORE_NATIVE');
 assert.deepEqual(sent.args.base,{kind:'source'});assert.deepEqual(sent.args.spec,selected.args.spec);
 assert.equal(nativeCalls,0);report.checks.push('Actual compiled B order reaches Native boundary with original exact state/spec');
 const invalid=structuredClone(assignment);invalid.inputs.binding0.value='root';
 await assert.rejects(()=>tool.execute(invalid,{operationState:null,checkpointOperation:async()=>{throw Error('Must not dispatch');}}),
   e=>e.code==='ROSTER_WORKFLOW_STATE_REF_INVALID');
 const wrong=structuredClone(assignment);wrong.inputs.request.value.args.stateRef={...stateRef,stateHash:'0'.repeat(64)};
 await assert.rejects(()=>tool.execute(wrong,{operationState:null,checkpointOperation:async()=>{throw Error('Must not dispatch');}}),
   e=>e.code==='ROSTER_WORKFLOW_STATE_REF_CONFLICT');
 report.checks.push('Malformed/conflicting state cannot fall back or reach Native');
 const flow=await createRosterDecisionWorkflowV1({store,validateToolBindings:tool.validateBindings,
   execute:async()=>{throw Error('Recovery must not execute');}});
 const resumed=await flow.dispatch({type:'reconcile_unissued_bound_inputs'});
 assert(resumed.resumed.includes(work.id));assert.equal(saved.work.find(w=>w.id===work.id).status,'ready');
 assert.deepEqual(saved.work.find(w=>w.id===work.id).inputs,work.inputs);
 const cold=await createRosterDecisionWorkflowV1({store,validateToolBindings:tool.validateBindings,execute:async()=>{throw Error('No dispatch');}});
 assert.deepEqual((await cold.dispatch({type:'reconcile_unissued_bound_inputs'})).resumed,[]);
 assert.equal(saved.draftRevision,original.draftRevision);assert.equal(saved.draftRef,original.draftRef);
 report.checks.push('Normal core recovery uses SAME binder; input/draft preserved; cold reopen idempotent');
 for(const variant of ['issued','missing-source','invalid-value']){
   saved=structuredClone(original);const w=saved.work.find(x=>x.id===work.id);
   if(variant==='issued')w.operationState={pending:{requestRef:'uncertain'}};
   if(variant==='missing-source')w.inputs.binding0.pointer='/value/notAState';
   if(variant==='invalid-value')w.inputs.binding0.pointer='/value/stateRef/stateHash';
   const negative=await createRosterDecisionWorkflowV1({store,validateToolBindings:tool.validateBindings,execute:async()=>{throw Error('No dispatch');}});
   assert(!(await negative.dispatch({type:'reconcile_unissued_bound_inputs'})).resumed.includes(work.id),variant);
 }
 report.checks.push('Issued/unknown outcome, absent source, scalar source are not recovered');
 assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);report.status='passed';
}catch(error){report.status='failed';report.error=error.stack;process.exitCode=1;}
report.nativeCalls=nativeCalls;
const out=await fs.mkdtemp(root+'build/slice272-binding-dispatch-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
