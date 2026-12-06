import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {rollKernel} from './poland-regress.mjs';

// A public progress index is derived. Rebuild only from the signed requested
// prefix, consecutive receipts and a verified checkpoint of the claimed head.
export function recoverOriginalLineStatus(dir,request){
  const seed=request.seed??[request.receipt],first=seed[0];
  assert(first&&seed.length);assert.equal(first.roomId,'poland-r1-equipped');
  const revisions=fs.readdirSync(dir).filter(s=>/^[1-9]\d*\.json$/.test(s)).map(s=>Number(s.slice(0,-5))).sort((a,b)=>a-b);
  let lastIndex=-1,head=null;
  const unavailable=[];
  const gap=revisions.findIndex((n,i)=>n!==first.postStateRevision+i);
  if(gap!==-1)unavailable.push(first.postStateRevision+gap);
  for(let i=(gap===-1?revisions.length:gap)-1;i>=0;i--){
    const n=revisions[i],file=new URL(n+'.deflate',dir);
    if(!fs.existsSync(file)){unavailable.push(n);continue;}
    try{
      const r=JSON.parse(fs.readFileSync(new URL(n+'.json',dir))).receipt;
      head=checkedEndingCheckpoint(r,file);lastIndex=i;break;
    }catch(error){
      if(error.code?.startsWith('E')&&error.code!=='ERR_ASSERTION'&&!(error instanceof SyntaxError))throw error;
      unavailable.push(n);
    }
  }
  assert(head,'No valid signed checkpoint available for progress recovery');
  const numbers=revisions.slice(0,lastIndex+1),steps=[];
  assert.equal(numbers[0],first.postStateRevision);assert(numbers.length>=seed.length);
  let prior=null,goal=null,control=null;
  for(const [i,n] of numbers.entries()){
    assert.equal(n,numbers[0]+i,'Missing original receipt in progress recovery');
    const row=JSON.parse(fs.readFileSync(new URL(n+'.json',dir))),r=row.receipt;
    const {refereeSignature,journalHash,audit,...body}=r;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(r.previousJournalHash,prior?.journalHash??first.previousJournalHash);
    assert.equal(r.preStateHash,prior?.postStateHash??first.preStateHash);
    assert.equal(r.preStateRevision,n-1);assert.equal(r.postStateRevision,n);assert.equal(r.postGameClock.transition,n);
    assert.equal(r.roomId,first.roomId);assert.equal(r.matchBindingHash,first.matchBindingHash);
    assert(!r.manualAdjudication);assert.equal(hash(r.proposal),r.proposalHash);assert.equal(hash(r.events),r.eventsHash);
    if(i<seed.length)assert.equal(journalHash,seed[i].journalHash);
    const dice=rollKernel(r),scored=r.events.find(e=>e.type==='mission_victory_points_scored'&&e.round===5);
    const controlled=r.events.find(e=>e.type==='mission_marker_control_determined'&&e.round===5);
    if(controlled)control={journal:journalHash,event:controlled};
    if(scored)goal={journal:journalHash,revision:n,scores:scored.resultingScores,control,scoreEvent:scored};
    steps.push({revision:n,journal:journalHash,state:r.postStateHash,side:r.applyingSeatKey,kind:r.action.actionType,
      reference:row.reference??null,decision:row.decision,observedMass:dice.outcomes.length?[dice.outcomes[0].weight,dice.total]:null});
    prior=r;
  }
  return {task:request.task,binding:first.matchBindingHash,sourceJournal:first.previousJournalHash,source:first.preStateHash,
    unit:first.action.pieceId,sourceAction:first.action.actionType,actionRevision:first.postStateRevision,goalRound:5,
    ...(first.action.actionType==='deploy'?{deploymentHand:first.postStateRevision}:{}),
    candidate:first.journalHash,aim:'terminal',...(request.seed?{sourceReply:request.reply}:{sourceChoice:first.journalHash,graphRoot:request.root}),
    revision:prior.postStateRevision,journal:prior.journalHash,state:prior.postStateHash,round:head.round,phase:head.phase,scores:head.scores,
    status:goal?(head.terminal?'scored':'score_pending_ruling'):head.terminal?'earlier_terminal':'open',goal,terminal:!!head.terminal,
    winner:head.terminal?.outcome??null,reason:head.terminal?.reason??null,steps,
    recovery:{latestReceipt:revisions.at(-1),verifiedThrough:prior.postStateRevision,unavailable},optimalPlayProved:false,trainingTruth:false};
}
export function readOriginalLineStatus(dir,request){
  const file=new URL('status.public.json',dir);
  let status;
  try{status=JSON.parse(fs.readFileSync(file));}
  catch(error){if(!(error instanceof SyntaxError))throw error;}
  if(Array.isArray(status?.steps)){
    const names=new Set(fs.readdirSync(dir));
    if(status.steps.every(row=>names.has(row.revision+'.json')))return status;
  }
  return recoverOriginalLineStatus(dir,typeof request==='function'?request():request);
}
