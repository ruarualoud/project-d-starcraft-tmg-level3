import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {m,c,room,first,last,turns,base,read,write,hash,dbFor,loadFrame} from '../../../fixture.mjs';
import {createStarcraftTmgLiveFlashDecisionPortV1 as portFactory} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createInMemoryStarcraftTmgPromptArtifactStoreV1 as artifacts} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/prompt-artifact-store-v1.mjs';
import {createStarcraftTmgProviderEgressWorkerPortV1 as worker} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r3-distance-window-effort-20261204/luna-split-trial/runtime/packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs';
import {createStarcraftTmgProviderProfileRegistryV1 as registry} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r3-distance-window-effort-20261204/luna-split-trial/runtime/packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {wave4OriginalBattleProfile as baseline} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/scripts/support/wave4-original-openai-worker.mjs';
import {readWave4DevelopmentCredential as credential} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/scripts/support/wave4-development-keychain.mjs';
import {STARCRAFT_TMG_LIVE_REQUEST_OUTPUT_LIMIT as recoveryLimit} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/live-output-capacity-policy-v1.mjs';
import {createStarcraftTmgMatchDecisionContinuityV1 as continuity} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/match-decision-continuity-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec as codec} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/room-store/room-store-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2 as bind} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/source-data/official-release-context-v2.mjs';
import {publishWave4DualAuthoredSimulation as publish} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/scripts/support/wave4-dual-authored-simulation-release.mjs';
import {createStarcraftTmgSceneQueryServiceV1 as sceneService} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/scene-query-service-v1.mjs';
import {createProviderProfile} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/character-agent/contracts-v1.mjs';

const outputDir=import.meta.dirname, model='gpt-5.6-luna', effort='xhigh';
const sameSettings=Object.fromEntries(['version','provider','baseUrl','thinkingMode','reasoningEffort','contextBudget','outputBudget','toolSupport','timeoutMs','temperature','topP','retryPolicy','fallbackPolicy','extensions'].map(k=>[k,baseline[k]]));
const profile=createProviderProfile({...sameSettings,model,reasoningEffort:effort,extensions:{...baseline.extensions,sendReasoningEffort:true},providerProfileId:'starcraft-tmg.wave4.comparison.gpt-5.6-luna.'+effort+'.v1'});
const billingDb=dbFor('player1','provider-attempts.sqlite');
const billing=billingDb.prepare("select max_output_units,intent from sc_provider_attempts where status='completed' and intent='take_turn'").get();billingDb.close();
const reg=registry({entries:[{providerProfile:profile,completionPath:'/responses',transportTimeoutMs:300000,requestOutputLimit:Math.max(profile.outputBudget,recoveryLimit)}],allowedProviders:['openai-api-direct']});
export async function invoice(a,idx){
 assert.ok(/^(full|split)-(first|finish|finish-ready|next|repair|finalrepair|matched-first|matched-finish|matched-repair|projected-first|projected-finish|projected-next|projected-repair)$/.test(idx));
 const {promptArtifactHash,...promptBody}=a;assert.equal(hash(promptBody),promptArtifactHash);
 assert.equal(a.receipt.stateHash,c.authority.stateHash);
 assert.ok(a.receipt.queryReceiptHashes.includes(read(import.meta.dirname+'/../../query-bound/receipt.public.json').queryReceiptHash));
 const f=outputDir+'/'+idx,requestId='sc-provider-attempt-'+hash({scope:'luna-split-r3-followup-repair-20261204',effort,room,idx,artifact:a.promptArtifactHash});
 if(fs.existsSync(f+'.response.json')){assert.deepEqual(read(f+'.prompt.json'),a);const result=read(f+'.response.json');assert.equal(result.usageReceipt?.requestId,requestId);assert.equal(result.usageReceipt.sentReasoningEffort,effort);return result;}
 if(process.argv.includes('--cache-only'))throw Error('CACHE_ONLY_MISS');
 if(fs.existsSync(f+'.reservation.json'))throw Error('RESERVATION_WITHOUT_COMPLETE_RESPONSE');
 const direct={schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId,intent:billing.intent,promptPack:a.promptPack,promptNodes:a.nodes.filter(n=>n.nodeType!=='user-message'),userMessage:a.nodes.find(n=>n.nodeType==='user-message').content.text,...(a.visualInputs?{visualInputs:a.visualInputs}:{}),responseContract:{allowedChannels:a.responseContract.allowedChannels,decisionCandidateSource:a.responseContract.decisionCandidateSource},agentLoop:a.agentLoop,maxOutputUnits:12288};
 const tx=worker({providerProfileRegistry:reg,maxWorkers:1,maxOutputBytes:1024*1024,handshakeTimeoutMs:5000,shutdownGraceMs:1000});
 try{const attach=await tx.attachCredential({attachmentId:'wave4-r3-'+a.promptArtifactHash.slice(0,22),providerProfile:profile,credentialBytes:await credential()});assert.ok(attach.ok);
 if(!fs.existsSync(f+'.prompt.json'))write(f+'.prompt.json',a);else assert.deepEqual(read(f+'.prompt.json'),a);
 write(f+'.reservation.json',{requestId,hash:a.promptArtifactHash,started:new Date().toISOString(),physicalRetry:0});
 let result;try{result=await tx.complete({workerRef:attach.workerRef,providerRequest:direct});}catch(error){write(f+'.failure.json',error.safeReceipt??{code:error.code});throw error;}write(f+'.response.json',result);
 assert.equal(result.usageReceipt?.requestId,requestId,'missing complete provider receipt: '+(result.reason||result.failure?.reason||''));assert.equal(result.usageReceipt.physicalAttempts,1);assert(result.usageReceipt.reportedModel===model||result.usageReceipt.reportedModel?.startsWith(model+'-'));assert.equal(result.usageReceipt.sentReasoningEffort,effort);return result;
 }finally{await tx.close();}}

