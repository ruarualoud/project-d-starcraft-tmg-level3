import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createProviderProfile } from '../wave4-offline-resume-20261204/planner-checkpoint/packages/character-agent/contracts-v1.mjs';
import { createStarcraftTmgProviderProfileRegistryV1 } from '../wave4-offline-resume-20261204/planner-checkpoint/packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import { createStarcraftTmgProviderEgressTransportV1 } from '../wave4-offline-resume-20261204/planner-checkpoint/packages/secure-provider-runtime/provider-egress-transport-v1.mjs';
import { wave4OriginalBattleProfile as original } from '../wave4-L-ledger-audit-kY47nl/post-reboot-r15/single-resend/runtime/scripts/support/wave4-original-openai-worker.mjs';
const read = async name => JSON.parse(await readFile(new URL(name,import.meta.url)));
const oldDir='../wave4-r23-referee-facts-live-20261204/single-live/';
const originalArgs=(await read(oldDir+'result.public.json')).submissions[0].arguments;
const a=JSON.parse(gunzipSync(await readFile(new URL(oldDir+'prompt.private.gz',import.meta.url))));
const {integrity,schemaVersion,contractVersion,credentialPolicy,...settings}=original;
const profile=createProviderProfile({...settings,model:'gpt-6.2-sol',providerProfileId:'starcraft-tmg.wave4.r23.sol-comparison.v1',
  extensions:{...settings.extensions,nativeToolProtocol:'responses_first_plan_v1',explicitResponsesEffort:true}});
const req={schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId:'verify-sol-wire',intent:'take_turn',promptPack:a.promptPack,
  promptNodes:a.nodes.filter(n=>n.nodeType!=='user-message'),userMessage:a.nodes.find(n=>n.nodeType==='user-message').content.text,
  responseContract:{allowedChannels:a.responseContract.allowedChannels,decisionCandidateSource:a.responseContract.decisionCandidateSource},
  maxOutputUnits:4096,agentLoop:a.agentLoop};
const call={type:'function_call',call_id:'call_r23sol',name:'submit_planning',status:'completed',arguments:JSON.stringify(originalArgs)};
const usage={input_tokens_details:{cached_tokens:15},input_tokens:115,output_tokens:7,total_tokens:122,output_tokens_details:{reasoning_tokens:2}};
const payload={object:'response',status:'completed',model:profile.model,output:[{type:'reasoning',summary:[]},call],usage};
let reply, sent=[];
const transport=createStarcraftTmgProviderEgressTransportV1({resolveAddresses:async()=>[{address:'93.184.216.34',family:4}],
  requestImplementation(options,callback){
    const request=new EventEmitter();request.destroy=()=>{};request.setTimeout=()=>{};
    request.end=body=>{
      sent.push({path:options.path,wire:JSON.parse(body)});request.emit('finish');
      queueMicrotask(()=>{const response=new EventEmitter();const json=JSON.stringify(reply);response.statusCode=200;
        response.headers={'content-type':'application/json','content-length':String(Buffer.byteLength(json))};
        response.destroy=()=>{};response.resume=()=>{};callback(response);
        queueMicrotask(()=>{response.emit('data',Buffer.from(json));response.emit('end');});});
    };return request;
  }});
async function send(p,route,body,response){
  const reg=createStarcraftTmgProviderProfileRegistryV1({entries:[{providerProfile:p,completionPath:route}],allowedProviders:[p.provider]});
  const {egressBinding}=await reg.resolveEgressBinding({profileRef:{id:p.providerProfileId,version:p.version,hash:p.integrity.hash}});
  reply=response;
  return transport.complete({egressBinding,credentialBytes:Buffer.from('local-synthetic-key-1234'),providerRequest:body});
}
const mini=await send(original,'/chat/completions',req,{model:original.model,choices:[{finish_reason:'tool_calls',message:{tool_calls:[{id:call.call_id,type:'function',function:{name:call.name,arguments:call.arguments}}]}}],usage});
const sol=await send(profile,'/responses',req,payload);
const [m,s]=sent;
assert.equal(s.path,'/v1/responses');assert.equal(m.path,'/v1/chat/completions');
assert.deepEqual(s.wire.input,m.wire.messages);assert.deepEqual(s.wire.tools,m.wire.tools.map(t=>({type:t.type,...t.function})));
assert.equal(s.wire.tool_choice,m.wire.tool_choice);assert.equal(s.wire.parallel_tool_calls,false);assert.equal(s.wire.max_output_tokens,m.wire.max_completion_tokens);
assert.equal(s.wire.store,false);assert.equal(s.wire.model,'gpt-6.2-sol');
assert.deepEqual(sol.output,mini.output);assert.deepEqual(sol.output.providerTurn.toolCalls[0].arguments,originalArgs);
assert.equal(sol.usageReceipt.reportedModel,profile.model);assert.equal(sol.usageReceipt.usage.totalUnits,122);
for(const [wrong,code] of [
  [{...payload,status:'incomplete',incomplete_details:{reason:'max_output_tokens'}},'PROVIDER_RESPONSE_OUTPUT_TRUNCATED'],
  [{...payload,output:[call,call]},'PROVIDER_RESPONSE_CONTRACT_REJECTED'],
  [{...payload,output:[{...call,name:'wrong'}]},'PROVIDER_RESPONSE_CONTRACT_REJECTED'],
  [{...payload,output:[{type:'message',content:[{type:'refusal'}]}]},'PROVIDER_RESPONSE_CONTRACT_REJECTED']]){
  await assert.rejects(send(profile,'/responses',req,wrong),{code});
}
assert.equal(sol.usageReceipt.usage.inputCacheHitUnits,15);
assert.equal(sol.usageReceipt.usage.reasoningOutputUnits,2);assert.equal(s.wire.reasoning.effort,'low');
for(const name of ['gpt-5.4-mini','gpt-5.6-luna']){
  const p=createProviderProfile({...settings,model:name,providerProfileId:'wave4.'+name,
    extensions:{...settings.extensions,nativeToolProtocol:'responses_first_plan_v1',explicitResponsesEffort:true}});
  const result=await send(p,'/responses',req,{...payload,model:name});
  assert.equal(result.usageReceipt.reportedModel,name);
  assert.deepEqual({...sent.at(-1).wire,model:s.wire.model},s.wire);
}
const count=sent.length;
await assert.rejects(send(profile,'/responses',{...req,agentLoop:{...req.agentLoop,toolChoice:'auto'}},payload),{code:'PROVIDER_REQUEST_CONTRACT_REJECTED'});assert.equal(sent.length,count);
const summary={ok:true,networkCalls:0,simulatedSends:sent.length,identicalPromptMessagesAndFunctionSchema:true,
  model:profile.model,profileHash:profile.integrity.hash,originalReplyRoundTrips:true,usagePreserved:true,closedOn:['truncation','extra call','wrong tool','refusal','unforced submission']};
await writeFile(new URL('wire.public.json',import.meta.url),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary));
