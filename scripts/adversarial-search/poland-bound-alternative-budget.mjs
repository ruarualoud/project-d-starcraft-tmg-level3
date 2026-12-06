import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {savedChoiceProgress,saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {originalLineIdle} from './poland-opening-reply-requests.mjs';
import {originalBoundProof} from './poland-original-bound-proof.mjs';

function greater(a,b){
  const [an,ad]=a.split('/').map(BigInt),[bn,bd]=b.split('/').map(BigInt);
  return an*bd>bn*ad;
}
// Allocate rollout budget to an unresolved competitor of a move whose value is already known.
// This only ranks work. Every other choice remains available for action and reachability queries.
function alternatives(graph){
  const options=[];
  for(const p of graph.rows.values()){
    if(p.actions.length<2)continue;
    const side=p.side,[lo,hi]=p.bounds[side];if(lo===hi)continue;
    const exact=p.actions.filter(a=>a.bounds[side][0]===a.bounds[side][1]);
    if(!exact.length)continue;
    const benchmark=exact.reduce((a,b)=>greater(b.bounds[side][1],a.bounds[side][1])?b:a);
    for(const a of p.actions){
      const value=a.bounds[side];if(value[0]===value[1]||!greater(value[1],benchmark.bounds[side][1]))continue;
      for(const e of a.outcomes){
        const child=graph.rows.get(e.child);
        if(e.weight>0&&child.bounds[side][0]!==child.bounds[side][1])options.push({p,side,benchmark,a,e});
      }
    }
  }
  options.sort((x,y)=>x.p.revision-y.p.revision||x.e.child.localeCompare(y.e.child));
  return options;
}
export function firstBoundComparison(graphDigest){
  const graph=originalGraph();if(graph?.sha256!==graphDigest)return null;
  const candidate=alternatives(graph)[0];if(!candidate)return null;
  const {p,side,benchmark,a,e}=candidate,root=graph.data.root;
  const proof=originalBoundProof({root,parent:p.journal,action:benchmark.action,side,direction:'upper'});
  if(proof?.status!=='verified'||proof.graph!==graphDigest)return null;
  const receipt=benchmark.outcomes.find(o=>o.weight>0).child;
  return {root,parent:p.journal,state:p.state,hand:p.revision+1,rootRevision:graph.rows.get(root).revision,side,
    benchmark:{action:benchmark.action,kind:benchmark.kind,receipt,interval:benchmark.bounds[side]},graph:proof.graph,certificate:proof.digest,
    alternative:{action:a.action,kind:a.kind,receipt:e.child,interval:a.bounds[side],
      continuation:savedChoiceProgress(graph.data.binding,root,p.journal,a.action,e.child)?.task??null},
    decisions:proof.rows.filter(r=>r.mode==='all'&&r.actions.length>1||r.mode==='one'&&r.available>1)
      .map(r=>({parent:r.parent,hand:r.revision+1,owner:r.owner,mode:r.mode,available:r.available,used:r.actions.length})),
    terminals:proof.rows.filter(r=>r.mode==='terminal').map(r=>({journal:r.parent,hand:r.revision,...r.ending}))};
}
export function nextBoundAlternative(after=null){
  const graph=originalGraph();if(!graph)return null;
  const options=alternatives(graph);
  const offset=options.findIndex(x=>x.e.child===after)+1,root=graph.data.root;
  for(let i=0;i<options.length;i++){
    const {p,side,benchmark,a,e}=options[(offset+i)%options.length];
    const existing=savedChoiceProgress(graph.data.binding,root,p.journal,a.action,e.child);
    if(existing&&(!['queued','waiting_for_budget'].includes(existing.status)||!originalLineIdle(existing.task)))continue;
    const proof=originalBoundProof({root,parent:p.journal,action:benchmark.action,side,direction:'upper'});
    if(proof?.status!=='verified')continue;
    const receipt=indexedOriginalReceipt(root,e.child);
    const next=existing??saveOriginalChoice(graph,receipt);
    return {root,parent:p.journal,hand:p.revision+1,side,benchmark:benchmark.action,benchmarkBound:proof.value,
      certificate:proof.digest,graph:proof.graph,action:a.action,upper:a.bounds[side][1],child:e.child,task:next.task};
  }
  return null;
}
