import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {signedHitPool} from './poland-hit-pool-evidence.mjs';
import {describeOriginalAction,graphReceipt,hasOriginalValueAudit,originalGraph} from './poland-original-graph-replay.mjs';

const probability=q=>q.split('/').map(BigInt);
function compare(a,b){
  const [an,ad]=probability(a),[bn,bd]=probability(b);
  return an*bd-bn*ad;
}
function gcd(a,b){while(b)[a,b]=[b,a%b];return a;}

export function weightedBound(total,missing,outcomes,direction){
  assert(Number.isSafeInteger(total)&&total>0&&Number.isSafeInteger(missing)&&missing>=0);
  assert(['lower','upper'].includes(direction));
  let numerator=direction==='lower'?0n:BigInt(missing),denominator=1n,mass=missing;
  for(const e of outcomes){
    assert(Number.isSafeInteger(e.weight)&&e.weight>0);
    const [n,d]=probability(e.bound);assert(n>=0n&&d>0n&&n<=d);
    numerator=numerator*d+n*BigInt(e.weight)*denominator;denominator*=d;
    const common=gcd(numerator,denominator);numerator/=common;denominator/=common;mass+=e.weight;
  }
  assert.equal(mass,total);denominator*=BigInt(total);
  const common=gcd(numerator,denominator);return numerator/common+'/'+(denominator/common);
}

// Follow actual compulsory transitions and identify the first unresolved decision for this one-sided query.
function firstOpenRequirement(graph,start,selected,side,lower){
  const index=lower?0:1,limit=lower?'0/1':'1/1',chain=[];
  let p=start,a=selected;
  for(;;){
    if(!a){
      const count=p.declaredLegalActions?.length??(p.menu==='verified_singleton'?1:p.legalActions?.length??null);
      if(!['verified_singleton','verified_finite'].includes(p.menu)||p.actions.length!==1){
        const unresolved=p.actions.filter(move=>move.bounds[side][index]===limit);
        const choices=unresolved.slice(0,8).map(move=>{
          const edge=move.outcomes.find(e=>e.weight>0);if(!edge)return {action:move.action,kind:move.kind};
          const r=graphReceipt(graph,{p,a:move,edge});
          return {action:move.action,kind:move.kind,input:describeOriginalAction(r),receipt:edge.child};
        });
        const mode=p.menu==='terminal'?'terminal_ruling':!p.side||p.menu==='frontier'?'menu_pending':(p.side===side)===lower?'one_action':'all_actions';
        return {chain,parent:p.journal,hand:p.revision+1,owner:p.side,mode,legal:count,listed:p.actions.length,
          openMenu:!['verified_singleton','verified_finite','terminal'].includes(p.menu),
          unresolved:unresolved.length,alreadyImproved:p.actions.length-unresolved.length,choices};
      }
      a=p.actions[0];
    }
    const positive=a.outcomes.filter(e=>e.weight>0);
    if(a.missing||positive.length!==1||positive[0].weight!==a.total){
      const witness=a.kind==='roll_ranged_attack_hit_pool'?positive[0]:null;
      const pool=witness?signedHitPool(graphReceipt(graph,{p,a,edge:witness}),witness.ref):null;
      return {chain,parent:p.journal,hand:p.revision+1,owner:p.side,mode:'one_outcome',action:a.action,
        ...(pool?.armourDemand?{armourDemand:pool.armourDemand}:{}),
        total:a.total,covered:a.total-a.missing,missing:a.missing,observed:positive.length,
        outcomes:positive.slice(0,8).map(e=>({receipt:e.child,weight:e.weight}))};
    }
    const child=graph.rows.get(positive[0].child);assert.equal(child.revision,p.revision+1);
    assert.equal(child.bounds[side][index],limit);
    chain.push({hand:child.revision,parent:p.journal,kind:a.kind,action:a.action,receipt:child.journal,
      mode:p===start&&selected?'selected':'forced'});
    p=child;a=null;
  }
}

// For a lower bound one maximizing move suffices; the minimizing seat must be covered in full.
// Upper bounds reverse the two roles. Chance always includes all mass, with the universal bound on unseen outcomes.
export function originalBoundProof({root,parent,action,side,direction}){
  if(!['player1','player2'].includes(side)||!['lower','upper'].includes(direction))return null;
  const g=originalGraph(),start=g?.rows.get(parent);
  if(!start||g.data.root!==root)return null;
  const fixed=action==null?null:start.actions.find(a=>a.action===action);
  if(action!=null&&!fixed)return null;
  const lower=direction==='lower',index=lower?0:1,universal=lower?'0/1':'1/1';
  const interval=(fixed??start).bounds[side];
  const base={root,binding:g.data.binding,graph:g.sha256,parent,state:start.state,action:action??null,side,direction,interval};
  if(!hasOriginalValueAudit(g))return {...base,interval:null,status:'awaiting_audit'};
  if(interval[index]===universal&&interval[0]===interval[1])return {...base,status:'universal'};
  if(interval[index]===universal)return {...base,status:'universal',frontier:firstOpenRequirement(g,start,fixed,side,lower)};
  const rows=[],endings=new Map(g.data.endings.map(t=>[t.journal,t]));
  function choice(a,p){
    const outcomes=[];
    for(const e of a.outcomes){
      if(!e.weight)continue;
      const child=g.rows.get(e.child);assert.equal(child.revision,p.revision+1);
      const bound=visit(child);
      outcomes.push({child:e.child,weight:e.weight,bound,outcome:e.outcome,ref:e.ref});
    }
    const bound=a.bounds[side][index];assert.equal(weightedBound(a.total,a.missing,outcomes,direction),bound);
    const witness=a.outcomes.find(e=>e.weight>0),r=witness?graphReceipt(g,{p,a,edge:witness}):null;
    return {action:a.action,kind:a.kind,unit:a.unit,ability:a.ability??null,
      input:r?describeOriginalAction(r):null,proposal:r?.proposal??null,bound,total:a.total,missing:a.missing,outcomes};
  }
  function visit(p,selected){
    const bound=(selected??p).bounds[side][index];
    const row={parent:p.journal,state:p.state,revision:p.revision,bound};
    rows.push(row);
    if(!selected&&p.menu==='terminal'){
      const end=endings.get(p.journal);assert(end);assert.equal(end.state,p.state);
      row.mode='terminal';row.ending={outcome:end.outcome,scores:end.scores,reason:end.reason};
      assert.equal(bound,end.outcome==='unknown'?universal:end.outcome===side?'1/1':'0/1');return bound;
    }
    if(!selected&&bound===universal){row.mode='universal';return bound;}
    assert(['player1','player2'].includes(p.side));
    const one=(p.side===side)===lower;
    let actions;
    if(selected){row.mode='selected';actions=[selected];}
    else if(one){
      row.mode='one';
      const candidates=p.actions.filter(a=>a.bounds[side][index]===bound);
      candidates.sort((a,b)=>a.outcomes.length-b.outcomes.length||a.action.localeCompare(b.action));
      assert(candidates.length);actions=[candidates[0]];
    }else{
      row.mode='all';actions=p.actions;
      if(p.menu==='verified_singleton'){assert.equal(actions.length,1);assert.equal(actions[0].action,p.onlyAction);}
      else{assert.equal(p.menu,'verified_finite');assert.deepEqual([...p.legalActions].sort(),actions.map(a=>a.action).sort());}
      assert(actions.length);
    }
    row.owner=p.side;row.available=p.declaredLegalActions?.length??(p.menu==='verified_singleton'?1:p.legalActions?.length??null);
    row.menuEvidence=p.nativeMenuEvidence??p.menuEvidence??null;
    row.actions=actions.map(a=>choice(a,p));
    const extremum=row.actions.map(a=>a.bound).reduce((a,b)=>(compare(a,b)>0n)===(p.side===side)?a:b);
    assert.equal(extremum,bound);
    return bound;
  }
  assert.equal(visit(start,fixed),interval[index]);
  const proof={...base,status:'verified',value:interval[index],rows};
  return {...proof,digest:hash(proof)};
}
