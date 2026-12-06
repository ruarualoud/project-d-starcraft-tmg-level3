import assert from 'node:assert/strict';
import {insideGridBoundary} from './poland-grid-bound.mjs';

// Counts concern rigid translations on the native milli-inch lattice. Points
// retained by a boundary still require the native terrain and model checks.
export function formationGridRegions(left,right){
  assert.deepEqual(left.window,right.window);
  assert.equal(left.source,right.source);assert.equal(left.binding,right.binding);assert.equal(left.parent,right.parent);
  assert.equal(left.unit,right.unit);assert.equal(left.entry,right.entry);
  const {window}=left,a=left.inside,b=right.inside;
  const cuts=(lo,hi,a0,a1,b0,b1)=>[...new Set([lo,hi+1,a0,a1+1,b0,b1+1])].sort((x,y)=>x-y);
  const xs=cuts(window.start,window.end,a.start,a.end,b.start,b.end);
  const ys=cuts(0,window.maximumDepth,a.minimumDepth,a.maximumDepth,b.minimumDepth,b.maximumDepth);
  assert.equal(xs[0],window.start);assert.equal(xs.at(-1),window.end+1);
  assert.equal(ys[0],0);assert.equal(ys.at(-1),window.maximumDepth+1);
  const counts={leftOnly:0,rightOnly:0,both:0,neither:0},examples={};
  for(let x=1;x<xs.length;x++)for(let y=1;y<ys.length;y++){
    const along=xs[x-1],depth=ys[y-1],point={along,depth};
    const l=insideGridBoundary(a,point),r=insideGridBoundary(b,point);
    const region=l?(r?'both':'leftOnly'):(r?'rightOnly':'neither');
    const size=(xs[x]-along)*(ys[y]-depth);
    counts[region]+=size;
    if(region==='neither'||examples[region]?.size>=size)continue;
    const center=(lo,end,anchor)=>region!=='both'&&lo<=anchor&&anchor<end?anchor:Math.floor((lo+end-1)/2);
    examples[region]={region,size,along:center(along,xs[x],window.anchorAlong),depth:center(depth,ys[y],window.anchorDepth)};
  }
  assert.equal(counts.both+counts.leftOnly,a.total);assert.equal(counts.both+counts.rightOnly,b.total);
  assert.equal(Object.values(counts).reduce((n,v)=>n+v,0),window.total);
  return {total:window.total,counts,examples:['leftOnly','rightOnly','both'].map(k=>examples[k]).filter(Boolean)};
}
