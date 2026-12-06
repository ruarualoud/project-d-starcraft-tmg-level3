import assert from 'node:assert/strict';
import fs from 'node:fs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {saveOriginalMenu} from './poland-original-menu-proof.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const [line,handArg]=process.argv.slice(2);assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
assert(/^[a-f0-9]{64}$/.test(line)&&/^[1-9]\d*$/.test(handArg));
const hand=Number(handArg),g=originalGraph(),match=new URL('equipped-match/',directory),dir=new URL('original-score-lines/'+line+'/',match);
const read=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',dir))).receipt;
const pre=read(hand-1),recorded=read(hand),settled=read(hand+1);
assert.equal(recorded.previousJournalHash,pre.journalHash);assert.equal(settled.previousJournalHash,recorded.journalHash);
assert.equal(recorded.action.actionType,'choose_ranged_tough_armour');assert.equal(settled.action.actionType,'resolve_ranged_attack_evade_pool');
assert(!settled.chanceReveal,'An Evade roll requires a separate chance expansion');
const room=restoreEquippedPolandRoom().room,cold=restoreEquippedPolandRoom({reuse:false}).room;
const before=readVerifiedPosition(cold.engine,cold.initial,pre,new URL((hand-1)+'.deflate',dir));
const native=studyFor(before,{},room),decision=native.menu(before),plan=endingMenu(native,before,decision);
assert.equal(decision.space.legalSpaceHash,recorded.legalSpaceHash);const proof=await saveOriginalMenu(plan,recorded);
assert(proof&&plan.proposals.length>1&&plan.proposals.every(o=>o.kind==='choose_ranged_tough_armour'));
const parents=[];
for(let n=hand-1,r=pre;!g.rows.has(r.journalHash);){
  parents.unshift(r);if(g.rows.has(r.previousJournalHash))break;
  const prev=read(--n);assert.equal(prev.journalHash,r.previousJournalHash);r=prev;
}
function replay(env,r){
  const next=cold.engine.replay({initialEnvelope:env,journal:[r]});
  assert(next.ok,JSON.stringify(next.error));assert.equal(next.appliedCount,1);
  assert.equal(next.envelope.stateHash,r.postStateHash);assert.equal(next.envelope.journalHeadHash,r.journalHash);
  saveVerifiedPosition(cold.engine,next.envelope,new URL('ending-tree/positions/'+r.journalHash+'.deflate',match));
  return next.envelope;
}
const rows=[];
for(const {proposal} of plan.proposals){
  const key=hash(proposal),actual=key===recorded.proposalHash;
  const r=actual?recorded:commitOriginalSample(native,before,decision,proposal,'tough-choice-'+hash([pre.journalHash,key]));
  const after=replay(before,r),ev=r.events.find(e=>e.type==='ranged_tough_choice_committed');
  const converted=proposal.parameters.convertedFailedArmourDieIndices;assert.deepEqual(ev.convertedFailedArmourDieIndices,converted);
  const follow=native.menu(after),forced=endingMenu(native,after,follow);
  assert(forced.menu.covered&&forced.proposals?.length===1&&forced.proposals[0].kind==='resolve_ranged_attack_evade_pool');
  const pick=forced.proposals[0].proposal;
  const last=actual?settled:commitOriginalSample(native,after,follow,pick,'after-tough-'+hash([r.journalHash,pick]));
  assert.equal(last.proposalHash,hash(pick));assert(!last.chanceReveal);
  const finish=replay(after,last);assert(await saveOriginalMenu(forced,last));
  const e=last.events.find(e=>e.type==='ranged_attack_roll_resolved_pending_defender_casualty'||e.type==='ranged_attack');
  const damage=e?.stages?.damage?.totalDamage??e?.damage;
  const pending=finish.state.pendingCurrentProductRangedCasualtyChoice;
  const casualties=pending?.casualtyDomain.casualtyCount??e?.casualtyModelIds?.length;
  assert(Number.isSafeInteger(damage)&&Number.isSafeInteger(casualties));
  const target=ev.targetId,piece=finish.state.pieces.find(p=>p.id===target);
  const remainingMarker=pending?.casualtyDomain.postDamageMarker??piece.damageMarker;
  assert(Number.isSafeInteger(remainingMarker));
  let choiceTask=line,terminalTask=line;
  if(!actual){
    choiceTask=saveOriginalChoice(g,r,null,parents).task;terminalTask=saveOriginalChoice(g,last,null,[...parents,r]).task;
  }
  rows.push({converted,action:key,choice:r.journalHash,choiceTask,settlement:last.journalHash,terminalTask,
    target,damage,casualties,remainingMarker,pendingSelection:!!pending,recorded:actual});
  console.log(JSON.stringify(rows.at(-1)));
}
const out=new URL('tough-replies/',match);fs.mkdirSync(out,{recursive:true});
writeJson(new URL(pre.journalHash+'.json',out),{root:g.data.root,binding:before.matchBindingHash,parent:pre.journalHash,state:before.stateHash,
  hand,side:decision.side,menu:proof.ref,legal:plan.proposals.length,rows,trainingTruth:false},{flush:true});
