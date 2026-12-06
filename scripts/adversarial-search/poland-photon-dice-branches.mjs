import assert from 'node:assert/strict';
import fs from 'node:fs';
import {projectStarcraftTmgFiniteActionV1} from '../../packages/authoritative-engine/transition-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {photonFolder,photonRevisionReceipt,photonRevisionAnchor,photonRevisionScene} from './poland-photon-source-evidence.mjs';
import {applyConditionalRoll} from './poland-finite-dice.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {saveVerifiedPosition,readVerifiedPosition} from './poland-verified-positions.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';

const folder=new URL('dice-continuations/',photonFolder);
export const diceKey=k=>typeof k==='string'&&/^[1-6]{3}$/.test(k);
export function diceFile(key,name){
  assert(diceKey(key));return new URL(key+'/'+name,folder);
}
const read=f=>JSON.parse(fs.readFileSync(f));
const indexFile=new URL('armour-continuation-index.public.json',photonFolder);
let cache;
function stamp(f){const s=fs.statSync(f);return [s.ino,s.size,s.mtimeMs].join('/');}
export function diceIndex(){
  if(!fs.existsSync(indexFile))return null;
  const id=stamp(indexFile);if(cache?.id===id)return cache.doc;
  const doc=read(indexFile),roll=photonRevisionReceipt(7),end=photonRevisionReceipt(8);
  assert.equal(doc.parent,roll.previousJournalHash);assert.equal(doc.binding,roll.matchBindingHash);
  assert.equal(doc.roll,roll.journalHash);assert.equal(doc.settlement,end.journalHash);
  assert.equal(doc.actual,roll.chanceReveal.reveals.map(d=>d.outcome).join(''));
  const census=read(new URL('armour-outcomes.public.json',photonFolder));
  assert.equal(census.signedRoll,doc.roll);assert.equal(census.signedSettlement,doc.settlement);
  assert.equal(census.covered,216);assert.equal(census.remaining,0);assert.equal(census.openChoices,0);
  assert.equal(doc.total,216);assert.equal(census.rows.length,216);
  assert.equal(new Set(census.rows.map(r=>r.faces.join(''))).size,216);assert.equal(Object.keys(doc.rows).length,216);
  const trials=new Set();
  for(const row of census.rows){
    const key=row.faces.join(''),r=doc.rows[key];assert(diceKey(key)&&r);
    assert.equal(r.damage,row.damage);assert.equal(r.hp,row.remainingWounds);
    assert.equal(r.rollEvents,row.events);assert.equal(r.settledEvents,row.settledEvents);
    if(key===doc.actual){assert.equal(r.trial,null);assert.equal(r.binding,doc.binding);}
    else{assert(Number.isSafeInteger(r.trial)&&r.trial>=0&&!trials.has(r.trial));trials.add(r.trial);}
  }
  cache={id,doc};return doc;
}
const roomId=(parent,n)=>'poland-r1-photon-dice-'+parent.slice(0,20)+'-'+n;
let frozenDependencies;
function bind(room,anchor,n){
  const id=roomId(anchor.journalHeadHash,n),source=anchor.matchBinding;
  frozenDependencies??=read(new URL('authority.json',photonFolder)).dependencies;
  const binding=room.engine.createMatchBinding({roomId:id,matchId:id,gameId:anchor.gameId,
    dataVersion:source.dataVersion,dependencies:frozenDependencies,rngSchemeId:source.rngSchemeId});
  for(const field of ['rulesVersion','dataVersion','sourceSnapshotHash','dataSnapshotHash','rulesArtifactHash','executorArtifactHash',
    'geometryArtifactHash','actionSchemaHash','rngSchemeId','refereeKeyId','refereePublicKeyFingerprint','rulesDisplayBinding','releaseBinding','rulesRuntimeBinding','dependencies']){
    assert.deepEqual(binding[field],source[field],field);
  }
  return binding;
}
function projectedRoll(roll,binding){
  const basis={matchBindingHash:binding.bindingHash,stateHash:roll.preStateHash,stateRevision:roll.preStateRevision,sideKey:roll.applyingSeatKey};
  const entry=projectStarcraftTmgFiniteActionV1({...roll.action,isEnabled:true},basis);
  assert.deepEqual(entry.action,roll.action);
  return {basis,proposal:{kind:'finite',actionKey:entry.actionKey}};
}
function projectedFaces(room,roll,binding){
  const {basis,proposal}=projectedRoll(roll,binding);
  return Array.from({length:roll.chanceReveal.spec.count},(_,counter)=>{
    const ticket=room.engine.createChanceTicket({...basis,proposalHash:hash(proposal),counter,faces:6,rngSchemeId:binding.rngSchemeId});
    const reveal=room.engine.revealChanceTicket(ticket);assert(reveal.ok);return reveal.outcome;
  }).join('');
}
export function createDiceIndex(room){
  if(diceIndex())return diceIndex();
  const roll=photonRevisionReceipt(7),settlement=photonRevisionReceipt(8);
  const anchor=photonRevisionAnchor(room,photonRevisionScene('q6'));
  assert.equal(anchor.journalHeadHash,roll.previousJournalHash);
  const actual=roll.chanceReveal.reveals.map(r=>r.outcome).join('');
  assert.equal(projectedFaces(room,roll,anchor.matchBinding),actual);
  const source=read(new URL('armour-outcomes.public.json',photonFolder));
  assert.equal(source.signedRoll,roll.journalHash);assert.equal(source.signedSettlement,settlement.journalHash);
  assert.equal(source.covered,216);assert.equal(source.openChoices,0);
  const outcomes=new Map(source.rows.map(r=>[r.faces.join(''),r])),rows={};
  function add(key,trial,binding){
    const r=outcomes.get(key);assert(r);
    rows[key]={trial,binding,damage:r.damage,hp:r.remainingWounds,rollEvents:r.events,settledEvents:r.settledEvents};
  }
  add(actual,null,anchor.matchBindingHash);
  const sample=bind(room,anchor,0);
  const {refereeSignature:signature,bindingHash:sampleHash,...bindingCore}=sample;
  assert.equal(hash(bindingCore),sampleHash);
  let remaining=215;
  for(let trial=0;remaining>0;trial++){
    assert(trial<20000,'Native trial indexing budget exhausted');
    const id=roomId(anchor.journalHeadHash,trial);
    const bindingHash=hash({...bindingCore,roomId:id,matchId:id});
    const key=projectedFaces(room,roll,{bindingHash,rngSchemeId:bindingCore.rngSchemeId});
    if(Object.hasOwn(rows,key))continue;
    const issued=trial===0?sample:bind(room,anchor,trial);
    assert.equal(issued.bindingHash,bindingHash);
    add(key,trial,issued.bindingHash);remaining--;
  }
  writeJson(indexFile,{binding:anchor.matchBindingHash,parent:anchor.journalHeadHash,roll:roll.journalHash,
    settlement:settlement.journalHash,actual,rows,total:216,trainingTruth:false},{flush:true});
  return diceIndex();
}
export function diceContinuationCoverage(){
  const idx=diceIndex();if(!idx)return null;
  const played=[];
  for(const key of Object.keys(idx.rows).sort()){
    if(key===idx.actual)continue;
    const h=readDiceHead(key);if(!h)continue;
    played.push({key,hand:h.hand,round:h.round,terminal:h.terminal,winner:h.winner,
      damage:idx.rows[key].damage,hp:idx.rows[key].hp,scene:diceSceneName(key,h.hand),receipt:h.journal});
  }
  return {parent:idx.parent,actual:idx.actual,total:idx.total,played,
    settled:1+played.filter(h=>h.hand>=8).length,each:[1,216],trainingTruth:false};
}
export function diceSceneName(key,hand){return 'x'+key+'h'+hand;}
export function diceScene(name){
  const m=typeof name==='string'&&/^x([1-6]{3})h(0|[1-9]\d{0,4})(?:-[a-f0-9]{12})?$/.exec(name);
  if(!m)return null;
  const idx=diceIndex(),key=m[1],revision=Number(m[2]);
  if(!idx||key===idx.actual||revision<7)return null;
  const h=readDiceHead(key);
  if(revision>Math.max(8,h?.hand??0))return null;
  return {id:'poland-r1-photon-'+name,name,key,revision,dice:true,verifiedThrough:h?.hand??null};
}
const checkedChains=new Map();
export function readDiceHead(key){
  const f=diceFile(key,'status.public.json');if(!fs.existsSync(f))return null;
  const s=read(f),doc=diceIndex(),row=doc?.rows[key];assert(row&&row.trial!==null);
  assert.equal(s.sourceParent,doc.parent);assert.equal(s.binding,row.binding);assert.equal(s.key,key);assert(s.hand>=7);
  const roll=photonRevisionReceipt(7);
  const points=checkedChains.get(row.binding)??[{journal:s.rootJournal,state:roll.preStateHash}];
  assert.equal(points[0].journal,s.rootJournal);
  for(let hand=points.length+6;hand<=s.hand;hand++){
    const r=readDiceReceipt(key,hand),p=points.at(-1);assert.equal(r.previousJournalHash,p.journal);assert.equal(r.preStateHash,p.state);
    points.push({journal:r.journalHash,state:r.postStateHash});
  }
  assert.equal(points[s.hand-6].journal,s.journal);assert.equal(points[s.hand-6].state,s.state);checkedChains.set(row.binding,points);
  return s;
}
function settlementShape(action){
  const layers=[];
  for(let a=action;a;a=a.sourceAction){
    const {sourceAction,sourceActionHash,parentHash,...fields}=a;
    if(sourceAction)assert.equal(hash(sourceAction),sourceActionHash);
    if(parentHash!==undefined){
      assert(!sourceAction&&fields.executorId==='starcraft-tmg-automatic-hits-pool-choice-v1');
      assert(/^[a-f0-9]{64}$/.test(parentHash));assert.equal(fields.targetId,'raven-8');
    }
    layers.push(fields);
  }
  return layers;
}
export function readDiceReceipt(key,hand){
  assert(diceKey(key)&&Number.isSafeInteger(hand)&&hand>=7);
  const doc=diceIndex(),row=doc?.rows[key],r=read(diceFile(key,'steps/'+hand+'.json'));
  const {journalHash,refereeSignature,audit,...body}=r;
  assert(row&&row.trial!==null&&verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.matchBindingHash,row.binding);assert.equal(r.roomId,roomId(doc.parent,row.trial));assert.equal(r.postStateRevision,hand);
  assert.equal(hash(r.events),r.eventsHash);
  if(hand===7||hand===8){
    const original=photonRevisionReceipt(hand);
    assert.deepEqual(r.preGameClock,original.preGameClock);assert.deepEqual(r.postGameClock,original.postGameClock);
    if(hand===7)assert.equal(r.preStateHash,original.preStateHash);
  }
  if(hand===7){assert.deepEqual(r.action,photonRevisionReceipt(7).action);assert.equal(r.chanceReveal.reveals.map(v=>v.outcome).join(''),key);assert.equal(r.eventsHash,row.rollEvents);}
  if(hand===8){assert.deepEqual(settlementShape(r.action),settlementShape(photonRevisionReceipt(8).action));assert.equal(r.eventsHash,row.settledEvents);assert(!r.chanceReveal);}
  return r;
}
export function diceRoot(room,key){
  const doc=diceIndex(),row=doc?.rows[key];assert(row&&row.trial!==null);
  const anchor=photonRevisionAnchor(room,photonRevisionScene('q6')),binding=bind(room,anchor,row.trial);
  assert.equal(binding.bindingHash,row.binding);
  const root=room.engine.createEnvelope({roomId:binding.roomId,gameId:anchor.gameId,matchBinding:binding,
    state:anchor.state,stateRevision:6,privateJournalSequence:anchor.privateJournalSequence});
  assert.equal(root.stateHash,anchor.stateHash);
  return root;
}
export function replayDiceStep(room,env,r){
  assert.equal(r.preStateHash,env.stateHash);assert.equal(r.previousJournalHash,env.journalHeadHash);
  const p=room.engine.replay({initialEnvelope:env,journal:[r]});assert(p.ok,JSON.stringify(p.error));
  assert.equal(p.appliedCount,1);assert.equal(p.envelope.stateHash,r.postStateHash);assert.equal(p.envelope.journalHeadHash,r.journalHash);return p.envelope;
}
export function certifyDiceStates(room,key){
  const f=diceFile(key,'verified-states.public.json'),idx=diceIndex(),row=idx.rows[key];
  const roll=readDiceReceipt(key,7),settle=readDiceReceipt(key,8);
  assert.equal(roll.journalHash,settle.previousJournalHash);
  if(fs.existsSync(f)){
    const saved=read(f);
    assert.equal(saved.sourceParent,idx.parent);assert.equal(saved.binding,row.binding);
    assert.equal(saved.roll,roll.journalHash);assert.equal(saved.settlement,settle.journalHash);
    assert.equal(saved.state,settle.postStateHash);assert.equal(saved.key,key);
    return saved;
  }
  const original=photonRevisionAnchor(room,photonRevisionScene('q6')),trial=diceRoot(room,key);
  assert.equal(original.stateHash,trial.stateHash);
  const faces=[...key].map(Number),observed=read(new URL('armour-outcomes.public.json',photonFolder)).rows.find(r=>r.faces.join('')===key);
  const stage=(env)=>applyConditionalRoll(room,env,roll.action,roll.chanceReveal.spec,faces);
  const a=stage(original),b=stage(trial);
  assert.equal(hash(a.state),observed.rollState);assert.equal(hash(b.state),observed.rollState);
  assert.equal(hash(a.events),roll.eventsHash);assert.equal(hash(b.events),roll.eventsHash);
  function resolve(state,binding){
    const choices=[];
    for(const sideKey of ['player1','player2']){
      const menu=room.runtime.enumerate(state,{sideKey,matchBinding:binding});assert(menu.legalSpaceComplete);
      assert.equal(menu.parameterDomains.length,0);choices.push(...menu.candidates);
    }
    assert.equal(choices.length,1);assert.equal(choices[0].actionType,settle.action.actionType);
    const next=room.runtime.apply(state,choices[0],{matchBinding:binding,postRevision:8});
    assert(next.ok);assert.equal(hash(next.events),settle.eventsHash);return hash(next.state);
  }
  assert.equal(resolve(a.state,original.matchBinding),observed.settledState);
  assert.equal(resolve(b.state,trial.matchBinding),observed.settledState);
  // The referee adds the transition clock and log identities before the next action.
  // Check the full native state under both bindings with that actual hand-7 input too.
  const seven=replayDiceStep(room,trial,roll),eight=replayDiceStep(room,seven,settle);
  const normalizedInputResult=resolve(seven.state,original.matchBinding);
  assert.equal(resolve(seven.state,trial.matchBinding),normalizedInputResult);
  const saved={key,sourceParent:idx.parent,binding:row.binding,roll:roll.journalHash,settlement:settle.journalHash,state:eight.stateHash,
    rawRoll:observed.rollState,rawSettlement:observed.settledState,clockedInputResult:normalizedInputResult,trainingTruth:false};
  writeJson(f,saved,{flush:true});return saved;
}
export function dicePosition(room,key,hand){
  if(hand>=8)certifyDiceStates(room,key);
  const initial=diceRoot(room,key);
  if(hand===6)return initial;
  const r=readDiceReceipt(key,hand),f=diceFile(key,'positions/'+hand+'.deflate');
  const cached=readVerifiedPosition(room.engine,initial,r,f);if(cached)return cached;
  let env=initial;
  for(let i=7;i<=hand;i++)env=replayDiceStep(room,env,readDiceReceipt(key,i));
  saveVerifiedPosition(room.engine,env,f);return env;
}
export function chooseDiceTransition(room,env,key,trace,select){
  const idx=diceIndex(),row=idx.rows[key],study=studyFor(env,{},room),d=study.menu(env);
  let p;
  if(env.stateRevision===6){
    const roll=photonRevisionReceipt(7);
    const entry=d.space.finiteActions.find(f=>hash(f.action)===hash(roll.action));assert(entry);
    p={kind:'finite',actionKey:entry.actionKey};
    assert.deepEqual(p,projectedRoll(roll,env.matchBinding).proposal);
  }else if(env.stateRevision===7){
    const r=photonRevisionReceipt(8);
    assert.equal(d.space.parameterDomains.length,0);assert.equal(d.space.finiteActions.length,1);
    const entry=d.space.finiteActions[0];assert.deepEqual(settlementShape(entry.action),settlementShape(r.action));
    p={kind:'finite',actionKey:entry.actionKey};
  }else p=select(study,env,d,trace);
  const next=study.commit(env,d,p,'photon-dice-'+env.journalHeadHash+'-'+hash(p)),r=next.receipt;
  if(r.postStateRevision===7){assert.equal(r.chanceReveal.reveals.map(v=>v.outcome).join(''),key);assert.equal(r.eventsHash,row.rollEvents);}
  if(r.postStateRevision===8){assert.equal(r.eventsHash,row.settledEvents);assert(!r.chanceReveal);
    assert.equal(next.envelope.state.pieces.find(p=>p.id==='raven-8').models[0].remainingWounds,row.hp);}
  return r;
}
