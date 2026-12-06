import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync} from 'node:fs';
import {createStarcraftTmgPrivatePayloadCodec as codec} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/room-store/room-store-v1.mjs';
import {bindOfficialReleaseRulesRuntimeV2 as bind} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/source-data/official-release-context-v2.mjs';
import {publishWave4DualAuthoredSimulation as publish} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/scripts/support/wave4-dual-authored-simulation-release.mjs';
import {getOfficialModelBaseGeometryProfileV1 as profileFor} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {createOfficialPhysicalFootprintV1 as body,createOfficialBattlefieldTokenPhysicalFootprintV1 as tokenBody,evaluateOfficialPhysicalFootprintRelationV1 as relation} from 'file:///Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
const room='/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/rooms/authored-6566d3efeddae8554fd77568557bb0e7b629223c',read=p=>JSON.parse(readFileSync(p));
const h=read(room+'/host.private.json'),db=new DatabaseSync(room+'/room.sqlite',{readOnly:true});
const row=db.prepare('SELECT aggregate_cipher,initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(h.roomId);db.close();
const dec=codec({key:h.storeKey,keyId:h.roomId+'-store'});
const game=dec.decode(row.aggregate_cipher,'room:'+h.roomId+':aggregate');
const initial=dec.decode(row.initial_envelope_cipher,'room:'+h.roomId+':initial-envelope');
const {state,matchBinding,stateHash}=game.envelope;
assert.equal(stateHash,read('/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/luna-stage1/r6-turret-placement/board-r14.public.json').stateHash);
const release=await publish({root:'/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/first-movement-model-validation/frozen',directory:import.meta.dirname+'/r14-search-verify'});
try {
 assert.equal(matchBinding.releaseBinding.manifestHash,release.manifest.manifestHash);
 const context=await release.resolver.resolve({releaseId:release.manifest.releaseId,purpose:'simulation_battle'});
 const rules=bind({context,runtime:context.resources.rulesRuntime.create({state:initial.state})});
 const domain=rules.enumerate(state,{sideKey:'player2',matchBinding}).parameterDomains.find(d=>d.domainId===read('/Volumes/Lenovo/ProjectD-Codex/wave4-common-verified-runs/cost-reviewed-stage1-20261204-01/luna-stage1/r6-turret-placement/decision-player2-r14.public.json').candidate);
 assert.ok(domain);

 const criteria=read('decision-player2-r14.public.json');
 const {searchStarcraftTmgLegalAssetPlacementOptionsV1:search}=await import('/Users/rualoud/Downloads/codex_project/project-d/build/wave4-offline-resume-20261204/code/packages/online-agent-session/legal-asset-placement-search-v1.mjs');
 let attempts=0;const start=performance.now();
 const result=search({state,domain,instantiate:(board,entry,params)=>{
   ++attempts;
   if(attempts===1||attempts%10===0)console.log('exact',attempts,'elapsed seconds',Math.round((performance.now()-start)/1000));
   return rules.instantiate(board,entry,params,{matchBinding});
 },request:criteria.assetSearch});
 const seconds=(performance.now()-start)/1000;
 writeFileSync('candidates.public.json',JSON.stringify({roomId:h.roomId,revision:14,stateHash,originalChoice:criteria.choiceKey,seconds,attempts,result},null,2));
 assert.equal(result.placementOptions.length,6);
 assert.equal(new Set(result.placementOptions.map(o=>JSON.stringify(o.coordinate))).size,6);
 assert(result.placementOptions.every(o=>o.exactRulesInstantiationPassed&&o.requiresSeatPaymentSelection&&!Object.hasOwn(o.canonicalParameters,'paymentCardInstanceIds')));
 console.log(JSON.stringify({seconds,attempts,options:result.placementOptions.map(o=>o.coordinate)}));
}finally{release.close()}
