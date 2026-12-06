import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from "file:///Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/authoritative-engine/referee-crypto-v1.mjs";
import {verifyPpoSignedProposal} from "file:///Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/scripts/support/starcraft-ppo-v31-host-v1.mjs";
export function replaySampleReceipts(host,bundle,steps) {
  const receipts=bundle.privateJournal.filter(row=>row.payload?.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  assert.equal(steps.length,receipts.length,'every sample requires one signed action');
  let envelope=bundle.initialEnvelope,cursor=0;
  function advance(until) {
    if(until===cursor)return;
    // Keep the same signed opening so the native verifier can reuse its verified prefix.
    const replay=host.native.engine.replay({initialEnvelope:envelope,journal:receipts.slice(cursor,until),reuseVerifiedPrefix:false});
    assert.ok(replay.ok,'signed replay failed between revisions '+cursor+' and '+until);
    envelope=replay.envelope;cursor=until;
  }
  for(const [i,step] of steps.entries()) {
    const receipt=receipts[i];
    assert.equal(step.stateRevision,i);assert.equal(step.stateHash,receipt.preStateHash);
    assert.equal(step.toPlay,receipt.applyingSeatKey);
    assert.deepEqual(step.proposal,step.candidateProposals[step.actionIndex]);
    if(hash(step.proposal)!==hash(receipt.proposal)) {
      advance(i);
      step.signedProposal=verifyPpoSignedProposal(host,envelope,step,receipt);
    }
    step.receiptHash=receipt.journalHash;step.postStateHash=receipt.postStateHash;
  }
  advance(receipts.length);
  const head=bundle.currentAggregate.envelope;
  assert.equal(envelope.stateHash,head.stateHash);
  assert.equal(envelope.journalHeadHash,head.journalHeadHash);
  assert.equal(envelope.stateRevision,head.stateRevision);
  return {envelope,journal:receipts};
}
