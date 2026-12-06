import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from '../lib/development-context.mjs';
import {directory} from './poland-budget-root.mjs';
import {checkGroup} from './poland-original-opening-replies.mjs';
import {auditSpatialReplyMenu,spatialReplyCoverage} from './poland-original-spatial-replies.mjs';
import {checkedEndingCheckpoint} from './poland-ending-live-edges.mjs';
import {savedDecisionSpace,saveDecisionSpace} from './poland-decision-space.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {readVerifiedPosition} from './poland-verified-positions.mjs';
import {studyFor} from './poland-bound-study.mjs';

assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
const dir=new URL('equipped-match/',directory),spaces=fileURLToPath(new URL('deployment-to-outcome/',directory));
const read=name=>JSON.parse(fs.readFileSync(new URL(name,dir)));
const opening=read('score-opening-comparison.public.json'),records=read('original-opening-replies.public.json');
const source=read('steps/2.json').receipt;
assert.equal(opening.sourceJournal,source.journalHash);assert.equal(records.binding,source.matchBindingHash);
const verified=[];
function location(p){
  const lead=p.path.at(-1);
  const xy=m=>[m.xMilliInches/1000,m.yMilliInches/1000];
  return {leader:p.leadingModelId,point:xy(lead),members:p.placements.map(m=>({model:m.modelId,point:xy(m),rotation:m.rotationDegrees??0}))};
}
let engineRoom;
async function audit(g,branch,checkpointFile,direct=false){
  const packet=checkGroup(branch,g,direct),deployment=packet.prefix[0];
  assert.equal(deployment.previousJournalHash,source.journalHash);assert.equal(deployment.preStateHash,source.postStateHash);
  assert.equal(deployment.matchBindingHash,source.matchBindingHash);
  const spatial=spatialReplyCoverage(g);if(!spatial)return;
  const all=new Map(g.receipts.map(r=>[r.proposalHash,r]));
  let raw=savedDecisionSpace(spaces,g.parent);
  if(!raw){
    engineRoom??=restoreEquippedPolandRoom().room;
    const parent=packet.prefix.at(-1),env=readVerifiedPosition(engineRoom.engine,engineRoom.initial,parent,new URL(checkpointFile,dir));
    assert(env);const study=studyFor(env,{},engineRoom),menu=study.menu(env);
    assert.equal(menu.space.legalSpaceHash,g.menuHash);await saveDecisionSpace(spaces,env,menu);
    raw=savedDecisionSpace(spaces,g.parent);
  }
  assert.deepEqual(auditSpatialReplyMenu(g,raw.space),spatial);
  const rows=[];
  for(const a of g.spatialWidening.attempts){
    if(a.status!=='verified')continue;
    const r=all.get(a.action),base=all.get(a.base),original=base?location(base.proposal.parameters):null;
    const dest=new URL('original-opening-reply-positions/'+r.journalHash+'.deflate',dir),checkpoint=checkedEndingCheckpoint(r,dest);
    assert(checkpoint);assert.equal(r.applyingSeatKey,g.side);assert.equal(r.postStateRevision,packet.prefix.at(-1).postStateRevision+1);
    const placed=location(r.proposal.parameters);
    const changed=original?placed.members.filter(p=>{
      const old=original.members.find(x=>x.model===p.model);return !old||JSON.stringify(old)!==JSON.stringify(p);
    }).map(p=>p.model):null;
    rows.push({ordinal:a.ordinal,unit:a.unit,entry:a.entry,method:a.method,action:a.action,receipt:r.journalHash,
      before:g.state,after:r.postStateHash,checkpoint:checkpoint.checkpoint,base:base?.journalHash??null,original,placed,changedMembers:changed});
    if(base&&base.proposalHash!==r.proposalHash&&JSON.stringify(placed)!==JSON.stringify(original))assert.notEqual(base.postStateHash,r.postStateHash);
  }
  assert.equal(rows.length,spatial.added);assert.equal(new Set(rows.map(r=>r.action)).size,rows.length);
  verified.push({placement:deployment.journalHash,first:location(deployment.proposal.parameters),parent:g.parent,
    hand:packet.prefix.at(-1).postStateRevision+1,finite:g.finite,domains:g.domains,totalKnown:g.receipts.length,
    rawMenuChecked:Boolean(raw),spatial,rows});
}
for(const [name,g] of Object.entries(records.groups)){
  const hand=opening[name].receipts[1].postStateRevision;
  const file=name==='observed'?'verified/positions/'+hand+'.deflate':'original-score-lines/'+opening.task+'/'+hand+'.deflate';
  await audit(g,opening[name],file);
}
const store=new URL('original-table-deployment/',dir);
for(const name of fs.readdirSync(store).filter(s=>/^[a-f0-9]{64}\.replies\.json$/.test(s))){
  const doc=JSON.parse(fs.readFileSync(new URL(name,store)));
  if(!doc.group?.spatialWidening)continue;
  const deploy=JSON.parse(fs.readFileSync(new URL(doc.action+'.json',store)));
  const cp='original-table-deployment/'+doc.action+(doc.finish?'.finish':'')+'.deflate';
  await audit(doc.group,{receipts:[deploy,doc.finish]},cp,!doc.finish);
}
assert(verified.some(q=>q.rows.length),'No new signed spatial replies to audit');
const out={asOf:new Date().toISOString(),binding:source.matchBindingHash,root:source.journalHash,groups:verified,complete:false,trainingTruth:false};
await atomicWrite(fileURLToPath(new URL('opening-spatial-audit.public.json',dir)),JSON.stringify(out,null,2)+'\n');
console.log(JSON.stringify(verified.map(g=>({parent:g.parent,hand:g.hand,total:g.totalKnown,new:g.rows.length,menu:g.rawMenuChecked}))));
