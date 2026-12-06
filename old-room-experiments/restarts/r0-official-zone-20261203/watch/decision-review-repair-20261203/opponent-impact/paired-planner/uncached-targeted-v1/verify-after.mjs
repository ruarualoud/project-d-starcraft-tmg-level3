import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const root=process.cwd(),out=import.meta.dirname;
const load=async f=>JSON.parse(await fs.readFile(path.join(out,f),'utf8'));
const summary=await load('pair.public.json');
assert.deepEqual(summary.results.map(r=>r.arm),['control','targeted']);
const input=JSON.parse(gunzipSync(await fs.readFile(path.join(out,'C.input.private.gz'))));
const {authority}=input.spatialActionSpace;
const {createWave4AssaultPriorityProbe}=await import(pathToFileURL(path.join(root,'scripts/support/wave4-assault-priority-probe.mjs')));
const probe=createWave4AssaultPriorityProbe({root,initialFile:path.resolve(out,'../bounded-v1/initial.state.private.gz'),initialHash:'81efec4425bed7475247daf193d458894c99e63d7283729bcee121681b52c94a',roomId:authority.roomId,matchBindingHash:authority.matchBindingHash,manifestHash:authority.releaseBinding.manifestHash,runtimeHash:authority.releaseBinding.runtimeHash});
const guided=await load('guided-preservation.public.json');assert.ok(guided.originalRoomAndLedgersUnchanged);const result=await load('guided/result.public.json');
try{
 const warm=await probe.warm();assert.equal(warm.status,'ready');
 const full=await probe.inspect(input,path.join(out,'C.state.private.gz'));assert.equal(full.status,'known');
 const {ownUnitId,enemyUnitId}=result.changedPair;
 const verified=full.branches.map(b=>{const [shooter,target]=b.firstActor===authority.seatKey?[ownUnitId,enemyUnitId]:[enemyUnitId,ownUnitId];return {firstActor:b.firstActor,marker:b.markerHolder,shooter,target,matchingShots:b.shots.filter(s=>s.shooter===shooter&&s.targets.some(t=>t.unitId===target)).map(s=>s.weapon),otherVisibleShots:b.shots.flatMap(s=>s.targets.map(t=>[s.shooter,t.unitId])).filter(([s,t])=>s!==shooter||t!==target).length}});
 const actual=result.queryTimings.find(q=>q.kind==='assault.inspect_changed_pair')?.result?.directions || result.rulesQueries?.find(q=>q.queryKind==='assault.inspect_changed_pair')?.directions;
 if(actual){for(const v of verified){const r=actual.find(r=>r.shooterId===v.shooter&&r.targetId===v.target);assert.ok(r);if(r.relation!=='unknown')assert.equal(r.relation==='geometry_allows',v.matchingShots.length>0);}}
 const outData={stateHash:authority.stateHash,completedAfterAllThreeArms:true,coldMs:warm.elapsedMs,elapsedMs:full.elapsedMs,verified,modelReceiptCompared:!!actual};
 await fs.writeFile(path.join(out,'post-hoc-oracle.public.json'),JSON.stringify(outData,null,2));console.log(JSON.stringify(outData));
}finally{await probe.close()}
