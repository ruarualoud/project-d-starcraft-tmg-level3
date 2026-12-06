import assert from 'node:assert/strict';

// The native placement API uses integer milli-inches. Visit the full lattice
// for one fixed path and formation without allocating the two-dimensional grid.
const orders = new Map(),ranks = new Map();
function midpointOrder(length,first) {
  const key=length+'/'+first;
  if (orders.has(key)) return orders.get(key);
  const order = new Int32Array(length), ranges = [[0,length-1]];
  for (let i=0;i<ranges.length;i++) {
    const [lo,hi] = ranges[i], mid = i===0?first:Math.floor((lo+hi)/2);
    order[i] = mid;
    if (lo < mid) ranges.push([lo,mid-1]);
    if (mid < hi) ranges.push([mid+1,hi]);
  }
  assert.equal(ranges.length,length);
  orders.set(key,order);
  return order;
}

export function placementWindow(domain, edge, base) {
  const c=domain.constraints;
  const start=Math.ceil(edge.startInches*1000),end=Math.floor(edge.endInches*1000);
  const maximumDepth=Math.min(c.maxDistanceMilliInches,
    ['left','right'].includes(edge.side)?c.battlefieldWidthMilliInches:c.battlefieldHeightMilliInches);
  for (const n of [start,end,maximumDepth]) assert(Number.isSafeInteger(n)&&n>=0);
  assert(end>=start);
  const p=base.parameters,leader=p.path.at(-1),along=p.entryAlongEdgeMilliInches;
  const depth={left:leader.xMilliInches,right:c.battlefieldWidthMilliInches-leader.xMilliInches,
    bottom:leader.yMilliInches,top:c.battlefieldHeightMilliInches-leader.yMilliInches}[edge.side];
  assert(Number.isSafeInteger(along)&&along>=start&&along<=end&&Number.isSafeInteger(depth));
  const anchorDepth=depth>=0&&depth<=maximumDepth?depth:Math.floor(maximumDepth/2);
  return {side:edge.side,start,end,maximumDepth,anchorAlong:along,anchorDepth,total:(end-start+1)*(maximumDepth+1)};
}

export function gridPoint(window, ordinal) {
  const bottom=window.minimumDepth??0,w=window.end-window.start+1,h=window.maximumDepth-bottom+1;
  assert(Number.isSafeInteger(ordinal)&&ordinal>=0&&ordinal<w*h);
  const area=k=>Math.min(w,k)*Math.min(h,k);
  let lo=1,hi=Math.max(w,h);
  while (lo<hi) {
    const k=Math.floor((lo+hi)/2);
    if (ordinal<area(k)) hi=k;
    else lo=k+1;
  }
  const k=lo, offset=ordinal-area(k-1);
  const column=k<=w?Math.min(h,k-1):0;
  const x=offset<column?k-1:offset-column,y=offset<column?offset:k-1;
  return {along:window.start+midpointOrder(w,window.anchorAlong-window.start)[x],depth:bottom+midpointOrder(h,window.anchorDepth-bottom)[y]};
}

function axisRank(length,first,coordinate){
  const key=length+'/'+first;
  if(!ranks.has(key)){
    const inverse=new Int32Array(length),order=midpointOrder(length,first);
    for(let i=0;i<length;i++)inverse[order[i]]=i;
    ranks.set(key,inverse);
  }
  return ranks.get(key)[coordinate];
}

// Recover the original raw-grid key even when a proof lets the priority
// traversal skip entire outside strips. Old witnesses retain their identity.
export function gridOrdinal(window,point){
  const bottom=window.minimumDepth??0,w=window.end-window.start+1,h=window.maximumDepth-bottom+1;
  assert(point.along>=window.start&&point.along<=window.end&&point.depth>=bottom&&point.depth<=window.maximumDepth);
  const x=axisRank(w,window.anchorAlong-window.start,point.along-window.start);
  const y=axisRank(h,window.anchorDepth-bottom,point.depth-bottom);
  const k=Math.max(x,y)+1,area=Math.min(w,k-1)*Math.min(h,k-1);
  return area+(x===k-1&&y<k-1?y:(k<=w?Math.min(h,k-1):0)+x);
}

// Keep the displacement between the entry point and the leader, path shape,
// model offsets, orientations and supporting terrain declarations unchanged.
export function translateEntry(base,domain,edge,point) {
  const p=base.parameters,leader=p.path.at(-1),c=domain.constraints;
  assert.equal(base.domainId,domain.domainId);
  assert.equal(p.entrySegmentId,edge.segmentId);
  const horizontal=['top','bottom'].includes(edge.side);
  const leaderAlong=horizontal?leader.xMilliInches:leader.yMilliInches;
  const along=point.along+leaderAlong-p.entryAlongEdgeMilliInches;
  const inward=edge.side==='top'?c.battlefieldHeightMilliInches-point.depth:
    edge.side==='right'?c.battlefieldWidthMilliInches-point.depth:point.depth;
  const dx=(horizontal?along:inward)-leader.xMilliInches;
  const dy=(horizontal?inward:along)-leader.yMilliInches;
  const shift=m=>({...m,xMilliInches:m.xMilliInches+dx,yMilliInches:m.yMilliInches+dy});
  return {...base,parameters:{...p,entryAlongEdgeMilliInches:point.along,
    path:p.path.map(shift),placements:p.placements.map(shift)}};
}
