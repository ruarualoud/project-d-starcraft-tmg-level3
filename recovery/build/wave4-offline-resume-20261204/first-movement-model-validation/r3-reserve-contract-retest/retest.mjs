import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {m,c,room,first,last,turns,base,read,write,hash,dbFor,loadFrame} from './fixture.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as portFactory} from '../../code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1 as artifacts} from '../../code/packages/online-agent-session/prompt-artifact-store-v1.mjs';
import {createStarcraftTmgProviderEgressWorkerPortV1 as worker} from '../../code/packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs';
import {createStarcraftTmgProviderProfileRegistryV1 as registry} from '../../code/packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {wave4OriginalBattleProfile as profile} from '../../code/scripts/support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential as credential} from '../../code/scripts/support/wave4-development-keychain.mjs';
import {STARCRAFT_TMG_LIVE_REQUEST_OUTPUT_LIMIT as recoveryLimit} from '../../code/packages/online-agent-session/live-output-capacity-policy-v1.mjs';
import {createStarcraftTmgMatchDecisionContinuityV1 as continuity} from '../../code/packages/online-agent-session/match-decision-continuity-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec as codec} from '../../code/packages/room-store/room-store-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2 as bind} from '../../code/packages/source-data/official-release-context-v2.mjs';
import {publishWave4DualAuthoredSimulation as publish} from '../../code/scripts/support/wave4-dual-authored-simulation-release.mjs';
import {createStarcraftTmgSceneQueryServiceV1 as sceneService} from '../../code/packages/online-agent-session/scene-query-service-v1.mjs';
const outputDir='verified';const dry=process.argv.includes('--dry'), {p,ns,input,qr}=loadFrame(first), key=c.choiceKey, pre=turns[0], model=read('../r3-independent-selection/turn-2/settlement.public.json').receipt.reportedModel;
assert.ok(read(outputDir+'/offline.public.json').now.actualReversedReason);assert.equal(pre.round,1);assert.equal(first.round,2);
const billingDb=dbFor('player1','provider-attempts.sqlite');
const billing=billingDb.prepare("select provider_profile_hash,egress_policy_hash,max_output_units,intent from sc_provider_attempts where status='completed' and intent='take_turn'").get();billingDb.close();
const reg=registry({entries:[{providerProfile:profile,completionPath:'/chat/completions',transportTimeoutMs:120000,requestOutputLimit:Math.max(profile.outputBudget,recoveryLimit)}],allowedProviders:['openai-api-direct']});
const ref=m.selectedProfile.profileRef;assert.equal(ref.hash,profile.integrity.hash);assert.equal(ref.hash,billing.provider_profile_hash);assert.equal((await reg.resolveEgressBinding({profileRef:ref})).egressBinding.policyHash,billing.egress_policy_hash);
let record=structuredClone(m);record.lifecycle='open';
record.decisions={[key]:{choiceKey:key,authority:c.authority,actionIndex:c.actionIndex,status:'generating',stage:'planning',currentPlan:c.currentPlan,deploymentComparison:c.deploymentComparison,deploymentComparisonPolicy:c.deploymentComparisonPolicy,movementOpportunityPolicy:c.movementOpportunityPolicy,attempts:{[pre.attemptKey]:pre},attemptKeys:[pre.attemptKey],processedAttemptKeys:[pre.attemptKey],queryReceipts:qr,queryRounds:1,stageQueryRounds:1,semanticCorrectionRounds:0,stageCorrectionRounds:0,proposalValidationRounds:0,repeatedSemanticFailureCount:0,unavailableCandidateIds:[],providerContinuationMessages:structuredClone(p.agentLoop.continuationMessages),warnings:[],plannerResult:null,completedDecision:null}};
const clone=structuredClone, mem=continuity({journal:{durability:'sqlite',async read(scope){const db=dbFor('','hosted-decisions.sqlite');try{const records=db.prepare('select record_json from sc_match_decision_journal where scope_key=? and sequence<=? order by sequence').all(scope.scopeKey,ns['same-match-memory'].eventLog.latestSequence).map(x=>JSON.parse(x.record_json));assert.equal(records.length,16);return {ok:true,records};}finally{db.close();}},append(){throw Error('read-only');}}});
let service,release;
async function spatial(q){if(!service){const db=dbFor('','room.sqlite'),cc=codec({key:read(base+'/rooms/'+room+'/host.private.json').storeKey,keyId:room+'-store'});
 const cp=n=>cc.decode(db.prepare('select checkpoint_cipher from sc_checkpoints where state_revision=?').get(n).checkpoint_cipher,'room:'+room+':checkpoint:'+n);
 const initial=cc.decode(db.prepare('select initial_envelope_cipher from sc_rooms').get().initial_envelope_cipher,'room:'+room+':initial-envelope'),start=cp(0),frozen=cp(2);db.close();assert.equal(hash(frozen.state),c.authority.stateHash);
 const agg={roomId:room,stateRevision:2,envelope:{...initial,state:frozen.state,stateHash:frozen.stateHash,stateRevision:2,journalHeadHash:frozen.journalHeadHash}};
 release=await publish({root:path.resolve('../frozen'),directory:path.resolve('query-release')});const ctx=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});assert.equal(release.manifest.manifestHash,initial.matchBinding.releaseBinding.manifestHash);
 const rt=bind({context:ctx,runtime:ctx.resources.rulesRuntime.create({state:start.state})});assert.equal(rt.descriptor.runtimeHash,initial.matchBinding.rulesRuntimeBinding.runtimeHash);
 service=sceneService({roomStore:{loadRoom:async id=>id===room?agg:null},rulesRuntime:rt,seatKey:'player1'});
 }return service.query(q);}
const immutable=['player-room-projection','turn-plan-state','strategy-skill-snapshot','same-match-memory','current-legal-space','current-action-index','current-spatial-observation','asynchronous-preexecution','plan-progress-facts','round-phase-lifecycle','opponent-prediction-timing','required-evidence-by-candidate'];
const seal=(o,k)=>{const {[k]:_,...v}=o;return {...v,[k]:hash(v)};};
function frozenArtifact(norm){const a=clone(norm);for(const id of immutable){const ix=a.nodes.findIndex(n=>n.nodeId===id);assert.ok(ix>=0,id);a.nodes[ix]=clone(p.nodes.find(n=>n.nodeId===id));}if(!calls){assert.deepEqual(norm.agentLoop.continuationMessages,p.agentLoop.continuationMessages);assert.deepEqual(norm.receipt.queryReceiptHashes,p.receipt.queryReceiptHashes);a.nodes[a.nodes.findIndex(n=>n.nodeId==='current-query-receipts')]=clone(p.nodes.find(n=>n.nodeId==='current-query-receipts'));}
 a.receipt.nodeHashes=a.nodes.map(n=>n.nodeHash);a.receipt=seal(a.receipt,'receiptHash');return seal(a,'promptArtifactHash');}
async function invoice(a,idx){const f=outputDir+'/turn-'+idx,requestId='sc-provider-attempt-'+hash({scope:'reserve-payoff-forfeiture-plan-v59',room,idx,artifact:a.promptArtifactHash});
 if(idx===1&&!fs.existsSync(f+'.response.json')){
 const prior='validation-final/turn-1';
 assert.deepEqual(read(prior+'.prompt.json'),a);assert.equal(read(prior+'.reservation.json').requestId,requestId);
 for(const ext of ['.prompt.json','.reservation.json','.response.json'])write(f+ext,read(prior+ext));
 console.log('reused exact original-model response for unchanged prompt',idx);
 }
 if(fs.existsSync(f+'.response.json')){assert.deepEqual(read(f+'.prompt.json'),a);const result=read(f+'.response.json');assert.equal(result.usageReceipt?.requestId,requestId);return result;}
 if(process.argv.includes('--cache-only'))throw Error('CACHE_ONLY_MISS');
 if(fs.existsSync(f+'.reservation.json'))throw Error('RESERVATION_WITHOUT_COMPLETE_RESPONSE');
 const direct={schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId,intent:billing.intent,promptPack:a.promptPack,promptNodes:a.nodes.filter(n=>n.nodeType!=='user-message'),userMessage:a.nodes.find(n=>n.nodeType==='user-message').content.text,...(a.visualInputs?{visualInputs:a.visualInputs}:{}),responseContract:{allowedChannels:a.responseContract.allowedChannels,decisionCandidateSource:a.responseContract.decisionCandidateSource},agentLoop:a.agentLoop,maxOutputUnits:billing.max_output_units};
 const tx=worker({providerProfileRegistry:reg,maxWorkers:1,maxOutputBytes:1024*1024,handshakeTimeoutMs:5000,shutdownGraceMs:1000});
 try{const attach=await tx.attachCredential({attachmentId:'wave4-r3-'+a.promptArtifactHash.slice(0,22),providerProfile:profile,credentialBytes:await credential()});assert.ok(attach.ok);
 if(!fs.existsSync(f+'.prompt.json'))write(f+'.prompt.json',a);else assert.deepEqual(read(f+'.prompt.json'),a);
 write(f+'.reservation.json',{requestId,hash:a.promptArtifactHash,started:new Date().toISOString(),physicalRetry:0});
 const result=await tx.complete({workerRef:attach.workerRef,providerRequest:direct});write(f+'.response.json',result);
 assert.equal(result.usageReceipt?.requestId,requestId,'missing complete provider receipt: '+(result.reason||result.failure?.reason||''));assert.equal(result.usageReceipt.physicalAttempts,1);assert.equal(result.usageReceipt.reportedModel,model);return result;
 }finally{await tx.close();}}
const art=artifacts({maxArtifactBytes:8*1024*1024});let latest,calls=0,accepted,firstPrompt;
const port=portFactory({providerInteractionMode:'native_tools',profileCandidates:[m.selectedProfile],costAccountingMode:'provider_usage_only',
store:{load:async()=>clone(record),commit:async(_k,rev,next)=>{assert.equal(rev,record.revision);record=clone(next);if(record.decisions[key]?.plannerResult){accepted=record.decisions[key].plannerResult;throw Error('FROZEN_PLAN_ACCEPTED');}return {ok:true};}},
promptArtifactStore:{put(v){latest=v.artifact;return art.put(v);},release:v=>art.release(v)},
profileAvailabilityPort:{check:async()=>({ok:true,available:true})},strategySkillPort:{resolve:async()=>({ok:true,snapshot:m.strategySkillSnapshot})},
memoryQueryPort:{query:q=>mem.query(q)},spatialQueryPort:{query:spatial},
providerSupervisor:{readState:async()=>({}),sendTurn:async()=>{assert.equal(latest.receipt.stage,'planning');assert.equal(latest.receipt.stateHash,c.authority.stateHash);const a=frozenArtifact(latest);calls++;assert.ok(calls<=6);if(calls===1)firstPrompt=a;
console.log('planning round',a.receipt.round,'frozen',a.receipt.stateHash.slice(0,12),'prior corrections',a.nodes.find(n=>n.nodeId==='agent-stage').content.currentCorrections);
if(dry)throw Error('DRY_OK');let reply;try{reply=await invoice(a,calls);}catch(e){console.log('egress stop',e.message);throw e;}console.log('received',calls,reply.output.providerTurn.toolCalls.map(x=>x.name));return {ok:true,output:reply.output,usageReceipt:reply.usageReceipt,providerEvidence:{reportedModel:m.selectedProfile.model}};}}});
delete input.deploymentComparison;
let ended;try{ended=await port.decide(input);}catch(error){ended={error:error.message};}finally{if(release)release.close();}
if(dry){assert.ok(firstPrompt && calls===1 && !fs.existsSync(outputDir+'/turn-1.reservation.json'));assert.ok(JSON.stringify(firstPrompt.agentLoop.tools).includes('onTriggerPreference'));console.log('verified frozen prompt',firstPrompt.promptArtifactHash,immutable.length);process.exit(0);}
if(!accepted){console.log('stop',ended?.reason,ended?.error,record.decisions[key]?.warnings);process.exitCode=1;}
else{const a=c.actionIndex.find(a=>a.id===accepted.recommendedCandidateId);
 const result={roomId:room,revision:2,stateHash:c.authority.stateHash,model,calls,action:a.action.actionType,unit:a.action.pieceId??null,kind:a.kind,selected:a.id,accepted,roomWrites:0};
 if(!fs.existsSync(outputDir+'/result.public.json'))write(outputDir+'/result.public.json',result);else assert.deepEqual(read(outputDir+'/result.public.json'),result);
 console.log('accepted',result.action,result.unit,'calls',calls);}
