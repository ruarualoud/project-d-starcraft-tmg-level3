import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
const D=import.meta.dirname,n=Object.fromEntries(JSON.parse(gunzipSync(fs.readFileSync(D+'/../wave4-r23-bound-deployment-20261204/planning/first-prompt.private.gz'))).nodes.map(n=>[n.nodeId,n.content]));
const rap='player1-exact-repair-3',models=n['current-spatial-observation'].models.map(m=>({u:m.unitId,id:m.modelId,x:m.position.xMilliInches,y:m.position.yMilliInches,r:m.footprint.radiusMilliInches}));const forms=n['current-query-receipts'].filter(q=>q.queryKind==='space.solve_formation').map(q=>q.result.formationOptions[0].slots.map(s=>({x:s.position.xMilliInches,y:s.position.yMilliInches,r:Number(s.baseSignature.split(':')[1])/2})));
const roots=JSON.parse(fs.readFileSync(D+'/positions.public.json')).filter(x=>x.ok);const scores=[];let scanned=0;
function gap(x,y,X,Y,b){let vx=X-x,vy=Y-y;let t=Math.max(0,Math.min(1,((b.x-x)*vx+(b.y-y)*vy)/(vx*vx+vy*vy)));return Math.hypot(x+t*vx-b.x,y+t*vy-b.y)-630-b.r;}
for(const root of roots){const others=models.filter(m=>m.u!==rap);
for(const m of models.filter(m=>m.u===rap))for(const tar of others.filter(z=>['slayer','player2-exact-repair-5'].includes(z.u))){
 const x=m.x+root.dx,y=m.y+root.dy;for(let angle=0;angle<360;angle+=1){let theta=angle*Math.PI/180,tx=tar.x+(tar.r+630)*Math.cos(theta),ty=tar.y+(tar.r+630)*Math.sin(theta);const long=Math.hypot(tx-x,ty-y);for(let roll=1;roll<=6;roll++){let cap=(5+roll)*1000;if(long>cap+1600)continue;let pct=Math.min(1,cap/long),X=Math.round(x+pct*(tx-x)),Y=Math.round(y+pct*(ty-y));if(Y>35370||Y<630)continue;let dist=Math.hypot(X-tar.x,Y-tar.y)-tar.r-630;if(dist>1000||dist< -1||gap(x,y,X,Y,tar)<-1)continue;
 if(others.some(z=>z.id!==tar.id && (gap(x,y,X,Y,z)<-1||z.u!==tar.u&&z.u!==rap&&z.u!=='player1-exact-repair-1'&&z.u!=='infested_marine'&&z.u!=='stukov'&&!z.u.includes('infested_missile')&&Math.hypot(X-z.x,Y-z.y)-630-z.r<1000)))continue;
 const d=forms.map(f=>Math.min(...f.map(b=>Math.min(gap(x,y,X,Y,b),Math.hypot(X-b.x,Y-b.y)-630-b.r-1000))));scanned++;if((d[0]>1&&d[1]<-1)||(d[1]>1&&d[0]<-1))scores.push({dx:root.dx,dy:root.dy,leader:m.id,target:tar.u,targetModel:tar.id,angle,roll,X,Y,d});}
}}}
scores.sort((a,b)=>Math.min(...b.d.map(Math.abs))-Math.min(...a.d.map(Math.abs)));fs.writeFileSync(D+'/native-route-candidates.json',JSON.stringify(scores));console.log(scanned,scores.length,scores.slice(0,2));
