import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const root=process.cwd(),out=import.meta.dirname;
const load=async f=>JSON.parse(await fs.readFile(path.join(out,f)));
const inputFor=async b=>JSON.parse(gunzipSync(await fs.readFile(path.join(out,b+'.input.private.gz'))));
const summary=await load('pair.public.json');assert.equal(summary.results.length,6);
assert.equal(summary.originalRoomAndLedgersUnchanged,true);
const {authority}=(await inputFor('F')).spatialActionSpace;
const {createWave4AssaultPriorityProbe}=await import(pathToFileURL(path.join(root,'scripts/support/wave4-assault-priority-probe.mjs')));
const probe=createWave4AssaultPriorityProbe({root,initialFile:path.resolve(out,'../bounded-v1/initial.state.private.gz'),initialHash:'81efec4425bed7475247daf193d458894c99e63d7283729bcee121681b52c94a',roomId:authority.roomId,matchBindingHash:authority.matchBindingHash,manifestHash:authority.releaseBinding.manifestHash,runtimeHash:authority.releaseBinding.runtimeHash});
try{
 const warm=await probe.warm();assert.equal(warm.status,'ready');const boards=[];
 for(const board of ['D','E','F']){
  const input=await inputFor(board);const host=await load(board+'-host/result.public.json'),self=await load(board+'-self/result.public.json');
  const {ownUnitId,enemyUnitId}=host.changedPair;
  assert.deepEqual(host.changedPair,self.changedPair);
  const full=await probe.inspect(input,path.join(out,board+'.state.private.gz'));assert.equal(full.status,'known');
  const verified=full.branches.map(b=>{const [shooter,target]=b.firstActor===authority.seatKey?[ownUnitId,enemyUnitId]:[enemyUnitId,ownUnitId];return {firstActor:b.firstActor,marker:b.markerHolder,shooter,target,matchingShots:b.shots.filter(s=>s.shooter===shooter&&s.targets.some(t=>t.unitId===target)).map(s=>s.weapon),allVisibleShots:b.shots.flatMap(s=>s.targets.map(t=>({shooter:s.shooter,target:t.unitId,weapon:s.weapon})))}});const expected={D:[true,false],E:[false,true],F:[false,false]}[board];
  const checks=[self,host].flatMap(run=>run.queryTimings.filter(q=>q.kind==='assault.inspect_changed_pair'&&q.result?.directions).map(q=>({arm:run.arm,match:q.result.directions.every(d=>{const v=verified.find(v=>v.shooter===d.shooterId&&v.target===d.targetId);return v&&d.relation!=='unknown'&&(d.relation==='geometry_allows')===(v.matchingShots.length>0)} )})));
  const shape=verified.map(v=>v.matchingShots.length>0);const entry={board,stateHash:host.stateHash,elapsedMs:full.elapsedMs,expectedShape:expected,actualShape:shape,shapeMatches:JSON.stringify(shape)===JSON.stringify(expected),verified,checks};
  boards.push(entry);await fs.writeFile(path.join(out,'oracle-'+board+'.public.json'),JSON.stringify(entry,null,2));
  console.log(JSON.stringify({board,shape,checks}));
 }
 await fs.writeFile(path.join(out,'post-hoc-oracle.public.json'),JSON.stringify({completedAfterSixArms:true,coldMs:warm.elapsedMs,boards},null,2));
}finally{await probe.close();}
