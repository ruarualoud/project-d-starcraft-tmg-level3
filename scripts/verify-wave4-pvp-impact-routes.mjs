import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4V31FrozenReleaseV1} from './support/wave4-v31-frozen-release-v1.mjs';
import {createWave4PvpScopedTableV1, selectWave4PvpImpactDefinitions, WAVE4_ALARAK_SCOPE}
  from './support/wave4-pvp-scoped-table-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration}
  from '../packages/product-composition/wave3-human-match-v1.mjs';
import {OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY, prepareOfficialStandardEngineeringOpeningV1}
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialSpecialTerrainAgreementV1}
  from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import {createOfficialTerrainElevationAgreementV1}
  from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {describeNativeActionFormV1, compileNativeActionFormValuesV1}
  from '../packages/client-domain/native-action-form-v1.mjs';
import {createOfficialAbilityEffectIrCatalogueV1} from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import {createOfficialMeleeFamilySourceBundleV2} from '../packages/product-composition/official-melee-family-adapter-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4V31FrozenReleaseV1(root);
const {context,dataset,snapshot}=inputs;
const recordKeys=context.resources.armyBuilder.catalogueSelection.selectedRecordKeys;
const all=selectWave4PvpImpactDefinitions({inputs,opening:{pieces:[
  ...recordKeys.filter(key=>key.startsWith('army_units:')),'army_units:archon',
].map(officialUnitRecordKey=>({officialUnitRecordKey}))},candidates:[{
  tacticalCardRecordKeys:recordKeys.filter(key=>key.startsWith('tactical_cards:')),
}]});
const printedCharges=recordKeys.filter(key=>dataset.recordsByKey[key].payload.upgrades?.some(feature=>
  feature.name==='Devastating Charge'));
const boundCharges=all.meleeModifierDefinitionIds.filter(id=>id.includes('/devastating-charge-'));
assert.equal(boundCharges.length,27);
assert.deepEqual(boundCharges.map(id=>'army_units:'+id.split('/')[0].slice(5)).sort(),printedCharges.sort());
assert.ok(all.meleeModifierDefinitionIds.includes('unit:zealot/my-life-for-aiur-any-phase@1'));
for(const id of ['unit:bile_launcher/biological-structure-any-phase@1','unit:zagara/broodmother-movement-phase@1',
  'unit:raptor__zergling_/adrenal-overload-assault-phase@1',
  'unit:kerrigan_swarm_raptor__zergling_/adrenal-overload-assault-phase@1','card:evolution_chamber/extended-claws-any@1'])
  assert.ok(all.characteristicDefinitionIds.includes(id),id);
assert.ok(all.battlefieldModifierDefinitionIds.includes('card:malignant_creep/malevolent-matriarch-any@1'));
const roach={officialUnitRecordKey:'army_units:roach'};
const withoutMorph=selectWave4PvpImpactDefinitions({inputs,opening:{pieces:[roach]},candidates:[]});
const withMorph=selectWave4PvpImpactDefinitions({inputs,opening:{pieces:[roach]},candidates:[],cocoon:true});
assert.equal(withoutMorph.meleeModifierDefinitionIds.length,1);
assert.ok(withMorph.meleeModifierDefinitionIds.includes('unit:ravager/devastating-charge-assault-phase@1'));

const setup=(await loadWave3HumanMatchSetupsV1(root)).find(row=>row.scale==='Standard');
const unit=(unitInstanceId,id)=>({unitInstanceId,recordKey:'army_units:'+id,compositionKind:'small',upgradeNames:[]});
const recipes={
  player1:{factionRecordKey:'tactical_cards:terran_armed_forces',
    tacticalCardRecordKeys:['tactical_cards:armory','tactical_cards:barracks__reactor_'],units:[unit('goliath','goliath')]},
  player2:{factionRecordKey:'tactical_cards:tal_darim',
    tacticalCardRecordKeys:['tactical_cards:forge','tactical_cards:templar_archives','tactical_cards:gateway'],
    units:[unit('zealot','zealot')]},
};
const roomId='wave4-pvp-impact-check';
const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:context,dataset,snapshot,recipes,roomId,
  mapConfiguration:wave3HumanMapConfiguration(setup),deploymentRecordKey:setup.deploymentRecordKey,
  missionRecordKey:'faction_cards:mission_hold_position',armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
const candidates=Object.entries(recipes).map(([sideKey,recipe])=>({...recipe,sideKey,scaleId:'Standard',
  mineralBudget:2000,units:recipe.units.map(({upgradeNames,...row})=>({...row,upgrades:[]}))}));
const base={inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE,playerRepairs:true};
const previous=createWave4PvpScopedTableV1(base);
const scene=createWave4PvpScopedTableV1({...base,rosterImpactRoutes:true});
const goliathCharge='unit:goliath/devastating-charge-assault-phase@1';
assert.equal(previous.sourceDefinitionIds.includes(goliathCharge),false);
assert.ok(scene.sourceDefinitionIds.includes(goliathCharge));
const nativeRoutes=scene.state.officialMeleeFamilySourceBundle.routes;
assert.equal(nativeRoutes.find(row=>row.definitionId===goliathCharge).impactDicePerEligibleModel,4);
assert.ok(scene.state.officialTerranChargeImpactPolicy&&scene.state.officialImpactAllocationPolicy);
assert.equal(scene.state.officialChargeImpactEffectOwnersV1,true);
assert.equal(previous.state.officialChargeImpactEffectOwnersV1,undefined);
const allModifiers=createOfficialMeleeFamilySourceBundleV2({
  catalogue:createOfficialAbilityEffectIrCatalogueV1({dataset,identityCatalogue:context.resources.abilityIdentities,
    sourceDefinitionIds:all.meleeModifierDefinitionIds}),
  definitionIds:all.meleeModifierDefinitionIds,
  attackProfileCatalogueV2:scene.state.officialAttackProfileCatalogueV2,
});
assert.equal(allModifiers.routeCount,28);

// Read actual native menu and preview in the scoped human runtime at a declared assault position.
const state=scene.state;
Object.assign(state,{phase:'assault',stage:'activation_phases',activeSideKey:'player1',firstPlayerSideKey:'player1',
  phaseFirstActorByRound:{'1:assault':{round:1,phase:'assault',markerHolderSideKey:'player1',chosenFirstActorSideKey:'player1'}}});
delete state.officialCompetitiveMapRoomFreeze;
state.board.terrain=state.board.terrain.filter(row=>row.footprint?.minXMilliInches>35000);
state.board.accessPoints=[];
state.board.specialTerrainAgreement=createOfficialSpecialTerrainAgreementV1({
  terrainEntries:state.board.specialTerrainAgreement.terrainEntries.filter(row=>
    state.board.terrain.some(terrain=>terrain.id===row.terrainId)),
});
state.board.terrainElevationAgreement=createOfficialTerrainElevationAgreementV1({supportRelations:[]});
for(const piece of state.pieces){
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  const x=piece.id==='goliath'?8:13;
  piece.models.forEach((model,index)=>Object.assign(model,{isOnField:true,elevation:'ground_level',
    xInches:x+(index===1?1:index===2?0.5:0)*(model.baseWidthInches+0.05),
    yInches:10+(index===2?0.866:0)*(model.baseDepthInches+0.05)}));
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:roomId});
const artifactRoot=process.env.PROJECT_D_WAVE4_IMPACT_VERIFY_DIR??path.join(root,'build/wave4-web');
await fs.mkdir(artifactRoot,{recursive:true});
const directory=await fs.mkdtemp(path.join(artifactRoot,'impact-check-'));
const bound=await bindWave4TurretRoom({inputs,...scene,directory,
  humanConfirmed:true,humanParameterConstraints:true,writeArtifacts:false});
const menu=(world,matchBinding)=>bound.runtime.enumerate(world,{sideKey:'player1',matchBinding}).parameterDomains;
const actor=state.pieces.find(piece=>piece.id==='goliath').models[0];
const target=state.pieces.find(piece=>piece.id==='zealot').models[0];
const declaration={leadingModelId:actor.id,targets:[{unitId:'zealot',modelId:target.id}]};
const native=bound.open();
try{
  const seats=await native.create(roomId,bound.authority);
  const load=()=>native.store.loadRoom(roomId);
  const actions=head=>menu(head.envelope.state,head.envelope.matchBinding);
  const commit=(domain,operationKey,parameters)=>native.commit({roomId,credential:seats.player1,
    operationKey,select:row=>row.domainId===domain.domainId,parameters:()=>parameters});
  const ready=await load();
  const charge=actions(ready).find(row=>row.actionType==='charge'&&row.pieceId==='goliath');
  assert.ok(charge,'ordinary Goliath charge missing from action menu');
  const form=describeNativeActionFormV1(charge,{modelIds:[actor.id,target.id],wave4Pvp:true});
  assert.ok(form.supported);
  assert.deepEqual(compileNativeActionFormValuesV1(form,declaration).parameters,declaration);
  await commit(charge,'declare-charge',declaration);
  const rolled=await load();
  const resolve=actions(rolled).find(row=>row.actionType==='resolve_charge');
  assert.ok(resolve,'charge settlement menu missing');
  const contactX=Math.round((target.xInches-(actor.baseWidthInches+target.baseWidthInches)/2)*1000);
  const contactY=Math.round(target.yInches*1000);
  let placement;
  const errors=[];
  for(const offset of [0,1,-1,2,-2]){
    const proposal={outcome:'success',path:[{xMilliInches:contactX+offset,
      yMilliInches:contactY,elevation:'ground',supportTerrainIds:[]}],placements:[]};
    try{
      bound.runtime.instantiate(rolled.envelope.state,resolve,proposal);
      placement=proposal;
      break;
    }catch(error){errors.push(error.message);}
  }
  assert.ok(placement,errors.join(', '));
  await commit(resolve,'resolve-charge',placement);
  const charged=await load();
  assert.equal(charged.envelope.state.pendingAction?.impactDice,4);
  const impact=actions(charged).find(row=>row.actionType==='resolve_impact');
  assert.ok(impact,'Goliath IMPACT allocation missing from action menu');
  const allocations=[{modelId:actor.id,targetUnitId:'zealot',dice:4}];
  const impactForm=describeNativeActionFormV1(impact,{modelIds:[actor.id,target.id],wave4Pvp:true});
  assert.ok(impactForm.supported);
  const impactProposal=compileNativeActionFormValuesV1(impactForm,{allocations});
  assert.equal(impactProposal.complete,true,JSON.stringify(impactProposal));
  await commit(impact,'allocate-impact',impactProposal.parameters);
  assert.equal((await load()).stateRevision,ready.stateRevision+3);
}finally{native.close();}
console.log(JSON.stringify({admittedUnitImpactRoutes:boundCharges.length,reactorRoute:true,
  goliathSignedActions:3,goliathImpactDice:4,morphRoute:true,previousBindingPreserved:true}));
