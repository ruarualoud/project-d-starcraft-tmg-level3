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
for(const tar of targetRows){const obs=others.map(z=>({...z,clear:630+z.r+(z.side==='player2'&&z.u!==tar.u?1000:0)}));
for(const m of lead){const from={x:m.x-1750,y:m.y},far={x:from.x+500,y:from.y+500};
for(let deg=0;deg<360;deg+=4){const th=deg*Math.PI/180,contact={x:tar.x+(tar.r+630)*Math.cos(th),y:tar.y+(tar.r+630)*Math.sin(th)};const full=dist(from,contact);
for(let roll=1;roll<=6;roll++){let cap=(5+roll)*1000,t=Math.min(1,cap/full);const end={x:Math.round(from.x+t*(contact.x-from.x)),y:Math.round(from.y+t*(contact.y-from.y))};
 if(dist(end,far)<cap+5||dist(end,tar)>tar.r+1628||dist(end,tar)<tar.r+629||end.y>35370||others.some(z=>z.id!==tar.id&&pathGap(from,end,z)<-1)||pathGap(from,end,tar)<-1||obs.some(z=>z.id!==tar.id&&dist(end,z)<z.clear))continue;
 const ck=[tar.id,m.id,end.x,end.y].join('/');if(tested.has(ck))continue;tested.add(ck);
 const localWalls=walls.filter(w=>w.minXMilliInches<end.x+3640&&w.maxXMilliInches>end.x-3640&&w.minYMilliInches<end.y+3640&&w.maxYMilliInches>end.y-3640);const free=p=>localWalls.every(w=>Math.hypot(Math.max(0,w.minXMilliInches-p.x,p.x-w.maxXMilliInches),Math.max(0,w.minYMilliInches-p.y,p.y-w.maxYMilliInches))>=632);if(!free(end))continue;for(let a=0;a<2;a++){const own=forms[a],alt=forms[1-a],allowed=(p)=>p.y<35370&&free(p)&&obs.every(z=>dist(p,z)>=z.clear+1)&&own.every(z=>dist(p,z)>=z.r+1633);
 if(own.some(z=>dist(end,z)<z.r+1631||pathGap(from,end,z)<0))continue;
 const bad=p=>Math.max(...alt.map(z=>z.r+1630-dist(p,z)));
 const pool=[];for(let x=end.x-3000;x<=end.x+3000;x+=100){for(let y=end.y-3000;y<=end.y+3000;y+=100){const p={x,y},r=dist(end,p);if(r>=1262&&r<=2999&&allowed(p))pool.push({...p,bad:bad(p)});}}
 const wedge=pool.filter(p=>p.bad>3);const neutral=!wedge.length&&bad(end)<3;if(neutral&&saved.some(v=>v.neutral&&v.targetModel===tar.id&&v.leader===m.id))continue;
 for(let k=0;k<55;k++){
 const use=pool.slice();for(let n=use.length-1;n>0;n--){const j=Math.floor(random()*(n+1));[use[n],use[j]]=[use[j],use[n]];}
 const spots=[];if(!neutral&&bad(end)<3)spots.push(wedge[k%wedge.length]);for(const p of use)if(spots.every(z=>dist(p,z)>=1262)){spots.push(p);if(spots.length===11)break;}
 if(spots.length!==11)continue;const row={neutral,leadDifference:bad(end),leader:m.id,target:tar.u,targetModel:tar.id,roll,X:end.x,Y:end.y,pass:a,farExcess:dist(far,end)-cap,depth:Math.max(bad(end),...spots.map(p=>p.bad)),params:{outcome:'success',path:[coord(end)],placements:lead.filter(z=>z.id!==m.id).map((z,i)=>({modelId:z.id,...coord(spots[i])}))}};saved.push(row);if(saved.length<12)fs.writeFileSync(D+'/sample-wall.json',JSON.stringify(saved));break;
 }}
}}}}
saved.sort((a,b)=>b.depth-a.depth);fs.writeFileSync(D+'/wall-candidates.json',JSON.stringify(saved));console.log('inspected',tested.size,'complete paired candidate formations',saved.length,'side fields',models[0].side,'top',saved.slice(0,3).map(x=>[x.target,x.roll,x.depth,x.farExcess]));
