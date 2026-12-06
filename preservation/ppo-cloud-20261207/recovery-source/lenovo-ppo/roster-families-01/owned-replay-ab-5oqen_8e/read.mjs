import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {performance} from 'node:perf_hooks';
const [impl,source,output]=process.argv.slice(2);const {createSqliteStarcraftTmgRoomStore}=await import(pathToFileURL(impl));
const s=createSqliteStarcraftTmgRoomStore({filename:path.join(source,'room.sqlite'),encryption:{key:Buffer.alloc(32,0x33),keyId:'t28-engineering-storage',trustLevel:'development_fixture'},reuseCommittedRoomRow:true});
const id=path.basename(source),ms=[],cpuMs=[],digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
try{
 let first,digests;
 for(let i=0;i<4;i++){const t=performance.now(),c=process.cpuUsage();const r=await s.loadOwnedReplayInputs(id);const cpu=process.cpuUsage(c);
 ms.push(+(performance.now()-t).toFixed(2));cpuMs.push(+((cpu.user+cpu.system)/1000).toFixed(2));
 if(!i){first={opening:digest(r.initialEnvelope),checkpoint:digest(r.latestCheckpoint),journal:digest(r.privateJournal),count:r.privateJournal.length,
 accepted:r.privateJournal.filter(x=>x.payload.type==='accepted_transition').length,checkpointRevision:r.latestCheckpoint.stateRevision,chainHead:r.privateJournal.filter(x=>x.payload.type==='accepted_transition').at(-1).payload.payload.receipt.journalHash};}
 if(i===3){digests={opening:digest(r.initialEnvelope),checkpoint:digest(r.latestCheckpoint),journal:digest(r.privateJournal)};assert.equal(first.opening,digests.opening);assert.equal(first.checkpoint,digests.checkpoint);assert.equal(first.journal,digests.journal);}
 }
 await fs.writeFile(output,JSON.stringify({first,ms,cpuMs,peakRSSKiB:process.resourceUsage().maxRSS})+'\n',{flag:'wx'});
}finally{s.close();}
