import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {inflateSync} from 'node:zlib';
import {frame,read} from './poland-runtime.mjs';
import {runBudget,readJob,digest} from './fixed-budget-job.mjs';
import {jobFolder} from './poland-budget.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const ids=process.argv.slice(2);assert.ok(ids.length);
const base=read('match.public.json'),dice=JSON.parse(fs.readFileSync(new URL('chance-57.public.json',directory)));
assert.equal(base.steps,240);assert.equal(base.finalHash,read('replay.public.json').finalHash);
assert.equal(dice.covered+dice.remaining,dice.total);
assert.equal(new Set(dice.values.map(v=>v.dice.join(','))).size,dice.covered);
assert.equal(dice.signedBaselineEvents,read('steps/58.json').receipt.eventsHash);
assert.ok(new Set(dice.values.map(v=>v.failedHits)).size>1);
const app=new URL('../../apps/starcraft-tmg-battle-lab/',import.meta.url);
await import(new URL('search-replay-data.js',app));await import(new URL('search-replay-media.js',app));
await import(new URL('search-budget-data.js',app));
assert.equal(globalThis.fixedBudgetResults.opening,base.initialHash);
const media=globalThis.fixedBattleMedia;
assert.equal(Object.keys(media.units).length,11);assert.equal(Object.keys(media.pieces).length,19);
for(const [unit,m] of Object.entries(media.units))for(const kind of ['identity','active']){
  const f=m[kind];
  const bytes=fs.readFileSync(new URL(f,app));
  assert.equal(path.basename(f).split('.')[0],digest(bytes));assert.equal(bytes.toString('ascii',8,12),'WEBP');
  const proof=media.provenance[unit][kind];
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),proof.gitBlob);
}
const fraction=x=>x.split('/').map(BigInt);
function le(x,y){const [a,b]=fraction(x),[c,d]=fraction(y);return a*d<=b*c;}
const summaries=[];
for(const id of ids){
  const dir=jobFolder(id),job=readJob(dir),report=JSON.parse(fs.readFileSync(path.join(dir,'report.public.json')));
  const shown=globalThis.fixedBudgetResults.reports.find(r=>r.id===id);
  assert.deepEqual(shown,report);
  assert.deepEqual(job.binding,report.binding);assert.equal(report.trainingTruth,false);
  assert.equal(report.coverage.receipts,job.edges.length+report.probes.length);
  assert.equal(report.coverage.challengeReceipts,report.probes.length);
  assert.ok(report.probes.length>0,'Expected at least one independently checked additional response');
  assert.deepEqual(report.positions[job.binding.root].interval,report.after.player1.interval);
  const refs=JSON.parse(fs.readFileSync(path.join(dir,'candidate-refs.json')));
  assert.equal(refs.length,report.coverage.receipts);
  assert.ok(refs.every(r=>r.reviewStatus==='raw'&&r.trainingTruth===false&&!('rolls' in r)&&!('winner' in r)));
  const cfg={folder:dir,binding:job.binding,root:{},lanes:[],edgeLimit:job.edges.length,adapter:{choose(){throw Error('Visited a new state at exhausted budget');}}};
  const repeat=runBudget(cfg);assert.equal(repeat.newEdges,0);
  assert.throws(()=>runBudget({...cfg,binding:{...job.binding,root:'mismatch'}}),/Job binding changed/);
  assert.equal(readJob(dir).edges.length,job.edges.length);
  const db=new DatabaseSync(path.join(dir,'job.sqlite'),{readOnly:true});
  const rendered=new Map();
  try{
    for(const r of db.prepare('SELECT id,child FROM edge ORDER BY id').iterate()){
      const child=JSON.parse(inflateSync(r.child)),rec=job.edges.find(e=>e.id===r.id).receipt;
      assert.equal(hash(child.state),rec.postStateHash);assert.equal(child.journalHeadHash,rec.journalHash);
      rendered.set(r.id,frame(child));
    }
  }finally{db.close();}
  for(const lane of job.lanes)for(const s of lane.trace){
    const expected=rendered.get(s.edge);
    for(const p of s.change.pieces)assert.deepEqual(p,JSON.parse(JSON.stringify(expected.pieces.find(x=>x.id===p.id))));
    assert.deepEqual(s.score,expected.scores);assert.equal(s.terminal,expected.terminal);
    if(s.terminal){
      const win=s.winner==='player1'?'1/1':'0/1';
      assert.deepEqual(report.positions[s.hash]?.interval,[win,win]);
    }
  }
  if(job.binding.request.rootRevision===198){
    assert.equal(job.lanes.length,4);
    assert.ok(job.lanes.every(l=>l.status==='terminal'),'An alternative fifth-round continuation is unfinished');
    for(const lane of job.lanes){
      const shooters=new Set(lane.trace.filter(s=>s.why==='attack-marker-contender'&&s.target).map(s=>s.side));
      assert.equal(shooters.size,2,'Expected both seats to engage');
      const shownLane=report.lanes.find(l=>l.id===lane.id);
      for(const s of shownLane.trace){
        const native=job.edges.find(e=>e.id===s.edge).receipt;
        if(native.proposal.parameters?.casualtySelectionHash)assert.equal(s.type,'choose_defender_casualties');
      }
    }
  }
  for(const side of ['player1','player2']){
    const b=report.before[side].interval,a=report.after[side].interval;
    assert.ok(le(b[0],a[0])&&le(a[0],a[1])&&le(a[1],b[1]),'Nonconservative interval '+side);
  }
  if(job.binding.request.rootRevision===0){
    const old=JSON.parse(fs.readFileSync(path.join(dir,'checkpoint-4.public.json')));
    assert.deepEqual(old.hashes,job.edges.slice(0,4).map(e=>e.receipt.journalHash));
    const resume=report.rounds.find(r=>r.edgeLimit===32);assert.ok(resume&&resume.newEdges===28&&resume.total===32);
    const sample=shape=>job.lanes.find(l=>l.marker===2&&l.formation===shape&&l.response==='contest').trace.find(s=>s.type==='deploy');
    const x=sample('screen'),y=sample('wedge');
    assert.equal(x.actor,y.actor);assert.deepEqual(x.point,y.point);assert.notEqual(x.hash,y.hash);
    const models=s=>s.change.pieces.find(p=>p.id===s.actor).models;
    assert.ok(models(x).length>=3);assert.notDeepEqual(models(x).map(m=>m.y),models(y).map(m=>m.y));
  }
  summaries.push({id,root:job.binding.root,request:job.binding.request,coverage:report.coverage,
    after:Object.fromEntries(Object.entries(report.after).map(([k,v])=>[k,v.interval])),noOpNewEdges:repeat.newEdges,
    terminal:job.lanes.filter(l=>l.status==='terminal').map(l=>({lane:l.id,scores:l.trace.at(-1).score,winner:l.trace.at(-1).winner}))});
}
writeJson(new URL('verification.public.json',directory),{schema:'fixed-budget-verification/v1',opening:base.initialHash,matchFinal:base.finalHash,
  jobs:summaries,portraits:Object.keys(media.units).length,mediaCommit:media.commit,mediaFilesChecked:2*Object.keys(media.units).length,
  formationComparison:true,diceCoverage:[dice.covered,dice.total],
  modelCalls:0,trainingTruth:false});
console.log(JSON.stringify(summaries.map(j=>({id:j.id,coverage:j.coverage,terminal:j.terminal}))));
