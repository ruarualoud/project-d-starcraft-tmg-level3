import {assertStarcraftTmgProviderWorkerSuccessV1 as checkSuccess} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r3-distance-window-effort-20261204/runtime/packages/secure-provider-runtime/provider-worker-success-classifier-v1.mjs';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {createProviderProfile} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/character-agent/contracts-v1.mjs';
import {wave4OriginalBattleProfile as original} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/scripts/support/wave4-original-openai-worker.mjs';
import {createStarcraftTmgProviderProfileRegistryV1} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r3-distance-window-effort-20261204/runtime/packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {createStarcraftTmgProviderEgressTransportV1} from '/Users/rualoud/Downloads/codex_project/project-d/build/wave4-r3-distance-window-effort-20261204/runtime/packages/secure-provider-runtime/provider-egress-transport-v1.mjs';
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
  const result=await transport.complete({egressBinding,credentialBytes:Buffer.from('local-synthetic-key-1234'),providerRequest:body});
  checkSuccess(result,{egressBinding,providerRequestId:body.requestId});
  if (egressBinding.reasoningEffort) assert.throws(()=>checkSuccess(result,{egressBinding:{...egressBinding,reasoningEffort:'wrong'},providerRequestId:body.requestId}));
  return result;
}

const {integrity,schemaVersion,contractVersion,credentialPolicy,...common}=original;
for(const idx of [2,3]){
 const a=JSON.parse(readFileSync('stimuli-verified/turn-'+idx+'.json'));
 const req={schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId:'verify-pair-'+idx,intent:'take_turn',promptPack:a.promptPack,
  promptNodes:a.nodes.filter(n=>n.nodeType!=='user-message'),userMessage:a.nodes.find(n=>n.nodeType==='user-message').content.text,
  responseContract:{allowedChannels:a.responseContract.allowedChannels,decisionCandidateSource:a.responseContract.decisionCandidateSource},
  maxOutputUnits:4096,agentLoop:a.agentLoop};
 const c={type:'function_call',call_id:'call_example',name:idx===2?'submit_planning':'correct_reserve_field',status:'completed',arguments:'{"value":42}'};
 const payload={object:'response',status:'completed',output:[{type:'reasoning',summary:[]},c],model:'gpt-5.4-2026-03-05',usage:{input_tokens:5,output_tokens:4,total_tokens:9,output_tokens_details:{reasoning_tokens:1}}};
 const chatReply={model:'gpt-5.4',choices:[{finish_reason:'tool_calls',message:{tool_calls:[{id:c.call_id,type:'function',function:{name:c.name,arguments:c.arguments}}]}}],usage:{prompt_tokens:5,completion_tokens:4,total_tokens:9}};
 await send(original,'/chat/completions',req,chatReply);
 const cart=sent.at(-1).wire;assert.equal(cart.reasoning_effort,undefined);
 let first;
 for(const effort of ['low','xhigh']){
  const prof=createProviderProfile({...common,model:payload.model,reasoningEffort:effort,extensions:{...common.extensions,sendReasoningEffort:true}});
  const res=await send(prof,'/responses',req,payload);
  assert.equal(res.usageReceipt.sentReasoningEffort,effort);assert.equal(res.usageReceipt.usage.reasoningOutputUnits,1);
  assert.deepEqual(res.output.providerTurn.toolCalls[0].arguments,{value:42});
  const wire=sent.at(-1).wire;const {reasoning,...same}=wire;assert.equal(reasoning.effort,effort);
  if(first)assert.deepEqual(same,first);first=same;
  assert.equal(sent.at(-1).path,'/v1/responses');assert.equal(wire.store,false);assert.deepEqual(wire.tools,cart.tools.map(t=>({type:t.type,...t.function})));
  assert.deepEqual(wire.input.slice(0,2),cart.messages.slice(0,2));
  const history=a.agentLoop.continuationMessages.flatMap(m=>m.role==='tool'?[['out',m.tool_call_id,m.content]]:[...(m.content?[['message',m.content]]:[]),...(m.tool_calls??[]).map(t=>['call',t.id,t.function.name,t.function.arguments])]);
  assert.deepEqual(wire.input.slice(2).map(i=>i.type==='function_call'?['call',i.call_id,i.name,i.arguments]:i.type==='function_call_output'?['out',i.call_id,i.output]:['message',i.content]),history);
 }
}
console.log('Both native prompt histories, tools, arguments, result IDs, budgets and distinct serialized effort receipts verified.');
