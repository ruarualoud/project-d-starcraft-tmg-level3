import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {folder,openQueue,solverVersion,unpack} from './poland-long-jobs.mjs';
import {valueReport} from './poland-long-value.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// Stop the tree writers before switching files. Preserve the displaced
// database and its SQLite sidecars together so the switch is reversible.
const job=process.argv[2];
assert(/^[a-f0-9]{64}$/.test(job));
const dir=path.join(folder,'recovery',job),live=path.join(folder,job+'.sqlite');
const proof=JSON.parse(fs.readFileSync(path.join(dir,'verified.public.json')));
assert.equal(proof.job,job);assert.equal(proof.version,solverVersion());
assert(/^checked-[a-f0-9-]+\.sqlite$/.test(proof.candidate));
assert.equal(proof.sqliteIntegrity,'ok');
const candidate=path.join(dir,proof.candidate);
const queue=openQueue(),moves=[];

function readTree(file,callback){
  const db=new DatabaseSync(file,{readOnly:true});
  try{return callback(db);}finally{db.close();}
}
function inventory(db){
  const data={};
  for(const [table,columns] of [['node','id,parent,state'],['edge','*'],['refusal','*'],['spatial_sample','*']]){
    if(proof.counts[table]===undefined)continue;
    const rows=db.prepare('SELECT rowid,'+columns+' FROM '+table+' ORDER BY rowid').all();
    assert.equal(rows.length,proof.counts[table]);data[table]=hash(rows);
  }
  return data;
}
function move(from,to){
  assert(!fs.existsSync(to));fs.renameSync(from,to);moves.push([from,to]);
}
try{
  const identity=queue.prepare('SELECT * FROM job WHERE id=?').get(job);
  assert.equal(identity.status,'repairing');assert.equal(identity.root,proof.root);
  assert.equal(identity.version,proof.version);
  const lines=queue.prepare('SELECT start,head,depth,status,error FROM line_request WHERE job=? ORDER BY start').all(job);
  const snapshot=path.join(dir,'retained.sqlite');
  const retained=readTree(snapshot,inventory);
  let comparison='matching_live_inventory';
  try{assert.deepEqual(readTree(live,inventory),retained);}
  catch(error){
    if(![10,11].includes(error.errcode&255))throw error;
    // An unreadable primary can still be preserved and replaced from the
    // online backup taken after quarantine. Refuse if a later write or a
    // pending journal could contain progress absent from that backup.
    const primary=fs.statSync(live),backup=fs.statSync(snapshot);
    assert.equal(primary.size,backup.size);assert(primary.mtimeMs<=backup.mtimeMs);
    for(const suffix of ['-wal','-journal'])assert(!fs.existsSync(live+suffix)||fs.statSync(live+suffix).size===0);
    const published=JSON.parse(identity.report);
    assert(published&&published.edges<=proof.counts.edge);
    comparison='quarantined_primary_unreadable_using_verified_online_backup';
  }
  const report=readTree(candidate,db=>{
    assert.deepEqual(inventory(db),retained);
    assert.deepEqual(db.prepare('PRAGMA integrity_check').all().map(r=>r.integrity_check),['ok']);
    assert.equal(proof.checkedStateHashes,proof.counts.node);assert.equal(proof.checkedReceipts,proof.counts.edge);
    const root=db.prepare('SELECT id,state FROM node WHERE parent IS NULL').get();assert.equal(root.state,identity.pre);
    for(const line of lines){
      if(line.start)assert(db.prepare('SELECT id FROM node WHERE id=?').get(line.start));
      if(line.head)assert.equal(db.prepare('SELECT depth FROM node WHERE id=?').get(line.head)?.depth,line.depth);
    }
    return valueReport(db,root.id,JSON.parse(identity.description));
  });
  for(const suffix of ['-journal','-wal']){
    const side=candidate+suffix;assert(!fs.existsSync(side)||fs.statSync(side).size===0,'Candidate has unmerged data');
  }
  assert(!fs.existsSync(path.join(dir,'activated.public.json')));
  const displaced=fs.mkdtempSync(path.join(dir,'displaced-'));
  // Take the queue lock only for the short switch. Other jobs can continue
  // publishing while the retained graph and the candidate are being read.
  queue.exec('BEGIN IMMEDIATE');
  assert.equal(queue.prepare('SELECT status FROM job WHERE id=?').get(job).status,'repairing');
  for(const suffix of ['-journal','-shm','-wal','']){
    const original=live+suffix;
    if(fs.existsSync(original))move(original,path.join(displaced,path.basename(original)));
  }
  move(candidate,live);
  readTree(live,db=>{
    for(const {id,state} of proof.recovered){
      const env=unpack(db.prepare('SELECT env FROM node WHERE id=?').get(id).env);
      assert.equal(env.journalHeadHash,id);assert.equal(hash(env.state),state);
    }
  });
  const restoredAt=Date.now();
  const retried=queue.prepare("UPDATE line_request SET status='queued',error=NULL,updated=0 WHERE job=? AND status='error' AND error='database disk image is malformed'").run(job);
  const retryRestored=queue.prepare("UPDATE line_request SET status='queued',error=NULL,updated=0 WHERE job=? AND head=? AND status='error' AND error IN ('invalid distance too far back','incorrect data check','unexpected end of file','incorrect header check','invalid block type')");
  let restoredLines=retried.changes;
  for(const r of proof.recovered)restoredLines+=retryRestored.run(job,r.id).changes;
  assert.equal(queue.prepare("UPDATE job SET status='queued',report=?,updated=0 WHERE id=? AND status='repairing'")
    .run(JSON.stringify(report),job).changes,1);
  const result={job,root:proof.root,version:proof.version,restoredAt,counts:proof.counts,inventory:retained,comparison,
    displaced:path.basename(displaced),candidate:proof.candidate,recovered:proof.recovered.map(r=>r.id),
    lines,retried:restoredLines,interval:report.interval,protossInterval:report.protossInterval};
  const pending=path.join(displaced,'activation.pending.json');
  fs.writeFileSync(pending,JSON.stringify(result),{flag:'wx'});
  queue.exec('COMMIT');moves.length=0;
  fs.renameSync(pending,path.join(dir,'activated.public.json'));console.log(JSON.stringify(result));
}catch(error){
  if(queue.isTransaction)queue.exec('ROLLBACK');
  for(const [from,to] of moves.reverse())fs.renameSync(to,from);
  throw error;
}finally{queue.close();}
