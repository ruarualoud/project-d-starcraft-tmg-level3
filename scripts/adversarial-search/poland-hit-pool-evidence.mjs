import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateRawSync} from 'node:zlib';
import {directory} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';

const match=new URL('equipped-match/',directory);
const rules=new URL('../../packages/product-composition/official-ranged-precision-choice-runtime-v1.mjs',import.meta.url);
const ruleHash='e2c0938c65dbfeff89a741b6647960544e375ece8ce2d617f9f1c487f4138537';
const matches=createHash('sha256').update(fs.readFileSync(rules)).digest('hex')===ruleHash;
const cached=new Map();
function withDemand(result,r){
  const file=new URL('hit-demand/'+r.journalHash+'.json',match);
  if(!fs.existsSync(file))return result;
  const d=JSON.parse(fs.readFileSync(file));
  assert.equal(d.schema,'original-hit-armour-demand/v1');
  assert.equal(d.binding,r.matchBindingHash);assert.equal(d.parent,r.previousJournalHash);assert.equal(d.action,r.proposalHash);
  assert.equal(d.receipt,r.journalHash);assert.equal(d.state,r.postStateHash);assert.equal(d.checkpoint,result.checkpoint);
  assert.deepEqual(d.spec,r.chanceReveal.spec);assert.deepEqual(d.actual,[...result.hitFaces,...result.surgeFaces]);
  assert.equal(d.total,result.total);assert.equal(d.plan,d.actualDemand.attackPlanHash);
  const byHits=Array(result.hit+1).fill(0),byArmour=Array(result.hit+1).fill(0),keys=new Set();
  for(const c of d.classes){
    assert(Number.isInteger(c.hits)&&c.hits>=0&&c.hits<=result.hit);
    assert(Number.isInteger(c.armourDice)&&c.armourDice>=0&&c.armourDice<=c.hits);
    assert.equal(c.hits,c.armourDice+c.bypass);assert(Number.isSafeInteger(c.weight)&&c.weight>0);
    const key=c.hits+'/'+c.armourDice;assert(!keys.has(key));keys.add(key);
    assert.equal(c.example.length,d.spec.count);assert(c.example.every(f=>Number.isInteger(f)&&f>=1&&f<=6));
    assert.equal(c.example.slice(0,result.hit).filter((f,i)=>f===6||f!==1&&f>=result.thresholds[i]).length,c.hits);
    byHits[c.hits]+=c.weight;byArmour[c.armourDice]+=c.weight;
  }
  assert.deepEqual(byHits,result.weights);assert.deepEqual(byArmour,d.weights);
  assert.equal(d.actualDemand.hits,result.observedHits);assert(keys.has(d.actualDemand.hits+'/'+d.actualDemand.armourDice));
  const reactionFile=new URL('hit-demand/'+r.journalHash+'.reaction.json',match);
  let reaction=null;
  if(fs.existsSync(reactionFile)){
    const next=JSON.parse(fs.readFileSync(reactionFile));
    for(const key of ['root','binding','parent','action','receipt','checkpoint','plan','total'])assert.deepEqual(next[key],d[key]);
    assert.equal(next.ruleHash,ruleHash);assert(Array.isArray(next.abilities));
    assert.equal(next.opens,next.abilities.length?d.total-d.weights[0]:0);assert.equal(next.skips,next.total-next.opens);
    assert.equal(next.observed,r.events.some(e=>e.type==='reaction_window_opened'&&e.triggerKind==='before_armour_roll'));
    reaction={opens:next.opens,skips:next.skips,observed:next.observed,abilities:next.abilities};
  }
  return {...result,armourDemand:{weights:d.weights,classes:d.classes,total:d.total,actual:d.actualDemand.armourDice,reaction}};
}
export function signedHitPool(r,ref){
  if(r.action.actionType!=='roll_ranged_attack_hit_pool'||!r.chanceReveal)return null;
  const {spec,reveals}=r.chanceReveal;
  if(spec.kind!=='fixed_roll_sequence'||spec.faces!==6||!spec.layout)return null;
  const hit=spec.layout.hit,surge=spec.layout.surge??0,total=6**spec.count;
  if(!Number.isSafeInteger(hit)||hit<0||!Number.isSafeInteger(surge)||surge<0||hit+surge!==spec.count||!Number.isSafeInteger(total))return null;
  const event=r.events.find(e=>e.type==='ranged_precision_hit_pool_rolled');
  if(!event)return null;
  const faces=reveals.map(v=>v.outcome),hitFaces=faces.slice(0,hit),surgeFaces=faces.slice(hit);
  assert.equal(faces.length,spec.count);assert.deepEqual(event.hitRolls,hitFaces);
  const result={hit,surge,total,hitFaces,surgeFaces,observedHits:hit-event.failedHitDieIndices.length};
  if(!matches)return result;
  let action=r.action;
  while(action&&action.executorId!=='starcraft-tmg-ranged-precision-choice-v1')action=action.sourceAction;
  if(!action||action.actionType!==r.action.actionType)return result;
  if(cached.has(r.journalHash))return withDemand(cached.get(r.journalHash),r);
  let file=new URL('ending-tree/positions/'+r.journalHash+'.deflate',match);
  if(!fs.existsSync(file)&&ref){
    if(/^original-score-lines\/[a-f0-9]{64}\/[1-9]\d*\.json$/.test(ref))file=new URL(ref.replace(/\.json$/,'.deflate'),match);
    else if(ref==='steps/'+r.postStateRevision+'.json')file=new URL('verified/positions/'+r.postStateRevision+'.deflate',match);
  }
  let checked,cp;
  try{
    checked=checkedEndingCheckpoint(r,file);if(!checked)return result;
    cp=JSON.parse(inflateRawSync(fs.readFileSync(file)));
  }catch(e){
    if(['ENOENT','Z_DATA_ERROR','Z_BUF_ERROR'].includes(e.code)||e instanceof SyntaxError)return {...result,distributionStatus:'unverified_checkpoint'};
    throw e;
  }
  assert.equal(cp.checkpointHash,checked.checkpoint);assert.equal(hash(cp.state),r.postStateHash);
  const parent=cp.state.pendingOfficialRangedPrecisionChoice;
  if(!parent)return result;
  assert.equal(parent.pieceId,action.pieceId);assert.equal(parent.attackActionHash,action.attackActionHash);
  assert.deepEqual(parent.prefixRolls,faces);assert.deepEqual(parent.hitRolls,event.hitRolls);
  const thresholds=parent.thresholdByDieIndex;
  assert.equal(thresholds.length,hit);assert(thresholds.every(Number.isSafeInteger));
  const fails=(face,threshold)=>face===1||face!==6&&face<threshold;
  assert.deepEqual(faces.slice(0,hit).flatMap((f,i)=>fails(f,thresholds[i])?[i]:[]),event.failedHitDieIndices);
  // Count the native initial hit predicate across independent fair rolls. Surge outcomes remain separate in the game graph.
  let weights=[6**surge];
  for(const threshold of thresholds){
    const misses=[1,2,3,4,5,6].filter(f=>fails(f,threshold)).length,next=Array(weights.length+1).fill(0);
    for(const [k,n] of weights.entries()){next[k]+=n*misses;next[k+1]+=n*(6-misses);}
    weights=next;
  }
  assert.equal(weights.reduce((a,b)=>a+b,0),total);assert(weights[result.observedHits]>0);
  Object.assign(result,{weights,thresholds,checkpoint:checked.checkpoint,ruleHash});
  if(cached.size>=64)cached.delete(cached.keys().next().value);
  cached.set(r.journalHash,result);return withDemand(result,r);
}

export function originalArmourCasualties(r){
  if(r.action.actionType!=='resolve_ranged_attack_defence_pool'||!r.chanceReveal)return null;
  const file=new URL('hit-demand/'+r.journalHash+'.casualties.json',match);
  if(!fs.existsSync(file))return null;
  const d=JSON.parse(fs.readFileSync(file));
  assert.equal(d.schema,'original-bypassed-armour-casualties/v1');assert.equal(d.action,r.proposalHash);
  assert.equal(d.receipt,r.journalHash);assert.equal(d.parent,r.previousJournalHash);assert.equal(d.binding,r.matchBindingHash);
  assert.equal(d.hand,r.postStateRevision);assert.deepEqual(d.spec,r.chanceReveal.spec);assert.equal(d.total,d.spec.faces**d.spec.count);
  const event=r.events.find(e=>e.type==='ranged_armour_pool_rolled_pending_tough');assert(event&&event.targetId===d.target);
  assert.equal(event.armourFacts.armour.dice,0);assert.equal(event.armourFacts.tough,0);
  assert.deepEqual(event.armourFacts.armour.unusedPreallocatedRolls,r.chanceReveal.reveals.map(v=>v.outcome));
  let mass=0;
  for(const o of d.outcomes){
    assert(Number.isSafeInteger(o.weight)&&o.weight>0);mass+=o.weight;
    assert(Number.isSafeInteger(o.damage)&&o.damage>=0&&Number.isSafeInteger(o.removedCount)&&o.removedCount>=0);
    assert.equal(o.legal,o.removedSets.length);assert(o.removedSets.every(set=>set.length===o.removedCount));
  }
  assert.equal(mass,d.total);
  return {target:d.target,total:d.total,priorDamage:d.priorDamage,outcomes:d.outcomes,settlement:d.settlement};
}

export function originalDiceMaterialSummary(graph,receiptAt){
  const folder=new URL('hit-demand/',match);
  if(!fs.existsSync(folder))return {shots:[],settlements:[]};
  const files=new Set(fs.readdirSync(folder)),shots=[],settlements=[];
  for(const p of graph.coverage)for(const a of p.actions){
    if(!['roll_ranged_attack_hit_pool','resolve_ranged_attack_defence_pool'].includes(a.kind))continue;
    for(const e of a.outcomes){
      const armour=a.kind==='resolve_ranged_attack_defence_pool';
      const file=e.child+(armour?'.casualties.json':'.json');if(!files.has(file))continue;
      const r=receiptAt(graph.root,e.child);assert.equal(r?.matchBindingHash,graph.binding);
      assert.equal(r.previousJournalHash,p.journal);assert.equal(r.proposalHash,a.action);
      if(armour){
        const d=originalArmourCasualties(r);assert(d);
        settlements.push({hand:r.postStateRevision,target:d.target,total:d.total,file:'hit-demand/'+file,outcomes:d.outcomes});
      }else{
        const d=signedHitPool(r,e.ref)?.armourDemand;assert(d);
        shots.push({hand:r.postStateRevision,attacker:r.action.pieceId,total:d.total,opens:d.reaction?.opens??null,
          skips:d.reaction?.skips??null,observed:d.reaction?.observed??null,file:'hit-demand/'+file});
      }
    }
  }
  return {shots,settlements};
}
