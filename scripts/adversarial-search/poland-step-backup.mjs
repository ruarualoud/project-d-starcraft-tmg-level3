import fs from 'node:fs';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {directory,writeJson} from './poland-budget-root.mjs';
import {verifyPolandReceipt} from './poland-ending-tree-evidence.mjs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {setTimeout as delay} from 'node:timers/promises';

const base=new URL('equipped-match/',directory),folder=new URL('verified/receipts/',base);
const backup=n=>new URL(n+'.json.gz',folder);
function validate(step,n,binding){
  const {journalHash,refereeSignature,audit,...content}=step.receipt;
  assert(verifyPolandReceipt(content,refereeSignature));assert.equal(hash({receipt:content,refereeSignature}),journalHash);
  assert.equal(content.postStateRevision,n);assert.equal(content.matchBindingHash,binding);
  assert.equal(content.postStateHash,step.frame.hash);assert.equal(content.eventsHash,hash(step.public.events));
  assert.equal(content.applyingSeatKey,step.public.side);assert.equal(content.proposalHash,hash(content.proposal));
  assert.equal(step.public.rev,n);assert.equal(step.frame.r,n);assert.deepEqual(content.chanceReveal?.reveals?.map(r=>r.outcome)??[],step.public.rolls);
}
export function readBundledStep(n,binding){
  const index=new URL('receipt-backup.public.json',base);
  if(!fs.existsSync(index))return null;
  const info=JSON.parse(fs.readFileSync(index));
  if(!info.archive||n>info.through||info.missing.includes(n))return null;
  assert.equal(info.binding,binding);assert.match(info.sha256,/^[a-f0-9]{64}$/);
  assert.equal(info.archive,'verified/steps-'+info.sha256+'.json.gz');
  const bytes=gunzipSync(fs.readFileSync(new URL(info.archive,base)));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),info.sha256);
  const found=JSON.parse(bytes).filter(s=>s.public.rev===n);assert.equal(found.length,1);
  validate(found[0],n,binding);return found[0];
}
export function readStepBackup(n,binding){
  if(!fs.existsSync(backup(n)))return readBundledStep(n,binding);
  try{
    const step=JSON.parse(gunzipSync(fs.readFileSync(backup(n))));
    validate(step,n,binding);return step;
  }catch(error){
    if(!['Z_DATA_ERROR','Z_BUF_ERROR'].includes(error.code))throw error;
    const bundled=readBundledStep(n,binding);if(bundled)return bundled;
    throw error;
  }
}
export function saveStepBackup(step,n,binding){
  validate(step,n,binding);
  const bytes=Buffer.from(JSON.stringify(step));
  fs.mkdirSync(folder,{recursive:true});
  if(fs.existsSync(backup(n))){
    try{
      const old=gunzipSync(fs.readFileSync(backup(n)));
      if(old.equals(bytes))return;
      // Two working originals with different bytes need separate investigation.
      validate(JSON.parse(old),n,binding);
      throw Error('Conflicting valid receipt backup '+n);
    }catch(error){if(!['Z_DATA_ERROR','Z_BUF_ERROR'].includes(error.code))throw error;}
  }
  const tmp=new URL(n+'.'+randomUUID()+'.writing',folder);
  fs.writeFileSync(tmp,gzipSync(bytes),{flag:'wx',flush:true});fs.renameSync(tmp,backup(n));
  assert(bytes.equals(gunzipSync(fs.readFileSync(backup(n)))));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const follow=process.argv.includes('--follow'),gaps=[];
  let n=1,saved=0;
  for(;;){
    const head=JSON.parse(fs.readFileSync(new URL('verified-head.public.json',base)));
    if(follow&&!head.terminal&&n>head.revision){await delay(10000);continue;}
    for(;n<=head.revision;n++){
      const src=new URL('steps/'+n+'.json',base);
      if(fs.existsSync(src)){saveStepBackup(JSON.parse(fs.readFileSync(src)),n,head.binding);saved++;}
      else if(readStepBackup(n,head.binding))saved++;
      else gaps.push(n);
    }
    writeJson(new URL('receipt-backup.public.json',base),{binding:head.binding,through:n-1,saved,missing:gaps,trainingTruth:false});
    if(head.terminal||!follow){
      const packets=[];
      for(let i=1;i<=head.revision;i++)if(!gaps.includes(i)){
        const packet=readStepBackup(i,head.binding);assert(packet);packets.push(packet);
      }
      const raw=Buffer.from(JSON.stringify(packets)),digest=createHash('sha256').update(raw).digest('hex');
      const name='verified/steps-'+digest+'.json.gz',archive=new URL(name,base);
      if(!fs.existsSync(archive)){
        const tmp=new URL('verified/'+randomUUID()+'.writing',base);
        fs.writeFileSync(tmp,gzipSync(raw),{flag:'wx',flush:true});fs.renameSync(tmp,archive);
      }
      assert(raw.equals(gunzipSync(fs.readFileSync(archive))));
      writeJson(new URL('receipt-backup.public.json',base),{binding:head.binding,through:n-1,saved,missing:gaps,archive:name,sha256:digest,trainingTruth:false});
      console.log(saved,'original steps backed up',gaps);break;
    }
    await delay(10000);
  }
}
