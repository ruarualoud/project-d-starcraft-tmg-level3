import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import {gunzipSync} from 'node:zlib';
import {enumerateOfficialSelectedRosterSpatialActionsV1 as enumerate,instantiateOfficialSelectedRosterSpatialActionV1 as instantiate} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {searchStarcraftTmgLegalFormationOptionsAsyncV1 as search} from '../packages/online-agent-session/legal-formation-search-v1.mjs';
const folder=path.resolve(import.meta.dirname,'../build/wave4-hosted-agent/stukov-taldarim-dual-authored/watch');
const snapshot=JSON.parse(gunzipSync(await fs.readFile(path.join(folder,'official-deployment-audit/r4-native-state.json.gz'))));
const state=snapshot.state;const audit=JSON.parse(await fs.readFile(path.join(folder,'r15-deployment-strategy-audit.public.json'),'utf8'));
const bad=audit.requestedObjectives.find(o=>o.kind==='control_objective');
const domain=enumerate(state,{sideKey:'player2'}).parameterDomains.find(d=>d.pieceId==='player2-exact-repair-3'&&d.actionType==='deploy');
let nativeCalls=0,comparisonCalls=0;
const run=objectives=>search({state,domain,request:{preferredAnchor:{xMilliInches:26212,yMilliInches:33000},maximumOptions:1,maximumCandidateAttempts:8,tacticalPurpose:'Regression: resolve exact explicit mission targets.',formationObjectives:objectives},instantiate(...args){nativeCalls++;return instantiate(...args);}}, {compareBatch:async jobs=>{comparisonCalls+=jobs.length;return jobs.map(()=>({status:'not_evaluated_in_target_regression'}));}});
for(const ids of [bad.targetIds,[audit.actualMarkerIds[0],bad.targetIds[1]]]){
 await assert.rejects(()=>run([{...bad,targetIds:ids}]),error=>error.code==='FORMATION_OBJECTIVE_TARGETS_UNKNOWN'&&error.repairContext.unknownTargetIds.length>0&&error.repairContext.availableTargets.some(t=>t.ids.includes(audit.actualMarkerIds[0])));
}
assert.equal(nativeCalls,0);assert.equal(comparisonCalls,0);
const legal=await run([{...bad,targetIds:audit.actualMarkerIds}]);assert.ok(legal.formationOptions.length>0);
const output={schemaVersion:'formation_objective_target_regression_v1',passed:true,actualR15MisspelledIdsRejected:true,mixedKnownUnknownRejected:true,noNativeCallsForInvalidTargets:true,legalExplicitTargetIdsRetained:true,providerCalls:0,roomMutationCalls:0,trainingTruth:false};
await fs.writeFile(path.join(folder,'formation-target-regression.public.json'),JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output));
