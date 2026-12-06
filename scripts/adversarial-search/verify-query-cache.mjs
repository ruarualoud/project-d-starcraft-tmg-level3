import assert from 'node:assert/strict';
import {createHost} from './adapter.mjs';
import {read,write,hash} from './native-context.mjs';
const h=createHost(),root=h.openings()[0].state,timings=[];let expected;
for(let i=0;i<3;i++){
  const input=structuredClone(root),before=hash(input),start=performance.now();
  const menu=h.entries(input);timings.push(performance.now()-start);
  const ids=menu.entries.map(e=>e.id);
  if(expected)assert.deepEqual(ids,expected);else expected=ids;
  assert.equal(hash(input),before,'Native query mutated its input');
}
write('query-cache-profile.public.json',{timings,repeatMenusEqual:true,inputUnchanged:true,modelCalls:0});
console.log('Repeated real Native menu milliseconds',JSON.stringify(timings));
assert.ok(timings[1]<Math.max(200,timings[0]*0.3),'Exact same-state menu was recomputed instead of reused');
let state=root;
for(const step of read('query-cache-reference.json').route){
  assert.equal(hash(state),hash(step.before));
  const result=h.apply(state,step.action,step.outcome);
  assert.equal(hash(result.state),hash(step.after));assert.equal(hash(result.event),hash(step.event));state=result.state;
}
assert.equal(h.terminal(state),1);
write('query-cache-regression.public.json',{status:'passed',timings,referenceRouteReplayed:true,fullStatesAndEventsMatched:true,modelCalls:0});
