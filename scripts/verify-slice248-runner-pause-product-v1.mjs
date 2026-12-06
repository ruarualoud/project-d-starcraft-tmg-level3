import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import readline from 'node:readline';import {DatabaseSync} from 'node:sqlite';import {createHash} from 'node:crypto';
const out=process.argv[2],read=p=>fs.readFile(p,'utf8').then(JSON.parse),c=await read(out+'/case.json');
const report={status:'running',stage:'runner',providerCalls:0,checks:[],startedAt:new Date().toISOString()};let host=null;
const save=()=>fs.writeFile(out+'/product-result.json',JSON.stringify(report,null,2));
const env={...process.env,PROJECT_D_DS_QUOTA_STOP_FILE:c.quotaFile,TICKET27_S271_FIXTURE_ROOT:c.fixtureRoot};
const digest=b=>createHash('sha256').update(b).digest('hex');
try{
 if(process.argv[3]!=='remaining'){
 await save();const log=await fs.open(out+'/runner.log','w');
 const runner=spawn(process.execPath,['scripts/run-ticket-23-slice-248-agent-agent-web-v1.mjs','--resume-directory='+c.isolatedRoom,'--provider-interaction-mode=json_channels_v1','--no-cost-limit'],{cwd:c.root,env,stdio:['ignore',log.fd,log.fd]});
 report.runnerPid=runner.pid;await save();await log.close();
 const code=await new Promise((resolve,reject)=>{runner.once('error',reject);runner.once('exit',resolve)});report.runnerExitCode=code;
 assert.equal(code,0,'Actual runner must exit normally on quota pause');
 }else{assert.equal((await read(out+'/attempt-1.json')).runnerExitCode,0);report.runnerExitCode=0;report.reusedRunnerResult=out+'/attempt-1.json';}
 const paused=await read(c.isolatedRoom+'/paused-drive.json'),progress=await read(c.isolatedRoom+'/progress.json');
 assert.equal(paused.status,'paused');assert.equal(paused.reason,'drive_reported_pause');assert(paused.codes.includes('EXPERIMENT_DEEPSEEK_QUOTA_PAUSED'));assert.equal(paused.matchContinued,false);
 assert.equal(progress.status,'paused');assert.equal(progress.actionCount,c.originalProgress.actionCount);assert.equal(progress.providerCalls,c.originalProgress.providerCalls+1);assert.equal(progress.estimatedCostCny,c.originalProgress.estimatedCostCny);assert.equal(progress.totalUnits,c.originalProgress.totalUnits);
 assert.equal(digest(await fs.readFile(c.isolatedRoom+'/actions.ndjson')),c.originalFiles.find(f=>f.path==='actions.ndjson').sha256);
 const egressCounts=[];for(const seat of ['player1','player2']){const counts=[];for(const folder of [c.original,c.isolatedRoom]){const db=new DatabaseSync(folder+'/seats/'+seat+'/provider/provider-attempts.sqlite',{readOnly:true});counts.push(db.prepare('SELECT COUNT(*) AS attempts FROM sc_provider_attempts').get().attempts);db.close();}assert.equal(counts[1],counts[0]);egressCounts.push({seat,before:counts[0],after:counts[1]});}
 report.egressCounts=egressCounts;report.decisionPortAttemptDelta=progress.providerCalls-c.originalProgress.providerCalls;
 report.paused={roomId:paused.roomId,stateRevision:paused.stateRevision,actionCount:paused.actionCount,status:paused.status,reason:paused.reason,codes:paused.codes};
 report.checks.push('Actual browser runner drove the saved Room and persisted paused exit without new actions, units or paid calls');report.stage='cold_host';await save();
 host=spawn(process.execPath,['scripts/serve-ticket-23-slice-248-agent-agent-web-v1.mjs','--resume-directory='+c.isolatedRoom,'--provider-interaction-mode=json_channels_v1','--no-cost-limit'],{cwd:c.root,env,stdio:['ignore','pipe','pipe']});report.hostPid=host.pid;await save();let stderr='';host.stderr.on('data',b=>{stderr=(stderr+b).slice(-4000)});
 const lines=readline.createInterface({input:host.stdout});const entry=await new Promise((resolve,reject)=>{host.once('error',reject);host.once('exit',code=>reject(Error('COLD_HOST_EXIT_'+code)));lines.on('line',line=>{let v;try{v=JSON.parse(line)}catch{return}if(v.schemaVersion==='ticket23_slice248_standard_2000_aa_live_entry_v1')resolve(v)});});lines.close();
 const res=await fetch(entry.origin+'/__ticket23/a2a/manifest',{headers:{'x-ticket23-runner-token':entry.runnerToken}});assert.equal(res.status,200);const manifest=await res.json();
 await fs.writeFile(out+'/cold-public-summary.json',JSON.stringify({keys:Object.keys(manifest),room:manifest.room,state:manifest.state?{round:manifest.state.round,phase:manifest.state.phase}:null,usage:manifest.usage},null,2));
 assert.equal(manifest.room.stateRevision,paused.stateRevision);assert.equal(manifest.usage.providerCalls,progress.providerCalls);assert.equal(manifest.usage.totalUnits,progress.totalUnits);
 const coldExit=new Promise(resolve=>host.once('exit',resolve));host.kill('SIGTERM');await coldExit;host=null;
 for(const item of c.originalFiles)assert.equal(digest(await fs.readFile(c.original+'/'+item.path)),item.sha256,'Original changed: '+item.path);
 report.checks.push('Cold actual Host reads the same revision and paid ledger; all original Room/action/seat/memory files are byte-identical');report.stage='complete';report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.slice(0,2000)};}
finally{if(host){const ended=new Promise(r=>host.once('exit',r));host.kill('SIGTERM');await ended;}report.finishedAt=new Date().toISOString();await save();console.log(JSON.stringify(report));process.exit(report.status==='passed'?0:1);}
