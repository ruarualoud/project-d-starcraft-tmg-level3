import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {directory} from './poland-budget-root.mjs';
import {indexedOriginalReceipt,originalGraph} from './poland-original-graph-replay.mjs';
import {originalBoundProof} from './poland-original-bound-proof.mjs';

const allowed=new Set(['parent','action','side','direction']),args={};
for(const arg of process.argv.slice(2)){
  const match=/^--([a-z]+)=([a-z0-9]+)$/.exec(arg);assert(match&&allowed.has(match[1])&&!Object.hasOwn(args,match[1]));
  args[match[1]]=match[2];
}
const g=originalGraph(),root=g.data.root,proof=originalBoundProof({root,...args});
assert(proof,'Unknown original position or action');
if(proof.status!=='verified'){console.log(JSON.stringify({status:proof.status,interval:proof.interval}));}
else{
  const bytes=fs.readFileSync(new URL('equipped-match/original-action-graph.public.json',directory));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),proof.graph);
  const nodes=new Map(proof.rows.map(r=>[r.parent,r])),visited=new Set();
  assert.equal(nodes.size,proof.rows.length);
  const lower=proof.direction==='lower',i=lower?0:1,universal=lower?'0/1':'1/1';
  const ends=new Map(g.data.endings.map(e=>[e.journal,e]));
  let signed=0,allMenus=0,selectedReplies=0;
  function check(id,action){
    assert(!visited.has(id));visited.add(id);
    const r=nodes.get(id),p=g.rows.get(id);
    assert.equal(r.state,p.state);assert.equal(r.revision,p.revision);
    const chosen=action?p.actions.find(a=>a.action===action):null;
    if(action)assert(chosen);
    assert.equal(r.bound,(chosen??p).bounds[proof.side][i]);
    if(r.mode==='terminal'){
      const end=ends.get(id);assert(end);assert.equal(end.outcome,r.ending.outcome);
      const receipt=indexedOriginalReceipt(root,id);assert(receipt.events.some(e=>e.type==='mission_end_game_checked'&&e.terminal));
      assert.equal(r.bound,end.outcome==='unknown'?universal:end.outcome===proof.side?'1/1':'0/1');return;
    }
    if(r.mode==='universal'){assert.equal(r.bound,universal);return;}
    const expected=chosen?'selected':(p.side===proof.side)===lower?'one':'all';
    assert.equal(r.owner,p.side);assert.equal(r.mode,expected);
    if(expected==='all'){
      assert(['verified_finite','verified_singleton'].includes(p.menu));
      assert.deepEqual(r.actions.map(a=>a.action).sort(),p.actions.map(a=>a.action).sort());allMenus++;
    }else{
      assert.equal(r.actions.length,1);
      if(chosen)assert.equal(r.actions[0].action,chosen.action);
      else selectedReplies++;
    }
    for(const a of r.actions){
      const original=p.actions.find(c=>c.action===a.action);assert(original);
      assert.equal(a.bound,original.bounds[proof.side][i]);assert.equal(a.total,original.total);assert.equal(a.missing,original.missing);
      assert.deepEqual(a.outcomes.map(e=>e.child).sort(),original.outcomes.filter(e=>e.weight>0).map(e=>e.child).sort());
      assert.equal(a.total,a.missing+a.outcomes.reduce((n,e)=>n+e.weight,0));
      for(const e of a.outcomes){
        const source=original.outcomes.find(v=>v.child===e.child),receipt=indexedOriginalReceipt(root,e.child);
        assert.equal(source.ref,e.ref);assert.equal(source.weight,e.weight);assert.equal(source.outcome,e.outcome);
        assert.equal(receipt.previousJournalHash,id);assert.equal(receipt.proposalHash,a.action);assert.deepEqual(receipt.proposal,a.proposal);
        assert.equal(nodes.get(e.child).bound,e.bound);signed++;check(e.child);
      }
    }
  }
  check(proof.parent,proof.action);assert.equal(visited.size,nodes.size);
  console.log(JSON.stringify({graph:proof.graph,proof:proof.digest,status:proof.status,side:proof.side,direction:proof.direction,
    value:proof.value,positions:nodes.size,signed,allMenus,selectedReplies,endings:proof.rows.filter(r=>r.mode==='terminal').map(r=>({hand:r.revision,...r.ending}))}));
}
