import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
const D=import.meta.dirname, un=f=>JSON.parse(gunzipSync(fs.readFileSync(f)));
const ns=un(D+'/../wave4-r23-bound-deployment-20261204/planning/first-prompt.private.gz').nodes,n=Object.fromEntries(ns.map(r=>[r.nodeId,r.content]));
const sides=new Map(un(D+'/state/Near-state.gz').pieces.map(p=>[p.id,p.sideKey]));
const rap='player1-exact-repair-3',models=n['current-spatial-observation'].models.map(m=>({u:m.unitId,id:m.modelId,x:m.position.xMilliInches,y:m.position.yMilliInches,r:m.footprint.radiusMilliInches,side:sides.get(m.unitId)}));
const forms=n['current-query-receipts'].filter(q=>q.queryKind==='space.solve_formation').map(q=>q.result.formationOptions[0].slots.map(s=>({x:s.position.xMilliInches,y:s.position.yMilliInches,r:Number(s.baseSignature.split(':')[1])/2})));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function pathGap(a,b,c){let x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((c.x-a.x)*x+(c.y-a.y)*y)/(x*x+y*y)));return Math.hypot(a.x+t*x-c.x,a.y+t*y-c.y)-630-c.r;}
let seed=71;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const saved=[],tested=new Set(),lead= models.filter(m=>m.u===rap),others=models.filter(m=>m.u!==rap);
const targetRows=others.filter(z=>['slayer','player2-exact-repair-5'].includes(z.u));const coord=(p)=>({xMilliInches:p.x,yMilliInches:p.y,elevation:'ground',supportTerrainIds:[],rotationDegrees:0});
const routes=JSON.parse(fs.readFileSync(D+'/native-route-candidates.json')).filter(v=>v.dx===-1750&&v.dy===0);
let best=1e6;for(const v of routes){const end={x:v.X,y:v.Y},a=v.d[0]>1?0:1;
 const bs=[{x:end.x,y:end.y,clear:1262},...others.map(z=>({...z,clear:632+z.r+(z.side==='player2'&&z.u!==v.target?1000:0)})),...forms[a].map(z=>({...z,clear:z.r+1632}))].filter(b=>dist(b,end)<b.clear+3010);
 const score=(sp)=>Math.max(0,...sp.flatMap((p,i)=>[dist(p,end)-2998,p.y-35369,...bs.map(b=>b.clear-dist(p,b)),...sp.slice(0,i).map(q=>1262-dist(p,q))]));
 for(let attempt=0;attempt<180;attempt++){const sp=[];while(sp.length<11){const x=end.x+(random()*2-1)*3000,y=end.y+(random()*2-1)*3000,p={x,y};if(dist(end,p)>3000||bs.some(b=>dist(p,b)<b.clear-100))continue;sp.push(p);}
 for(let it=0;it<450;it++){for(let i=0;i<sp.length;i++){const p=sp[i];for(let j=0;j<i;j++){const q=sp[j],dx=p.x-q.x,dy=p.y-q.y,l=Math.max(.1,Math.hypot(dx,dy)),over=1262-l;if(over>0){const m=.49*over/l;p.x+=dx*m;p.y+=dy*m;q.x-=dx*m;q.y-=dy*m;}}
 for(const b of bs){let dx=p.x-b.x,dy=p.y-b.y,l=Math.max(.1,Math.hypot(dx,dy));if(l<b.clear){let m=(b.clear-l)/l;p.x+=dx*m;p.y+=dy*m;}}
 p.y=Math.min(35369,p.y);let l=dist(end,p);if(l>2998){p.x=end.x+(p.x-end.x)*2998/l;p.y=end.y+(p.y-end.y)*2998/l;}
 }if(it%25===24){let violation=score(sp);if(violation<best){best=violation;}if(violation<0.7){const pts=sp.map(p=>({x:Math.round(p.x),y:Math.round(p.y)}));if(score(pts)>1.3)continue;
 const row={...v,leader:v.leader,pass:a,params:{outcome:'success',path:[coord(end)],placements:lead.filter(m=>m.id!==v.leader).map((m,i)=>({modelId:m.id,...coord(pts[i])}))}};fs.writeFileSync(D+'/lead-nominated.json',JSON.stringify(row));console.log('found',v.leader,end,attempt,violation);process.exit(0);}}
 }}
 console.log('done ray',v.X,v.Y,'least violation in milli-inches',best);
}
