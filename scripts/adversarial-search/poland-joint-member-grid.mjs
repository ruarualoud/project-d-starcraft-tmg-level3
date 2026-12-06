import assert from 'node:assert/strict';
import {memberRegion,memberCounts,memberPoint,memberVerdict} from './poland-deployment-member-grid.mjs';

export function jointMemberRegions(lane,members){
  assert.equal(members.length,2);
  assert(members[0]<members[1],'Joint member IDs must be distinct and canonical');
  const regions=members.map((id,i)=>memberRegion(lane,lane.base,id,members[1-i]));
  if(regions.some(r=>!r))return null;
  const counts=regions.map(memberCounts);
  const total=BigInt(regions[0].total)*BigInt(regions[1].total);
  const product=BigInt(counts[0].retained)*BigInt(counts[1].retained);
  return {regions,counts,total,product};
}

export function jointMemberVerdict(regions,points){
  for(let i=0;i<2;i++){
    const verdict=memberVerdict(regions[i],...points[i]);
    if(verdict!=='needs_referee')return verdict;
  }
  const distance=Math.hypot(points[0][0]-points[1][0],points[0][1]-points[1][1]);
  const touching=regions[0].moving.radius+regions[1].moving.radius-regions[0].tolerance;
  return distance<touching?'moving_bases_overlap':'needs_referee';
}

// This is a bijection on the complete ordered Cartesian product. At a fixed
// left rank, incrementing the quotient visits every right rank once.
export function jointMemberRanks(index,left,right){
  assert(typeof index==='bigint'&&index>=0n&&index<left*right);
  const a=index%left,b=(index/left+a+right/3n)%right;
  return [Number(a),Number(b)];
}

export function jointMemberInput(lane,members,index){
  assert(Number.isSafeInteger(index)&&index>=0);
  const bound=jointMemberRegions(lane,members);if(!bound)return null;
  const {regions,counts,total,product}=bound,rank=BigInt(index)-1n;
  if(rank>=product)return null;
  // Start with a simultaneous exchange, then cover the independent grids.
  // An anchor can also occur in the enumeration. Its receipt is deduplicated.
  const ranks=index===0?null:jointMemberRanks(rank,...counts.map(c=>BigInt(c.retained)));
  const points=ranks?regions.map((r,i)=>memberPoint(r,counts[i],ranks[i])):
    [regions[1].moving,regions[0].moving].map(m=>[m.x,m.y]);
  const verdict=jointMemberVerdict(regions,points);
  const ps=lane.base.parameters;
  const placements=ps.placements.map(m=>{
    const i=members.indexOf(m.modelId);if(i<0)return m;
    return {...m,xMilliInches:points[i][0],yMilliInches:points[i][1]};
  });
  const proposal={...lane.base,parameters:{...ps,placements}};
  return {proposal,method:'joint_member_grid',unit:lane.proof.unit,entry:lane.proof.entry,leader:ps.leadingModelId,
    jointGrid:{base:lane.proof.action,members,index,ranks,points,verdict,
      regions:regions.map(r=>r.digest),retainedPerMember:counts.map(c=>c.retained),
      orderedPairs:total.toString(),beforeMutualOverlap:product.toString(),excludedByFixedModelsAndBoundary:(total-product).toString()}};
}
