import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {folder,openQueue,unpack,solverVersion} from './poland-long-jobs.mjs';
import {studyFor} from './poland-bound-study.mjs';
import {verifyTreeProposal,saveTreeTransition} from './poland-tree-transition.mjs';
import {valueReport} from './poland-long-value.mjs';
import {replyPosition,nearbyPosition} from './poland-nearby-positions.mjs';
import {requestContinuation,searchReceipt} from './poland-search-receipt.mjs';
import {entryCandidates,preflightEntry} from './poland-entry-candidates.mjs';
import {directory,writeJson} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const direct=!!process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href;
const queue=direct?openQueue():null,version=solverVersion();
const filename=id=>path.join(folder,id+'.sqlite');
const sources=new Map();
function contexts(env){
  if(!sources.has(env.matchBindingHash))sources.set(env.matchBindingHash,{study:studyFor(env),cold:studyFor(env,{reuse:false})});
  return sources.get(env.matchBindingHash);
}
const isBusy=error=>[5,6].includes(error.errcode&255);

function nextCandidate(){
  const jobs=queue.prepare("SELECT id,room,description FROM job WHERE version=? AND room GLOB 'poland-r1-equipped-*' AND status IN ('running','needs_coverage')").all(version);
  const available=[];
  for(const job of jobs){
    if(!fs.existsSync(filename(job.id)))continue;
    const db=new DatabaseSync(filename(job.id),{readOnly:true});
    try{
      db.exec('PRAGMA busy_timeout=1500');
      const tracked=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='spatial_sample'").get();
      const next=tracked?'(SELECT coalesce(max(s.ordinal),0)+1 FROM spatial_sample s WHERE s.parent=e.parent AND s.base=e.action)':'1';
      const options=db.prepare(`SELECT e.parent,e.action,n.depth,e.child,${next} AS ordinal FROM edge e JOIN node n ON n.id=e.parent
        WHERE n.owner<>? AND n.complete=0 AND json_extract(e.summary,'$.kind') IN ('deploy','move','run')
        AND json_extract(e.summary,'$.sample') IS NULL ORDER BY ordinal,n.depth,e.rowid LIMIT 1`).get(JSON.parse(job.description).side);
      if(!options)continue;
      // Let the ordinary search deepen in parallel. Work per seed grows with
      // the number of native positions, including continuations of new replies.
      const {size}=db.prepare('SELECT count(*) AS size FROM node').get();
      if(options.ordinal<=2+Math.floor(Math.sqrt(size)))available.push({...options,job});
    }catch(error){
      if(!isBusy(error))throw error;
    }finally{db.close();}
  }
  available.sort((a,b)=>a.ordinal-b.ordinal||Number(b.job.room==='poland-r1-equipped-study')-Number(a.job.room==='poland-r1-equipped-study')||
    a.depth-b.depth||a.job.id.localeCompare(b.job.id));
  return available[0];
}

function evaluate(db,seed){
  const row=db.prepare('SELECT * FROM node WHERE id=?').get(seed.parent),env=unpack(row.env);
  const {receipt}=db.prepare('SELECT receipt FROM edge WHERE parent=? AND action=? AND child=?').get(seed.parent,seed.action,seed.child);
  const original=JSON.parse(receipt),{study,cold}=contexts(env),decision=study.menu(env);
  assert.equal(env.journalHeadHash,seed.parent);assert.equal(original.preStateHash,env.stateHash);
  assert.equal(original.applyingSeatKey,decision.side);assert.equal(row.owner,decision.side);
  assert.equal(original.proposalHash,seed.action);assert.equal(hash(original.proposal),seed.action);
  const domain=decision.space.parameterDomains.find(d=>d.domainId===original.proposal.domainId);
  assert(domain,'Original spatial domain missing');
  const proposal=replyPosition(original.proposal,domain,seed.ordinal);
  assert(proposal,'Expected positioned proposal');
  return verifyProposal(db,seed,row,env,study,cold,decision,proposal,{sample:{base:seed.action,ordinal:seed.ordinal}});
}
function verifyProposal(db,seed,row,env,study,cold,decision,proposal,provenance){
  assert.equal(row.id,seed.parent);
  const result=verifyTreeProposal(db,row,env,study,cold,decision,proposal,provenance);
  if(result.status==='verified'){
    assert.equal(result.total,1);
    assert.equal(result.weight,1,'Spatial action must be deterministic');
  }
  return result;
}

function save(db,seed,result){
  db.exec('BEGIN IMMEDIATE');
  try{
    db.exec(`CREATE TABLE IF NOT EXISTS spatial_sample(parent TEXT,base TEXT,ordinal INTEGER,status TEXT,action TEXT,child TEXT,reason TEXT,
      PRIMARY KEY(parent,base,ordinal))`);
    if(!db.prepare('SELECT 1 FROM spatial_sample WHERE parent=? AND base=? AND ordinal=?').get(seed.parent,seed.action,seed.ordinal)){
      const existing=db.prepare('SELECT child FROM edge WHERE parent=? AND action=?').get(seed.parent,result.action);
      const child=existing?.child??result.child??null,status=existing?'existing':result.status;
      if(status==='verified')assert.equal(saveTreeTransition(db,seed.parent,seed.depth,result),child);
      db.prepare('INSERT INTO spatial_sample VALUES(?,?,?,?,?,?,?)').run(seed.parent,seed.action,seed.ordinal,status,result.action,child,JSON.stringify(result.reason??null));
    }
    db.exec('COMMIT');
  }catch(error){if(db.isTransaction)db.exec('ROLLBACK');throw error;}
}

async function persist(db,seed,result,registry=queue){
    for(;;)try{save(db,seed,result);break;}catch(error){if(!isBusy(error))throw error;await delay(1000);}
    db.exec('BEGIN');
    let report;
    try{
      const root=db.prepare('SELECT id FROM node WHERE parent IS NULL').get();
      report=valueReport(db,root.id,JSON.parse(seed.job.description));
    }finally{db.exec('COMMIT');}
    registry.prepare(`UPDATE job SET report=?,status=CASE WHEN status='needs_coverage' THEN 'queued' ELSE status END
      WHERE id=? AND coalesce(json_extract(report,'$.edges'),0)<=?`).run(JSON.stringify(report),seed.job.id,report.edges);
    console.log(seed.job.id,seed.parent,seed.ordinal,result.status,result.summary?.unit,result.summary?.point,result.child??'');
}
async function widen(seed){
  const db=new DatabaseSync(filename(seed.job.id));
  try{
    db.exec('PRAGMA busy_timeout=2000');
    await persist(db,seed,evaluate(db,seed));
  }finally{db.close();}
}

export async function coverUnits(id,parent,queueReplies=false,registry=queue){
  assert([id,parent].every(s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)));
  const job=registry.prepare("SELECT id,room,description FROM job WHERE id=? AND version=? AND room GLOB 'poland-r1-equipped-*'").get(id,version);
  assert(job&&fs.existsSync(filename(id)));
  const db=new DatabaseSync(filename(id));
  try{
    db.exec('PRAGMA busy_timeout=2000');
    const row=db.prepare('SELECT * FROM node WHERE id=? AND complete=0 AND depth>0').get(parent);
    assert(row);const env=unpack(row.env),{study,cold}=contexts(env),decision=study.menu(env);
    assert.equal(env.journalHeadHash,parent);assert.equal(env.stateHash,row.state);
    if(row.owner!==null)assert.equal(row.owner,decision.side);
    assert.notEqual(decision.side,JSON.parse(job.description).side);
    const known=db.prepare("SELECT child,summary FROM edge WHERE parent=? AND json_extract(summary,'$.kind')='deploy' AND json_extract(summary,'$.unit')=? ORDER BY rowid LIMIT 1");
    const domains=decision.space.parameterDomains.filter(d=>d.actionType==='deploy');assert(domains.length);
    const units=[],out=new URL('deployment-to-outcome/units-'+id+'-'+parent+'.public.json',directory);
    for(const domain of domains){
      const unit=domain.pieceId,seed={job,parent,depth:row.depth,action:hash(['deployment-domain',parent,domain.domainId]),ordinal:0};
      if(!known.get(parent,unit))for(const proposal of entryCandidates(domain,{varyEntryFormation:queueReplies})){
        seed.ordinal++;
        if(!preflightEntry(study,env,domain,proposal))continue;
        const result=verifyProposal(db,seed,row,env,study,cold,decision,proposal,{entryDomain:domain.domainId});
        await persist(db,seed,result,registry);
        if(result.status!=='rejected')break;
      }
      const found=known.get(parent,unit);
      if(queueReplies&&found)assert(requestContinuation(registry,id,found.child));
      units.push({unit,domain:domain.domainId,attempts:seed.ordinal,receipt:found?.child??null,point:found?JSON.parse(found.summary).point:null});
      writeJson(out,{job:id,parent,source:row.state,side:decision.side,conditionalOn:JSON.parse(job.description),offered:domains.length,units,trainingTruth:false});
    }
  }finally{db.close();}
}
async function mirrorOpeningReplies(targets) {
  const anchors=targets.map(key=>{
    const [id,parent]=key.split('/');
    const job=queue.prepare('SELECT id,root,description,room FROM job WHERE id=? AND version=?').get(id,version);
    const handoff=JSON.parse(fs.readFileSync(new URL('equipped-match/opening-handoff-'+id+'.public.json',directory)));
    assert.equal(handoff.job,id);assert.equal(handoff.finish,parent);assert.equal(handoff.version,version);
    return {job,parent,handoff};
  });
  assert(anchors.length>=2&&new Set(anchors.map(a=>a.job.root)).size===1);
  const samples=new Map();
  for(const {job,parent,handoff} of anchors){
    const db=new DatabaseSync(filename(job.id),{readOnly:true});
    try{
      const edges=db.prepare("SELECT child FROM edge WHERE parent=? AND json_extract(summary,'$.kind')='deploy' ORDER BY rowid").all(parent);
      for(const {child} of edges){
        const r=searchReceipt(folder,job.id,child);assert.equal(r.preStateHash,handoff.opponentState);
        assert.equal(r.legalSpaceHash,handoff.opponentMenu);assert.equal(r.previousJournalHash,parent);
        const unit=r.action.pieceId,parameters=r.proposal.parameters;
        samples.set(hash([unit,parameters]),{unit,parameters});
      }
    }finally{db.close();}
  }
  for(const {job,parent,handoff} of anchors){
    const db=new DatabaseSync(filename(job.id));db.exec('PRAGMA busy_timeout=12000');
    try{
      const row=db.prepare('SELECT * FROM node WHERE id=?').get(parent),env=unpack(row.env);
      const {study,cold}=contexts(env),decision=study.menu(env);
      assert.equal(decision.space.legalSpaceHash,handoff.opponentMenu);assert.equal(env.stateHash,handoff.opponentState);
      for(const {unit,parameters} of samples.values()){
        const d=decision.space.parameterDomains.find(x=>x.actionType==='deploy'&&x.pieceId===unit);
        if(!d)continue;
        const proposal={kind:'parameterized',domainId:d.domainId,parameters};
        const seed={job,parent,depth:row.depth,action:hash(['same-opponent-deployment',parent,unit,parameters]),ordinal:1};
        const result=verifyProposal(db,seed,row,env,study,cold,decision,proposal,{comparison:'same-opponent-deployment'});
        await persist(db,seed,result);
        if(result.status==='rejected')continue;
        const child=db.prepare('SELECT child FROM edge WHERE parent=? AND action=?').get(parent,result.action).child;
        const original=searchReceipt(folder,job.id,child);assert.deepEqual(original.proposal.parameters,parameters);
        assert(requestContinuation(queue,job.id,child));
      }
    }finally{db.close();}
  }
}

// Compare a different entry point and a changed formation at the same entry.
// These are additional legal proposals in the original opponent decision.
async function compareUnitPositions(id,parent,unit){
  assert([id,parent].every(s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)));
  const job=queue.prepare("SELECT id,description FROM job WHERE id=? AND version=? AND room GLOB 'poland-r1-equipped-*'").get(id,version);
  assert(job);
  const db=new DatabaseSync(filename(id));
  try{
    db.exec('PRAGMA busy_timeout=12000');
    const row=db.prepare('SELECT * FROM node WHERE id=?').get(parent);
    assert(row&&row.depth>0&&row.owner!==JSON.parse(job.description).side);
    const entry=db.prepare("SELECT child FROM edge WHERE parent=? AND json_extract(summary,'$.unit')=? AND json_extract(summary,'$.kind')='deploy' ORDER BY rowid LIMIT 1").get(parent,unit);
    assert(entry,'First verify a deployment of the selected unit');
    const base=searchReceipt(folder,id,entry.child);assert(base);
    const env=unpack(row.env),{study,cold}=contexts(env),decision=study.menu(env);
    assert.equal(base.legalSpaceHash,decision.space.legalSpaceHash);assert.equal(base.applyingSeatKey,decision.side);
    const domain=decision.space.parameterDomains.find(d=>d.domainId===base.proposal.domainId);assert.equal(domain?.pieceId,unit);
    const lead=proposal=>proposal.parameters.path.at(-1);
    const distance=proposal=>Math.hypot(lead(proposal).xMilliInches-lead(base.proposal).xMilliInches,
      lead(proposal).yMilliInches-lead(base.proposal).yMilliInches);
    const positions=[...entryCandidates(domain)].filter(p=>distance(p)>0).sort((a,b)=>distance(b)-distance(a));
    const formations=Array.from({length:32},(_,i)=>nearbyPosition(base.proposal,i+1))
      .filter(p=>p&&distance(p)===0&&hash(p.parameters.placements)!==hash(base.proposal.parameters.placements));
    const resultFile=new URL('deployment-to-outcome/positions-'+hash([id,parent,domain.domainId])+'.public.json',directory);
    const variants=[];
    for(const [type,candidates] of [['position',positions],['formation',formations]]){
      const seed={job,parent,depth:row.depth,action:hash(['deployment-comparison',parent,base.proposalHash,type]),ordinal:0};
      for(const proposal of candidates){
        seed.ordinal++;if(!preflightEntry(study,env,domain,proposal))continue;
        const result=verifyProposal(db,seed,row,env,study,cold,decision,proposal,{comparison:type,base:base.proposalHash});
        if(result.status==='rejected')continue;
        await persist(db,seed,result);
        const child=db.prepare('SELECT child FROM edge WHERE parent=? AND action=?').get(parent,result.action);
        const signed=searchReceipt(folder,id,child.child);
        assert.equal(signed.previousJournalHash,parent);assert.equal(signed.preStateHash,base.preStateHash);
        assert.equal(signed.legalSpaceHash,base.legalSpaceHash);assert.equal(signed.action.pieceId,unit);
        assert.equal(signed.applyingSeatKey,base.applyingSeatKey);assert.notEqual(signed.proposalHash,base.proposalHash);
        if(type==='formation'){
          assert.deepEqual(lead(signed.proposal),lead(base.proposal));
          assert.notDeepEqual(signed.proposal.parameters.placements,base.proposal.parameters.placements);
        }else assert(distance(signed.proposal)>0);
        assert(requestContinuation(queue,id,child.child));
        variants.push({type,receipt:child.child,action:signed.proposalHash,lead:lead(signed.proposal),
          placements:signed.proposal.parameters.placements});
        break;
      }
      writeJson(resultFile,{job:id,parent,source:env.stateHash,side:row.owner,unit,domain:domain.domainId,
        legalSpace:base.legalSpaceHash,original:{receipt:base.journalHash,action:base.proposalHash,lead:lead(base.proposal),
        placements:base.proposal.parameters.placements},variants,trainingTruth:false});
    }
  }finally{db.close();}
}

if(direct){
const [mode,argument,parent,unit]=process.argv.slice(2),limit=Number(argument??1);
try{
  if(mode==='--unit-positions')await compareUnitPositions(argument,parent,unit);
  else if(mode==='--units')await coverUnits(argument,parent);
  else if(mode==='--units-batch'||mode==='--matched-batch'){
    const targets=process.argv.slice(3);
    assert(targets.length&&targets.every(t=>/^[a-f0-9]{64}\/[a-f0-9]{64}$/.test(t)));
    const unique=[...new Set(targets)];
    for(const target of unique){
      const [job,at]=target.split('/');await coverUnits(job,at,true);
    }
    if(mode==='--matched-batch')await mirrorOpeningReplies(unique);
  }
  else{
   assert(['--batch','--follow'].includes(mode)&&Number.isSafeInteger(limit)&&limit>0);
   for(let n=0;mode==='--follow'||n<limit;){
    try{
      const seed=nextCandidate();
      if(seed){await widen(seed);n++;}
      else if(mode==='--follow')await delay(15000);
      else break;
    }catch(error){
      if(!isBusy(error)||mode!=='--follow')throw error;
      await delay(1000);
    }
   }
  }
}finally{queue.close();}
}
