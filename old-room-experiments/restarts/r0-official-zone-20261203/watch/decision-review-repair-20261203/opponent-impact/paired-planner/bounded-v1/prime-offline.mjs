import {Worker} from 'node:worker_threads';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
const root=process.cwd(), local=import.meta.dirname, fixtures=path.dirname(local);
const gold=JSON.parse(await fs.readFile(path.join(fixtures,'../r29-branches.public.json')));
let worker;
const recv=(ms)=>new Promise((resolve,reject)=>{
 const finish=(callback,value)=>{clearTimeout(timer);worker.off('message',message);worker.off('error',error);worker.off('exit',gone);callback(value)};
 const message=m=>finish(resolve,m), error=e=>finish(reject,e), gone=()=>error(Error('worker exited'));
 const timer=setTimeout(()=>{error(Error('hard deadline '+ms));worker.terminate()},ms);
 worker.once('message',message);worker.once('error',error);worker.once('exit',gone);
});
try{for(const [idx,arm] of ['A','B'].entries()){
 const input=JSON.parse(gunzipSync(await fs.readFile(path.join(fixtures,arm+'.input.private.gz'))));
 const candidates=input.spatialActionSpace.finiteActions;
 const units=input.spatialObservation.units.map(({unitId,unitName,sideKey})=>({unitId,unitName,sideKey}));
 const data={root,initialFile:path.join(local,'initial.state.private.gz'),stateFile:path.join(fixtures,arm+'.state.private.gz'),authority:{initialHash:'81efec4425bed7475247daf193d458894c99e63d7283729bcee121681b52c94a',stateHash:input.spatialObservation.stateHash,runtimeHash:input.roomProjection.room.rulesRuntimeBinding.runtimeHash},units,candidates};
 if(!worker){
  const cold=performance.now();worker=new Worker(path.join(root,'scripts/support/wave4-assault-priority-probe-worker.mjs'),{workerData:{root,initialFile:data.initialFile,authority:data.authority}});
  const ready=await recv(240000);assert.equal(ready.status,'ready');const coldMs=Math.round(performance.now()-cold);console.log('coldMs',coldMs);await fs.writeFile(path.join(local,'preparation.public.json'),JSON.stringify({coldMs,mode:'offline_read_only',maxColdMs:240000,maxBothBranchesMs:90000}));
 }
 const start=performance.now();const pending=recv(90000);worker.postMessage(data);const evidence=await pending;
 const ms=Math.round(performance.now()-start);
 console.log(JSON.stringify({arm,ms,status:evidence.status,reason:evidence.reason,shots:evidence.branches?.map(b=>b.shots.length)}));
 assert.equal(evidence.status,'known');
 for(const expected of gold.cases[idx].branches){
  const branch=evidence.branches.find(b=>b.firstActor===expected.side);
  const shot=branch.shots.find(row=>row.shooter===expected.shooter && row.targets.some(t=>t.unitId===expected.target));
  assert.equal(!!shot,expected.hasShot);
  if(shot)assert.equal(shot.targets.find(t=>t.unitId===expected.target).hitDice,expected.shots.find(s=>s.targets.includes(expected.target)).hitDice);
 }
 await fs.writeFile(path.join(local,arm+'.oracle.public.json'),JSON.stringify({ms,evidence,authority:input.spatialActionSpace.authority,candidateIds:candidates.map(c=>c.candidateId)},null,2));
}
}finally{await worker?.terminate()}
