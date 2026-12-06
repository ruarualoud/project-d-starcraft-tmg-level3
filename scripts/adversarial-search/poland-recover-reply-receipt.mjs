import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from '../lib/development-context.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {originalReplyRequest} from './poland-opening-reply-requests.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {select} from './poland-policy.mjs';
import {knownOriginalTransition} from './poland-original-transition.mjs';
import {verifiedEquippedStep} from './poland-equipped-history.mjs';

assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
const [task,h]=process.argv.slice(2),hand=Number(h),req=originalReplyRequest(task);
assert(Number.isSafeInteger(hand)&&hand>req.seed.at(-1).postStateRevision);
const dir=new URL('equipped-match/original-score-lines/'+task+'/',directory),file=n=>new URL(n+'.json',dir);
const get=f=>JSON.parse(fs.readFileSync(f)),status=get(new URL('status.public.json',dir));
assert.equal(status.task,task);assert.equal(status.sourceReply,req.reply);
const expected=status.steps.find(s=>s.revision===hand),prior=get(file(hand-1)).receipt,next=get(file(hand+1)).receipt;
assert.equal(next.previousJournalHash,expected.journal);assert.equal(next.preStateHash,expected.state);
assert.equal(next.matchBindingHash,req.binding);assert.equal(prior.matchBindingHash,req.binding);
assert(checkedEndingCheckpoint(prior,new URL((hand-1)+'.deflate',dir)));
assert(checkedEndingCheckpoint(next,new URL((hand+1)+'.deflate',dir)));
if(fs.existsSync(file(hand))){
  assert.equal(get(file(hand)).receipt.journalHash,expected.journal);
  assert(checkedEndingCheckpoint(get(file(hand)).receipt,new URL(hand+'.deflate',dir)));
  console.log('Existing signed receipt verified',hand);process.exit(0);
}
const {room}=restoreEquippedPolandRoom(),env=readVerifiedPosition(room.engine,room.initial,prior,new URL((hand-1)+'.deflate',dir));
assert.equal(env.stateRevision,hand-1);assert.equal(env.journalHeadHash,prior.journalHash);
const native=studyFor(env,{},room),menu=native.menu(env);assert.equal(menu.side,expected.side);
let proposal;
if(expected.decision==='same_recorded_proposal'){
  const ref=verifiedEquippedStep(hand).receipt;assert.equal(ref.journalHash,expected.reference);proposal=ref.proposal;
}else{
  assert.equal(expected.decision,'native_policy_sample');
  const trace=[];
  for(let n=1;n<hand;n++){
    const r=n<req.seed[0].postStateRevision?verifiedEquippedStep(n).receipt:get(file(n)).receipt;
    if(r.preGameClock.round===env.state.round)trace.push({rev:n,side:r.applyingSeatKey,type:r.action.actionType,actor:r.action.pieceId??null,
      round:r.preGameClock.round,phase:r.preGameClock.phase,events:r.events,rolls:r.chanceReveal?.reveals?.map(x=>x.outcome)??[]});
  }
  proposal=select(native,env,menu,trace);
}
// The current policy may select a different legal action. For an activation
// ending also try each native empty-parameter finish offer on the saved board.
const proposals=new Map([[hash(proposal),proposal]]);
if(expected.kind==='finish_activation'){
  for(const d of menu.space.parameterDomains.filter(d=>d.actionType===expected.kind)){
    const candidate={kind:'parameterized',domainId:d.domainId,parameters:{}};
    proposals.set(hash(candidate),candidate);
  }
}
let r;
const attempts=[];
for(const [action,candidate] of proposals){
  const stored=knownOriginalTransition(prior.journalHash,action);
  if(stored?.journalHash===next.previousJournalHash){r=stored;break;}
  const preview=native.engine.preview({envelope:env,seatAuthority:native.auth[menu.side],proposal:candidate});
  if(!preview.ok||preview.preview.core.action.actionType!==expected.kind)continue;
  const key='original-score-'+prior.journalHash+'-'+action;
  const regenerated=native.commit(env,menu,candidate,key).receipt;
  attempts.push({kind:regenerated.action.actionType,action,sameState:regenerated.postStateHash===expected.state,journal:regenerated.journalHash});
  if(regenerated.journalHash===next.previousJournalHash){r=regenerated;break;}
}
assert(r,'No recovered receipt matches the signed successor: '+JSON.stringify(attempts));
assert.equal(r.previousJournalHash,prior.journalHash);assert.equal(r.preStateHash,prior.postStateHash);
assert.equal(r.journalHash,expected.journal);
assert.equal(r.postStateHash,expected.state);assert.equal(r.postStateRevision,hand);assert.equal(r.action.actionType,expected.kind);
const cp=checkedEndingCheckpoint(r,new URL(hand+'.deflate',dir));assert(cp);
const replay=room.engine.replay({initialEnvelope:env,journal:[r]});assert(replay.ok);
assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.journalHeadHash,r.journalHash);
const row={receipt:r,decision:expected.decision,reference:expected.reference??null};
await atomicWrite(fileURLToPath(file(hand)),JSON.stringify(row),{beforeReplace:async tmp=>{
  assert(!fs.existsSync(file(hand)));assert.equal(get(tmp).receipt.journalHash,next.previousJournalHash);
}});
console.log(JSON.stringify({task,hand,journal:r.journalHash,checkpoint:cp.checkpoint,successor:next.journalHash}));
