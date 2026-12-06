import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {folder,unpack} from './poland-long-jobs.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {valueReport} from './poland-long-value.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// Reuse only a current solver's table definitions. Load the position from this job's registered root.
const tables=new Map([
  ['edge','2fcaa312db6125f0ffe4ebd811be49888f67b15dc0eaaca7961e8ff5ef70fad6'],
  ['node','ec72621a1f3bee72109cb2b74d0ab405946eaff3e9679d87688b891ffa2576d5'],
  ['refusal','636d70d76b22a7ff10013036fe1aa253155431dea1ca7e124324b207cbfd5f66']
]);
const treeFile=id=>path.join(folder,id+'.sqlite');
function storageSchema(queue,job){
  const jobs=queue.prepare("SELECT id FROM job WHERE version=? AND status NOT IN ('error','repairing') AND report IS NOT NULL ORDER BY (root=?) DESC,rowid").all(job.version,job.root);
  for(const {id} of jobs){
    if(!fs.existsSync(treeFile(id)))continue;
    const db=new DatabaseSync(treeFile(id),{readOnly:true});
    try{
      const schema=db.prepare("SELECT name,sql FROM sqlite_schema WHERE name IN ('edge','node','refusal') AND type='table'").all();
      if(schema.length!==tables.size)continue;
      for(const {name,sql} of schema)assert.equal(createHash('sha256').update(sql).digest('hex'),tables.get(name),'Search storage layout changed');
      return schema;
    }finally{db.close();}
  }
  return null;
}
export function initializeOpeningJob(queue,job,contexts,source){
  assert.equal(source.proposalHash,job.action);
  return initializeWitnessedJob(queue,job,contexts,source,'deploy');
}
export function initializeWitnessedJob(queue,job,contexts,source,kind){
  const schema=storageSchema(queue,job);if(!schema)return false;
  const packed=queue.prepare('SELECT envelope FROM root WHERE id=?').get(job.root).envelope;
  const env=unpack(packed);
  assert.equal(source.preStateHash,env.stateHash);assert.equal(hash(env.state),job.pre);
  assert.equal(env.roomId,job.room);assert.equal(env.stateHash,job.pre);
  assert.equal(hash([env.matchBindingHash,env.stateHash,env.journalHeadHash]),job.root);
  assert.equal(job.id,hash([job.version,job.root,job.action]));
  const desc=JSON.parse(job.description);
  if(desc.ruleActionHash)assert.equal(hash(source.action),desc.ruleActionHash);
  assert.equal(source.action.actionType,kind);
  const db=new DatabaseSync(treeFile(job.id));
  try{
    db.exec('PRAGMA busy_timeout=30000; PRAGMA journal_mode=WAL; BEGIN IMMEDIATE');
    try{
      for(const {name,sql} of schema){
        const old=db.prepare('SELECT sql FROM sqlite_schema WHERE name=?').get(name);
        if(old)assert.equal(old.sql,sql);else db.exec(sql);
      }
      db.prepare("INSERT OR IGNORE INTO node(id,parent,state,env,depth,round,scores,terminal,winner,history) VALUES(?,NULL,?,?,0,?,?,0,NULL,'[]')")
        .run(env.journalHeadHash,env.stateHash,packed,env.state.round,JSON.stringify(env.state.scores));
      db.exec('COMMIT');
    }catch(error){db.exec('ROLLBACK');throw error;}
    const row=db.prepare('SELECT id,depth,state,owner,history FROM node WHERE parent IS NULL').get();
    assert.equal(row.id,env.journalHeadHash);assert.equal(row.state,env.stateHash);
    const {study,cold}=contexts(env),decision=study.menu(env),proposal=JSON.parse(job.proposal);
    assert.equal(hash(proposal),job.action);
    const r=verifyTreeProposal(db,row,env,study,cold,decision,proposal);
    assert.notEqual(r.status,'rejected');assert.equal(r.action,job.action);assert.equal(hash(r.core.action),hash(source.action));
    assert.equal(r.core.action.actionType,kind);assert.equal(decision.side,source.applyingSeatKey);
    db.exec('BEGIN IMMEDIATE');
    try{
      const child=saveTreeTransition(db,row.id,0,r);
      const actual=db.prepare('SELECT child,total,weight FROM edge WHERE parent=? AND action=?').all(row.id,job.action);
      assert.deepEqual(actual.map(x=>[x.child,x.total,x.weight]),[[child,1,1]]);
      db.prepare("UPDATE node SET owner=?,plan=?,count=1,cursor=1,complete=1,gaps='[]' WHERE id=?").run(decision.side,JSON.stringify([proposal]),row.id);
      db.exec('COMMIT');
    }catch(error){db.exec('ROLLBACK');throw error;}
    if(!job.report){
      db.exec('BEGIN');
      let report;try{report=valueReport(db,row.id,JSON.parse(job.description));}finally{db.exec('COMMIT');}
      queue.prepare("UPDATE job SET status='running',report=?,updated=? WHERE id=? AND report IS NULL AND status IN ('queued','running')")
        .run(JSON.stringify(report),Date.now(),job.id);
    }
    return true;
  }finally{db.close();}
}
