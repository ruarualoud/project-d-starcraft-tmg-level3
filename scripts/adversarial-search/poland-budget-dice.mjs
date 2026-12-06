import fs from 'node:fs';
import assert from 'node:assert/strict';
import {context,read} from './poland-runtime.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const cap=Number(process.argv[2]??12);
assert.ok(Number.isSafeInteger(cap)&&cap>=1);
const ctx=context({reuse:false});
const {env}=read('attack-key.json'),r=read('steps/'+(env.stateRevision+1)+'.json').receipt;
assert.equal(env.stateHash,r.preStateHash);
const d=ctx.menu(env).space.parameterDomains.find(d=>d.domainId===r.proposal.domainId);
const a=ctx.runtime.instantiate(env.state,d,r.proposal.parameters,{matchBinding:env.matchBinding}).action;
assert.equal(hash(a),hash(r.action));
const spec=r.chanceReveal.spec,observed=r.chanceReveal.reveals.map(v=>v.outcome),n=6**spec.count;
assert.ok(spec.faces===6&&spec.kind==='fixed_roll_sequence'&&Number.isSafeInteger(n)&&cap<=n);
function resolve(reveals){
  const applied=ctx.runtime.apply(env.state,a,{postRevision:r.postStateRevision,matchBinding:env.matchBinding,
    parameterDomain:d,canonicalPath:null,chanceReveals:reveals});
  assert.ok(applied.ok);
  const hit=applied.events.find(e=>e.type==='ranged_precision_hit_pool_rolled');
  assert.ok(hit);
  return {events:hash(applied.events),failedHits:hit.failedHitDieIndices.length,defenceDice:hit.defenceDiceRolled};
}
const actual=resolve(r.chanceReveal.reveals);
assert.equal(actual.events,r.eventsHash);
const start=observed.reduce((code,face)=>code*6+face-1,0);
const stride=5**Math.ceil(Math.log(n)/Math.log(5)/2);
const values=[];
for(let i=0;i<cap;i++){
  let index=(start+i*stride)%n;
  const dice=Array(spec.count);
  for(let j=dice.length-1;j>=0;j--){dice[j]=1+index%6;index=Math.floor(index/6);}
  const result=resolve(dice.map((outcome,counter)=>({counter,faces:6,outcome})));
  if(i===0){assert.equal(result.failedHits,actual.failedHits);assert.equal(result.defenceDice,actual.defenceDice);}
  values.push({dice,...result});
}
assert.equal(new Set(values.map(v=>v.dice.join(','))).size,cap);
fs.mkdirSync(directory,{recursive:true});
writeJson(new URL('chance-57.public.json',directory),{schema:'fixed-conditional-dice/v1',root:env.stateHash,revision:env.stateRevision,
  actor:a.pieceId,action:r.proposalHash,release:env.matchBindingHash,observed,covered:cap,total:n,remaining:n-cap,
  result:'hit_pool_only',signedBaselineEvents:actual.events,values,trainingTruth:false});
console.log(cap,'of',n,'ordered dice vectors, failed hits',values.map(v=>v.failedHits));
