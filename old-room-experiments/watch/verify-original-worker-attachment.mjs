import fs from 'node:fs/promises';
import {wave4OriginalBattleProfile as profile} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-original-openai-worker.mjs';
import {createStarcraftTmgProviderProfileRegistryV1} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/secure-provider-runtime/provider-profile-registry-v1.mjs';
import {createStarcraftTmgProviderEgressWorkerPortV1} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/secure-provider-runtime/provider-egress-worker-port-v1.mjs';
const registry=createStarcraftTmgProviderProfileRegistryV1({entries:[{providerProfile:profile,completionPath:'/chat/completions',transportTimeoutMs:120000,requestOutputLimit:4096}],allowedProviders:['openai-api-direct']});
const useSaved=process.argv.includes('--saved-key');
const timeout=5000,started=Date.now();
const credential=useSaved?await (await import('/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-development-keychain.mjs')).readWave4DevelopmentCredential():Buffer.from('offline-local-dummy-no-provider-call');
const port=createStarcraftTmgProviderEgressWorkerPortV1({providerProfileRegistry:registry,handshakeTimeoutMs:timeout});
try{const result=await port.attachCredential({attachmentId:'offline-attachment-probe-'+Date.now(),providerProfile:profile,credentialBytes:credential});
console.log(JSON.stringify({ok:result.ok,elapsedMs:Date.now()-started,handshakeTimeoutMs:timeout,realCredentialUsed:useSaved,providerCalls:0}));}
catch(error){console.log(JSON.stringify({ok:false,elapsedMs:Date.now()-started,handshakeTimeoutMs:timeout,reason:error.message,realCredentialUsed:useSaved,providerCalls:0}));process.exitCode=1;}
finally{await port.close();}
