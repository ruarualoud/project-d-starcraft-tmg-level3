import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseArgs} from 'node:util';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph} from './poland-original-graph-replay.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';
import {endingMenu} from './poland-ending-menu.mjs';
import {saveOriginalMenu} from './poland-original-menu-proof.mjs';
import {commitOriginalSample} from './poland-original-transition.mjs';
import {saveOriginalChoice} from './poland-original-choice-requests.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
const {values}=parseArgs({options:{line:{type:'string'},hand:{type:'string'}}});
assert(/^[a-f0-9]{64}$/.test(values.line)&&/^[1-9]\d*$/.test(values.hand));
const hand=Number(values.hand);
assert(Number.isSafeInteger(hand)&&hand>=2);
const match=new URL('equipped-match/',directory);
const folder=new URL('original-score-lines/'+values.line+'/',match);
const receipt=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',folder))).receipt;
const graph=originalGraph(),root=graph.data.root;
const before=receipt(hand-1),recorded=receipt(hand);
assert.equal(recorded.previousJournalHash,before.journalHash);
assert.equal(recorded.matchBindingHash,graph.data.binding);
const resolved=recorded.events.find(e=>e.type==='ranged_defender_casualty_selection_resolved');
assert(resolved&&recorded.proposal.parameters?.casualtySelectionHash===resolved.casualtySelectionHash);
const dest=new URL('casualty-replies/'+before.journalHash+'/',match);
fs.mkdirSync(dest,{recursive:true});
const lock=new DatabaseSync(fileURLToPath(new URL('writer.sqlite',dest)));
try{
  lock.exec('PRAGMA busy_timeout=15000; BEGIN IMMEDIATE');
  const room=restoreEquippedPolandRoom().room,cold=restoreEquippedPolandRoom({reuse:false}).room;
  const env=readVerifiedPosition(cold.engine,cold.initial,before,new URL((hand-1)+'.deflate',folder));
  const native=studyFor(env,{},room),decision=native.menu(env),plan=endingMenu(native,env,decision);
  assert.equal(decision.side,recorded.applyingSeatKey);assert.equal(decision.space.legalSpaceHash,recorded.legalSpaceHash);
  const proof=await saveOriginalMenu(plan,recorded);
  assert(proof&&plan.menu.finite.length===0&&plan.menu.domains.length===1);
  assert.equal(plan.menu.domains[0].truth,'official_defender_owned_ranged_casualty_selection');
  const pending=env.state.pendingCurrentProductRangedCasualtyChoice,domain=pending.casualtyDomain;
  assert.equal(pending.defenderSideKey,decision.side);assert(pending.defenderOwnsSelection);
  assert.equal(domain.selectionMode,'enumerated_hashes');
  assert.equal(domain.legalSelectionCount,domain.legalSelections.length);
  const byHash=new Map(domain.legalSelections.map(s=>[s.selectionHash,s]));
  assert.deepEqual(plan.proposals.map(o=>o.proposal.parameters.casualtySelectionHash).sort(),[...byHash.keys()].sort());
  const parents=[];
  for(let n=hand-1,r=before;!graph.rows.has(r.journalHash);){
    parents.unshift(r);
    if(graph.rows.has(r.previousJournalHash))break;
    const previous=receipt(--n);assert.equal(previous.journalHash,r.previousJournalHash);r=previous;
  }
  const rows=[];
  for(const {proposal} of plan.proposals){
    const action=hash(proposal),expected=byHash.get(proposal.parameters.casualtySelectionHash);
    const actual=action===recorded.proposalHash;
    const r=actual?recorded:commitOriginalSample(native,env,decision,proposal,'casualty-reply-'+hash([before.journalHash,action]));
    assert.equal(r.proposalHash,action);assert.equal(r.legalSpaceHash,decision.space.legalSpaceHash);
    assert.equal(r.previousJournalHash,before.journalHash);assert.equal(r.applyingSeatKey,pending.defenderSideKey);
    const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});
    assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);
    assert.equal(replay.envelope.stateHash,r.postStateHash);assert.equal(replay.envelope.journalHeadHash,r.journalHash);
    const attack=r.events.find(e=>e.type==='ranged_attack'&&e.targetId===pending.targetPieceId);
    assert.deepEqual(attack.casualtyModelIds,expected.casualtyModelIds);
    const checkpoint=new URL('ending-tree/positions/'+r.journalHash+'.deflate',match);
    saveVerifiedPosition(cold.engine,replay.envelope,checkpoint);
    assert.equal(readVerifiedPosition(cold.engine,cold.initial,r,checkpoint).journalHeadHash,r.journalHash);
    const task=actual?values.line:saveOriginalChoice(graph,r,null,parents).task;
    assert(/^[a-f0-9]{64}$/.test(task));
    rows.push({action,selection:expected.selectionHash,removed:expected.casualtyModelIds,
      remaining:expected.remainingModelIds,task,receipt:r.journalHash,state:r.postStateHash,recorded:actual});
    console.log(JSON.stringify({hand,removed:expected.casualtyModelIds,receipt:r.journalHash,task}));
  }
  assert.equal(new Set(rows.map(r=>r.state)).size,rows.length);
  writeJson(new URL('choices.public.json',dest),{root,binding:env.matchBindingHash,parent:before.journalHash,state:env.stateHash,
    hand,side:decision.side,target:pending.targetPieceId,legal:rows.length,menu:proof.ref,rows,trainingTruth:false},{flush:true});
}finally{lock.close();}
