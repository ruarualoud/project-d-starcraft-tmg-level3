import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {join} from 'node:path';

const dir=process.argv[2];
const read=async name=>JSON.parse(await fs.readFile(join(dir,name),'utf8'));
const [domains,geometry,baseline]=await Promise.all(['domains.private.json','geometry.private.json','reproduced.public.json'].map(read));
assert.equal(baseline.revision,315);
const rows=[];
const sides=geometry.models;
const [boardWidth,boardHeight]=geometry.boardDimensions.map(n=>n*1000);
for(const domain of domains){
  const actor=sides.find(p=>p.id===domain.pieceId && p.side===domain.sideKey);
  const movement=domain.actionType==='disengage';
  const maximum=domain.constraints.maxDistanceMilliInches;
  const range=domain.constraints.coherencyRangeMilliInches;
  const enemyGap=domain.constraints.minimumEnemyGapMilliInchesExclusive ?? 1000;
  const models=actor.models.map(([id,x,y,w,h])=>({id,x:Math.round(1000*x),y:Math.round(1000*y),r:500*Math.max(w,h)}));
  assert.equal(models.length,2);
  const obstacles=sides.filter(p=>p!==actor).flatMap(p=>p.models.filter(m=>m[5]==='ground').map(([,x,y,w,h])=>({
    x:1000*x,y:1000*y,r:500*Math.max(w,h),gap:p.side===domain.sideKey?0:enemyGap})));
  function clearance(model,x,y){
    return Math.min(x-model.r,y-model.r,boardWidth-x-model.r,boardHeight-y-model.r,
      ...obstacles.map(o=>Math.hypot(o.x-x,o.y-y)-model.r-o.r-o.gap));
  }
  const position=(x,y)=>({xMilliInches:Math.round(x),yMilliInches:Math.round(y),rotationDegrees:0,elevation:'ground',supportTerrainIds:[]});
  for (const [leaderIndex,leader] of models.entries()){
    const follower=models[1-leaderIndex];
    const groups={cardinalRigid:[],diagonalRigid:[],independentFollower:[]};
    const angleCount=16;
    for(let k=0;k<angleCount;k++){
      const theta=k*Math.PI*2/angleCount, dx=Math.cos(theta),dy=Math.sin(theta);
      for(const fraction of [1,.875,.75,.625,.5,.375,.25]){
        const lead=position(leader.x+(maximum-1)*fraction*dx,leader.y+(maximum-1)*fraction*dy);
        const x=lead.xMilliInches,y=lead.yMilliInches;
        const leadClear=clearance(leader,x,y);
        if(leadClear<1)continue;
        function offer(group,fx,fy){
          const following=position(fx,fy);
          const space=Math.min(leadClear,clearance(follower,following.xMilliInches,following.yMilliInches));
          if(space<1)return;
          const spacing=Math.hypot(following.xMilliInches-x,following.yMilliInches-y);
          if(spacing<leader.r+follower.r || spacing+follower.r-leader.r>range)return;
          const followerRow={modelId:follower.id,...following};
          groups[group].push({space,spoke:k,parameters:{leadingModelId:leader.id,
            ...(movement?{path:[lead],placements:[followerRow]}:{placements:[{modelId:leader.id,...lead},followerRow]})}});
        }
        offer(k%4===0?'cardinalRigid':'diagonalRigid',x+follower.x-leader.x,y+follower.y-leader.y);
        for(let i=0;i<angleCount;i++){
          const angle=i*2*Math.PI/angleCount;
          for(const pitch of [leader.r+follower.r+75,(leader.r+follower.r+range)/2,range-2])
            offer('independentFollower',x+pitch*Math.cos(angle),y+pitch*Math.sin(angle));
        }
      }
    }
    for(const [group,candidates] of Object.entries(groups)){
      candidates.sort((a,b)=>b.space-a.space);
      // Interleave directions so terrain blocking one ray does not consume the trial budget.
      const buckets=Array.from({length:angleCount},(_,k)=>candidates.filter(x=>x.spoke===k));
      const ordered=[];
      for(let depth=0;ordered.length<32;depth++){
        const layer=buckets.map(bucket=>bucket[depth]).filter(Boolean).sort((a,b)=>b.space-a.space);
        if(!layer.length)break;
        ordered.push(...layer);
      }
      rows.push({domainId:domain.domainId,action:domain.actionType,leader:leader.id,group,geometryCount:candidates.length,parameters:ordered.slice(0,32).map(x=>x.parameters)});
    }
  }
}
await fs.writeFile(join(dir,'proposed.private.json'),JSON.stringify(rows),{flag:'wx',mode:0o600});
console.log(JSON.stringify(rows.map(({action,leader,group,geometryCount})=>({action,leader,group,geometryCount})),null,1));
