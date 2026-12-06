import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

const flatSides=new Set(['top','bottom','left','right']);
const horizontal=side=>side==='top'||side==='bottom';

export function endpointAt(region,x,y){
  const [w,h]=region.board;
  if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||x<0||x>w||y<0||y>h)return null;
  const along=horizontal(region.side)?x:y;
  const depth={left:x,right:w-x,bottom:y,top:h-y}[region.side];
  const span=horizontal(region.side)?w:h,normal=horizontal(region.side)?h:w;
  const nearest=Math.max(region.entryAlong[0]-along,0,along-region.entryAlong[1]);
  const squared=nearest**2+(depth-region.startDepth)**2;
  if(squared>region.radiusSquared)return 'out_of_range';
  if(Math.min(along,span-along,depth,normal-depth)<region.inset)return 'base_outside_board';
  return 'needs_referee';
}

// All starts lie on the pinned native straight entry interval. The sum of any
// canonical path's segment lengths is at least its straight-line displacement.
// The native speed test rounds the total once. For integer coordinates,
// round(sqrt(n)) <= L is equivalent to n <= L*(L+1).
function alongRange(region,depth){
  const span=horizontal(region.side)?region.board[0]:region.board[1];
  const square=region.radiusSquared-(depth-region.startDepth)**2;
  if(square<0)return null;
  const reach=Math.floor(Math.sqrt(square));
  return [Math.max(region.inset,region.entryAlong[0]-reach),Math.min(span-region.inset,region.entryAlong[1]+reach)];
}

export function deploymentEndpointRegion(domain,edge,proof){
  const native=domain?.sourceDomain?.sourceDomain,c=domain?.constraints;
  if(!flatSides.has(edge?.side)||edge.kind==='unit_base_perimeter'||!proof||
    native?.executorId!=='starcraft-tmg-official-selected-roster-spatial-action-runtime-v1'||
    native.actionType!=='deploy'||domain.parameterSchema?.coordinateUnit!=='milli-inch')return null;
  for(const key of ['modelProfiles','entrySegments','maxDistanceMilliInches','battlefieldWidthMilliInches','battlefieldHeightMilliInches'])
    assert.deepEqual(c[key],native.constraints[key]);
  assert.equal(proof.unit,domain.pieceId);assert.equal(proof.entry,edge.segmentId);
  const profiles=c.modelProfiles,shape=m=>[m.baseShape,m.baseWidthMilliInches,m.baseDepthMilliInches,m.localVerticesMilliInches??null];
  if(!profiles.length||profiles.some(m=>hash(shape(m))!==hash(shape(profiles[0]))))return null;
  const lead=profiles[0],board=[c.battlefieldWidthMilliInches,c.battlefieldHeightMilliInches];
  const entryAlong=proof.entryInterval,startDepth=proof.entryDepth;
  const max=c.maxDistanceMilliInches+proof.tolerance,radiusSquared=max*(max+1);
  if(![...board,...entryAlong,startDepth,max,radiusSquared].every(Number.isSafeInteger)||startDepth>0||
    proof.tolerance!==1||Math.max(...board,max)>1000000)return null;
  // Round leader bases have a rotation-invariant board inset. For other
  // outlines this certificate uses just travel and the on-board center grid.
  const inset=lead.baseShape==='round'?Math.max(0,Math.round(lead.baseWidthMilliInches/2)-proof.tolerance):0;
  const span=horizontal(edge.side)?board[0]:board[1],normal=horizontal(edge.side)?board[1]:board[0];
  const total=(span+1)*(normal+1);
  const region={schema:'poland-deployment-center-reach/v1',root:proof.parent,binding:proof.binding,state:proof.source,
    menu:proof.legalSpace,domain:domain.domainId,unit:domain.pieceId,entry:edge.segmentId,side:edge.side,
    leaders:profiles.map(m=>m.modelId),board,entryAlong,startDepth,speed:c.maxDistanceMilliInches,tolerance:proof.tolerance,
    radiusSquared,inset,total,retained:0,excluded:0};
  for(let depth=inset;depth<=Math.min(normal-inset,startDepth+max);depth++){
    const [lo,hi]=alongRange(region,depth);region.retained+=Math.max(0,hi-lo+1);
  }
  region.excluded=total-region.retained;
  return {...region,digest:hash(region)};
}

// Count the same lattice by columns using the native rounded metric and a
// monotone binary search, independently of the row sweep and squared cutoff.
export function auditEndpointRegion(r){
  const span=horizontal(r.side)?r.board[0]:r.board[1],normal=horizontal(r.side)?r.board[1]:r.board[0];
  let total=0;
  for(let along=r.inset;along<=span-r.inset;along++){
    const nearest=Math.max(r.entryAlong[0]-along,0,along-r.entryAlong[1]);
    const possible=depth=>Math.round(Math.hypot(nearest,depth-r.startDepth))<=r.speed+r.tolerance;
    if(!possible(r.inset))continue;
    let lo=r.inset,hi=normal-r.inset;
    while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(possible(mid))lo=mid;else hi=mid-1;}
    total+=lo-r.inset+1;
  }
  assert.equal(total,r.retained);assert.equal(total+r.excluded,r.total);
  return total;
}

function gcd(a,b){while(b){const rem=a%b;a=b;b=rem;}return a;}

// Visit every retained center without allocating the two-dimensional board.
// A coprime step spreads successive budgets across distant parts of the region.
export function endpointGridPoint(r,rank){
  const count=r.retained;
  assert(Number.isSafeInteger(rank)&&rank>=0&&rank<count);
  let stride=Math.max(1,Math.floor(count*0.61803398875));while(gcd(stride,count)!==1)stride++;
  let ordinal=Number((BigInt(Math.floor(count/2))+BigInt(rank)*BigInt(stride))%BigInt(count));
  const [w,h]=r.board,normal=horizontal(r.side)?h:w;
  for(let depth=r.inset;depth<=Math.min(normal-r.inset,r.startDepth+r.speed+r.tolerance);depth++){
    const [lo,hi]=alongRange(r,depth),width=Math.max(0,hi-lo+1);
    if(ordinal>=width){ordinal-=width;continue;}
    const along=lo+ordinal;
    const x=r.side==='left'?depth:r.side==='right'?w-depth:along;
    const y=r.side==='bottom'?depth:r.side==='top'?h-depth:along;
    assert.equal(endpointAt(r,x,y),'needs_referee');
    return {xMilliInches:x,yMilliInches:y};
  }
  throw Error('Endpoint rank exceeds audited region');
}
