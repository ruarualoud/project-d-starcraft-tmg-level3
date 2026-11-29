import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileWave4PvpDataCandidate,createWave4PvpRosterCandidates} from './compile-wave4-pvp-data-candidate.mjs';
import {WAVE4_TACTICS_ABILITY_SCOPE,WAVE4_PVP_SCANNER_SWEEP_ID,createWave4PvpScopedTableV1}
  from './support/wave4-pvp-scoped-table-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {refreshOfficialReleaseRosterDerivedStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {createOfficialSpecialTerrainAgreementV1} from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import {createOfficialTerrainElevationAgreementV1} from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [inputs,setups]=await Promise.all([compileWave4PvpDataCandidate(root),loadWave3HumanMatchSetupsV1(root)]);
const setup=setups.find(row=>row.scale==='Standard');
const candidates=createWave4PvpRosterCandidates({reaverDemo:true,stukovCombatDemo:true,fireWallDemo:true})
  .filter(row=>row.scaleId==='Standard');
const recipes=Object.fromEntries(candidates.map(({sideKey,factionRecordKey,tacticalCardRecordKeys,units})=>[
  sideKey,{factionRecordKey,tacticalCardRecordKeys,
    units:units.map(({upgrades,...unit})=>({...unit,upgradeNames:upgrades.map(upgrade=>upgrade.upgradeName)}))},
]));
const roomId='wave4-v19-pvp-scanner-sweep';
const {context,dataset,snapshot}=inputs;
const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:context,dataset,snapshot,recipes,roomId,
  mapConfiguration:wave3HumanMapConfiguration(setup),deploymentRecordKey:setup.deploymentRecordKey,
  armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
const scope=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_TACTICS_ABILITY_SCOPE});
const declared=structuredClone(scope.state);
delete declared.officialCompetitiveMapRoomFreeze;
const [terrain]=declared.board.terrain;
declared.board.terrain=[terrain];
declared.board.specialTerrainAgreement=createOfficialSpecialTerrainAgreementV1({
  terrainEntries:declared.board.specialTerrainAgreement.terrainEntries.filter(entry=>entry.terrainId===terrain.id),
});
declared.board.terrainElevationAgreement=createOfficialTerrainElevationAgreementV1({supportRelations:[]});
const unit=key=>declared.pieces.find(piece=>piece.officialUnitRecordKey==='army_units:'+key);
const target=unit('zealot'),actor=unit('stukov');
for(const [piece,x] of [[target,16],[actor,29]]){
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  for(const [index,model] of piece.models.entries()){
    Object.assign(model,{isOnField:true,elevation:'ground_level',xInches:x+(index%2)*(model.baseWidthInches+0.05),
      yInches:18+Math.floor(index/2)*(model.baseDepthInches+0.05)});
  }
}
target.statuses.push({statusName:'hidden',source:'declared_prior_status',expiresAt:'cleanup_and_refresh'});
const state=refreshOfficialReleaseRosterDerivedStateV2({context,state:declared});
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-v19-scanner'});
const card=world=>world.cardResources.player2.find(row=>row.officialCardRecordKey==='tactical_cards:infested_command_center');
assert.equal(card(state).readiness,'ready');
assert.equal(state.officialDetectionHiddenLossPolicy.includeBattlefieldDetectionIndicators,true);
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/tactics-v19-scanner-'));
console.log(JSON.stringify({directoryRef:path.relative(root,directory)}));
const bound=await bindWave4TurretRoom({inputs,...scope,state,directory,
  scenario:{...scope.scenario,kind:'wave4_pvp_scanner_sweep_on_declared_board',declaredInitialPositions:true,
    declaredInitialTerrain:true,declaredPriorHidden:true}});
const native=bound.open();
const unwrapped=action=>action.sourceAction?unwrapped(action.sourceAction):action;
let final;
try{
  const seats=await native.create(roomId,bound.authority);
  for(const type of ['resolve_mission_start_of_round','choose_first_actor']){
    const head=await native.store.loadRoom(roomId);
    const candidate=bound.runtime.enumerate(head.envelope.state,{matchBinding:head.envelope.matchBinding}).candidates.find(row=>
      row.actionType===type&&(type!=='choose_first_actor'||unwrapped(row).chosenFirstActorSideKey==='player2'));
    assert.ok(candidate,type);
    await native.commit({roomId,credential:seats[candidate.sideKey],operationKey:type,kind:'finite',
      select:row=>row.action.actionType===type&&(type!=='choose_first_actor'||unwrapped(row.action).chosenFirstActorSideKey==='player2')});
  }
  const before=await native.store.loadRoom(roomId);
  const {state:ready,matchBinding}=before.envelope;
  assert.ok(ready.pieces.find(row=>row.id===target.id).statuses.some(row=>row.statusName==='hidden'));
  const domain=bound.runtime.enumerate(ready,{matchBinding}).parameterDomains.find(row=>row.definitionId===WAVE4_PVP_SCANNER_SWEEP_ID&&row.pieceId===actor.id);
  assert.ok(domain,'WAVE4_V19_SCANNER_DOMAIN_REQUIRED');
  let raw=domain;
  while(raw.sourceDomain)raw=raw.sourceDomain;
  const coordinate={xMilliInches:16000,yMilliInches:18000};
  const {idempotentReplayVerified}=await native.commit({roomId,credential:seats.player2,operationKey:'scanner-sweep',
    select:row=>row.domainId===domain.domainId,parameters:()=>({activeUnitId:actor.id,coordinate,
      paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIdsByChoice.default[0]})});
  assert.equal(idempotentReplayVerified,true);
  final=await native.store.loadRoom(roomId);
}finally{native.close();}
const cold=bound.open({readOnly:true});
try{
  await cold.restoreDependencies(roomId,bound.authority);
  const bundle=await cold.store.loadReplayBundle(roomId);
  const journal=bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  const replay=cold.engine.replay({initialEnvelope:bundle.initialEnvelope,journal});
  assert.equal(replay.ok,true);
  assert.deepEqual(replay.envelope,final.envelope);
  const end=replay.envelope.state;
  const receipt=journal.at(-1);
  assert.equal(receipt.applyingSeatKey,'player2');
  assert.ok(receipt.confirmationProofHash&&receipt.refereeSignature);
  const created=receipt.events.find(event=>event.type==='battlefield_asset_created'&&event.assetKind==='detection_aura');
  const binding=end.officialBattlefieldAssetBindings.find(row=>row.assetId===created?.assetId);
  assert.equal(binding.sourceDefinitionId,WAVE4_PVP_SCANNER_SWEEP_ID);
  assert.equal(binding.sourceInstanceId,card(end).cardInstanceId);
  assert.equal(card(end).readiness,'exhausted');
  assert.ok(!end.pieces.find(row=>row.id===target.id).statuses.some(row=>row.statusName==='hidden'));
  const proof={schema:'starcraft_tmg_wave4_pvp_scanner_native_v1',status:'passed_scoped_native',directoryRef:path.relative(root,directory),
    roomId,abilityScope:WAVE4_TACTICS_ABILITY_SCOPE,definitionId:WAVE4_PVP_SCANNER_SWEEP_ID,declaredPriorHidden:true,
    revision:receipt.postStateRevision,stateHash:final.envelope.stateHash,assetId:created.assetId,bindingHash:binding.bindingHash,
    sourceCardExhausted:true,hiddenRemovedFrom:target.id,readOnlyColdReplay:true,newGameAtoms:0,sourceHeldDefinitions:39,
    fullMatchAdmission:false,trainingTruth:false,modelCalls:0};
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/pvp-added-tactics-scanner-native.public.json'),JSON.stringify(proof,null,2)+'\n');
  console.log(JSON.stringify(proof));
}finally{cold.close();}
