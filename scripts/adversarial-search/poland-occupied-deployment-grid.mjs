import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createOfficialModelBaseFootprintV1 as footprint,doOfficialPhysicalFootprintsOverlapV1 as nativeOverlap} from '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {placementWindow} from './poland-deployment-grid.mjs';
import {gridBoundary} from './poland-grid-bound.mjs';

function holesAt(region,row,transpose=false){
  const box=region.inside,low=transpose?box.minimumDepth:box.start,high=transpose?box.maximumDepth:box.end;
  const spans=[];
  for(const disk of region.disks){
    const center=transpose?disk.depth:disk.along,offset=row-(transpose?disk.along:disk.depth);
    if(Math.abs(offset)>=disk.radius)continue;
    let reach=Math.floor(Math.sqrt(disk.radius**2-offset**2));
    while(Math.hypot(reach,offset)>=disk.radius)reach--;
    while(Math.hypot(reach+1,offset)<disk.radius)reach++;
    const a=Math.max(low,center-reach),b=Math.min(high,center+reach);
    if(a<=b)spans.push([a,b]);
  }
  const merged=[];
  for(const span of spans.sort((a,b)=>a[0]-b[0])){
    const last=merged.at(-1);
    if(last&&span[0]<=last[1]+1)last[1]=Math.max(last[1],span[1]);
    else merged.push(span);
  }
  return merged;
}
function occupied(region,transpose){
  const b=region.inside,lo=transpose?b.start:b.minimumDepth,hi=transpose?b.end:b.maximumDepth;
  let n=0;
  for(let row=lo;row<=hi;row++)for(const [a,b] of holesAt(region,row,transpose))n+=b-a+1;
  return n;
}
export function openAtDepth(region,depth){
  const b=region.inside;if(depth<b.minimumDepth||depth>b.maximumDepth)return [];
  const open=[];let lo=b.start;
  for(const [a,z] of holesAt(region,depth)){if(lo<a)open.push([lo,a-1]);lo=z+1;}
  if(lo<=b.end)open.push([lo,b.end]);return open;
}
// Rigid translations preserve every footprint offset. A round moving base and a
// standing round base exclude a disk in the two input coordinates. Other shapes,
// terrain and swept paths can still rule out retained points.
export function occupiedFormationGrid(state,space,r){
  const base=r.proposal,d=space.parameterDomains.find(d=>d.domainId===base.domainId);
  if(!d||d.actionType!=='deploy'||r.legalSpaceHash!==space.legalSpaceHash)return null;
  assert.equal(space.stateHash,r.preStateHash);assert.equal(space.matchBindingHash,r.matchBindingHash);
  const ps=base.parameters,e=d.constraints.entrySegments.find(e=>e.segmentId===ps.entrySegmentId);
  if(!e)return null;
  const window=placementWindow(d,e,base),proof=gridBoundary(state,d,e,base,window,r);
  if(!proof)return null;
  const dataBundle=state.officialModelBaseGeometryDataBundle,actor=state.pieces.find(p=>p.id===d.pieceId);
  const poses=[{...ps.path.at(-1),modelId:ps.leadingModelId},...ps.placements];
  if(poses.some(p=>p.elevation!=='ground'||p.supportTerrainIds?.length))return null;
  const moving=poses.map(position=>footprint({dataBundle,piece:actor,model:actor.models.find(m=>m.id===position.modelId),position}));
  const standing=state.pieces.filter(p=>p.id!==actor.id&&p.isOnField===true&&p.isDestroyed!==true&&p.currentModels>0)
    .flatMap(piece=>piece.models.filter(m=>m.isOnField!==false&&m.isDestroyed!==true&&m.elevation==='ground')
      .map(model=>footprint({dataBundle,piece,model})));
  const horizontal=e.side==='bottom'||e.side==='top',sign=e.side==='right'||e.side==='top'?-1:1,disks=[],pairs=[];
  for(const model of moving)for(const blocker of standing){
    if(model.shape!=='round'||blocker.shape!=='round')continue;
    const dx=blocker.center.xMilliInches-model.center.xMilliInches,dy=blocker.center.yMilliInches-model.center.yMilliInches;
    const disk={model:model.objectId,blocker:blocker.objectId,along:window.anchorAlong+(horizontal?dx:dy),
      depth:window.anchorDepth+sign*(horizontal?dy:dx),radius:model.radiusMilliInches+blocker.radiusMilliInches-proof.tolerance};
    assert([disk.along,disk.depth,disk.radius].every(Number.isSafeInteger)&&disk.radius>0);
    disks.push(disk);pairs.push({model,blocker});
  }
  const region={inside:proof.inside,disks};
  const collisionExcluded=occupied(region,false);
  assert.equal(occupied(region,true),collisionExcluded);
  const depth=window.anchorDepth,open=openAtDepth(region,depth),blocked=holesAt(region,depth);
  // Independently enumerate the entire observed depth with the official footprint
  // predicate and the translated model centers. This also verifies tangencies.
  let cursor=0;
  for(let a=proof.inside.start;a<=proof.inside.end;a++){
    while(cursor<blocked.length&&blocked[cursor][1]<a)cursor++;
    const predicted=cursor<blocked.length&&blocked[cursor][0]<=a;
    const shift=a-window.anchorAlong;
    const actual=pairs.some(({model,blocker})=>nativeOverlap({...model,center:{
      xMilliInches:model.center.xMilliInches+(horizontal?shift:0),
      yMilliInches:model.center.yMilliInches+(horizontal?0:shift)}},blocker));
    assert.equal(actual,predicted,'Native overlap differs at '+a);
  }
  assert(open.some(([a,b])=>a<=window.anchorAlong&&window.anchorAlong<=b),'Signed base was excluded');
  const body={source:proof.source,parent:proof.parent,menu:proof.legalSpace,receipt:r.journalHash,action:r.proposalHash,binding:proof.binding,
    unit:proof.unit,entry:proof.entry,boundaryDigest:proof.digest,window,inside:proof.inside,boardExcluded:proof.excluded,
    disks,collisionExcluded,remaining:proof.inside.total-collisionExcluded,
    slice:{depth,blocked,open,nativeChecked:proof.inside.end-proof.inside.start+1}};
  assert.equal(body.boardExcluded+body.collisionExcluded+body.remaining,window.total);
  return {...body,digest:hash(body)};
}
