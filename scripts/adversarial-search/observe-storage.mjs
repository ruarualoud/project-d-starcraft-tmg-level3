import fs from 'node:fs';
import {directory,write} from './native-context.mjs';
const started=new Date().toISOString(),samples=[];let peakLogicalBytes=0;
function sample(){
  const bytes=fs.readdirSync(directory).filter(n=>!n.startsWith('._')).reduce((sum,name)=>{
    const st=fs.statSync(new URL(name,directory));return sum+(st.isFile()?st.size:0);},0);
  peakLogicalBytes=Math.max(peakLogicalBytes,bytes);samples.push({at:new Date().toISOString(),bytes});
  write('storage-observation.public.json',{started,status:'observing',peakLogicalBytes,samples,
    coverage:'sampled every 2 seconds during acceptance; preparation and whole-worktree peak not measured'});
}
sample();
const timer=setInterval(()=>{
  sample();
  if(fs.existsSync(new URL('acceptance.public.json',directory))||samples.length>=1800){
    clearInterval(timer);write('storage-observation.public.json',{started,finished:new Date().toISOString(),status:'complete',peakLogicalBytes,samples,
      coverage:'sampled every 2 seconds during acceptance; preparation and whole-worktree peak not measured'});
    console.log('Observed acceptance artifact peak logical bytes',peakLogicalBytes);
  }
},2000);
