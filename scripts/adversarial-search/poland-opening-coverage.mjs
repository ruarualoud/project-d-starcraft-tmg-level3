import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {directory} from './poland-budget-root.mjs';
import {equippedStudyId} from './poland-equipped-room.mjs';
import {folder,solverVersion} from './poland-long-jobs.mjs';
import {rootBounds} from './poland-branch-values.mjs';
import {handoffFile} from './poland-opening-handoff-evidence.mjs';
import {openingGrids} from './poland-opening-grid-store.mjs';
import {releaseVersion} from './poland-release-profile.mjs';
import {savedDecisionSpace} from './poland-decision-space.mjs';
import {searchReceipt} from './poland-search-receipt.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

function firstReceipt(row,menu){
  const file=path.join(folder,row.id+'.sqlite');
  if(!fs.existsSync(file))return null;
  const db=new DatabaseSync(file,{readOnly:true});
  let edge;
  try{
    if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='edge'").get())return null;
    edge=db.prepare('SELECT child FROM edge WHERE parent=? AND action=?').get(menu.parent,row.action);
  }finally{db.close();}
  if(!edge)return null;
  const signed=searchReceipt(folder,row.id,edge.child);
  if(!signed)return null;
  const {journalHash,refereeSignature,audit,...body}=signed;
  assert(verifyPolandReceipt(body,refereeSignature));assert.equal(journalHash,edge.child);
  assert.equal(signed.proposalHash,row.action);assert.equal(signed.previousJournalHash,menu.parent);
  assert.equal(signed.preStateHash,menu.state);assert.equal(signed.matchBindingHash,menu.space.matchBindingHash);
  assert.equal(signed.legalSpaceHash,menu.space.legalSpaceHash);assert.equal(signed.applyingSeatKey,menu.space.sideKey);
  assert.equal(signed.action.actionType,'deploy');assert.equal(signed.action.pieceId,row.unit);
  assert(!signed.chanceReveal&&!signed.manualAdjudication);
  return journalHash;
}

export function openingSegmentCoverage(){
  const index=new URL('equipped-match/opening-segments.public.json',directory);
  if(!fs.existsSync(index))return null;
  const plan=JSON.parse(fs.readFileSync(index)),version=solverVersion();
  const official=JSON.parse(fs.readFileSync(new URL('equipped-release/first-deployment.public.json',directory)));
  assert.equal(plan.source,official.root);assert.equal(plan.room,equippedStudyId);assert.equal(plan.version,version);
  const menu=savedDecisionSpace(folder,plan.journal);assert(menu);
  assert.equal(menu.state,official.root);assert.equal(menu.space.legalSpaceHash,plan.legalSpace);
  assert.equal(menu.space.matchBindingHash,plan.binding);assert.equal(menu.space.roomId,equippedStudyId);assert.equal(menu.space.sideKey,plan.side);
  const root=hash([plan.binding,menu.state,menu.parent]);
  const domains=new Map(menu.space.parameterDomains.filter(d=>d.actionType==='deploy').map(d=>[d.domainId,d]));
  const units=new Map();
  for(const d of domains.values()){
    const entries=units.get(d.pieceId)??new Map();units.set(d.pieceId,entries);
    for(const edge of d.constraints.entrySegments){
      if(entries.has(edge.segmentId))assert.equal(entries.get(edge.segmentId).side,edge.side);
      else entries.set(edge.segmentId,{entry:edge.segmentId,side:edge.side,samples:[]});
    }
  }
  const grid=openingGrids(version,menu.state,official.binding,plan.binding);
  const db=new DatabaseSync(path.join(folder,'queue.sqlite'),{readOnly:true});
  const reports=[];
  try{
    const hasRoot=db.prepare('SELECT 1 FROM root WHERE id=?').get(root);assert(hasRoot);
    const jobs=db.prepare('SELECT id,action,proposal,status,report FROM job WHERE root=? AND room=? AND pre=? AND version=? ORDER BY rowid')
      .all(root,equippedStudyId,menu.state,version);
    for(const row of jobs){
      const proposal=JSON.parse(row.proposal);assert.equal(hash(proposal),row.action);
      const d=domains.get(proposal.domainId);
      const report=row.status==='repairing'||!row.report?null:JSON.parse(row.report);
      if(report)reports.push(report);
      if(!d)continue;
      const p=proposal.parameters,entry=units.get(d.pieceId).get(p.entrySegmentId);assert(entry);
      const point=p.path.at(-1);assert(point);
      const receipt=row.status==='repairing'?null:firstReceipt({...row,unit:d.pieceId},menu);
      const value=receipt&&report?{player1:report.interval,player2:report.protossInterval}:null;
      entry.samples.push({job:row.id,action:row.action,receipt,value,status:row.status,handoffReady:fs.existsSync(handoffFile(row.id)),
        leader:p.leadingModelId,point:[point.xMilliInches/1000,point.yMilliInches/1000],formation:(p.placements??[]).map(m=>({
          model:m.modelId,x:m.xMilliInches/1000,y:m.yMilliInches/1000,rotation:m.rotationDegrees??0}))});
    }
  }finally{db.close();}
  const rows=[...units].map(([unit,entries])=>({unit,entries:[...entries.values()]}));
  const requests=new Map(grid.requests.map(r=>[r.job,r]));
  const handoffs=new Map((grid.handoffs??[]).map(r=>[r.job,r]));
  for(const unit of rows)for(const entry of unit.entries){
    const samples=new Map(entry.samples.map(s=>[s.job,s]));
    entry.grids=[];
    for(const lane of grid.lanes.filter(g=>g.unit===unit.unit&&g.entry===entry.entry)){
      assert(samples.has(lane.base),'Grid template missing from the opening queue');
      for(const p of lane.probes){
        if(!p.job)continue;
        const sample=samples.get(p.job);assert.equal(sample?.action,p.action);
        sample.sourceReceipt=p.journal;
      }
      entry.grids.push({base:lane.base,checked:lane.checked,rejected:lane.rejected,unexamined:lane.unexamined,window:lane.window,boundary:lane.boundary,
        refusals:lane.probes.filter(p=>p.reason).slice(-4).map(p=>({along:p.along,depth:p.depth,reason:p.reason.message}))});
    }
    for(const sample of entry.samples){
      sample.gridChecked=entry.grids.find(l=>l.base===sample.job)?.checked??0;
      sample.gridRequest=requests.get(sample.job)??null;
      sample.handoffRequest=handoffs.get(sample.job)??null;
    }
  }
  const entries=rows.flatMap(u=>u.entries);
  return {release:official.manifest,source:menu.state,journal:menu.parent,binding:plan.binding,legalSpace:menu.space.legalSpaceHash,
    side:menu.space.sideKey,version,before:rootBounds(reports,menu.space.sideKey),units:rows,
    offered:entries.length,previewed:entries.filter(e=>e.samples.length).length,replayed:entries.filter(e=>e.samples.some(s=>s.receipt)).length,
    spatialBudgetEnabled:releaseVersion==='v2',positionCoverageComplete:false,trainingTruth:false};
}
