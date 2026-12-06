import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {hashStarcraftTmgContract as hash} from '../../code/packages/authoritative-engine/referee-crypto-v1.mjs';
import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../../code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgProviderEgressWorkerPortV1 as worker} from '../../code/packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs';
import {createStarcraftTmgProviderProfileRegistryV1 as registry} from '../../code/packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {wave4OriginalBattleProfile as profile} from '../../code/scripts/support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential as credential} from '../../code/scripts/support/wave4-development-keychain.mjs';
import {STARCRAFT_TMG_LIVE_REQUEST_OUTPUT_LIMIT as recoveryLimit} from '../../code/packages/online-agent-session/live-output-capacity-policy-v1.mjs';
import {planningSelectionInstructions} from '../../planner-checkpoint/packages/online-agent-session/planning-action-selection-v1.mjs';

const directory=import.meta.dirname,source=path.join(directory,'../phase-a');
const read=name=>JSON.parse(fs.readFileSync(name));
const save=(name,value,flags='wx')=>fs.writeFileSync(path.join(directory,name),JSON.stringify(value,null,2)+'\n',{mode:0o600,flag:flags,flush:true});
function select(dbPath,sql){const d=new DatabaseSync(dbPath,{readOnly:true});try{return d.prepare(sql).all()}finally{d.close()}}
function verify(value,field){const {[field]:expected,...body}=value;assert.equal(hash(body),expected,field);return expected}
function seal(value,field){const {[field]:_,...body}=value;return {...body,[field]:hash(body)}}
const finding=read(path.join(source,'finding.public.json'));
const A=read(path.join(source,'player1',finding.promptArtifactHash+'.prompt.json'));
assert.equal(verify(A,'promptArtifactHash'),finding.promptArtifactHash);
const live=decode(select(path.join(source,'player1/live-decisions.sqlite'),'select record_json from sc_live_decision_records')[0].record_json);
const choice=live.decisions[A.receipt.choiceKey],old=choice.attempts[choice.plannerResultAttemptKey];assert.equal(old.promptArtifactHash,A.promptArtifactHash);
const known=select(path.join(source,'player1/provider-attempts.sqlite'),"select * from sc_provider_attempts where status='completed' and intent='take_turn'");assert.equal(known.length,1);
const billing=known[0];assert.equal(billing.prompt_assembly_hash,A.promptArtifactHash);assert.equal(billing.reported_input_units,old.usage.inputUnits);
const head=()=>({...select(path.join(source,'room.sqlite'),'select state_revision,public_sequence from sc_rooms')[0]});
assert.equal(head().state_revision,2);assert.equal(A.receipt.stateHash,finding.preHash);
for(const n of A.nodes)verify(n,'nodeHash');verify(A.receipt,'receiptHash');
const B=structuredClone(A), index=B.nodes.findIndex(n=>n.nodeId==='live-decision-policy');
const requirements=B.nodes[index].content.requirements;
const submit=B.agentLoop.tools.find(t=>t.function.name==='submit_planning');
assert.ok(submit.function.parameters.properties.actionSelection);
const legacy=planningSelectionInstructions(null), current=planningSelectionInstructions(submit);
const changes=[];
for(const field of ['compare','select','formation']){
 const positions=requirements.flatMap((r,i)=>r.includes(legacy[field])?[i]:[]);assert.equal(positions.length,1);
 const i=positions[0];requirements[i]=requirements[i].replace(legacy[field],current[field]);changes.push({index:i,from:legacy[field],to:current[field]});
}
assert.equal(new Set(changes.map(c=>c.index)).size,3);
B.nodes[index]=seal(B.nodes[index],'nodeHash');B.receipt.nodeHashes=B.nodes.map(n=>n.nodeHash);B.receipt=seal(B.receipt,'receiptHash');Object.assign(B,seal(B,'promptArtifactHash'));
assert.deepEqual(A.nodes.filter(n=>n.nodeId!=='live-decision-policy'),B.nodes.filter(n=>n.nodeId!=='live-decision-policy'));
assert.deepEqual(A.agentLoop,B.agentLoop);assert.deepEqual(A.responseContract,B.responseContract);assert.equal(A.sessionBindingHash,B.sessionBindingHash);
const reverse=structuredClone(B);for(const c of changes)reverse.nodes[index].content.requirements[c.index]=reverse.nodes[index].content.requirements[c.index].replace(c.to,c.from);
reverse.nodes[index]=seal(reverse.nodes[index],'nodeHash');reverse.receipt.nodeHashes=reverse.nodes.map(n=>n.nodeHash);reverse.receipt=seal(reverse.receipt,'receiptHash');assert.deepEqual(seal(reverse,'promptArtifactHash'),A);
const reg=registry({entries:[{providerProfile:profile,completionPath:'/chat/completions',transportTimeoutMs:120000,requestOutputLimit:Math.max(profile.outputBudget,recoveryLimit)}],allowedProviders:['openai-api-direct']});
const profileRef={id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash};
assert.equal(profileRef.hash,billing.provider_profile_hash);assert.equal(old.requestedMaxOutputUnits,billing.max_output_units);
const bound=await reg.resolveEgressBinding({profileRef});assert.equal(bound.egressBinding.policyHash,billing.egress_policy_hash);
const direct=(artifact,id)=>({schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId:id,intent:billing.intent,promptPack:artifact.promptPack,promptNodes:artifact.nodes.filter(n=>n.nodeType!=='user-message'),userMessage:artifact.nodes.find(n=>n.nodeType==='user-message').content.text,...(artifact.visualInputs?{visualInputs:artifact.visualInputs}:{}),responseContract:{allowedChannels:artifact.responseContract.allowedChannels,decisionCandidateSource:artifact.responseContract.decisionCandidateSource},agentLoop:artifact.agentLoop,maxOutputUnits:billing.max_output_units});
const requestId='sc-provider-attempt-'+hash({trial:'wave4-r3-selection-guidance',treatment:B.promptArtifactHash});
const audit={sample:'Stukov step 3, frozen r2',sourceHash:A.promptArtifactHash,treatmentHash:B.promptArtifactHash,board:A.receipt.stateHash,skill:A.receipt.strategySkillSetHash,unchangedNodes:A.nodes.length-1,toolsHash:hash(A.agentLoop.tools),correctionHistoryHash:hash(A.agentLoop.continuationMessages),changes,baselineUsage:old.usage,profile:profile.model,profileHash:profileRef.hash,egressPolicyHash:bound.egressBinding.policyHash,requestId,maxOutputUnits:billing.max_output_units,solePlannedPhase:'planning',initialRoom:head(),trainingTruth:false};
if(process.argv[2]==='prepare'){save('paired-inputs.public.json',audit);save('treatment.prompt.json',B);console.log('paired inputs verified',audit.unchangedNodes,audit.maxOutputUnits,profile.model);process.exit(0)}
assert.equal(process.argv[2],'dispatch');assert.deepEqual(read(path.join(directory,'paired-inputs.public.json')),audit);assert.deepEqual(read(path.join(directory,'treatment.prompt.json')),B);
const transport=worker({providerProfileRegistry:reg,maxWorkers:1,maxOutputBytes:1024*1024,handshakeTimeoutMs:5000,shutdownGraceMs:1000});let invoked=false;
try {
 const attached=await transport.attachCredential({attachmentId:'wave4-r3-selection-'+B.promptArtifactHash.slice(0,20),providerProfile:profile,credentialBytes:await credential()});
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
