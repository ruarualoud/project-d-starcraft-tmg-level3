import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {inflateSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {folder,solverVersion,jobsForRoot} from './poland-long-jobs.mjs';

export function savedOpeningJobs(folder,room,state,version){
  const file=path.join(folder,'queue.sqlite');
  if(!fs.existsSync(file))return [];
  const db=new DatabaseSync(file,{readOnly:true});
  try{
    const roots=db.prepare('SELECT DISTINCT root FROM job WHERE room=? AND pre=? AND version=?').all(room,state,version);
    for(const {root} of roots){
      const row=db.prepare('SELECT envelope FROM root WHERE id=?').get(root);
      const env=JSON.parse(inflateSync(row.envelope));
      if(env.stateRevision!==0)continue;
      assert.equal(env.roomId,room);assert.equal(env.stateHash,state);assert.equal(hash([env.matchBindingHash,state,env.journalHeadHash]),root);
      return jobsForRoot(db,root,version);
    }
    return [];
  }finally{db.close();}
}

// The endpoint serves only already replayed edges from an equipped search
// job. A room's saved envelope and the player credentials stay in the store.
export function searchReceipt(folder,job,child){
  if(![job,child].every(key=>/^[0-9a-f]{64}$/.test(key)))return null;
  const registryFile=path.join(folder,'queue.sqlite'),treeFile=path.join(folder,job+'.sqlite');
  if(!fs.existsSync(registryFile)||!fs.existsSync(treeFile))return null;
  const registry=new DatabaseSync(registryFile,{readOnly:true});
  let registered;
  try{registered=registry.prepare("SELECT room,pre,action FROM job WHERE id=? AND status<>'repairing' AND room GLOB 'poland-r1-equipped-*'").get(job);}
  finally{registry.close();}
  if(!registered)return null;
  const db=new DatabaseSync(treeFile,{readOnly:true});
  try{
    const row=db.prepare(`SELECT e.parent,e.action,e.receipt,p.state AS before,c.state AS after
      FROM node c JOIN edge e ON e.parent=c.parent AND e.child=c.id JOIN node p ON p.id=c.parent WHERE c.id=?`).get(child);
    if(!row)return null;
    assert.equal(db.prepare('SELECT state FROM node WHERE parent IS NULL').get().state,registered.pre);
    const r=JSON.parse(row.receipt),{journalHash,refereeSignature,audit,...core}=r;
    assert.equal(journalHash,child);assert.equal(hash({receipt:core,refereeSignature}),child);
    assert.equal(r.roomId,registered.room);assert.equal(r.previousJournalHash,row.parent);
    assert.equal(r.preStateHash,row.before);assert.equal(r.postStateHash,row.after);
    assert.equal(r.proposalHash,row.action);assert.equal(hash(r.proposal),row.action);
    return r;
  }finally{db.close();}
}

const hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
export function requestContinuation(queue,job,start=''){
  if(!hex(job)||(start!==''&&!hex(start)))return null;
  const task=queue.prepare("SELECT 1 FROM job WHERE id=? AND version=? AND room GLOB 'poland-r1-equipped-*'").get(job,solverVersion());
  if(!task||(start&&!searchReceipt(folder,job,start)))return null;
  queue.prepare(`INSERT INTO line_request(job,start,status,updated) VALUES(?,?,'queued',?)
    ON CONFLICT(job,start) DO UPDATE SET status='queued',error=NULL WHERE status='error'`).run(job,start,Date.now());
  // The normal worker initializes a new action's tree before a line can
  // follow it. Promote a requested opening while it still has no report.
  queue.prepare("UPDATE job SET updated=0 WHERE id=? AND status='queued' AND report IS NULL").run(job);
  return queue.prepare('SELECT start,head,depth,round,winner,status FROM line_request WHERE job=? AND start=?').get(job,start);
}
