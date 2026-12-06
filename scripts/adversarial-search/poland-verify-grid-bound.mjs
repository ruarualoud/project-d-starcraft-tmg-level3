import assert from 'node:assert/strict';
import {translateEntry} from './poland-deployment-grid.mjs';
import {gridBoundary,insideGridBoundary} from './poland-grid-bound.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

export function verifyGridBound(db,root,study,menu,lane,receipt,{recheck=false}={}) {
  const {base,domain:d,edge,window}=lane;
  assert.equal(receipt.previousJournalHash,root.journalHeadHash);
  assert.equal(receipt.preStateHash,root.stateHash);
  assert.equal(receipt.matchBindingHash,root.matchBindingHash);
  assert.equal(receipt.legalSpaceHash,menu.space.legalSpaceHash);
  const proof=gridBoundary(root.state,d,edge,base,window,receipt);
  if(!proof)return null;
  const old=db.prepare('SELECT proof,checks FROM boundary WHERE lane=?').get(lane.id);
  if(old){assert.equal(JSON.parse(old.proof).digest,proof.digest);if(!recheck)return proof;}
  const checks=gridBoundaryChecks(root,study,menu,d,edge,base,proof);
  const r=proof.inside;
  for(const sample of db.prepare('SELECT along,depth FROM probe WHERE lane=? AND journal IS NOT NULL').all(lane.id))
    assert(insideGridBoundary(r,sample),'Previously accepted deployment excluded');
  if(!checks.some(p=>!p.inside)||!checks.some(p=>p.inside))return null;
  if(old){assert.deepEqual(checks,JSON.parse(old.checks));return proof;}
  db.prepare('INSERT OR IGNORE INTO boundary(lane,proof,checks) VALUES(?,?,?)').run(lane.id,JSON.stringify(proof),JSON.stringify(checks));
  return proof;
}

export function gridBoundaryChecks(root,study,menu,d,edge,base,proof){
  const window=proof.window,checks=[],r=proof.inside;
  const points=new Map();
  for(const along of [r.start-1,r.start,r.end,r.end+1]){
    if(along>=window.start&&along<=window.end)points.set(along+'/'+window.anchorDepth,{along,depth:window.anchorDepth});
  }
  for(const depth of [r.minimumDepth-1,r.minimumDepth,r.maximumDepth,r.maximumDepth+1]){
    if(depth>=0&&depth<=window.maximumDepth)points.set(window.anchorAlong+'/'+depth,{along:window.anchorAlong,depth});
  }
  for(const point of points.values()){
    const proposal=translateEntry(base,d,edge,point);
    const result=study.engine.preview({envelope:root,seatAuthority:study.auth[menu.side],proposal});
    const inside=insideGridBoundary(r,point);
    if(!inside)assert(!result.ok,'Original referee accepted a point excluded by the bound');
    if(!result.ok)assert(['PARAMETER_INVALID','PROPOSAL_INVALID','PARAMETER_DOMAIN_VIOLATION'].includes(result.error?.code??result.reason),
      JSON.stringify(result.error??result.reason));
    checks.push({...point,inside,accepted:result.ok,action:hash(proposal),
      adjudication:result.ok?result.preview.core.result.postStateHash:result.error?.message??result.message??result.reason});
  }
  return checks;
}
