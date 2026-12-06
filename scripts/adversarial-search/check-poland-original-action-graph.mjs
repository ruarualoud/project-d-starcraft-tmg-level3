import assert from 'node:assert/strict';
import {solveOriginalGraph} from './poland-original-action-graph.mjs';

const states=new Map();
function node(id,side,forced,terminal){
  const row={journal:id,state:id,revision:0,side,forced,terminal:terminal?{outcome:terminal}:null,actions:new Map()};
  states.set(id,row);return row;
}
function action(parent,key,total,edges){
  parent.actions.set(key,{total,outcomes:new Map(edges.map(([id,weight])=>[id,{child:id,weight}]))});
}
const first=node('deploy','player1'),reply=node('response','player2'),chance=node('combat','player1','roll');
node('win',null,null,'player1');node('loss',null,null,'player2');node('draw',null,null,'draw');node('unresolved',null,null,'unknown');
action(first,'one',1,[['response',1]]);action(first,'two',1,[['combat',1]]);
action(reply,'p2wins',1,[['loss',1]]);action(reply,'draws',1,[['draw',1]]);action(reply,'pending',1,[['unresolved',1]]);
action(chance,'roll',6,[['win',1],['loss',4]]);
const full=solveOriginalGraph(states,'deploy');
assert.deepEqual(full.values.get('response').player1,['0/1','0/1']);
assert.deepEqual(full.values.get('response').player2,['1/1','1/1']);
assert.deepEqual(full.values.get('response').actions.draws.player2,['0/1','0/1']);
assert.deepEqual(full.values.get('response').actions.pending.player1,['0/1','1/1']);
assert.deepEqual(full.values.get('combat').player1,['1/6','1/3']);
assert.deepEqual(full.values.get('deploy').player1,['1/6','1/1']);
assert.deepEqual(full.values.get('deploy').actions.two.player2,['2/3','5/6']);
assert.equal(full.gaps.partialDice,1);
assert.deepEqual(full.values.get('response').actions.p2wins.bestFor,['player1','player2']);
assert.equal(full.values.get('deploy').actions.two.bestFor,undefined);
first.completeMenu=['one','two'];
const withMenu=solveOriginalGraph(states,'deploy');
assert.deepEqual(withMenu.values.get('deploy').player1,['1/6','1/3']);
assert.equal(withMenu.gaps.openMenus,full.gaps.openMenus-1);
first.completeMenu=['one'];
assert.throws(()=>solveOriginalGraph(states,'deploy'));
console.log('Original-clock actions, opponent best response, draw, unresolved ending and missing dice passed.');
