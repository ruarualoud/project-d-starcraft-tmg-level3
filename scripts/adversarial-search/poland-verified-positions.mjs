import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {deflateRawSync,inflateRawSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {directory} from './poland-budget-root.mjs';

const verified=new URL('equipped-match/verified/',directory);
const positions=new URL('positions/',verified);
const file=revision=>new URL(revision+'.deflate',positions);

export function saveVerifiedPosition(engine,env,dest=file(env.stateRevision)){
  if(fs.existsSync(dest))return;
  const parent=new URL('.',dest);
  fs.mkdirSync(parent,{recursive:true});
  const tmp=new URL(env.stateRevision+'.'+randomUUID()+'.writing',parent);
  const signed=engine.createCheckpoint(env);
  assert(signed.ok,JSON.stringify(signed.error));
  const bytes=deflateRawSync(JSON.stringify(signed.checkpoint),{level:1}),handle=fs.openSync(tmp,'wx',0o600);
  try{fs.writeFileSync(handle,bytes);fs.fsyncSync(handle);}finally{fs.closeSync(handle);}
  fs.renameSync(tmp,dest);
}

export function readVerifiedPosition(engine,initial,receipt,dest=file(receipt.postStateRevision)){
  assert.equal(receipt.matchBindingHash,initial.matchBindingHash);
  assert.equal(receipt.roomId,initial.roomId);
  const revision=receipt.postStateRevision;
  const env=readSignedPosition(engine,initial,revision,dest);
  if(!env)return null;
  assert.equal(env.privateJournalSequence,receipt.privateJournalSequence);
  assert.equal(env.stateHash,receipt.postStateHash);
  assert.equal(env.journalHeadHash,receipt.journalHash);
  return env;
}

export function readSignedPosition(engine,initial,revision,dest=file(revision)){
  if(!fs.existsSync(dest))return null;
  const checkpoint=JSON.parse(inflateRawSync(fs.readFileSync(dest)));
  const result=engine.replay({initialEnvelope:initial,checkpoint,journal:[]});
  assert(result.ok,JSON.stringify(result.error));
  const env=result.envelope;
  assert.equal(env.stateRevision,revision);assert.equal(env.matchBindingHash,initial.matchBindingHash);
  assert.equal(env.roomId,initial.roomId);
  return env;
}
