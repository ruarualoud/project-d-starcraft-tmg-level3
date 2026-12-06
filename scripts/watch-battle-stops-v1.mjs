import fs from 'node:fs/promises';
import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {classifyStarcraftTmgOwnedLiveDriverOutcomeV1 as classify} from '../packages/online-agent-session/owned-live-driver-outcome-v1.mjs';
const exec=promisify(execFile), script=fileURLToPath(import.meta.url);
const args=process.argv.slice(2), matrix=path.resolve(args.find(x=>!x.startsWith('--'))||'');
if(!args.find(x=>!x.startsWith('--')))throw Error('Usage: node scripts/watch-battle-stops-v1.mjs <matrix-directory> [--once] [--notify-desktop]');
const out=path.join(matrix,'stop-monitor'), intervalMs=30000, slowMs=20*60*1000;
const once=args.includes('--once'), desktop=args.includes('--notify-desktop');
await fs.mkdir(out,{recursive:true});
async function read(file){try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}}
async function save(name,value){const target=path.join(out,name);await fs.writeFile(target+'.next',JSON.stringify(value,null,2));await fs.rename(target+'.next',target);}
async function processes(){const {stdout}=await exec('/bin/ps',['-axo','pid=,stat=,command='],{maxBuffer:4*1024*1024});return new Map(stdout.split('\n').flatMap(line=>{const m=line.trim().match(/^(\d+)\s+(\S+)\s+(.*)$/);return m?[[Number(m[1]),{stat:m[2],command:m[3]}]]:[]}));}
const roomMatches=(command,room)=>command.includes(room)||command.split(/\s+/).includes('--run-id='+path.basename(room));
const belongs=(table,pid,room,kind)=>{const p=table.get(Number(pid));return Boolean(p&&!/[ZX]/.test(p.stat)&&roomMatches(p.command,room)&&p.command.includes(kind==='driver'?'run-ticket-23-slice-248-agent-agent-web-v1.mjs':'serve-ticket-23-slice-248-agent-agent-web-v1.mjs'));};
let events=(await read(path.join(out,'alerts.json')))?.events||[];
let stopping=false;process.once('SIGTERM',()=>stopping=true);process.once('SIGINT',()=>stopping=true);
const old=await read(path.join(out,'monitor.json')), initialProcesses=await processes();
if(old?.pid!==process.pid && initialProcesses.get(old?.pid)?.command.includes(script))throw Error('MONITOR_ALREADY_RUNNING:'+old.pid);
await save('monitor.json',{pid:process.pid,script,startedAt:new Date().toISOString(),intervalMs,desktopNotificationsRequested:desktop,agentWakeConnected:false,automaticRecovery:false});
async function announce(event){
 if(!desktop)return {requested:false};
 const message=event.arm+' · '+event.kind+' · r'+(event.actionCount??'?')+' · '+event.reason;
 try{await exec('/usr/bin/osascript',['-e','on run argv','-e','display notification (item 1 of argv) with title "Project D 对局提醒"','-e','end run',message],{timeout:5000,maxBuffer:2000});return{requested:true,commandAccepted:true,deliveryConfirmed:false};}
 catch(e){return{requested:true,commandAccepted:false,error:e.code||'NOTIFICATION_FAILED',deliveryConfirmed:false};}
}
async function tick(){
 const table=await processes(), now=Date.now(), rooms=[],newEvents=[];
 for(const entry of await fs.readdir(matrix,{withFileTypes:true})){
  if(!entry.isDirectory()||entry.name==='stop-monitor')continue;
  const runFile=path.join(matrix,entry.name,'battle-run.json');
  let run;try{run=await read(runFile);}catch(e){rooms.push({arm:entry.name,state:'observation_error',reason:e.code||e.name});continue;}
  if(!run)continue;
  if(!run.roomDirectory){rooms.push({arm:entry.name,state:'not_started'});continue;}
  const room=path.resolve(run.roomDirectory), progressFile=path.join(room,'progress.json');
  let progress;try{progress=await read(progressFile);}catch(e){rooms.push({arm:entry.name,state:'observation_error',reason:e.code||e.name});continue;}
  const startedAt=run.resumedAt||run.startedAt, since=Date.parse(startedAt), updated=Date.parse(progress?.updatedAt);
  const fresh=Number.isFinite(since)&&Number.isFinite(updated)&&updated>=since;
  const driverAlive=belongs(table,run.driverPid,room,'driver');
  const discoveredHost=[...table].find(([,p])=>!/[ZX]/.test(p.stat)&&roomMatches(p.command,room)&&p.command.includes('serve-ticket-23-slice-248-agent-agent-web-v1.mjs'))?.[0];
  const hostAlive=Boolean(discoveredHost);
  const status={arm:entry.name,roomDirectory:room,roomId:run.match?.roomId||null,runStartedAt:startedAt,
    driverPid:run.driverPid,hostPid:discoveredHost||run.hostPid||null,driverAlive,hostAlive,
    actionCount:progress?.actionCount??run.resumedFromRevision??null,round:progress?.round??null,phase:progress?.phase??null,
    lastProgressAt:progress?.updatedAt||null,estimatedCostCny:progress?.estimatedCostCny??null,
    evidence:{runFile,progressFile},state:'running',reason:null};
  if(run.status==='terminal_export_blocked'&&run.authoritativeTerminal?.state?.terminal===true){
    status.state='terminal_export_blocked';status.reason=run.stopReason;
    status.authoritativeStateRevision=run.authoritativeTerminal.revision;
    status.authoritativeScores=run.authoritativeTerminal.state.scores;
    status.authoritativeTerminal=true;
  }else if(run.status==='paused'&&Date.parse(run.maintenanceStartedAt)>=since){
    status.state=driverAlive||hostAlive?'pausing':'paused';status.reason=run.pauseReason||'explicit_maintenance';
  }else if(fresh&&progress.status==='failed'){
    const fail=await read(path.join(room,'failure.json'));
    const verdict=classify(progress,fail,{startedAt,roomId:status.roomId,kind:'match_complete'});
    status.state='unexpected_stop';status.reason=fail?.serverStderr?.includes('heap out of memory')?'LOCAL_HOST_HEAP_EXHAUSTED':verdict.reason;
    status.blockingCodes=(fail?.details?.blocking||[]).map(x=>x.code);status.evidence.failureFile=path.join(room,'failure.json');
  }else if(fresh&&progress.status==='complete'){
    const report=await read(path.join(room,'report.json'));
    const verdict=classify(progress,report,{startedAt,roomId:status.roomId,kind:'match_complete'});
    status.state=verdict.kind;status.reason=verdict.reason||null;
  }else if(fresh&&['paused','checkpoint'].includes(progress.status)){
    status.state='paused';status.reason=progress.pauseReason||progress.reason||'explicit_checkpoint';
  }else if(!driverAlive||!hostAlive){
    if(driverAlive&&!hostAlive&&Number.isFinite(since)&&now-since<5*60*1000){status.state='starting';}
    else if(run.status==='paused'&&Number.isFinite(since)){status.state='paused';status.reason='run_explicitly_paused';}
    else{status.state='unexpected_stop';status.reason=!driverAlive?'DRIVER_EXITED_WITHOUT_CURRENT_TERMINAL':'HOST_EXITED_WITHOUT_CURRENT_TERMINAL';}
  }else{
    const last=Number.isFinite(updated)?Math.max(updated,Number.isFinite(since)?since:updated):since;
    if(Number.isFinite(last)&&now-last>slowMs){status.state='slow';status.reason='NO_NEW_ACTION_FOR_20_MINUTES_PROCESS_STILL_ALIVE';}
  }
  rooms.push(status);
  if(['unexpected_stop','terminal_export_blocked','slow','completed_match'].includes(status.state)){
    const signature=createHash('sha256').update(JSON.stringify({arm:entry.name,start:startedAt,driverPid:run.driverPid,kind:status.state,actionCount:status.actionCount,reason:status.reason})).digest('hex');
    const existing=events.find(e=>e.signature===signature);
    if(existing&&desktop&&!existing.desktop?.requested)existing.desktop=await announce(existing);
    if(!existing){
      const event={signature,createdAt:new Date().toISOString(),arm:entry.name,kind:status.state,
        actionCount:status.actionCount,round:status.round,phase:status.phase,reason:status.reason,
        blockingCodes:status.blockingCodes||[],evidence:status.evidence,agentWakeConnected:false,
        automaticRecoveryPerformed:false};
      event.desktop=await announce(event);events.push(event);newEvents.push(event);
    }
  }
 }
 events=events.slice(-100);await save('alerts.json',{events});
 const snapshot={observedAt:new Date().toISOString(),monitorPid:process.pid,intervalMs,agentWakeConnected:false,rooms,
   pendingStops:rooms.filter(x=>['unexpected_stop','terminal_export_blocked'].includes(x.state)).map(x=>x.arm),
   note:'Read-only monitoring; no model/room/retry mutation. Desktop delivery is not an agent wake-up.'};
 await save('status.json',snapshot);
 for(const e of newEvents)console.log(JSON.stringify({event:'battle_attention',arm:e.arm,kind:e.kind,reason:e.reason,actionCount:e.actionCount}));
 return snapshot;
}
do{try{await tick();}catch(e){await save('monitor-error.json',{at:new Date().toISOString(),code:e.code||e.name,message:String(e.message).slice(0,500)});console.error('MONITOR_OBSERVATION_FAILED:'+String(e.code||e.name));}if(once||stopping)break;await new Promise(r=>setTimeout(r,intervalMs));}while(!stopping);
await save('monitor-exit.json',{pid:process.pid,at:new Date().toISOString(),once,requestedStop:stopping});
