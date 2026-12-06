import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {writeJson} from './poland-budget-root.mjs';
import {readSearchLine} from './poland-branch-room.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {restoreEquippedPolandRoom} from './poland-equipped-room.mjs';
import {openQueue,solverVersion} from './poland-long-jobs.mjs';
import {requestContinuation} from './poland-search-receipt.mjs';

const match=new URL('../../build/fixed-match-budget-v2/equipped-match/',import.meta.url);
const trees=fileURLToPath(new URL('../deployment-to-outcome/',match));
const file=new URL('score-opening-comparison.public.json',match);
const read=name=>JSON.parse(fs.readFileSync(new URL(name,match)));
const step=n=>read('steps/'+n+'.json');
const point=r=>{
  const p=r.proposal.parameters.path.at(-1);
  return [p.xMilliInches/1000,p.yMilliInches/1000];
};
function signed(r){
  const {journalHash,refereeSignature,audit,...body}=r;
  assert(verifyPolandReceipt(body,refereeSignature));
  assert.equal(hash({receipt:body,refereeSignature}),journalHash);
  assert.equal(hash(r.proposal),r.proposalHash);
  assert(!r.manualAdjudication&&!r.chanceReveal);
  return r;
}
// Rank a finite set of signed placements by change in distance to a scoring
// marker. This orders the work only. It says nothing about eventual control.
function selectOpening(plan){
  const src=plan.deploymentSources[0],actual=signed(step(src.actionRevision).receipt);
  const frame=step(src.revision).frame;
  assert.equal(actual.journalHash,src.recordedReceipt);assert.equal(hash(actual.action),src.recordedAction);
  assert.equal(frame.hash,src.state);assert.equal(actual.matchBindingHash,plan.binding);
  const coverage=read('opening-coverage.public.json'),map=read('opening-source-correspondence.public.json');
  assert.equal(map.sourceBinding,plan.binding);assert.equal(map.start,src.state);
  assert.equal(coverage.source,src.state);assert.equal(coverage.binding,map.studyBinding);
  const candidates=[];
  for(const item of map.rows.filter(r=>r.unit===src.unit)){
    const r=signed(read('opening-source-receipts/'+item.action+'.json'));
    assert.equal(r.journalHash,item.sourceReceipt);assert.equal(r.matchBindingHash,plan.binding);
    assert.equal(r.preStateRevision,src.revision);assert.equal(r.preStateHash,src.state);
    assert.equal(r.legalSpaceHash,actual.legalSpaceHash);
    assert.equal(r.postStateHash,item.sourceAfter);assert.equal(r.proposalHash,item.action);
    assert.equal(r.applyingSeatKey,src.side);assert.equal(r.action.actionType,'deploy');assert.equal(r.action.pieceId,src.unit);
    if(r.proposal.parameters.leadingModelId!==actual.proposal.parameters.leadingModelId)continue;
    const sample=coverage.rows.find(g=>g.unit===src.unit&&g.entry===item.entry)?.signed.find(s=>s.action===item.action);
    assert.equal(sample?.journal,item.studyReceipt);
    candidates.push({receipt:r,job:sample.job,opening:sample.journal,point:point(r)});
  }
  const observed=candidates.find(c=>c.receipt.proposalHash===actual.proposalHash);
  assert(observed);assert.equal(observed.receipt.postStateHash,actual.postStateHash);
  const options=[];
  for(const c of candidates.filter(c=>c!==observed)){
    for(const pattern of plan.goals[src.side].patterns){
      for(const change of pattern.changes.filter(v=>v.to===src.side)){
        const marker=frame.markers.find(m=>m.id==='mission-marker-'+change.marker);assert(marker);
        const distance=p=>Math.hypot(p[0]-marker.x,p[1]-marker.y);
        const originalDistance=distance(observed.point),alternativeDistance=distance(c.point);
        if(alternativeDistance<originalDistance)options.push({c,pattern,marker:change.marker,originalDistance,alternativeDistance,
          improvement:originalDistance-alternativeDistance});
      }
    }
  }
  options.sort((a,b)=>b.improvement-a.improvement||a.marker-b.marker||a.c.job.localeCompare(b.c.job));
  assert(options.length,'No signed alternative closer to a scoring marker');
  const best=options[0],task=hash([plan.binding,plan.scoreJournal,src.journal,best.pattern,best.marker,best.c.receipt.proposalHash]);
  return {task,src,actual,observed:{...observed,receipt:actual},alternative:best.c,best,studyBinding:map.studyBinding};
}
function referenceEdges(plan,selected){
  const {src}=selected;
  const follow=[step(src.actionRevision+1).receipt,step(src.actionRevision+2).receipt].map(signed);
  assert.equal(follow[0].action.actionType,'finish_activation');assert.equal(follow[0].applyingSeatKey,src.side);
  assert.equal(follow[1].action.actionType,'deploy');assert.notEqual(follow[1].applyingSeatKey,src.side);
  let previous=selected.actual;
  for(const r of follow){
    assert.equal(r.matchBindingHash,plan.binding);assert.equal(r.previousJournalHash,previous.journalHash);
    assert.equal(r.preStateHash,previous.postStateHash);previous=r;
  }
  return follow;
}
function studyLine(placement,selected,follow){
  const tree=new DatabaseSync(path.join(trees,placement.job+'.sqlite'),{readOnly:true});
  let leaf=placement.opening;
  try{
    const get=tree.prepare('SELECT child FROM edge WHERE parent=? AND action=? AND weight=1 AND total=1');
    for(const r of follow){const rows=get.all(leaf,r.proposalHash);assert.equal(rows.length,1);leaf=rows[0].child;}
  }finally{tree.close();}
  const line=readSearchLine(placement.job,leaf,false,{treeFolder:trees,verifyReceipt:verifyPolandReceipt});
  assert.equal(line?.binding,selected.studyBinding);assert.equal(line.rootState,selected.src.state);
  const refs=[placement.receipt,...follow];
  assert.equal(line.steps.length,refs.length);
  for(const [i,s] of line.steps.entries()){
    assert.equal(s.hash,refs[i].proposalHash);assert.equal(s.side,refs[i].applyingSeatKey);
    assert.equal(s.kind,refs[i].action.actionType);assert.equal(s.unit,refs[i].action.pieceId);
  }
  assert.equal(line.steps[0].journal,placement.opening);
  return line;
}
function originalPath(plan,selected,placement,follow,receipts){
  assert.equal(receipts.length,3);
  let parent=selected.src.journal,before=selected.src.state,revision=selected.src.revision;
  for(const [i,r] of receipts.entries()){
    signed(r);assert.equal(r.matchBindingHash,plan.binding);assert.equal(r.roomId,selected.actual.roomId);
    assert.equal(r.previousJournalHash,parent);assert.equal(r.preStateHash,before);
    assert.equal(r.preStateRevision,revision);assert.equal(r.postStateRevision,++revision);
    assert.equal(r.postGameClock.transition,revision);
    const expected=i?follow[i-1]:placement.receipt;
    assert.equal(r.applyingSeatKey,expected.applyingSeatKey);assert.equal(r.action.pieceId,expected.action.pieceId);
    assert.equal(r.action.actionType,expected.action.actionType);assert.deepEqual(r.proposal,expected.proposal);
    if(!i){
      // The correspondence file used a different journal for the same pre-state.
      // Require the candidate to be signed again from this actual match prefix.
      assert.equal(r.postStateHash,placement.receipt.postStateHash);
      assert.equal(hash(r.action),hash(placement.receipt.action));assert.equal(r.legalSpaceHash,placement.receipt.legalSpaceHash);
    }
    parent=r.journalHash;before=r.postStateHash;
  }
}
export function openingScoreComparison(plan,queue,version){
  if(plan.round!==2||!fs.existsSync(file))return null;
  const saved=JSON.parse(fs.readFileSync(file));
  if(saved.version!==version||saved.goalJournal!==plan.goalJournal)return null;
  const sel=selectOpening(plan),follow=referenceEdges(plan,sel);
  assert.equal(saved.binding,plan.binding);assert.equal(saved.task,sel.task);
  assert.equal(saved.scoreJournal,plan.scoreJournal);assert.equal(saved.controlJournal,plan.controlJournal);
  assert.equal(saved.sourceJournal,sel.src.journal);assert.equal(saved.marker,sel.best.marker);
  assert.deepEqual(saved.requiredControlChanges,sel.best.pattern.changes);assert.deepEqual(saved.scoreIf,sel.best.pattern.scores);
  assert.deepEqual(saved.fixedPriorScores,plan.fixedPriorScores);assert.deepEqual(saved.fixedDestroyedSupplyVp,plan.fixedDestroyedSupplyVp);
  const sides={};
  for(const name of ['observed','alternative']){
    const p=sel[name],line=studyLine(p,sel,follow),row=saved[name];
    assert.equal(row.job,p.job);assert.equal(row.studyLeaf,line.leaf);
    originalPath(plan,sel,p,follow,row.receipts);
    assert.equal(row.replayedState,row.receipts.at(-1).postStateHash);assert.equal(row.replayedJournal,row.receipts.at(-1).journalHash);
    if(name==='observed')assert.deepEqual(row.receipts.map(r=>r.journalHash),[sel.actual,...follow].map(r=>r.journalHash));
    const request=queue.prepare('SELECT l.status FROM line_request l JOIN job j ON j.id=l.job WHERE j.version=? AND j.id=? AND l.start=?')
      .get(version,p.job,line.leaf);assert(request);
    sides[name]={point:p.point,distance:name==='observed'?sel.best.originalDistance:sel.best.alternativeDistance,
      lead:p.receipt.proposal.parameters.leadingModelId,receipt:row.receipts[0].journalHash,job:p.job,opening:p.opening,
      handoff:row.receipts[1].journalHash,reply:row.replayedJournal,replyState:row.replayedState,studyLeaf:line.leaf,queue:request.status};
  }
  return {task:sel.task,unit:sel.src.unit,side:sel.src.side,revision:sel.src.actionRevision,marker:sel.best.marker,
    scoreIf:sel.best.pattern.scores,requiredControlChanges:sel.best.pattern.changes,job:sides.alternative.job,...sides,
    originalClockReply:{revision:follow[1].postStateRevision,side:follow[1].applyingSeatKey,unit:follow[1].action.pieceId,point:point(follow[1])},
    controlProved:false,optimalPlayProved:false,trainingTruth:false};
}
async function run(){
  assert.equal(process.env.POLAND_SEARCH_RELEASE,'v2');
  const plan=read('score-tasks-round-2.public.json'),sel=selectOpening(plan),follow=referenceEdges(plan,sel);
  const {room}=restoreEquippedPolandRoom(),cold=restoreEquippedPolandRoom({reuse:false}).room;
  const prefix=Array.from({length:sel.src.revision},(_,i)=>step(i+1).receipt);
  const restored=cold.engine.replay({initialEnvelope:cold.initial,journal:prefix});
  assert(restored.ok,JSON.stringify(restored.error));const root=restored.envelope;
  assert.equal(root.journalHeadHash,sel.src.journal);assert.equal(root.stateHash,sel.src.state);
  const rows={},existing=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
  for(const name of ['observed','alternative']){
    const p=sel[name],line=studyLine(p,sel,follow);
    const receipts=[];let env=root;
    for(const [i,reference] of [p.receipt,...follow].entries()){
      let r=name==='observed'?reference:existing?.task===sel.task?existing[name]?.receipts?.[i]:null;
      if(!r){
        const d=room.menu(env);assert.equal(d.side,reference.applyingSeatKey);
        r=room.commit(env,d,reference.proposal,'score-opening-'+sel.task+'-'+i).receipt;
      }
      receipts.push(r);
      const replay=cold.engine.replay({initialEnvelope:env,journal:[r]});
      assert(replay.ok,JSON.stringify(replay.error));assert.equal(replay.appliedCount,1);env=replay.envelope;
      assert.equal(env.journalHeadHash,r.journalHash);assert.equal(env.stateHash,r.postStateHash);
      console.log(name,r.postStateRevision,r.action.actionType,r.journalHash);
    }
    originalPath(plan,sel,p,follow,receipts);
    rows[name]={job:p.job,studyLeaf:line.leaf,receipts,replayedState:env.stateHash,replayedJournal:env.journalHeadHash};
  }
  const queue=openQueue();
  try{
    for(const r of Object.values(rows))assert(requestContinuation(queue,r.job,r.studyLeaf));
    writeJson(file,{version:solverVersion(),binding:plan.binding,task:sel.task,goalJournal:plan.goalJournal,scoreJournal:plan.scoreJournal,
      controlJournal:plan.controlJournal,sourceJournal:sel.src.journal,marker:sel.best.marker,requiredControlChanges:sel.best.pattern.changes,
      scoreIf:sel.best.pattern.scores,fixedPriorScores:plan.fixedPriorScores,fixedDestroyedSupplyVp:plan.fixedDestroyedSupplyVp,...rows,
      controlProved:false,optimalPlayProved:false,trainingTruth:false});
    const result=openingScoreComparison(plan,queue,solverVersion());
    console.log(JSON.stringify({marker:result.marker,scoreIf:result.scoreIf,reply:result.originalClockReply,observed:result.observed.point,alternative:result.alternative.point}));
  }finally{queue.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run();
