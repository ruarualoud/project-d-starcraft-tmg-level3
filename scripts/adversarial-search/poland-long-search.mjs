import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {folder,openQueue,pack,unpack,register,solverVersion,carryEquippedRequests} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {describe,seedDeployments,proposalsFor} from './poland-long-policy.mjs';
import {valueReport} from './poland-long-value.mjs';
import {rollKernel} from './poland-regress.mjs';
import {read} from './poland-runtime.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec as createCodec} from '../../packages/room-store/room-store-v1.mjs';

const queue=openQueue(),version=solverVersion(),cache=new Map();
function contexts(env){
  if(!cache.has(env.matchBindingHash))cache.set(env.matchBindingHash,{study:studyFor(env),cold:studyFor(env,{reuse:false})});
  return cache.get(env.matchBindingHash);
}
function insertNode(db,env,parent,depth,history,desc){
  const st=env.state;
  db.prepare('INSERT INTO node(id,parent,state,env,depth,round,scores,terminal,winner,history,step) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
    .run(env.journalHeadHash,parent,env.stateHash,pack(env),depth,st.round,JSON.stringify(st.scores),Number(!!st.gameOver),st.winner??null,
      JSON.stringify(history),desc?JSON.stringify(desc):null);
}
function openTree(job,root){
  const db=new DatabaseSync(path.join(folder,job.id+'.sqlite'));
  db.exec(`PRAGMA busy_timeout=30000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS node(id TEXT PRIMARY KEY,parent TEXT,state TEXT NOT NULL,env BLOB NOT NULL,depth INTEGER NOT NULL,
     round INTEGER NOT NULL,scores TEXT NOT NULL,terminal INTEGER NOT NULL,winner TEXT,history TEXT NOT NULL,step TEXT,owner TEXT,
     plan TEXT,count INTEGER DEFAULT 0,cursor INTEGER DEFAULT 0,complete INTEGER DEFAULT 0,gaps TEXT);
    CREATE TABLE IF NOT EXISTS edge(parent TEXT,action TEXT,outcome TEXT,child TEXT NOT NULL,weight INTEGER,total INTEGER,receipt TEXT,summary TEXT,
     PRIMARY KEY(parent,action,outcome));
    CREATE TABLE IF NOT EXISTS refusal(parent TEXT,action TEXT,reason TEXT,PRIMARY KEY(parent,action));`);
  db.exec('BEGIN IMMEDIATE');
  try{if(!db.prepare('SELECT 1 FROM node LIMIT 1').get())insertNode(db,root,null,0,[],null);
    assert.equal(db.prepare('SELECT state FROM node WHERE parent IS NULL').get().state,job.pre);db.exec('COMMIT');}
  catch(e){db.exec('ROLLBACK');db.close();throw e;}
  return db;
}
function expandOne(db,job,study,cold){
  const selected=db.prepare(`SELECT id FROM node WHERE terminal=0 AND (plan IS NULL OR cursor<count)
    ORDER BY CASE WHEN depth<=3 AND cursor<2 THEN 0 WHEN plan IS NULL THEN 1 ELSE 2 END,
     CASE WHEN depth<=3 AND cursor<2 THEN depth WHEN plan IS NULL THEN -depth ELSE cursor END, rowid LIMIT 1`).get();
  if(!selected)return 'parked';
  const row=db.prepare('SELECT * FROM node WHERE id=?').get(selected.id),env=unpack(row.env);
  const history=JSON.parse(row.history),d=study.menu(env);
  let plan=row.plan?JSON.parse(row.plan):null;
  if(!plan){
    const sample=row.depth===0?{proposals:[JSON.parse(job.proposal)],complete:true,gaps:[]}:
      proposalsFor(study,env,d,history,row.depth<=4);
    plan=sample.proposals;
    db.prepare('UPDATE node SET owner=?,plan=?,count=?,complete=?,gaps=? WHERE id=?')
      .run(d.side,JSON.stringify(plan),plan.length,Number(sample.complete),JSON.stringify(sample.gaps),row.id);
    if(!plan.length)return 'frontier';
  }
  const proposal=plan[row.cursor];
  const check=study.engine.preview({envelope:env,seatAuthority:study.auth[d.side],proposal});
  if(!check.ok){
    if(row.depth===0||!['PROPOSAL_INVALID','PARAMETER_INVALID','PARAMETER_DOMAIN_VIOLATION'].includes(check.error?.code??check.reason))
      throw Error(JSON.stringify(check.error??check.reason));
    db.prepare('INSERT OR IGNORE INTO refusal VALUES(?,?,?)').run(row.id,hash(proposal),JSON.stringify(check.error??check.reason));
    db.prepare('UPDATE node SET cursor=cursor+1 WHERE id=?').run(row.id);return 'refusal';
  }
  const canonical=check.preview.core.proposal,action=check.preview.core.proposalHash;
  assert.equal(hash(canonical),action);
  if(db.prepare('SELECT 1 FROM edge WHERE parent=? AND action=?').get(row.id,action)){
    db.prepare('UPDATE node SET cursor=cursor+1 WHERE id=?').run(row.id);return 'equivalent_proposal';
  }
  const next=study.commit(env,d,canonical,'full-match-'+hash([env.journalHeadHash,canonical]));
  const r=next.receipt,replay=cold.engine.replay({initialEnvelope:env,journal:[r]});
  assert(replay.ok,JSON.stringify(replay.error));assert.equal(r.previousJournalHash,env.journalHeadHash);
  assert.equal(replay.envelope.stateHash,next.envelope.stateHash);assert.equal(replay.envelope.journalHeadHash,r.journalHash);
  assert.equal(r.proposalHash,action);assert.equal(r.preStateHash,row.state);assert.equal(r.applyingSeatKey,d.side);
  const summary=describe(d,canonical),k=rollKernel(r),o=k.outcomes[0];
  assert(k.total>0);assert(k.outcomes.length<=1);
  const h={side:d.side,round:env.state.round,type:summary.kind,actor:summary.unit,
    why:summary.kind,events:r.events.map(e=>({type:e.type}))};
  // The rollout policy reads only the current round's past actions, never a future result.
  const childHistory=next.envelope.state.round===env.state.round?[...history,h]:[];
  insertNode(db,replay.envelope,row.id,row.depth+1,childHistory,summary);
  db.prepare('INSERT INTO edge VALUES(?,?,?,?,?,?,?,?)').run(row.id,action,o?.id??'unknown',r.journalHash,o?.weight??0,k.total,JSON.stringify(r),JSON.stringify(summary));
  db.prepare('UPDATE node SET cursor=cursor+1 WHERE id=?').run(row.id);
  return 'edge';
}
function advance(job,limit){
  const root=unpack(queue.prepare('SELECT envelope FROM root WHERE id=?').get(job.root).envelope);
  assert.equal(hash([root.matchBindingHash,root.stateHash,root.journalHeadHash]),job.root);
  assert.equal(hash(JSON.parse(job.proposal)),job.action);
  const {study,cold}=contexts(root),db=openTree(job,root);
  try{
    let stop='running';
    for(let i=0;i<limit;i++){
      db.exec('BEGIN IMMEDIATE');
      try{stop=expandOne(db,job,study,cold);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
      if(stop==='parked')break;
    }
    const report=valueReport(db,root.journalHeadHash,JSON.parse(job.description));
    const status=stop==='parked'?'needs_coverage':'running';
    queue.prepare('UPDATE job SET status=?,report=?,updated=? WHERE id=?').run(status,JSON.stringify(report),Date.now(),job.id);
    console.log(job.id.slice(0,10),status,report.edges,'edges; depth',report.maxDepth,'round',report.roundReached,'terminals',report.terminalCount,report.interval.join('..'));
  }finally{db.close();}
}

function seed(){
  const id='poland-r1-study-2',roomDir=path.join(folder,'../player-room');
  const store=new DatabaseSync(path.join(roomDir,id+'.sqlite'),{readOnly:true});
  try{
    const codec=createCodec({key:fs.readFileSync(path.join(roomDir,'room.private-key')),keyId:'poland-player-local',trustLevel:'development_fixture'});
    const envelope=codec.decode(store.prepare('SELECT initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(id).initial_envelope_cipher,'room:'+id+':initial-envelope');
    const official=read('deployment-key.json');
    assert.equal(envelope.stateHash,official.env.stateHash);assert.equal(envelope.roomId,id);
    const ctx=contexts(envelope).study,d=ctx.menu(envelope);assert.equal(d.side,official.side);
    for(const p of seedDeployments(ctx,envelope,d)){
      const preview=ctx.engine.preview({envelope,seatAuthority:ctx.auth[d.side],proposal:p});assert(preview.ok,JSON.stringify(preview.error));
      const canonical=preview.preview.core.proposal,desc=describe(d,canonical);assert.equal(desc.hash,preview.preview.core.proposalHash);
      console.log('registered',register(queue,envelope,canonical,desc).slice(0,10),desc.unit,desc.point);
    }
  }finally{store.close();}
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const mode=process.argv[2];
  if(mode==='--seed')seed();
  else if(mode==='--work'||mode==='--batch'){
    const limit=Number(process.argv[3]??1);assert(Number.isSafeInteger(limit)&&limit>0&&limit<=64);
    if(process.argv.includes('--equipped'))console.log('Equipped requests carried forward',carryEquippedRequests(queue));
    do{
      const scope=process.argv.includes('--equipped')?'poland-r1-equipped-*':null;
      const job=queue.prepare("SELECT * FROM job WHERE version=? AND (? IS NULL OR room GLOB ?) AND status IN ('queued','running') ORDER BY updated,id LIMIT 1").get(version,scope,scope);
      if(!job){if(mode==='--work'){await delay(3000);continue;}break;}
      try{advance(job,limit);}
      catch(error){queue.prepare("UPDATE job SET status='error',updated=? WHERE id=?").run(Date.now(),job.id);console.error(job.id,error.stack);if(mode==='--batch')throw error;}
    }while(mode==='--work');
  }else throw Error('Specify --seed, --work [batch size], or --batch [batch size]');
}
