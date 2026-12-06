import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {encodeKnowledgeDecision, featureVector} from './knowledge-features-v2.mjs';
import {randomStream} from './actor-critic-v1.mjs';

export const ENTITY_PILOT='starcraft_visible_entity_pool_pilot_v1';
const W=32;
const sides=['self','opponent'];
const byHash=(a,b)=>a.tag.localeCompare(b.tag);
const tagged=value=>({tag:hash(value),value});
const unordered=new Set(['placements','finalModelPositions','modelObjectives','paymentCardInstanceIds','attackerModelIds','casualtyModelIds','equipment','statuses','keywords']);

// The only entry point taking a native decision delegates disclosure and reference checks
// to the existing player port. The network receives numeric rows, never a Room or a hidden unit.
export function encodeEntityDecision(input) {
  const choices=[];let facts;
  encodeKnowledgeDecision({...input,onVisibleContext:v=>{facts=v;},onVisibleChoice:(value,key)=>choices.push({value,key})});
  return entityFrame(input.knowledge.observation,facts,choices);
}
export function entityFrame(observation,facts,choices) {
  const refs=new Map(),parents=new Map(),units=[],assets=[];
  function bind(ref,description,parent){refs.set(ref,description);if(parent)parents.set(ref,parent);}
  const global={...facts,sides:{},board:undefined};
  for(const side of sides) {
    const {units:entries,cards,roster,ownResourceRows,...scalar}=observation.sides[side];global.sides[side]=scalar;
    entries.forEach((u,index)=>{
      const {models,equipment,...rest}=u,unitRef=side+'/unit/'+index;
      const children=(models??[]).map((m,i)=>tagged({...m,equipment:(equipment??[]).filter(e=>e.modelIndex===i).map(e=>e.name).sort()}));
      const body={...rest,unassignedEquipment:(equipment??[]).filter(e=>e.modelIndex==null||e.modelIndex<0).map(e=>e.name).sort()};
      const sorted=[...children].sort(byHash);
      const unit={tag:hash([body,sorted.map(m=>m.tag)]),side,features:featureVector(body,64),models:sorted.map(m=>featureVector(m.value,32))};
      units.push(unit);
      bind(unitRef,{side,type:u.type,unit:unit.tag},unit);
      children.forEach((m,i)=>bind(unitRef+'/model/'+i,{side,type:u.type,unit:unit.tag,model:m.tag},unit));
    });
    for(const [kind,rows] of Object.entries({card:cards,roster,ownResource:ownResourceRows})) {
      if(rows==null){global.sides[side][kind+'Known']=false;continue;}
      global.sides[side][kind+'Known']=true;
      rows.forEach((row,i)=>{
        if(kind==='card')bind(side+'/card/'+i,{side,kind,record:row.recordKey,readiness:row.readiness});
        assets.push({kind,side,row});
      });
    }
  }
  const board={};
  for(const [kind,rows] of Object.entries(observation.board)){
    if(!Array.isArray(rows)){board[kind]=rows;continue;}
    rows.forEach((row,i)=>{
      const prefix={terrain:'terrain',tokens:'board/token',tableMarkers:'board/marker'}[kind];
      if(prefix)bind(prefix+'/'+i,{kind,record:hash(row)});
      assets.push({kind,row});
    });
  }
  global.board=board;
  function normalize(value,field) {
    if(typeof value==='string')return refs.get(value)??value;
    if(Array.isArray(value)){
      const rows=value.map(row=>normalize(row));
      return unordered.has(field)?rows.map(tagged).sort(byHash).map(x=>x.value):rows;
    }
    if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,normalize(v,k)]));
    return value;
  }
  units.sort(byHash);
  const indexByUnit=new Map(units.map((u,i)=>[u,i]));
  const actions=choices.map(({key,value})=>({key,features:featureVector(normalize(value),64),
    actor:indexByUnit.get(parents.get(value.actor))??-1,target:indexByUnit.get(parents.get(value.target))??-1}));
  return {version:ENTITY_PILOT,global:featureVector(normalize(global),96),units,
    assets:assets.map(row=>tagged(normalize(row))).sort(byHash).map(a=>featureVector(a.value,48)),actions};
}

const layerShapes={model:[32,W],unit:[64+W,W],asset:[48,W],context:[96+3*W,W],
  choice:[64+2*W,W],actor:[2*W,1],value:[W,1]};
export function createEntityPolicy(seed=17) {
  const random=randomStream(seed),layers={};
  for(const [name,[inputs,outputs]] of Object.entries(layerShapes)){
    layers[name]=Array.from({length:(inputs+1)*outputs},(_,i)=>i<inputs*outputs?(random.next()*2-1)/Math.sqrt(inputs):0);
  }
  return {version:ENTITY_PILOT,layers};
}
const zeros=n=>Array(n).fill(0);
export function entityForward(policy,frame,training=false) {
  assert.equal(policy.version,ENTITY_PILOT);assert.equal(frame.version,ENTITY_PILOT);
  assert.ok(frame.actions.length);
  const tape=[],gradients=training?Object.fromEntries(Object.entries(policy.layers).map(([k,w])=>[k,zeros(w.length)])):null;
  const node=v=>({v,g:training?zeros(v.length):null});
  function dense(name,parts,linear=false) {
    const weights=policy.layers[name],x=parts.flatMap(p=>p.v),[n,m]=layerShapes[name];
    assert.equal(x.length,n);assert.equal(weights.length,(n+1)*m);
    const y=node(Array.from({length:m},(_,j)=>{
      let sum=weights[n*m+j];for(let k=0;k<n;k++)sum+=weights[j*n+k]*x[k];
      return linear?sum:Math.tanh(sum);
    }));
    if(training)tape.push(()=>{
      const dw=gradients[name];
      for(let j=0;j<m;j++){
        const d=y.g[j]*(linear?1:1-y.v[j]**2);dw[n*m+j]+=d;let k=0;
        for(const p of parts)for(let i=0;i<p.v.length;i++,k++){
          dw[j*n+k]+=d*x[k];p.g[i]+=d*weights[j*n+k];
        }
      }
    });
    return y;
  }
  function pool(rows) {
    const out=node(zeros(W)),scale=1/Math.sqrt(Math.max(1,rows.length));
    for(const r of rows)for(let i=0;i<W;i++)out.v[i]+=r.v[i]*scale;
    if(training)tape.push(()=>{for(const r of rows)for(let i=0;i<W;i++)r.g[i]+=out.g[i]*scale;});
    return out;
  }
  const units=frame.units.map(u=>dense('unit',[node(u.features),pool(u.models.map(m=>dense('model',[node(m)])))]));
  const context=dense('context',[node(frame.global),...sides.map(side=>pool(units.filter((_,i)=>frame.units[i].side===side))),
    pool(frame.assets.map(a=>dense('asset',[node(a)])))]);
  const empty=node(zeros(W));
  const logits=frame.actions.map(a=>{
    const choice=dense('choice',[node(a.features),units[a.actor]??empty,units[a.target]??empty]);
    // Bilinear context makes relative action preferences depend on the shared board.
    const products=node(context.v.map((x,i)=>x*choice.v[i]));
    if(training)tape.push(()=>{for(let i=0;i<W;i++){context.g[i]+=products.g[i]*choice.v[i];choice.g[i]+=products.g[i]*context.v[i];}});
    return dense('actor',[choice,products],true);
  });
  const critic=dense('value',[context]),max=Math.max(...logits.map(l=>l.v[0]));
  const exps=logits.map(l=>Math.exp(l.v[0]-max)),total=exps.reduce((a,b)=>a+b,0);
  const logProbs=logits.map(l=>l.v[0]-max-Math.log(total));
  const result={probabilities:exps.map(x=>x/total),logProbs,value:critic.v[0]};
  if(training)result.backward=(dLogits,dValue)=>{
    assert.equal(dLogits.length,logits.length);
    logits.forEach((l,i)=>{l.g[0]=dLogits[i];});critic.g[0]=dValue;
    for(let i=tape.length-1;i>=0;i--)tape[i]();
    return gradients;
  };
  return result;
}

// Isolated clipped PPO experiment. Each sample is bound to the same generating policy.
// Production admission and the frozen roster-search policy are owned by the main learner.
export function entityPpoLoss(policy,batch,withGradient=false) {
  assert.ok(batch.length);
  const gradients=withGradient?Object.fromEntries(Object.entries(policy.layers).map(([k,w])=>[k,zeros(w.length)])):null;
  let loss=0,kl=0,entropy=0;
  for(const row of batch){
    const out=entityForward(policy,row.frame,withGradient),p=out.probabilities,index=row.index;
    const ratio=Math.exp(out.logProbs[index]-row.oldLogProb),clip=x=>Math.max(-0.2,Math.min(0.2,x));
    const bounded=1+clip(ratio-1),adv=row.advantage;
    const h=-p.reduce((s,x,i)=>s+x*out.logProbs[i],0),v=out.value,vc=row.oldValue+clip(v-row.oldValue);
    const err=v-row.target,clippedErr=vc-row.target;
    loss+=(-Math.min(ratio*adv,bounded*adv)+0.25*Math.max(err**2,clippedErr**2)-0.01*h)/batch.length;
    kl+=(ratio-1-Math.log(ratio))/batch.length;entropy+=h/batch.length;
    if(withGradient){
      const da=(adv>=0?ratio<=1.2:ratio>=0.8)?-ratio*adv:0;
      const dv=err**2>=clippedErr**2?err:Math.abs(v-row.oldValue)<=0.2?clippedErr:0;
      const g=out.backward(p.map((x,i)=>(da*((i===index?1:0)-x)+0.01*x*(out.logProbs[i]+h))/batch.length),0.5*dv/batch.length);
      for(const [name,vector] of Object.entries(g))for(let i=0;i<vector.length;i++)gradients[name][i]+=vector[i];
    }
  }
  return {loss,kl,entropy,gradients};
}
