import assert from 'node:assert/strict';
import {search} from '../../../portable-search-kit/lib/search.mjs';
import {goalOperators,rollKernel,reverseEvidence} from './poland-regress.mjs';

export function reverseRoute(rows,initialHash,obligation,offset=0){
  assert(rows.length);
  const hashes=[initialHash,...rows.map(r=>r.frame.hash)];
  for(const [i,row] of rows.entries()){
    assert.equal(row.receipt.preStateHash,hashes[i]);
    assert.equal(row.receipt.postStateHash,hashes[i+1]);
  }
  const windows=[];
  const route=[];
  let target=hashes.at(-1);
  for(let end=rows.length;end>0;){
    // The portable solver supports at most 128 steps per invocation. The exact boundary
    // hash is the obligation handed back to the preceding window.
    const start=Math.max(0,end-64);
    const journal=rows.slice(start,end).map(r=>r.receipt);
    const edges=new Map(journal.map(r=>[r.preStateHash,r]));
    const finalWindow=end===rows.length;
    const goal=finalWindow?obligation:'reach-'+target;
    const targets=new Set([target]);
    const version='poland-route-'+hashes.at(-1);
    const createHost=()=>({version,goal,perspective:'player1',opponent:'player2',
      openings:()=>[{id:'segment',state:{ref:hashes[start]}}],
      terminal:s=>targets.has(s.ref)?1:null,
      owner:s=>edges.get(s.ref).applyingSeatKey,
      menu:s=>({actions:[edges.get(s.ref).proposalHash],complete:false}),
      chance:(s,a)=>{const r=edges.get(s.ref);assert.equal(a,r.proposalHash);return rollKernel(r);},
      apply:(s,a,o)=>{const r=edges.get(s.ref);assert.equal(a,r.proposalHash);
        assert.ok(rollKernel(r).outcomes.some(v=>v.id===o));
        return {state:{ref:r.postStateHash},event:r.eventsHash};},
      ...goalOperators(goal,targets,journal)});
    const result=search(createHost,{depth:journal.length,edgeBudget:journal.length,reverseBudget:journal.length});
    const ev=reverseEvidence(result);
    assert.equal(ev.witness?.length,journal.length);
    for(const [i,step] of ev.witness.entries()){
      assert.equal(step.before,hashes[start+i]);assert.equal(step.action,journal[i].proposalHash);
      assert.equal(step.after,i===journal.length-1?goal:hashes[start+i+1]);
      assert.equal(step.owner,journal[i].applyingSeatKey);
    }
    windows.unshift({from:offset+start,to:offset+end,anchor:target,goal,predecessors:ev.operators,
      verified:ev.witness.length,unknownAlternatives:result.unresolved.filter(g=>g.reason==='unlisted_actions').length});
    route.unshift(...ev.witness);
    target=hashes[start];
    end=start;
  }
  assert.equal(target,initialHash);assert.equal(route.length,rows.length);
  return {windows,route};
}
