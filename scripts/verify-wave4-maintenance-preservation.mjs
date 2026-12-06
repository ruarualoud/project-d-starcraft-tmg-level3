import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const withoutEpoch=b=>Object.fromEntries(Object.entries(b||{}).filter(([key])=>key!=='epoch'));
const seats=['player1','player2'];
async function session(directory,seat){
 const db=new DatabaseSync(path.join(directory,seat,'live-decisions.sqlite'),{readOnly:true});
 try{const rows=db.prepare('SELECT record_json FROM sc_live_decision_records').all();assert.equal(rows.length,1,'MAINTENANCE_EXACTLY_ONE_SESSION_REQUIRED');
  const encoded=JSON.parse(rows[0].record_json);return encoded.encoding==='gzip-base64'?JSON.parse(gunzipSync(Buffer.from(encoded.payload,'base64'))):encoded;
 }finally{db.close();}
}
export async function readWave4MaintenanceSnapshotV1({directory,roomId}){
 const secret=JSON.parse(await fs.readFile(path.join(directory,'host.private.json'),'utf8'));assert.equal(secret.roomId,roomId);
 const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeKey,keyId:roomId+'-store'}),summaries={},records={};
 for(const seat of seats){
  const db=new DatabaseSync(path.join(directory,seat,'provider-attempts.sqlite'),{readOnly:true});let rows;try{rows=db.prepare('SELECT * FROM sc_provider_attempts ORDER BY attempt_id').all();}finally{db.close();}
  const record=records[seat]=await session(directory,seat);
  summaries[seat]={providerRowsHash:digest(rows),providerRequests:rows.length,statusCounts:Object.fromEntries([...new Set(rows.map(r=>r.status))].map(status=>[status,rows.filter(r=>r.status===status).length])),usage:record.usage};
 }
 const md=new DatabaseSync(path.join(directory,'hosted-decisions.sqlite'),{readOnly:true});let memory;try{memory=md.prepare('SELECT record_json FROM sc_match_decision_journal ORDER BY occurred_at,sequence').all();}finally{md.close();}
 const db=new DatabaseSync(path.join(directory,'room.sqlite'),{readOnly:true});let aggregate,publicRows;try{
  aggregate=codec.decode(db.prepare('SELECT aggregate_cipher FROM sc_rooms WHERE room_id=?').get(roomId).aggregate_cipher,'room:'+roomId+':aggregate');
  publicRows=db.prepare('SELECT sequence,payload_json FROM sc_public_journal ORDER BY sequence').all();
 }finally{db.close();}
 return{records,summary:{roomId,revision:aggregate.stateRevision,stateHash:aggregate.envelope.stateHash,
  manifestHash:aggregate.envelope.matchBinding.releaseBinding.manifestHash,runtimeHash:aggregate.envelope.matchBinding.rulesRuntimeBinding.runtimeHash,seats:summaries,
  decisionMemoryRows:memory.length,decisionMemoryHash:digest(memory),publicJournalHash:digest(publicRows)}};
}
export function verifyWave4MaintenancePreservationV1({before,originals,after,records,ack,request,lock,expectedPid,requestId}){
 assert.equal(request.hold,true,'MAINTENANCE_HOLD_REQUIRED');assert.equal(request.requestId,requestId);assert.equal(request.roomId,before.roomId);
 assert.equal(lock.pid,expectedPid,'MAINTENANCE_CURRENT_RUNNER_PID_REQUIRED');assert.equal(ack.runnerPid,expectedPid,'MAINTENANCE_FRESH_ACK_REQUIRED');
 assert.equal(ack.requestId,requestId,'MAINTENANCE_FRESH_REQUEST_ACK_REQUIRED');assert.equal(ack.status,'held_before_next_drive','MAINTENANCE_RUNNER_MUST_BE_HELD');
 for(const key of ['roomId','revision','stateHash'])assert.deepEqual(ack[key],before[key],'MAINTENANCE_ACK_NATIVE_CONTEXT_CHANGED');
 assert.equal(ack.nativeStateMutation,false);assert.equal(ack.providerRequestStartedByGate,false);
 for(const key of ['roomId','revision','stateHash','manifestHash','runtimeHash','decisionMemoryRows','decisionMemoryHash','publicJournalHash'])assert.deepEqual(after[key],before[key],'MAINTENANCE_ORIGINAL_'+key+'_CHANGED');
 const proof={schemaVersion:'wave4_maintenance_full_preservation_v1',roomId:before.roomId,revision:before.revision,stateHash:before.stateHash,
  newRunnerPid:expectedPid,ack:structuredClone(ack),originalProviderRequestCount:0,originalMemoryRows:before.decisionMemoryRows,seats:{},
  nativeStateUnchanged:true,originalMemoryJournalUnchanged:true,originalSignedPublicJournalUnchanged:true,providerCallsDuringVerification:0,trainingTruth:false};
 for(const seat of seats){
  const prior=originals[seat],current=records[seat];assert.ok(prior&&current,'MAINTENANCE_FULL_RECORDS_REQUIRED');
  for(const key of ['providerRowsHash','providerRequests','statusCounts','usage'])assert.deepEqual(after.seats[seat][key],before.seats[seat][key],'MAINTENANCE_PROVIDER_ACCOUNTING_CHANGED');
  const allowed=new Set(['revision','providerSession','budget','issues','updatedAt']);
  const frozen=[...new Set([...Object.keys(prior),...Object.keys(current)])].filter(key=>!allowed.has(key));
  for(const key of frozen)assert.deepEqual(current[key],prior[key],'MAINTENANCE_FROZEN_SESSION_FIELD_CHANGED:'+key);
  assert.deepEqual(withoutEpoch(current.budget),withoutEpoch(prior.budget),'MAINTENANCE_BUDGET_OR_LIMIT_CHANGED');
  assert.equal(current.budget.epoch,prior.budget.epoch+1,'MAINTENANCE_EXACTLY_ONE_CONNECTION_REBIND_REQUIRED');
  assert.deepEqual(current.issues.slice(0,prior.issues.length),prior.issues,'MAINTENANCE_OLD_ISSUES_CHANGED');
  const added=current.issues.slice(prior.issues.length);assert.equal(added.length,1,'MAINTENANCE_UNEXPECTED_NEW_ISSUE_COUNT');
  assert.equal(added[0].code,'LIVE_DECISION_PROVIDER_SESSION_REBOUND');assert.equal(added[0].matchUsagePreserved,true);assert.equal(added[0].unresolvedProviderAttemptsPreserved,true);
  proof.originalProviderRequestCount+=before.seats[seat].providerRequests;
  proof.seats[seat]={originalProviderRowsUnchanged:true,allOriginalDecisionsAndFullRepliesExact:true,usageExact:true,allOtherFrozenSessionFieldsExact:true,
   frozenFieldsChecked:frozen,budgetExceptConnectionEpochExact:true,connectionEpoch:{before:prior.budget.epoch,after:current.budget.epoch},oldIssueHistoryExact:true,onlyNewIssueIsPreservingConnectionRebind:true};
 }
 return proof;
}
async function main(){
 const args=process.argv.slice(2),values={};let release=false;
 for(let i=0;i<args.length;i++){if(args[i]==='--release'){release=true;continue;}assert.ok(['--baseline-public','--baseline-records','--request-id','--runner-pid'].includes(args[i]),'MAINTENANCE_ARGUMENT_INVALID');assert.ok(args[i+1]&&!args[i+1].startsWith('--'));assert.equal(values[args[i]],undefined);values[args[i]]=args[++i];}
 for(const key of ['--baseline-public','--baseline-records','--request-id','--runner-pid'])assert.ok(values[key],'MAINTENANCE_ARGUMENT_REQUIRED:'+key);
 const root=path.resolve(import.meta.dirname,'..'),restart=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203'),watch=path.join(restart,'watch');
 const local=name=>{assert.equal(path.basename(name),name,'MAINTENANCE_BASELINE_MUST_BE_NAMED_LOCAL_ARTIFACT');return path.join(watch,name);};
 const json=async file=>JSON.parse(await fs.readFile(file,'utf8'));
 const before=await json(local(values['--baseline-public'])),originals=JSON.parse(gunzipSync(await fs.readFile(local(values['--baseline-records']))));
 const launch=await json(path.join(restart,'launch.public.json'));assert.equal(launch.roomId,before.roomId);
 assert.equal(await fs.realpath(launch.roomDirectory),await fs.realpath(path.join(restart,'rooms',launch.roomId)));
 const requestFile=path.join(watch,'runner-maintenance.request.public.json'),ackFile=path.join(watch,'runner-maintenance.ack.public.json');
 const request=await json(requestFile),ack=await json(ackFile),lock=await json(path.join(restart,'runner.lock.json')),pid=Number(values['--runner-pid']);
 assert.ok(Number.isSafeInteger(pid)&&pid>1);process.kill(pid,0);
 const current=await readWave4MaintenanceSnapshotV1({directory:launch.roomDirectory,roomId:launch.roomId});
 const proof=verifyWave4MaintenancePreservationV1({before,originals,after:current.summary,records:current.records,ack,request,lock,expectedPid:pid,requestId:values['--request-id']});
 // Recheck the held owner immediately before writing a release. No Provider or
 // game action is performed by this verifier; the original runner resumes itself.
 assert.deepEqual(await json(requestFile),request,'MAINTENANCE_REQUEST_CHANGED_DURING_CHECK');assert.deepEqual(await json(ackFile),ack,'MAINTENANCE_ACK_CHANGED_DURING_CHECK');assert.deepEqual(await json(path.join(restart,'runner.lock.json')),lock,'MAINTENANCE_OWNER_CHANGED_DURING_CHECK');
 proof.verifiedAt=new Date().toISOString();proof.releaseRequested=release;
 const filename=path.join(watch,'maintenance-r'+before.revision+'-pid'+pid+'-preservation.public.json');await atomicWrite(filename,JSON.stringify(proof,null,2)+'\n');
 if(release)await atomicWrite(requestFile,JSON.stringify({...request,hold:false,preservationProof:path.basename(filename),releasedAfterVerificationAt:proof.verifiedAt},null,2)+'\n');
 console.log(JSON.stringify({status:release?'preserved_and_release_requested':'preserved_still_held',roomId:before.roomId,revision:before.revision,stateHash:before.stateHash,originalProviderRequests:proof.originalProviderRequestCount,originalMemoryRows:proof.originalMemoryRows,runnerPid:pid,filename,providerCalls:0,trainingTruth:false}));
}
if(typeof process!=='undefined'&&process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await main();
