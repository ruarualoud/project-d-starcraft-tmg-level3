import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson,directory} from './poland-budget-root.mjs';
import {photonRevisionRoom,restorePhotonRevisionRoom} from './poland-equipped-room.mjs';
import {photonFolder,photonRevisionAnchor,photonRevisionReceipt,photonRevisionScene,verifiedPhotonLine} from './poland-photon-source-evidence.mjs';
import {select} from './poland-policy.mjs';
import {saveVerifiedPosition,readVerifiedPosition} from './poland-verified-positions.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import {nextOpeningInput,readOpeningInput} from './poland-photon-opening-inputs.mjs';
import {isRequestedOpening} from './poland-release-profile.mjs';
import {refusedEntrySource,revisedEntryOpening,revisedEntryReply,revisedEntrySettlement,publishEntrySettlement} from './poland-revised-entry-reactions.mjs';
import {advanceRevisedReplyThrough} from './poland-revised-opening-replies.mjs';
import {indexedOriginalReceipt} from './poland-original-graph-replay.mjs';

const args=process.argv.slice(2),ownEntry=args.includes('--own-entry'),queued=args.includes('--queued');
const requested=args.find(a=>a.startsWith('--opening='))?.slice('--opening='.length);
const entryReaction=args.find(a=>a.startsWith('--entry-reaction='))?.slice('--entry-reaction='.length);
assert(!entryReaction||/^[a-f0-9]{64}$/.test(entryReaction)&&!requested&&!queued&&!ownEntry);
assert(!requested||isRequestedOpening(requested)&&!ownEntry&&!queued);assert(!queued||!ownEntry);
const option=args.find(a=>a==='--work'||a.startsWith('--steps='))??'--work';
assert(args.every(a=>a==='--entry-reaction='+entryReaction||a==='--own-entry'||a==='--queued'||a==='--opening='+requested||a===option));
const newOpening=ownEntry||queued||!!requested||!!entryReaction;
assert(option==='--work'||/^--steps=[1-9]\d*$/.test(option));
const budget=option==='--work'?Infinity:Number(option.slice(8));
assert(budget===Infinity||Number.isSafeInteger(budget));
const root=new URL('paired-continuations/',photonFolder);
fs.mkdirSync(root,{recursive:true});
const file=(label,name)=>new URL(label+'/'+name,root),read=f=>JSON.parse(fs.readFileSync(f));
const seed=verifiedPhotonLine();assert(seed);
const refusalCase=(requested||queued||entryReaction)?null:read(new URL('equipped-match/opening-menu-scans/raven-entry-comparison.public.json',directory));
const oldPass=newOpening?null:indexedOriginalReceipt(refusalCase.root,refusalCase.reaction.pass.journal);
if(!newOpening){
  assert.equal(oldPass.previousJournalHash,refusalCase.reaction.parent);assert.equal(oldPass.matchBindingHash,seed.sourceBinding);
  assert.equal(oldPass.action.actionType,'pass_reaction_family_window');
}
const oldOwn=ownEntry?indexedOriginalReceipt(refusalCase.root,refusalCase.deployments.find(d=>d.segment==='red-entry-1').receipt):null;
if(oldOwn){
  assert.equal(oldOwn.previousJournalHash,refusalCase.root);assert.equal(oldOwn.matchBindingHash,seed.sourceBinding);
  assert.equal(oldOwn.action.actionType,'deploy');assert.equal(oldOwn.action.pieceId,'raven-8');
  assert.deepEqual(oldOwn.proposal.parameters,refusalCase.deployments.find(d=>d.segment==='red-entry-1').geometry);
}
const lockFile=entryReaction?'source-'+entryReaction+'.sqlite':queued?'player-input-runner.sqlite':requested?requested+'/writer.sqlite':ownEntry?'own-entry-writer.sqlite':'writer.sqlite';
const lock=new DatabaseSync(fileURLToPath(new URL(lockFile,root)));
const history=r=>({round:r.preGameClock.round,side:r.applyingSeatKey,type:r.action.actionType,events:r.events});
function checkEdge(r,env){
  assert.equal(r.matchBindingHash,seed.binding);assert.equal(r.previousJournalHash,env.journalHeadHash);
  assert.equal(r.preStateHash,env.stateHash);assert.equal(r.postStateRevision,env.stateRevision+1);assert(!r.manualAdjudication);
}
function replay(cold,env,r){
  checkEdge(r,env);const next=cold.engine.replay({initialEnvelope:env,journal:[r]});
  assert(next.ok,JSON.stringify(next.error));assert.equal(next.appliedCount,1);
  assert.equal(next.envelope.journalHeadHash,r.journalHash);assert.equal(next.envelope.stateHash,r.postStateHash);
  return next.envelope;
}
function publish(line){
  const {env,label,last,first}=line,s=env.state,terminal=!!s.gameOver;
  const winner=terminal?terminalOutcome({terminal,winner:s.winner,scores:s.scores},last.events):null;
  const status={label,binding:env.matchBindingHash,sharedParent:photonRevisionReceipt(newOpening?2:4).journalHash,
    choice:first?.journalHash??null,hand:env.stateRevision,journal:env.journalHeadHash,state:env.stateHash,round:s.round,phase:s.phase,
    scores:s.scores,terminal,winner,reason:terminal?s.terminalReason:null,
    independentlyReplayed:true,optimalPlayProved:false,trainingTruth:false};
  writeJson(file(label,'status.public.json'),status,{flush:true});
}
function restore(label,cold){
  const start=label==='overcharge'?seed.hand:newOpening?2:4,anchor=photonRevisionAnchor(cold,photonRevisionScene('q'+start));
  fs.mkdirSync(file(label,'steps/'),{recursive:true});fs.mkdirSync(file(label,'positions/'),{recursive:true});
  const line={label,input:isRequestedOpening(label)?readOpeningInput(label):null,env:anchor,last:photonRevisionReceipt(start),first:start>=5?photonRevisionReceipt(5):null,trace:[]};
  for(let i=1;i<=start;i++)line.trace.push(history(photonRevisionReceipt(i)));
  const hands=fs.readdirSync(file(label,'steps/')).filter(s=>/^[1-9]\d*\.json$/.test(s)).map(s=>Number(s.slice(0,-5))).sort((a,b)=>a-b);
  let previous=line.last;
  for(const [i,hand] of hands.entries()){
    assert.equal(hand,start+i+1);
    const r=read(file(label,'steps/'+hand+'.json'));
    assert.equal(r.previousJournalHash,previous.journalHash);assert.equal(r.preStateHash,previous.postStateHash);
    assert.equal(r.postStateRevision,hand);assert.equal(r.matchBindingHash,seed.binding);previous=r;
    if(hand===(newOpening?3:5)){assert(!line.first);line.first=r;}
    line.trace.push(history(r));
  }
  if(hands.length){
    const hand=hands.at(-1),checkpoint=file(label,'positions/'+hand+'.deflate');
    line.env=readVerifiedPosition(cold.engine,anchor,previous,checkpoint);
    if(!line.env){line.env=anchor;for(const h of hands)line.env=replay(cold,line.env,read(file(label,'steps/'+h+'.json')));saveVerifiedPosition(cold.engine,line.env,checkpoint);}
    line.last=previous;
  }
  publish(line);return line;
}
function advance(line,room,cold){
  const {env,label,input}=line,decision=room.menu(env);
  let p;
  const firstHand=newOpening?3:5;
  const source=label==='ownentry'?oldOwn:oldPass;
  if(input&&env.stateRevision===2){
    assert.equal(env.matchBindingHash,input.binding);assert.equal(env.journalHeadHash,input.parent);assert.equal(env.stateHash,input.before);
    assert.equal(decision.side,input.side);p=input.proposal;
  }else if(env.stateRevision+1===firstHand&&!line.first){
    assert.equal(decision.side,source.applyingSeatKey);
    const options=decision.space.parameterDomains.filter(d=>d.actionType===source.action.actionType&&
      (label!=='ownentry'||d.pieceId===source.action.pieceId));
    assert.equal(options.length,1);
    p={kind:'parameterized',domainId:options[0].domainId,parameters:source.proposal.parameters};
  }else p=select(room,env,decision,line.trace);
  const {receipt:r}=room.commit(env,decision,p,'paired-photon-'+env.journalHeadHash+'-'+hash(p)),next=replay(cold,env,r);
  if(input&&r.postStateRevision===3){
    assert.equal(r.proposalHash,input.action);assert.deepEqual(r.proposal,input.proposal);
    assert.equal(hash(r.action),input.ruleAction);assert.equal(r.action.pieceId,input.unit);
    assert.equal(!!r.chanceReveal,!!input.chancePending);
    if(input.after)assert.equal(next.stateHash,input.after);line.first=r;
  }else if(r.postStateRevision===firstHand&&!line.first){
    assert.equal(r.action.actionType,source.action.actionType);assert.deepEqual(r.proposal.parameters,source.proposal.parameters);
    assert(!next.state.pendingOfficialAutomaticHits&&!next.state.pendingOfficialPhotonOvercharge);
    if(label==='ownentry'){
      assert(!next.state.pendingOfficialReactionWindow);
      assert.equal(next.state.selectedRosterActivationWindow?.pieceId,'raven-8');
      const model=next.state.pieces.find(p=>p.id==='raven-8').models[0];
      assert.deepEqual([model.xInches,model.yInches],[9,33]);assert.equal(model.remainingWounds,8);
    }
    line.first=r;
  }
  const hand=r.postStateRevision;
  writeJson(file(label,'steps/'+hand+'.json'),r,{flush:true});saveVerifiedPosition(cold.engine,next,file(label,'positions/'+hand+'.deflate'));
  line.env=next;line.last=r;line.trace.push(history(r));publish(line);
  console.log(label,hand,r.action.actionType,'round',next.state.round,r.journalHash.slice(0,12));
}
function run(){
  try{lock.exec('BEGIN IMMEDIATE');}
  catch(error){if((queued||entryReaction)&&(error.errcode&255)===5)return;throw error;}
  const source=entryReaction?refusedEntrySource(entryReaction):null;
  if(source){
    const existing=revisedEntrySettlement(source[0].previousJournalHash,entryReaction);
    if(existing){console.log(JSON.stringify(existing));return;}
    const room=restorePhotonRevisionRoom(),cold=restorePhotonRevisionRoom(false);
    const input=revisedEntryOpening(room,source);
    const label=input.label??(input.scene==='q3'?null:'ownentry');
    if(label&&isRequestedOpening(label)){
      const guard=new DatabaseSync(fileURLToPath(file(label,'writer.sqlite')));
      try{
        try{guard.exec('BEGIN IMMEDIATE');}catch(error){if((error.errcode&255)===5)return;throw error;}
        const line=restore(label,cold);
        while(line.env.stateRevision<4)advance(line,room,cold);
      }finally{guard.close();}
    }
    const spec=revisedEntryReply(room,source,label);
    if(advanceRevisedReplyThrough(room,cold,spec,8))console.log(JSON.stringify(publishEntrySettlement(source,spec.label)));
    return;
  }
  const {room}=photonRevisionRoom(),cold=photonRevisionRoom(false).room;
  if(queued){
    let live=null;
    for(let n=0;n<budget;n++){
      const label=nextOpeningInput();if(!label)break;
      const guard=new DatabaseSync(fileURLToPath(file(label,'writer.sqlite')));
      try{
        try{guard.exec('BEGIN IMMEDIATE');}catch(error){if((error.errcode&255)===5)continue;throw error;}
        const head=file(label,'status.public.json');
        if(live?.label!==label||!fs.existsSync(head)||read(head).journal!==live.env.journalHeadHash)live=restore(label,cold);
        if(!live.env.state.gameOver)advance(live,room,cold);
      }finally{guard.close();}
    }
  }else{
    const lines=(newOpening?[requested??'ownentry']:['pass','overcharge']).map(label=>restore(label,cold));
    for(let n=0;n<budget;n++){
      const live=lines.filter(l=>!l.env.state.gameOver).sort((a,b)=>a.env.stateRevision-b.env.stateRevision);
      if(!live.length)break;
      advance(live[0],room,cold);
    }
  }
}
try{run();}finally{lock.close();}
