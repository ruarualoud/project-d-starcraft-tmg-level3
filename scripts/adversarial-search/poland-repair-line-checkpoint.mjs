import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {deflateRawSync} from 'node:zlib';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {atomicWrite} from '../lib/development-context.mjs';
import {directory} from './poland-budget-root.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {readSignedPosition,readVerifiedPosition} from './poland-verified-positions.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';

export async function repairLineCheckpoint(task,revision,room,source){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  assert(/^[a-f0-9]{64}$/.test(task)&&Number.isSafeInteger(revision)&&revision>0);
  const dir=new URL('equipped-match/original-score-lines/'+task+'/',directory);
  const receipt=n=>JSON.parse(fs.readFileSync(new URL(n+'.json',dir))).receipt;
  const dest=new URL(revision+'.deflate',dir),last=receipt(revision);
  assert.equal(last.postStateRevision,revision);
  const original=fs.existsSync(dest)?fs.readFileSync(dest):null;
  let healthy;
  try{healthy=checkedEndingCheckpoint(last,dest);}catch(error){console.log('Checkpoint requires replay',revision,error.code??error.name);}
  if(healthy)return {revision,verified:true};
  room??=restoreEquippedPolandRoom({reuse:false}).room;
  assert.equal(last.matchBindingHash,room.initial.matchBindingHash);
  let env;
  for(let n=revision-1;n>0;n--){
    const path=new URL(n+'.deflate',dir);if(!fs.existsSync(path))continue;
    try{env=readVerifiedPosition(room.engine,room.initial,receipt(n),path);}catch(error){console.log('Preceding checkpoint unavailable',n,error.code??error.name);}
    if(env)break;
  }
  env??=source;assert(env&&env.stateRevision<revision,'Recovery requires a signed preceding checkpoint or source');
  const start=env.stateRevision;
  for(let n=start+1;n<=revision;n++){
    const r=receipt(n);assert.equal(r.previousJournalHash,env.journalHeadHash);assert.equal(r.preStateHash,env.stateHash);
    const result=room.engine.replay({initialEnvelope:env,journal:[r]});
    assert(result.ok,JSON.stringify(result.error));assert.equal(result.appliedCount,1);env=result.envelope;
    assert.equal(env.stateRevision,n);assert.equal(env.journalHeadHash,r.journalHash);assert.equal(env.stateHash,r.postStateHash);
  }
  return persistCheckpoint({dir,dest,last,original,room,env,start,archiveId:revision});
}

async function persistCheckpoint({dir,dest,last,original,room,env,start,archiveId}){
  const revision=last.postStateRevision;
  const restored=room.engine.createCheckpoint(env);assert(restored.ok);
  const bytes=deflateRawSync(JSON.stringify(restored.checkpoint),{level:1});
  let retained;
  if(original){
    retained=archiveId+'-'+createHash('sha256').update(original).digest('hex')+'.damaged';
    const archive=new URL('recovery/'+retained,dir);
    if(fs.existsSync(archive))assert(fs.readFileSync(archive).equals(original));
    else await atomicWrite(fileURLToPath(archive),original);
  }
  let proof;
  try{
    proof=await atomicWrite(fileURLToPath(dest),bytes,{beforeReplace:async tmp=>{
      if(original?!fs.readFileSync(dest).equals(original):fs.existsSync(dest)){
        throw Object.assign(new Error('Checkpoint changed during recovery'),{code:'CHECKPOINT_CHANGED'});
      }
      const checked=checkedEndingCheckpoint(last,pathToFileURL(tmp));
      assert(checked);assert.equal(checked.checkpoint,restored.checkpoint.checkpointHash);
    }});
  }catch(error){
    if(error.code!=='CHECKPOINT_CHANGED'||!checkedEndingCheckpoint(last,dest))throw error;
    return {start,revision,journal:last.journalHash,verified:true};
  }
  const checked=readVerifiedPosition(room.engine,room.initial,last,dest);assert.equal(checked.stateHash,last.postStateHash);
  return {start,revision,journal:checked.journalHeadHash,restoredBytes:proof.bytes,...(retained?{retained}:{})};
}
export async function repairEndingCheckpoint(edgeFile){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');assert(/^edge-[a-f0-9]{64}\.json$/.test(edgeFile));
  const folder=new URL('equipped-match/ending-tree/',directory),dir=new URL('positions/',folder);
  const last=JSON.parse(fs.readFileSync(new URL(edgeFile,folder)));
  assert(/^[a-f0-9]{64}$/.test(last.journalHash)&&/^[a-f0-9]{64}$/.test(last.previousJournalHash));
  const dest=new URL(last.journalHash+'.deflate',dir),original=fs.existsSync(dest)?fs.readFileSync(dest):null;
  let healthy;
  try{healthy=checkedEndingCheckpoint(last,dest);}catch(error){console.log('Ending checkpoint requires replay',last.postStateRevision,error.name);}
  if(healthy)return {revision:last.postStateRevision,journal:last.journalHash,verified:true};
  const {room}=restoreEquippedPolandRoom({reuse:false}),start=last.preStateRevision;
  const before=readSignedPosition(room.engine,room.initial,start,new URL(last.previousJournalHash+'.deflate',dir));
  assert(before);assert.equal(before.journalHeadHash,last.previousJournalHash);assert.equal(before.stateHash,last.preStateHash);
  const replay=room.engine.replay({initialEnvelope:before,journal:[last]});assert(replay.ok,JSON.stringify(replay.error));
  assert.equal(replay.appliedCount,1);assert.equal(replay.envelope.stateHash,last.postStateHash);
  assert.equal(replay.envelope.journalHeadHash,last.journalHash);
  return persistCheckpoint({dir,dest,last,original,room,env:replay.envelope,start,archiveId:last.journalHash});
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [task,hand]=process.argv.slice(2);
  const result=task==='--ending-edge'?await repairEndingCheckpoint(hand):await repairLineCheckpoint(task,Number(hand));
  console.log(JSON.stringify(result));
}
