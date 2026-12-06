import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {originalGraph,indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';

const dir=new URL('equipped-match/ending-tree/',directory);
const pathFor=(parent,action)=>new URL('edge-'+hash([parent,action])+'.json',dir);
function checked(r,parent,action){
  const {journalHash,refereeSignature,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.previousJournalHash,parent);assert.equal(r.proposalHash,action);assert.equal(hash(r.proposal),action);
  return r;
}
const copies=new URL('signed-samples/',dir);
const copyFor=(parent,action)=>new URL(hash([parent,action])+'.json',copies);
function readSample(file,parent,action){return checked(JSON.parse(fs.readFileSync(file)),parent,action);}
function stored(parent,action){
  const file=pathFor(parent,action),copy=copyFor(parent,action);
  if(fs.existsSync(file)){
    try{return readSample(file,parent,action);}
    catch(error){if(!fs.existsSync(copy))throw error;}
  }
  return fs.existsSync(copy)?readSample(copy,parent,action):null;
}
export function knownOriginalTransition(parent,action){
  const retained=stored(parent,action);if(retained)return retained;
  const graph=originalGraph(),edge=graph?.rows.get(parent)?.actions.find(a=>a.action===action)?.outcomes[0];
  return edge?indexedOriginalReceipt(graph.data.root,edge.child):null;
}
// Receipts live in independently checkable files. Keep the existing mutex so
// older processes and this writer agree on the first signed representative.
export function keepOriginalTransition(r){
  const {previousJournalHash:parent,proposalHash:action}=r,file=pathFor(parent,action),copy=copyFor(parent,action);
  checked(r,parent,action);fs.mkdirSync(copies,{recursive:true});
  if(fs.existsSync(file)&&fs.existsSync(copy))return stored(parent,action);
  const lock=new DatabaseSync(fileURLToPath(new URL('sampled-edges.sqlite',dir)));
  try{
    lock.exec('PRAGMA busy_timeout=15000; BEGIN IMMEDIATE');
    const winner=knownOriginalTransition(parent,action)??r;
    if(!fs.existsSync(copy))writeJson(copy,winner,{flush:true});
    assert.equal(readSample(copy,parent,action).journalHash,winner.journalHash);
    if(!fs.existsSync(file))writeJson(file,winner,{flush:true});
    assert.equal(readSample(file,parent,action).journalHash,winner.journalHash);
    return winner;
  }finally{lock.close();}
}

export function applyOriginalPreview(study,env,decision,proposal,id,preview){
  assert.equal(preview.core.legalSpaceHash,decision.space.legalSpaceHash);
  assert.equal(preview.core.proposalHash,hash(proposal));assert.equal(preview.core.seatKey,decision.side);
  const seatAuthority=study.auth[decision.side],approval=study.engine.confirmPreview({envelope:env,seatAuthority,preview});
  assert(approval.ok,JSON.stringify(approval.error));
  const controlLease=study.engine.issueControlLease({seatAuthority,sessionId:'analysis',leaseId:'analysis-'+decision.side,leaseFence:1});
  const applied=study.engine.apply({envelope:env,seatAuthority,controlLease,preview,confirmation:approval.confirmation,
    expectedStateRevision:env.stateRevision,idempotencyKey:id});
  assert(applied.ok,JSON.stringify(applied.error));return applied;
}

export function commitOriginalSample(study,env,decision,proposal,id,preview){
  const key=hash(proposal),prior=knownOriginalTransition(env.journalHeadHash,key);
  let r=prior;
  if(!r){
    const applied=preview?applyOriginalPreview(study,env,decision,proposal,id,preview):study.commit(env,decision,proposal,id);
    r=keepOriginalTransition(applied.receipt);
  }
  assert.equal(r.matchBindingHash,env.matchBindingHash);assert.equal(r.roomId,env.roomId);
  assert.equal(r.preStateHash,env.stateHash);assert.equal(r.preStateRevision,env.stateRevision);
  assert.equal(r.legalSpaceHash,decision.space.legalSpaceHash);assert.equal(r.applyingSeatKey,decision.side);
  return r;
}
