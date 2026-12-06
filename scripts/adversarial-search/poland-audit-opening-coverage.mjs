import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as wait} from 'node:timers/promises';
import {DatabaseSync} from 'node:sqlite';
import {directory} from './poland-budget-root.mjs';
import {releaseVersion} from './poland-release-profile.mjs';
import {folder,solverVersion,unpack} from './poland-long-jobs.mjs';
import {searchReceipt} from './poland-search-receipt.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {atomicWrite} from '../lib/development-context.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const args=process.argv.slice(2),follow=args[0]==='--follow';
assert(args.length===0||(follow&&args.length===1));
const port=releaseVersion==='v2'?18947:18946;
const file=fileURLToPath(new URL('equipped-match/opening-coverage.public.json',directory));
const official=JSON.parse(fs.readFileSync(new URL('equipped-release/first-deployment.public.json',directory)));
const cache=new Map();
function checkSample(data,unit,entry,sample){
  const key=sample.job+'/'+sample.receipt;
  if(cache.has(key))return cache.get(key);
  const r=searchReceipt(folder,sample.job,sample.receipt);assert(r);
  const {refereeSignature,journalHash,audit,...content}=r;
  assert(verifyPolandReceipt(content,refereeSignature));assert.equal(hash({receipt:content,refereeSignature}),journalHash);
  assert.equal(r.matchBindingHash,data.binding);assert.equal(r.preStateHash,data.source);assert.equal(r.previousJournalHash,data.journal);
  assert.equal(r.legalSpaceHash,data.legalSpace);assert.equal(r.applyingSeatKey,data.side);assert.equal(r.proposalHash,sample.action);
  assert.equal(r.proposal.parameters.entrySegmentId,entry.entry);assert.equal(r.action.pieceId,unit.unit);
  const deploy=r.events.find(e=>e.type==='unit_deploy_resolved');assert.equal(deploy?.pieceId,unit.unit);
  assert.equal(deploy.leadingModelId,sample.leader);assert.equal(deploy.modelPositionCount,sample.formation.length+1);
  const db=new DatabaseSync(path.join(folder,sample.job+'.sqlite'),{readOnly:true});
  let env;
  try{
    const node=db.prepare('SELECT env FROM node WHERE id=? AND parent=? AND depth=1').get(journalHash,data.journal);
    assert(node);env=unpack(node.env);
  }finally{db.close();}
  assert.equal(env.journalHeadHash,journalHash);assert.equal(env.stateHash,r.postStateHash);assert.equal(hash(env.state),env.stateHash);
  const piece=env.state.pieces.find(p=>p.id===unit.unit);assert.equal(piece.deploymentStatus,'deployed');
  const expected=[{model:sample.leader,x:sample.point[0],y:sample.point[1]},...sample.formation];
  assert.equal(piece.models.length,expected.length);
  for(const m of expected){
    const actual=piece.models.find(v=>v.id===m.model);assert(actual?.isOnField&&!actual.isDestroyed);
    assert.deepEqual([actual.xInches,actual.yInches],[m.x,m.y]);
    if(m.rotation!==undefined)assert.equal(actual.baseRotationDegrees??0,m.rotation);
  }
  const result={job:sample.job,action:r.proposalHash,journal:journalHash,after:r.postStateHash,models:expected,geometry:deploy.spatialPlanHash};
  cache.set(key,result);return result;
}
let previous;
do{
  const response=await fetch('http://127.0.0.1:'+port+'/equipped-receipts/opening-segments.json');
  if(response.status===404&&follow){await wait(5000);continue;}
  assert.equal(response.status,200);
  const data=await response.json();assert.equal(data.source,official.root);assert.equal(data.release,official.manifest);
  assert.equal(data.version,solverVersion());assert.equal(data.positionCoverageComplete,false);
  const menu=savedDecisionSpace(folder,data.journal);assert(menu);
  assert.equal(menu.space.legalSpaceHash,data.legalSpace);assert.equal(menu.space.matchBindingHash,data.binding);
  const groups=new Set(menu.space.parameterDomains.filter(d=>d.actionType==='deploy').flatMap(d=>
    d.constraints.entrySegments.map(e=>JSON.stringify([d.pieceId,e.segmentId,e.side]))));
  const rows=data.units.flatMap(unit=>unit.entries.map(entry=>{
    assert(groups.delete(JSON.stringify([unit.unit,entry.entry,entry.side])));
    const signed=entry.samples.filter(s=>s.receipt).map(s=>checkSample(data,unit,entry,s));
    return {unit:unit.unit,entry:entry.entry,side:entry.side,previews:entry.samples.length,signed};
  }));
  assert.equal(groups.size,0);assert.equal(rows.length,data.offered);assert.equal(rows.filter(r=>r.signed.length).length,data.replayed);
  const allGroupsWitnessed=rows.length>0&&data.replayed===rows.length;
  const result={release:official.manifest,binding:data.binding,source:data.source,journal:data.journal,legalSpace:data.legalSpace,
    offered:data.offered,previewed:data.previewed,replayed:data.replayed,rows,allGroupsWitnessed,before:data.before,
    positionCoverageComplete:false,modelCalls:0,trainingTruth:false};
  const digest=hash(result);
  if(previous!==digest){await atomicWrite(file,JSON.stringify(result,null,2)+'\n');previous=digest;
    console.log(data.replayed+'/'+data.offered+' entry combinations with verified models');}
  if(allGroupsWitnessed||!follow)break;
  await wait(30000);
}while(true);
