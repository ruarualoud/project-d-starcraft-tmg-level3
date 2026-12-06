import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {folder,openQueue,pack,solverVersion,unpack} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {select} from './poland-policy.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {valueReport} from './poland-long-value.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// Recover only an opening with at most two sequential decisions. Every
// readable original receipt must replay. If only an index survives, require
// the same action and state and record the new attestation separately.
const job=process.argv[2];
assert(/^[a-f0-9]{64}$/.test(job));assert.equal(process.env.POLAND_COMPACT_SEARCH,'1');
const q=openQueue(),live=path.join(folder,job+'.sqlite'),old=new DatabaseSync(live,{readOnly:true});
const staging=path.join(folder,'recovery',job);
fs.mkdirSync(staging,{recursive:true});
const dir=fs.mkdtempSync(path.join(staging,'prefix-')),candidate=path.join(dir,'replayed.sqlite');
const tree=new DatabaseSync(candidate);
const revisions=[];
try{
  const task=q.prepare("SELECT * FROM job WHERE id=? AND status='repairing' AND version=?").get(job,solverVersion());
  assert(task);assert.equal(task.id,hash([task.version,task.root,task.action]));
  assert.equal(q.prepare('SELECT count(*) AS n FROM line_request WHERE job=?').get(job).n,0);
  const original=JSON.parse(task.report);
  assert(original.maxDepth>=1&&original.maxDepth<=2&&original.maxDepth===original.edges&&original.terminalCount===0);
  const saved=old.prepare('SELECT id,state,parent FROM node ORDER BY rowid').all();
  assert(saved.length>=1&&saved.length<=original.edges+1);
  assert.equal(old.prepare('SELECT count(*) AS n FROM edge').get().n,saved.length-1);
  assert.equal(old.prepare('SELECT count(*) AS n FROM refusal').get().n,0);
  const tables=old.prepare("SELECT name,sql FROM sqlite_schema WHERE type='table' ORDER BY name").all();
  assert.deepEqual(tables.map(row=>row.name),['edge','node','refusal']);
  for(const row of tables)tree.prepare(row.sql).run();
  let env=unpack(q.prepare('SELECT envelope FROM root WHERE id=?').get(task.root).envelope);
  assert.equal(hash([env.matchBindingHash,env.stateHash,env.journalHeadHash]),task.root);
  assert.equal(env.stateHash,task.pre);assert.equal(hash(env.state),task.pre);assert.equal(env.roomId,task.room);
  assert.equal(saved[0].id,env.journalHeadHash);assert.equal(saved[0].state,task.pre);assert.equal(saved[0].parent,null);
  const root=env.journalHeadHash,study=studyFor(env),cold=studyFor(env,{reuse:false});
  tree.prepare("INSERT INTO node(id,state,env,depth,round,scores,terminal,history) VALUES(?,?,?,0,?,?,0,'[]')")
    .run(root,env.stateHash,pack(env),env.state.round,JSON.stringify(env.state.scores));
  for(let depth=0;depth<original.maxDepth;depth++){
    const row=tree.prepare('SELECT * FROM node WHERE id=?').get(env.journalHeadHash),decision=study.menu(env);
    const proposal=depth===0?JSON.parse(task.proposal):select(study,env,decision,JSON.parse(row.history));
    const result=verifyTreeProposal(tree,row,env,study,cold,decision,proposal);
    assert.equal(result.status,'verified');if(!depth)assert.equal(result.action,task.action);
    const expected=saved[depth+1];
    let replayedOriginal=false;
    if(expected){
      assert.equal(expected.parent,row.id);
      const index=old.prepare('SELECT rowid,parent,child,action FROM edge WHERE rowid=?').get(depth+1);
      assert.equal(index?.parent,row.id);assert.equal(index.child,expected.id);
      assert.equal(index.action,result.action);assert.equal(result.envelope.stateHash,expected.state);
      let signed;
      try{signed=JSON.parse(old.prepare('SELECT receipt FROM edge WHERE rowid=?').get(index.rowid).receipt);}
      catch(error){if(![10,11].includes(error.errcode&255))throw error;}
      if(signed){
        assert.equal(signed.journalHash,expected.id);assert.equal(signed.proposalHash,result.action);
        assert.equal(signed.eventsHash,result.receipt.eventsHash);assert.equal(signed.postStateHash,expected.state);
        const checked=cold.engine.replay({initialEnvelope:env,journal:[signed]});assert(checked.ok);
        assert.equal(checked.envelope.journalHeadHash,expected.id);assert.equal(checked.envelope.stateHash,expected.state);
        result.envelope=checked.envelope;result.child=expected.id;result.receipt=signed;replayedOriginal=true;
      }
    }
    const child=saveTreeTransition(tree,row.id,depth,result);env=result.envelope;
    assert.equal(hash(env.state),env.stateHash);
    tree.prepare('UPDATE node SET owner=? WHERE id=?').run(decision.side,row.id);
    if(!depth)tree.prepare("UPDATE node SET plan=?,count=1,cursor=1,complete=1,gaps='[]' WHERE id=?").run(JSON.stringify([result.core.proposal]),root);
    revisions.push({journal:child,state:env.stateHash,action:result.action,originalJournal:expected?.id??null,
      verifiedAgainstOldState:!!expected,replayedOriginal});
  }
  const report=valueReport(tree,root,JSON.parse(task.description));
  assert.equal(report.edges,original.edges);assert.equal(report.maxDepth,original.maxDepth);
  assert.deepEqual(tree.prepare('PRAGMA integrity_check').all().map(r=>r.integrity_check),['ok']);
  tree.close();old.close();
  const moved=[];
  q.exec('BEGIN IMMEDIATE');
  try{
    assert.equal(q.prepare('SELECT status FROM job WHERE id=?').get(job).status,'repairing');
    for(const suffix of ['-shm','-wal','-journal','']){
      const file=live+suffix;if(!fs.existsSync(file))continue;
      const held=path.join(dir,path.basename(file));fs.renameSync(file,held);moved.push([file,held]);
    }
    fs.renameSync(candidate,live);moved.push([candidate,live]);
    assert.equal(q.prepare("UPDATE job SET status='queued',report=?,updated=0 WHERE id=? AND status='repairing'")
      .run(JSON.stringify(report),job).changes,1);
    const evidence={job,version:task.version,root:task.root,originalEdges:original.edges,original:dir,revisions,sqliteIntegrity:'ok',
      interval:report.interval,protossInterval:report.protossInterval,trainingTruth:false};
    fs.writeFileSync(path.join(dir,'verified.public.json'),JSON.stringify(evidence),{flag:'wx'});
    q.exec('COMMIT');console.log(JSON.stringify(evidence));
  }catch(error){
    if(q.isTransaction)q.exec('ROLLBACK');
    for(const [from,to] of moved.reverse())fs.renameSync(to,from);
    throw error;
  }
}finally{if(tree.isOpen)tree.close();if(old.isOpen)old.close();q.close();}
