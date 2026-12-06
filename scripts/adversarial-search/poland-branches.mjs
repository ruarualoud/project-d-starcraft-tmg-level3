import assert from 'node:assert/strict';
import fs from 'node:fs';
import {context,read,save,out} from './poland-runtime.mjs';
import {select,fixedParams} from './poland-policy.mjs';
import {adjudicate} from './match-host.mjs';
import {enumerateParameters} from './adapter.mjs';
import {canonicalStarcraftTmgJson as canonical} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const ctx = context();
const mode = process.argv[2] ?? 'deployment';
let sequence = 0;
const receipts=[];
const unknown = () => [0, 1];
const provedStates={};
function covered(env,d,proposals){
  const n=ctx.runtime.enumerate(env.state,{sideKey:d.side,matchBinding:env.matchBinding});
  if(!n.legalSpaceComplete||n.unsupportedDiagnostics?.length)return false;
  const keys=new Set(proposals.map(canonical));
  if(d.space.finiteActions.some(a=>!keys.has(canonical({kind:'finite',actionKey:a.actionKey}))))return false;
  return d.space.parameterDomains.every(domain=>{
    const pars=enumerateParameters(domain.parameterSchema);
    return pars.complete && pars.values.every(parameters=>keys.has(canonical({kind:'parameterized',domainId:domain.domainId,parameters})));
  });
}

function explain(decision, proposal) {
  if (proposal.kind === 'finite') return decision.space.finiteActions.find(row => row.actionKey === proposal.actionKey).action;
  return decision.space.parameterDomains.find(row => row.domainId === proposal.domainId);
}

function apply(env, decision, proposal) {
  const move = ctx.commit(env, decision, proposal, 'poland-branch-' + mode + '-' + (++sequence));
  receipts.push(move.receipt);
  const a = move.receipt.action;
  const params = proposal.parameters || {};
  const point = params.path?.at(-1);
  const entry=explain(decision,proposal);
  return {env: move.envelope, events:move.receipt.events, public: {type:entry.actionType, executedType:a.actionType, actor:a.pieceId??entry.pieceId, target:params.targetUnitId,
    ability:entry.abilityName??a.abilityName??a.sourceAction?.abilityName,weapon:entry.weaponName??a.weaponName,
    first:a.chosenFirstActorSideKey, side:decision.side, point:point ? [point.xMilliInches/1000,point.yMilliInches/1000] : null,
    hash:move.envelope.stateHash, events:move.receipt.events.map(e=>e.type),
    rolls:move.receipt.chanceReveal?.reveals?.map(r=>r.outcome)??[], bounds:unknown()}};
}

function shift(proposal, dx) {
  const copy=structuredClone(proposal), p=copy.parameters;
  p.entryAlongEdgeMilliInches+=dx;
  for(const point of [...p.path,...p.placements]) point.xMilliInches+=dx;
  return copy;
}

// Use the final scoring obligation to propose a new physical entry and a counter-entry.
// The native placement checker must accept both coordinates before they enter the tree.
function aimDeployment(env,d,proposal,marker,existing){
  const domain=explain(d,proposal);
  if(domain.actionType!=='deploy'||domain.constraints.modelProfiles.length!==1)return null;
  const height=env.state.board.heightInches, depth=4.7;
  const candidates=[];
  for(const edge of domain.constraints.entrySegments){
    if(!['top','bottom'].includes(edge.side))continue;
    const y=edge.side==='top'?height-depth:depth;
    for(const offset of [0,1,-1,2,-2,3,-3]){
      const x=Math.max(edge.startInches+1,Math.min(edge.endInches-1,marker.xInches+offset));
      const parameters=structuredClone(proposal.parameters);
      parameters.entrySegmentId=edge.segmentId;
      parameters.entryAlongEdgeMilliInches=Math.round(x*1000);
      parameters.path=[{...parameters.path[0],xMilliInches:Math.round(x*1000),yMilliInches:Math.round(y*1000)}];
      const p={...proposal,parameters};
      if(existing.some(old=>canonical(old)===canonical(p)))continue;
      candidates.push({p,distance:Math.hypot(x-marker.xInches,y-marker.yInches)});
    }
  }
  for(const {p} of candidates.sort((a,b)=>a.distance-b.distance)){
    try{ctx.preflight(env.state,domain,p.parameters);}catch{continue;}
    return p;
  }
  return null;
}

function finite(decision,type) {
  const row=decision.space.finiteActions.find(row=>row.action.actionType===type);
  return row && {kind:'finite', actionKey:row.actionKey};
}

function afterTurn(env, rootSide) {
  const bridge=[];
  while(!env.state.gameOver && bridge.length<8) {
    const d=ctx.menu(env);
    if(d.side!==rootSide)return {env,d,bridge};
    const proposed=select(ctx,env,d,[]);
    const step=apply(env,d,proposed);
    bridge.push(step.public);env=step.env;
  }
  return {env,bridge};
}

function alternativePair(env,d,first) {
  const a=explain(d,first);
  if(a.actionType==='deploy')return [first,shift(first,5200)];
  const pass=finite(d,'pass');
  if(pass && JSON.stringify(first)!==JSON.stringify(pass))return [first,pass];
  const alt=d.space.finiteActions.find(r=>r.actionKey!==first.actionKey);
  if(alt)return [first,{kind:'finite',actionKey:alt.actionKey}];
  for(const domain of d.space.parameterDomains){
    if(domain.domainId===first.domainId)continue;
    const params=fixedParams(domain.parameterSchema);
    if(!params)continue;
    try{ctx.preflight(env.state,domain,params);}
    catch{continue;}
    return [first,{kind:'parameterized',domainId:domain.domainId,parameters:params}];
  }
  return [first];
}

function finishShot(step){
  let current=step;
  for(let i=0;i<=8;i++){
    const event=current.events.find(e=>e.type==='ranged_attack');
    if(event)return {actor:event.pieceId,target:event.targetId,weapon:event.weaponName,
      damage:event.stages?.damage?.totalDamage,removed:event.casualtyModelIds?.length,hash:current.env.stateHash};
    if(i===8||current.env.state.gameOver)break;
    const d=ctx.menu(current.env),p=select(ctx,current.env,d,[]);
    const kind=explain(d,p).actionType;
    if(['deploy','move','ranged_attack','pass','finish_activation','choose_first_actor'].includes(kind))break;
    current=apply(current.env,d,p);
  }
  return null;
}

// Only narrow intervals when all competing choices have been accounted for or a bound is decisive.
function bounds(env, depth, budget) {
  if(provedStates[env.stateHash])return provedStates[env.stateHash];
  const r=explore(env,depth,budget);
  if(r[0]===r[1])provedStates[env.stateHash]=r;
  return r;
}
function explore(env, depth, budget) {
  const terminal=adjudicate(env.state);
  if(terminal)return [terminal.value,terminal.value];
  if(!depth || budget.remaining<=0)return unknown();
  const d=ctx.menu(env), native=ctx.runtime.enumerate(env.state,{sideKey:d.side,matchBinding:env.matchBinding});
  let complete=native.legalSpaceComplete===true && !native.unsupportedDiagnostics?.length;
  const actions=d.space.finiteActions.map(r=>({p:{kind:'finite',actionKey:r.actionKey},a:r.action}));
  for(const domain of d.space.parameterDomains){
    const pars=enumerateParameters(domain.parameterSchema);
    if(!pars.complete)complete=false;
    for(const params of pars.values.slice(0,4)){
      const concrete=ctx.runtime.instantiate(env.state,domain,params,{matchBinding:env.matchBinding});
      actions.push({p:{kind:'parameterized',domainId:domain.domainId,parameters:params},a:concrete.action});
    }
    if(pars.values.length>4)complete=false;
  }
  actions.sort((a,b)=>Number(b.a.actionType==='pass')-Number(a.a.actionType==='pass'));
  const ranges=[];
  for(const {p,a} of actions) {
    if(budget.remaining<=0 || a.chance?.count>0){ranges.push(unknown());continue;}
    budget.remaining--;
    const r=bounds(apply(env,d,p).env,depth-1,budget);ranges.push(r);
    if((d.side==='player1'&&r[0]===1)||(d.side==='player2'&&r[1]===0))return r;
  }
  if(!complete||!ranges.length)ranges.push(unknown());
  const fn=d.side==='player1'?Math.max:Math.min;
  return [fn(...ranges.map(r=>r[0])),fn(...ranges.map(r=>r[1]))];
}

const key=read((mode==='late'?'ending-key':mode+'-key')+'.json');
const root=key.env,d=ctx.menu(root);
assert.equal(d.side,key.side);
const starters=alternativePair(root,d,key.proposal);
let scoringGoal=null,marker=null,guided=null;
if(mode==='deployment' && fs.existsSync(new URL('match-regression.public.json',out))){
  const regression=read('match-regression.public.json');
  scoringGoal=regression.goal==='player1'?'player2':'player1';
  const g=regression.scoreRegression.goals[scoringGoal];
  const change=g.examples.flatMap(e=>e.changes).find(c=>c.to===scoringGoal);
  if(change){
    marker=root.state.board.missionMarkers.find(m=>m.number===change.marker);
    guided=aimDeployment(root,d,key.proposal,marker,starters);
    if(guided)starters.push(guided);
  }
}
if(mode==='late' && starters.length===1){
  const other=select(ctx,root,d,[]);
  if(JSON.stringify(other)!==JSON.stringify(starters[0]))starters.push(other);
}
const options=[];
for(const p of starters){
  const step=apply(root,d,p);
  if(p===guided)step.public.fromScoreGoal={side:scoringGoal,marker:marker.number};
  const next=afterTurn(step.env,d.side);
  const replies=[];
  let allReplies=false;
  if(next.d){
    const selected=mode==='late'?(finite(next.d,'pass')??select(ctx,next.env,next.d,[])):select(ctx,next.env,next.d,[]);
    const replyOptions=alternativePair(next.env,next.d,selected);
    if(p===guided){
      const aimed=aimDeployment(next.env,next.d,selected,marker,replyOptions);
      if(aimed)replyOptions.push(aimed);
    }
    if(mode==='late'&&replyOptions.length===1){
      const alt=select(ctx,next.env,next.d,[]);
      if(JSON.stringify(alt)!==JSON.stringify(replyOptions[0]))replyOptions.push(alt);
    }
    for(const reply of replyOptions){
      const result=apply(next.env,next.d,reply);
      const a=result.public;
      if(mode==='attack'&&step.public.type==='ranged_attack')a.sample=finishShot(result);
      if(mode==='late'){
        const chosen=explain(next.d,reply);
        const act=reply.kind==='parameterized'?ctx.runtime.instantiate(next.env.state,chosen,reply.parameters,{matchBinding:next.env.matchBinding}).action:chosen;
        if(!act.chance?.count)a.bounds=bounds(result.env,5,{remaining:5});
      }
      replies.push(a);
    }
    allReplies=covered(next.env,next.d,replyOptions);
  }
  // A sampled line alone cannot determine a pre-roll win probability or the value of the root action.
  if(mode==='late'){
    const chosen=explain(d,p);
    const act=p.kind==='parameterized'?ctx.runtime.instantiate(root.state,chosen,p.parameters,{matchBinding:root.matchBinding}).action:chosen;
    step.public.bounds=act.chance?.count?unknown():bounds(step.env,6,{remaining:7});
  }
  const proven=replies.filter(a=>{
    if(a.side==='player2'?a.bounds[1]===0:a.bounds[0]===1)return true;
    return allReplies && replies.every(b=>a===b||(a.side==='player2'?a.bounds[1]<=b.bounds[0]:a.bounds[0]>=b.bounds[1]));
  });
  options.push({...step.public,played:canonical(key.proposal)===canonical(p),bridge:next.bridge,replies,strongest:proven.map(r=>r.hash)});
}
assert.ok(options.length>=2,'A comparison requires different legal actions');
if(mode==='deployment')assert.ok(options.every(o=>o.replies.length>=2));
if(covered(root,d,starters)){
  const fn=d.side==='player1'?Math.max:Math.min;
  const v=[fn(...options.map(o=>o.bounds[0])),fn(...options.map(o=>o.bounds[1]))];
  if(v[0]===v[1])provedStates[root.stateHash]=v;
}
const analysis={mode,rev:root.stateRevision,hash:root.stateHash,side:d.side,goal:'player1 outright win',options,provedStates};
save(mode+'-branch-journal.json',receipts);
save(mode+'-analysis.public.json',analysis);console.log(mode,analysis.rev,options.map(o=>[o.type,o.replies.length,o.bounds,o.strongest.length]));
