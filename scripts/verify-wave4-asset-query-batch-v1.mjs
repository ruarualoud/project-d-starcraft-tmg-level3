import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';
import {loadWave4AgentMatchInputsV1} from './support/wave4-agent-match-host-v1.mjs';
import {createWave4ScopedNativeRuntime} from './support/wave4-turret-room-v1.mjs';
import {createOfficialHumanConfirmedRuntimeV2} from '../packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');const watch=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored/restarts/r0-official-zone-20261203/watch');
const mode=process.argv[2];assert.ok(['baseline','batch','production'].includes(mode));const full=process.argv.includes('--full');
const captured=JSON.parse(gunzipSync(await fs.readFile(path.join(watch,'r4-native-state.json.gz'))));assert.equal(captured.revision,4);
const state=captured.state,before=hash(state);assert.equal(before,captured.stateHash);
console.log(JSON.stringify({event:'compile_native_inputs',mode,providerCalls:0}));
const inputs=await loadWave4AgentMatchInputsV1(root);const runtime=createOfficialHumanConfirmedRuntimeV2(createWave4ScopedNativeRuntime({inputs,runtimeInitialState:state,...state.simulationRuntimeInputs.native}));
assert.equal(runtime.descriptor.runtimeHash,captured.matchBinding.rulesRuntimeBinding.runtimeHash,'FROZEN_NATIVE_RUNTIME_REQUIRED');
const domain=runtime.enumerate(state,{sideKey:'player1'}).parameterDomains.find(d=>d.domainId==='sc-domain-d7a142897bfcb8b254df1b29606697dc11a59d41674ea7a15ddf8db38f5391d0');assert.equal(domain.effectKind,'detection_indicator');
const moduleUrl=new URL('../packages/online-agent-session/legal-asset-placement-search-v1.mjs',import.meta.url);let source=await fs.readFile(mode==='production'?moduleUrl:path.join(watch,'asset-search-before-batch.source.txt'),'utf8');const sourceHash=hash(source);
if(mode==='batch'){
 const original='state = createOwnedOfficialBattlefieldAssetInstantiationStateV1(state);';assert.equal(source.split(original).length,2);
 source=source.replace(original,'state = createOfficialSelectedRosterRangedQueryBatchV1(state, {sideKey: domain.sideKey}).snapshot;');
 source='import {createOfficialSelectedRosterRangedQueryBatchV1} from "../product-composition/official-selected-roster-ranged-action-runtime-v1.mjs";\n'+source;
}
source=source.replace(/(from\s+)(["'])(\.{1,2}\/[^"']+)\2/g,(_,p,q,s)=>p+q+new URL(s,moduleUrl).href+q);
const search=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).searchStarcraftTmgLegalAssetPlacementOptionsV1;
let nativeCalls=0;const request=full?{}:{maximumCandidateAttempts:2,preferredAnchor:{xMilliInches:27000,yMilliInches:18000}};const started=performance.now(),cpu=process.cpuUsage();console.log(JSON.stringify({event:'exact_search_started',mode,full,request}));
const frozenBeforeSearch=Object.isFrozen(state);const result=search({state,domain,request,instantiate(s,d,p,o){nativeCalls++;return runtime.instantiate(s,d,p,o);},instantiateOptions:{matchBinding:captured.matchBinding}});
const cpuUsed=process.cpuUsage(cpu);assert.equal(hash(state),before);assert.equal(Object.isFrozen(state),frozenBeforeSearch);
const report={schemaVersion:'wave4_asset_query_batch_profile_v1',mode,sourceHash,fullOriginalSearchBudget:full,request,stateRevision:4,stateHash:before,runtimeHash:runtime.descriptor.runtimeHash,durationMs:Math.round(performance.now()-started),cpuMs:Math.round((cpuUsed.user+cpuUsed.system)/1000),nativeCalls,resultHash:hash(result),result,sourceStateUnchanged:true,providerCalls:0,roomMutationCalls:0,trainingTruth:false};
await fs.writeFile(path.join(watch,'asset-query-'+mode+(full?'-full':'-two')+'.public.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,result:undefined}));
if(mode!=='baseline') {const ref=JSON.parse(await fs.readFile(path.join(watch,full?'asset-query-live-baseline-full.public.json':'asset-query-baseline-two.public.json'),'utf8'));assert.equal(report.resultHash,hash(ref.result),'NATIVE_RESULT_DIVERGED');assert.equal(nativeCalls,ref.nativeCalls??ref.result.instantiatedCandidateCount);assert.deepEqual(result,ref.result);console.log(JSON.stringify({event:'exact_native_differential_passed',speedup:ref.cpuMs?ref.cpuMs/report.cpuMs:null}));}
