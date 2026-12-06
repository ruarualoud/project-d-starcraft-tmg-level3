import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from '../lib/development-context.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {equippedStudyId,restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {folder,unpack} from './poland-long-jobs.mjs';
import {searchReceipt} from './poland-search-receipt.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';

const local=name=>JSON.parse(fs.readFileSync(new URL(name,directory)));
const initial=local('equipped-release/first-deployment.json');
const official=local('equipped-release/first-deployment.public.json');
const study=local('equipped-match/opening-coverage.public.json');
const root=initial.root;
assert(study.allGroupsWitnessed);
assert.equal(study.source,root.stateHash);
assert.equal(study.release,official.manifest);
assert.equal(root.matchBindingHash,official.binding);
const {room}=restoreEquippedPolandRoom({reuse:false});
const prefix=room.engine.replay({initialEnvelope:room.initial,journal:initial.prefix});
assert(prefix.ok);assert.equal(prefix.envelope.journalHeadHash,root.journalHeadHash);
assert.equal(prefix.envelope.stateHash,root.stateHash);
const decision=room.menu(root);
const stored=fileURLToPath(new URL('equipped-match/opening-source-receipts/',directory));
function rules(binding){
  const {matchId,roomId,bindingHash,refereeSignature,...shared}=binding;
  return shared;
}
function verifySignature(receipt){
  const {journalHash,refereeSignature,audit,...core}=receipt;
  assert(verifyPolandReceipt(core,refereeSignature));
  assert.equal(hash({receipt:core,refereeSignature}),journalHash);
}
let sharedRules;
const rows=[];
for(const group of study.rows)for(const sample of group.signed){
  const original=searchReceipt(folder,sample.job,sample.journal);assert(original);verifySignature(original);
  assert.equal(original.proposalHash,sample.action);
  assert.equal(original.preStateHash,root.stateHash);
  assert.equal(original.matchBindingHash,study.binding);
  const db=new DatabaseSync(path.join(folder,sample.job+'.sqlite'),{readOnly:true});
  let trial,placed;
  try{
    const node=db.prepare('SELECT env FROM node WHERE id=?');
    trial=unpack(node.get(study.journal).env);placed=unpack(node.get(sample.journal).env);
  }finally{db.close();}
  assert.equal(trial.roomId,equippedStudyId);
  assert.equal(trial.matchBindingHash,study.binding);
  assert.equal(hash(trial.state),root.stateHash);
  assert.deepEqual(rules(trial.matchBinding),rules(root.matchBinding));
  sharedRules=hash(rules(root.matchBinding));
  const receiptFile=path.join(stored,sample.action+'.json');
  let receipt;
  if(fs.existsSync(receiptFile))receipt=JSON.parse(fs.readFileSync(receiptFile));
  else receipt=room.commit(root,decision,original.proposal,'opening-correspondence-'+sample.action).receipt;
  verifySignature(receipt);
  assert.equal(receipt.previousJournalHash,root.journalHeadHash);assert.equal(receipt.matchBindingHash,official.binding);
  assert.equal(receipt.preStateHash,study.source);assert.equal(receipt.legalSpaceHash,decision.space.legalSpaceHash);
  assert.equal(receipt.applyingSeatKey,original.applyingSeatKey);
  assert.deepEqual(receipt.action,original.action);assert.deepEqual(receipt.proposal,original.proposal);
  const replay=room.engine.replay({initialEnvelope:root,journal:[receipt]});
  assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.envelope.stateHash,receipt.postStateHash);
  assert.equal(placed.stateHash,original.postStateHash);assert.equal(hash(placed.state),placed.stateHash);
  const state=replay.envelope.state;
  assert.equal(state.gameClock.transition,root.stateRevision+1);
  assert.equal(placed.state.gameClock.transition,trial.stateRevision+1);
  // The native referee records each room's own journal revision in the game clock.
  const aligned={...state,gameClock:{...state.gameClock,transition:placed.state.gameClock.transition}};
  assert.equal(hash(aligned),placed.stateHash,'Game state diverged beyond the room-local revision');
  if(!fs.existsSync(receiptFile))await atomicWrite(receiptFile,JSON.stringify(receipt));
  rows.push({unit:group.unit,entry:group.entry,action:sample.action,studyReceipt:original.journalHash,
    sourceReceipt:receipt.journalHash,sourceAfter:receipt.postStateHash,studyAfter:placed.stateHash,
    sourceRevision:state.gameClock.transition,studyRevision:placed.state.gameClock.transition});
  console.log(rows.length,group.unit,group.entry);
}
assert.equal(rows.length,new Set(rows.map(r=>r.action)).size);
const result={manifest:official.manifest,sharedRules,sourceRoom:root.roomId,sourceBinding:official.binding,
  studyRoom:equippedStudyId,studyBinding:study.binding,start:root.stateHash,groups:study.offered,rows,
  roomLocalField:'gameClock.transition',modelCalls:0,trainingTruth:false};
await atomicWrite(fileURLToPath(new URL('equipped-match/opening-source-correspondence.public.json',directory)),JSON.stringify(result,null,2)+'\n');
