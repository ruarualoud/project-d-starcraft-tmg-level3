// Injection at the external Provider boundary only. All internal session,
// worker-message, transport, budget and game operations remain product code.
import {EventEmitter} from 'node:events';
import {createStarcraftTmgProviderEgressTransportV1,StarcraftTmgProviderEgressError} from '../../packages/secure-provider-runtime/provider-egress-transport-v1.mjs';
import {STARCRAFT_TMG_PROVIDER_EGRESS_WORKER_CHILD_VERSION as version} from '../../packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs';
export function createSandboxInjectedProviderV1({answer,onWire}){
  class Child extends EventEmitter{
    pid=99249;connected=true;exitCode=null;signalCode=null;
    send(message,callback){queueMicrotask(async()=>{
      callback?.(null);
      if(message.type==='initialize'){
        this.binding=message.egressBinding;
        this.emit('message',{type:'initialized',requestId:message.requestId,attachmentId:message.attachmentId,
          ok:true,workerVersion:version,providerProfileHash:this.binding.providerProfileRef.hash,
          egressPolicyHash:this.binding.policyHash,isolation:{processIsolated:true,environmentInheritedFromParent:false,
            environmentKeys:['NODE_NO_WARNINGS'],environmentAllowlistPassed:true,
            credentialPersistence:'child_process_session_memory_only',credentialReturnedOverIpc:false,
            providerTransportMounted:true,networkRequestMadeAtInitialization:false,
            rulesRoomAgentSkillMemoryOrDshImported:false,trainingTruth:false},trainingTruth:false});
      }else if(message.type==='complete'){
        try{
          const output=await answer(message.providerRequest);
          const transport=createStarcraftTmgProviderEgressTransportV1({resolveAddresses:async()=>[{address:'93.184.216.34',family:4}],
            requestImplementation:(_options,receive)=>{
              const req=new EventEmitter();req.setTimeout=()=>{};req.destroy=()=>{};
              req.end=body=>{onWire?.(JSON.parse(body));req.emit('finish');queueMicrotask(()=>{
                const text=JSON.stringify({id:'injected-sandbox-reply',model:this.binding.model,
                  choices:[{message:{content:JSON.stringify(output)}}],usage:{prompt_tokens:1100,completion_tokens:100,total_tokens:1200}});
                const res=new EventEmitter();res.statusCode=200;res.headers={'content-type':'application/json','content-length':String(Buffer.byteLength(text))};res.resume=()=>{};res.destroy=()=>{};
                receive(res);queueMicrotask(()=>{res.emit('data',Buffer.from(text));res.emit('end');});
              });};return req;
            }});
          const value=await transport.complete({egressBinding:this.binding,
            credentialBytes:Buffer.from('injected-not-a-live-credential'),providerRequest:message.providerRequest});
          this.emit('message',{type:'provider_result',requestId:message.requestId,ok:true,value,workerVersion:version,trainingTruth:false});
        }catch(error){
          // Mirror the real worker's typed transport failure; no artificial IPC fault.
          if(error instanceof StarcraftTmgProviderEgressError)this.emit('message',{type:'provider_result',requestId:message.requestId,ok:false,code:error.code,safeReceipt:error.safeReceipt,workerVersion:version,trainingTruth:false});
          else this.emit('error',error);
        }
      }else if(message.type==='shutdown'){
        this.emit('message',{type:'shutdown_complete',requestId:message.requestId,ok:true,reason:message.reason,
          workerVersion:version,sensitiveBytesZeroed:true,trainingTruth:false});this.kill();
      }
    });}
    kill(signal='SIGTERM'){if(this.signalCode)return;this.connected=false;this.signalCode=signal;queueMicrotask(()=>this.emit('exit',null,signal));}
  }
  return ()=>new Child();
}
