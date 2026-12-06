import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {experiment} from './support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential} from './support/wave4-development-keychain.mjs';
import {jobs,outputRoot} from './support/wave4-skill-source-v1.mjs';
import {verifySeal} from '../packages/skill-production/common.mjs';
import {sessionCredentialArgument} from './support/wave4-session-key-v1.mjs';

const root=path.resolve(import.meta.dirname,'..');
const [consent,runtimeRoot,projection,priorRoot]=process.argv.slice(2);
if(consent!=='--reuse-original-key='+experiment||(!process.argv.includes('--review-skill-diffs')&&(!runtimeRoot||!projection||!priorRoot)))throw Error('NAMED_EXPERIMENT_REQUIRED');
async function execute(script,args,credential){
  let lastError='';
  const child=spawn(process.execPath,[script,...args,sessionCredentialArgument],
    {cwd:root,stdio:['ignore','pipe','pipe','pipe']});
  const result=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});
  child.stdio[3].on('error',e=>{if(e.code!=='EPIPE')lastError='SESSION_PIPE_FAILED';});
  child.stdio[3].end(credential);
  child.stdout.on('data',chunk=>process.stdout.write(chunk));
  child.stderr.on('data',chunk=>{const text=chunk.toString();lastError=(lastError+text).slice(-12000);});
  const code=await result;
  if(code===0)return null;
  const held=lastError.match(/Error: CURRENT_SOURCE_REVIEW_UNRESOLVED:([a-z_]+)/u);
  if(held)return {held:held[1]};
  const reason=lastError.match(/(?:Error: |code: ')([A-Z][A-Z0-9_.:-]{4,100})/u);
  throw Error(reason?.[1]||'SKILL_SUBPROCESS_FAILED');
}
const get=async file=>verifySeal(JSON.parse(await readFile(file,'utf8')));
async function checkpoint(lane,axis){
  const files=(await readdir(lane)).filter(f=>f.startsWith(axis+'.needs-review.')&&f.endsWith('.public.json'));
  for(const file of files){
    const issue=await get(path.join(lane,file));
    const patchName=axis+'.source-patch.'+issue.reviewHash.slice(0,16)+'.public.json';
    try{await get(path.join(lane,patchName));}
    catch(e){if(e.code==='ENOENT')return path.join(lane,patchName);throw e;}
  }
  throw Error('MISSING_REVIEW_CHECKPOINT');
}
async function alreadyQualified(job){
  const lane=path.join(root,outputRoot,job.name);
  let q;try{q=await get(path.join(lane,'qualification.public.json'));}
  catch(e){if(e.code==='ENOENT')return false;throw e;}
  if(!q.passed)return false;
  const skill=await get(path.join(lane,'skill.public.json'));
  const input=await get(path.join(lane,'input.public.json'));
  if(skill.skillId!==job.id||q.skillHash!==skill.hash||q.sourceInputHash!==input.hash)throw Error('QUALIFIED_SKILL_BINDING_DRIFT');
  return true;
}
async function waitForRepair(lane,stage,code){
  if(!/^(STRATEGY_|STRUCTURED_PROVIDER_SCHEMA_|STRUCTURED_PROVIDER_AMBIGUOUS_SEND|SKILL_SUBPROCESS_FAILED|DISPOSABLE_|DSH_)/u.test(code))throw Error(code);
  const id=randomUUID();
  const filename=path.join(lane,'resume-'+id+'.public.json');
  console.log(JSON.stringify({event:'awaiting_verified_repair',stage,code,filename:path.basename(filename)}));
  const until=Date.now()+60*60*1000;
  while(Date.now()<until){
    try{const message=await get(filename);
      if(message.id!==id||message.code!==code||message.stage!==stage||!message.correction)throw Error('OPERATOR_RECOVERY_BINDING_INVALID');
      return;
    }catch(e){if(e.code!=='ENOENT')throw e;}
    await delay(2000);
  }
  throw Error('REPAIR_SESSION_ENDED');
}
async function runRepairable(script,args,credential,lane,stage){
  for(;;){try{return await execute(script,args,credential);}
  catch(e){await waitForRepair(lane,stage,e.message);}}
}
export async function runWave4SkillSession(){
  if(process.argv.includes('--review-skill-diffs')){
    const dirs=['terran','kerrigan','tal-to-stukov','stukov-to-tal','terran-to-kerrigan','kerrigan-to-terran'];
    const remaining=[];
    for(const name of dirs){
      const lane=path.join(root,outputRoot,'skill-diffs',name);
      const skill=await get(path.join(lane,'skill.public.json'));
      const review=await get(path.join(lane,'model-review.public.json')).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
      if(review?.skillHash!==skill.hash)remaining.push({name,lane});
    }
    if(!remaining.length)return;
    const credential=await readWave4DevelopmentCredential();
    try{
      console.log(JSON.stringify({event:'comparison_credential_attached'}));
      for(const {name,lane} of remaining)await runRepairable('scripts/review-wave4-skill-comparison.mjs',[consent,name],credential,lane,'comparison-review');
    }finally{credential.fill(0);}
    return;
  }
  const pair=process.argv.includes('--tal-then-stukov');
  const selected=pair?jobs.filter(j=>['tal-darim','stukov'].includes(j.name)):jobs;
  const remaining=[];
  for(const job of selected)if(!(await alreadyQualified(job)))remaining.push(job);
  if(!remaining.length)return;
  const credential=await readWave4DevelopmentCredential();
  try{
    console.log(JSON.stringify({event:'saved_project_key_attached',first:remaining[0].name}));
    for(const job of remaining){
      const lane=path.join(root,outputRoot,job.name);
      for(;;){
        const issue=await runRepairable('scripts/run-wave4-skill-production.mjs',
          [consent,job.name,runtimeRoot,projection,priorRoot],credential,lane,'production');
        if(!issue)break;
        const patch=await checkpoint(lane,issue.held);
        console.log(JSON.stringify({event:'awaiting_source_adjudication',job:job.name,axis:issue.held,patch:path.basename(patch)}));
        const until=Date.now()+60*60*1000;
        for(;;){
          try{await get(patch);break;}catch(e){if(e.code!=='ENOENT')throw e;}
          if(Date.now()>=until)throw Error('SOURCE_REVIEW_SESSION_ENDED');
          await delay(2000);
        }
      }
      await runRepairable('scripts/qualify-wave4-skill.mjs',[consent,job.name,priorRoot],credential,lane,'qualification');
      const q=await get(path.join(lane,'qualification.public.json'));
      const skill=await get(path.join(lane,'skill.public.json'));
      if(!q.passed||q.skillHash!==skill.hash||skill.skillId!==job.id)throw Error('SKILL_QUALIFICATION_REQUIRED');
      console.log(JSON.stringify({event:'skill_qualified',job:job.name,hash:skill.hash,grades:q.grades.length}));
      if(pair&&job.name==='tal-darim'&&remaining.some(j=>j.name==='stukov')){
        const file=path.join(lane,'delivered-'+skill.hash+'.public.json');
        for(;;){
          const record=await get(file).catch(e=>{if(e.code!=='ENOENT')throw e;return null;});
          if(record){if(record.skillHash!==skill.hash||record.qualificationHash!==q.hash)throw Error('DELIVERY_BINDING_DRIFT');break;}
          await delay(2000);
        }
      }
    }
  }finally{credential.fill(0);}
}

if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  await runWave4SkillSession();
}
