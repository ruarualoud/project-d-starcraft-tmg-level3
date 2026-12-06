import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
const dir=import.meta.dirname,load=async f=>JSON.parse(await fs.readFile(f,'utf8'));
const c=await load(path.join(dir,'criteria.public.json'));const smoke=await load(path.join(dir,'smoke-G.public.json'));
assert.equal(smoke.r.status,'witness');
for(const arm of c.order){
 const [board,mode]=arm.split('-'),folder=path.resolve(dir,'../conditional-first-actor-'+board.toLowerCase()+'-v2');
 await fs.access(path.join(folder,'oracle.public.json'));
 console.log('START',arm);
 const child=spawn(process.execPath,[path.join(folder,'run.mjs'),mode],{stdio:'inherit'});
 await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',(code,signal)=>code===0?resolve():reject(Error(arm+' stopped '+(signal||code))));});
 const result=await load(path.join(folder,arm,'result.public.json'));
 console.log('FINISHED',arm,JSON.stringify({first:result.submitted.find(s=>s.name==='submit_planning')?.chosenFirstActor,actual:result.applied?.side,wholeMs:result.wholeMs,
    requests:result.attempts.length,conditional:result.promptMeta[0].conditional?.status,corrections:result.corrections.map(c=>c.correction)}));
 if(!result.decisionOk) throw Error(arm+' decision incomplete; check retained requests before any further call');
}
