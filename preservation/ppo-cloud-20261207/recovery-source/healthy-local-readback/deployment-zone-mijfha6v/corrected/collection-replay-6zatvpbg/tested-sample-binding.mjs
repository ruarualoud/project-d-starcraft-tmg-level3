import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from "file:///Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/authoritative-engine/referee-crypto-v1.mjs";
import {verifyPpoSignedProposal} from "file:///Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/scripts/support/starcraft-ppo-v31-host-v1.mjs";
export function bindSampleReceipt(host,index,step,receipt,preState,legalSpace) {
  assert.equal(step.stateRevision,index);assert.equal(step.stateHash,receipt.preStateHash);
  assert.equal(step.toPlay,receipt.applyingSeatKey);
  assert.deepEqual(step.proposal,step.candidateProposals[step.actionIndex]);
  if(hash(step.proposal)!==hash(receipt.proposal))
    step.signedProposal=verifyPpoSignedProposal(host,preState(),step,receipt,legalSpace);
  step.receiptHash=receipt.journalHash;step.postStateHash=receipt.postStateHash;
}
