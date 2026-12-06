import fs from 'node:fs';
import assert from 'node:assert/strict';
import {equippedReplayStatus,verifiedEquippedStep} from './poland-equipped-history.mjs';
import {directory} from './poland-budget-root.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {canonicalFinishActivation,canonicalReactionPass} from './poland-only-action.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// A different score cannot be obtained from a position whose entire remaining
// sequence up to this scoring event is compulsory and deterministic.
export function forcedScoreTail(scoring,binding){
  const head=equippedReplayStatus();assert.equal(head.binding,binding);assert(scoring.revision<=head.revision);
  const folder=new URL('equipped-match/',directory),proofs=new Map();
  for(const name of fs.readdirSync(folder).filter(n=>/^forced-(?:actions|\d+-\d+)\.public\.json$/.test(n))){
    const packet=JSON.parse(fs.readFileSync(new URL(name,folder)));
    assert.equal(packet.binding,binding);
    for(const proof of packet.reports){
      if(proofs.has(proof.revision))assert.deepEqual(proofs.get(proof.revision),proof);
      proofs.set(proof.revision,proof);
    }
  }
  const score=verifiedEquippedStep(scoring.revision);
  assert.deepEqual(score.receipt.events.find(e=>e.type==='mission_victory_points_scored').resultingScores,scoring.observed);
  let journal=scoring.journal,state=score.frame.hash,stop='opening';
  const moves=[];
  for(let revision=scoring.revision-1;revision>=0;revision--){
    const step=verifiedEquippedStep(revision+1),r=step?.receipt,p=proofs.get(revision);
    if(!r){stop='original_receipt_missing';break;}
    assert.equal(r.journalHash,journal);assert.equal(r.postStateHash,state);
    if(!p){stop='choice_not_proved_compulsory';break;}
    if(r.chanceReveal||r.action.chance||r.manualAdjudication){stop='chance_or_adjudication';break;}
    const {journalHash,refereeSignature,audit,...body}=r;
    assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(r.matchBindingHash,binding);assert.equal(p.binding,binding);assert.equal(p.sourceReceipt,journal);
    assert.equal(p.state,r.preStateHash);assert.equal(p.legalSpace,r.legalSpaceHash);
    assert.equal(p.proposal,r.proposalHash);assert.equal(p.side,r.applyingSeatKey);assert.equal(p.otherSeatActions,0);
    assert.equal(p.action,r.action.actionType);
    if(r.proposal.kind==='finite'){
      assert.equal(p.finiteActions,1);assert.equal(p.parameterDomains,0);
    }else{
      assert.equal(p.finiteActions,0);assert.equal(p.parameterDomains,1);assert.equal(p.domain,r.proposal.domainId);
      assert((p.nativeSingleton==='official_reaction_pass_v1'&&canonicalReactionPass(r))||
        (p.nativeSingleton==='official_finish_activation_v1'&&canonicalFinishActivation(r)));
    }
    moves.unshift({revision:revision+1,action:p.action,side:p.side,journal,legalSpace:p.legalSpace});
    journal=r.previousJournalHash;state=r.preStateHash;
  }
  return {fromRevision:scoring.revision-moves.length,source:state,sourceJournal:journal,toRevision:scoring.revision,
    scoreJournal:scoring.journal,scores:scoring.observed,moves,stop};
}
