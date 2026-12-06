import fs from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {createStarcraftTmgPrivatePayloadCodec} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/room-store/room-store-v1.mjs';
import {loadWave4AgentMatchInputsV1} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-agent-match-host-v1.mjs';
import {createWave4ScopedNativeRuntime} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/scripts/support/wave4-turret-room-v1.mjs';
import {createOfficialHumanConfirmedRuntimeV2} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/product-composition/official-human-confirmed-runtime-v1.mjs';
import {searchStarcraftTmgLegalFormationOptionsAsyncV1} from '/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/packages/online-agent-session/legal-formation-search-v1.mjs';
const root="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3", room="/Volumes/Lenovo/ProjectD-Codex/wave4-v31-machine-f7-20261201/starcraft-tmg-level3/build/wave4-hosted-agent/stukov-taldarim-dual-authored/rooms/authored-2e06ce5dea965b596e78ba81c980e78957d044ed";
const priv=JSON.parse(await fs.readFile(room+'/host.private.json','utf8'));
const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeKey,keyId:priv.roomId+'-store'});
const db=new DatabaseSync(room+'/room.sqlite',{readOnly:true});
const initial=codec.decode(db.prepare('SELECT initial_envelope_cipher FROM sc_rooms').get().initial_envelope_cipher,'room:'+priv.roomId+':initial-envelope');
const agg=codec.decode(db.prepare('SELECT aggregate_cipher FROM sc_rooms').get().aggregate_cipher,'room:'+priv.roomId+':aggregate');db.close();
const ddb=new DatabaseSync(room+'/player2/live-decisions.sqlite',{readOnly:true});
let record=JSON.parse(ddb.prepare('SELECT record_json FROM sc_live_decision_records LIMIT 1').get().record_json);ddb.close();
if(record.encoding==='gzip-base64')record=JSON.parse(gunzipSync(Buffer.from(record.payload,'base64')));
const choice=Object.values(record.decisions).at(-1), state=agg.envelope.state;
console.log(JSON.stringify({stage:'load_inputs',revision:agg.stateRevision,time:new Date().toISOString()}));
const inputs=await loadWave4AgentMatchInputsV1(root);
const runtime=createOfficialHumanConfirmedRuntimeV2(createWave4ScopedNativeRuntime({inputs,runtimeInitialState:initial.state,...initial.state.simulationRuntimeInputs.native}));
const space=runtime.enumerate(state,{matchBinding:agg.envelope.matchBinding});
const domain=space.parameterDomains.find(d=>d.domainId===choice.plannerResult.recommendedCandidateId);
if(!domain)throw Error('DIAGNOSTIC_DOMAIN_MISSING:'+Object.keys(space).join(','));
console.log(JSON.stringify({stage:'domain_found',id:domain.domainId}));
let firstError;
try{
const result=await searchStarcraftTmgLegalFormationOptionsAsyncV1({state,domain,request:{...choice.plannerResult.formationSearchRequest,maximumOptions:1,maximumCandidateAttempts:128},
instantiate:(...args)=>{try{return runtime.instantiate(...args)}catch(e){firstError??={name:e.name,message:e.message,stack:e.stack};throw e;}},
instantiateOptions:{matchBinding:agg.envelope.matchBinding},observeProgress:e=>{if(!e.stage.includes('candidate'))console.log(JSON.stringify({stage:e.stage,attempted:e.attemptedCandidateCount}));}},
{compareBatch:async jobs=>jobs.map(()=>({status:'diagnostic_generation_only'}))});
console.log(JSON.stringify({stage:'result',optionCount:result.optionCount,attempts:result.attemptedCandidateCount,failures:result.failureCounts,firstError}));
if(result.optionCount<1)throw Error('REGRESSION_EXPECTED_EXACT_PHASE_FORMATION');
await fs.writeFile(new URL('./r12-relocation-regression.public.json',import.meta.url),JSON.stringify({revision:agg.stateRevision,stateHash:agg.envelope.stateHash,domainId:domain.domainId,optionCount:result.optionCount,formationOptions:result.formationOptions,trainingTruth:false},null,2));
}catch(e){console.log(JSON.stringify({stage:'raw_failure',name:e.name,message:e.message,stack:e.stack,firstError}));process.exitCode=1;}
inputs.close?.();
