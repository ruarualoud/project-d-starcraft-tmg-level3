import assert from 'node:assert/strict';
import test from 'node:test';
import {gridOrdinal,gridPoint,placementWindow,translateEntry} from './poland-deployment-grid.mjs';

test('an interior traversal reuses each coordinate’s original key once', () => {
  for (const width of [1,2,3,6,9]) for (const height of [1,2,4,7]) {
    const left=11,lower=5;
    for (let x=0;x<width;x++) for (let y=0;y<height;y++) {
      const interior={start:left,end:left+width-1,minimumDepth:lower,maximumDepth:lower+height-1,
        anchorAlong:left+x,anchorDepth:lower+y};
      const original={...interior,start:0,end:interior.end+3,minimumDepth:0,maximumDepth:interior.maximumDepth+4};
      assert.deepEqual(gridPoint(interior,0),{along:left+x,depth:lower+y});
      const keys=new Set();
      for(let i=0;i<width*height;i++){
        const point=gridPoint(interior,i),key=gridOrdinal(original,point);
        assert(point.along>=interior.start&&point.along<=interior.end);
        assert(point.depth>=interior.minimumDepth&&point.depth<=interior.maximumDepth);
        assert.equal(gridOrdinal(interior,point),i);
        assert.deepEqual(gridPoint(original,key),point);
        keys.add(key);
      }
      assert.equal(keys.size,width*height);
    }
  }
});

test('translation preserves path, leader offset, each model and its bearing on all four edges', () => {
  const domain={domainId:'deploy',constraints:{battlefieldWidthMilliInches:18000,battlefieldHeightMilliInches:18000,maxDistanceMilliInches:4000}};
  for(const side of ['top','bottom','left','right']){
    const horizontal=side==='top'||side==='bottom',reversed=side==='top'||side==='right';
    const edge={side,segmentId:side,startInches:0,endInches:18};
    const normal=reversed?15000:3000,x=horizontal?9100:normal,y=horizontal?normal:9100;
    const pose=(dx,dy)=>({xMilliInches:x+dx,yMilliInches:y+dy,rotationDegrees:27});
    const base={domainId:'deploy',parameters:{entrySegmentId:side,entryAlongEdgeMilliInches:9000,leadingModelId:'one',
      path:[pose(-10,15),pose(0,0)],placements:[{modelId:'two',...pose(-730,410)}]}};
    const window=placementWindow(domain,edge,base);
    assert.deepEqual(translateEntry(base,domain,edge,gridPoint(window,0)),base);
    const moved=translateEntry(base,domain,edge,{along:9400,depth:2900}).parameters;
    const dx=horizontal?400:reversed?100:-100,dy=horizontal?(reversed?100:-100):400;
    assert.equal(moved.entryAlongEdgeMilliInches,9400);
    assert.deepEqual(moved.path,[pose(dx-10,dy+15),pose(dx,dy)]);
    assert.deepEqual(moved.placements,[{modelId:'two',...pose(dx-730,dy+410)}]);
  }
});
