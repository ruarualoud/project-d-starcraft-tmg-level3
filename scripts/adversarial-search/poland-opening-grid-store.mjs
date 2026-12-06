import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';
import {folder,solverVersion} from './poland-long-jobs.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const file=fileURLToPath(new URL('deployment-to-outcome/opening-grid.sqlite',directory));
export function openGrid() {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=15000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS lane(id TEXT PRIMARY KEY, version TEXT, source TEXT, binding TEXT, parent TEXT,
      study TEXT, unit TEXT, entry TEXT, base TEXT, shape TEXT, window TEXT);
    CREATE TABLE IF NOT EXISTS probe(lane TEXT, ordinal INTEGER, along INTEGER, depth INTEGER, action TEXT,
      job TEXT, journal TEXT, reason TEXT, PRIMARY KEY(lane,ordinal));
    CREATE TABLE IF NOT EXISTS witness(journal TEXT PRIMARY KEY,receipt TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS grid_job ON probe(job);
    CREATE TABLE IF NOT EXISTS boundary(lane TEXT PRIMARY KEY,proof TEXT NOT NULL,checks TEXT NOT NULL,nextIndex INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS handoff_request(job TEXT PRIMARY KEY,version TEXT NOT NULL,status TEXT NOT NULL,error TEXT,updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS request(job TEXT PRIMARY KEY,version TEXT NOT NULL,wanted INTEGER NOT NULL,status TEXT NOT NULL,error TEXT,updated INTEGER NOT NULL);`);
  return db;
}

export function verifyGridReceipt(r,source) {
  const {journalHash,refereeSignature,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));
  assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(r.matchBindingHash,source.binding); assert.equal(r.previousJournalHash,source.parent);
  assert.equal(r.preStateHash,source.source); assert.equal(hash(r.proposal),r.proposalHash);
  assert.equal(r.action.actionType,'deploy'); assert.equal(r.action.pieceId,source.unit);
  assert.equal(r.proposal.parameters.entrySegmentId,source.entry);
  assert(!r.chanceReveal && !r.manualAdjudication);
}
export function gridReceipt(id) {
  if (!/^[a-f0-9]{64}$/.test(id)||!fs.existsSync(file)) return null;
  const db=new DatabaseSync(file,{readOnly:true});
  try {
    const row=db.prepare(`SELECT w.receipt,l.binding,l.parent,l.source,l.unit,l.entry,p.action,p.along
      FROM witness w JOIN probe p ON p.journal=w.journal JOIN lane l ON l.id=p.lane WHERE w.journal=? LIMIT 1`).get(id);
    if (!row) return null;
    const r=JSON.parse(row.receipt); verifyGridReceipt(r,row);
    assert.equal(r.journalHash,id); assert.equal(r.proposalHash,row.action);
    assert.equal(r.proposal.parameters.entryAlongEdgeMilliInches,row.along);
    return r;
  } finally { db.close(); }
}


let openingAnchor;
export function gridSource(recorded) {
  if (!recorded)return null;
  if (!openingAnchor) {
    const saved=JSON.parse(fs.readFileSync(new URL('equipped-release/first-deployment.json',directory)));
    const first=saved.branches[0].receipt;
    let parent=saved.initial.journalHeadHash,state=saved.initial.stateHash;
    assert.equal(saved.prefix.length,2);
    for (const edge of [...saved.prefix,first]) {
      const {refereeSignature,journalHash,audit,...body}=edge;
      assert(verifyPolandReceipt(body,refereeSignature));assert.equal(hash({receipt:body,refereeSignature}),journalHash);
      assert.equal(edge.previousJournalHash,parent);assert.equal(edge.preStateHash,state);
      assert.equal(edge.matchBindingHash,saved.root.matchBindingHash);
      parent=journalHash;state=edge.postStateHash;
    }
    assert.equal(saved.root.journalHeadHash,first.previousJournalHash);assert.equal(saved.root.stateHash,first.preStateHash);
    openingAnchor=Object.fromEntries(['matchBindingHash','roomId','preStateRevision','legalSpaceHash','preStateHash','previousJournalHash'].map(k=>[k,first[k]]));
  }
  // The historical game and opening comparison independently signed the same
  // pre-deployment state. Each keeps its own two-step journal.
  for (const k of ['matchBindingHash','roomId','preStateRevision','legalSpaceHash','preStateHash'])
    if(openingAnchor[k]!==recorded[k])return null;
  return openingAnchor;
}

export function gridBoundaryEvidence(id,source) {
  if (!source||!/^[a-f0-9]{64}$/.test(id)||!fs.existsSync(file)) return null;
  const db=new DatabaseSync(file,{readOnly:true});
  try {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='boundary'").get()) return null;
    const row=db.prepare(`SELECT b.proof,b.checks FROM boundary b JOIN lane l ON b.lane=l.id
      WHERE l.binding=? AND l.source=? AND l.parent=? AND json_extract(b.proof,'$.digest')=?`)
      .get(source.matchBindingHash,source.preStateHash,source.previousJournalHash,id);
    if (!row) return null;
    const proof=JSON.parse(row.proof),{digest,...body}=proof;
    assert.equal(hash(body),digest);assert.equal(digest,id);
    const receipt=gridReceipt(proof.receipt);
    assert.equal(proof.source,source.preStateHash);assert.equal(proof.legalSpace,source.legalSpaceHash);
    assert.equal(receipt.legalSpaceHash,proof.legalSpace);assert.equal(receipt.proposalHash,proof.action);
    assert.equal(receipt.matchBindingHash,source.matchBindingHash);assert.equal(receipt.previousJournalHash,source.previousJournalHash);
    assert.equal(receipt.preStateHash,source.preStateHash);
    return {proof,checks:JSON.parse(row.checks),sourceReceipt:receipt.journalHash,trainingTruth:false};
  } finally {db.close();}
}

export function openingGrids(version,source,sourceBinding,studyBinding) {
  if (!fs.existsSync(file)) return {lanes:[],requests:[]};
  const db=new DatabaseSync(file,{readOnly:true});
  try {
    db.exec('PRAGMA busy_timeout=5000; BEGIN');
    const query=db.prepare('SELECT * FROM lane WHERE version=? AND source=? AND binding=? AND study=? ORDER BY rowid');
    const rows=db.prepare('SELECT ordinal,along,depth,job,journal,action,reason FROM probe WHERE lane=? ORDER BY ordinal');
    const boundTable=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='boundary'").get();
    const getBound=boundTable?db.prepare('SELECT proof,checks FROM boundary WHERE lane=?'):null;
    const lanes=query.all(version,source,sourceBinding,studyBinding).map(lane=>{
      const probes=rows.all(lane.id), window=JSON.parse(lane.window);
      const saved=getBound?.get(lane.id),bound=saved?JSON.parse(saved.proof):null;
      let insideChecked=0;
      if(bound){
        const {digest,...body}=bound;assert.equal(hash(body),digest);assert.equal(bound.source,source);
        assert.equal(bound.binding,sourceBinding);assert.equal(bound.parent,lane.parent);assert.deepEqual(bound.window,window);
        const r=bound.inside;insideChecked=probes.filter(p=>p.along>=r.start&&p.along<=r.end&&p.depth>=r.minimumDepth&&p.depth<=r.maximumDepth).length;
      }
      return {unit:lane.unit,entry:lane.entry,base:lane.base,shape:lane.shape,window,
        boundary:bound&&{inside:bound.inside,excluded:bound.excluded,open:bound.inside.total-insideChecked,digest:bound.digest,checks:JSON.parse(saved.checks).length},
        checked:probes.length,rejected:probes.filter(p=>!p.journal).length,unexamined:window.total-probes.length,
        probes:probes.map(p=>({...p,reason:p.reason?JSON.parse(p.reason):null}))};
    });
    const requestTable=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='request'").get();
    const requests=requestTable?db.prepare('SELECT job,wanted,status,error FROM request WHERE version=?').all(version):[];
    const handoffTable=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='handoff_request'").get();
    const handoffs=handoffTable?db.prepare('SELECT job,status,error FROM handoff_request WHERE version=?').all(version):[];
    return {lanes,requests,handoffs};
  } finally { db.close(); }
}


export function gridBranchLine(job,leaf,includeRoot=false) {
  if(![job,leaf].every(k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k))||!fs.existsSync(file))return null;
  const db=new DatabaseSync(file,{readOnly:true});
  let row;
  try{
    row=db.prepare(`SELECT p.action,l.version,l.source,l.study,l.binding,l.parent FROM probe p
      JOIN lane l ON l.id=p.lane WHERE p.job=? AND p.journal=? AND l.version=? LIMIT 1`).get(job,leaf,solverVersion());
  }finally{db.close();}
  if(!row)return null;
  const receipt=gridReceipt(leaf);
  if(!receipt)return null;
  const plan=JSON.parse(fs.readFileSync(new URL('equipped-match/opening-segments.public.json',directory)));
  const studyRoot=hash([row.study,row.source,plan.journal]);
  assert.equal(plan.binding,row.study);assert.equal(plan.source,row.source);assert.equal(plan.version,row.version);
  const registry=new DatabaseSync(path.join(folder,'queue.sqlite'),{readOnly:true});
  let task;
  try{task=registry.prepare('SELECT root,action,description,status FROM job WHERE id=? AND version=? AND room=?').get(job,row.version,plan.room);}
  finally{registry.close();}
  if(!task||task.status==='repairing')return null;
  assert.equal(task.root,studyRoot);assert.equal(task.action,row.action);assert.equal(receipt.proposalHash,task.action);
  assert.equal(receipt.matchBindingHash,row.binding);assert.equal(receipt.previousJournalHash,row.parent);assert.equal(receipt.preStateHash,row.source);
  const desc=JSON.parse(task.description);
  assert.equal(desc.side,receipt.applyingSeatKey);assert.equal(desc.kind,'deploy');assert.equal(desc.hash,task.action);
  const line={job,leaf,sourceRoom:receipt.roomId,binding:row.binding,rootState:row.source,rootJournal:row.parent,
    sourceGrid:{studyRoot,studyJournal:plan.journal},steps:[{...desc,journal:leaf,before:row.source,after:receipt.postStateHash}]};
  if(!includeRoot)return line;
  const saved=JSON.parse(fs.readFileSync(new URL('equipped-release/first-deployment.json',directory)));
  assert.equal(gridSource(receipt)?.previousJournalHash,row.parent);
  const env=saved.root;assert.equal(env.journalHeadHash,row.parent);assert.equal(env.stateHash,row.source);
  assert.equal(hash(env.state),env.stateHash);assert.equal(env.matchBindingHash,row.binding);assert.equal(env.roomId,receipt.roomId);
  return {line,env,journal:[receipt]};
}

export function requestOpeningHandoff(job) {
  if(typeof job!=='string'||!/^[a-f0-9]{64}$/.test(job)||!fs.existsSync(file))return null;
  const db=openGrid(),version=solverVersion();
  try {
    const anchor=db.prepare(`SELECT journal FROM probe p JOIN lane l ON l.id=p.lane
      WHERE p.job=? AND l.version=? AND p.journal IS NOT NULL LIMIT 1`).get(job,version);
    if(!anchor||!gridBranchLine(job,anchor.journal))return null;
    db.prepare(`INSERT INTO handoff_request VALUES(?,?,'queued',NULL,?) ON CONFLICT(job)
      DO UPDATE SET status='queued',error=NULL,updated=excluded.updated WHERE handoff_request.status='error'`).run(job,version,Date.now());
    return db.prepare('SELECT job,status,error FROM handoff_request WHERE job=? AND version=?').get(job,version);
  } finally {db.close();}
}

export function requestOpeningGrid(job,through) {
  if (!/^[a-f0-9]{64}$/.test(job)||!Number.isSafeInteger(through)||through<1) return null;
  const planFile=new URL('equipped-match/opening-segments.public.json',directory);
  if (!fs.existsSync(planFile)) return null;
  const plan=JSON.parse(fs.readFileSync(planFile)),version=solverVersion();
  if (plan.version!==version) return null;
  const queue=new DatabaseSync(path.join(folder,'queue.sqlite'),{readOnly:true});
  try {
    const root=hash([plan.binding,plan.source,plan.journal]);
    const row=queue.prepare('SELECT description,proposal FROM job WHERE id=? AND root=? AND version=? AND room=?').get(job,root,version,plan.room);
    if (!row||JSON.parse(row.description).kind!=='deploy'||JSON.parse(row.proposal).kind!=='parameterized') return null;
  } finally {queue.close();}
  const db=openGrid();
  try {
    db.exec('BEGIN IMMEDIATE');
    const checked=db.prepare('SELECT count(*) AS n FROM probe p JOIN lane l ON l.id=p.lane WHERE l.base=? AND l.version=?').get(job,version).n;
    const existing=db.prepare('SELECT wanted,status FROM request WHERE job=? AND version=?').get(job,version);
    if (through>Math.max(existing?.wanted??0,checked)+32) { db.exec('ROLLBACK');return null; }
    const wanted=Math.max(through,existing?.wanted??0);
    const status=wanted<=checked?'complete':'queued';
    if (!existing||wanted>existing.wanted||existing.status==='error') {
      db.prepare('INSERT INTO request VALUES(?,?,?,?,NULL,?) ON CONFLICT(job) DO UPDATE SET wanted=excluded.wanted,status=excluded.status,error=NULL,updated=excluded.updated')
        .run(job,version,wanted,status,Date.now());
    }
    db.exec('COMMIT');return {job,checked,wanted,status:db.prepare('SELECT status FROM request WHERE job=?').get(job).status};
  } finally {db.close();}
}
