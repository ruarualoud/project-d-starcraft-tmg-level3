import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {inflateSync} from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import {context,read} from './poland-runtime.mjs';
import {baselineRoot} from './poland-budget-root.mjs';
import {jobFolder} from './poland-budget.mjs';
import {select,fixedParams} from './poland-policy.mjs';
import {enumerateParameters} from './adapter.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const [id,limitArg]=process.argv.slice(2),limit=Number(limitArg);
assert.ok(Number.isSafeInteger(limit)&&limit>=0);
const folder=jobFolder(id),report=JSON.parse(fs.readFileSync(path.join(folder,'report.public.json')));
const {binding,priority}=report,ctx=context(),cold=context({reuse:false});
const db=new DatabaseSync(path.join(folder,'challenges.sqlite')),main=new DatabaseSync(path.join(folder,'job.sqlite'),{readOnly:true});
function* proposals(env,decision){
  for(const f of decision.space.finiteActions)yield [{kind:'finite',actionKey:f.actionKey},f.action];
  for(const d of decision.space.parameterDomains){
    let values=enumerateParameters(d.parameterSchema).values;
    if(d.actionType==='ranged_attack'&&d.constraints?.targetPlans?.length)
      values=[...values,...d.constraints.targetPlans.map(t=>({targetUnitId:t.targetUnitId,...(d.attackMode?{attackMode:d.attackMode}:{})}))];
    const fixed=fixedParams(d.parameterSchema);if(fixed)values=[...values,fixed];
    for(const parameters of values.slice(0,12))yield [{kind:'parameterized',domainId:d.domainId,parameters},d];
  }
  const other=select(ctx,env,decision,[]);
  const item=other.kind==='finite'?decision.space.finiteActions.find(f=>f.actionKey===other.actionKey).action:
    decision.space.parameterDomains.find(d=>d.domainId===other.domainId);
  yield [other,item];
}
try{
  db.exec(`PRAGMA busy_timeout=120000; CREATE TABLE IF NOT EXISTS meta(binding TEXT PRIMARY KEY, version TEXT);
    CREATE TABLE IF NOT EXISTS probe(id INTEGER PRIMARY KEY, state TEXT, action TEXT, receipt TEXT, summary TEXT,UNIQUE(state,action));`);
  const version=hash(fs.readFileSync(new URL(import.meta.url),'utf8'));
  db.exec('BEGIN IMMEDIATE');
  const key=JSON.stringify(binding);assert.equal(main.prepare('SELECT binding FROM meta').get().binding,key);
  db.prepare('INSERT OR IGNORE INTO meta VALUES(?,?)').run(key,version);
  assert.deepEqual({...db.prepare('SELECT binding,version FROM meta').get()},{binding:key,version});
  db.exec('COMMIT');
  const known=new Map();
  function remember(r){if(!known.has(r.preStateHash))known.set(r.preStateHash,new Set());known.get(r.preStateHash).add(r.proposalHash);}
  for(const r of main.prepare('SELECT receipt FROM edge').all())remember(JSON.parse(r.receipt));
  for(const r of db.prepare('SELECT receipt FROM probe').all())remember(JSON.parse(r.receipt));
  for(let i=binding.request.rootRevision+1;i<=Math.min(240,binding.request.rootRevision+binding.request.depth);i++)remember(read('steps/'+i+'.json').receipt);
  for(const mode of ['deployment','attack','late'])for(const r of read(mode+'-branch-journal.json'))remember(r);
  for(const p of priority){
    if(db.prepare('SELECT count(*) n FROM probe').get().n>=limit)break;
    const cached=main.prepare("SELECT child FROM edge WHERE json_extract(receipt,'$.journalHash')=? LIMIT 1").get(p.parentJournal);
    const env=cached?JSON.parse(inflateSync(cached.child)):baselineRoot(ctx,binding.request.rootRevision);
    assert.equal(env.stateHash,p.state);assert.equal(env.journalHeadHash,p.parentJournal);
    const d=ctx.menu(env),seen=known.get(p.state)??new Set();
    for(const [proposal,item] of proposals(env,d)){
      let canonical=proposal;
      if(proposal.kind==='parameterized'){
        let actual;
        try{actual=ctx.runtime.instantiate(env.state,item,proposal.parameters,{matchBinding:env.matchBinding});}
        catch{continue;}
        canonical={...proposal,parameters:actual.canonicalParameters};
      }
      const action=hash(canonical);
      if(seen.has(action))continue;
      db.exec('BEGIN IMMEDIATE');
      if(db.prepare('SELECT count(*) n FROM probe').get().n>=limit){db.exec('COMMIT');break;}
      if(db.prepare('SELECT id FROM probe WHERE state=? AND action=?').get(p.state,action)){db.exec('COMMIT');continue;}
      const result=ctx.commit(env,d,proposal,'challenge-'+p.state+'-'+action);
      const r=result.receipt;assert.equal(r.proposalHash,action);
      const checked=cold.engine.replay({initialEnvelope:env,journal:[r]});
      assert.ok(checked.ok,JSON.stringify(checked.error));assert.equal(checked.envelope.stateHash,r.postStateHash);
      const next=checked.envelope.state;
      const summary={from:p.state,rev:p.rev,hash:r.postStateHash,side:d.side,type:item.actionType,actor:r.action.pieceId??null,
        first:r.action.chosenFirstActorSideKey??null,target:proposal.parameters?.targetUnitId??null,
        potential:p.potential,rolls:r.chanceReveal?.reveals.map(x=>x.outcome)??[],terminal:next.gameOver,winner:next.winner??null};
      db.prepare('INSERT INTO probe(state,action,receipt,summary) VALUES(?,?,?,?)').run(p.state,action,JSON.stringify(r),JSON.stringify(summary));
      db.exec('COMMIT');remember(r);console.log('challenge',p.rev,d.side,item.actionType,p.potential);break;
    }
  }
  console.log('verified challenges',db.prepare('SELECT count(*) n FROM probe').get().n,'budget',limit);
}finally{main.close();db.close();}
