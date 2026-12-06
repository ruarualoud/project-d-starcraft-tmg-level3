import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

// The source lane pins the exact runtime and footprint kernel. A deployment
// requires every placed follower to be wholly within the leader's coherency
// range. Other models, terrain and line-of-coherency still go to the referee.
export function memberRegion(lane,proposal,member,otherMoving=null){
  const {domain,proof}=lane,c=domain.constraints,ps=proposal.parameters;
  if(proposal.domainId!==domain.domainId||ps.entrySegmentId!==proof.entry)return null;
  const profiles=c.modelProfiles;
  if(!profiles.every(m=>m.baseShape==='round'))return null;
  const native=domain.sourceDomain?.sourceDomain;
  if(native?.actionType!=='deploy'||native.executorId!=='starcraft-tmg-official-selected-roster-spatial-action-runtime-v1')return null;
  const range=c.coherencyRangeMilliInches;
  assert.equal(range,native.constraints.coherencyRangeMilliInches);
  assert.deepEqual(profiles,native.constraints.modelProfiles);
  if(![3000,4000].includes(range)||proof.tolerance!==1)return null;
  const radii=new Map();
  for(const m of profiles){
    const model=proof.models.find(row=>row.model===m.modelId);assert(model);
    const radius=(model.xMax-model.xMin)/2;
    assert.equal(radius,(model.yMax-model.yMin)/2);assert.equal(radius,Math.round(m.baseWidthMilliInches/2));
    assert(Number.isSafeInteger(radius)&&radius>proof.tolerance);radii.set(m.modelId,radius);
  }
  const positions=[{...ps.path.at(-1),modelId:ps.leadingModelId},...ps.placements];
  assert.equal(positions.length,radii.size);assert.equal(new Set(positions.map(p=>p.modelId)).size,radii.size);
  const models=positions.map(p=>{
    assert([p.xMilliInches,p.yMilliInches].every(Number.isSafeInteger)&&radii.has(p.modelId));
    return {model:p.modelId,x:p.xMilliInches,y:p.yMilliInches,radius:radii.get(p.modelId)};
  });
  const leader=models[0],moving=models.find(m=>m.model===member);
  if(!moving||moving===leader||moving.radius>range)return null;
  if(otherMoving!==null&&(otherMoving===member||otherMoving===leader.model||!radii.has(otherMoving)))return null;
  const body={root:proof.parent,state:proof.source,binding:proof.binding,menu:proof.legalSpace,base:proof.action,
    action:hash(proposal),proof:proof.digest,unit:proof.unit,entry:proof.entry,board:proof.boardSize,tolerance:proof.tolerance,
    range,leader,moving,...(otherMoving===null?{}:{otherMoving}),fixed:models.filter(m=>m!==moving&&m.model!==otherMoving),total:(proof.boardSize[0]+1)*(proof.boardSize[1]+1)};
  return {...body,digest:hash(body)};
}

function within(r,d){return Math.max(0,d-r.leader.radius)<=r.range-r.moving.radius+r.tolerance;}
function overlaps(r,fixed,d){return d<fixed.radius+r.moving.radius-r.tolerance;}
export function memberVerdict(r,x,y){
  const [w,h]=r.board,inset=r.moving.radius-r.tolerance;
  if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||x<0||y<0||x>w||y>h)return null;
  if(x<inset||y<inset||x>w-inset||y>h-inset)return 'outside_board';
  if(!within(r,Math.hypot(x-r.leader.x,y-r.leader.y)))return 'outside_coherency';
  if(r.fixed.some(m=>overlaps(r,m,Math.hypot(x-m.x,y-m.y))))return 'base_overlap';
  return 'needs_referee';
}

// Scan in either axis. Check the endpoints using the pinned kernel's hypot
// comparison, including its floating-point behaviour for exact tangencies.
function chord(cx,cy,radius,row,test,transpose){
  const d=row-cy;
  if(Math.abs(d)>radius)return null;
  const valid=t=>test(transpose?Math.hypot(d,t):Math.hypot(t,d));
  let dx=Math.floor(Math.sqrt(radius*radius-d*d));
  while(dx>=0&&!valid(dx))dx--;
  while(valid(dx+1))dx++;
  return dx<0?null:[cx-dx,cx+dx];
}
function scan(r,transpose,visit){
  const {leader:l,moving:m}=r,outer=r.range+l.radius-m.radius+r.tolerance;
  const coord=c=>transpose?[c.y,c.x]:[c.x,c.y],[cx,cy]=coord(l);
  const [w,h]=transpose?[r.board[1],r.board[0]]:r.board,inset=m.radius-r.tolerance;
  const obstacles=r.fixed.map(f=>({xy:coord(f),radius:m.radius+f.radius-r.tolerance,f}));
  let total=0;
  for(let row=Math.max(inset,cy-outer);row<=Math.min(h-inset,cy+outer);row++){
    const span=chord(cx,cy,outer,row,d=>within(r,d),transpose);if(!span)continue;
    let begin=Math.max(inset,span[0]);const end=Math.min(w-inset,span[1]);if(begin>end)continue;
    const holes=obstacles.map(b=>chord(...b.xy,b.radius,row,d=>overlaps(r,b.f,d),transpose))
      .filter(Boolean).sort((a,b)=>a[0]-b[0]);
    for(const [lo,hi] of holes){
      if(lo>end)break;
      if(begin<lo){const stop=Math.min(end,lo-1);if(visit?.(row,begin,stop,total))return total;total+=stop-begin+1;}
      begin=Math.max(begin,hi+1);if(begin>end)break;
    }
    if(begin<=end){if(visit?.(row,begin,end,total))return total;total+=end-begin+1;}
  }
  return total;
}
export function memberCounts(region){
  const retained=scan(region,false);
  assert.equal(scan(region,true),retained);
  return {total:region.total,retained,excluded:region.total-retained};
}
export function memberPoint(region,counts,rank){
  const n=counts.retained;
  assert(Number.isSafeInteger(rank)&&rank>=0&&rank<n);
  // Use a coprime stride to cover all points exactly once over the full budget.
  const gcd=(x,y)=>{while(y){[x,y]=[y,x%y];}return x;};
  let stride=Math.max(1,Math.floor(n*0.61803398875));while(gcd(stride,n)!==1)stride++;
  const target=Number((BigInt(Math.floor(n/2))+BigInt(rank)*BigInt(stride))%BigInt(n));
  let point;
  scan(region,false,(y,lo,hi,start)=>{
    if(target>=start+hi-lo+1)return false;
    point=[lo+target-start,y];return true;
  });
  assert(point);assert.equal(memberVerdict(region,...point),'needs_referee');return point;
}
export function memberGridInput(lane,member,rank){
  const {base,proof}=lane,r=memberRegion(lane,base,member);if(!r)return null;
  const counts=memberCounts(r);if(rank>=counts.retained)return null;
  const point=memberPoint(r,counts,rank),ps=base.parameters;
  const placements=ps.placements.map(m=>m.modelId===member?{...m,xMilliInches:point[0],yMilliInches:point[1]}:m);
  return {proposal:{...base,parameters:{...ps,placements}},method:'single_member_grid',unit:proof.unit,entry:proof.entry,
    leader:ps.leadingModelId,memberGrid:{base:proof.action,member,rank,point,region:r.digest,...counts}};
}
