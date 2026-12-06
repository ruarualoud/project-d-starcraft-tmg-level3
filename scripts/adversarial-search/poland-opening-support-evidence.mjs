import fs from 'node:fs';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';

const file=new URL('equipped-match/opening-support.public.json',directory);
let saved;
export function openingSupportProof(original){
  if(!original||original.preStateRevision!==2)return null;
  const stat=fs.statSync(file,{throwIfNoEntry:false});if(!stat)return null;
  const stamp=[stat.ino,stat.size,stat.mtimeMs,original.journalHash].join('.');
  if(saved?.stamp===stamp)return saved.proof;
  const proof=JSON.parse(fs.readFileSync(file));
  assert.equal(original.matchBindingHash,proof.sourceBinding);assert.equal(original.previousJournalHash,proof.sourceJournal);
  assert.equal(original.preStateHash,proof.source);assert.equal(proof.rows.length,2);
  const receipts=new Map(proof.receipts.map(r=>{
    const {refereeSignature,journalHash,audit,...body}=r;
    assert.equal(hash(body),refereeSignature.contentHash);assert.equal(hash({receipt:body,refereeSignature}),journalHash);
    assert.equal(r.matchBindingHash,proof.studyBinding);assert.equal(r.roomId,proof.studyRoom);assert.equal(r.proposalHash,hash(r.proposal));
    return [journalHash,r];
  }));
  assert.equal(receipts.size,4);assert.equal(proof.rows[0].openingReceipt,proof.rows[1].otherOpening);
  assert.equal(proof.rows[1].openingReceipt,proof.rows[0].otherOpening);
  for(const row of proof.rows){
    const opening=receipts.get(row.openingReceipt),cast=receipts.get(row.castReceipt),other=receipts.get(row.otherOpening);
    assert.equal(opening.preStateHash,proof.source);assert.equal(opening.previousJournalHash,proof.studyJournal);
    assert.equal(opening.proposalHash,row.openingAction);assert.equal(opening.action.actionType,'deploy');assert.equal(opening.action.pieceId,'jim_raynor-9');
    const lead=opening.proposal.parameters.path.at(-1);assert.deepEqual(row.point,[lead.xMilliInches/1000,lead.yMilliInches/1000]);
    assert.equal(cast.previousJournalHash,opening.journalHash);assert.equal(cast.preStateHash,opening.postStateHash);
    assert.equal(cast.proposalHash,row.castAction);assert.equal(cast.action.sourceAction?.sourceAction?.definitionId,'card:nova_covert_ops/griffin-support-any@1');
    const spawn=cast.events.find(e=>e.type==='special_unit_deployed');assert.equal(spawn?.recordKey,'army_units:sabotage_drone');
    assert.equal(spawn.pieceId,row.generatedUnit);assert.equal(spawn.friendlyRangeProof.rangeMilliInches,12000);
    const xy=cast.proposal.parameters.coordinate;assert.deepEqual(row.supportPoint,[xy.xMilliInches/1000,xy.yMilliInches/1000]);
    assert.equal(row.otherRejection.journal,other.journalHash);assert.equal(row.otherRejection.state,other.postStateHash);
    assert.deepEqual(row.otherRejection.proposal.parameters,cast.proposal.parameters);
    assert(row.otherRejection.reason.includes('UNIT_LIFECYCLE_FRIENDLY_ANCHOR_RANGE_REQUIRED'));
  }
  saved={stamp,proof};return proof;
}
