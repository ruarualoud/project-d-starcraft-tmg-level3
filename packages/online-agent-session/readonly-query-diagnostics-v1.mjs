import fs from 'node:fs';import path from 'node:path';
const allowed=['operation','stage','stateRevision','stateHash','queryKind','domainId','elapsedMs','threadCpuElapsedMs','examinedGeneratedCandidateCount','attemptedCandidateCount','instantiatedCandidateCount','optionCount','generatedCandidateCount','failureCode','workerCount','capacity','queueElapsedMs','jobCount','index','startedAtMs','completedAtMs','code'];
// Diagnostic metadata only. Never return it to a model or accept a Rules verdict
// from it. A synchronous, throttled write remains visible during CPU-bound work.
export function createStarcraftTmgReadonlyQueryDiagnosticsV1({directory,roomId,seatKey,now=Date.now,channel='query'}){
 if(!['query','hosted_stage'].includes(channel))throw Error('READONLY_DIAGNOSTIC_CHANNEL_INVALID');
 const file=path.join(directory,channel==='query'?'query-progress.public.json':'hosted-stage-progress.public.json');fs.mkdirSync(directory,{recursive:true});
 let previousAt=-Infinity,sequence=0;
 return Object.freeze({file,observe(event={}){
  if(event.roomId&&event.roomId!==roomId||event.seatKey&&event.seatKey!==seatKey)return false;
  const at=now(),critical=/(?:_started|_dispatched|_failed|_closed|search_completed|query_completed|stage_completed)$/.test(String(event.stage||''));
  if(!critical&&at-previousAt<250)return false;
  const authority=event.authority||event.observationAuthority||{};
  const safe=Object.fromEntries(allowed.filter(k=>event[k]!==undefined).map(k=>[k,event[k]]));
  if(safe.stateHash===undefined&&authority.stateHash)safe.stateHash=authority.stateHash;
  if(safe.stateRevision===undefined&&Number.isSafeInteger(authority.stateRevision))safe.stateRevision=authority.stateRevision;
  const record={schemaVersion:channel==='query'?'starcraft_tmg_readonly_query_progress_v1':'starcraft_tmg_hosted_stage_progress_v1',roomId,seatKey,runnerPid:process.pid,sequence:++sequence,
   ...safe,observedAtMs:event.observedAtMs??at,receivedAtMs:at,rulesAuthority:false,mutationAuthority:false,trainingTruth:false};
  const temporary=file+'.tmp-'+process.pid;let fd;
  try{fd=fs.openSync(temporary,'w',0o600);fs.writeFileSync(fd,JSON.stringify(record,null,2)+'\n');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(temporary,file);previousAt=at;return true;}
  catch{try{if(fd!==undefined)fs.closeSync(fd);}catch{}return false;}
 }});
}
