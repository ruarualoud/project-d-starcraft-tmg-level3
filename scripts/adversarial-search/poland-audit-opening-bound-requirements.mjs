import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from '../lib/development-context.mjs';
import {directory} from './poland-budget-root.mjs';
import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {originalBoundProof} from './poland-original-bound-proof.mjs';
import {openingReactionStamp} from './poland-original-inputs.mjs';
import {openingReactionPublication,openingReactionView} from './poland-search-opening-reactions.mjs';

const g=originalGraph(),root=g.data.root,opening=g.rows.get(root);
const entryReactionStamp=openingReactionStamp(new URL('equipped-match/',directory));
function checkedQueries(start,a){
  const results=[];
  for(const side of ['player1','player2'])for(const direction of ['lower','upper']){
    const i=direction==='lower'?0:1,q=originalBoundProof({root,parent:start.journal,action:a.action,side,direction});
    assert(q&&q.graph===g.sha256&&q.status!=='awaiting_audit','Current graph awaits a matching independent value audit');
    assert.deepEqual(q.interval,a.bounds[side]);
    const f=q.frontier;
    if(!f){results.push({side,direction,status:q.status,interval:q.interval,proof:q.digest??null});continue;}
    let parent=start.journal,move=a;
    for(const step of f.chain){
      const node=g.rows.get(parent);
      if(step.mode==='forced'){
        assert(['verified_singleton','verified_finite'].includes(node.menu));assert.equal(node.actions.length,1);move=node.actions[0];
      }else{assert.equal(node,start);assert.equal(step.mode,'selected');}
      assert.equal(step.parent,parent);assert.equal(step.action,move.action);
      assert.equal(move.missing,0);const edges=move.outcomes.filter(e=>e.weight>0);
      assert.equal(edges.length,1);assert.equal(edges[0].weight,move.total);assert.equal(edges[0].child,step.receipt);
      const r=indexedOriginalReceipt(root,step.receipt);assert.equal(r.previousJournalHash,parent);assert.equal(r.proposalHash,move.action);
      parent=r.journalHash;
    }
    const node=g.rows.get(f.parent);assert.equal(parent,node.journal);assert.equal(f.hand,node.revision+1);
    if(f.mode==='all_actions'||f.mode==='one_action'){
      assert.equal(f.mode,(node.side===side)===(direction==='lower')?'one_action':'all_actions');
      const unresolved=node.actions.filter(c=>c.bounds[side][i]===q.interval[i]);
      assert.equal(f.unresolved,unresolved.length);assert.equal(f.listed,node.actions.length);
      for(const input of f.choices)assert(unresolved.some(c=>c.action===input.action&&(!input.receipt||c.outcomes.some(e=>e.child===input.receipt))));
    }else if(f.mode==='one_outcome'){
      const dice=node.actions.find(c=>c.action===f.action);assert.equal(f.missing,dice.missing);assert.equal(f.total,dice.total);
      assert.equal(f.covered,dice.outcomes.reduce((n,e)=>n+e.weight,0));
    }else assert(['terminal_ruling','menu_pending'].includes(f.mode));
    results.push({side,direction,interval:q.interval,status:q.status,mode:f.mode,parent:f.parent,hand:f.hand,
      owner:f.owner,legal:f.legal??null,listed:f.listed??null,unresolved:f.unresolved??null,openMenu:f.openMenu??null,
      ...(f.mode==='one_outcome'?{total:f.total,missing:f.missing}:{}),forced:f.chain.filter(s=>s.mode==='forced').length});
  }
  assert.equal(results.length,4);return results;
}
const rows=[];
for(const a of opening.actions.filter(a=>a.kind==='deploy')){
  const result={action:a.action,unit:a.unit,receipt:a.outcomes[0].child,queries:checkedQueries(opening,a)};
  const view=openingReactionView(root,result.receipt);
  if(view){
    result.reactionMenus=openingReactionPublication(g,view);
    for(const menu of result.reactionMenus){
      const parent=g.rows.get(menu.parent);
      for(const edge of menu.edges)if(edge.published){
        const action=parent.actions.find(v=>v.action===edge.action);
        edge.queries=checkedQueries(parent,action);
      }
    }
  }
  rows.push(result);
}
const rootQueries=rows.flatMap(r=>r.queries),queries=rootQueries.length,open=rootQueries.filter(q=>q.mode).length;
assert(rows.length>0);assert.equal(queries,4*rows.length);assert.equal(originalGraph().sha256,g.sha256,'Graph changed during audit');
const entryRows=rows.filter(r=>r.reactionMenus?.length);
const menus=entryRows.flatMap(r=>r.reactionMenus),edges=menus.flatMap(m=>m.edges);
const initialOwner=opening.side;
const atReply=entryRows.flatMap(r=>r.queries.filter(q=>r.reactionMenus.some(m=>
  m.menuPublished&&m.side!==initialOwner&&m.parent===q.parent&&m.legal===q.legal&&
  ['all_actions','one_action'].includes(q.mode))));
const entryReactions={deployments:entryRows.length,signed:edges.length,published:edges.filter(e=>e.published).length,
  certifiedMenus:menus.filter(m=>m.complete).length,publishedMenus:menus.filter(m=>m.menuPublished).length,
  conditionalQueries:edges.reduce((n,e)=>n+(e.queries?.length??0),0),queriesAtOpponent:atReply.length};
const output={root,binding:g.data.binding,graphSha256:g.sha256,deployments:rows.length,queries,open,entryReactionStamp,entryReactions,rows,trainingTruth:false};
await atomicWrite(fileURLToPath(new URL('equipped-match/opening-bound-requirements.public.json',directory)),JSON.stringify(output)+'\n');
console.log(JSON.stringify({root,graph:g.sha256,deployments:rows.length,queries,open}));
