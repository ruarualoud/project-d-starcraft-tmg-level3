import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import fs from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [root,dir]=process.argv.slice(2),target='packages/product-composition/official-blast-template-coverage-runtime-v1.mjs';
const read=async f=>JSON.parse(await fs.readFile(join(dir,f),'utf8'));
const trial=await fs.readFile(join(dir,'coverage-trial.mjs'),'utf8');
assert.equal(await fs.readFile(join(root,target),'utf8'),await fs.readFile(join(dir,'coverage-original.mjs'),'utf8'));
let calls=0,hits=0,computedRejections=0;
globalThis.countGeometryRepeat=k=>{if(k==='hit')hits++;else if(k==='reject')computedRejections++;else calls++;};
const instrumented=trial.replace('if (source === null) fail(noVisibleTarget);',"if (source === null) { globalThis.countGeometryRepeat('hit'); fail(noVisibleTarget); }")
 .replace('source = inspectOfficialSelectedRosterRangedTargetGeometryV1(', "globalThis.countGeometryRepeat('lookup'); source = inspectOfficialSelectedRosterRangedTargetGeometryV1(")
 .replace('batch.sources?.set(sourceKey, null);',"{ globalThis.countGeometryRepeat('reject'); batch.sources?.set(sourceKey, null); }");
assert.ok(['hit','reject','lookup'].every(x=>instrumented.includes("countGeometryRepeat('"+x+"')")));
registerHooks({load(url,context,next){const output=next(url,context);return url===pathToFileURL(join(root,target)).href?{...output,source:instrumented}:output;}});
const load=async f=>import(pathToFileURL(join(root,f)));const {hashStarcraftTmgContract:hash}=await load('packages/authoritative-engine/referee-crypto-v1.mjs');
const {loadPpoV31Inputs,openPpoV31Room}=await load('scripts/support/starcraft-ppo-v31-host-v1.mjs');
const [src,restore,sample]=await Promise.all(['source.public.json','restore.public.json','sample.private.json'].map(read));
const roomId=restore.room,directory=restore.restoredRoom;const policy=JSON.parse(await fs.readFile(join(directory,'behavior-checkpoint.json'),'utf8'));
const loaded=await loadPpoV31Inputs(root);
const host=await openPpoV31Room({loaded,directory,roomId,matchId:roomId+'-chance',readOnly:true,sceneKind:policy.freeze.scenario,candidateVersion:policy.freeze.candidateVersion});
try{
 const {envelope}=await host.native.store.loadOwnedRoom(roomId);
 assert.equal(envelope.stateHash,src.preStateHash);assert.equal(envelope.journalHeadHash,src.preReceipt);assert.equal(src.preRevision,389);
 assert.equal(sample.stateHash,envelope.stateHash);assert.equal(sample.toPlay,src.seat);
 const before=hash(envelope.state);calls=hits=computedRejections=0;const start=process.cpuUsage();
 const legal=host.native.engine.legalSpace(envelope,{internalServerAuthority:true,sideKey:src.seat});
 const elapsed=process.cpuUsage(start),cpuMs=(elapsed.user+elapsed.system)/1000;
 assert.equal(legal.legalSpaceHash,sample.legalSpaceHash);assert.equal(hash(envelope.state),before);
 assert.ok(hits>0 && calls>0 && computedRejections>0);
 const result={room:roomId,revision:src.preRevision,stateHash:envelope.stateHash,receiptHash:envelope.journalHeadHash,
 legalSpaceHash:legal.legalSpaceHash,signedLegalSpaceMatches:true,sourceSha256:createHash('sha256').update(trial).digest('hex'),
 nativeTargetGeometryCalls:calls,reusedUnitRangeRejections:hits,nativeRangeRejections:computedRejections,
 finiteActions:legal.finiteActions.length,parameterDomains:legal.parameterDomains.length,processCpuMs:cpuMs,
 nativeStateUnchanged:true,trainingTruth:false};
 await fs.writeFile(join(dir,'target-repeat-legal.public.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
}finally{host.native.store.close();}
