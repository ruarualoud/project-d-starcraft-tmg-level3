// Maintenance only: an explicit inventory is required. No directory recursion,
// inferred targets, workflow changes, model calls or automatic production resume.
import * as fs from 'node:fs/promises';
import path from 'node:path';
import {promisify} from 'node:util';
import {gzip,gunzip} from 'node:zlib';
import {createHash} from 'node:crypto';
const zip=promisify(gzip),unzip=promisify(gunzip);
const sha=b=>createHash('sha256').update(b).digest('hex');
async function containedFile(root,file){
  const rel=path.relative(root,file);
  if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw Error('Outside explicit root');
  const real=await fs.realpath(file);
  if(real!==file)throw Error('Symlink targets are not cleanup candidates');
  const st=await fs.lstat(file);
  if(!st.isFile())throw Error('Only individual files may be archived');
  return st;
}
export async function archiveSelectedFiles({root,entries,manifestFile,onProgress=()=>{}}){
  root=await fs.realpath(root);
  const handle=await fs.open(manifestFile,'wx',0o600);
  const summary={archived:0,skipped:0,originalBytes:0,compressedBytes:0,errors:[],finished:false};
  const record=async value=>{await handle.write(JSON.stringify(value)+'\n');await handle.sync();};
  try{
    await record({type:'start',root,at:new Date().toISOString(),count:entries.length,
      policy:'gzip exact bytes; persisted SHA256 verified before unlink; no directories removed'});
    for(const entry of entries){
      try{
        const file=path.resolve(root,entry.relativePath),st=await containedFile(root,file);
        if(st.size!==entry.size||st.mtimeMs!==entry.mtime||st.ino!==entry.ino)throw Error('Inventory changed; original retained');
        const original=await fs.readFile(file),digest=sha(original),packed=await zip(original,{level:6});
        if(packed.length>=original.length){summary.skipped++;continue;}
        const destination=file+'.cleanup-20261028.gz';
        let reusedArchive=false;
        try{
          const archiveHandle=await fs.open(destination,'wx',0o600);
          try{await archiveHandle.writeFile(packed);await archiveHandle.sync();}finally{await archiveHandle.close();}
        }catch(error){
          // A previous cleanup can stop after the archive write, before unlink.
          // Never overwrite it: the same full byte/hash check below decides reuse.
          if(error.code!=='EEXIST')throw error;
          reusedArchive=true;
        }
        const saved=await fs.readFile(destination),restored=await unzip(saved);
        if(restored.length!==original.length||sha(restored)!==digest)throw Error('Archive verification failed; original retained');
        const now=await containedFile(root,file);
        if(now.size!==st.size||now.mtimeMs!==st.mtimeMs||now.ino!==st.ino)throw Error('Source changed during archival; original retained');
        const receipt={type:'verified',original:entry.relativePath,archive:path.relative(root,destination),
          originalBytes:original.length,archiveBytes:saved.length,sha256:digest,
          archiveSha256:sha(saved),originalMode:st.mode,originalMtimeMs:st.mtimeMs,reason:entry.reason,reusedArchive};
        await record(receipt);
        await fs.unlink(file);
        await record({type:'original_removed',original:entry.relativePath});
        summary.archived++;summary.originalBytes+=original.length;summary.compressedBytes+=saved.length;
        if(summary.archived%25===0)onProgress({...summary});
      }catch(error){summary.errors.push({path:entry.relativePath,error:error.message});await record({type:'error',...summary.errors.at(-1)});break;}
    }
    summary.finished=true;await record({type:'finish',...summary});onProgress({...summary});return summary;
  }finally{await handle.close();}
}

// Restore a selected archived file only; never overwrite another version.
// The archive is retained, so restoration is recoverable as well.
export async function restoreSelectedFile({root,receipt}){
  root=await fs.realpath(root);
  const archive=path.resolve(root,receipt.archive);await containedFile(root,archive);
  const destination=path.resolve(root,receipt.original),rel=path.relative(root,destination);
  if(!rel||rel.startsWith('..')||path.isAbsolute(rel))throw Error('Outside explicit root');
  if(await fs.realpath(path.dirname(destination))!==path.dirname(destination))throw Error('Symlink parent');
  const packed=await fs.readFile(archive);
  if(sha(packed)!==receipt.archiveSha256)throw Error('Archive hash mismatch');
  const bytes=await unzip(packed);
  if(bytes.length!==receipt.originalBytes||sha(bytes)!==receipt.sha256)throw Error('Original hash mismatch');
  await fs.writeFile(destination,bytes,{flag:'wx',mode:receipt.originalMode&0o777});
  await fs.utimes(destination,new Date(),new Date(receipt.originalMtimeMs));
  return {restored:receipt.original,bytes:bytes.length,sha256:receipt.sha256};
}
