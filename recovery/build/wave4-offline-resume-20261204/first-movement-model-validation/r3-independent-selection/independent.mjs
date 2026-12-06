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

const directory=import.meta.dirname,source=path.join(directory,'../phase-a');
const read=name=>JSON.parse(fs.readFileSync(name));
const save=(name,value,flags='wx')=>fs.writeFileSync(path.join(directory,name),JSON.stringify(value,null,2)+'\n',{mode:0o600,flag:flags,flush:true});
function select(dbPath,sql){const d=new DatabaseSync(dbPath,{readOnly:true});try{return d.prepare(sql).all()}finally{d.close()}}
function verify(value,field){const {[field]:expected,...body}=value;assert.equal(hash(body),expected,field);return expected}
function seal(value,field){const {[field]:_,...body}=value;return {...body,[field]:hash(body)}}
const sourceBaseline=path.join(directory,'../r3-selection-contract');
const paired=read(path.join(sourceBaseline,'paired-inputs.public.json'));
const A=read(path.join(sourceBaseline,'treatment.prompt.json'));
assert.equal(verify(A,'promptArtifactHash'),paired.treatmentHash);
const oldSettlement=read(path.join(sourceBaseline,'settlement.public.json'));
assert.equal(oldSettlement.receipt.requestId,paired.requestId);
const known=select(path.join(source,'player1/provider-attempts.sqlite'),"select * from sc_provider_attempts where status='completed' and intent='take_turn'");
assert.equal(known.length,1);const billing=known[0];
const head=()=>({...select(path.join(source,'room.sqlite'),'select state_revision,public_sequence from sc_rooms')[0]});
assert.equal(head().state_revision,2);assert.equal(A.receipt.stateHash,paired.board);
for(const n of A.nodes)verify(n,'nodeHash');verify(A.receipt,'receiptHash');
const B=structuredClone(A),node=(p,name)=>p.nodes.find(n=>n.nodeId===name);
const archived=A.agentLoop.continuationMessages;
assert.deepEqual(archived.map(m=>m.role),['user','assistant','tool','user']);
const q=JSON.parse(archived[2].content);verify(q,'queryReceiptHash');assert.ok(A.receipt.queryReceiptHashes.includes(q.queryReceiptHash));assert.equal(q.skillSetHash,A.receipt.strategySkillSetHash);
assert.equal(archived[1].tool_calls[0].function.name,'retrieve_strategy_skill');
assert.deepEqual(archived.filter(m=>m.role==='user').map(m=>JSON.parse(m.content).schemaVersion),Array(2).fill('starcraft_tmg_semantic_correction_feedback_v1'));
assert.ok(q.query.includes('correction'));assert.equal(q.excerpts.length,3);
// No invented assistant turn or rewritten rule receipt. Project just the retrieved material,
// retaining its original digest so we can prove provenance without exposing the old search wording.
const {query:oldSearch,queryReceiptHash:sourceReceiptHash,schemaVersion:sourceType,...facts}=q;
const resultNode=node(B,'current-query-receipts'), stage=node(B,'agent-stage');
assert.equal(resultNode.content.length,0);assert.equal(stage.content.currentCorrections.length,1);
resultNode.content=[{sourceReceiptHash,sourceReceiptSchema:sourceType,...facts}];
stage.content.currentCorrections=[];
for(const updated of [resultNode,stage])Object.assign(updated,seal(updated,'nodeHash'));
B.agentLoop.continuationMessages=[];B.receipt.nodeHashes=B.nodes.map(n=>n.nodeHash);
B.receipt=seal(B.receipt,'receiptHash');Object.assign(B,seal(B,'promptArtifactHash'));
const changes=B.nodes.filter((n,i)=>n.nodeHash!==A.nodes[i].nodeHash).map(n=>n.nodeId);
assert.deepEqual(changes,['agent-stage','current-query-receipts']);assert.deepEqual(A.responseContract,B.responseContract);
assert.deepEqual(B.agentLoop,{...A.agentLoop,continuationMessages:[]});assert.deepEqual(node(B,'current-query-receipts').content[0].excerpts,q.excerpts);
for(const id of ['same-match-memory','turn-plan-state','live-decision-policy','strategy-skill-snapshot','reserve-entry-coverage','player-room-projection','current-spatial-observation','current-legal-space','current-action-index'])assert.deepEqual(node(B,id),node(A,id));
for(const forbidden of [oldSearch,'SEMANTIC_CORRECTION_REQUIRED:PLANNER_RESERVE_WINDOW_COMPARISON_INVALID','A correction supplies no game benefit','PLANNER_RESERVE_COST_AND_ENTRY_COMPARISON_UNBOUND:Pass remains legal'])assert.ok(!JSON.stringify(B).includes(forbidden));
const prior=read(path.join(sourceBaseline,'worker-reply.private.json'));assert.equal(prior.usageReceipt.requestId,paired.requestId);assert.equal(prior.output.providerTurn.toolCalls[0].arguments.actionSelection.kind,'finite');
const reg=registry({entries:[{providerProfile:profile,completionPath:'/chat/completions',transportTimeoutMs:120000,requestOutputLimit:Math.max(profile.outputBudget,recoveryLimit)}],allowedProviders:['openai-api-direct']});
const profileRef={id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash};
assert.equal(profileRef.hash,billing.provider_profile_hash);assert.equal(paired.maxOutputUnits,billing.max_output_units);
const bound=await reg.resolveEgressBinding({profileRef});assert.equal(bound.egressBinding.policyHash,billing.egress_policy_hash);
const direct=(artifact,id)=>({schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId:id,intent:billing.intent,promptPack:artifact.promptPack,promptNodes:artifact.nodes.filter(n=>n.nodeType!=='user-message'),userMessage:artifact.nodes.find(n=>n.nodeType==='user-message').content.text,...(artifact.visualInputs?{visualInputs:artifact.visualInputs}:{}),responseContract:{allowedChannels:artifact.responseContract.allowedChannels,decisionCandidateSource:artifact.responseContract.decisionCandidateSource},agentLoop:artifact.agentLoop,maxOutputUnits:billing.max_output_units});
const requestId='sc-provider-attempt-'+hash({trial:'wave4-r3-clean-planning-history',treatment:B.promptArtifactHash});
const audit={sample:'Stukov step 3 independent planning',sourceHash:A.promptArtifactHash,treatmentHash:B.promptArtifactHash,board:paired.board,plan:node(B,'turn-plan-state').nodeHash,memory:node(B,'same-match-memory').nodeHash,skill:A.receipt.strategySkillSetHash,unchangedNodes:A.nodes.length-changes.length,changedNodes:changes,toolsHash:hash(B.agentLoop.tools),skillExcerptHash:hash(q.excerpts),originalSkillReceipt:q.queryReceiptHash,excerpts:q.excerpts.length,referenceRequest:paired.requestId,model:profile.model,profileHash:profileRef.hash,egressPolicyHash:bound.egressBinding.policyHash,requestId,maxOutputUnits:billing.max_output_units,initialRoom:head(),trainingTruth:false};
if(process.argv[2]==='prepare'){save('paired-inputs.public.json',audit);save('treatment.prompt.json',B);console.log('paired inputs verified',audit.unchangedNodes,audit.excerpts,profile.model);process.exit(0)}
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
