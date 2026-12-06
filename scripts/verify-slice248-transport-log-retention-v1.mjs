import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
const [out]=process.argv.slice(2);const mode='log-retention';
const receipt=JSON.parse(await fs.readFile(out+'/worker-failure-receipt.json','utf8'));
const input=JSON.parse(gunzipSync(await fs.readFile(out+'/product-input.json.gz')));
let read=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:out+'/green-source-handoff.sqlite'});
const original=await read.load(input.scope.scopeKey);read.close();
const key=Object.keys(original.decisions).find(k=>original.decisions[k].authority.stateRevision===24),old=original.decisions[key];
read=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:out+'/successor-source-selected-finite-action.sqlite'});
const successor=await read.load(input.scope.scopeKey);read.close();
const planner=Object.values(successor.decisions[key].attempts).filter(a=>a.stage==='planning'&&a.status==='completed').at(-1).safeOutput;
const report={mode,status:'running',externalModelCalls:0,originalWrites:0,checks:[]};let store;
try{
 for(const scenario of ['not-authorized']){
  const filename=out+'/transport-'+mode+'-'+scenario+'.sqlite';store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});
  const db=new DatabaseSync(filename);db.prepare('INSERT INTO sc_live_decision_records(scope_key,revision,record_json,updated_at) VALUES(?,?,?,?)').run(original.scope.scopeKey,original.revision,JSON.stringify(original),original.updatedAt);db.close();
  let calls=0;const prompts=[];
  const port=createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:original.providerInteractionMode,profileCandidates:[original.selectedProfile],
   providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{calls++;if(calls===1)return {ok:true,output:planner,usageReceipt:{inputUnits:0,outputUnits:0,totalUnits:0}};
    if(calls===2||scenario==='repeated-failure')return {ok:false,reason:'provider_transport_failed',turn:{chargedUnits:1,failure:{httpStatus:200,transportProgress:receipt.transportProgress}}};
    return {ok:false,reason:'ENGINEERING_RETRIED_ACTION_BOUNDARY',issue:{code:'ENGINEERING_RETRIED_ACTION_BOUNDARY',severity:'Medium'}};}},
   promptArtifactStore:{put:({artifact})=>{prompts.push(artifact);return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'authorized-transport-proof',hash:artifact.promptArtifactHash}}},release:()=>{}},
   profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},spatialQueryPort:{query:async()=>{throw Error('UNEXPECTED_SPATIAL_QUERY');}}});
  const result=await port.decide({...input,retryApproved:scenario!=='not-authorized'}),saved=await store.load(original.scope.scopeKey),next=saved.decisions[key];
  const count=next.automaticTransportRecoveries?.length||0;
  const failed=next.attempts[next.attemptKeys.at(-1)];
  assert.deepEqual(failed.providerTransportProgress,receipt.transportProgress);
  assert.equal(failed.providerTransportProgress.diagnostics.networkErrorCode,'ECONNRESET');
  report[scenario]={calls,reason:result.reason,recoveries:count,stage:next.stage};
  for(const k of old.attemptKeys)assert.deepEqual(next.attempts[k],old.attempts[k]);
  assert.equal(next.semanticCorrectionRounds,old.semanticCorrectionRounds);assert.deepEqual(next.placementSearchFailures,old.placementSearchFailures);
  assert(next.attemptKeys.some(k=>next.attempts[k].failureUsageReservation),'Unknown usage reservation retained');
  if(mode==='red'){assert.equal(calls,2);assert.equal(count,0);assert.equal(result.reason,'provider_transport_failed');}
  else if(scenario==='not-authorized'){assert.equal(calls,2);assert.equal(count,0);assert.equal(result.reason,'provider_transport_failed');}
  else {assert.equal(calls,3);assert.equal(count,1);assert.equal(result.reason,scenario==='recover'?'ENGINEERING_RETRIED_ACTION_BOUNDARY':'provider_transport_failed');
   assert.equal(next.plannerResult.recommendedCandidateId,planner.recommendedCandidateId);
   assert.equal(prompts[1].stage,prompts[2].stage);
   assert.equal(next.attempts[next.automaticTransportRecoveries[0].sourceAttemptKey].failure,'provider_transport_failed');
  }
  store.close();store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});assert.deepEqual(await store.load(original.scope.scopeKey),saved);store.close();store=null;
  report.checks.push(scenario+': original replies/counters/receipts and cold store preserved; applied action not fabricated.');
 }
 report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack?.split('\n').slice(0,5).join('\n')};}
finally{store?.close();await fs.writeFile(out+'/transport-'+mode+'-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
process.exitCode=report.status==='passed'?0:1;
