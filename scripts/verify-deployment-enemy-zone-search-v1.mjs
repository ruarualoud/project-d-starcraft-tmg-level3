import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';
import {enumerateOfficialSelectedRosterSpatialActionsV1 as enumerate,instantiateOfficialSelectedRosterSpatialActionV1 as instantiate,assertOfficialReserveDeploymentOutsideEnemyZoneV1 as outside} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {searchStarcraftTmgLegalFormationOptionsAsyncV1 as search} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
const folder=path.resolve(import.meta.dirname,'../build/wave4-hosted-agent/stukov-taldarim-dual-authored/watch/official-deployment-audit');
const snapshot=JSON.parse(gunzipSync(await fs.readFile(path.join(folder,'r4-native-state.json.gz'))));
const state=snapshot.state,piece=state.pieces.find(p=>p.id==='player2-exact-repair-3');
const domain=enumerate(state,{sideKey:'player2'}).parameterDomains.find(d=>d.pieceId===piece.id&&d.actionType==='deploy');
assert.equal(domain.constraints.reserveDeploymentEnemyZones.scope,'all_final_model_bases');
assert.equal(domain.constraints.reserveDeploymentEnemyZones.appliesToExistingFieldedUnits,false);
let nativeCalls=0,nativeZoneRejections=0;
const result=await search({state,domain,request:{preferredAnchor:{xMilliInches:26212,yMilliInches:33000},
 maximumOptions:2,maximumCandidateAttempts:32,tacticalPurpose:'Regression only: validate complete bases outside opposing reserve-entry zones.',
 formationObjectives:[{kind:'compact',weight:1,targetIds:[]}]},
 instantiate(s,d,p,o){nativeCalls++;try{return instantiate(s,d,p,o);}catch(e){if(e.reasonCode==='SELECTED_SPATIAL_DEPLOY_ENEMY_ZONE_OF_INFLUENCE')nativeZoneRejections++;throw e;}}},
 {compareBatch:async jobs=>jobs.map(()=>({status:'not_evaluated_in_legality_regression',trainingTruth:false}))});
assert.ok(result.formationOptions.length>0,'Search must retain a legal layout near the original anchor');
for(const option of result.formationOptions){const p=option.canonicalParameters;
 const rows=[{modelId:p.leadingModelId,...p.path.at(-1)},...p.placements];
 assert.equal(rows.length,4);outside(state,piece,rows);instantiate(state,domain,p);
}
assert.equal(nativeZoneRejections,0,'Search must reject those bases before spending exact-instantiation calls');
const output={schemaVersion:'deploy_enemy_zone_search_regression_v1',passed:true,
 realNativeInstantiation:true,advisoryStrategyComparisonEvaluated:false,actualPreStateRevision:4,
 options:result.formationOptions.length,attempted:result.attemptedCandidateCount,nativeCalls,nativeZoneRejections,
 allReturnedModelBasesOutsideEnemyZones:true,providerCalls:0,roomMutationCalls:0,trainingTruth:false};
await fs.writeFile(path.join(folder,'deployment-zone-search-regression.public.json'),JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output));
