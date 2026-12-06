import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';
const dir=import.meta.dirname;
const state=JSON.parse(gunzipSync(await fs.readFile(path.resolve(dir,'../A.state.private.gz'))));
const obstacles=state.pieces.filter(p=>p.isOnField&&p.id!=='player1-exact-repair-2').flatMap(p=>p.models.filter(m=>m.isOnField).map(m=>({x:m.xInches,y:m.yInches,r:m.baseWidthInches/2})));
const radius=.9845;
const clear=(x,y)=>obstacles.every(o=>Math.hypot(x-o.x,y-o.y)>radius+o.r+.015);
const sites=[];
for(let x=33;x<=44;x+=.25)for(let y=28;y<=35;y+=.25){const gap=Math.hypot(x-24,y-33.575)-1.575-radius;if(clear(x,y)&&gap>8.2)sites.push({x,y,gap});}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const candidates=[];
for(const a of sites.filter(p=>p.y>=32&&Array.from({length:18},(_,i)=>p.y+(35.015-p.y)*i/17).every(y=>clear(p.x,y)))){
 const adj=sites.filter(b=>distance(a,b)>2.00&&distance(a,b)<2.9);
 for(const b of adj){const d=sites.find(d=>distance(b,d)>2&&distance(b,d)<2.88&&distance(a,d)>2&&Math.min(a.gap,b.gap,d.gap)<11.8);
 if(d){candidates.push({a,b,d,gap:Math.min(a.gap,b.gap,d.gap)});break}}
}
candidates.sort((l,r)=>r.a.y-l.a.y||l.gap-r.gap);
const sample=candidates.filter((c,i)=>i%Math.max(1,Math.floor(candidates.length/18))===0).slice(0,20);
await fs.writeFile(path.join(dir,'formation-inputs.public.json'),JSON.stringify(sample));console.log(JSON.stringify({found:candidates.length,sample:sample.slice(0,2)}));