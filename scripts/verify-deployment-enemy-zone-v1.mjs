import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {enumerateOfficialSelectedRosterSpatialActionsV1 as enumerate,
 instantiateOfficialSelectedRosterSpatialActionV1 as instantiate,
 checkOfficialSelectedRosterDeployLeaderPathV1 as precheck} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {OfficialSpatialProposalRejectionV1} from '../packages/rule-atoms/official-spatial-proposal-error-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const folder=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored/watch/official-deployment-audit');
const snapshot=JSON.parse(gunzipSync(await fs.readFile(path.join(folder,'r4-native-state.json.gz'))));
assert.equal(snapshot.stateRevision,4);assert.equal(snapshot.replayedReceipts,4);
assert.equal(snapshot.stateHash,snapshot.sourceReceipt.preStateHash);
const state=snapshot.state,before=hash(state),pieceId='player2-exact-repair-3';
const domain=enumerate(state,{sideKey:'player2'}).parameterDomains.find(d=>d.pieceId===pieceId&&d.actionType==='deploy');
assert.ok(domain,'ORIGINAL_R5_DEPLOY_DOMAIN_MISSING');
function nativeAction(receipt){let a=receipt.action;while(a.sourceAction)a=a.sourceAction;return a;}
const bad=nativeAction(snapshot.sourceReceipt).spatialPlan.canonicalParameters;
assert.equal(bad.entrySegmentId,'blue-entry-1');
assert.throws(()=>precheck(state,domain,bad),error=>error instanceof OfficialSpatialProposalRejectionV1
 &&error.reasonCode==='SELECTED_SPATIAL_DEPLOY_ENEMY_ZONE_OF_INFLUENCE','Original leader touches the boundary at Native precision');
const followerCounterexample=structuredClone(bad);
followerCounterexample.path.at(-1).xMilliInches-=1;
assert.equal(precheck(state,domain,followerCounterexample),true,'One-milli-inch leader clearance isolates the unchanged bad followers');
assert.throws(()=>instantiate(state,domain,followerCounterexample),error=>error instanceof OfficialSpatialProposalRejectionV1
 &&error.reasonCode==='SELECTED_SPATIAL_DEPLOY_ENEMY_ZONE_OF_INFLUENCE');
assert.throws(()=>instantiate(state,domain,bad),error=>error instanceof OfficialSpatialProposalRejectionV1
 &&error.reasonCode==='SELECTED_SPATIAL_DEPLOY_ENEMY_ZONE_OF_INFLUENCE',
 'Actual signed r5 must reject the follower bases inside the enemy zone');
const legal=structuredClone(nativeAction(snapshot.laterLegalDeploymentReceipt).spatialPlan.canonicalParameters);
legal.leadingModelId=pieceId+'-model-1';
legal.placements=legal.placements.map(p=>({...p,modelId:pieceId+'-model-'+p.modelId.split('-model-').at(-1)}));
const accepted=instantiate(state,domain,legal);
assert.ok(accepted.action,'Recorded r11 legal geometry must remain valid when mapped to the same-profile reserve unit');
const badLeader=structuredClone(bad);badLeader.path[0].xMilliInches=26500;
assert.throws(()=>precheck(state,domain,badLeader),error=>error instanceof OfficialSpatialProposalRejectionV1
 &&error.reasonCode==='SELECTED_SPATIAL_DEPLOY_ENEMY_ZONE_OF_INFLUENCE',
 'Leader-only search precheck must reject a base straddling the enemy zone');
assert.equal(hash(state),before,'Regression must not mutate the captured original state');
const output={schemaVersion:'ordinary_deployment_enemy_zone_regression_v1',passed:true,
 actualSourceRevision:5,preStateRevision:4,preStateHash:snapshot.stateHash,
 originalLeaderBoundaryContactRejected:true,isolatedFollowerCounterexample:true,illegalFollowerFormationRejected:true,
 legalRecordedFormationPreserved:true,illegalLeaderPrecheckRejected:true,
 typedRulesRejection:true,providerCalls:0,roomMutationCalls:0,trainingTruth:false};
await fs.writeFile(path.join(folder,'deployment-zone-regression.public.json'),JSON.stringify(output,null,2)+'\n');
console.log(JSON.stringify(output));
