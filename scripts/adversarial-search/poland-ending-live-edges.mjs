import assert from 'node:assert/strict';
import fs from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {directory} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {verifyPolandCheckpoint,verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {terminalOutcome} from './poland-terminal-outcome.mjs';

const folder=new URL('equipped-match/ending-tree/',directory);
export function checkedEndingCheckpoint(r,dest=new URL('positions/'+r.journalHash+'.deflate',folder)){
  if(!fs.existsSync(dest))return null;
  let cp;
  try{cp=JSON.parse(inflateRawSync(fs.readFileSync(dest)));}
  catch(error){
    error.message='Cannot read checkpoint for hand '+r.postStateRevision+' ('+dest+'): '+error.message;
    throw error;
  }
  const {checkpointHash,refereeSignature,...body}=cp;
  const {audit,refereeSignature:sig,journalHash,...receipt}=r;
  assert(verifyPolandReceipt(receipt,sig));assert.equal(hash({receipt,refereeSignature:sig}),journalHash);
  assert.equal(cp.roomId,r.roomId);assert.equal(cp.matchBindingHash,r.matchBindingHash);
  assert.equal(cp.journalHeadHash,r.journalHash);assert.equal(cp.stateRevision,r.postStateRevision);
  assert.equal(cp.privateJournalSequence,r.privateJournalSequence);assert.equal(cp.stateHash,r.postStateHash);
  assert.equal(hash(cp.state),cp.stateHash);assert(verifyPolandCheckpoint(body,refereeSignature));
  assert.equal(hash({checkpoint:body,refereeSignature}),checkpointHash);
  const state=cp.state;
  return {checkpoint:checkpointHash,round:state.round,phase:state.phase,scores:state.scores,terminal:state.gameOver?{outcome:terminalOutcome({terminal:true,winner:state.winner,
    scores:state.scores},r.events),round:state.round,scores:state.scores,reason:state.terminalReason}:null};
}
export function addLiveEndingEdges(positions,receipts,binding,add){
  if(!fs.existsSync(folder))return [];
  const found=[];
  for(const name of fs.readdirSync(folder).filter(s=>/^edge-[a-f0-9]{64}\.json$/.test(s))){
    const r=JSON.parse(fs.readFileSync(new URL(name,folder)));
    if(receipts.has(r.journalHash)||r.matchBindingHash!==binding)continue;
    assert.equal(name,'edge-'+hash([r.previousJournalHash,r.proposalHash])+'.json');found.push({r,name});
  }
  const pending=[];
  for(const {r,name} of found.sort((a,b)=>a.r.postStateRevision-b.r.postStateRevision)){
    if(!positions.has(r.previousJournalHash)||receipts.has(r.journalHash))continue;
    let checked;
    try{checked=checkedEndingCheckpoint(r);}
    catch(error){
      if(error instanceof SyntaxError||['Z_DATA_ERROR','Z_BUF_ERROR'].includes(error.code))error.endingEdgeFile=name;
      throw error;
    }
    if(!checked)continue;
    const ref='ending-tree/'+name;add(r,ref);
    if(checked.terminal)positions.get(r.journalHash).terminal=checked.terminal;
    pending.push({parent:r.previousJournalHash,journal:r.journalHash,hand:r.postStateRevision,ref,checkpoint:checked.checkpoint});
  }
  return pending;
}
