import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolveOfficialSelectedRosterDeployStartV1 as startFor} from '../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {createOfficialModelBaseFootprintV1 as footprint,OFFICIAL_PHYSICAL_GEOMETRY_TOLERANCE_MILLI_INCHES_V1 as tol}
  from '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const nativeSources={
  '../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs':'c9f40c14de242c4e46edfb783a6eba25716d57efe8db567fda0948c4bdd6f75c',
  '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs':'65f540f327ab7d8ae2b583ec30a96622db2f09f1f9c126c3d61ec08877210ab3'
};
const sourceMatches=Object.entries(nativeSources).every(([file,digest])=>
  createHash('sha256').update(fs.readFileSync(new URL(file,import.meta.url))).digest('hex')===digest);

// For one rigid placement, all final base coordinates shift by the same dx,dy.
// Intersect the board inequalities for EVERY placed model, the official entry
// interval for the leader, and the one-segment native movement-distance limit.
// Remaining points still need the full terrain/roster/other-model adjudication.
export function gridBoundary(state,domain,edge,base,window,receipt) {
  const action=receipt.action?.sourceAction?.sourceAction,plan=action?.spatialPlan,p=base.parameters;
  if(!sourceMatches||!['top','bottom','left','right'].includes(edge.side)||edge.kind==='unit_base_perimeter'
    ||action?.executorId!=='starcraft-tmg-official-selected-roster-spatial-action-runtime-v1'||action.actionType!=='deploy'
    ||!plan?.fullBaseBoundaryAndSweptPathChecked||!plan.completeFormationPlacementChecked
    ||p.path.length!==1||plan.canonicalPath.points.length!==2||receipt.proposalHash!==hash(base))return null;
  const c=domain.constraints,width=c.battlefieldWidthMilliInches,height=c.battlefieldHeightMilliInches;
  assert.equal(Math.round(1000*state.board.widthInches),width);assert.equal(Math.round(1000*state.board.heightInches),height);
  const actor=state.pieces.find(v=>v.id===domain.pieceId),lead=p.path[0];
  const poses=[{...lead,modelId:p.leadingModelId},...p.placements];
  const models=poses.map(pose=>{
    const model=actor.models.find(m=>m.id===pose.modelId);
    const f=footprint({piece:actor,model,dataBundle:state.officialModelBaseGeometryDataBundle,position:pose});
    if(f.shape==='round'){
      const r=f.radiusMilliInches,x=f.center.xMilliInches,y=f.center.yMilliInches;
      return {model:model.id,geometry:f.footprintHash,xMin:x-r,xMax:x+r,yMin:y-r,yMax:y+r};
    }
    // Axis-aligned integer/half-integer vertices translate exactly in the
    // frozen six-decimal native vertex representation. Other shapes fall back.
    if(!['rectangle','orthogonal_cross','measured_contour'].includes(f.shape)||f.rotationDegrees!==0
      ||!f.vertices.every(v=>Number.isInteger(2*v.xMilliInches)&&Number.isInteger(2*v.yMilliInches)))return null;
    const xs=f.vertices.map(v=>v.xMilliInches),ys=f.vertices.map(v=>v.yMilliInches);
    return {model:model.id,geometry:f.footprintHash,xMin:Math.min(...xs),xMax:Math.max(...xs),yMin:Math.min(...ys),yMax:Math.max(...ys)};
  });
  if(models.some(m=>!m))return null;
  const minDx=Math.ceil(-tol-Math.min(...models.map(m=>m.xMin))),maxDx=Math.floor(width+tol-Math.max(...models.map(m=>m.xMax)));
  const minDy=Math.ceil(-tol-Math.min(...models.map(m=>m.yMin))),maxDy=Math.floor(height+tol-Math.max(...models.map(m=>m.yMax)));
  const horizontal=edge.side==='top'||edge.side==='bottom',reversed=edge.side==='top'||edge.side==='right';
  const minAlong=horizontal?minDx:minDy,maxAlong=horizontal?maxDx:maxDy;
  const minNormal=horizontal?minDy:minDx,maxNormal=horizontal?maxDy:maxDx;
  const depth={left:lead.xMilliInches,right:width-lead.xMilliInches,top:height-lead.yMilliInches,bottom:lead.yMilliInches}[edge.side];
  const along=p.entryAlongEdgeMilliInches;
  if(depth!==window.anchorDepth||along!==window.anchorAlong)return null;
  const leadProfile=c.modelProfiles.find(m=>m.modelId===p.leadingModelId);
  function validEntry(a){
    try{startFor(domain,edge,a,leadProfile);return true;}
    catch(error){if(error.message.includes('SELECTED_SPATIAL_ENTRY_POINT_INVALID'))return false;throw error;}
  }
  // The pinned straight-edge start function permits one inclusive interval.
  function endPoint(edgePoint){
    let good=along,bad=edgePoint;
    if(validEntry(bad))return bad;
    while(Math.abs(good-bad)>1){const mid=Math.floor((good+bad)/2);if(validEntry(mid))good=mid;else bad=mid;}
    return good;
  }
  const start=startFor(domain,edge,along,leadProfile),signedStart=plan.canonicalPath.points[0];
  assert.equal(start.xMilliInches,signedStart.xMilliInches);assert.equal(start.yMilliInches,signedStart.yMilliInches);
  const entry=[endPoint(window.start),endPoint(window.end)];
  const entryDepth={left:start.xMilliInches,right:width-start.xMilliInches,top:height-start.yMilliInches,bottom:start.yMilliInches}[edge.side];
  assert(entryDepth<=0);
  const lateralOffset=(horizontal?lead.xMilliInches:lead.yMilliInches)-along;
  const distance=d=>Math.round(Math.hypot(lateralOffset,d-entryDepth));
  assert.equal(distance(depth),plan.canonicalPath.distanceMilliInches);
  assert.equal(c.maxDistanceMilliInches,Math.round(plan.speedAllowanceInches*1000));
  let maxDepth=window.maximumDepth;
  while(maxDepth>=0&&distance(maxDepth)>c.maxDistanceMilliInches+tol)maxDepth--;
  const board={start:along+minAlong,end:along+maxAlong,
    minimumDepth:depth+(reversed?-maxNormal:minNormal),maximumDepth:depth+(reversed?-minNormal:maxNormal)};
  const inside={side:edge.side,start:Math.max(window.start,entry[0],board.start),end:Math.min(window.end,entry[1],board.end),
    minimumDepth:Math.max(0,board.minimumDepth),maximumDepth:Math.min(window.maximumDepth,board.maximumDepth,maxDepth),anchorDepth:depth,anchorAlong:along};
  assert(inside.start<=along&&along<=inside.end&&inside.minimumDepth<=depth&&depth<=inside.maximumDepth);
  inside.total=(inside.end-inside.start+1)*(inside.maximumDepth-inside.minimumDepth+1);
  const body={schema:'poland-fixed-formation-necessary-bounds/v1',source:receipt.preStateHash,binding:receipt.matchBindingHash,
    parent:receipt.previousJournalHash,receipt:receipt.journalHash,action:receipt.proposalHash,legalSpace:receipt.legalSpaceHash,
    unit:domain.pieceId,entry:edge.segmentId,window,inside,board,entryInterval:entry,entryDepth,lateralOffset,
    speed:c.maxDistanceMilliInches,maximumDepthBySpeed:maxDepth,tolerance:tol,models,boardSize:[width,height],sources:nativeSources,
    excluded:window.total-inside.total};
  return {...body,digest:hash(body)};
}
export const insideGridBoundary=(r,p)=>p.along>=r.start&&p.along<=r.end&&p.depth>=r.minimumDepth&&p.depth<=r.maximumDepth;
