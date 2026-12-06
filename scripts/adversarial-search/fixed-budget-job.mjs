import {DatabaseSync} from 'node:sqlite';
import {deflateSync,inflateSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const pack=x=>deflateSync(JSON.stringify(x),{level:1});
const unpack=x=>JSON.parse(inflateSync(x));
export const digest=x=>createHash('sha256').update(x).digest('hex');
export function runBudget({folder,binding,root,lanes,edgeLimit,adapter}){
  assert.ok(Number.isSafeInteger(edgeLimit)&&edgeLimit>=0);
  fs.mkdirSync(folder,{recursive:true});
  const db=new DatabaseSync(path.join(folder,'job.sqlite'));
  const started=Date.now();
  let fresh=0,reused=0;
  try{
    db.exec(`PRAGMA busy_timeout=120000;
      CREATE TABLE IF NOT EXISTS meta(binding TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS lane(id TEXT PRIMARY KEY, spec TEXT NOT NULL, depth INTEGER NOT NULL,
        status TEXT NOT NULL, tip BLOB NOT NULL);
      CREATE TABLE IF NOT EXISTS edge(id INTEGER PRIMARY KEY,parent TEXT,action TEXT,receipt TEXT, menu TEXT,child BLOB,
        UNIQUE(parent,action));
      CREATE TABLE IF NOT EXISTS visit(lane TEXT,step INTEGER,edge INTEGER,summary TEXT,PRIMARY KEY(lane,step));`);
    db.exec('BEGIN IMMEDIATE');
    const saved=db.prepare('SELECT binding FROM meta').get(),bound=JSON.stringify(binding);
    if(saved)assert.equal(saved.binding,bound,'Job binding changed; use another job directory');
    else{
      db.prepare('INSERT INTO meta VALUES(?)').run(bound);
      const blob=pack(root);
      for(const lane of lanes)db.prepare('INSERT INTO lane VALUES(?,?,0,?,?)').run(lane.id,JSON.stringify(lane),root.state.gameOver?'terminal':'open',blob);
    }
    db.exec('COMMIT');
    for(;;){
      db.exec('BEGIN IMMEDIATE');
      const total=db.prepare('SELECT COUNT(*) AS n FROM edge').get().n;
      const lane=db.prepare("SELECT * FROM lane WHERE status='open' ORDER BY depth,id LIMIT 1").get();
      if(!lane||total>=edgeLimit){db.exec('COMMIT');break;}
      const env=unpack(lane.tip),spec=JSON.parse(lane.spec);
      const history=db.prepare('SELECT summary FROM visit WHERE lane=? ORDER BY step').all(lane.id).map(r=>JSON.parse(r.summary));
      const choice=adapter.choose(env,spec,history);
      let record=db.prepare('SELECT * FROM edge WHERE parent=? AND action=?').get(env.journalHeadHash,choice.actionHash);
      let next,receipt;
      if(record){receipt=JSON.parse(record.receipt);next=unpack(record.child);
        assert.equal(next.journalHeadHash,receipt.journalHash);assert.equal(next.stateHash,receipt.postStateHash);reused++;}
      else{
        const result=adapter.apply(env,choice);
        receipt=result.receipt;
        next=adapter.replay(env,receipt);
        assert.equal(next.stateHash,result.envelope.stateHash);assert.equal(next.journalHeadHash,result.envelope.journalHeadHash);
        assert.equal(receipt.proposalHash,choice.actionHash);assert.equal(receipt.previousJournalHash,env.journalHeadHash);
        const r=db.prepare('INSERT INTO edge(parent,action,receipt,menu,child) VALUES(?,?,?,?,?)')
          .run(env.journalHeadHash,choice.actionHash,JSON.stringify(receipt),JSON.stringify(choice.menu),pack(next));
        record={id:Number(r.lastInsertRowid)};fresh++;
      }
      const summary=adapter.describe(env,next,receipt,choice,spec);
      const depth=lane.depth+1,status=next.state.gameOver?'terminal':depth>=binding.request.depth?'horizon':'open';
      db.prepare('INSERT INTO visit VALUES(?,?,?,?)').run(lane.id,depth,record.id,JSON.stringify(summary));
      db.prepare('UPDATE lane SET depth=?,status=?,tip=? WHERE id=?').run(depth,status,pack(next),lane.id);
      db.exec('COMMIT');
      console.log('edge',record.id,'lane',lane.id,'depth',depth,'r'+next.stateRevision,summary.type,status);
    }
    const total=db.prepare('SELECT COUNT(*) n FROM edge').get().n;
    const open=db.prepare("SELECT COUNT(*) n FROM lane WHERE status='open'").get().n;
    return {edgeLimit,total,newEdges:fresh,reusedVisits:reused,elapsedMs:Date.now()-started,stop:open?'edge_budget':'portfolio_complete'};
  }finally {db.close();}
}

export function readJob(folder){
  const db=new DatabaseSync(path.join(folder,'job.sqlite'),{readOnly:true});
  try{
    db.exec('BEGIN');
    const binding=JSON.parse(db.prepare('SELECT binding FROM meta').get().binding);
    const edges=db.prepare('SELECT id,receipt,menu FROM edge ORDER BY id').all()
      .map(r=>({id:r.id,receipt:JSON.parse(r.receipt),menu:JSON.parse(r.menu)}));
    const lanes=db.prepare('SELECT id,spec,depth,status FROM lane ORDER BY id').all().map(r=>({...JSON.parse(r.spec),depth:r.depth,status:r.status,
      trace:db.prepare('SELECT step,edge,summary FROM visit WHERE lane=? ORDER BY step').all(r.id)
        .map(v=>({...JSON.parse(v.summary),step:v.step,edge:v.edge}))}));
    db.exec('COMMIT');
    return {binding,edges,lanes};
  }finally{db.close();}
}
