import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {endingTreePacket} from './poland-ending-tree-evidence.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {endingSubtreeRoute} from './poland-ending-subtree.mjs';
import {createEquippedReplayReader,endingDecisionRevision,recordedMenuWitness} from './poland-equipped-history.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';

const key=process.argv[2];assert(/^[a-f0-9]{64}$/.test(key),'Pass the first proposal hash');
const args=process.argv.slice(3),parent=args[0]?.slice('--parent='.length);
assert(args.length===0||args.length===1&&/^--parent=[a-f0-9]{64}$/.test(args[0]));
const revision=endingDecisionRevision();assert(Number.isSafeInteger(revision));
const source=recordedMenuWitness(revision),packet=endingTreePacket(key,source);assert(packet);
const {room}=restoreEquippedPolandRoom({reuse:false}),root=createEquippedReplayReader(room).at(revision);
const seats=['player1','player2'];
const unknown=()=>Object.fromEntries(seats.map(side=>[side,[0,1]]));
const seen=new Set();
function verifyMenu(env,recorded,open=false){
  const computed=endingMenu(room,env,room.menu(env));
  assert.equal(hash(computed.menu),hash(recorded));
  const spaces=packet.spaces[env.journalHeadHash];
  if(spaces)assert.equal(hash(computed.spaces),hash(spaces));
  else assert(open);
  return computed.menu;
}
function advance(env,action){
  const receipt=packet.receipts[hash([env.journalHeadHash,action])];assert(receipt);
  const replay=room.engine.replay({initialEnvelope:env,journal:[receipt]});assert(replay.ok,JSON.stringify(replay.error));
  assert.equal(replay.appliedCount,1);
  const next=replay.envelope;assert.equal(next.journalHeadHash,receipt.journalHash);assert.equal(next.stateHash,receipt.postStateHash);
  assert(!seen.has(receipt.journalHash));seen.add(receipt.journalHash);
  return next;
}
let endings=0,open=0;
function check(env,node){
  if(node.terminal){
    assert(env.state.gameOver);assert.equal(env.state.winner,node.winner);assert.deepEqual(env.state.scores,node.scores);
    endings++;
    return Object.fromEntries(seats.map(side=>{const won=Number(env.state.winner===side);return [side,[won,won]];}));
  }
  if(node.menu)verifyMenu(env,node.menu,node.open===true);
  if(node.open){open++;return unknown();}
  assert(node.menu&&!env.state.gameOver);
  const values=node.branches.map(edge=>check(advance(env,edge.action),edge.child));
  if(node.remainingActions?.length){open+=node.remainingActions.length;values.push(unknown());}
  assert(values.length);
  const bounds={};
  for(const side of seats){
    const choose=node.menu.side===side?Math.max:Math.min;
    bounds[side]=[0,1].map(i=>values.reduce((best,v)=>choose(best,v[side][i]),values[0][side][i]));
  }
  return bounds;
}
verifyMenu(root,packet.root);
let env=advance(root,key),tree=packet.proof.tree;
if(parent){
  const route=endingSubtreeRoute(tree,parent);assert(route,'Parent is absent from this signed case');
  for(const branch of route){
    verifyMenu(env,tree.menu);env=advance(env,branch.action);tree=branch.child;
  }
  assert.equal(env.journalHeadHash,parent);assert(packet.positions.has(parent),'Parent needs a certified finite menu');
}
const routeEdges=seen.size,bounds=check(env,tree),expected=parent?packet.positions.get(parent).before:packet.summary.bounds;
const fractions=Object.fromEntries(seats.map(side=>[side,bounds[side].map(value=>value+'/1')]));
assert.deepEqual(fractions,expected);
if(!parent){assert.equal(seen.size,Object.keys(packet.receipts).length);assert.equal(endings,packet.summary.ends.length);assert.equal(open,packet.summary.open);}
console.log(JSON.stringify({action:key,...(parent?{parent,routeEdges,subtreeEdges:seen.size-routeEdges,legal:packet.positions.get(parent).legal}:{}),
  replayed:seen.size,terminal:endings,open,bounds:fractions}));
