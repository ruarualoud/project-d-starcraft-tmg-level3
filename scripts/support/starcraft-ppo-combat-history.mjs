import assert from 'node:assert/strict';
import {COMBAT_TIMELINE_JOURNAL_WINDOW,combatTimelineAtPosition} from '../../packages/room-runtime/combat-timeline-v1.mjs';

// Public journal sequence counts visible events. State revision counts accepted
// actions. Bind both so an auditor sees the same UI window as the original seat.
export function createPpoCombatHistory({initialEnvelope,journal,publicRows,steps,bootstrap}) {
  const {roomId,matchBindingHash}=initialEnvelope;
  const genesis=publicRows[0]?.payload;
  assert.equal(genesis?.type,'match_created');
  assert.equal(genesis.payload.matchBinding.roomId,roomId);
  assert.equal(genesis.payload.matchBinding.bindingHash,matchBindingHash);
  assert.equal(initialEnvelope.stateRevision,0);
  assert.equal(steps.length,journal.length);
  const anchors=[1],states=[initialEnvelope.stateHash];
  for(const [i,row] of publicRows.entries()) {
    assert.equal(row.sequence,i+1);
    assert.equal(row.payload.visibility,'public');
    if(row.payload.type!=='accepted_transition')continue;
    const revision=anchors.length,receipt=row.payload.payload,signed=journal[revision-1];
    assert.ok(signed && signed.roomId===roomId && signed.matchBindingHash===matchBindingHash);
    assert.equal(signed.preStateRevision,revision-1);
    assert.equal(signed.postStateRevision,revision);
    assert.equal(signed.preStateHash,states.at(-1));
    for(const key of ['roomId','matchBindingHash','preStateRevision','postStateRevision','preStateHash',
      'postStateHash','journalHash','eventsHash','action','events','refereeSignature'])assert.deepEqual(receipt[key],signed[key]);
    anchors.push(row.sequence);states.push(signed.postStateHash);
  }
  assert.equal(anchors.length,journal.length+1,'missing public transition');
  const cursors=steps.map((step,revision)=>{
    assert.equal(step.stateRevision,revision);
    assert.equal(step.stateHash,states[revision]);
    return step.publicJournalSequence;
  });
  // Terminal positions have no next actor. Audit the UI at the final receipt.
  cursors.push(bootstrap?bootstrap.publicJournalSequence:anchors.at(-1));
  for(const [revision,cursor] of cursors.entries())assert.ok(Number.isSafeInteger(cursor)
    && cursor>=anchors[revision] && cursor<(anchors[revision+1]??publicRows.length+1),'public cursor outside its state revision');
  return envelope=>{
    const {state,stateRevision,stateHash}=envelope;
    assert.equal(envelope.roomId,roomId);
    assert.equal(envelope.matchBindingHash,matchBindingHash);
    assert.ok(Number.isSafeInteger(stateRevision) && stateRevision>=0 && stateRevision<states.length);
    assert.equal(stateHash,states[stateRevision]);
    const publicJournalSequence=cursors[stateRevision];
    const rows=publicRows.slice(Math.max(0,publicJournalSequence-COMBAT_TIMELINE_JOURNAL_WINDOW),publicJournalSequence);
    return {publicJournalSequence,timeline:combatTimelineAtPosition(rows,{roomId,stateRevision,stateHash,publicJournalSequence},state)};
  };
}
