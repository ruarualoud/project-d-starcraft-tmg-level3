import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';
const out=import.meta.dirname,state=JSON.parse(gunzipSync(await fs.readFile(path.resolve(out,'../A.state.private.gz'))));
const obs=state.pieces.filter(p=>p.isOnField&&p.id!=='player1-exact-repair-2').flatMap(p=>p.models.map(m=>[m.xInches,m.yInches,m.baseWidthInches/2,p.sideKey]));
const r=.63;
function valid(x,y){return x+r<54.0001&&y+r<36.0001&&(x-r>=27||y+r<=30)&&obs.every(([a,b,rp,side])=>Math.hypot(x-a,y-b)>rp+r+(side==='player2'?1.02:.012));}
const all=[];
for(let x=27.75;x<44;x+=.2)for(let y=32.2;y<=35.37;y+=.2){
 if(!Array.from({length:12},(_,i)=>valid(x,y+(35.37-y)*i/11)).every(Boolean))continue;
 for(let j=0;j<12;j++){const ang=j*Math.PI/36;const pts=[];
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const dx=1.28*(a+b*.5),dy=1.28*b*Math.sqrt(3)/2;if(Math.hypot(dx,dy)>2.99||!a&&!b)continue;
 const q={x:x+dx*Math.cos(ang)-dy*Math.sin(ang),y:y+dx*Math.sin(ang)+dy*Math.cos(ang)};if(valid(q.x,q.y))pts.push(q);}
 if(pts.length<11)continue;const gap=q=>Math.min(...obs.filter(o=>o[3]==='player2').map(([a,b,rr])=>Math.hypot(q.x-a,q.y-b)-r-rr));
 pts.sort((a,b)=>gap(a)-gap(b));let poses=[{x,y},...pts.slice(0,11)];const g=Math.min(...poses.map(gap));if(g>1.1&&g<11.85){all.push({poses,gap:g});break;}
 }}
all.sort((a,b)=>a.poses[0].y-b.poses[0].y||a.gap-b.gap);const cases=all.filter((v,i)=>i%Math.max(1,Math.floor(all.length/24))===0);
await fs.writeFile(path.join(out,'zergling-layouts.public.json'),JSON.stringify(cases));console.log(JSON.stringify({total:all.length,sample:cases.slice(0,4).map(c=>[c.poses[0],c.gap])}));