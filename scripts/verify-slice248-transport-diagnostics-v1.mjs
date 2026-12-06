import fs from 'node:fs/promises';import assert from 'node:assert/strict';import{EventEmitter}from'node:events';
import{STARCRAFT_TMG_OFFLINE_SKILL_PROVIDER_PROFILE_V1 as profile}from'../content/skill-generation/offline-provider-profile-v1.mjs';
import{createStarcraftTmgProviderProfileRegistryV1}from'../packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import{createStarcraftTmgProviderEgressTransportV1}from'../packages/secure-provider-runtime/provider-egress-transport-v1.mjs';
import{assertStarcraftTmgProviderTransportProgressV1}from'../packages/secure-provider-runtime/provider-egress-contract-v1.mjs';
import{createStarcraftTmgProviderProfileRegistryV2}from'../packages/secure-provider-runtime/provider-profile-registry-v2.mjs';
import{createStarcraftTmgStructuredProviderEgressTransportV1}from'../packages/secure-provider-runtime/structured-provider-egress-transport-v1.mjs';
const[out,mode]=process.argv.slice(2);const secret='test-private-material-must-never-be-logged';
const registry=createStarcraftTmgProviderProfileRegistryV1({entries:[{providerProfile:profile,completionPath:'/chat/completions'}],allowedProviders:[profile.provider]});
const binding=(await registry.resolveEgressBinding({profileRef:{id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash}})).egressBinding;
const req={schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId:'diagnostic-injection',intent:'take_turn',promptPack:'diagnostic',promptNodes:[],userMessage:'Return JSON.',responseContract:{allowedChannels:['decision'],decisionCandidateSource:'current_spatial_action_space_only'},maxOutputUnits:256};
const registry2=createStarcraftTmgProviderProfileRegistryV2({entries:[{providerProfile:profile,responsePath:'/responses'}],allowedProviders:[profile.provider]});
const binding2=registry2.resolveEgressBinding({profileRef:{id:profile.providerProfileId,version:profile.version,hash:profile.integrity.hash}}).egressBinding;
const req2={requestId:'transport-diagnostics',endpoint:binding2.endpoint,body:{model:binding2.model,instructions:'Return JSON.',input:'Fixture.',reasoning:{effort:'none'},temperature:binding2.temperature,top_p:binding2.topP,max_output_tokens:256,stream:false,text:{format:{type:'json_schema',name:'diagnostic',schema:{type:'object'}}}},outputContractRef:{id:'diagnostic.progress',version:'1.0.0',hash:'a'.repeat(64)}};
const report={mode,status:'running',checks:[],realNetworkCalls:0};let lastReceipt;
async function failed(kind,structured=mode==='structured'){
 const transport=(structured?createStarcraftTmgStructuredProviderEgressTransportV1:createStarcraftTmgProviderEgressTransportV1)({resolveAddresses:async()=>[{address:'93.184.216.34',family:4}],requestImplementation:(_opts,onResponse)=>{
  const request=new EventEmitter();let timeout;request.setTimeout=(_n,cb)=>{timeout=cb};request.destroy=()=>{};
  request.end=()=>queueMicrotask(()=>{const socket=new EventEmitter();Object.assign(socket,{remoteAddress:'93.184.216.34',bytesRead:512,bytesWritten:1024,destroyed:false});request.emit('socket',socket);socket.emit('connect');socket.emit('secureConnect');request.emit('finish');
   const response=new EventEmitter();Object.assign(response,{statusCode:200,headers:{'content-type':'application/json','content-length':'999','x-request-id':secret},complete:false,aborted:false,destroy:()=>{}});onResponse(response);response.emit('data',Buffer.from('  {"x":'));
   const error=Object.assign(new Error(secret),{code:kind==='unsafe'?secret:'ECONNRESET',cause:{code:'EPIPE',message:secret}});
   if(kind==='end'){response.complete=true;response.emit('end');response.emit('close');}else if(kind==='timeout')timeout();else if(kind==='close'){response.aborted=true;response.emit('aborted');response.emit('close');}else if(kind==='response')response.emit('error',error);else request.emit('error',error);
  });return request;}});
 try{await (structured?transport.send({egressBinding:binding2,credentialBytes:Buffer.from(secret),sendRequest:req2}):transport.complete({egressBinding:binding,credentialBytes:Buffer.from(secret),providerRequest:req}));assert.fail('Expected injected failure');}catch(e){assert(e.safeReceipt,'Failure must use actual transport receipt');return e.safeReceipt;}
}
try{
 for(const kind of mode==='red'?['request']:mode==='completion'?['end']:['request','response','close','timeout','unsafe']){
  const receipt=await failed(kind);lastReceipt=receipt;assert(!JSON.stringify(receipt).includes(secret));
  if(mode==='red'){assert(!receipt.transportProgress?.diagnostics);assert(!receipt.transportProgress?.responseBody);}
  else if(mode==='completion'){assert.equal(receipt.code,'PROVIDER_RESPONSE_CONTRACT_REJECTED');assert.equal(receipt.transportProgress.diagnostics.httpMessageComplete,true);assert.equal(receipt.transportProgress.diagnostics.event,null);const s=await failed('end',true);assert.equal(s.code,'PROVIDER_RESPONSE_CONTRACT_REJECTED');assert.equal(s.transportProgress.diagnostics.event,null);assert(s.transportProgress.milestonesMs.responseCompleted!==null);report.checks.push('normal HTTP end is not misreported as transport interruption in either adapter');}
  else{const p=assertStarcraftTmgProviderTransportProgressV1(JSON.parse(JSON.stringify(receipt.transportProgress)));
   assert.equal(p.responseBody.receivedBytes,7);assert.equal(p.responseBody.nonWhitespaceBytes,5);assert.equal(p.diagnostics.declaredResponseBytes,999);assert.equal(p.diagnostics.httpMessageComplete,false);assert(p.diagnostics.providerRequestIdHash);
   if(kind==='request'||kind==='response')assert.equal(p.diagnostics.networkErrorCode,'ECONNRESET');
   if(kind==='close')assert.equal(p.diagnostics.event,'response_close_before_end');
   if(kind==='timeout')assert.equal(p.timeoutCause,'socket_inactivity');
   if(kind==='unsafe')assert.equal(p.diagnostics.networkErrorCode,'UNCLASSIFIED_NETWORK_ERROR');
   assert.deepEqual(p.diagnostics.causeCodes,kind==='request'||kind==='response'||kind==='unsafe'?['EPIPE']:[]);
  }
  report.checks.push(kind);await fs.writeFile(out+'/diagnostics-'+mode+'-'+kind+'.json',JSON.stringify(receipt,null,2));
 }
 report.status='passed';
}catch(e){if(lastReceipt)await fs.writeFile(out+'/diagnostics-'+mode+'-failed-receipt.json',JSON.stringify(lastReceipt,null,2));report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}
await fs.writeFile(out+'/diagnostics-'+mode+'-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;
