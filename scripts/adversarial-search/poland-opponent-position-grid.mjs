import {originalChoiceRequest} from './poland-original-choice-requests.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';
import {gridBoundary} from './poland-grid-bound.mjs';
import {gridPoint,gridOrdinal,placementWindow,translateEntry} from './poland-deployment-grid.mjs';

const folder=new URL('equipped-match/first-opponent-scans/',directory);
const file=(parent,base,receipt)=>{
  assert([parent,base,receipt].every(id=>/^[a-f0-9]{64}$/.test(id)));
  return new URL(parent+'-'+receipt+'.grid.sqlite',folder);
};
export function opponentGridStatus(root,parent,base,receipt,showSamples=false){
  const f=file(parent,base,receipt);if(!fs.existsSync(f))return null;
  const db=new DatabaseSync(fileURLToPath(f),{readOnly:true});
  try{
    db.exec('PRAGMA busy_timeout=4000; BEGIN');
    if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='scope'").get())return null;
    const row=db.prepare('SELECT certificate,digest FROM scope WHERE id=1').get();if(!row)return null;
    const c=JSON.parse(row.certificate);
    assert.equal(hash(c),row.digest);assert.equal(c.root,root);assert.equal(c.parent,parent);assert.equal(c.base,base);assert.equal(c.receipt,receipt);
    const counts=db.prepare('SELECT status,COUNT(*) n FROM probe GROUP BY status').all();
    const through=db.prepare('SELECT COALESCE(MAX(rank),0) n FROM probe').get().n;
    assert.equal(through,counts.reduce((n,r)=>n+r.n,0));
    const samples=[];
    if(showSamples){
      const rows=db.prepare('SELECT * FROM probe ORDER BY rank DESC LIMIT 8').all().reverse();
      for(const row of rows){
        const point=gridPoint(c.inside,row.rank-(c.anchorOutside?1:0));
        assert.equal(row.along,point.along);assert.equal(row.depth,point.depth);assert.equal(gridOrdinal(c.raw,point),row.raw);
        const evidence=JSON.parse(row.evidence);assert.equal(evidence.status,row.status);
        if(row.status==='verified'){
          const q=originalChoiceRequest(evidence.task),r=q.receipt;
          assert.equal(q.root,root);assert.equal(r.previousJournalHash,parent);assert.equal(r.journalHash,evidence.receipt);
          assert.equal(r.proposalHash,row.action);assert.equal(r.proposal.parameters.entryAlongEdgeMilliInches,row.along);
        }
        samples.push({rank:row.rank,raw:row.raw,...point,action:row.action,...evidence});
      }
    }
    return {through,total:c.raw.total,retained:c.inside.total,capacity:c.inside.total-(c.anchorOutside?0:1),excluded:c.raw.total-c.inside.total,samples,
      counts:Object.fromEntries(counts.map(r=>[r.status,r.n])),unit:c.unit,entry:c.entry};
  }finally{db.close();}
}
export function openOpponentGrid(root,env,space,r){
  const base=r.proposal;
  if(r.action.actionType!=='deploy'||base.kind!=='parameterized'||!base.parameters.path?.length)return null;
  const d=space.parameterDomains.find(d=>d.domainId===base.domainId),e=d.constraints.entrySegments.find(e=>e.segmentId===base.parameters.entrySegmentId);
  assert.equal(d.actionType,'deploy');assert(e);assert.equal(space.legalSpaceHash,r.legalSpaceHash);
  assert.equal(env.stateHash,r.preStateHash);assert.equal(env.journalHeadHash,r.previousJournalHash);
  const raw=placementWindow(d,e,base),proof=gridBoundary(env.state,d,e,base,raw,r),inside=proof?.inside??raw;
  const anchored=hash(translateEntry(base,d,e,gridPoint(inside,0)))===r.proposalHash;
  const c={root,parent:r.previousJournalHash,menu:r.legalSpaceHash,base:r.proposalHash,receipt:r.journalHash,...(anchored?{}:{anchorOutside:true}),
    unit:d.pieceId,entry:e.segmentId,raw,inside,proof:proof??null};
  const db=new DatabaseSync(fileURLToPath(file(c.parent,c.base,c.receipt)));
  try{
    db.exec('PRAGMA busy_timeout=8000; BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS scope(id INTEGER PRIMARY KEY, certificate TEXT NOT NULL, digest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS probe(rank INTEGER PRIMARY KEY, raw INTEGER NOT NULL, along INTEGER NOT NULL, depth INTEGER NOT NULL, action TEXT NOT NULL UNIQUE, status TEXT NOT NULL, evidence TEXT NOT NULL); CREATE INDEX IF NOT EXISTS by_status ON probe(status)');
    const digest=hash(c);
    db.prepare('INSERT OR IGNORE INTO scope VALUES(1,?,?)').run(JSON.stringify(c),digest);
    assert.equal(db.prepare('SELECT digest FROM scope WHERE id=1').get().digest,digest);db.exec('COMMIT');
    let through=db.prepare('SELECT COALESCE(MAX(rank),0) n FROM probe').get().n;
    const end=inside.total+(anchored?0:1);
    return {through,total:end,close:()=>db.close(),input(rank){
      assert(Number.isSafeInteger(rank)&&rank>0&&rank<end);
      const index=rank-(anchored?0:1),point=gridPoint(inside,index),rawRank=gridOrdinal(raw,point);
      assert.equal(gridOrdinal(inside,point),index);assert.deepEqual(gridPoint(raw,rawRank),point);
      return {p:translateEntry(base,d,e,point),grid:{rank,rawRank,...point}};
    },save(g,action,result){
      assert.equal(g.rank,through+1);
      db.prepare('INSERT INTO probe VALUES(?,?,?,?,?,?,?)').run(g.rank,g.rawRank,g.along,g.depth,action,result.status,JSON.stringify(result));
      through=g.rank;
    }};
  }catch(error){db.close();throw error;}
}
