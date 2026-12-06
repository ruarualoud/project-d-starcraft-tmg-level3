import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [work, campaign, local, review] = process.argv.slice(2);
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const fixed=await read(path.join(review,'finish-only.public.json'));
const {withRosterCollectorLease,startCompletedCollectionMirror}=await import(pathToFileURL(path.join(work,'scripts/support/starcraft-roster-campaign-scheduler.mjs')));
const {hasCompletePpoSeatVisibility}=await import(pathToFileURL(path.join(work,'scripts/support/starcraft-ppo-seat-visibility-audit.mjs')));
const state=path.join(local,'mirror-state'),games=path.join(campaign,'games'),verifyLease=path.join(state,'campaign-verification');
await fs.mkdir(verifyLease,{recursive:true});await startCompletedCollectionMirror({games,state,archives:path.join(campaign,'committed-room-archives')});
const runVerifier=file=>new Promise((resolve,reject)=>{
 const p=spawn(process.execPath,[path.join(work,'scripts/verify-starcraft-ppo-collection-v1.mjs'),file],{cwd:work,stdio:'inherit'});
 p.once('error',reject);p.once('exit',(code,sig)=>code===0?resolve():reject(new Error('verifier '+(sig??code))));
});
assert.equal(fixed.rooms.length,2);
await Promise.all(fixed.rooms.map(async ({job,room,mode})=>{
 try{
   const dir=path.join(games,job),collection=path.join(dir,'collection.public.json');
   await withRosterCollectorLease(dir,()=>{});
   const source=await read(collection);assert.deepEqual(source.results.map(x=>x.episodeId),[room]);
   assert.equal(path.basename(source.results[0].directory),room);
   await withRosterCollectorLease(verifyLease,async ()=>{
     const file=path.join(dir,'verification.public.json');
     let previous;try{previous=await read(file);}catch(e){if(e.code!=='ENOENT')throw e;}
     if(!previous)await runVerifier(collection);
     const audit=(await read(file)).results;assert.equal(audit.length,1);
     const [a]=audit;assert.equal(a.episodeId,room);assert.equal(a.rolloutHash,source.results[0].rolloutHash);
     assert.equal(a.finalStateHash,source.results[0].finalStateHash);
     assert.ok(a.coldProcessReplay && a.terminal && a.actorReencodingMatches && hasCompletePpoSeatVisibility(a,mode==='locked'?'open':'closed'));
   });console.log(JSON.stringify({room,completed:true}));
 }catch(e){console.error(JSON.stringify({room,error:e.message}));process.exitCode=1;}
}));
