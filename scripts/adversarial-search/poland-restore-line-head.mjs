import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {folder,openQueue,solverVersion} from './poland-long-jobs.mjs';
import {atomicWrite} from '../lib/development-context.mjs';

const [job,head]=process.argv.slice(2);
assert([job,head].every(x=>x&&/^[a-f0-9]{64}$/.test(x)));
const queue=openQueue(),live=path.join(folder,job+'.sqlite'),dir=path.join(folder,'recovery',job);
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const suffixes=['','-wal','-journal'];
function fingerprint(file){
  return Object.fromEntries(suffixes.filter(s=>fs.existsSync(file+s)&&fs.statSync(file+s).size>0)
    .map(s=>[s,{size:fs.statSync(file+s).size,sha256:sha(file+s)}]));
}
function run(name){
  const p=spawnSync(process.execPath,['scripts/adversarial-search/'+name+'.mjs',job],{stdio:'inherit',env:process.env});
  assert.equal(p.status,0,name+' '+(p.error?.message??p.signal??''));
}
try{
  const task=queue.prepare('select * from job where id=?').get(job);
  assert.equal(task.version,solverVersion());assert.equal(task.status,'repairing');
  assert(queue.prepare("select start from line_request where job=? and head=? and status='error'").get(job,head));
  fs.mkdirSync(dir,{recursive:true});
  const retained=path.join(dir,'retained.sqlite'),checkpoint=path.join(dir,'line-capture.public.json');
  if(!fs.existsSync(checkpoint)){
    const first=fingerprint(live);assert(first['']);
    // A byte-for-byte copy of a quarantined database and any committed WAL frames.
    // Never apply a SQL write or SQLite checkpoint to the damaged source.
    for(const s of Object.keys(first)){
      if(fs.existsSync(retained+s))assert.equal(sha(retained+s),first[s].sha256);
      else fs.copyFileSync(live+s,retained+s,fs.constants.COPYFILE_EXCL);
    }
    assert.deepEqual(fingerprint(live),first);assert.deepEqual(fingerprint(retained),first);
    await atomicWrite(checkpoint,JSON.stringify({job,head,files:first},null,2)+'\n');
  }
  const copy=new DatabaseSync(retained,{readOnly:true});
  try{assert(copy.prepare('select id from node indexed by sqlite_autoindex_node_1 where id=?').get(head));}finally{copy.close();}
  run('poland-rebuild-tree');
  const proof=JSON.parse(fs.readFileSync(path.join(dir,'verified.public.json')));
  assert.equal(proof.sqliteIntegrity,'ok');assert(proof.recovered.some(r=>r.id===head));
  run('poland-activate-recovered-tree');
  assert.equal(queue.prepare("select count(*) as n from line_request where job=? and head=? and status='error'").get(job,head).n,0);
}finally{queue.close();}
