import assert from 'node:assert/strict';
import {write,hash} from './native-context.mjs';
import {createHost} from './adapter.mjs';
write('reverse-links.json',{links:[],predicates:{}});
const h=createHost();let state=h.openings()[0].state;const route=[];
for(let i=0;i<10&&h.terminal(state)===null;i++){
  const menu=h.entries(state);
  write('reverse-current-menu.json',menu);
  console.log('reverse node',i,menu.owner,menu.complete,menu.entries.map(e=>e.label));
  assert.ok(menu.entries.length,'No instantiated action; inspect Native parameter schema');
  const entry=menu.entries.find(e=>e.action.actionType==='pass_reaction_family_window')||menu.entries[0];
  const outcomes=h.chance(state,entry.id).outcomes;
  assert.ok(outcomes.length);
  const result=h.apply(state,entry.id,outcomes[0].id);
  route.push({before:structuredClone(state),action:entry.id,outcome:outcomes[0].id,after:structuredClone(result.state),event:result.event});
  state=result.state;
}
write('reverse-candidate-route.json',{route,terminal:h.terminal(state)});
assert.equal(h.terminal(state),1,'Native forward candidate did not reach the declared goal');
const predicates={},links=route.map((step,i)=>{
  const before='native-predecessor-'+i;predicates[before]=[hash(step.before)];
  return {before,action:step.action,after:i===route.length-1?h.goal:'native-predecessor-'+(i+1)};
});
assert.ok(links.length>=2);
write('reverse-links.json',{links,predicates,evidence:'reverse-candidate-route.json',semantics:'finite candidates from verified Native forward chain; not a complete inverse model'});
console.log('Native predecessor obligations',links.length);
