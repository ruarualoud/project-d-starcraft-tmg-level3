import assert from 'node:assert/strict';
import {evaluateWarmachineExactOwnerChanceDagV1 as evaluate} from '../../../portable-search-kit/reference/src/search/exact-owner-chance-dag-value-v1.mjs';

const probability=(n=1,d=1)=>({numerator:String(n),denominator:String(d)});
const format=v=>v.numerator+'/'+v.denominator;
const atMost=(a,b)=>BigInt(a.numerator)*BigInt(b.denominator)<=BigInt(b.numerator)*BigInt(a.denominator);

// Each key identifies an actual journal head. Parent and child keep their own history even at identical coordinates.
export function valueReport(db,root,job) {
  const rows=db.prepare('SELECT id,depth,terminal,winner,round,scores,owner,count,cursor,complete,gaps FROM node ORDER BY depth,id').all();
  const seen=db.prepare('SELECT parent,action,outcome,total,weight,child,summary FROM edge ORDER BY rowid').all();
  const graph={nodes:[],edges:[],rootBranches:[{actionKey:'conditional-action',successors:[{stateHash:root,probability:probability()}]}]};
  const unknown='@open',byParent=new Map(),terminal=new Map(),replies=[],missingDice=[];
  const rowById=new Map(rows.map(row=>[row.id,row]));
  for(const edge of seen){
    if(!byParent.has(edge.parent))byParent.set(edge.parent,new Map());
    const local=byParent.get(edge.parent);
    if(!local.has(edge.action))local.set(edge.action,{total:edge.total,weight:0});
    const group=local.get(edge.action);assert.equal(group.total,edge.total);group.weight+=edge.weight;
    if(edge.weight)graph.edges.push({fromStateHash:edge.parent,toStateHash:edge.child,actionKey:edge.action,probability:probability(edge.weight,edge.total)});
    if(rowById.get(edge.parent).owner!==job.side&&rowById.get(edge.parent).depth<=8){
      replies.push({parent:edge.parent,receipt:edge.child,depth:rowById.get(edge.parent).depth,action:edge.action,...JSON.parse(edge.summary)});
    }
  }
  const endings=[],gaps={openMenus:0,frontierStates:0,partialDice:0},indices=new Map();
  for(const row of rows){
    if(row.terminal){terminal.set(row.id,row.winner);
      endings.push({journal:row.id,steps:row.depth,round:row.round,scores:JSON.parse(row.scores),winner:row.winner});continue;}
    if(!row.owner||!byParent.has(row.id)){terminal.set(row.id,'unknown');gaps.frontierStates++;continue;}
    graph.nodes.push({stateHash:row.id,decisionKind:'owned_choice',decisionOwnerSideKey:row.owner});
    if(!row.complete||row.cursor<row.count){
      gaps.openMenus++;graph.edges.push({fromStateHash:row.id,toStateHash:unknown,actionKey:'@unlisted',probability:probability()});
    }
    for(const [key,g] of byParent.get(row.id)){
      assert(g.weight>=0&&g.weight<=g.total);
      if(g.weight<g.total){gaps.partialDice++;missingDice.push({journal:row.id,action:key,covered:g.weight,total:g.total});
        graph.edges.push({fromStateHash:row.id,toStateHash:unknown,actionKey:key,probability:probability(g.total-g.weight,g.total)});}
    }
    if(row.gaps)for(const gap of JSON.parse(row.gaps)){indices.set(gap.type,(indices.get(gap.type)??0)+1);}
  }
  terminal.set(unknown,'unknown');
  function solve(side){
    const metrics=new Map([...terminal].map(([id,w])=>[id,w==='unknown'?{lower:0,upper:1}:{lower:Number(w===side),upper:Number(w===side)}]));
    const res=evaluate(graph,{perspectiveSideKey:side,terminalMetricByStateHash:metrics,objectives:[{objectiveKey:'lower',dimensionKeys:['lower']},{objectiveKey:'upper',dimensionKeys:['upper']}]});
    assert(res.exactComplete,res.issues.join(', '));
    const [lo,hi]=res.objectives;
    const actions=(policy,key)=>new Map(policy.policyRows.map(row=>[row.stateHash,
      new Map(row.actionRows.map(a=>[a.actionKey,a.value[key]]))]));
    const low=actions(lo,'lower'),high=actions(hi,'upper');
    for(const r of replies){
      const lower=low.get(r.parent),upper=high.get(r.parent),l=lower?.get(r.action),u=upper?.get(r.action);
      r[side==='player1'?'interval':'protossInterval']=l&&u?[format(l),format(u)]:['0/1','1/1'];
      if(!l||!u)continue;
      const maximizes=r.side===side,alternatives=maximizes?upper:lower;
      // Includes @unlisted whenever the acting player has uncovered choices.
      const strongest=[...alternatives].every(([action,bound])=>action===r.action||
        (maximizes?atMost(bound,l):atMost(u,bound)));
      if(strongest)(r.provedBestFor??=[]).push(side);
    }
    return [format(lo.bestRootValue.lower),format(hi.bestRootValue.upper)];
  }
  const interval=solve('player1'),protossInterval=solve('player2');
  return {interval,protossInterval,edges:seen.length,decisions:graph.nodes.length,maxDepth:Math.max(...rows.map(r=>r.depth)),roundReached:Math.max(...rows.map(r=>r.round)),
    terminalCount:endings.length,endings:endings.slice(0,8),replies:replies.slice(0,30),gaps,spatialAndParameterDomains:Object.fromEntries(indices),
    missingDice:missingDice.slice(0,8),fullMatchAdmission:false,trainingTruth:false};
}
