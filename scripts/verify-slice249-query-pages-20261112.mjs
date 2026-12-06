import fs from 'node:fs/promises';import path from 'node:path';import zlib from 'node:zlib';import assert from 'node:assert/strict';
import {materializePostgameResearchReadsV1} from '../packages/strategy-skills/postgame-research-artifacts-v1.mjs';
const root=path.resolve(process.argv[2]),report={status:'running',realModelCalls:0,nativeActions:0,games:[]};
try{
 for(const name of ['daelaam','daybreak']){
  const original=JSON.parse(zlib.gunzipSync(await fs.readFile(root+'/materials/'+name+'.json.gz')));
  const paged=JSON.parse(zlib.gunzipSync(await fs.readFile(root+'/paged-materials-v2/'+name+'.json.gz')));
  const pages=new Map(paged.toolEvidence.map(q=>[q.handle,q]));assert.equal(pages.size,paged.toolEvidence.length);
  let visited=0,maxBodyBytes=0;
  async function restore(handle){
   const q=pages.get(handle);assert(q,'Every published child must be readable');
   const result=await materializePostgameResearchReadsV1({kind:'read',results:[{handle,body:{artifactRef:q.artifactRef}}],newPages:[]});
   const b=result.results[0].body;visited++;maxBodyBytes=Math.max(maxBodyBytes,q.artifactRef.byteLength);
   if(Object.hasOwn(b,'value'))return b.value;
   if(b.encoding==='concatenate_text_parts'){let s='';for(const part of b.parts)s+=await restore(part);return s}
   assert.equal(b.encoding,'merge_children_by_keys');const entries=[];
   for(const child of b.children){const value=await restore(child.handle);if(Object.hasOwn(child,'key'))entries.push([child.key,value]);else for(const key of child.keys){assert(Object.hasOwn(value,key));entries.push([key,value[key]])}}
   return b.container==='array'?Object.assign([],Object.fromEntries(entries)):Object.fromEntries(entries);
  }
  for(const q of original.toolEvidence)assert.deepEqual(await restore(q.handle),q);
  assert.equal(visited,pages.size);report.games.push({name,queries:original.toolEvidence.length,pages:visited,maxBodyBytes,allFieldsPreserved:true});
 }
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};process.exitCode=1}
await fs.writeFile(root+'/query-pages-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
