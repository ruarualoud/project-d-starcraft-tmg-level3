import assert from 'node:assert/strict';
import fs from 'node:fs';
import {directory} from './poland-budget-root.mjs';
import {indexedOriginalReceipt} from './poland-original-graph-replay.mjs';
import {gridBoundary} from './poland-grid-bound.mjs';
import {gridPoint,placementWindow,translateEntry} from './poland-deployment-grid.mjs';

const match=new URL('equipped-match/',directory);
const read=f=>JSON.parse(fs.readFileSync(new URL(f,match)));
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

function hasAncestor(graph,leaf,ancestor){
  let id=leaf;
  while(id!==ancestor&&graph.parents.has(id))id=graph.parents.get(id).p.journal;
  return id===ancestor;
}

// The two scored branches justify probing this marker. They do not score the new deployment.
export function checkedDeploymentGoal(graph,g){
  const {root}=graph.data,move=indexedOriginalReceipt(root,g.move),pass=indexedOriginalReceipt(root,g.pass);
  assert.equal(move.previousJournalHash,g.parent);assert.equal(pass.previousJournalHash,g.parent);
  assert.equal(pass.action.actionType,'pass');assert(['run','move'].includes(move.action.actionType));
  assert.equal(move.applyingSeatKey,g.side);assert.equal(move.action.pieceId,g.unit);
  for(const [leaf,ancestor] of [[g.end,g.score],[g.score,g.control],[g.control,g.move],[g.reference,g.referenceControl],[g.referenceControl,g.pass]]){
    assert(hasAncestor(graph,leaf,ancestor),'objective witness is on another branch');
  }
  const markerAt=id=>indexedOriginalReceipt(root,id).events.find(e=>e.type==='mission_marker_control_determined')
    .markerResults.find(m=>m.markerNumber===g.marker);
  const from=markerAt(g.referenceControl),to=markerAt(g.control);
  assert(to.isActivated&&from.isActivated);assert.notEqual(from.nextControlSideKey,g.side);assert.equal(to.nextControlSideKey,g.side);
  const event=indexedOriginalReceipt(root,g.score).events.find(e=>e.type==='mission_victory_points_scored');
  assert(event.breakdowns[g.side].objectiveRows.some(x=>x.markerNumber===g.marker&&x.vp>0));
  const end=graph.data.endings.find(e=>e.journal===g.end),ref=graph.data.endings.find(e=>e.journal===g.reference);
  assert(end&&ref&&end.round===event.round);assert.deepEqual(end.scores,event.resultingScores);
  return {from:from.nextControlSideKey,to:to.nextControlSideKey,referenceScores:ref.scores,scores:end.scores};
}
export function deploymentGoals(graph,side){
  const folder=new URL('score-counterplay/',match),goals=[];
  if(!fs.existsSync(folder))return goals;
  for(const name of fs.readdirSync(folder).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort()){
    const doc=read('score-counterplay/'+name);assert.equal(doc.root,graph.data.root);assert.equal(doc.binding,graph.data.binding);
    for(const line of doc.lines){
      const move=line.steps[0],end=line.steps.at(-1)?.journal,control=line.control?.journal,score=line.score?.journal;
      if(!line.terminal||move.side!==side||!graph.data.endings.some(e=>e.journal===end)||!control||!score)continue;
      if(!line.score.breakdowns[side].objectiveRows.some(x=>x.markerNumber===line.marker&&x.vp>0)||
        !doc.witness.markers.some(m=>m.number===line.marker&&m.owner!==side)||
        !line.control.markers.some(m=>m.number===line.marker&&m.owner===side))continue;
      const goal={side,unit:line.unit,marker:line.marker,parent:doc.parent,move:move.journal,end,control,score,
        pass:graph.rows.get(doc.parent).actions.find(a=>a.action===doc.witness.pass).outcomes[0].child,
        reference:doc.witness.end,referenceControl:doc.witness.control};
      checkedDeploymentGoal(graph,goal);goals.push(goal);
    }
  }
  return goals;
}

// At a fixed orientation, a rigid translation preserves all offsets. For each member
// project the marker onto the necessary rectangle, then choose the nearest centre.
export function scoreGuidedInput(graph,state,space,goal,baseReceipt,rank){
  const r=indexedOriginalReceipt(graph.data.root,baseReceipt);assert(r);
  assert.equal(r.previousJournalHash,graph.data.root);assert.equal(r.preStateHash,space.stateHash);
  assert.equal(r.matchBindingHash,space.matchBindingHash);assert.equal(r.legalSpaceHash,space.legalSpaceHash);
  assert.equal(r.action.pieceId,goal.unit);assert.equal(r.applyingSeatKey,goal.side);
  const base=r.proposal,p=base.parameters,domain=space.parameterDomains.find(d=>d.domainId===base.domainId);
  const edge=domain.constraints.entrySegments.find(e=>e.segmentId===p.entrySegmentId);
  const bound=gridBoundary(state,domain,edge,base,placementWindow(domain,edge,base),r);
  if(!bound||rank>=bound.inside.total)return null;
  const marker=state.officialMissionMarkerPlacement.missionMarkers.find(m=>m.number===goal.marker);assert(marker);
  const x=Math.round(marker.coordinate.x*1000),y=Math.round(marker.coordinate.y*1000),win=bound.inside;
  const horizontal=edge.side==='top'||edge.side==='bottom',sign=edge.side==='top'||edge.side==='right'?-1:1;
  const poses=[p.path.at(-1),...p.placements];
  const shift=(along,depth)=>{const a=along-win.anchorAlong,n=(depth-win.anchorDepth)*sign;return horizontal?[a,n]:[n,a]};
  const distance=(along,depth)=>{
    const [dx,dy]=shift(along,depth);
    return Math.min(...poses.map(m=>(m.xMilliInches+dx-x)**2+(m.yMilliInches+dy-y)**2));
  };
  const targets=poses.map(m=>{
    const dx=x-m.xMilliInches,dy=y-m.yMilliInches;
    const along=clamp(win.anchorAlong+(horizontal?dx:dy),win.start,win.end);
    const depth=clamp(win.anchorDepth+sign*(horizontal?dy:dx),win.minimumDepth,win.maximumDepth);
    return {along,depth,distance:distance(along,depth)};
  }).sort((a,b)=>a.distance-b.distance||a.along-b.along||a.depth-b.depth);
  const target=targets[0],point=gridPoint({...win,anchorAlong:target.along,anchorDepth:target.depth},rank);
  const proposal=translateEntry(base,domain,edge,point);
  return {proposal,method:'scored_marker_deployment',unit:goal.unit,entry:edge.segmentId,leader:p.leadingModelId,
    objective:{goal,base:r.proposalHash,baseReceipt,bound:bound.digest,rank,...point,target:[x,y],
      previousDistanceSquared:distance(win.anchorAlong,win.anchorDepth),distanceSquared:distance(point.along,point.depth)}};
}
export function nextScoreGuidedInput(graph,state,space,attempts){
  const catalog=read('original-deployment-coverage.public.json'),candidates=[];
  assert.equal(catalog.root,graph.data.root);assert.equal(catalog.legalSpace,space.legalSpaceHash);
  for(const goal of deploymentGoals(graph,space.sideKey)){
    for(const group of catalog.rows.filter(g=>g.unit===goal.unit)){
      const prior=attempts.filter(a=>a.objective?.goal.move===goal.move&&a.entry===group.entry);
      const base=prior[0]?.objective.baseReceipt??group.actions.find(a=>a.proof)?.receipt;
      if(!base)continue;
      const input=scoreGuidedInput(graph,state,space,goal,base,prior.length);
      if(input)candidates.push(input);
    }
  }
  candidates.sort((a,b)=>a.objective.rank-b.objective.rank||a.objective.distanceSquared-b.objective.distanceSquared||
    a.objective.base.localeCompare(b.objective.base));
  return candidates[0]??null;
}
