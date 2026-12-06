import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const root=process.cwd(), out=import.meta.dirname, fixtures=path.dirname(out);
const {createWave4AssaultPriorityProbe}=await import(pathToFileURL(path.join(root,'scripts/support/wave4-assault-priority-probe.mjs')));
const gold=JSON.parse(await fs.readFile(path.join(fixtures,'../r29-branches.public.json')));
const readInput=async arm=>JSON.parse(gunzipSync(await fs.readFile(path.join(fixtures,arm+'.input.private.gz'))));
const authority=(await readInput('A')).spatialActionSpace.authority;
const probe=createWave4AssaultPriorityProbe({root,initialFile:path.join(out,'initial.state.private.gz'),
 initialHash:'81efec4425bed7475247daf193d458894c99e63d7283729bcee121681b52c94a',
 roomId:authority.roomId,matchBindingHash:authority.matchBindingHash,manifestHash:authority.releaseBinding.manifestHash,runtimeHash:authority.releaseBinding.runtimeHash});
try {
 const ready=await probe.warm();assert.equal(ready.status,'ready');
 for(const [idx,arm] of ['A','B'].entries()){
  const input=await readInput(arm), result=await probe.inspect(input,path.join(fixtures,arm+'.state.private.gz'));
  const reference=JSON.parse(await fs.readFile(path.join(out,arm+'.oracle.public.json')));
  assert.equal(result.status,'known');assert.deepEqual(result.branches,reference.evidence.branches);
  console.log(JSON.stringify({arm,elapsedMs:result.elapsedMs,coldMs:ready.elapsedMs,expectedBranches:gold.cases[idx].branches.length}));
 }
}finally{await probe.close();}
