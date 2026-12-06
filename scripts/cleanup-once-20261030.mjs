// One user-authorized storage maintenance batch; never scheduled or auto-retried.
// Input is an explicit, inspected file manifest. No recursive deletion.
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {createHash, randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const execute = promisify(execFile);
const manifestPath = path.resolve(process.argv[2] ?? '');
const plan = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
if (plan.schema !== 'project_d_one_time_cleanup_20261030' || !plan.userAuthorizedOnce)
  throw Error('NOT_AUTHORIZED_ONE_TIME_MANIFEST');
const root = await fs.realpath(plan.root);
if (root !== process.cwd() || !manifestPath.startsWith(root + '/build/'))
  throw Error('WRONG_WORKSPACE');
const out = path.dirname(manifestPath);
const journal = path.join(out, 'actions.jsonl');
await fs.writeFile(path.join(out, 'started.json'), JSON.stringify({at: new Date().toISOString()}), {flag:'wx'});
const before = await fs.statfs(root);
const hash = async file => {
  const h=createHash('sha256');
  for await (const chunk of createReadStream(file)) h.update(chunk);
  return h.digest('hex');
};
const inspect = async row => {
  if (!row.path.startsWith(root + '/build/') || await fs.realpath(row.path) !== row.path)
    throw Error('OUTSIDE_EXACT_BUILD_TARGET');
  const s=await fs.lstat(row.path);
  if (!s.isFile() || s.isSymbolicLink() || s.ino!==row.ino || s.size!==row.bytes || s.mtimeMs!==row.mtimeMs)
    throw Error('TARGET_CHANGED: '+row.path);
  return s;
};
const record = async value => fs.appendFile(journal, JSON.stringify(value)+'\n');
const counts={deleted:0,compressed:0,skipped:0,removedAllocatedBytes:0,compressionAllocatedSaving:0};
try {
  // Validate all deletion targets before the first deletion.
  for (const row of plan.deleteFiles) await inspect(row);
  for (const row of plan.deleteFiles) {
    const s=await inspect(row);
    const sha256=await hash(row.path);
    await record({phase:'delete_intent',path:row.path,sha256,bytes:s.size,reason:row.reason});
    await fs.unlink(row.path);
    counts.deleted++;
    if(s.nlink===1) counts.removedAllocatedBytes+=s.blocks*512;
    await record({phase:'deleted',path:row.path,sha256,recoverable:false});
  }
  // Immutable historical JSON only. Preserve paths and every content byte.
  for (const row of plan.compressFiles) {
    const s=await inspect(row);
    if(s.nlink!==1) {counts.skipped++;await record({phase:'skip_hardlink',path:row.path});continue;}
    const available=await fs.statfs(root);
    if(available.bavail*available.bsize<Math.max(512*1048576,s.size*3)) throw Error('SPACE_RESERVE');
    const sha256=await hash(row.path);
    const temp=row.precompressedPath ?? row.path+'.cleanup-'+randomUUID()+'.tmp';
    if(!row.precompressedPath) await execute('/usr/bin/ditto',['--hfsCompression','--noclone',row.path,temp]);
    const copy=await fs.lstat(temp);
    if(copy.size!==s.size || await hash(temp)!==sha256) throw Error('LOSSLESS_COPY_MISMATCH: '+row.path);
    await inspect(row);
    if(copy.blocks>=s.blocks) {
      await fs.unlink(temp);counts.skipped++;
      await record({phase:'skip_no_saving',path:row.path,sha256});continue;
    }
    await record({phase:'compression_verified',path:row.path,temp,sha256,bytes:s.size,
      beforeAllocated:s.blocks*512,afterAllocated:copy.blocks*512});
    await fs.rename(temp,row.path);
    const final=await fs.stat(row.path);
    if(final.size!==s.size || final.ino!==copy.ino) throw Error('REPLACEMENT_IDENTITY_MISMATCH');
    counts.compressed++;counts.compressionAllocatedSaving+=(s.blocks-final.blocks)*512;
    await record({phase:'compressed',path:row.path,sha256,bytes:final.size,allocated:final.blocks*512,
      contentPreserved:true,pathPreserved:true});
    if(counts.compressed%100===0) console.log(JSON.stringify({stage:'progress',...counts}));
  }
  const after=await fs.statfs(root);
  const result={status:'complete',...counts,beforeAvailableBytes:before.bavail*before.bsize,
    afterAvailableBytes:after.bavail*after.bsize,freeSpaceDeltaBytes:(after.bavail*after.bsize)-(before.bavail*before.bsize),
    sourceChanged:false,automaticFutureCleanup:false,finishedAt:new Date().toISOString()};
  await fs.writeFile(path.join(out,'result.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(result));
} catch(error) {
  await record({phase:'stopped',error:String(error),...counts});
  console.error(JSON.stringify({status:'stopped',error:String(error),...counts}));
  process.exitCode=1;
}
