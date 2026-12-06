import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {folder,unpack,pack} from './poland-long-jobs.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {valueReport} from './poland-long-value.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// Build a separate database from a retained snapshot. A missing envelope
// is recoverable only when the signed parent edge reproduces its state.
const job=process.argv[2];
assert(/^[a-f0-9]{64}$/.test(job),'Expected a search job ID');
const dir=path.join(folder,'recovery',job);
const source=new DatabaseSync(path.join(dir,'retained.sqlite'),{readOnly:true});
const queue=new DatabaseSync(path.join(folder,'queue.sqlite'),{readOnly:true});
const identity=queue.prepare('SELECT room,root,pre,action,version,description FROM job WHERE id=?').get(job);
assert(identity?.room.startsWith('poland-r1-equipped-'));assert.equal(job,hash([identity.version,identity.root,identity.action]));
const root=unpack(queue.prepare('SELECT envelope FROM root WHERE id=?').get(identity.root).envelope);
queue.close();
assert.equal(root.roomId,identity.room);assert.equal(root.stateHash,identity.pre);
assert.equal(hash([root.matchBindingHash,root.stateHash,root.journalHeadHash]),identity.root);
const candidate=path.join(dir,'checked-'+randomUUID()+'.sqlite');
const target=new DatabaseSync(candidate),nodes=new Map(),recovered=[],counts={};
let sourceEnvelopeBytes=0,storedEnvelopeBytes=0;
const rowReader=source.prepare('SELECT * FROM node WHERE rowid=?');

function checkedReceipt(edge){
  const receipt=JSON.parse(edge.receipt);
  const {journalHash,refereeSignature,audit,...core}=receipt;
  assert(verifyPolandReceipt(core,refereeSignature));
  assert.equal(hash({receipt:core,refereeSignature}),journalHash);
  assert.equal(journalHash,edge.child);assert.equal(receipt.previousJournalHash,edge.parent);
  assert.equal(receipt.proposalHash,edge.action);assert.equal(hash(receipt.proposal),edge.action);
  assert.equal(hash(receipt.events),receipt.eventsHash);assert.equal(receipt.matchBindingHash,root.matchBindingHash);
  assert.equal(receipt.roomId,identity.room);
  return receipt;
}

function rebuildNode(index){
  const edge=source.prepare('SELECT * FROM edge WHERE parent=? AND child=?').get(index.parent,index.id);
  const receipt=checkedReceipt(edge),parent=target.prepare('SELECT env,depth,history FROM node WHERE id=?').get(index.parent);
  const before=unpack(parent.env),summary=JSON.parse(edge.summary);
  assert.equal(before.journalHeadHash,receipt.previousJournalHash);assert.equal(before.stateHash,receipt.preStateHash);
  const file=path.join(dir,index.id+'.replayed');
  let env;
  if(fs.existsSync(file))env=unpack(fs.readFileSync(file));
  else{
    const replay=studyFor(before,{reuse:false}).engine.replay({initialEnvelope:before,journal:[receipt]});
    assert(replay.ok,JSON.stringify(replay.error));env=replay.envelope;
  }
  assert.equal(env.journalHeadHash,index.id);assert.equal(env.stateHash,index.state);assert.equal(index.state,receipt.postStateHash);
  const ownerRows=source.prepare("SELECT DISTINCT json_extract(receipt,'$.applyingSeatKey') AS side FROM edge WHERE parent=?").all(index.id);
  assert(ownerRows.length<=1);
  const history=env.state.round===before.state.round?[...JSON.parse(parent.history),{
    side:receipt.applyingSeatKey,round:before.state.round,type:summary.kind,actor:summary.unit,why:summary.kind,
    events:receipt.events.map(({type})=>({type}))}]:[];
  recovered.push({id:index.id,parent:index.parent,state:index.state,depth:parent.depth+1,action:receipt.proposalHash,
    evidence:fs.existsSync(file)?'independently_replayed_envelope':'native_replay',menu:'reopen'});
  return {id:index.id,parent:index.parent,state:index.state,env:pack(env),depth:parent.depth+1,round:env.state.round,
    scores:JSON.stringify(env.state.scores),terminal:Number(!!env.state.gameOver),winner:env.state.winner??null,history:JSON.stringify(history),
    step:edge.summary,owner:ownerRows[0]?.side??null,plan:null,count:0,cursor:0,complete:0,gaps:null};
}

try{
  const tables=source.prepare("SELECT name,sql FROM sqlite_schema WHERE type='table' ORDER BY name").all();
  assert.deepEqual(tables.map(t=>t.name).filter(n=>n!=='spatial_sample'),['edge','node','refusal']);
  assert.equal(source.prepare("SELECT count(*) AS n FROM sqlite_schema WHERE type<>'table' AND sql IS NOT NULL").get().n,0);
  target.exec('PRAGMA synchronous=FULL; BEGIN IMMEDIATE');
  for(const {name,sql} of tables){assert(sql.startsWith('CREATE TABLE '+name+'('));target.prepare(sql).run();}
  for(const name of ['node','edge','refusal','spatial_sample'].filter(n=>tables.some(t=>t.name===n))){
    const cols=source.prepare('PRAGMA table_info('+name+')').all().map(c=>c.name);
    const insert=target.prepare('INSERT INTO '+name+'(rowid,'+cols.join(',')+') VALUES('+Array(cols.length+1).fill('?').join(',')+')');
    const rows=name==='node'?source.prepare('SELECT rowid,id,parent,state FROM node ORDER BY rowid'):source.prepare('SELECT rowid,* FROM '+name+' ORDER BY rowid');
    counts[name]=0;
    for(const index of rows.iterate()){
      let row=index;
      if(name==='node'){
        let env;
        try{row=rowReader.get(index.rowid);env=unpack(row.env);}
        catch(error){
          if(!index.parent||((error.errcode&255)!==11&&!['Z_DATA_ERROR','Z_BUF_ERROR'].includes(error.code)))throw error;
          row=rebuildNode(index);env=unpack(row.env);
        }
        assert.equal(env.roomId,identity.room);assert.equal(env.matchBindingHash,root.matchBindingHash);
        assert.equal(env.journalHeadHash,row.id);assert.equal(env.stateHash,row.state);assert.equal(hash(env.state),row.state);
        assert.equal(env.stateRevision,root.stateRevision+row.depth);assert.equal(env.state.round,row.round);
        assert.deepEqual(env.state.scores,JSON.parse(row.scores));assert.equal(Number(!!env.state.gameOver),row.terminal);
        sourceEnvelopeBytes+=row.env.length;
        if(process.env.POLAND_COMPACT_SEARCH==='1'){
          const packed=pack(env);
          assert.equal(JSON.stringify(unpack(packed)),JSON.stringify(env));
          row.env=packed;
        }
        storedEnvelopeBytes+=row.env.length;
        assert.equal(row.depth,row.parent?nodes.get(row.parent).depth+1:0);
        if(!row.parent){assert.equal(row.id,root.journalHeadHash);assert.equal(row.state,root.stateHash);}
        nodes.set(row.id,{state:row.state,parent:row.parent,depth:row.depth});
      }else if(name==='edge'){
        const r=checkedReceipt(row);
        assert.equal(nodes.get(row.parent).state,r.preStateHash);assert.equal(nodes.get(row.child).state,r.postStateHash);
        assert.equal(nodes.get(row.child).parent,row.parent);assert.equal(JSON.parse(row.summary).hash,row.action);
      }
      insert.run(index.rowid,...cols.map(col=>row[col]));counts[name]++;
    }
    assert.equal(counts[name],source.prepare('SELECT count(*) AS n FROM '+name).get().n);
  }
  assert.equal(counts.node,counts.edge+1);
  assert.equal(target.prepare('SELECT count(DISTINCT child) AS n FROM edge').get().n,counts.edge);
  const report=valueReport(target,root.journalHeadHash,JSON.parse(identity.description));
  assert.equal(report.edges,counts.edge);target.exec('COMMIT');
  assert.deepEqual(target.prepare('PRAGMA integrity_check').all().map(r=>r.integrity_check),['ok']);
  const proof={job,version:identity.version,candidate:path.basename(candidate),root:identity.root,counts,recovered,
    sqliteIntegrity:'ok',checkedStateHashes:nodes.size,checkedReceipts:counts.edge,sourceEnvelopeBytes,storedEnvelopeBytes,
    interval:report.interval,protossInterval:report.protossInterval,trainingTruth:false};
  const tmp=path.join(dir,'rebuild-'+randomUUID()+'.tmp');
  fs.writeFileSync(tmp,JSON.stringify(proof));fs.renameSync(tmp,path.join(dir,'verified.public.json'));console.log(JSON.stringify(proof));
}finally{if(target.isTransaction)target.exec('ROLLBACK');target.close();source.close();}
