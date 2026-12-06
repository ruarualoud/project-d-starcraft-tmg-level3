// Read-only counterfactual of ground clearance; NOT a Rules/task authority.
// All obstacle shapes are actual compiled cell rectangles, not their bbox.
const CAP=2000;
const TOLERANCE=10;
const distance=(p,c,shape)=>{
  const dx=Math.max(c.minXMilliInches-p.x,0,p.x-c.maxXMilliInches);
  const dy=Math.max(c.minYMilliInches-p.y,0,p.y-c.maxYMilliInches);
  return shape==="square"?Math.max(dx,dy):Math.hypot(dx,dy);
};
function segmentDistance(a,b,c,shape) {
  // Cardinal grid edges only: the swept circular base's clearance is the
  // distance between a line segment and a rectangle. Square clearance uses
  // the same dx/dy with L-infinity, matching axis-aligned external expansion.
  const dx=Math.max(c.minXMilliInches-Math.max(a.x,b.x),0,
    Math.min(a.x,b.x)-c.maxXMilliInches);
  const dy=Math.max(c.minYMilliInches-Math.max(a.y,b.y),0,
    Math.min(a.y,b.y)-c.maxYMilliInches);
  return shape==="square"?Math.max(dx,dy):Math.hypot(dx,dy);
}
const compress=points=>points.filter((p,i)=>i===0||i===points.length-1
  ||(p.x-points[i-1].x)*(points[i+1].y-p.y)!==(p.y-points[i-1].y)*(points[i+1].x-p.x));
const pointLineDistance=(p,a,b)=>{
  const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
  const t=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len)):0;
  return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);
};
const segmentLineDistance=(a,b,c,d)=>{
  const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
  const c1=cross(a,b,c),c2=cross(a,b,d),c3=cross(c,d,a),c4=cross(c,d,b);
  if(c1*c2<0&&c3*c4<0)return 0;
  return Math.min(pointLineDistance(a,c,d),pointLineDistance(b,c,d),
    pointLineDistance(c,a,b),pointLineDistance(d,a,b));
};
function heap() {
  const a=[];
  return {
    get length(){return a.length;},
    push(v){a.push(v);let i=a.length-1;while(i>0){const p=(i-1)>>1;
      if(a[p].score>=v.score)break;a[i]=a[p];i=p;}a[i]=v;},
    pop(){const top=a[0],last=a.pop();if(a.length){let i=0;
      while(i*2+1<a.length){let c=i*2+1;if(c+1<a.length&&a[c+1].score>a[c].score)c++;
        if(a[c].score<=last.score)break;a[i]=a[c];i=c;}a[i]=last;}return top;},
  };
}
export function compareSemanticGroundClearanceV1({binding,geometry,start,target,baseRadiusMilliInches,
  highRegionId=null,highSourceContour=false}) {
  if(binding?.bindingHash!==geometry?.bindingHash||!Number.isSafeInteger(baseRadiusMilliInches)
    ||baseRadiusMilliInches<=0||baseRadiusMilliInches>=CAP) throw new Error("GROUND_CLEARANCE_INPUT_INVALID");
  const width=Math.round(binding.battlefield.widthInches*1000);
  const height=Math.round(binding.battlefield.heightInches*1000);
  const obstacles=geometry.regions.filter(r=>r.rulesClassification.terrainKind==="impassable"
    ||r.rulesClassification.standableHorizontalSurface&&r.regionId!==highRegionId).flatMap(r=>r.footprintCells.map(cell=>({
    regionId:r.regionId,semanticClass:r.semanticClass,cell,
  })));
  let highContains=null,sourceBoundary=[];
  if(highRegionId) {
    const high=geometry.regions.find(r=>r.regionId===highRegionId
      &&r.semanticClass==="standable_high_ground");
    if(!high)throw new Error("HIGH_CLEARANCE_REGION_REQUIRED");
    if(highSourceContour) {
      const region=binding.regions.find(r=>r.regionId===highRegionId&&r.geometry.kind==="polygon");
      if(!region)throw new Error("HIGH_SOURCE_POLYGON_REQUIRED");
      const rings=region.geometry.rings.map(r=>r.map(p=>({
        x:Number(Array.isArray(p)?p[0]:p.x)*binding.battlefield.widthInches,
        y:Number(Array.isArray(p)?p[1]:p.y)*binding.battlefield.heightInches})));
      const inside=(p,ring)=>{
        let yes=false;
        for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
          const a=ring[i],b=ring[j];
          if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes;
        }return yes;
      };
      highContains=p=>inside(p,rings[0])&&!rings.slice(1).some(r=>inside(p,r));
      sourceBoundary=rings.flatMap(r=>r.map((p,i)=>[p,r[(i+1)%r.length]]));
    } else {
    const step=high.cellResolutionMilliInches??250,cells=new Set();
    for(const c of high.footprintCells)for(let x=c.minXMilliInches;x<c.maxXMilliInches;x+=step)
      for(let y=c.minYMilliInches;y<c.maxYMilliInches;y+=step)cells.add(`${x/step}:${y/step}`);
    highContains=p=>cells.has(`${Math.floor(p.x/step)}:${Math.floor(p.y/step)}`);
    for(const key of cells) {
      const [col,row]=key.split(":").map(Number),x=col*step,y=row*step;
      for(const [dx,dy,c] of [
        [-1,0,{minXMilliInches:x,maxXMilliInches:x,minYMilliInches:y,maxYMilliInches:y+step}],
        [1,0,{minXMilliInches:x+step,maxXMilliInches:x+step,minYMilliInches:y,maxYMilliInches:y+step}],
        [0,-1,{minXMilliInches:x,maxXMilliInches:x+step,minYMilliInches:y,maxYMilliInches:y}],
        [0,1,{minXMilliInches:x,maxXMilliInches:x+step,minYMilliInches:y+step,maxYMilliInches:y+step}],
      ]) if(!cells.has(`${col+dx}:${row+dy}`))obstacles.push({regionId:highRegionId,
        semanticClass:"diagnostic_high_surface_boundary",cell:c});
    }
    }
  }
  const binSize=2000,bins=new Map();
  for(let i=0;i<obstacles.length;i++){
    const c=obstacles[i].cell;
    for(let x=Math.floor(c.minXMilliInches/binSize);x<=Math.floor(c.maxXMilliInches/binSize);x++)
      for(let y=Math.floor(c.minYMilliInches/binSize);y<=Math.floor(c.maxYMilliInches/binSize);y++){
        const key=`${x}:${y}`,ids=bins.get(key)||[];ids.push(i);bins.set(key,ids);
      }
  }
  const nearby=(a,b=a)=>{
    const ids=new Set();
    for(let x=Math.floor((Math.min(a.x,b.x)-CAP)/binSize);x<=Math.floor((Math.max(a.x,b.x)+CAP)/binSize);x++)
      for(let y=Math.floor((Math.min(a.y,b.y)-CAP)/binSize);y<=Math.floor((Math.max(a.y,b.y)+CAP)/binSize);y++)
        for(const id of bins.get(`${x}:${y}`)||[])ids.add(id);
    return [...ids].map(i=>obstacles[i]);
  };
  const pointClear=(p,shape)=>highContains&&!highContains(p)?0:Math.min(CAP,p.x,p.y,width-p.x,height-p.y,
    ...sourceBoundary.map(([a,b])=>pointLineDistance(p,a,b)),
    ...nearby(p).map(o=>distance(p,o.cell,shape)));
  const edgeClear=(a,b,shape)=>Math.min(CAP,a.x,a.y,b.x,b.y,width-a.x,height-a.y,width-b.x,height-b.y,
    ...sourceBoundary.map(([c,d])=>segmentLineDistance(a,b,c,d)),
    ...nearby(a,b).map(o=>segmentDistance(a,b,o.cell,shape)));
  function search(shape,step,widest=false) {
    const xs=[],ys=[];
    // One common phase: do not move a saved probe to another component by
    // silently changing its origin when resolution or radius changes.
    for(let x=baseRadiusMilliInches;x<=width-baseRadiusMilliInches;x+=step)xs.push(x);
    for(let y=baseRadiusMilliInches;y<=height-baseRadiusMilliInches;y+=step)ys.push(y);
    const n=xs.length*ys.length;
    const p=id=>({x:xs[id%xs.length],y:ys[Math.floor(id/xs.length)]});
    const idOf=point=>{
      const col=Math.round((point.x-baseRadiusMilliInches)/step);
      const row=Math.round((point.y-baseRadiusMilliInches)/step);
      if(col<0||col>=xs.length||row<0||row>=ys.length)throw new Error("GROUND_PROBE_OUT_OF_GRID");
      const id=row*xs.length+col;
      if(p(id).x!==point.x||p(id).y!==point.y)throw new Error("GROUND_PROBE_PHASE_MISMATCH");
      return id;
    };
    const initial=idOf(start),last=idOf(target),capacity=new Float64Array(n).fill(-1);
    const c=id=>capacity[id]<0?(capacity[id]=pointClear(p(id),shape)):capacity[id];
    const parent=new Int32Array(n).fill(-2),score=new Float64Array(n).fill(-1);
    const q=heap();
    const threshold=widest?TOLERANCE:baseRadiusMilliInches+TOLERANCE;
    if(c(initial)>threshold){score[initial]=c(initial);parent[initial]=-1;q.push({id:initial,score:score[initial]});}
    let visited=0;
    while(q.length){const current=q.pop();if(current.score!==score[current.id])continue;visited++;
      if(current.id===last)break;
      const col=current.id%xs.length,row=Math.floor(current.id/xs.length);
      for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
        const x=col+dx,y=row+dy;if(x<0||x>=xs.length||y<0||y>=ys.length)continue;
        const next=y*xs.length+x;if(c(next)<=threshold)continue;
        const candidate=Math.min(current.score,c(next),edgeClear(p(current.id),p(next),shape));
        if(candidate<=threshold||candidate<=score[next])continue;
        score[next]=candidate;parent[next]=current.id;q.push({id:next,score:candidate});
      }
    }
    const reached=parent[last]!==-2;
    const points=[];
    if(reached)for(let id=last;id>=0;id=parent[id])points.push(p(id));
    points.reverse();
    let bottleneck=null;
    if(reached){let minimum=Infinity;
      points.forEach((a,i)=>{const b=points[Math.min(i+1,points.length-1)];const clearance=edgeClear(a,b,shape);
        if(clearance>=minimum)return;minimum=clearance;bottleneck={segment:[a,b],clearanceMilliInches:clearance,
          nearestObstacles:nearby(a,b).map(o=>({regionId:o.regionId,semanticClass:o.semanticClass,
            cell:o.cell,distanceMilliInches:segmentDistance(a,b,o.cell,shape)}))
            .sort((l,r)=>l.distanceMilliInches-r.distanceMilliInches).slice(0,4)};
      });
    }
    return {shape,stepMilliInches:step,widestProbe:widest,visitedNodeCount:visited,
      fullBaseGroundRouteFound:!highRegionId&&reached&&!widest,
      ...(highRegionId?{fullBaseHighRouteFound:reached&&!widest}:{}),centrelineRouteFound:reached,
      minimumRouteClearanceMilliInches:reached?score[last]:null,
      radiusRequirementMilliInches:baseRadiusMilliInches+TOLERANCE,
      route:compress(points),bottleneck};
  }
  const rows=highRegionId?[search("round",250),search("round",125),search("round",125,true)]
    :[search("square",500),search("round",500),search("round",250),search("round",125),search("round",125,true)];
  return {schema:highRegionId?"semantic_high_clearance_shadow_diagnostic_v1"
    :"semantic_ground_clearance_shadow_diagnostic_v1",bindingHash:binding.bindingHash,
    ...(highRegionId?{highRegionId,highSurfaceDefinition:highSourceContour
      ?"authored polygon, NOT compiled Rules authority; full circular base checked against every exterior/hole boundary"
      :"actual compiled cell union; full circular base must remain inside its external boundary; no region bbox"}:{}),
    semanticRulesGeometryHash:geometry.semanticRulesGeometryHash,baseRadiusMilliInches,start,target,
    groundObstacleDefinition:"actual impassable and elevated source footprintCells; no region bbox or ramp teleport",
    gridOriginMilliInches:baseRadiusMilliInches,obstacleCellCount:obstacles.length,rows,
    authority:"diagnostic_only",officialRulesApplied:false,roomMutations:0,providerCalls:0,trainingTruth:false,
    caveat:"A found ground route still requires actual Rules/overlay proof. A missing grid route is not continuous impossibility. Widest probe may be too narrow for the real base; never use it as a legal move."};
}
