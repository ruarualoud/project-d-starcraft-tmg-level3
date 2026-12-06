import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
// Trusted Host configuration only. Paths are relative to this checkout.
export async function fingerprintNativeCodeV1(root,entries){
 const files=new Set();
 const relative=p=>{const r=path.relative(root,path.resolve(root,p));
  if(!r||r.startsWith('..')||path.isAbsolute(r))throw Error('NATIVE_CODE_PATH_OUTSIDE_ROOT');return r;};
 async function visit(input){
  const name=relative(input),absolute=path.join(root,name),info=await fs.lstat(absolute);
  if(info.isSymbolicLink())throw Error('NATIVE_CODE_LINK_UNPINNED:'+name);
  if(info.isDirectory()){
   const rows=await fs.readdir(absolute,{withFileTypes:true});
   for(const row of rows.sort((a,b)=>a.name.localeCompare(b.name)))if(!row.name.startsWith('._'))await visit(path.join(name,row.name));
  }else if(info.isFile()&&/\.(?:mjs|cjs|js)$/.test(name))files.add(name);
 }
 for(const entry of entries)await visit(entry);
 const ordered=[...files].sort();if(!ordered.length)throw Error('NATIVE_CODE_SET_EMPTY');
 const records=[];
 for(let i=0;i<ordered.length;i+=24)records.push(...await Promise.all(ordered.slice(i,i+24).map(async file=>{
  const bytes=await fs.readFile(path.join(root,file));
  if(bytes.includes(0))throw Error('NATIVE_CODE_ZERO_BYTE:'+file);
  return {file:file.split(path.sep).join('/'),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
 })));
 const body={schemaVersion:'wave4_native_implementation_fingerprint_v1',files:records};
 return {...body,implementationHash:createHash('sha256').update(JSON.stringify(body)).digest('hex'),fileCount:records.length};
}
