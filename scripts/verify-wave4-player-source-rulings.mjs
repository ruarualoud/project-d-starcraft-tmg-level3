import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { createWave4PvpScopedTableV1, WAVE4_PLAYER_RULINGS_SCOPE } from './support/wave4-pvp-scoped-table-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY } from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { createOfficialAbilityEffectIrCatalogueV1 } from '../packages/source-data/official-ability-effect-ir-v1.mjs';
import { createOfficialAttackProfileCatalogueV3 } from '../packages/source-data/official-attack-profile-catalogue-v1.mjs';
import { WAVE4_ALARAK_BLADES_ID } from '../packages/source-data/wave4-player-source-rulings-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { createOfficialTerrainElevationAgreementV1 } from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputs = await compileWave4PvpDataCandidate(root, {includeBattlefieldAssets:true,includeReviewedBurrow:true,includePlayerRulings:true});
const unit = (id, upgradeNames=[]) => ({ unitInstanceId:id,recordKey:'army_units:'+id,compositionKind:'small',upgradeNames });
const recipes = { player1:{factionRecordKey:'tactical_cards:zerg_swarm',tacticalCardRecordKeys:['tactical_cards:hydralisk_den','tactical_cards:lair','tactical_cards:accelerating_creep'],
  units:[unit('infested_goliath'),unit('infested_siege_tank',['Mode Transformation','Shaped Blast','Smart Shells']),unit('zergling')]},
  player2:{factionRecordKey:'tactical_cards:terran_armed_forces',tacticalCardRecordKeys:['tactical_cards:armory'],units:[unit('marine')]} };
const candidates = Object.entries(recipes).map(([sideKey,recipe])=>({...recipe,sideKey,scaleId:'Standard',mineralBudget:2000,
  units:recipe.units.map(({upgradeNames,...row})=>({...row,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}));
const setup=(await loadWave3HumanMatchSetupsV1(root)).find(row=>row.scale==='Standard');
const roomId='wave4-native-infested-v30';
const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
  roomId,recipes,mapConfiguration:wave3HumanMapConfiguration(setup),deploymentRecordKey:setup.deploymentRecordKey,
  missionRecordKey:'faction_cards:mission_hold_position',armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
const scene=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_PLAYER_RULINGS_SCOPE});
const selection=inputs.artifacts.armyBuilder.catalogueSelection;
assert.deepEqual(selection.excludedRecordKeys,['army_units:alarak','army_units:archon']);
const source=createOfficialAbilityEffectIrCatalogueV1({dataset:inputs.dataset,identityCatalogue:inputs.identities,
  sourcePhasePolicy:scene.state.officialAbilitySourcePhasePolicy,sourceDefinitionIds:[WAVE4_ALARAK_BLADES_ID]});
const blades=source.definitions[0];
assert.equal(blades.phase,'combat');
assert.equal(blades.phaseOrigin,'reviewed_source_correction');
assert.equal(blades.printedPhase,'Cobmbat Phase');
const profiles=createOfficialAttackProfileCatalogueV3({context:inputs.context,recordKeys:['army_units:alarak']});
assert.ok(profiles.profiles.some(row=>row.weaponName==='Bane Blades' && row.phase==='combat'));
const nativeIds=inputs.inventory.definitions.filter(row=>['army_units:infested_goliath','army_units:infested_siege_tank'].includes(row.recordKey)).map(row=>row.definitionId);
assert.equal(nativeIds.length,23);
assert.ok(nativeIds.every(id=>scene.sourceDefinitionIds.includes(id)));
const boundConsumers = {};
for (const entry of inputs.inventory.definitions.filter(row => nativeIds.includes(row.definitionId))) {
  const feature = inputs.dataset.recordsByKey[entry.recordKey].payload.upgrades[entry.sourceRef.index];
  const { officialAttackProfileCatalogue: weapons } = scene.state;
  const bundles = ['officialCharacteristicStatusFamilySourceBundle', 'officialReactionFamilySourceBundle',
    'officialMeleeFamilySourceBundle', 'officialMeleeWeaponSourceBundle'];
  const routes = bundles.filter(key => scene.state[key]?.routes.some(route => route.definitionId === entry.definitionId));
  const arsenal = [...weapons.profiles, ...weapons.templateProfiles].find(profile =>
    profile.recordKey === entry.recordKey && profile.weaponName === feature.name);
  if (arsenal) routes.push(arsenal.profileKey);
  assert.ok(routes.length, 'missing bound consumer for ' + entry.definitionId);
  boundConsumers[entry.definitionId] = routes;
}
const state=structuredClone(scene.state);
Object.assign(state,{phase:'movement',stage:'activation_phases',activeSideKey:'player1',firstPlayerSideKey:'player1',
  phaseFirstActorByRound:{'1:movement':{round:1,phase:'movement',chosenFirstActorSideKey:'player1'}}});
// Isolate payment and weapon continuation at legal, on-field positions.
delete state.officialCompetitiveMapRoomFreeze;
state.board.terrain = state.board.terrain.filter(row => row.footprint?.minXMilliInches > 35000);
state.board.accessPoints = [];
state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries:
  state.board.specialTerrainAgreement.terrainEntries.filter(row => state.board.terrain.some(terrain => terrain.id === row.terrainId)) });
state.board.terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({ supportRelations: [] });
const positions={infested_siege_tank:[12,15],infested_goliath:[12,22],marine:[18,20]};
for(const piece of state.pieces.filter(piece=>positions[piece.id])){
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  const [x,y]=positions[piece.id];
  piece.models.forEach((model,i)=>Object.assign(model,{isOnField:true,elevation:'ground_level',
    xInches:x+i%3*(model.baseWidthInches+0.05),yInches:y+Math.floor(i/3)*(model.baseDepthInches+0.05)}));
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:roomId});
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/native-infested-'));
const bound=await bindWave4TurretRoom({inputs,...scene,state:refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state}),
  directory,roundControl:false});
const payments=[];
let siegeModeState;
const sourceHolds = inputs.sourceAdmission;
assert.equal(sourceHolds.resolvedDefinitionIds.length,24);
assert.equal(sourceHolds.heldDefinitionIds.length,15);
assert.ok(sourceHolds.heldDefinitionIds.every(id=>id.startsWith('unit:archon/')));
for(const [actor,name] of [['infested_siege_tank','mode-transformation'],['infested_goliath','target-lock']]){
  const native=bound.open(), id=roomId+'-'+actor;
  try {
    const seats=await native.create(id,bound.authority), head=await native.store.loadRoom(id);
    const menu=bound.runtime.enumerate(head.envelope.state,{matchBinding:head.envelope.matchBinding});
    const domain=menu.parameterDomains.find(row=>row.definitionId==='unit:'+actor+'/'+name+'-movement-phase@1');
    assert.ok(domain,'missing '+actor+' '+menu.parameterDomains.filter(d=>d.pieceId===actor).map(d=>d.definitionId));
    const cost=domain.constraints.resourceCostsByChoice.default;
    assert.equal(cost.resourceType,'BM');assert.equal(cost.effectiveResourceCost,1);
    const parameters=Object.fromEntries(domain.parameterSchema.required.map(key=>{
      const property=domain.parameterSchema.properties?.[key]||domain.parameterSchema[key];
      return [key,property.const??property.enum[0]];
    }));
    await native.commit({roomId:id,credential:seats.player1,operationKey:name,select:row=>row.domainId===domain.domainId,parameters:()=>parameters});
    const final=await native.store.loadRoom(id);
    assert.ok(parameters.paymentCardInstanceIds.length);
    const paidCards=final.envelope.state.cardResources.player1;
    assert.ok(parameters.paymentCardInstanceIds.every(id=>paidCards.some(card=>card.cardInstanceId===id && card.readiness==='exhausted')));
    const receipt=final.envelope.state.log.flatMap(row=>row.events || []).find(row=>row.type==='ability_resource_paid');
    assert.equal(receipt.resourceType,'BM');
    assert.equal(receipt.resourceCost,1);
    if(actor==='infested_siege_tank') siegeModeState=structuredClone(final.envelope.state);
    payments.push({actor,definitionId:domain.definitionId,resource:cost.resourceType,amount:cost.effectiveResourceCost,stateHash:final.envelope.stateHash});
  } finally {native.close();}
}
// Begin at the next Assault decision with the tank's paid, signed SIEGE MODE retained.
delete siegeModeState.selectedRosterActivationWindow;
Object.assign(siegeModeState,{phase:'assault',activeSideKey:'player1',firstPlayerSideKey:'player1',
  phaseFirstActorByRound:{'1:assault':{round:1,phase:'assault',chosenFirstActorSideKey:'player1'}}});
const siegeBound=await bindWave4TurretRoom({inputs,...scene,state:siegeModeState,directory:path.join(directory,'siege'),roundControl:false});
const siege=siegeBound.open(), siegeRoom=roomId+'-shock-cannon';
let shockCannon;
try {
  const seats=await siege.create(siegeRoom,siegeBound.authority);
  for(let step=0;step<16;step++){
    const head=await siege.store.loadRoom(siegeRoom),world=head.envelope.state;
    const events=world.log.flatMap(row=>row.events||[]);
    if(events.some(row=>row.type==='ranged_weapon_completed'&&row.pieceId==='infested_siege_tank')){
      const attacks=events.filter(row=>row.type==='ranged_attack'&&row.weaponName==='Shock Cannon');
      const batches=attacks.map(({targetId,templateBatch,stages})=>{
        const covered=templateBatch.affectedModelIds.length;
        assert.equal(stages.hit.dice,covered+(templateBatch.mainTarget?4:0));
        assert.deepEqual(stages.effects.surgeResults,templateBatch.mainTarget?[covered]:[]);
        return {targetId,mainTarget:templateBatch.mainTarget,covered,dice:stages.hit.dice,surge:stages.effects.surgeResults};
      });
      assert.ok(batches.some(row=>row.mainTarget));
      const smartShells = world.log.find(entry => entry.events?.some(event => event.type === 'reaction_ability_resolved'
        && event.sourceInstanceId === 'infested_siege_tank' && event.definitionId.startsWith('unit:infested_siege_tank/smart-shells-')));
      const paid = smartShells?.events.find(event => event.type === 'reaction_resource_paid');
      assert.ok(paid && paid.resourceType === 'BM' && paid.resourceCost === 0);
      shockCannon={stateHash:head.envelope.stateHash,signedActions:head.stateRevision,smartShellsResource:paid.resourceType,smartShellsCost:paid.resourceCost,batches};
      break;
    }
    const menu=siegeBound.runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
    const declaration=menu.parameterDomains.find(d=>d.actionType==='declare_ranged_attack'&&d.pieceId==='infested_siege_tank');
    const blast=menu.parameterDomains.find(d=>d.actionType==='blast_template_attack'&&d.pieceId==='infested_siege_tank');
    const domain=declaration||blast||menu.parameterDomains[0],item=domain||menu.candidates[0];
    assert.ok(item,'missing Shock Cannon successor');
    let parameters;
    if(declaration){
      let raw=declaration;while(raw.sourceDomain)raw=raw.sourceDomain;
      const choice=raw.constraints.choices.find(c=>c.reactionAbilityName==='Smart Shells');
      assert.ok(choice);
      parameters={reactionAbilityName:choice.reactionAbilityName,...(raw.parameterSchema.paymentCardInstanceIds?{paymentCardInstanceIds:[]}:{})};
    }else if(blast){
      let raw=blast;while(raw.sourceDomain)raw=raw.sourceDomain;
      const target=raw.constraints.targets.find(row=>row.unitId==='marine');
      assert.ok(target);
      parameters={primaryTargetUnitId:target.unitId,primaryTargetModelId:target.modelId,batchOrderUnitIds:target.defaultBatchOrderUnitIds};
    }else if(domain) parameters=timingParameters(domain);
    await siege.commit({roomId:siegeRoom,credential:seats[item.sideKey],operationKey:'shot-'+step,
      ...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters}
        :{kind:'finite',select:row=>row.action.actionType===item.actionType})});
  }
  assert.ok(shockCannon,'Shock Cannon did not complete');
} finally {siege.close();}
const report={abilityScope:WAVE4_PLAYER_RULINGS_SCOPE,releaseId:inputs.context.manifest.releaseId,selectedRecords:selection.selectedRecordKeys.length,
  remainingSourceHolds:sourceHolds.heldDefinitionIds.length,resolvedSourceDefinitions:sourceHolds.resolvedDefinitionIds.length,nativeUnitDefinitionCount:nativeIds.length,newAtoms:0,boundConsumers,alarak:{definitionId:blades.definitionId,sourceFeatureHash:blades.sourceFeatureHash,printedPhase:blades.printedPhase,phase:blades.phase,phaseOrigin:blades.phaseOrigin},
  payments,shockCannon,fullMatch:false,productionReady:false};
await atomicWrite(path.join(root,'docs/development/wave4/evidence/player-source-rulings.public.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
