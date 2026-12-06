import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {STARCRAFT_TMG_OFFLINE_SKILL_PROVIDER_PROFILE_V1 as profile} from '../content/skill-generation/offline-provider-profile-v1.mjs';
import {createStarcraftTmgProviderProfileRegistryV1} from '../packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {createStarcraftTmgProviderEgressWorkerPortV1,STARCRAFT_TMG_PROVIDER_EGRESS_WORKER_CHILD_VERSION} from '../packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs';
const [out]=process.argv.slice(2);
const receipt=JSON.parse(await fs.readFile(out+'/diagnostics-green-request.json','utf8'));
const registry=createStarcraftTmgProviderProfileRegistryV1({entries:[{providerProfile:profile,completionPath:'/chat/completions'}],allowedProviders:[profile.provider]});
class FakeChild extends EventEmitter {
  constructor(handler) {
    super();
    this.pid = 99156;
    this.connected = true;
    this.exitCode = null;
    this.signalCode = null;
    this.handler = handler;
  }

  send(message, callback) {
    queueMicrotask(() => {
      callback?.(null);
      this.handler?.(message, this);
    });
  }

  kill(signal = "SIGTERM") {
    if (this.exitCode !== null || this.signalCode !== null) return true;
    this.connected = false;
    this.signalCode = signal;
    queueMicrotask(() => this.emit("exit", null, signal));
    return true;
  }
}

function emitValidInitialize(message, child) {
  child.emit("message", {
    type: "initialized",
    requestId: message.requestId,
    attachmentId: message.attachmentId,
    ok: true,
    workerVersion: STARCRAFT_TMG_PROVIDER_EGRESS_WORKER_CHILD_VERSION,
    providerProfileHash: message.egressBinding.providerProfileRef.hash,
    egressPolicyHash: message.egressBinding.policyHash,
    isolation: {
      processIsolated: true,
      environmentInheritedFromParent: false,
      environmentKeys: ["NODE_NO_WARNINGS"],
      environmentAllowlistPassed: true,
      credentialPersistence: "child_process_session_memory_only",
      credentialReturnedOverIpc: false,
      providerTransportMounted: true,
      networkRequestMadeAtInitialization: false,
      rulesRoomAgentSkillMemoryOrDshImported: false,
      trainingTruth: false,
    },
    trainingTruth: false,
  });
}


let seq=0;
const port=createStarcraftTmgProviderEgressWorkerPortV1({providerProfileRegistry:registry,childPath:'/injected/diagnostic-log.mjs',createId:()=> 'diagnostic-worker-'+(++seq),handshakeTimeoutMs:1000,shutdownGraceMs:1,spawnProcess:()=>new FakeChild((message,child)=>{
 if(message.type==='initialize')emitValidInitialize(message,child);
 if(message.type==='complete')child.emit('message',{type:'provider_result',requestId:message.requestId,ok:false,code:receipt.code,safeReceipt:receipt,workerVersion:STARCRAFT_TMG_PROVIDER_EGRESS_WORKER_CHILD_VERSION,trainingTruth:false});
 if(message.type==='shutdown'){child.emit('message',{type:'shutdown_complete',requestId:message.requestId,ok:true,reason:message.reason,workerVersion:STARCRAFT_TMG_PROVIDER_EGRESS_WORKER_CHILD_VERSION,sensitiveBytesZeroed:true,trainingTruth:false});child.kill();}
})});
const result={status:'running',externalCalls:0};
try{
 const attached=await port.attachCredential({attachmentId:'diagnostic-attachment',providerProfile:profile,credentialBytes:Buffer.from('synthetic-diagnostic-credential')});
 await assert.rejects(port.complete({workerRef:attached.workerRef,providerRequest:{schemaVersion:'starcraft_tmg_direct_provider_request_v1',requestId:'diagnostic-request',intent:'chat',promptPack:'diagnostic',promptNodes:[],userMessage:'Fixture.',responseContract:{allowedChannels:['reply'],decisionCandidateSource:'none_read_only'},maxOutputUnits:256}}),(error)=>{assert.deepEqual(error.safeReceipt.transportProgress,receipt.transportProgress);result.receipt=error.safeReceipt;return true;});
 // Capture once through the actual worker handler, without a second request.
 await fs.writeFile(out+'/worker-failure-receipt.json',JSON.stringify(result.receipt,null,2));delete result.receipt;result.status='passed';
}catch(e){result.status='failed';result.error=e.message;}
finally{await port.close();await fs.writeFile(out+'/worker-log-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));process.exitCode=result.status==='passed'?0:1;}
