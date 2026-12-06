import {originalChoiceKey} from './poland-original-choice-key.mjs';
import {releaseVersion} from './poland-release-profile.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {packFull,searchEnvelopeCodec} from './poland-envelope-codec.mjs';
import {createHash} from 'node:crypto';
import {directory} from './poland-budget-root.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

export const folder=fileURLToPath(new URL('deployment-to-outcome/',directory));
const codec=searchEnvelopeCodec(path.join(folder,'queue.sqlite'));
export const pack=value=>process.env.POLAND_COMPACT_SEARCH==='1'?codec.pack(value):packFull(value);
export const unpack=codec.unpack;
const sources=['./poland-long-search.mjs','./poland-long-policy.mjs','./poland-long-value.mjs','../../../portable-search-kit/reference/src/search/exact-owner-chance-dag-value-v1.mjs','./poland-bound-study.mjs',
  './poland-policy.mjs','./poland-budget-policy.mjs','./poland-runtime.mjs','./poland-regress.mjs','./adapter.mjs',
  '../support/wave3-two-scale-entries.mjs','../../../portable-search-kit/lib/search.mjs',
  releaseVersion==='v1'?'./poland-equipped-room-v1.mjs':'./poland-equipped-room.mjs','../../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs'];
if(releaseVersion==='v2')sources.push('./poland-release-profile.mjs','./poland-equipped-room-v1.mjs','./poland-equipped-release.mjs','../../packages/product-composition/official-post-place-reaction-runtime-v1.mjs','../../packages/source-data/wave4-player-source-rulings-v1.mjs');
let identity;
export function solverVersion(){
  if(!identity){const h=createHash('sha256');for(const file of sources)h.update(fs.readFileSync(new URL(file,import.meta.url)));identity=h.digest('hex');}
  return identity;
}
export function openQueue(){
  fs.mkdirSync(folder,{recursive:true});
  const db=new DatabaseSync(path.join(folder,'queue.sqlite'));
  db.exec(`PRAGMA busy_timeout=20000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS root(id TEXT PRIMARY KEY,envelope BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS job(id TEXT PRIMARY KEY,version TEXT NOT NULL,root TEXT NOT NULL,room TEXT NOT NULL,pre TEXT NOT NULL,
      action TEXT NOT NULL,proposal TEXT NOT NULL,description TEXT NOT NULL,status TEXT NOT NULL,report TEXT,updated INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS room_state ON job(version,room,pre);
    CREATE TABLE IF NOT EXISTS line_request(job TEXT NOT NULL,start TEXT NOT NULL,head TEXT,
      depth INTEGER,round INTEGER,winner TEXT,status TEXT NOT NULL,error TEXT,updated INTEGER NOT NULL,
      PRIMARY KEY(job,start));`);
  return db;
}
export function register(db,env,proposal,description){
  const version=solverVersion(),root=hash([env.matchBindingHash,env.stateHash,env.journalHeadHash]),action=hash(proposal),id=hash([version,root,action]);
  const existing=db.prepare('SELECT description FROM job WHERE id=?').get(id);
  if(existing){
    if(description.ruleActionHash){
      const saved=JSON.parse(existing.description);
      if(saved.ruleActionHash&&saved.ruleActionHash!==description.ruleActionHash)throw Error('Different native actions for the same search proposal');
      if(!saved.ruleActionHash)db.prepare("UPDATE job SET description=json_set(description,'$.ruleActionHash',?) WHERE id=? AND json_extract(description,'$.ruleActionHash') IS NULL")
        .run(description.ruleActionHash,id);
    }
    return id;
  }
  const hasRoot=db.prepare('SELECT 1 FROM root WHERE id=?').get(root);
  const blob=hasRoot?null:packFull(env);
  db.exec('BEGIN IMMEDIATE');
  try{
    if(blob)db.prepare('INSERT OR IGNORE INTO root VALUES(?,?)').run(root,blob);
    db.prepare("INSERT OR IGNORE INTO job VALUES(?,?,?,?,?,?,?,?,'queued',NULL,?)").run(
      id,version,root,env.roomId,env.stateHash,action,JSON.stringify(proposal),JSON.stringify(description),Date.now());
    db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error;}
  return id;
}
// Keep each requested action attached to its original envelope across solver
// upgrades. A fresh job rechecks that proposal before computing a new value.
export function carryEquippedRequests(db){
  const version=solverVersion();
  const prior=db.prepare("SELECT id,root,action FROM job WHERE room GLOB 'poland-r1-equipped-*' AND version<>? ORDER BY updated DESC").all(version);
  const copy=db.prepare("INSERT OR IGNORE INTO job SELECT ?,?,root,room,pre,action,proposal,description,'queued',NULL,? FROM job WHERE id=?");
  let count=0;
  db.exec('BEGIN IMMEDIATE');
  try{
    for(const job of prior)count+=copy.run(hash([version,job.root,job.action]),version,Date.now(),job.id).changes;
    db.exec('COMMIT');
  }catch(error){db.exec('ROLLBACK');throw error;}
  return count;
}
export function jobsAt(db,env){
  const root=hash([env.matchBindingHash,env.stateHash,env.journalHeadHash]);
  return jobsForRoot(db,root,solverVersion());
}
export function withFormation(row){
  const display=JSON.parse(row.display),proposal=JSON.parse(row.params),positions=proposal.parameters?.placements;
  const coordinate=proposal.parameters?.coordinate;
  const end=proposal.parameters?.path?.at(-1);
  return {...display,...(proposal.parameters?.entrySegmentId&&end?{entry:proposal.parameters.entrySegmentId,deploymentLeader:proposal.parameters.leadingModelId,deploymentCenter:[end.xMilliInches,end.yMilliInches]}:{}),...(coordinate?{abilityPoint:[coordinate.xMilliInches/1000,coordinate.yMilliInches/1000],payment:proposal.parameters.paymentCardInstanceIds}:{}),choiceKey:originalChoiceKey(display.ruleActionHash,proposal),formation:positions?.map(p=>({model:p.modelId,x:p.xMilliInches/1000,y:p.yMilliInches/1000,rotation:p.rotationDegrees??0}))};
}
export function jobsForRoot(db,root,version){
  const withLines=db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='line_request'").get();
  const lines=withLines?db.prepare('SELECT start,head,depth,round,winner,status,error FROM line_request WHERE job=? ORDER BY start'):null;
  return db.prepare('SELECT id,description AS display,proposal AS params,status,report FROM job WHERE version=? AND root=? ORDER BY rowid').all(version,root)
    .map(row=>({...withFormation(row),job:row.id,status:row.status,
      search:row.status==='repairing'?null:JSON.parse(row.report),lines:lines?.all(row.id)??[]}));
}
export function requestedDraft(db,env,action){
  if(typeof action!=='string'||!/^[a-f0-9]{64}$/.test(action))return null;
  const root=hash([env.matchBindingHash,env.stateHash,env.journalHeadHash]);
  const row=db.prepare('SELECT description AS display,proposal AS params FROM job WHERE id=? AND root=? AND action=?')
    .get(hash([solverVersion(),root,action]),root,action);
  if(row&&hash(JSON.parse(row.params))!==action)throw Error('Search proposal hash mismatch');
  return row??null;
}
