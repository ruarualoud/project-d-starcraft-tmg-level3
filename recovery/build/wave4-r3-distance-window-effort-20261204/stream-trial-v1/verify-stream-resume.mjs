import assert from 'node:assert/strict';
import fs from 'node:fs';
import {EventEmitter} from 'node:events';
import {createHash} from 'node:crypto';
import {readTerminalResponseEvents} from './runtime/packages/secure-provider-runtime/responses-event-reader.mjs';
import {createStarcraftTmgProviderEgressTransportV1 as streamTransport} from './runtime/packages/secure-provider-runtime/provider-egress-transport-v1.mjs';
import {createStarcraftTmgProviderEgressTransportV1 as originalTransport} from '../runtime/packages/secure-provider-runtime/provider-egress-transport-v1.mjs';
import {createStarcraftTmgProviderProfileRegistryV1 as registry} from './runtime/packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {assertStarcraftTmgProviderWorkerSuccessV1 as receipt} from './runtime/packages/secure-provider-runtime/provider-worker-success-classifier-v1.mjs';
import {createProviderProfile} from './runtime/packages/character-agent/contracts-v1.mjs';
import {wave4OriginalBattleProfile as original} from '../../wave4-offline-resume-20261204/code/scripts/support/wave4-original-openai-worker.mjs';
const read=p=>JSON.parse(fs.readFileSync(p));
const dir=process.argv[2];
const previous=read(dir+'/responses-xhigh/turn-2.response.json'),tool=previous.output.providerTurn.toolCalls[0];
const prompt=read(dir+'/confirmed-xhigh/turn-13.prompt.json');
const {integrity,schemaVersion,contractVersion,credentialPolicy,...defaults}=original;
const profile=createProviderProfile({...defaults,model:'gpt-5.4-2026-03-05',reasoningEffort:'xhigh',extensions:{...original.extensions,sendReasoningEffort:true},providerProfileId:'starcraft-tmg.wave4.comparison.gpt-5.4.xhigh.v1'});
const reg=registry({entries:[{providerProfile:profile,completionPath:'/responses',requestOutputLimit:12288,transportTimeoutMs:300000}],allowedProviders:['openai-api-direct']});
const {egressBinding}=await reg.resolveEgressBinding({profileRef:{id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash}});
const request={schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId:'offline-stream-verification',intent:'take_turn',promptPack:prompt.promptPack,promptNodes:prompt.nodes.filter(n=>n.nodeType!=='user-message'),userMessage:prompt.nodes.find(n=>n.nodeType==='user-message').content.text,responseContract:{allowedChannels:prompt.responseContract.allowedChannels,decisionCandidateSource:prompt.responseContract.decisionCandidateSource},agentLoop:prompt.agentLoop,maxOutputUnits:12288};
assert.equal(prompt.visualInputs?.length??0,0);
const payload={object:'response',id:'resp_test',model:profile.model,status:'completed',output:[{type:'function_call',status:'completed',call_id:tool.callId,name:tool.name,arguments:JSON.stringify(tool.arguments)}],usage:{input_tokens:111,output_tokens:20,total_tokens:131}};
function frame(type,extra) {return 'event: '+type+'\r\ndata: '+JSON.stringify({type,...extra})+'\r\n\r\n';}
const start=frame('response.created',{response:{id:payload.id,object:'response',status:'in_progress'}});
const partial=frame('response.function_call_arguments.delta',{delta:'{"标签":'});
const complete=frame('response.completed',{response:payload});
const incomplete=frame('response.incomplete',{response:{...payload,status:'incomplete',incomplete_details:{reason:'max_output_tokens'}}});
const done='data: [DONE]\n\n';
const sent=[];
async function check(factory,body,asEvents,cut=false) {
 const transport=factory({resolveAddresses:async()=>[{address:'93.184.216.34',family:4}],requestImplementation(options,callback){
  const req=new EventEmitter();req.setTimeout=()=>{};req.destroy=()=>{};
  req.end=s=>{sent.push(s);req.emit('finish');queueMicrotask(()=>{
   const res=new EventEmitter();res.statusCode=200;res.destroy=()=>{};res.headers={'content-type':asEvents?'text/event-stream; charset=utf-8':'application/json'};callback(res);
   const bytes=Buffer.from(body);
   for (let i=0;i<bytes.length;i+=7) res.emit('data',bytes.subarray(i,i+7));
   res.emit(cut?'close':'end');
  });};return req;
 }});
 return transport.complete({egressBinding,credentialBytes:Buffer.from('synthetic-offline-verification'),providerRequest:request});
}
const a=await check(originalTransport,JSON.stringify(payload),false);
const b=await check(streamTransport,start+partial+complete+done,true);
receipt(b,{egressBinding,providerRequestId:request.requestId});
const {stream,...rest}=JSON.parse(sent[1]);assert.equal(stream,true);assert.deepEqual(rest,JSON.parse(sent[0]));
assert.deepEqual(b.output,a.output);assert.deepEqual(b.usageReceipt.usage,a.usageReceipt.usage);
await assert.rejects(check(streamTransport,start+partial,true,true),{code:'PROVIDER_RESPONSE_STREAM_FAILED'});
await assert.rejects(check(streamTransport,start+partial,true),{code:'PROVIDER_RESPONSE_CONTRACT_REJECTED'});
await assert.rejects(check(streamTransport,start+incomplete+done,true),{code:'PROVIDER_RESPONSE_OUTPUT_TRUNCATED'});
const fragments=[start+complete+complete,start+frame('response.completed',{response:{...payload,id:'resp_other'}}),start+done];
for(const invalid of fragments) {const parser=readTerminalResponseEvents(1024*1024);assert.throws(()=>{parser.push(Buffer.from(invalid));parser.finish();});}
const hash=s=>createHash('sha256').update(s).digest('hex');
const size=Buffer.byteLength(sent[0]);
console.log(JSON.stringify({prompt:prompt.promptArtifactHash,wireBytesBefore:size,wireBytesStream:Buffer.byteLength(sent[1]),wireSha256:hash(sent[0]),inputAndToolsIdentical:true,streamOnly:true,completeToolAndUsage:true,disconnectRejected:true,truncationClassified:true,invalidTerminalsRejected:fragments.length},null,2));
