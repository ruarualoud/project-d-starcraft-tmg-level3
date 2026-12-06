import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {folder,openQueue,solverVersion,unpack,pack} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {describe,proposalsFor} from './poland-long-policy.mjs';
import {valueReport} from './poland-long-value.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from '../lib/development-context.mjs';

// Keep readable historical receipts. A missing player confirmation includes a
// random ID. Reattestation requires a signed witness of the original state
// and a fresh native replay, and may never invalidate a published branch.
const [job,...flags]=process.argv.slice(2);
assert(/^[a-f0-9]{64}$/.test(job));
assert(flags.every(f=>['--activate','--reattest'].includes(f)));
const reattest=flags.includes('--reattest');
assert.equal(process.env.POLAND_COMPACT_SEARCH,'1');
const dir=path.join(folder,'recovery',job),live=path.join(folder,job+'.sqlite');
const capture=JSON.parse(fs.readFileSync(path.join(dir,'capture.public.json')));
assert.equal(capture.job,job);assert.equal(capture.name,'readable-pages.sqlite');
const archived=path.join(dir,capture.name);
assert.equal(createHash('sha256').update(fs.readFileSync(archived)).digest('hex'),capture.dataHash);
const runDir=fs.mkdtempSync(path.join(dir,'indexed-')),candidate=path.join(runDir,'checked.sqlite');
const old=new DatabaseSync(archived,{readOnly:true}),queue=openQueue(),tree=new DatabaseSync(candidate);
function parseIfPresent(bytes){
  if(typeof bytes!=='string'||bytes.includes('\u0000'))return null;
  return JSON.parse(bytes);
}
try{
  const jobRow=queue.prepare("select * from job where id=? and status='repairing' and version=?").get(job,solverVersion());
  assert(jobRow);assert.equal(hash([jobRow.version,jobRow.root,jobRow.action]),job);
  const initial=unpack(queue.prepare('select envelope from root where id=?').get(jobRow.root).envelope);
  assert.equal(initial.stateHash,hash(initial.state));assert.equal(initial.roomId,jobRow.room);
  assert.equal(hash([initial.matchBindingHash,initial.stateHash,initial.journalHeadHash]),jobRow.root);
  const indexed=new Set(old.prepare('select id from node indexed by sqlite_autoindex_node_1').all().map(n=>n.id));
  const edges=old.prepare('select rowid,* from edge order by rowid').all(),last=JSON.parse(jobRow.report);
  assert.equal(last.edges,edges.length);assert.equal(indexed.size,edges.length+1);
  assert.deepEqual(indexed,new Set([initial.journalHeadHash,...edges.map(e=>e.child)]));
  const tables=old.prepare("select name,sql from sqlite_schema where type='table' order by name").all();
  assert.deepEqual(tables.map(t=>t.name).filter(t=>t!=='spatial_sample'),['edge','node','refusal']);
  tree.exec('pragma synchronous=FULL; begin immediate');
  for(const t of tables){assert(t.sql.startsWith('CREATE TABLE '+t.name+'('));tree.prepare(t.sql).run();}
  tree.prepare("insert into node(id,state,env,depth,round,scores,terminal,history) values(?,?,?,0,?,?,0,'[]')")
    .run(initial.journalHeadHash,initial.stateHash,pack(initial),initial.state.round,JSON.stringify(initial.state.scores));
  const study=studyFor(initial),cold=studyFor(initial,{reuse:false}),records=[];
  const mapped=new Map([[initial.journalHeadHash,initial.journalHeadHash]]);
  function historical(r,expected){
    const {journalHash,refereeSignature,audit,...content}=r;
    assert(verifyPolandReceipt(content,refereeSignature));
    assert.equal(hash({receipt:content,refereeSignature}),expected);assert.equal(journalHash,expected);
    assert.equal(r.matchBindingHash,initial.matchBindingHash);assert.equal(r.roomId,initial.roomId);
    return r;
  }
  for(const e of edges){
    const parent=mapped.get(e.parent);assert(parent);
    const row=tree.prepare('select * from node where id=?').get(parent);assert(row);
    const env=unpack(row.env),d=study.menu(env),history=JSON.parse(row.history);
    const signed=parseIfPresent(e.receipt);
    let p=signed?.proposal;
    if(!p){
      const options=row.depth===0?[JSON.parse(jobRow.proposal)]:proposalsFor(study,env,d,history,row.depth<=4).proposals;
      p=options.find(option=>hash(option)===e.action);
      assert(p,'Could not recover exact original proposal '+e.action);
    }
    const result=verifyTreeProposal(tree,row,env,study,cold,d,p);
    assert.equal(result.status,'verified');assert.equal(result.action,e.action);
    assert.equal(result.weight,e.weight);assert.equal(result.total,e.total);assert.equal(result.outcome,e.outcome);
    if(signed){
      assert.equal(signed.applyingSeatKey,d.side);assert.equal(signed.preStateHash,env.stateHash);
      assert.equal(signed.previousJournalHash,e.parent);assert.equal(signed.proposalHash,e.action);
      assert.equal(signed.eventsHash,result.receipt.eventsHash);
      historical(signed,e.child);
      assert.equal(signed.postStateHash,result.envelope.stateHash);
      assert.equal(signed.legalSpaceHash,result.receipt.legalSpaceHash);
      assert.deepEqual(signed.chanceReveal,result.receipt.chanceReveal);
      if(e.parent===parent){
        const replay=cold.engine.replay({initialEnvelope:env,journal:[signed]});assert(replay.ok);
        assert.equal(replay.envelope.stateHash,result.envelope.stateHash);
        result.envelope=replay.envelope;result.receipt=signed;result.child=replay.envelope.journalHeadHash;
      }
    }else if(reattest){
      // An indexed action alone cannot establish the missing successor state.
      const witnesses=edges.filter(x=>x.parent===e.child).map(x=>[x,parseIfPresent(x.receipt)]).filter(([,r])=>r);
      assert(witnesses.length>0,'No historical signed child attests this missing post-state');
      for(const [x,r] of witnesses){
        historical(r,x.child);
        assert.equal(r.previousJournalHash,e.child);assert.equal(r.preStateHash,result.envelope.stateHash);
        assert.equal(r.preStateRevision,result.envelope.stateRevision);
      }
    }
    historical(result.receipt,result.child);
    if(!reattest)assert.equal(result.child,e.child,'Reconstructed receipt differs from indexed journal');
    assert.equal(result.envelope.journalHeadHash,result.child);
    assert.equal(result.receipt.postStateHash,hash(result.envelope.state));
    const summary=parseIfPresent(e.summary);
    if(summary){assert.equal(summary.hash,e.action);assert.equal(summary.side,d.side);result.summary=summary;}
    else result.summary=describe(d,result.core.proposal);
    assert.equal(saveTreeTransition(tree,parent,row.depth,result),result.child);
    mapped.set(e.child,result.child);
    if(!row.depth){
      assert.equal(e.action,jobRow.action);
      tree.prepare("update node set plan=?,count=1,cursor=1,complete=1,gaps='[]' where id=?")
        .run(JSON.stringify([result.core.proposal]),e.parent);
    }
    records.push({originalParent:e.parent,originalJournal:e.child,parent,journal:result.child,action:e.action,state:result.envelope.stateHash,
      originalReceiptReadable:!!signed,exactJournalReproduced:result.child===e.child});
  }
  for(const name of ['refusal','spatial_sample'].filter(n=>tables.some(t=>t.name===n))){
    const cols=old.prepare('pragma table_info('+name+')').all().map(c=>c.name);
    const insert=tree.prepare('insert into '+name+'(rowid,'+cols.join(',')+') values('+Array(cols.length+1).fill('?').join(',')+')');
    for(const r of old.prepare('select rowid,* from '+name+' order by rowid').all()){
      assert(indexed.has(r.parent));assert(/^[a-f0-9]{64}$/.test(r.action));
      r.parent=mapped.get(r.parent);assert(r.parent);
      if(r.child){assert(mapped.has(r.child));r.child=mapped.get(r.child);}
      if(r.reason)JSON.parse(r.reason);
      if(r.child)assert(tree.prepare('select child from edge where parent=? and child=? and action=?').get(r.parent,r.child,r.action));
      insert.run(r.rowid,...cols.map(c=>r[c]));
    }
  }
  const report=valueReport(tree,initial.journalHeadHash,JSON.parse(jobRow.description));
  assert.equal(report.edges,last.edges);assert.equal(report.maxDepth,last.maxDepth);assert.equal(report.terminalCount,last.terminalCount);
  const counts=Object.fromEntries(tables.map(t=>[t.name,tree.prepare('select count(*) n from '+t.name).get().n]));
  assert.deepEqual(tree.prepare('pragma integrity_check').all().map(r=>r.integrity_check),['ok']);
  tree.exec('commit');
  // Match the native worker before exposing the database to replay readers.
  assert.equal(tree.prepare('pragma journal_mode=WAL').get().journal_mode,'wal');
  const proof={job,root:jobRow.root,version:jobRow.version,capture:capture.dataHash,counts,records,
    reattested:records.filter(r=>!r.exactJournalReproduced).length,
    historicalGaps:records.filter(r=>!r.originalReceiptReadable).map(r=>r.originalJournal),
    interval:report.interval,protossInterval:report.protossInterval,openMenusRechecked:false,trainingTruth:false};
  await atomicWrite(path.join(runDir,'verified.public.json'),JSON.stringify(proof,null,2)+'\n');
  tree.close();old.close();
  for(const suffix of ['-wal','-journal'])assert(!fs.existsSync(candidate+suffix)||fs.statSync(candidate+suffix).size===0);
  if(flags.includes('--activate')){
    queue.exec('begin immediate');
    const moved=[];
    try{
      assert.equal(queue.prepare('select status from job where id=?').get(job).status,'repairing');
      const st=fs.statSync(live);assert.equal(st.size,capture.sourceBytes);assert.equal(st.mtimeMs,capture.sourceMtimeMs);
      for(const suffix of ['-wal','-journal'])assert(!fs.existsSync(live+suffix)||fs.statSync(live+suffix).size===0);
      const scenes=path.join(folder,'..','player-room','search-branches.sqlite');
      if(fs.existsSync(scenes)){
        const db=new DatabaseSync(scenes,{readOnly:true});
        try{for(const b of db.prepare('select leaf from branch where job=?').all(job))assert.equal(mapped.get(b.leaf),b.leaf);}
        finally{db.close();}
      }
      for(const line of queue.prepare('select start,head from line_request where job=?').all(job)){
        if(line.start)assert.equal(mapped.get(line.start),line.start);
        if(line.head)assert.equal(mapped.get(line.head),line.head);
      }
      for(const suffix of ['-wal','-shm','-journal','']){
        const from=live+suffix,to=path.join(runDir,path.basename(from));if(!fs.existsSync(from))continue;
        fs.renameSync(from,to);moved.push([from,to]);
      }
      fs.renameSync(candidate,live);moved.push([candidate,live]);
      const reopened=new DatabaseSync(live,{readOnly:true});
      try{assert.deepEqual(reopened.prepare('pragma integrity_check').all().map(r=>r.integrity_check),['ok']);}
      finally{reopened.close();}
      assert.equal(queue.prepare("update job set status='queued',report=?,updated=0 where id=? and status='repairing'")
        .run(JSON.stringify(report),job).changes,1);
      queue.exec('commit');moved.length=0;
    }catch(e){
      if(queue.isTransaction)queue.exec('rollback');
      for(const [from,to] of moved.reverse())fs.renameSync(to,from);
      throw e;
    }
    await atomicWrite(path.join(dir,'indexed-recovery.public.json'),JSON.stringify({...proof,
      retainedDirectory:path.basename(runDir),restored:true},null,2)+'\n');
  }
  console.log(JSON.stringify({job,flags,counts,reattested:proof.reattested,missing:proof.historicalGaps.length}));
}finally{if(tree.isOpen)tree.close();if(old.isOpen)old.close();queue.close();}
