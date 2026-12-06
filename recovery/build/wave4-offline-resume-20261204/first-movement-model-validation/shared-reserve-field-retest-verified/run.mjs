import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../../code/packages/authoritative-engine/referee-crypto-v1.mjs';
import {createStarcraftTmgProviderEgressWorkerPortV1 as worker} from '../../code/packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs';
import {createStarcraftTmgProviderProfileRegistryV1 as registry} from '../../code/packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {wave4OriginalBattleProfile as profile} from '../../code/scripts/support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential as credential} from '../../code/scripts/support/wave4-development-keychain.mjs';
import {STARCRAFT_TMG_LIVE_REQUEST_OUTPUT_LIMIT as recoveryLimit} from '../../code/packages/online-agent-session/live-output-capacity-policy-v1.mjs';
import {start,read,write,seal} from './trial.mjs';
const step=Number(process.argv[2]);assert.ok([3,16,18].includes(step));const offline=read('offline.json').find(r=>r.step===step);assert.ok(offline.keep && offline.reselect && offline.equalCoverage);
const trial=start(step);const {dir,base,init}=trial;assert.deepEqual(init.p,read(dir+'/seed.json'));
const bdb=new DatabaseSync('../phase-a/player1/provider-attempts.sqlite',{readOnly:true});
const billing=bdb.prepare("select provider_profile_hash,egress_policy_hash,max_output_units,intent from sc_provider_attempts where status='completed' and intent='take_turn'").get();bdb.close();
const ctrl=read('../r3-independent-selection/turn-2/settlement.public.json').receipt;
const reg=registry({entries:[{providerProfile:profile,completionPath:'/chat/completions',transportTimeoutMs:120000,requestOutputLimit:Math.max(profile.outputBudget,recoveryLimit)}],allowedProviders:['openai-api-direct']});
const profileRef={id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash};
assert.deepEqual(profileRef,ctrl.providerProfileRef);assert.equal(profileRef.hash,billing.provider_profile_hash);
const bound=await reg.resolveEgressBinding({profileRef});assert.equal(bound.egressBinding.policyHash,billing.egress_policy_hash);
async function invoke(a,turn) {
 const requestId='sc-provider-attempt-'+hash({scope:'shared-reserve-local-v1',step,turn,artifact:a.promptArtifactHash});
const direct={schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId,intent:billing.intent,promptPack:a.promptPack,promptNodes:a.nodes.filter(n=>n.nodeType!=='user-message'),userMessage:a.nodes.find(n=>n.nodeType==='user-message').content.text,...(a.visualInputs?{visualInputs:a.visualInputs}:{}),responseContract:{allowedChannels:a.responseContract.allowedChannels,decisionCandidateSource:a.responseContract.decisionCandidateSource},agentLoop:a.agentLoop,maxOutputUnits:billing.max_output_units};
const tx=worker({providerProfileRegistry:reg,maxWorkers:1,maxOutputBytes:1024*1024,handshakeTimeoutMs:5000,shutdownGraceMs:1000});const f=dir+'/turn-'+turn;
try{
 const attached=await tx.attachCredential({attachmentId:'wave4-payoff-'+a.promptArtifactHash.slice(0,22),providerProfile:profile,credentialBytes:await credential()});assert.ok(attached.ok);
 write(f+'.reservation.json',{requestId,started:new Date().toISOString(),hash:a.promptArtifactHash,physicalRetry:0});
 const result=await tx.complete({workerRef:attached.workerRef,providerRequest:direct});write(f+'.response.json',result);
 assert.equal(result.usageReceipt.requestId,requestId);assert.equal(result.usageReceipt.physicalAttempts,1);assert.equal(result.usageReceipt.reportedModel,ctrl.reportedModel);
 const calls=result.output.providerTurn.toolCalls;assert.equal(calls.length,1);const [call]=calls;assert.ok(!call.argumentIssue);
 return result;
} finally {await tx.close()}
}
let p=init.p;const cap=step===3?2:3;
for(let turn=1;turn<=cap;turn++){
 assert.deepEqual(seal(p,'promptArtifactHash'),p);
 const prefix=dir+'/turn-'+turn;
 if(!fs.existsSync(prefix+'.prompt.json'))write(prefix+'.prompt.json',p);else assert.deepEqual(p,read(prefix+'.prompt.json'));
 let reply;
 const prior='../shared-reserve-field-retest/'+prefix;
 let reused=false;
 if(fs.existsSync(prefix+'.response.json'))reply=read(prefix+'.response.json');
 else if(fs.existsSync(prior+'.response.json')&&read(prior+'.reservation.json').hash===p.promptArtifactHash){
   assert.deepEqual(p,read(prior+'.prompt.json'));
   reply=read(prior+'.response.json');const reservation=read(prior+'.reservation.json');
   assert.equal(reservation.requestId,reply.usageReceipt.requestId);write(prefix+'.reservation.json',reservation);write(prefix+'.response.json',reply);reused=true;
 }else reply=await invoke(p,turn);
 const call=reply.output.providerTurn.toolCalls[0];
 if(!['submit_planning','correct_reserve_field'].includes(call.name)){console.log('query',step,call.name,call.arguments);break;}
 const out=trial.evaluate(reply.output),raw=out.raw,summary={step,turn,tool:call.name,reused,accepted:out.accepted,code:out.error?.code||null,detail:out.error?.message??null,
  decisionReason:call.arguments.reason??call.arguments.reconsiderationReason,original:trial.bad.output.providerTurn.toolCalls[0].arguments.actionSelection,selection:raw.actionSelection,
  unit:out.unit,action:out.action,comparison:raw.reserveComparison,goal:raw.plan.currentGoal,proof:out.plan?.plannerGoalContract?.reserveRepair,
  model:reply.usageReceipt.reportedModel,receiptHash:reply.usageReceipt.receiptHash,roomHash:base.receipt.stateHash};
 if(!fs.existsSync(prefix+'.outcome.json'))write(prefix+'.outcome.json',summary);
 console.log('decision',step,turn,call.name,out.unit,out.action,out.accepted,summary.code);
 if(out.accepted||turn===cap)break;
 const next=trial.correct(reply.output);p=next.p;
}
