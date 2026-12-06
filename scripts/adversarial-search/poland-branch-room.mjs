import {searchEnvelopeCodec} from './poland-envelope-codec.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {gridBranchLine} from './poland-opening-grid-store.mjs';
import {originalReplyLine,restoreOriginalReply} from './poland-original-reply-replay.mjs';
import {directory} from './poland-budget-root.mjs';
import {folder as searchFolder,unpack,solverVersion} from './poland-long-jobs.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {readVerifiedPosition,saveVerifiedPosition} from './poland-verified-positions.mjs';

const roomFolder=fileURLToPath(new URL('player-room/',directory)),registry=path.join(roomFolder,'search-branches.sqlite');
const hex=key=>typeof key==='string'&&/^[a-f0-9]{64}$/.test(key);
const exportedRoom=key=>'poland-r1-equipped-e0-'+key;

// Keep a separate playable room for each fork. Its internal ID uses the
// existing equipped referee scope. The scene key and journal keep it distinct
// from the played match's revision-zero replay.
export function branchScene(name){
  if(typeof name!=='string'||!/^b[a-f0-9]{12}$/.test(name)||!fs.existsSync(registry))return null;
  const db=new DatabaseSync(registry,{readOnly:true});
  try{
    const row=db.prepare('SELECT job,leaf,step FROM branch WHERE scene=?').get(name);
    return row?{id:exportedRoom(name.slice(1)),name,branch:row}:null;
  }finally{db.close();}
}
export function branchForRoom(id){
  const key=/^poland-r1-equipped-e0-([a-f0-9]{12})$/.exec(id)?.[1];
  return key?branchScene('b'+key):null;
}
function readLine(job,leaf,includeRoot=false){
  return readSearchLine(job,leaf,includeRoot)??(!includeRoot?originalReplyLine(job,leaf):null)??gridBranchLine(job,leaf,includeRoot);
}
export function readSearchLine(job,leaf,includeRoot=false,{treeFolder=searchFolder,verifyReceipt}={}){
  if(!hex(job)||(leaf!==undefined&&!hex(leaf)))return null;
  const queueFile=path.join(treeFolder,'queue.sqlite'),treeFile=path.join(treeFolder,job+'.sqlite');
  if(!fs.existsSync(queueFile)||!fs.existsSync(treeFile))return null;
  const q=new DatabaseSync(queueFile,{readOnly:true});
  try{
    const task=q.prepare("SELECT root,room,pre,action,description FROM job WHERE id=? AND status<>'repairing' AND room GLOB 'poland-r1-equipped-*'").get(job);
    if(!task)return null;
    const tree=new DatabaseSync(treeFile,{readOnly:true});
    try{
      if(!tree.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='edge'").get())return null;
      const get=tree.prepare(`SELECT c.depth,c.parent,c.state,p.state AS preState,e.receipt,e.action,e.summary
        FROM node c JOIN node p ON p.id=c.parent JOIN edge e ON e.child=c.id AND e.parent=p.id WHERE c.id=?`);
      const rootNode=tree.prepare('SELECT id,state FROM node WHERE parent IS NULL').get();
      if(!rootNode)return null;
      assert.equal(rootNode.state,task.pre);
      if(leaf===undefined){
        const first=tree.prepare('SELECT child FROM edge WHERE parent=? AND action=? AND weight=1 AND total=1').all(rootNode.id,task.action);
        if(first.length!==1)return null;
        leaf=first[0].child;
      }
      let id=leaf,depth=null,binding=null;
      const steps=[],journal=[];
      while(id!==rootNode.id){
        const row=get.get(id);if(!row)return null;
        assert(Number.isSafeInteger(row.depth)&&row.depth>0&&(depth===null||row.depth===depth-1));depth=row.depth;
        const r=JSON.parse(row.receipt),{journalHash,refereeSignature,audit,...content}=r;
        assert.equal(hash({receipt:content,refereeSignature}),id);assert.equal(journalHash,id);
        if(verifyReceipt)assert(verifyReceipt(content,refereeSignature),'Invalid receipt on search path');
        assert.equal(r.previousJournalHash,row.parent);assert.equal(r.preStateHash,row.preState);assert.equal(r.postStateHash,row.state);
        assert.equal(r.proposalHash,row.action);assert.equal(hash(r.proposal),row.action);assert.equal(r.roomId,task.room);
        binding??=r.matchBindingHash;assert.equal(r.matchBindingHash,binding);
        const action=JSON.parse(row.summary);assert.equal(action.hash,row.action);assert.equal(action.side,r.applyingSeatKey);
        steps.push({journal:id,before:row.preState,after:row.state,...action});journal.push(r);id=row.parent;
      }
      if(!steps.length)return null;
      assert.equal(depth,1);steps.reverse();journal.reverse();assert.equal(steps[0].hash,task.action);
      assert.equal(hash([binding,task.pre,rootNode.id]),task.root);
      const line={job,leaf,sourceRoom:task.room,binding,rootState:task.pre,rootJournal:rootNode.id,steps};
      if(!includeRoot)return line;
      const decode=treeFolder===searchFolder?unpack:searchEnvelopeCodec(queueFile).unpack;
      const env=decode(q.prepare('SELECT envelope FROM root WHERE id=?').get(task.root).envelope);
      assert.equal(env.matchBindingHash,binding);assert.equal(env.roomId,task.room);assert.equal(env.journalHeadHash,rootNode.id);
      assert.equal(hash(env.state),task.pre);assert.equal(env.stateHash,task.pre);
      return {line,env,journal};
    }finally{tree.close();}
  }finally{q.close();}
}
export function createBranchScene(job,leaf,step){
  const line=readLine(job,leaf);if(!line)return null;
  leaf=line.leaf;
  if(step==='first-opponent')step=line.steps.findIndex(move=>move.side!==line.steps[0].side);
  step=step===undefined?line.steps.length:step;
  if(!Number.isSafeInteger(step)||step<0||step>line.steps.length)return null;
  const db=new DatabaseSync(registry);
  try{
    db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS branch(scene TEXT PRIMARY KEY,job TEXT NOT NULL,leaf TEXT NOT NULL,step INTEGER NOT NULL)');
    for(;;){
      const key=randomBytes(6).toString('hex'),scene='b'+key;
      if(fs.existsSync(path.join(roomFolder,exportedRoom(key)+'.sqlite')))continue;
      if(db.prepare('INSERT OR IGNORE INTO branch VALUES(?,?,?,?)').run(scene,job,leaf,step).changes)return scene;
    }
  }finally{db.close();}
}
export function branchDescription(scene){
  const line=readLine(scene.branch.job,scene.branch.leaf);
  if(!line)return null;
  const step=scene.branch.step;
  assert(Number.isSafeInteger(step)&&step>=0&&step<=line.steps.length);
  return {...line,step,state:step?line.steps[step-1].after:line.rootState,
    journal:step?line.steps[step-1].journal:line.rootJournal};
}
const replayed=new Map();
export function restoreSearchBranch(scene,room){
  const native=restoreOriginalReply(scene,room);if(native)return native;
  const {job,leaf,step}=scene.branch;
  const {line,env,journal}=readLine(job,leaf,true);
  assert(Number.isSafeInteger(step)&&step>=0&&step<=journal.length);
  for(const field of ['rulesArtifactHash','executorArtifactHash','sourceSnapshotHash'])
    assert.equal(env.matchBinding[field],room.initial.matchBinding[field]);
  const cacheKey=i=>hash([solverVersion(),line.binding,i?journal[i-1].postStateHash:line.rootState,i?journal[i-1].journalHash:line.rootJournal]);
  const checkpoint=i=>new URL('deployment-to-outcome/checkpoints/'+cacheKey(i)+'.deflate',directory);
  let start=step;
  let current=env;
  while(start>0){
    const match=replayed.get(cacheKey(start))??readVerifiedPosition(room.engine,env,journal[start-1],checkpoint(start));
    if(match){current=match;break;}
    start--;
  }
  for(let i=start;i<step;i++){
    const result=room.engine.replay({initialEnvelope:current,journal:[journal[i]]});
    assert(result.ok,JSON.stringify(result.error??result.reason));current=result.envelope;
    assert.equal(current.stateHash,line.steps[i].after);assert.equal(current.journalHeadHash,line.steps[i].journal);
    saveVerifiedPosition(room.engine,current,checkpoint(i+1));
    replayed.set(cacheKey(i+1),current);
    if(replayed.size>4)replayed.delete(replayed.keys().next().value);
  }
  return current;
}
