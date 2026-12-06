import fs from 'node:fs';
import {readStepBackup} from './poland-step-backup.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {casualtyChoices} from './poland-casualty-evidence.mjs';
import assert from 'node:assert/strict';
import {directory} from './poland-budget-root.mjs';
import {releaseVersion} from './poland-release-profile.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {readVerifiedPosition,readSignedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';

import {paymentEvidence} from './poland-payment-evidence.mjs';
import {openingSupportProof} from './poland-opening-support-evidence.mjs';

const match=new URL('equipped-match/',directory);
const get=path=>JSON.parse(fs.readFileSync(new URL(path,match)));
export function equippedReplayStatus(){
  const file=new URL('verified-head.public.json',match);
  return fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
}
export function verifiedEquippedStep(revision){
  if(!Number.isSafeInteger(revision)||revision<1||revision>(equippedReplayStatus()?.revision??0))return null;
  const file=new URL('steps/'+revision+'.json',match);
  try{return JSON.parse(fs.readFileSync(file));}
  catch(error){
    if(error.code!=='ENOENT'&&!(error instanceof SyntaxError))throw error;
    const backup=readStepBackup(revision,equippedReplayStatus().binding);
    if(backup||error.code==='ENOENT')return backup;
    throw error;
  }
}
// A reconfirmed action may witness the menu at its source. Its journal never
// replaces the original history edge.
export function recordedMenuWitness(revision){
  const original=verifiedEquippedStep(revision+1)?.receipt;
  if(original||revision!==290||!fs.existsSync(new URL('recovery-291.public.json',match)))return original;
  const p=get('recovery-291.public.json'),src=verifiedEquippedStep(revision)?.receipt;
  const next=verifiedEquippedStep(revision+2)?.receipt,steps=get('reconfirmed-291-to-295.json');
  const first=steps.receipts[0];
  for(const receipt of [src,first,next]){
    const {journalHash,refereeSignature,audit,...body}=receipt;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  }
  assert.equal(p.matchBinding,src.matchBindingHash);assert.equal(first.matchBindingHash,p.matchBinding);
  assert.equal(first.previousJournalHash,src.journalHash);assert.equal(steps.root,src.journalHash);
  assert.equal(first.preStateHash,src.postStateHash);assert.equal(first.postStateHash,next.preStateHash);
  assert.equal(first.journalHash,p.steps[0].newJournal);assert.equal(next.previousJournalHash,p.steps[0].sourceJournal);
  return first;
}
export function endingDecisionRevision(){
  if(releaseVersion!=='v2')return 290;
  const name='terminal-suffix.public.json';
  if(!fs.existsSync(new URL(name,match)))return null;
  const tail=get(name),head=equippedReplayStatus(),choice=tail.earliestSelection;
  if(!head?.terminal||tail.binding!==head.binding||tail.journal!==head.journal||!choice)return null;
  const r=verifiedEquippedStep(choice.revision+1)?.receipt;
  assert(r&&r.previousJournalHash===choice.sourceJournal&&r.preStateHash===choice.source&&r.journalHash===choice.receipt);
  assert.equal(r.proposalHash,choice.action);return choice.revision;
}
export function paymentReference(){
  const original=verifiedEquippedStep(291)?.receipt;
  if(original)return {witness:original,observed:original.journalHash};
  const witness=recordedMenuWitness(290);
  return witness?{witness,observed:verifiedEquippedStep(292).receipt.previousJournalHash}:null;
}
let values,stamp;
export function withPositionEvidence(row,receipt){
  if(!row||row.before!==receipt?.preStateHash||row.journal!==receipt.previousJournalHash||row.nextJournal!==receipt.journalHash)return row;
  if(row.revision===290){
    const payments=paymentEvidence(receipt);
    return payments?{...row,payments}:row;
  }
  if(row.revision===2){
    const support=openingSupportProof(receipt);
    if(support)return {...row,openingSupport:support.rows.map(({point,openingJob,supportPoint,generatedUnit})=>
      ({point,openingJob,supportPoint,generatedUnit}))};
  }
  return row;
}

export function recordedChoicesAt(revision){
  const next=verifiedEquippedStep(revision+1)?.receipt;
  if(next?.action?.sourceAction?.sourceAction?.resolutionStage!=='defender_casualty_selection')return null;
  return casualtyChoices(next,verifiedEquippedStep(revision)?.frame);
}
export function recordedValueAt(origin,binding){
  if(!origin)return null;
  const url=new URL('source-values.public.json',match);
  const stat=fs.statSync(url,{throwIfNoEntry:false});if(!stat)return null;
  const current=[stat.ino,stat.size,stat.mtimeMs].join('/');
  if(current!==stamp){values=JSON.parse(fs.readFileSync(url));stamp=current;}
  const row=values.positions[origin.revision];
  if(binding!==values.binding||row?.journal!==origin.journal||row.before!==origin.stateHash)return null;
  const next=[2,290].includes(row.revision)?verifiedEquippedStep(row.revision+1)?.receipt:null;
  const choices=row.kind==='ranged_attack'?recordedChoicesAt(row.revision):null;
  const enriched=choices?{...row,casualtyChoices:{unit:choices.unit,moves:choices.moves}}:next?withPositionEvidence(row,next):row;
  const missing=[2,290].includes(row.revision)&&!next;
  if(missing&&row.revision===290){
    const ref=paymentReference();
    if(ref&&row.nextJournal===ref.observed&&row.journal===ref.witness.previousJournalHash&&row.before===ref.witness.preStateHash){
      const payments=paymentEvidence(ref.witness,ref.observed);
      if(payments)return {...enriched,payments,missingNextOriginal:true,verifiedThrough:values.verified,terminalReached:values.terminal};
    }
  }
  return {...enriched,...(missing?{missingNextOriginal:true}:{}),verifiedThrough:values.verified,terminalReached:values.terminal};
}
// Use only positions published by the independent referee. Older gaps can
// be restored by replaying signed actions from the preceding checkpoint.
export function createEquippedReplayReader(room){
  const {initial,engine}=room;
  const cache=new Map([[0,initial]]);
  function keep(revision,env){
    cache.set(revision,env);
    if(cache.size>4)cache.delete(cache.keys().next().value);
  }
  function at(revision){
    if(revision===0)return initial;
    const head=equippedReplayStatus();
    assert(Number.isSafeInteger(revision)&&revision>0&&revision<=head?.revision,'Replay has not verified this step');
    assert.equal(head.binding,initial.matchBindingHash);
    assert.equal(head.initialHash,initial.stateHash);
    if(cache.has(revision))return cache.get(revision);
    const receipt=verifiedEquippedStep(revision)?.receipt;
    if(!receipt){
      const position=readSignedPosition(engine,initial,revision);
      const next=verifiedEquippedStep(revision+1)?.receipt;
      assert(position&&next,'该步原始行动收据和可交叉核对的局面尚未齐备');
      assert.equal(position.journalHeadHash,next.previousJournalHash);
      assert.equal(position.stateHash,next.preStateHash);
      const checked=engine.replay({initialEnvelope:position,journal:[next]});
      assert(checked.ok,JSON.stringify(checked.error));
      keep(revision,position);return position;
    }
    assert.equal(receipt.postStateRevision,revision);
    const restored=readVerifiedPosition(engine,initial,receipt);
    if(restored){keep(revision,restored);return restored;}
    let start=Math.floor((revision-1)/10)*10;
    for(const n of cache.keys())if(n>start&&n<revision)start=n;
    let env=cache.get(start)??(start===0?initial:get('verified/'+start+'.json'));
    assert.equal(env.stateRevision,start);
    assert.equal(env.matchBindingHash,initial.matchBindingHash);
    if(start){
      const anchor=verifiedEquippedStep(start).receipt;
      assert.equal(env.stateHash,hash(env.state));
      assert.equal(env.stateHash,anchor.postStateHash);
      assert.equal(env.journalHeadHash,anchor.journalHash);
    }
    for(let i=start+1;i<=revision;i++){
      const {receipt,frame}=verifiedEquippedStep(i);
      const replay=engine.replay({initialEnvelope:env,journal:[receipt]});
      assert.ok(replay.ok,JSON.stringify(replay.error));
      env=replay.envelope;
      assert.equal(env.stateHash,frame.hash);assert.equal(env.stateRevision,i);
      assert.equal(env.journalHeadHash,receipt.journalHash);
      saveVerifiedPosition(engine,env);
      keep(i,env);
    }
    return env;
  }
  return {at};
}

export function equippedHistoryScene(name){
  const parts=/^e(0|[1-9]\d{0,3})(?:-([a-f0-9]{12}))?$/.exec(name);
  if(!parts)return null;
  const revision=Number(parts[1]);
  if(revision>(equippedReplayStatus()?.revision??0))return null;
  return {id:'poland-r1-equipped-'+name,revision,equippedHistory:true};
}
