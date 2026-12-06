import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {photonRevisionRoom} from './poland-equipped-room.mjs';
import {photonRevisionReceipt} from './poland-photon-source-evidence.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {saveVerifiedPosition} from './poland-verified-positions.mjs';
import {select} from './poland-policy.mjs';
import {availablePolandWriter} from './poland-opening-reply-requests.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';
import {createDiceIndex,certifyDiceStates,diceFile,diceIndex,diceKey,dicePosition,diceRoot,readDiceHead,readDiceReceipt,replayDiceStep,chooseDiceTransition} from './poland-photon-dice-branches.mjs';
const history=r=>({round:r.preGameClock.round,side:r.applyingSeatKey,type:r.action.actionType,events:r.events});

export function advanceDiceLine(key,room,cold,{through=Infinity,steps=1}={}){
  assert(diceKey(key)&&Number.isSafeInteger(steps)&&steps>0);
  assert(key!==diceIndex().actual);
  fs.mkdirSync(diceFile(key,'steps/'),{recursive:true});
  const lock=new DatabaseSync(fileURLToPath(diceFile(key,'writer.sqlite')));
  try{
    try{lock.exec('BEGIN IMMEDIATE');}catch(e){if((e.errcode&255)===5)return {busy:true};throw e;}
    const root=diceRoot(cold,key),trace=[];
    for(let i=1;i<=6;i++)trace.push(history(photonRevisionReceipt(i)));
    let last=null;
    const hands=fs.readdirSync(diceFile(key,'steps/')).filter(x=>/^[1-9]\d*\.json$/.test(x)).map(x=>parseInt(x,10)).sort((a,b)=>a-b);
    for(const [i,h] of hands.entries()){
      assert.equal(h,7+i);const r=readDiceReceipt(key,h);
      assert.equal(r.previousJournalHash,last?.journalHash??root.journalHeadHash);
      assert.equal(r.preStateHash,last?.postStateHash??root.stateHash);last=r;trace.push(history(r));
    }
    let env=last?dicePosition(cold,key,last.postStateRevision):root;
    const publish=()=>{
      if(!last)return;
      const s=env.state,terminal=!!s.gameOver;
      const status={key,sourceParent:diceIndex().parent,binding:env.matchBindingHash,rootJournal:root.journalHeadHash,
        journal:env.journalHeadHash,state:env.stateHash,hand:env.stateRevision,round:s.round,terminal,scores:s.scores,
        winner:terminal?terminalOutcome({terminal,winner:s.winner,scores:s.scores},last.events):null,
        independentlyReplayed:true,optimalPlayProved:false,trainingTruth:false};
      writeJson(diceFile(key,'status.public.json'),status,{flush:true});
    };
    if(last&&readDiceHead(key)?.journal!==last.journalHash)publish();
    for(let n=0;n<steps&&env.stateRevision<through&&!env.state.gameOver;n++){
      const r=chooseDiceTransition(room,env,key,trace,select);
      const next=replayDiceStep(cold,env,r);
      writeJson(diceFile(key,'steps/'+r.postStateRevision+'.json'),r,{flush:true});
      saveVerifiedPosition(cold.engine,next,diceFile(key,'positions/'+r.postStateRevision+'.deflate'));
      if(r.postStateRevision===8)certifyDiceStates(cold,key);
      last=r;env=next;trace.push(history(r));publish();
      console.log(key,env.stateRevision,r.action.actionType,env.journalHeadHash.slice(0,12));
    }
    return {head:readDiceHead(key)};
  }finally{lock.close();}
}
export function nextDiceKey(doc=diceIndex()){
  if(!doc)return null;
  const priority=['666','111','156','115'];
  const order=[...new Set([...priority,...Object.keys(doc.rows).sort()])].filter(k=>k!==doc.actual);
  let broad=null,deep=null,steps=0;
  for(const key of order){
    const f=diceFile(key,'status.public.json');
    const s=fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):null,hand=s?.hand??6;
    steps+=hand-6;
    if(s?.terminal||!availablePolandWriter(diceFile(key,'writer.sqlite')))continue;
    if(!broad||hand<broad.hand)broad={key,hand};
    if(hand>=8&&(!deep||hand>deep.hand))deep={key,hand};
  }
  // One third of the batches extend a settled result toward a real ending.
  // The other batches cover the least-explored ordered rolls.
  const chosen=Math.floor(steps/3)%3===1&&deep?deep:broad;
  return chosen?.key??null;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const args=process.argv.slice(2),indexOnly=args.includes('--index');
  assert(args.every(a=>a==='--index'||a==='--work'||/^--steps=[1-9]\d*$/.test(a)||/^--faces=[1-6]{3}$/.test(a)));
  const {room}=photonRevisionRoom(),doc=createDiceIndex(room);console.log('indexed',Object.keys(doc.rows).length,'actual',doc.actual);
  if(!indexOnly){
    const cold=photonRevisionRoom(false).room,key=args.find(a=>a.startsWith('--faces='))?.slice(8);
    let remaining=args.includes('--work')?Infinity:Number(args.find(a=>a.startsWith('--steps='))?.slice(8)??3);
    while(remaining>0){
      const k=key??nextDiceKey(doc);if(!k)break;
      const before=readDiceHead(k)?.hand??6;
      const result=advanceDiceLine(k,room,cold,{steps:Math.min(remaining,key?8:3)});
      if(result.busy)break;
      const used=result.head.hand-before;remaining-=used;
      if(!used||key&&result.head.terminal)break;
    }
  }
}
