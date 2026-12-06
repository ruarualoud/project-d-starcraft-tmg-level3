// Concrete C04 composite is omitted from production query reuse. Exercise the
// real executor and persisted operation checkpoints with retained Native replies.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createRosterWorkflowLaboratoryExecutorV1} from '../packages/roster-strategist/roster-workflow-laboratory-v1.mjs';
import {evaluatePregameBoundedArrivalControlV1} from '../packages/roster-strategist/pregame-bounded-arrival-control-v1.mjs';
import {findCompletedRosterQueryObservationV1,createRosterQueryObservationFlightsV1} from '../packages/roster-strategist/roster-experiment-progress-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),fixture=path.join(root,'build/slice272-convergence-c04-native-product-64HI22');
const read=name=>fs.readFile(path.join(fixture,name+'.json'),'utf8').then(JSON.parse);
const descriptor=(await read('01-source')).descriptor,original=(await read('08-product-result')).value.receipt;
const request=(await read('07-product-request')).work.inputs.request.value;
const context=JSON.parse(await fs.readFile(path.join(root,'build/slice272-convergence-c04-native-product-AEkAPT/05-first-actor-menu.json'),'utf8'));
const output=await fs.mkdtemp(path.join(root,'build/slice272-convergence-c05-query-reuse-'));
const report={status:'running',providerCalls:0,nativeCalls:0,productionWrites:0,savedReceiptBoundaryReplay:true,checks:[]};
let methodCalls=0,childCalls=0;
const lab={labDescriptor:()=>structuredClone(descriptor),queryBoundedArrivalControl:async query=>{
  methodCalls++;
  const result=await evaluatePregameBoundedArrivalControlV1({query,context,querySpatial:async child=>{
    childCalls++;return structuredClone(original.nativeEvidence[child.queryKind==='space.solve_formation'?0:1]);
  }});
  return {...structuredClone(original),...result,receiptHash:hash(result)};
}};
const state={version:1,scope:{source:descriptor.sourceStateHash,army:'same-army',map:'same-map',rules:descriptor.rulesRuntimeHash,plan:'plan-1'},work:[],evidence:[],events:[]};
const artifacts=new Map();
const store={load:async()=>structuredClone(state),put:async value=>{
  const body=JSON.parse(JSON.stringify(value)),ref=hash(body);artifacts.set(ref,body);return ref;
},get:async ref=>{assert.ok(artifacts.has(ref));return structuredClone(artifacts.get(ref));}};
const fresh=()=>createRosterWorkflowLaboratoryExecutorV1({laboratory:lab,store});
async function call(executor,id,{plan=state.scope.plan,guards=[]}={}){
  state.scope.plan=plan;
  const selected={...structuredClone(request),resultGuards:guards};
  const work={id,role:'roster_workflow_tool',bindings:{...state.scope},status:'running',inputs:{request:{source:'literal',value:selected}}};
  state.work.push(work);
  let operationState=null;
  const control={get operationState(){return operationState;},checkpointOperation:async value=>{operationState=structuredClone(value);}};
  const assignment={workId:id,scope:{...state.scope},inputs:work.inputs};
  const result=await executor.execute(assignment,control);
  work.resultRef=await store.put(result);work.status=result.continuation?'needs_model_choice':'evidence_ready';
  return {result,work,assignment,control};
}
try{
  const executor=fresh(),first=await call(executor,'first');
  assert.equal(first.result.value.receipt.outcome,'search_incomplete');
  assert.equal(first.result.continuation,true);
  const second=await call(executor,'second',{plan:'plan-2'});
  assert.equal(methodCalls,1,'Plan-only revision + identical current query must not repeat the composite');
  assert.equal(childCalls,2);
  assert.equal(second.result.value.executed,false);
  assert.equal(second.result.value.queryReuse.newObservation,false);
  assert.equal(second.result.value.queryReuse.originalWorkId,'first');
  assert.equal(second.result.value.status,'returned_to_model','reuse must not approve an unresolved observation');
  assert.equal(second.result.continuation,true);
  assert.deepEqual(second.result.value.receipt,first.result.value.receipt);
  report.checks.push('same physical facts survive Plan-only change; unresolved stays unresolved');
  const third=await call(fresh(),'third',{plan:'plan-3'});
  assert.equal(methodCalls,1);assert.equal(third.result.value.queryReuse.originalWorkId,'first');
  assert.equal(third.result.value.queryReuse.originalResultRef,first.work.resultRef);
  report.checks.push('cold executor uses existing store and original provenance, no second cache');
  const resumed=await fresh().execute(third.assignment,third.control);
  assert.deepEqual(resumed,third.result);assert.equal(methodCalls,1);
  report.checks.push('saved operation resume returns unchanged result without another calculation');
  const guarded=await call(fresh(),'guarded',{guards:[{pointer:'/value/receipt/outcome',expected:'witness_found'}]});
  assert.equal(guarded.result.value.reason,'postcondition_mismatch');assert.equal(methodCalls,1);
  report.checks.push('new caller guards still run on reused result');
  const identity={operation:'bounded_arrival_control',store,descriptor,args:first.result.value.request,contextRef:null,scope:state.scope};
  for(const [label,changed]of [
    ['army',{scope:{...state.scope,army:'changed'}}],['map',{scope:{...state.scope,map:'changed'}}],
    ['state',{args:{...identity.args,base:{kind:'branch',branchStateHash:'changed'}}}],
    ['parameters',{args:{...identity.args,markerId:'another-marker'}}],
    ['context',{contextRef:'another-candidate'}],['rules',{descriptor:{...descriptor,rulesRuntimeHash:'changed'}}],
    ['implementation',{descriptor:{...descriptor,version:'changed'}}],
  ])assert.equal(await findCompletedRosterQueryObservationV1({...identity,...changed}),null,label+' cannot reuse');
  report.checks.push('army/map/parent/target/context/rules/implementation changes cannot reuse');
  const flights=createRosterQueryObservationFlightsV1();
  const owner=flights.join(identity),follower=flights.join({...identity,scope:{...identity.scope,plan:'other-plan'}});
  assert.equal(owner.owner,true);assert.equal(follower.owner,false);
  owner.complete({receipt:first.result.value.receipt,originalWorkId:'first',originalResultRef:first.work.resultRef});
  assert.deepEqual((await follower.wait).receipt,first.result.value.receipt);
  report.checks.push('same normalized identity for concurrent and saved lookup');
  report.status='passed';report.methodCalls=methodCalls;report.childBoundaryCalls=childCalls;
  report.first=first.result;report.reused=third.result;
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(output,'result.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,status:report.status,checks:report.checks,error:report.error}));
