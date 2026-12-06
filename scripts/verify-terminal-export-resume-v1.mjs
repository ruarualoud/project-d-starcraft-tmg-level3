import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createStarcraftTmgTrainingExportRuntimeV1} from '../packages/training-data/training-export-v1.mjs';

// Concrete regression: ENOSPC recovery rewrote completed formats. The original
// Native step is read-only; this checks serialization/recovery, not rule truth.
const [source, output, mode] = process.argv.slice(2);
assert(['red','remaining'].includes(mode));
await fs.mkdir(output,{recursive:true});
const checkpoint=JSON.parse(await fs.readFile(path.join(source,'trajectory-checkpoint.json'),'utf8'));
const step=JSON.parse(gunzipSync(await fs.readFile(path.join(source,'steps/000000.json.gz'))));
const trajectory={...checkpoint.header,steps:[step]};
const runtime=createStarcraftTmgTrainingExportRuntimeV1({trajectoryVerifier:value=>{
  assert.equal(value.steps.length,1);assert.deepEqual(value.steps[0],step);
}});
const receipt={status:'running',mode,realModelCalls:0,originalRoomWrites:0,
  scope:'one saved Native step; actual exportToDirectory; serializer boundary only'};
try{
  if(mode==='red') await assert.rejects(runtime.exportToDirectory(trajectory,output,progress=>{
    if(progress.stage==='muzero')throw Error('INJECTED_PROCESS_EXIT_AFTER_MUZERO');
  }),/INJECTED_PROCESS_EXIT_AFTER_MUZERO/);
  const names=['trajectory.ndjson.gz','trajectory.muzero.json.gz'];
  const before=await Promise.all(names.map(async n=>({n,...await fs.stat(path.join(output,n))})));
  const stages=[];
  const result=await runtime.exportToDirectory(trajectory,output,async progress=>{
    stages.push(progress);
    for(const row of before)assert.equal((await fs.stat(path.join(output,row.n))).mtimeMs,row.mtimeMs,
      'Completed format must not be rewritten on recovery: '+row.n);
  });
  assert.equal(result.roundTrips.rlds.exactCanonicalParity,true);
  assert.deepEqual(stages.map(row=>[row.stage,row.reused]),[['ndjson',true],['muzero',true],['rlds',false]]);
  // Same filename with a different expected episode must not be silently reused
  // or overwritten; preserve all completed bytes on a source conflict.
  await assert.rejects(runtime.exportToDirectory({...trajectory,episodeId:'different-episode'},output));
  receipt.status='passed';receipt.stages=stages;receipt.roundTrips=result.roundTrips;
}catch(error){receipt.status='failed';receipt.error=error.message;process.exitCode=1;}
await fs.writeFile(path.join(output,mode+'.json'),JSON.stringify(receipt,null,2));
console.log(JSON.stringify(receipt));
