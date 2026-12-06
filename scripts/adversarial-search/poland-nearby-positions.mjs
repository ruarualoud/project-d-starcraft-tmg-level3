export function proposalPointInches(parameters){
  const point=parameters?.coordinate??parameters?.path?.at(-1);
  return point?[point.xMilliInches/1000,point.yMilliInches/1000]:null;
}

function radicalInverse(n,base){
  let factor=1,value=0;
  while(n>0){factor/=base;value+=factor*(n%base);n=Math.floor(n/base);}
  return value;
}

// Propose in the referee's integer milli-inch coordinates. Legality and
// valuation are decided independently for each resulting path and formation.
export function nearbyPosition(base,index){
  if(!Number.isSafeInteger(index)||index<1)throw Error('Positive position index required');
  const p=base.parameters,lead=p?.path?.at(-1);
  if(!p?.coordinate&&(!lead||!Array.isArray(p.placements)))return null;
  const radius=1000*Math.sqrt(radicalInverse(index,2)),angle=2*Math.PI*radicalInverse(index,3);
  const dx=Math.round(radius*Math.cos(angle)),dy=Math.round(radius*Math.sin(angle));
  if(p.coordinate){
    const {xMilliInches,yMilliInches}=p.coordinate;
    return {...base,parameters:{...p,coordinate:{...p.coordinate,xMilliInches:xMilliInches+dx,yMilliInches:yMilliInches+dy}}};
  }
  const mode=p.placements.length?(index-1)%4:0;
  const moveLeader=mode===0||mode===2;
  const shift=(point,x,y)=>({...point,xMilliInches:point.xMilliInches+x,yMilliInches:point.yMilliInches+y});
  const rotate=(point,theta)=>{
    const x=point.xMilliInches-lead.xMilliInches,y=point.yMilliInches-lead.yMilliInches;
    return {...point,xMilliInches:lead.xMilliInches+Math.round(x*Math.cos(theta)-y*Math.sin(theta)),
      yMilliInches:lead.yMilliInches+Math.round(x*Math.sin(theta)+y*Math.cos(theta))};
  };
  const theta=(radicalInverse(index,5)-0.5)*Math.PI/2;
  const placements=p.placements.map((point,i)=>{
    if(mode===3)return i===Math.floor((index-1)/4)%p.placements.length?shift(point,dx,dy):point;
    const member=mode===0?point:rotate(point,theta);
    return moveLeader?shift(member,dx,dy):member;
  });
  const target=moveLeader?shift(lead,dx,dy):lead;
  return {...base,parameters:{...p,path:[...p.path.slice(0,-1),target],placements}};
}

// Alternate local formation changes with a placement anywhere along an entry
// segment. Each segment uses its own sequence so both sides of a corner vary.
export function replyPosition(base,domain,ordinal){
  const entries=domain.constraints?.entrySegments;
  if(domain.actionType!=='deploy'||!entries?.length)return nearbyPosition(base,ordinal);
  if(ordinal%3)return nearbyPosition(base,ordinal-Math.floor(ordinal/3));
  const index=ordinal/3-1,edge=entries[index%entries.length];
  const n=1+Math.floor(index/entries.length),c=domain.constraints;
  const fraction=radicalInverse(n,2),depth=Math.round(c.maxDistanceMilliInches*radicalInverse(n,3));
  const along=Math.round(1000*(edge.startInches+(edge.endInches-edge.startInches)*fraction));
  const p=base.parameters,lead=p.path.at(-1);
  const x=edge.side==='left'?depth:edge.side==='right'?c.battlefieldWidthMilliInches-depth:along;
  const y=edge.side==='bottom'?depth:edge.side==='top'?c.battlefieldHeightMilliInches-depth:along;
  const translate=pt=>({...pt,xMilliInches:pt.xMilliInches+x-lead.xMilliInches,yMilliInches:pt.yMilliInches+y-lead.yMilliInches});
  return {...base,parameters:{...p,entrySegmentId:edge.segmentId,entryAlongEdgeMilliInches:along,
    path:p.path.map(translate),placements:p.placements.map(translate)}};
}
