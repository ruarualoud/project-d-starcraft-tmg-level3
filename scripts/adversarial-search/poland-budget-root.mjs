import {budgetFolder} from './poland-release-profile.mjs';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {context,out,read} from './poland-runtime.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';

export const directory=new URL('../'+budgetFolder+'/',out);
export function writeJson(file,value,options){
  const temp=new URL(file.href+'.'+randomUUID()+'.tmp');
  fs.writeFileSync(temp,JSON.stringify(value),options);
  fs.renameSync(temp,file);
}
export function baselineRoot(ctx,revision){
  const baseline=read('replay.public.json');
  assert.ok(Number.isSafeInteger(revision)&&revision>=0&&revision<=baseline.verified,'Unknown baseline revision');
  assert.equal(baseline.initialHash,ctx.initial.stateHash);
  const cache=new URL('roots/',directory);fs.mkdirSync(cache,{recursive:true});
  const anchors=[{r:0,get:()=>ctx.initial}];
  for(const [r,name] of [[2,'deployment-key'],[57,'attack-key'],[234,'ending-key'],[240,'head']]){
    if(r<=revision)anchors.push({r,get:()=>{const data=read(name+'.json');return data.env??data;}});
  }
  for(const name of fs.readdirSync(cache)){
    const m=/^(\d+)\.json$/.exec(name);
    if(m&&Number(m[1])<=revision)anchors.push({r:Number(m[1]),get:()=>JSON.parse(fs.readFileSync(new URL(name,cache)))});
  }
  const anchor=anchors.sort((a,b)=>b.r-a.r)[0];
  let env=anchor.get();
  const original=anchor.r?read('steps/'+anchor.r+'.json').receipt:null;
  assert.equal(env.stateRevision,anchor.r);
  assert.equal(env.matchBindingHash,ctx.initial.matchBindingHash);
  assert.equal(env.stateHash,hash(env.state));
  assert.equal(env.stateHash,original?.postStateHash??baseline.initialHash);
  assert.equal(env.journalHeadHash,original?.journalHash??ctx.initial.journalHeadHash);
  for(let r=anchor.r+1;r<=revision;r++){
    const {receipt}=read('steps/'+r+'.json');
    const replay=ctx.engine.replay({initialEnvelope:env,journal:[receipt]});
    assert.ok(replay.ok,JSON.stringify(replay.error));
    env=replay.envelope;assert.equal(env.stateHash,receipt.postStateHash);
    if(r%12===0||r===revision){writeJson(new URL(r+'.json',cache),env);console.log('checkpoint',r);}
  }
  return env;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log('root',baselineRoot(context({reuse:false}),Number(process.argv[2])).stateHash);
