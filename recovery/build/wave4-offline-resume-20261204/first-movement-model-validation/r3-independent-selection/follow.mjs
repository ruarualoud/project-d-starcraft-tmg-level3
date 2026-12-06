import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {hashStarcraftTmgContract as hash} from '../../code/packages/authoritative-engine/referee-crypto-v1.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../../code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgProviderEgressWorkerPortV1 as worker} from '../../code/packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs';
import {createStarcraftTmgProviderProfileRegistryV1 as registry} from '../../code/packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {wave4OriginalBattleProfile as profile} from '../../code/scripts/support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential as credential} from '../../code/scripts/support/wave4-development-keychain.mjs';
import {STARCRAFT_TMG_LIVE_REQUEST_OUTPUT_LIMIT as recoveryLimit} from '../../code/packages/online-agent-session/live-output-capacity-policy-v1.mjs';

import {buildStarcraftTmgLivePromptArtifactV1 as build} from '../../code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {decodeStarcraftTmgGeometryColumnReuseV2 as geom} from '../../code/packages/online-agent-session/exact-geometry-column-reuse-v2.mjs';
const index=Number(process.argv[2]);assert.ok(Number.isInteger(index)&&index>=2&&index<=9);const base=import.meta.dirname,directory=path.join(base,'turn-'+index);
fs.mkdirSync(directory,{recursive:true,mode:0o700});
const source=path.resolve(base,'../phase-a'), folder=i=>i===1?base:path.join(base,'turn-'+i);
const read=file=>JSON.parse(fs.readFileSync(file));const save=(name,data)=>fs.writeFileSync(path.join(directory,name),JSON.stringify(data,null,2)+'\n',{mode:0o600,flag:'wx',flush:true});
const seal=(v,key)=>{const {[key]:_,...body}=v;return {...body,[key]:hash(body)}};
function select(file,sql){const db=new DatabaseSync(file,{readOnly:true});try{return db.prepare(sql).all()}finally{db.close()}}
const head=()=>({...select(path.join(source,'room.sqlite'),'select state_revision,public_sequence from sc_rooms')[0]});
const billing=select(path.join(source,'player1/provider-attempts.sqlite'),"select * from sc_provider_attempts where status='completed'")[0],audit=read('paired-inputs.public.json');
const initial=read('treatment.prompt.json');assert.equal(audit.treatmentHash,initial.promptArtifactHash);assert.equal(initial.receipt.stateHash,audit.board);assert.deepEqual(head(),audit.initialRoom);
const prior=read(path.join(folder(index-1),'treatment.prompt.json')),B=structuredClone(prior);const notes=[];
for(let i=1;i<index;i++){
 const loc=folder(i);const r=read(path.join(loc,'worker-reply.private.json')),prompt=read(path.join(loc,'treatment.prompt.json')),res=read(path.join(loc,'reservation.public.json')),settled=read(path.join(loc,'settlement.public.json'));
 assert.equal(res.artifactHash,prompt.promptArtifactHash);assert.equal(settled.receipt.receiptHash,r.usageReceipt.receiptHash);assert.equal(res.requestId,r.usageReceipt.requestId);assert.equal(r.usageReceipt.status,200);
 const [call]=r.output.providerTurn.toolCalls;assert.ok(!call.argumentIssue);assert.notEqual(call.name,'submit_planning');
 const receipt=read(path.join(loc,'query-receipt.json'));assert.equal(seal(receipt,'queryReceiptHash').queryReceiptHash,receipt.queryReceiptHash);if(receipt.authority)assert.equal(receipt.authority.stateHash,audit.board);
 notes.push(receipt);if(i===index-1){
 B.agentLoop.continuationMessages.push({role:'assistant',content:null,tool_calls:[{id:call.callId,type:'function',function:{name:call.name,arguments:JSON.stringify(call.arguments)}}]},{role:'tool',tool_call_id:call.callId,name:call.name,content:JSON.stringify(read(path.join(loc,'query-for-model.json')))});
 }
}
const m=decode(select(path.join(source,'player1/live-decisions.sqlite'),'select record_json from sc_live_decision_records')[0].record_json),c=m.decisions[B.receipt.choiceKey];
const ns=Object.fromEntries(B.nodes.map(n=>[n.nodeId,n.content]));const obs=ns['current-spatial-observation'];
const finite=c.actionIndex.filter(a=>a.kind==='finite').map(a=>({candidateId:a.id,action:a.action})),domains=c.actionIndex.filter(a=>a.kind==='parameterized').map(a=>a.action);
const inp={scope:m.scope,roomProjection:ns['player-room-projection'],legalSpace:{...ns['current-legal-space'],finiteActions:finite,parameterDomains:domains},spatialActionSpace:{authority:ns['current-action-index'].authority,actionSpaceHash:c.authority.spatialActionSpaceHash,finiteActions:finite,parameterDomains:domains},spatialObservation:{...obs,...obs.authority,terrain:geom(obs.terrain)},matchMemory:ns['same-match-memory'],planState:ns['turn-plan-state'],preexecutionSearch:ns['asynchronous-preexecution'],deploymentComparison:c.deploymentComparison};
const prevRefs=initial.receipt.queryReceiptHashes.map(k=>c.queryReceipts.find(x=>x.queryReceiptHash===k));assert.ok(prevRefs.every(Boolean));
const dupe=notes.slice(0,-1).some(r=>r.queryReceiptHash===notes.at(-1).queryReceiptHash);
const cap=dupe?'repeated_query_no_new_evidence':index>=9?'query_safety_ceiling_reached':null;
const freshChoice={...c,currentPlan:inp.planState.plan,stageQueryRounds:index-1,plannerResult:null,providerContinuationMessages:B.agentLoop.continuationMessages,warnings:[],semanticCorrectionRounds:0,stageCorrectionRounds:0,semanticCorrectionFeedbackHistory:[],queryReceipts:[...prevRefs,...notes]};
const rebuilt=build(m,inp,freshChoice,index,freshChoice.queryReceipts,'planning',true,!!cap,cap).artifact;
assert.deepEqual(rebuilt.agentLoop.continuationMessages,B.agentLoop.continuationMessages);
B.agentLoop=rebuilt.agentLoop;
for(const id of ['live-decision-policy','agent-stage','user-message']){
 const ix=B.nodes.findIndex(n=>n.nodeId===id);const fresh=rebuilt.nodes.find(n=>n.nodeId===id);
 if(!cap)assert.deepEqual(initial.nodes[ix],fresh); B.nodes[ix]=fresh;
}
if(!cap)assert.deepEqual(B.agentLoop.tools,initial.agentLoop.tools);
B.responseContract=rebuilt.responseContract;B.receipt.round=index;B.receipt.queryReceiptHashes=freshChoice.queryReceipts.map(q=>q.queryReceiptHash);B.receipt.nodeHashes=B.nodes.map(n=>n.nodeHash);B.receipt=seal(B.receipt,'receiptHash');Object.assign(B,seal(B,'promptArtifactHash'));
assert.ok(!JSON.stringify(B).includes('A correction supplies no game benefit'));
const requestId='sc-provider-attempt-'+hash({trial:'wave4-r3-clean-planning-history',turn:index,treatment:B.promptArtifactHash});
const reg=registry({entries:[{providerProfile:profile,completionPath:'/chat/completions',transportTimeoutMs:120000,requestOutputLimit:Math.max(profile.outputBudget,recoveryLimit)}],allowedProviders:['openai-api-direct']});
const profileRef={id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash};
assert.equal(profileRef.hash,billing.provider_profile_hash);assert.equal(audit.maxOutputUnits,billing.max_output_units);
const bound=await reg.resolveEgressBinding({profileRef});assert.equal(bound.egressBinding.policyHash,billing.egress_policy_hash);
const direct=(artifact,id)=>({schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId:id,intent:billing.intent,promptPack:artifact.promptPack,promptNodes:artifact.nodes.filter(n=>n.nodeType!=='user-message'),userMessage:artifact.nodes.find(n=>n.nodeType==='user-message').content.text,...(artifact.visualInputs?{visualInputs:artifact.visualInputs}:{}),responseContract:{allowedChannels:artifact.responseContract.allowedChannels,decisionCandidateSource:artifact.responseContract.decisionCandidateSource},agentLoop:artifact.agentLoop,maxOutputUnits:billing.max_output_units});
save('treatment.prompt.json',B);
const transport=worker({providerProfileRegistry:reg,maxWorkers:1,maxOutputBytes:1024*1024,handshakeTimeoutMs:5000,shutdownGraceMs:1000});let invoked=false;
try {
 const attached=await transport.attachCredential({attachmentId:'wave4-r3-workturn-'+B.promptArtifactHash.slice(0,20),providerProfile:profile,credentialBytes:await credential()});
 assert.ok(attached.ok);
 save('reservation.public.json',{requestId,model:profile.model,artifactHash:B.promptArtifactHash,started:new Date().toISOString(),retries:0});
 invoked=true;
 const result=await transport.complete({workerRef:attached.workerRef,providerRequest:direct(B,requestId)});
 save('worker-reply.private.json',result);
 const receipt=result.usageReceipt;assert.equal(receipt.requestId,requestId);assert.equal(receipt.providerProfileRef.hash,billing.provider_profile_hash);assert.equal(receipt.egressPolicyHash,billing.egress_policy_hash);
 const settlement={requestId,receipt,finished:new Date().toISOString(),room:head()};save('settlement.public.json',settlement);
 console.log('received',Object.keys(result),receipt.physicalAttempts,'room',settlement.room.state_revision);
} catch(err){console.error('experiment status',err.code||err.name,err.message);if(invoked)save('stopped.public.json',{requestId,abortedAt:new Date().toISOString(),message:err.message,code:err.code,receipt:err.safeReceipt??null});process.exitCode=1}
finally{await transport.close()}
