import fs from 'node:fs/promises';
import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {resolveOfficialDevelopmentTrancheFixtureRootV1,loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {searchStarcraftTmgLegalFormationOptionsV1} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
const [source,out]=process.argv.slice(2);const report={status:'running',modelCalls:0,originalWrites:0,checks:[]};
try{
 const input=JSON.parse(gunzipSync(await fs.readFile(out+'/product-input.json.gz'))),record=JSON.parse(gunzipSync(await fs.readFile(out+'/original-record.json.gz'))),choice=Object.values(record.decisions)[0];
 const db=new DatabaseSync(source+'/room.sqlite',{readOnly:true}),row=db.prepare('select room_id,initial_envelope_cipher from sc_rooms').get();db.close();
 const priv=JSON.parse(await fs.readFile(source+'/runner-private.json','utf8'));const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:JSON.parse(row.initial_envelope_cipher).keyId});const initial=codec.decode(row.initial_envelope_cipher,'room:'+row.room_id+':initial-envelope');
 const frozen=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:await resolveOfficialDevelopmentTrancheFixtureRootV1({root:process.cwd()})});const runtime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({state:initial.state,dataset:frozen.dataset})});
 const state=input.roomProjection.state,prior=choice.placementSearchFailures[0],domain=input.spatialActionSpace.parameterDomains.find(d=>d.domainId===prior.arguments.domainId);assert(domain);const before=hash(state);
 const found=searchStarcraftTmgLegalFormationOptionsV1({state,domain,request:prior.arguments,instantiate:(...args)=>runtime.instantiate(...args),instantiateOptions:{matchBinding:initial.matchBinding}});
 report.result={optionCount:found.optionCount,searchCoverage:found.searchCoverage,failureCounts:found.failureCounts};await fs.writeFile(out+'/native-query.json',JSON.stringify(found));assert.equal(hash(state),before);assert.equal(found.optionCount,0);const d=found.searchCoverage.packingDiagnostics;assert(d.leaderFootprintRejected+d.followerUnplaceable+d.sourceRangeRejected>0);report.checks.push('Actual r110 bounded search retains geometry result and now records generation rejection causes.');
 const finite=input.spatialActionSpace.finiteActions.at(-1);const applied=runtime.apply(state,finite.action,{postRevision:111,matchBinding:initial.matchBinding});assert.deepEqual(applied.state.pieces,state.pieces);assert.equal(applied.state.pendingBattlefieldAssetOpportunities.length,state.pendingBattlefieldAssetOpportunities.length-1);assert.equal(hash(state),before);report.checks.push('Same Native decline removes only the optional opportunity and does not place/move units.');report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack};}finally{await fs.writeFile(out+'/native-diagnostic-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}process.exitCode=report.status==='passed'?0:1;
