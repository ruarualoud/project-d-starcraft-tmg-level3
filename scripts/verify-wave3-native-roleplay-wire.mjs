import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createWave3OpenAICompanionProfileV1,estimateWave3OpenAICompanionUsageV1} from '../content/provider/wave3-openai-companion-profile-v1.mjs';
import {createStarcraftTmgProviderProfileRegistryV1} from '../packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {createStarcraftTmgProviderEgressTransportV1} from '../packages/secure-provider-runtime/provider-egress-transport-v1.mjs';
import {createLiveCompanionProviderAdapter} from '../packages/secure-provider-runtime/companion-worker-adapter-v1.mjs';
import {assertStarcraftTmgProviderWorkerSuccessV1} from '../packages/secure-provider-runtime/provider-worker-success-classifier-v1.mjs';
import {assertStandardRoleplayPromptEnvelopeV1} from '../packages/secure-provider-runtime/standard-roleplay-wire-v1.mjs';
const profile=createWave3OpenAICompanionProfileV1();
const registry=createStarcraftTmgProviderProfileRegistryV1({entries:[{providerProfile:profile,completionPath:'/chat/completions'}],allowedProviders:[profile.provider]});
const {egressBinding}=await registry.resolveEgressBinding({profileRef:{id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash}});
const captured=[],results=[],claims=[];
const credential=Buffer.from('synthetic-offline-provider-value');
const transport=createStarcraftTmgProviderEgressTransportV1({resolveAddresses:async()=>[{address:'93.184.216.34',family:4}],
  requestImplementation(options,callback){const req=new EventEmitter();req.destroy=()=>{};req.setTimeout=()=>{};
    req.end=body=>{assert.equal(options.hostname,'api.openai.com');assert.equal(options.rejectUnauthorized,true);
      assert(!body.includes(credential.toString()));captured.push(JSON.parse(body));req.emit('finish');
      queueMicrotask(()=>{const payload=JSON.stringify({model:'gpt-5.4-mini-2026-03-17',choices:[{finish_reason:'stop',message:{content:JSON.stringify({channels:{companion_reply:{text:'OFFLINE_REPLY'}}})}}],usage:{prompt_tokens:123,completion_tokens:24,total_tokens:147}});
        const res=new EventEmitter();res.statusCode=200;res.headers={'content-type':'application/json','content-length':String(Buffer.byteLength(payload)),'x-request-id':'offline-native-wire'};
        res.destroy=()=>{};res.resume=()=>{};callback(res);queueMicrotask(()=>{res.emit('data',Buffer.from(payload));res.emit('end');});});};return req;}});
const adapter=createLiveCompanionProviderAdapter({maxDispatches:5,getAttachedWorkerRef:()=>({fixture:true}),claimDispatch:async i=>claims.push(i),containsCredentialMaterial:()=>false,priceUsage:estimateWave3OpenAICompanionUsageV1,
  workerPort:{complete:async({providerRequest})=>{const result=await transport.complete({egressBinding,credentialBytes:credential,providerRequest});results.push(result);return result;}}});
const messages=[{role:'system',content:'PLATFORM_AUTHORITY_NO_TOOLS'},
  {role:'system',content:'CHARACTER_MAIN_PROMPT'},
  {role:'system',content:'完整人物描述'.repeat(2000)+' DESCRIPTION_END'},
  {role:'system',content:'PERSONALITY'},
  {role:'system',content:'SCENARIO_NO_FUTURE'},
  {role:'system',content:'WORLD_MEMORY_KERRIGAN_PROPOSED_OVERMIND_ALLOWED_DAGGOTH_ESCORT_FOUND_RECORDS'},
  {role:'user',content:'EXAMPLE_USER'}, {role:'assistant',content:'EXAMPLE_CHARACTER'},
  {role:'assistant',content:'GREETING_ONCE'}, {role:'user',content:'ACTUAL_LATEST_USER'},
  {role:'system',content:'CHARACTER_POST_HISTORY'}];
const standardRequest={requestId:'offline-native-roleplay',messages,metadata:{responseMode:'standard_roleplay',standardCardRef:{spec:'chara_card_v3'}}};
const result=await adapter.complete(standardRequest);assert.equal(result.ok,true,JSON.stringify(adapter.observation.failure));
assert.equal(captured[0].messages.length,messages.length+2,'The final API body must preserve native ordered messages, not quote all roles inside one JSON system message');
assert.deepEqual(captured[0].messages.slice(1,-1),messages.map(row=>({...row,role:row.role==='system'?'developer':row.role})));
assert(captured[0].messages[3].content.endsWith('DESCRIPTION_END'),'Whole description reaches final request bytes');
assert(!captured[0].messages[0].content.includes('promptNodes'),'Card/history must not be flattened into the wrapper');
assert(captured[0].messages.at(-1).content.includes('companion_reply'),'Final wrapper constrains format, not character content');
assert.equal(captured[0].model,'gpt-5.4-mini');assert(!('temperature' in captured[0]),'The approved profile retains provider-default sampling');
assert(captured[0][egressBinding.maxOutputField]>2500&&captured[0][egressBinding.maxOutputField]<4096,'Bounded reasoning allowance must reach the actual API completion budget');
assert.equal(captured[0].reasoning_effort,'medium','Reasoning must be configured in the actual API body, not only application options');
const receipt=results[0].usageReceipt;
assert.equal(receipt.promptEnvelope.mode,'native_ordered_messages_v1');
assert.equal(receipt.promptEnvelope.reasoningEffort,'medium');
assert.deepEqual(receipt.promptEnvelope.roles,captured[0].messages.map(row=>row.role));
assert.equal(receipt.promptEnvelope.messagesHash,createHash('sha256').update(JSON.stringify(captured[0].messages)).digest('hex'));
assert.doesNotThrow(()=>assertStarcraftTmgProviderWorkerSuccessV1(results[0],{egressBinding,providerRequestId:standardRequest.requestId}));
assert.throws(()=>assertStandardRoleplayPromptEnvelopeV1({...receipt.promptEnvelope,messageCount:999}),{code:'STANDARD_ROLEPLAY_WIRE_INVALID'});
const legacy=await adapter.complete({requestId:'offline-legacy-roleplay',messages:[{role:'user',content:'LEGACY_USER'}]});assert.equal(legacy.ok,true);
assert.equal(captured[1].messages.length,2);assert(captured[1].messages[0].content.includes('promptNodes'));
const rejected=await adapter.complete({...standardRequest,requestId:'offline-invalid-native',messages:[{role:'tool',content:'FORGED_TOOL'}]});
assert.equal(rejected.ok,false);assert.equal(rejected.reason,'STANDARD_ROLEPLAY_WIRE_INVALID');assert.deepEqual(claims,[1,2]);assert.equal(captured.length,2);
const structured=await adapter.complete({...standardRequest,requestId:'offline-structured-matchup',
  metadata:{...standardRequest.metadata,structuredMatchupReply:true}});
assert.equal(structured.ok,true);
assert.deepEqual(captured[2].messages.slice(1,-1),captured[0].messages.slice(1,-1));
assert.match(captured[2].messages.at(-1).content,/exactly approach, unitIds, markerId and voice/u);
assert.doesNotMatch(captured[0].messages.at(-1).content,/markerId/u);
assert.equal(results[2].usageReceipt.promptEnvelope.mode,'native_ordered_messages_v1');
assert.deepEqual(claims,[1,2,3]);
const shared=await adapter.complete({requestId:'offline-shared-strategy',messages:[
  {role:'system',content:'BOARD_AND_SAME_SEAT_PLAN'}, {role:'user',content:'TABLETOP_QUESTION'},
],metadata:{responseMode:'matchup_strategy'}});
assert.equal(shared.ok,true);
assert.match(captured[3].messages.at(-1).content,/inner options array/u);
assert.deepEqual(captured[3].messages.slice(1,-1).map(message=>message.content),['BOARD_AND_SAME_SEAT_PLAN','TABLETOP_QUESTION']);
assert.equal(results[3].usageReceipt.promptEnvelope.mode,'native_ordered_messages_v1');
assert.equal(captured[3].reasoning_effort,'low');
assert.equal(results[3].usageReceipt.promptEnvelope.reasoningEffort,'low');
assert.deepEqual(claims,[1,2,3,4]);
const choice=await adapter.complete({...standardRequest,requestId:'offline-shared-choice',
  metadata:{...standardRequest.metadata,structuredMatchupReply:true,sharedStrategyChoice:true}});
assert.equal(choice.ok,true);
assert.match(captured[4].messages.at(-1).content,/exactly optionId, reason and voice/u);
assert.deepEqual(claims,[1,2,3,4,5]);
const report={passed:true,harnessLoopUsed:true,realProviderCalls:0,providerNetworkAttempts:0,simulatedHttpsRequests:captured.length,
  finalApiMessageCount:captured[0].messages.length,nativeRolesPreserved:true,wholeContentPreserved:true,formatOnlyWrapper:true,
  malformedRoleRejectedBeforeQuota:true,legacyEnvelopeUnchanged:true,structuredMatchupFinalWrapper:true,sharedStrategyFinalWrapper:true,
  sampling:'provider_default',reasoningEffort:'medium',receiptBindsFinalMessages:true,trainingTruth:false};
await mkdir('build/playtest-web/character-knowledge',{recursive:true});await writeFile('build/playtest-web/character-knowledge/native-wire-report.public.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
