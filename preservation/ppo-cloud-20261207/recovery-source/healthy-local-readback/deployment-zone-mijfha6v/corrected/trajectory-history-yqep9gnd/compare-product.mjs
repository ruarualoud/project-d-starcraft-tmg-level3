import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import {fileURLToPath,pathToFileURL} from 'node:url';
const base=path.dirname(fileURLToPath(import.meta.url));const mode=process.argv[2];
assert.ok(['product'].includes(mode));
const {createViewerStateInterner}=await import(pathToFileURL('/Volumes/Lenovo/ProjectD-Codex/starcraft-ppo-route-20261201/starcraft-tmg-level3/packages/training-data/player-view-trajectory-storage-v1.mjs'));
const fixtures=JSON.parse(fs.readFileSync(base+'/fixtures.public.json')).records;
const cache=new Map(), previous=new Map(),retained=[];let shared=0,expected=0,appends=0,replacements=0;
const encoded=createHash('sha256');global.gc();const initial=process.memoryUsage().heapUsed,cpu=process.cpuUsage(),start=performance.now();
const stream=createInterface({input:fs.createReadStream(base+'/actual-histories.ndjson')});
for await(const line of stream) {
  const r=JSON.parse(line);const meta=fixtures[retained.length];
  assert.equal(meta.revision,r.revision);assert.equal(meta.seat,r.seat);assert.equal(meta.room,r.room);
  if(!cache.has(r.room))cache.set(r.room,createViewerStateInterner());
  const view=cache.get(r.room)({log:r.log},r.seat);const raw=JSON.stringify(view.log);
  assert.equal(createHash('sha256').update(raw).digest('hex'),meta.hash);
  const last=previous.get(r.room+r.seat);
  if(last && last.length){if(last.length<view.log.length && raw.startsWith(JSON.stringify(last).slice(0,-1)+',')){appends++;expected+=last.length;shared+=last.filter((entry,i)=>entry===view.log[i]).length;}else replacements++;}
  previous.set(r.room+r.seat,view.log);encoded.update(raw);retained.push(view);
}
global.gc();global.gc();const retainedHeapBytes=process.memoryUsage().heapUsed-initial;
const used=process.cpuUsage(cpu);const summary={mode,samples:retained.length,appends,replacements,unchangedEntriesAcrossAppends:expected,sharedEntryReferences:shared,
 retainedHeapBytes,wallSeconds:(performance.now()-start)/1000,cpuSeconds:(used.user+used.system)/1e6,peakResidentKiB:process.resourceUsage().maxRSS,
 outputDigest:encoded.digest('hex'),trainingTruth:false};
fs.writeFileSync(base+'/'+mode+'-measured.public.json',JSON.stringify(summary,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(summary));
