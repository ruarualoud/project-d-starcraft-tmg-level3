import {D,validate} from './native-lib.mjs';import fs from 'node:fs';const samples=JSON.parse(fs.readFileSync(D+'/asymmetric.json'));const out=[];
for(const [dx,dy] of [...new Map([...samples.map(s=>[s.dx,s.dy]),[4000,0],[7000,0],[10000,0],[15000,0]].map(x=>[x.join(),x])).values()]){
 try{let r=validate(dx,dy);out.push({dx,dy,ok:true});}catch(e){out.push({dx,dy,ok:false,reason:e.message.slice(0,200)})}
}fs.writeFileSync(D+'/positions.public.json',JSON.stringify(out,null,2));console.log(out);
