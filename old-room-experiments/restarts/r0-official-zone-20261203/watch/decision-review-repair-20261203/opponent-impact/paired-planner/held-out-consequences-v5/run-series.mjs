import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const study=import.meta.dirname;
const pair=path.dirname(study);
const order=[['J','optional'],['K','supplied'],['K','optional'],['J','supplied']];
for(const [board,arm] of order){
  const dir=path.join(pair,'held-out-'+board.toLowerCase()+'-v5');
  const oracle=path.join(dir,'oracle.public.json');
  let ready=false;
  for(let i=0;i<150 && !ready;i++){ready=await fs.access(oracle).then(()=>true,()=>false);if(!ready) await delay(2000);}
  if(!ready) throw Error('No verified oracle for '+board);
  const child=spawn(process.execPath,[path.join(dir,'run.mjs'),arm],{stdio:'inherit'});
  const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});
  if(code!==0) throw Error('Trial failed to complete its checks: '+board+' '+arm);
}
