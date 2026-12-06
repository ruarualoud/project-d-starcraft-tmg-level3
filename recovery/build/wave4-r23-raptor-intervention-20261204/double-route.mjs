import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
const D=import.meta.dirname, un=f=>JSON.parse(gunzipSync(fs.readFileSync(f)));
const ns=un(D+'/../wave4-r23-bound-deployment-20261204/planning/first-prompt.private.gz').nodes,n=Object.fromEntries(ns.map(r=>[r.nodeId,r.content]));
const state=un(D+'/state/Near-state.gz'),walls=state.board.terrain.filter(z=>!z.isRemoved&&z.blocksPlacement===true).map(z=>z.originalFootprint).filter(z=>Number.isFinite(z?.minXMilliInches));const sides=new Map(state.pieces.map(p=>[p.id,p.sideKey]));
const rap='player1-exact-repair-3',models=n['current-spatial-observation'].models.map(m=>({u:m.unitId,id:m.modelId,x:m.position.xMilliInches,y:m.position.yMilliInches,r:m.footprint.radiusMilliInches,side:sides.get(m.unitId)}));
const forms=n['current-query-receipts'].filter(q=>q.queryKind==='space.solve_formation').map(q=>q.result.formationOptions[0].slots.map(s=>({x:s.position.xMilliInches,y:s.position.yMilliInches,r:Number(s.baseSignature.split(':')[1])/2})));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function pathGap(a,b,c){let x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((c.x-a.x)*x+(c.y-a.y)*y)/(x*x+y*y)));return Math.hypot(a.x+t*x-c.x,a.y+t*y-c.y)-630-c.r;}
let seed=71;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const saved=[],tested=new Set(),lead= models.filter(m=>m.u===rap),others=models.filter(m=>m.u!==rap);
const targetRows=others.filter(z=>['slayer','player2-exact-repair-5'].includes(z.u));const coord=(p)=>({xMilliInches:p.x,yMilliInches:p.y,elevation:'ground',supportTerrainIds:[],rotationDegrees:0});
const targets=['slayer','player2-exact-repair-5'];const enemy=others.filter(b=>b.side==='player2');
for(const m of lead){const from={x:m.x-1750,y:m.y},far={x:from.x+500,y:from.y+500};for(let roll=1;roll<=6;roll++)for(let deg=135;deg<227;deg+=.20){
 const cap=(roll+5)*1000,rad=deg*Math.PI/180,end={x:Math.round(from.x+cap*Math.cos(rad)),y:Math.round(from.y+cap*Math.sin(rad))};
 if(end.y>35370||dist(end,far)<cap+3||others.some(b=>pathGap(from,end,b)<-1))continue;
 const op=enemy.filter(b=>dist(b,end)<=b.r+1628);if(!targets.every(id=>op.some(z=>z.u===id))||op.some(z=>!targets.includes(z.u)))continue;
 const bs=others.map(z=>({...z,clear:z.r+631+(z.side==='player2'&&!targets.includes(z.u)?1000:0)}));
 const localWalls=walls.filter(w=>w.minXMilliInches<end.x+3640&&w.maxXMilliInches>end.x-3640&&w.minYMilliInches<end.y+3640&&w.maxYMilliInches>end.y-3640);const free=p=>localWalls.every(w=>Math.hypot(Math.max(0,w.minXMilliInches-p.x,p.x-w.maxXMilliInches),Math.max(0,w.minYMilliInches-p.y,p.y-w.maxYMilliInches))>=631);
 if(!free(end))continue;
 for(let a=0;a<2;a++){const own=forms[a],alt=forms[1-a];const clearance=f=>Math.min(...f.map(z=>Math.min(pathGap(from,end,z),dist(end,z)-z.r-1630)));if(clearance(own)<2||clearance(alt)>-2)continue;
 const allowed=p=>p.y<=35370&&free(p)&&bs.every(b=>dist(p,b)>=b.clear)&&own.every(b=>dist(p,b)>=b.r+1631);
 let pool=[];for(let x=end.x-3000;x<=end.x+3000;x+=85)for(let y=end.y-3000;y<=end.y+3000;y+=85){let p={x,y},l=dist(end,p);if(l>1261&&l<3000&&allowed(p))pool.push(p);}
 for(let k=0;k<200;k++){const spots=[];for(let j=pool.length-1;j>0;j--){let i=Math.floor(random()*(j+1));[pool[i],pool[j]]=[pool[j],pool[i]];}for(const p of pool)if(spots.every(z=>dist(p,z)>=1261)){spots.push(p);if(spots.length===11)break;}
 if(spots.length===11){const row={leader:m.id,target:targets[1],targetModel:op.find(z=>z.u===targets[1]).id,extra:op.find(z=>z.u===targets[0]).id,roll,X:end.x,Y:end.y,pass:a,leadMargin:[clearance(own),clearance(alt)],farExcess:dist(end,far)-cap,params:{outcome:'success',path:[coord(end)],placements:lead.filter(z=>z.id!==m.id).map((z,i)=>({modelId:z.id,...coord(spots[i])}))}};saved.push(row);break;}
 }} }}
saved.sort((a,b)=>Math.min(...b.leadMargin.map(Math.abs))-Math.min(...a.leadMargin.map(Math.abs)));fs.writeFileSync(D+'/double-candidates.json',JSON.stringify(saved));console.log('full candidate count',saved.length,saved.slice(0,2).map(r=>[r.leader,r.roll,r.leadMargin,r.farExcess]));
