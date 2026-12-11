import {selectOfficialPvpAreaAbilitiesV1} from '../../packages/product-composition/official-pvp-area-abilities-v1.mjs';
import {selectOfficialPvpRosterSupportV1} from '../../packages/product-composition/official-pvp-roster-support-v1.mjs';
import {bindWave4PvpRosterLifecycleV2} from './wave4-pvp-roster-lifecycle-v2.mjs';
import {selectWave4PvpRosterSourcesV1} from './wave4-pvp-roster-sources-v1.mjs';
import assert from 'node:assert/strict';
import { WAVE4_NATIVE_INFESTED_RECORDS } from '../../packages/source-data/wave4-player-source-rulings-v1.mjs';
import {prepareOfficialCurrentProductFirstRoundV1} from '../../packages/product-composition/official-first-round-setup-v1.mjs';
import {createOfficialReleaseRosterStateV2} from '../../packages/product-composition/official-release-roster-state-v2.mjs';
import {OFFICIAL_DEFILER_SIDEARM_DEFINITION_IDS} from '../../packages/product-composition/official-melee-sidearm-sequence-v1.mjs';
import {OFFICIAL_TAL_DARIM_PYLON_OVERWATCH_ID,OFFICIAL_TAL_DARIM_PYLON_WEAPON_ID} from '../../packages/rule-atoms/official-overwatch-attack-policy-v1.mjs';
import {OFFICIAL_PHYSICAL_GAP_TRANSIT_POLICY_V13} from '../../packages/rule-atoms/official-movement-clearance-contract-v13.mjs';
import {OFFICIAL_HIGH_GROUND_FINAL_PLACEMENT_POLICY_V13} from '../../packages/rule-atoms/official-high-ground-final-placement-policy-v13.mjs';
import {OFFICIAL_EXPLICIT_PHASE_PASS_HANDOFF_V1} from '../../packages/rule-atoms/official-phase-activation-availability-v1.mjs';
import {OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13} from '../../packages/rule-atoms/official-template-batch-order-policy-v13.mjs';
import {OFFICIAL_BEFORE_CASUALTY_BATCH_POLICY_V1,OFFICIAL_BEFORE_CASUALTY_FIRE_WALL_POLICY_V1,OFFICIAL_BEFORE_CASUALTY_COMBINED_POLICY_V1}
  from '../../packages/rule-atoms/official-before-casualty-batch-v1.mjs';
import {OFFICIAL_FAQ_REACTION_POLICY_V13} from '../../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import {OFFICIAL_HOSTILE_INCUBATION_DEFINITION_ID,OFFICIAL_PROXY_PYLON_DEFINITION_ID}
  from '../../packages/rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import {OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS,OFFICIAL_FIREBAT_STIMPACK_ID,OFFICIAL_INCINERATOR_GAUNTLETS_ID}
  from '../../packages/source-data/official-firebat-source-v1.mjs';
import {OFFICIAL_REAVER_MICROFACTORY_DEFINITION_ID,OFFICIAL_REAVER_SUMMON_IDS}
  from '../../packages/source-data/official-reaver-summon-source-v1.mjs';
import {OFFICIAL_REAVER_SHUTTLE_DEFINITION_ID,OFFICIAL_TAL_DARIM_PYLON_WARP_CONDUIT_DEFINITION_ID,OFFICIAL_SENTRY_FORCE_FIELD_DEFINITIONS} from '../../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';
import {OFFICIAL_REAVER_SIEGE_TRIANGULATION_DEFINITION_ID} from '../../packages/product-composition/official-relocation-family-adapter-v1.mjs';
import {OFFICIAL_SCARAB_TIMED_LIFE_DEFINITION_IDS} from '../../packages/source-data/official-holo-round-end-source-v1.mjs';
import {OFFICIAL_ADMIRAL_ACTIVATION_EXCHANGE_ID} from '../../packages/source-data/official-stukov-infestation-source-v1.mjs';
import {OFFICIAL_CORRODE_ARMOUR_ID} from '../../packages/source-data/official-corrode-armour-source-v1.mjs';
import {createOfficialMissionSupplyProfileV2} from '../../packages/source-data/official-mission-supply-profile-v2.mjs';
import {OFFICIAL_BLOODSHARD_BLINK_ID,OFFICIAL_SEEK_BLOODSHED_ID,OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY,
  OFFICIAL_SLAYER_CERTIFIED_DIRECTIONS_POLICY,OFFICIAL_SLAYER_TERRAIN_DIRECTIONS_POLICY,OFFICIAL_SLAYER_FORMATION_TERRAIN_POLICY,
  OFFICIAL_SLAYER_COMPOUND_TERRAIN_POLICY,OFFICIAL_SLAYER_MEASURED_DIRECTIONS_POLICY,OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY}
  from '../../packages/product-composition/official-slayer-bloodshard-v1.mjs';
import {resolveOfficialSelectedRosterDeployStartV1} from '../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {wave3EntryPlacement} from './wave3-two-scale-entries.mjs';
import {OFFICIAL_TERRAN_CHARGE_ID} from '../../packages/source-data/official-terran-charge-source-v1.mjs';
import {OFFICIAL_BRUTAL_INSTINCT_ID,OFFICIAL_PARASITIC_BIO_TOXINS_ID}
  from '../../packages/product-composition/official-added-card-reaction-facts-v1.mjs';
import {getOfficialReleaseBattlefieldAssetComponentProfileV2}
  from '../../packages/source-data/official-battlefield-asset-component-profile-v1.mjs';
import {OFFICIAL_COCOON_MORPH_DEFINITION_ID,OFFICIAL_COCOON_RESPAWN_DEFINITION_ID}
  from '../../packages/source-data/official-respawn-morph-data-bundle-v1.mjs';
import {OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID} from '../../packages/source-data/official-summon-data-bundle-v1.mjs';
import {OFFICIAL_ARTANIS_PHASE_PRISM_DEFINITION_ID,OFFICIAL_PHASE_PRISM_PLACEMENT_POLICY_V1}
  from '../../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';

export const WAVE4_VERIFIED_ABILITY_SCOPE='scoped_native_abilities_v2';
export const WAVE4_DIRECTED_ABILITY_SCOPE='scoped_native_abilities_v3';
export const WAVE4_CERTIFIED_ABILITY_SCOPE='scoped_native_abilities_v4';
export const WAVE4_TERRAIN_ABILITY_SCOPE='scoped_native_abilities_v5';
export const WAVE4_FORMATION_TERRAIN_ABILITY_SCOPE='scoped_native_abilities_v6';
export const WAVE4_COMPOUND_TERRAIN_ABILITY_SCOPE='scoped_native_abilities_v7';
export const WAVE4_FIREBAT_ABILITY_SCOPE='scoped_native_abilities_v8';
export const WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE='scoped_native_abilities_v9';
export const WAVE4_SIEGE_DETONATION_ABILITY_SCOPE='scoped_native_abilities_v10';
export const WAVE4_INFESTED_TURRET_ABILITY_SCOPE='scoped_native_abilities_v11';
export const WAVE4_STUKOV_COMBAT_ABILITY_SCOPE='scoped_native_abilities_v12';
export const WAVE4_FIRE_WALL_ABILITY_SCOPE='scoped_native_abilities_v13';
export const WAVE4_REAVER_ABILITY_SCOPE='scoped_native_abilities_v14';
export const WAVE4_ROSTER_ABILITY_SCOPE='scoped_native_abilities_v15';
export const WAVE4_PYLON_ABILITY_SCOPE='scoped_native_abilities_v16';
export const WAVE4_RESERVE_AURA_ABILITY_SCOPE='scoped_native_abilities_v17';
export const WAVE4_TIMING_ABILITY_SCOPE='scoped_native_abilities_v18';
export const WAVE4_TACTICS_ABILITY_SCOPE='scoped_native_abilities_v19';
export const WAVE4_CREEP_ABILITY_SCOPE='scoped_native_abilities_v20';
export const WAVE4_COCOON_ABILITY_SCOPE='scoped_native_abilities_v21';
export const WAVE4_ROACHLING_ABILITY_SCOPE='scoped_native_abilities_v22';
export const WAVE4_SLAYER_ELEVATED_ABILITY_SCOPE='scoped_native_abilities_v23';
export const WAVE4_PHASE_PASS_ABILITY_SCOPE='scoped_native_abilities_v24';
export const WAVE4_PHASE_PRISM_ABILITY_SCOPE='scoped_native_abilities_v25';
export const WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE='scoped_native_abilities_v26';
export const WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE='scoped_native_abilities_v27';
export const WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE='scoped_native_abilities_v28';
export const WAVE4_COMBINED_ABILITY_SCOPE='scoped_native_abilities_v29';
export const WAVE4_PLAYER_RULINGS_SCOPE='scoped_native_abilities_v30';
export const WAVE4_ALARAK_SCOPE='scoped_native_abilities_v31';
const playerRulings=scope=>scope===WAVE4_PLAYER_RULINGS_SCOPE||scope===WAVE4_ALARAK_SCOPE;
const combinedAbilities=scope=>scope===WAVE4_COMBINED_ABILITY_SCOPE||playerRulings(scope);
export const hasWave4TokenRoundEndScope=scope=>scope===WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE
  ||scope===WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE||scope===WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE||combinedAbilities(scope);
const hasWave4PhasePrismScope=scope=>scope===WAVE4_PHASE_PRISM_ABILITY_SCOPE||hasWave4TokenRoundEndScope(scope);
export const hasWave4PhasePassScope=scope=>scope===WAVE4_PHASE_PASS_ABILITY_SCOPE||hasWave4PhasePrismScope(scope);
export const hasWave4SlayerElevatedScope=scope=>scope===WAVE4_SLAYER_ELEVATED_ABILITY_SCOPE||hasWave4PhasePassScope(scope);
export const hasWave4RoachlingScope=scope=>scope===WAVE4_ROACHLING_ABILITY_SCOPE||hasWave4SlayerElevatedScope(scope);
export const hasWave4CocoonScope=scope=>scope===WAVE4_COCOON_ABILITY_SCOPE||hasWave4RoachlingScope(scope);
export const hasWave4CreepScope=scope=>scope===WAVE4_CREEP_ABILITY_SCOPE||hasWave4CocoonScope(scope);
export const hasWave4TacticsScope=scope=>scope===WAVE4_TACTICS_ABILITY_SCOPE||hasWave4CreepScope(scope);
export const hasWave4TimingScope=scope=>scope===WAVE4_TIMING_ABILITY_SCOPE||hasWave4TacticsScope(scope);
export const hasWave4ReserveAuraScope=scope=>scope===WAVE4_RESERVE_AURA_ABILITY_SCOPE||hasWave4TimingScope(scope);
export const hasWave4PylonAbilityScope=scope=>scope===WAVE4_PYLON_ABILITY_SCOPE||hasWave4ReserveAuraScope(scope);
export const hasWave4RosterAbilityScope=scope=>scope===WAVE4_ROSTER_ABILITY_SCOPE||hasWave4PylonAbilityScope(scope);
export const hasWave4ReaverScope=scope=>scope===WAVE4_REAVER_ABILITY_SCOPE||hasWave4RosterAbilityScope(scope);
export const hasWave4FireWallScope=scope=>scope===WAVE4_FIRE_WALL_ABILITY_SCOPE||hasWave4ReaverScope(scope);
export const hasWave4StukovCombatScope=scope=>scope===WAVE4_STUKOV_COMBAT_ABILITY_SCOPE||hasWave4FireWallScope(scope);
export const hasWave4InfestedTurretScope=scope=>scope===WAVE4_INFESTED_TURRET_ABILITY_SCOPE||hasWave4StukovCombatScope(scope);
export const hasWave4SiegeDetonationScope=scope=>scope===WAVE4_SIEGE_DETONATION_ABILITY_SCOPE||hasWave4InfestedTurretScope(scope);
export const hasWave4SiegeTemplateScope=scope=>scope===WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE||hasWave4SiegeDetonationScope(scope);
export const hasWave4DirectedAbilityScope=scope=>[
  WAVE4_DIRECTED_ABILITY_SCOPE,WAVE4_CERTIFIED_ABILITY_SCOPE,WAVE4_TERRAIN_ABILITY_SCOPE,
  WAVE4_FORMATION_TERRAIN_ABILITY_SCOPE,WAVE4_COMPOUND_TERRAIN_ABILITY_SCOPE,WAVE4_FIREBAT_ABILITY_SCOPE,
  WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE,WAVE4_SIEGE_DETONATION_ABILITY_SCOPE,WAVE4_INFESTED_TURRET_ABILITY_SCOPE,
  WAVE4_STUKOV_COMBAT_ABILITY_SCOPE,WAVE4_FIRE_WALL_ABILITY_SCOPE,WAVE4_REAVER_ABILITY_SCOPE,WAVE4_ROSTER_ABILITY_SCOPE,WAVE4_PYLON_ABILITY_SCOPE,
  WAVE4_RESERVE_AURA_ABILITY_SCOPE,WAVE4_TIMING_ABILITY_SCOPE,WAVE4_TACTICS_ABILITY_SCOPE,WAVE4_CREEP_ABILITY_SCOPE,
  WAVE4_COCOON_ABILITY_SCOPE,WAVE4_ROACHLING_ABILITY_SCOPE,WAVE4_SLAYER_ELEVATED_ABILITY_SCOPE,WAVE4_PHASE_PASS_ABILITY_SCOPE,
  WAVE4_PHASE_PRISM_ABILITY_SCOPE,WAVE4_TOKEN_ROUND_END_ABILITY_SCOPE,WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE,
  WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE,WAVE4_COMBINED_ABILITY_SCOPE,WAVE4_PLAYER_RULINGS_SCOPE,WAVE4_ALARAK_SCOPE,
].includes(scope);
export const WAVE4_PVP_COCOON_DEFINITION_IDS=Object.freeze([
  OFFICIAL_COCOON_MORPH_DEFINITION_ID,OFFICIAL_COCOON_RESPAWN_DEFINITION_ID,
]);
export const WAVE4_PVP_CREEP_PLACEMENT_IDS=Object.freeze([
  ...['hatchery','lair','hive'].map(card=>'card:'+card+'/creep-spread-any@1'),
  'card:overlord/excrete-creep-any@1',
]);
export const WAVE4_PVP_STUKOV_CREEP_IDS=Object.freeze(
  ['healing_pathogen','weighted_pustule','hungering_infestation'].map(card=>'card:'+card+'/stukov-s-creep-any@1'));
export const WAVE4_PVP_SCANNER_SWEEP_ID='card:infested_command_center/scanner-sweep-any@1';
export const WAVE4_PVP_ADDED_TACTICS=Object.freeze({
  characteristicDefinitionIds: ['card:robotics_support_bay/master-of-robotics-any@1'],
  relocationDefinitionIds: ['card:barracks__reactor_/go-go-go-any@1','card:infested_barracks/for-the-swarm-any@1'],
  battlefieldModifierDefinitionIds: ['card:hive/creep-spread-any@1',WAVE4_PVP_SCANNER_SWEEP_ID],
  reactionDefinitionIds: [OFFICIAL_BRUTAL_INSTINCT_ID,OFFICIAL_PARASITIC_BIO_TOXINS_ID,OFFICIAL_TERRAN_CHARGE_ID],
});
const tacticBundleByRole={
  characteristicDefinitionIds:'officialCharacteristicStatusFamilySourceBundle',
  relocationDefinitionIds:'officialRelocationFamilySourceBundle',
  battlefieldModifierDefinitionIds:'officialBattlefieldAssetFamilySourceBundle',
  reactionDefinitionIds:'officialReactionFamilySourceBundle',
};
export function readWave4PvpBoundTactics(state){
  return Object.entries(WAVE4_PVP_ADDED_TACTICS).flatMap(([role,ids])=>
    ids.filter(id=>state[tacticBundleByRole[role]]?.definitionIds.includes(id)));
}

export const WAVE4_PVP_REAVER_DEFINITIONS=Object.freeze({
  microfactory:OFFICIAL_REAVER_MICROFACTORY_DEFINITION_ID,
  shuttle:OFFICIAL_REAVER_SHUTTLE_DEFINITION_ID,
  triangulation:OFFICIAL_REAVER_SIEGE_TRIANGULATION_DEFINITION_ID,
  melee:'unit:reaver/crawl-over-combat-phase@1',
  nimble:Object.freeze(['scarab','solarite_scarab','phasing_scarab'].map(unit=>'unit:'+unit+'/nimble-any-phase@1')),
});
export const WAVE4_TOKEN_ROUND_END_DEFINITIONS=Object.freeze({
  adept:'unit:adept/psionic-transfer-movement-phase@1',
  watchers:'unit:nerazim_watchers__adept_/psionic-transfer-movement-phase@1',
  farsight:'unit:nerazim_watchers__adept_/nerazim-farsight-any-phase@1',
  ravager:'unit:ravager/deep-tunnel-movement-phase@1',
  ravagerSquadron:'unit:ravager/squadron-any-phase@1',
});
export const WAVE4_PVP_TURRET_DEFINITIONS=Object.freeze({
  set:OFFICIAL_HOSTILE_INCUBATION_DEFINITION_ID,
  detection:'unit:infested_missile_turret/detection-any-phase@1',
  creep:'unit:infested_missile_turret/source-of-creep-any-phase@1',
  structure:'unit:infested_missile_turret/structure-any-phase@1',
  weapon:'unit:infested_missile_turret/firefly-missiles-assault-phase@1',
  infestation:'unit:infested_missile_turret/infestation-any-phase@1',
  overwatch:'unit:infested_missile_turret/ocular-overwatch-assault-phase@1',
});
const infantryUnits=['infested_marine','infested_trooper'];
const infantryIds=name=>infantryUnits.map(unit=>'unit:'+unit+'/'+name+'@1');
const restorationId='unit:medic/restoration-any-phase@1';
const wildMutation='unit:infested_marine/wild-mutation-combat-phase@1';
export const WAVE4_PVP_STUKOV_DEFINITIONS=Object.freeze({
  characteristics:[
    'unit:stukov/commander-any-phase@1','unit:stukov/plague-warden-any-phase@1',
    OFFICIAL_ADMIRAL_ACTIVATION_EXCHANGE_ID,'unit:stukov/spread-infestation-movement-phase@1',
    'unit:infested_trooper/spread-infestation-any-phase@1','unit:stukov/bio-kill-switch-assault-phase@1',
    ...infantryIds('live-for-the-swarm-any-phase'),...infantryIds('plagued-munitions-assault-phase'),
  ],
  reactions:[OFFICIAL_CORRODE_ARMOUR_ID,restorationId],
  relocation:infantryIds('burrow-ambush-movement-phase'),
  ranged:['unit:stukov/corrosive-blast-assault-phase@1',...infantryIds('infested-c-14-rifle-assault-phase'),
    'unit:infested_marine/infested-missile-launcher-acid-blast-assault-phase@1',
    'unit:infested_marine/infested-missile-launcher-scourgeshot-assault-phase@1'],
  melee:['unit:stukov/infested-arm-combat-phase@1','unit:infested_marine/strike-combat-phase@1',
    wildMutation,'unit:infested_trooper/bayonet-combat-phase@1'],
  charge:['unit:stukov/devastating-charge-assault-phase@1',...infantryIds('devastating-charge-assault-phase')],
});
const siegeDefinitionIds=['large-any-phase','heavy-plating-any-phase','mode-transformation-movement-phase',
  'coordinated-strike-movement-phase','indomitable-assault-phase','point-blank-assault-phase',
  'aftershock-rounds-assault-phase'].map(name=>'unit:siege_tank/'+name+'@1');
const siegeReactionIds=['shaped-blast','smart-shells'].map(name=>'unit:siege_tank/'+name+'-assault-phase@1');
const siegeWeaponIds=['twin-cannon','shock-cannon'].map(name=>'unit:siege_tank/'+name+'-assault-phase@1');
const scarabTriggerIds=['scarab','solarite_scarab','phasing_scarab'].flatMap(name=>
  ['proximity-detonation','explosive-charge'].map(trigger=>'unit:'+name+'/'+trigger+'-assault-phase@1'));
export const WAVE4_PVP_TAL_DARIM_DEFINITIONS=Object.freeze({
  thresholds:Object.freeze(['chain-of-ascension','4-or-more','6-or-more'].map(name=>'card:tal_darim/'+name+'-any@1')),
  monument:'unit:tal_darim_pylon/bloodshard-monument-any-phase@1',
});
export const WAVE4_PVP_PYLON_DEFINITIONS=Object.freeze({
  overwatch:OFFICIAL_TAL_DARIM_PYLON_OVERWATCH_ID,
  weapon:OFFICIAL_TAL_DARIM_PYLON_WEAPON_ID,
  conduit:OFFICIAL_TAL_DARIM_PYLON_WARP_CONDUIT_DEFINITION_ID,
});
const slayerCharacteristics=['unit:slayer__stalker_/squadron-any-phase@1'];
const reaverCharacteristics=['unit:reaver/large-any-phase@1','unit:reaver/indomitable-assault-phase@1'];
const slayerBlinkId='unit:slayer__stalker_/blink-movement-phase@1';
const warpPrismPhaseId='card:warp_prism/phase-any@1';
const pylonStructureId='unit:tal_darim_pylon/structure-any-phase@1';
const scarabWeaponIds=['unit:scarab/scarab-detonation-combat-phase@1',
  'unit:solarite_scarab/solarite-blast-combat-phase@1','unit:phasing_scarab/phase-blast-combat-phase@1'];

export function readWave4FullStandardBudgetBySide(state){
  return Object.fromEntries(['player1','player2'].map(sideKey=>{
    const {mineralSpent,mineralUnspent,vespeneSpent}=state.armyCompositionUpgradeAuditsBySide[sideKey].armyResourceBudgetResult;
    assert.equal(mineralSpent,2000);
    assert.equal(mineralUnspent,0);
    return [sideKey,{mineralSpent,mineralUnspent,vespeneSpent}];
  }));
}

export function wave4SlayerElevatedTerrainPolicy(board){
  return {
    officialHighGroundFinalPlacementPolicy:structuredClone(OFFICIAL_HIGH_GROUND_FINAL_PLACEMENT_POLICY_V13),
    ...(board.terrain.some(row=>row.terrainKind==='ramp'&&row.footprintCells)
      ?{officialReleaseRangedSightProjection:'signed_compound_ramp_v1'}:{}),
  };
}

export function wave4PhasePassHandoffBinding(scope){
  return hasWave4PhasePassScope(scope)?{officialPhasePassHandoff:OFFICIAL_EXPLICIT_PHASE_PASS_HANDOFF_V1}:{};
}

export function selectWave4PvpImpactDefinitions({inputs,opening,candidates,cocoon,selectedUnitDefinitions}){
  const unitRecords=new Set(opening.pieces.map(piece=>piece.officialUnitRecordKey));
  if(cocoon)unitRecords.add('army_units:ravager');
  const cardRecords=new Set(candidates.flatMap(candidate=>[candidate.factionRecordKey,...candidate.tacticalCardRecordKeys]));
  const {armyBuilder,abilityIdentities}=inputs.context.resources;
  const admittedRecords=new Set(armyBuilder.catalogueSelection.selectedRecordKeys);
  const heldDefinitions=new Set(inputs.sourceAdmission.heldDefinitionIds);
  const routes={meleeModifierDefinitionIds:[],characteristicDefinitionIds:[],battlefieldModifierDefinitionIds:[]};
  for(const {definitionId,recordKey,sourceIndex} of abilityIdentities.definitions){
    if(!admittedRecords.has(recordKey)||heldDefinitions.has(definitionId))continue;
    const {payload}=inputs.dataset.recordsByKey[recordKey];
    if(unitRecords.has(recordKey)){
      const name=payload.upgrades[sourceIndex].name;
      if (name==='My Life for Aiur' && selectedUnitDefinitions && !selectedUnitDefinitions.has(definitionId)) continue;
      if(name==='Devastating Charge'||name==='My Life for Aiur')routes.meleeModifierDefinitionIds.push(definitionId);
      else if(['Adrenal Overload','Broodmother','Biological Structure'].includes(name))routes.characteristicDefinitionIds.push(definitionId);
    }else if(cardRecords.has(recordKey)){
      const name=payload.boosts[sourceIndex].name;
      if(name==='Extended Claws')routes.characteristicDefinitionIds.push(definitionId);
      if(name==='Malevolent Matriarch')routes.battlefieldModifierDefinitionIds.push(definitionId);
    }
  }
  return routes;
}

const unitBattlefieldModifiers = new Set([
  'unit:adept/psionic-presence-any-phase@1',
  'unit:bile_launcher/source-of-creep-any-phase@1',
  'unit:corpser__roach_/glial-reconstitution-movement-phase@1',
  'unit:hydralisk/lurking-any-phase@1',
  'unit:jim_raynor/orders-movement-phase@1',
  'unit:marauder/veteran-of-tarsonis-any-phase@1',
  'unit:queen/creep-speed-any-phase@1',
  'unit:roach/glial-reconstitution-movement-phase@1',
  'unit:vile__roach_/glial-reconstitution-movement-phase@1',
  ...Object.keys(OFFICIAL_SENTRY_FORCE_FIELD_DEFINITIONS),
]);

export function createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope,playerRepairs=false,rosterImpactRoutes=false,rosterSourceVersion=0}){
  const skirmish=opening.engagementScale==='Skirmish';
  assert.ok(skirmish||opening.engagementScale==='Standard');
  const directed=hasWave4DirectedAbilityScope(abilityScope);
  assert.ok(abilityScope===undefined||abilityScope===WAVE4_VERIFIED_ABILITY_SCOPE||directed);
  const expanded=Boolean(abilityScope);
  const siege=hasWave4SiegeTemplateScope(abilityScope);
  const detonation=hasWave4SiegeDetonationScope(abilityScope);
  const turret=hasWave4InfestedTurretScope(abilityScope);
  const stukov=hasWave4StukovCombatScope(abilityScope);
  const fireWall=hasWave4FireWallScope(abilityScope);
  const rosterBound=hasWave4RosterAbilityScope(abilityScope);
  const timing=hasWave4TimingScope(abilityScope);
  const addedTactics=hasWave4TacticsScope(abilityScope);
  const creep=hasWave4CreepScope(abilityScope);
  const ownsUnit=id=>opening.pieces.some(piece=>piece.officialUnitRecordKey==='army_units:'+id);
  const ownsCard=id=>candidates.some(candidate=>candidate.tacticalCardRecordKeys.includes('tactical_cards:'+id));
  const cocoon=hasWave4CocoonScope(abilityScope)&&ownsCard('cocoon');
  const roachling=hasWave4RoachlingScope(abilityScope)&&ownsUnit('corpser__roach_');
  const reaver=hasWave4ReaverScope(abilityScope)&&ownsUnit('reaver');
  const phasePrism=hasWave4PhasePrismScope(abilityScope)&&ownsUnit('artanis');
  const tokenRoundEndScope=hasWave4TokenRoundEndScope(abilityScope);
  const adeptTransfer=tokenRoundEndScope&&ownsUnit('adept');
  const watchersTransfer=tokenRoundEndScope&&ownsUnit('nerazim_watchers__adept_');
  const deepTunnel=tokenRoundEndScope&&(ownsUnit('ravager')||cocoon);
  const tokenRoundEnd=adeptTransfer||watchersTransfer||deepTunnel;
  const slayer=rosterBound?ownsUnit('slayer__stalker_'):skirmish;
  const talDarim=rosterBound&&candidates.some(candidate=>candidate.factionRecordKey==='tactical_cards:tal_darim');
  const pylon=talDarim&&hasWave4PylonAbilityScope(abilityScope);
  const scarabScope=reaver||!rosterBound&&expanded&&!skirmish;
  const flamer=siege||abilityScope===WAVE4_FIREBAT_ABILITY_SCOPE;
  const slayerElevated=hasWave4SlayerElevatedScope(abilityScope);
  const slayerPolicy=combinedAbilities(abilityScope)?OFFICIAL_SLAYER_MEASURED_DIRECTIONS_POLICY:slayerElevated?OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY
    :flamer||abilityScope===WAVE4_COMPOUND_TERRAIN_ABILITY_SCOPE?OFFICIAL_SLAYER_COMPOUND_TERRAIN_POLICY
    :abilityScope===WAVE4_FORMATION_TERRAIN_ABILITY_SCOPE?OFFICIAL_SLAYER_FORMATION_TERRAIN_POLICY
    :abilityScope===WAVE4_TERRAIN_ABILITY_SCOPE?OFFICIAL_SLAYER_TERRAIN_DIRECTIONS_POLICY
    :abilityScope===WAVE4_CERTIFIED_ABILITY_SCOPE?OFFICIAL_SLAYER_CERTIFIED_DIRECTIONS_POLICY:OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY;
  const characteristicDefinitionIds=rosterBound?[
    ...(slayer?slayerCharacteristics:[]),...(reaver?reaverCharacteristics:[]),
  ]:skirmish?[...slayerCharacteristics,OFFICIAL_FIREBAT_STIMPACK_ID]:[...reaverCharacteristics];
  if(flamer&&(rosterBound||!skirmish))characteristicDefinitionIds.push(OFFICIAL_FIREBAT_STIMPACK_ID);
  if(fireWall)characteristicDefinitionIds.push(OFFICIAL_INCINERATOR_GAUNTLETS_ID);
  if(siege)characteristicDefinitionIds.push(...siegeDefinitionIds);
  const combined=combinedAbilities(abilityScope);
  const defiler=combined&&ownsUnit('defiler');
  const instinctive=combined&&candidates.some(candidate=>candidate.factionRecordKey==='tactical_cards:zagara_s_swarm');
  const darkSwarmId='unit:defiler/dark-swarm-assault-phase@1';
  const tokenRoundEndFireWallScope=combined||abilityScope===WAVE4_TOKEN_ROUND_END_FIRE_WALL_ABILITY_SCOPE;
  if(deepTunnel&&(tokenRoundEndFireWallScope||abilityScope===WAVE4_TOKEN_LEADING_COHERENCY_ABILITY_SCOPE)){
    characteristicDefinitionIds.push(WAVE4_TOKEN_ROUND_END_DEFINITIONS.ravagerSquadron);
  }
  if(rosterBound){
    if(slayer)characteristicDefinitionIds.push(OFFICIAL_BLOODSHARD_BLINK_ID);
    if(scarabScope)characteristicDefinitionIds.push(...scarabTriggerIds);
    if(talDarim)characteristicDefinitionIds.push(...WAVE4_PVP_TAL_DARIM_DEFINITIONS.thresholds,WAVE4_PVP_TAL_DARIM_DEFINITIONS.monument);
  }else if(expanded)characteristicDefinitionIds.push(...(skirmish?[OFFICIAL_BLOODSHARD_BLINK_ID]:scarabTriggerIds));
  const sets=rosterBound?{
    unitLifecycleDefinitionIds:[...(talDarim?[OFFICIAL_PROXY_PYLON_DEFINITION_ID]:[]),...(reaver?OFFICIAL_REAVER_SUMMON_IDS:[])],
    ...(talDarim?{structureDefinitionIds:[pylonStructureId]}:{}),
    relocationDefinitionIds:[...(slayer?[slayerBlinkId]:[]),...(ownsCard('warp_prism')?[warpPrismPhaseId]:[])],
    ...(slayer?{reactionDefinitionIds:[OFFICIAL_SEEK_BLOODSHED_ID]}:{}),
    ...(reaver?{unitRoundEndDefinitionIds:OFFICIAL_SCARAB_TIMED_LIFE_DEFINITION_IDS}:{}),
  }:skirmish?{
    unitLifecycleDefinitionIds:[OFFICIAL_PROXY_PYLON_DEFINITION_ID],structureDefinitionIds:[pylonStructureId],
    relocationDefinitionIds:[slayerBlinkId,...(directed?[warpPrismPhaseId]:[])],
    ...(expanded?{reactionDefinitionIds:[OFFICIAL_SEEK_BLOODSHED_ID]}:{}),
  }:expanded?{unitLifecycleDefinitionIds:OFFICIAL_REAVER_SUMMON_IDS,unitRoundEndDefinitionIds:OFFICIAL_SCARAB_TIMED_LIFE_DEFINITION_IDS}:{};
  if(defiler||instinctive)sets.reactionDefinitionIds=[...(sets.reactionDefinitionIds||[]),...(defiler?[darkSwarmId]:[]),
    ...(instinctive?['card:zagara_s_swarm/instinctive-reaction-any@1']:[])];
  if(siege)sets.reactionDefinitionIds=[...(sets.reactionDefinitionIds||[]),...siegeReactionIds];
  if(detonation)sets.reactionDefinitionIds.push(...OFFICIAL_BEFORE_CASUALTY_BATCH_POLICY_V1.sourceDefinitionIds);
  if(timing)sets.reactionDefinitionIds.push(...inputs.inventory.timingReactionDefinitionIds);
  if(turret){
    const ids=WAVE4_PVP_TURRET_DEFINITIONS;
    characteristicDefinitionIds.push(ids.detection);
    sets.unitLifecycleDefinitionIds=[...sets.unitLifecycleDefinitionIds,ids.set];
    sets.structureDefinitionIds=[...(sets.structureDefinitionIds||[]),ids.structure];
    sets.battlefieldModifierDefinitionIds=[ids.creep];
    sets.reactionDefinitionIds.push(ids.infestation,ids.overwatch);
    if(combined&&ownsUnit('raven'))characteristicDefinitionIds.push('unit:raven/detection-any-phase@1');
    if(scarabScope||combined&&candidates.some(candidate=>candidate.factionRecordKey==='tactical_cards:nerazim'))sets.reactionDefinitionIds.push('card:nerazim/might-of-the-nerazim-any@1');
  }
  if(cocoon)sets.unitLifecycleDefinitionIds.push(...WAVE4_PVP_COCOON_DEFINITION_IDS);
  if(phasePrism)sets.unitLifecycleDefinitionIds.push(OFFICIAL_ARTANIS_PHASE_PRISM_DEFINITION_ID);
  if(roachling)sets.unitLifecycleDefinitionIds.push(OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID);
  if(pylon){
    sets.reactionDefinitionIds.push(WAVE4_PVP_PYLON_DEFINITIONS.overwatch);
    sets.battlefieldModifierDefinitionIds.push(WAVE4_PVP_PYLON_DEFINITIONS.conduit);
  }
  if(stukov){
    const ids=WAVE4_PVP_STUKOV_DEFINITIONS;
    const units=new Set(candidates.flatMap(candidate=>candidate.units.map(unit=>unit.recordKey)));
    const forRoster=ids=>ids.filter(id=>units.has('army_units:'+id.slice(5,id.indexOf('/'))));
    const marineHasWildMutation=opening.pieces.some(piece=>piece.officialUnitRecordKey==='army_units:infested_marine'
      &&piece.selectedUpgradeNames.includes('Wild Mutation'));
    characteristicDefinitionIds.push(...ids.characteristics);
    sets.reactionDefinitionIds.push(...ids.reactions);
    sets.relocationDefinitionIds=[...(sets.relocationDefinitionIds||[]),...ids.relocation];
    const ranged=forRoster(ids.ranged);
    const melee=forRoster(ids.melee).filter(id=>id!==wildMutation||marineHasWildMutation);
    const charge=forRoster(ids.charge);
    if(ranged.length)sets.rangedWeaponDefinitionIds=ranged;
    if(melee.length)sets.meleeWeaponDefinitionIds=melee;
    if(charge.length)sets.meleeModifierDefinitionIds=charge;
  }
  if(reaver){
    const ids=WAVE4_PVP_REAVER_DEFINITIONS;
    if(skirmish&&!rosterBound){
      characteristicDefinitionIds.push(...reaverCharacteristics,...scarabTriggerIds);
      sets.unitLifecycleDefinitionIds.push(...OFFICIAL_REAVER_SUMMON_IDS);
      sets.unitRoundEndDefinitionIds=OFFICIAL_SCARAB_TIMED_LIFE_DEFINITION_IDS;
    }
    characteristicDefinitionIds.push(...ids.nimble);
    sets.unitLifecycleDefinitionIds.push(ids.microfactory);
    sets.battlefieldModifierDefinitionIds.push(ids.shuttle);
    sets.relocationDefinitionIds.push(ids.triangulation);
    sets.meleeWeaponDefinitionIds=[...(sets.meleeWeaponDefinitionIds||[]),ids.melee];
  }
  const tacticCardKey=id=>'tactical_cards:'+id.slice('card:'.length,id.indexOf('/'));
  const ownsTactic=id=>ownsCard(tacticCardKey(id).slice('tactical_cards:'.length));
  if(addedTactics){
    characteristicDefinitionIds.push(...WAVE4_PVP_ADDED_TACTICS.characteristicDefinitionIds.filter(ownsTactic));
    for(const key of ['relocationDefinitionIds','battlefieldModifierDefinitionIds','reactionDefinitionIds']){
      const selected=WAVE4_PVP_ADDED_TACTICS[key].filter(ownsTactic);
      if(selected.length)sets[key]=[...(sets[key]||[]),...selected];
    }
  }
  const creepPlacement=creep?WAVE4_PVP_CREEP_PLACEMENT_IDS.filter(ownsTactic):[];
  const creepPassive=creep?WAVE4_PVP_STUKOV_CREEP_IDS.filter(ownsTactic):[];
  if(creepPlacement.length||creepPassive.length){
    sets.battlefieldModifierDefinitionIds=[...new Set([
      ...sets.battlefieldModifierDefinitionIds,...creepPlacement,...creepPassive,
    ])];
  }
  const hasCreepCardPair=candidates.some(candidate=>
    creepPlacement.some(id=>candidate.tacticalCardRecordKeys.includes(tacticCardKey(id)))
    &&creepPassive.some(id=>candidate.tacticalCardRecordKeys.includes(tacticCardKey(id))));
  const scanner=addedTactics&&sets.battlefieldModifierDefinitionIds?.includes(WAVE4_PVP_SCANNER_SWEEP_ID);
  const terranCharge=addedTactics&&sets.reactionDefinitionIds?.includes(OFFICIAL_TERRAN_CHARGE_ID);
  const dependencies=scarabScope?['unit:reaver/limited-artificial-intelligence-any-phase@1',...scarabWeaponIds]:[];
  if(defiler)dependencies.push('unit:defiler/consume-any-phase@1','unit:defiler/plague-assault-phase@1','unit:defiler/gestate-dark-swarm-movement-phase@1');
  const purchasedDefilerSidearm=opening.pieces.some(piece=>piece.officialUnitRecordKey==='army_units:defiler'
    &&piece.selectedUpgradeNames.some(name=>name.toLowerCase()==='cancerous bite'));
  if(purchasedDefilerSidearm)dependencies.push(...OFFICIAL_DEFILER_SIDEARM_DEFINITION_IDS);
  const weaponDefinitionIds=turret?[WAVE4_PVP_TURRET_DEFINITIONS.weapon]:[];
  if(pylon)weaponDefinitionIds.push(WAVE4_PVP_PYLON_DEFINITIONS.weapon);
  if (playerRulings(abilityScope)) {
    for (const recordKey of Object.keys(WAVE4_NATIVE_INFESTED_RECORDS)) {
      if (!opening.pieces.some(piece => piece.officialUnitRecordKey === recordKey)) continue;
      const features = inputs.dataset.recordsByKey[recordKey].payload.upgrades;
      for (const { definitionId, sourceRef } of inputs.inventory.definitions.filter(row => row.recordKey === recordKey)) {
        const feature = features[sourceRef.index];
        if (feature.name === 'Devastating Charge') (sets.meleeModifierDefinitionIds ??= []).push(definitionId);
        else if (feature.activation.startsWith('<Reaction>')) sets.reactionDefinitionIds.push(definitionId);
        else if (feature.description.startsWith('RANGE:')) {
          if (feature.phase === 'Combat Phase') (sets.meleeWeaponDefinitionIds ??= []).push(definitionId);
          else dependencies.push(definitionId);
        } else characteristicDefinitionIds.push(definitionId);
      }
    }
  }
  if (abilityScope===WAVE4_ALARAK_SCOPE && ownsUnit('alarak')) {
    for (const {definitionId:id} of inputs.inventory.definitions.filter(d=>d.recordKey==='army_units:alarak')) {
      if(id.includes('/sacrifice-')) sets.reactionDefinitionIds.push(id);
      else if(id.includes('/wrath-of-')) sets.relocationDefinitionIds.push(id);
      else if(id.includes('/devastating-charge')) (sets.meleeModifierDefinitionIds??=[]).push(id);
      else if(id.includes('/bane-blades')) (sets.meleeWeaponDefinitionIds??=[]).push(id);
      else characteristicDefinitionIds.push(id);
    }
  }
  if (rosterSourceVersion !== 0 && (![1,2,3,4,5,6].includes(rosterSourceVersion) || abilityScope !== WAVE4_ALARAK_SCOPE)) {
    throw Error('WAVE4_PVP_ROSTER_SOURCE_VERSION_UNSUPPORTED');
  }
  const rosterSources = rosterSourceVersion >= 1
    ? selectWave4PvpRosterSourcesV1({inputs, opening, summonRoachling:roachling, factionCards:candidates.map(row=>row.factionRecordKey)}) : null;
  if(rosterImpactRoutes){
    const impact=selectWave4PvpImpactDefinitions({inputs,opening,candidates,cocoon,
      selectedUnitDefinitions:rosterSourceVersion>=4 ? new Set(rosterSources.selectedIds) : undefined});
    for(const id of impact.characteristicDefinitionIds)
      if(!characteristicDefinitionIds.includes(id))characteristicDefinitionIds.push(id);
    for(const key of ['meleeModifierDefinitionIds','battlefieldModifierDefinitionIds']){
      if(impact[key].length)sets[key]=[...new Set([...(sets[key]??[]),...impact[key]])];
    }
  }else if(playerRepairs){
    const repairedImpactUnits=['artanis','ravager','vile__roach_','defiler'].filter(ownsUnit);
    const repairedImpactIds=repairedImpactUnits.map(id=>`unit:${id}/devastating-charge-assault-phase@1`);
    if(repairedImpactIds.length)sets.meleeModifierDefinitionIds=[...new Set([
      ...(sets.meleeModifierDefinitionIds??[]),...repairedImpactIds,
    ])];
  }
  if (rosterSources) {
    for (const id of rosterSources.characteristicDefinitionIds) {
      if (!characteristicDefinitionIds.includes(id)) characteristicDefinitionIds.push(id);
    }
    for (const key of ['relocationDefinitionIds', 'rangedModifierDefinitionIds', 'rangedWeaponDefinitionIds']) {
      if (rosterSources[key].length) sets[key] = [...new Set([...(sets[key] ?? []), ...rosterSources[key]])];
    }
  }
  const unitAssets = rosterSourceVersion >= 5 ? rosterSources.selectedIds.filter(id => unitBattlefieldModifiers.has(id)) : [];
  if (unitAssets.length) {
    sets.battlefieldModifierDefinitionIds = [...new Set([...(sets.battlefieldModifierDefinitionIds ?? []), ...unitAssets])];
  }
  const sentryField = unitAssets.some(id => Object.hasOwn(OFFICIAL_SENTRY_FORCE_FIELD_DEFINITIONS, id));
  const lifecycle = rosterSourceVersion >= 2
    ? bindWave4PvpRosterLifecycleV2({sources:rosterSources, sets, characteristicDefinitionIds, dependencies}) : null;
  const rosterReactions = rosterSourceVersion >= 3 ? rosterSources.reactionDefinitionIds : [];
  const dashId = 'unit:artanis/lightning-dash-assault-phase@1';
  const dash = rosterSourceVersion >= 4 && rosterSources.selectedIds.includes(dashId);
  if (dash) sets.reactionDefinitionIds = [...new Set([...sets.reactionDefinitionIds,dashId])];
  const headShot = rosterReactions.includes('unit:nova_stealth_mode/head-shot-assault-phase@1');
  const stand = rosterReactions.includes('unit:artanis/hierarch-s-stand-assault-phase@1');
  const targetReaction = rosterReactions.some(id => [
    'unit:immortal/improved-barrier-any-phase@1', 'unit:sentry/hallucination-assault-phase@1',
    'unit:zeratul/prophetic-vision-any-phase@1',
  ].includes(id));
  if (rosterReactions.length) sets.reactionDefinitionIds = [...new Set([...sets.reactionDefinitionIds, ...rosterReactions])];
  if (headShot) weaponDefinitionIds.push('unit:nova_stealth_mode/c-20a-canister-rifle-assault-phase@1');
  const includeNativeCreepDisplacement = hasCreepCardPair || (lifecycle?.tumor && creepPassive.length > 0);
  const armourOrdinals = rosterSources?.effects.has('first_armour_tough');
  const seeker = rosterSources?.effects.has('raven_seeker_missile');
  const tokenRoundEndIds=[
    ...(adeptTransfer?[WAVE4_TOKEN_ROUND_END_DEFINITIONS.adept]:[]),
    ...(watchersTransfer?[WAVE4_TOKEN_ROUND_END_DEFINITIONS.watchers,WAVE4_TOKEN_ROUND_END_DEFINITIONS.farsight]:[]),
    ...(deepTunnel?[WAVE4_TOKEN_ROUND_END_DEFINITIONS.ravager]:[]),
  ];
  const area = selectOfficialPvpAreaAbilitiesV1(rosterSourceVersion >= 6 ? rosterSources.selectedIds : []);
  if(area.bombard)weaponDefinitionIds.push('unit:bile_launcher/bile-bomb-assault-phase@1');
  dependencies.push(...area.sourceIds);
  characteristicDefinitionIds.push(...area.characteristics.filter(id => !characteristicDefinitionIds.includes(id)));
  const support = rosterSourceVersion >= 6
    ? selectOfficialPvpRosterSupportV1(rosterSources.selectedIds,candidates,opening,inputs.context.resources.abilityIdentities.definitions) : null;
  if(support){
    dependencies.push(...support.selected,...support.support);
    if(support.support.includes('unit:zagara/psionic-link-any-phase@1')) dependencies.push('unit:queen/psionic-link-any-phase@1');
    if(support.omega){
      characteristicDefinitionIds.push('unit:omega_worm/detection-any-phase@1');
      sets.structureDefinitionIds.push('unit:omega_worm/structure-any-phase@1');
      sets.battlefieldModifierDefinitionIds.push('unit:omega_worm/source-of-creep-any-phase@1');
      sets.unitLifecycleDefinitionIds.push('unit:omega_worm/omega-network-any-phase@1');
    }
  }
  const requestedSourceIds=[...characteristicDefinitionIds,...Object.values(sets).flat(),...dependencies,
    ...(flamer?OFFICIAL_FIREBAT_FLAMER_DEFINITION_IDS:[]),...(siege?siegeWeaponIds:[]),
    ...weaponDefinitionIds,...tokenRoundEndIds];
  const sourceDefinitionIds=rosterSourceVersion>=6?[...new Set(requestedSourceIds)]:requestedSourceIds;
  if(flamer){
    const holds=new Set(playerRulings(abilityScope) ? inputs.sourceAdmission.heldDefinitionIds
      : inputs.inventory.definitions.filter(row=>row.sourceHolds.length).map(row=>row.definitionId));
    assert.ok(sourceDefinitionIds.every(id=>!holds.has(id)),'WAVE4_SCOPED_TABLE_SOURCE_HELD');
  }
  const scoped=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds,characteristicDefinitionIds,...sets,
    candidatesBySide:Object.fromEntries(candidates.map(candidate=>[candidate.sideKey,candidate])),
    ...area.roster, pvpForceWall:area.wall,
    ...(support ? {pvpSupport:support,includeZagaraPsionicLink:support.support.includes('unit:zagara/psionic-link-any-phase@1')} : {}),
    ...(rosterSources ? {includeRosterCharacteristicPolicies:true} : {}),
    ...(lifecycle?.holo ? {includeHoloDecoyRules:true} : {}),
    ...(armourOrdinals ? {includeArmourOrdinals:true} : {}),
    ...(seeker || rosterSources?.effects.has('raven_anti_armour_missile') ? {includeStructureTargeting:true} : {}),
    ...(headShot || rosterSources?.effects.has('hidden_until_action') ? {includeActionPerformedStatusLifecycle:true} : {}),
    ...(siege?{blastTemplateGeometryAsset:inputs.pvpBlastTemplateGeometryAsset,includeTemplateBatchOrder:true,
      templateBatchOrderPolicy:OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13,includeIndomitableTemplateBatches:true}:{}),
    ...(detonation?{includeBeforeCasualtyBatch:true,
      beforeCasualtyPolicyVersion:combined?OFFICIAL_BEFORE_CASUALTY_COMBINED_POLICY_V1.version:fireWall?OFFICIAL_BEFORE_CASUALTY_FIRE_WALL_POLICY_V1.version:'1.5.0'}:{}),
    ...(turret?{includeHiddenRangedAndEvade:true,includeDetectionHiddenLoss:true}:{}),
    ...(scanner?{includeIndicatorDetectionHiddenLoss:true}:{}),
    ...(defiler?{includePlague:true,includeGestateDarkSwarm:true,includeDarkSwarmLifecycle:true,includeBattlefieldDisplacement:true,
      consumePaymentScope:playerRepairs&&!siege?'numeric_attack_target_reaction':'numeric_and_template_attack_target_reaction'}:{}),
    ...(includeNativeCreepDisplacement?{includeNativeCreepDisplacement:true}:{}),
    ...(tokenRoundEnd?{
      includeAdeptTransfer:adeptTransfer,includePsionicTransfer:watchersTransfer,includeDeepTunnel:deepTunnel,
      includePsionicSourceDestructionCleanup:true,includePsionicTransferRoundEnd:true,includeSharedTokenRoundEnd:true,
      includeBattlefieldDisplacement:true,includePsionicTransferRoundEndReactions:timing,
      includePsionicTransferOutsideActivationReactions:timing,
    }:{}),
    ...(stukov?{includeRepeatedActivationIdentity:true,includeImpactAllocation:Boolean(sets.meleeModifierDefinitionIds||terranCharge)}:{}),
    ...(playerRepairs&&(defiler||sets.meleeModifierDefinitionIds?.length)?{includeImpactAllocation:true}:{}),
    ...(rosterImpactRoutes&&(terranCharge||sets.meleeModifierDefinitionIds?.length)?{includeImpactAllocation:true}:{}),
    ...(talDarim?{includeTalDarimThresholds:true}:{}),
    includeMelee:true,includeAbilitySourcePhases:true,includeCharacteristicConsumers:true,canonicalResourceTypes:true});
  const roster=state=>state.pieces.map(({id,sideKey,officialUnitRecordKey,selectedUpgradeNames,models})=>({
    id,sideKey,officialUnitRecordKey,selectedUpgradeNames:[...selectedUpgradeNames].sort(),
    models:models.map(model=>({id:model.id,baseWidthInches:model.baseWidthInches,baseDepthInches:model.baseDepthInches})),
  })).sort((left,right)=>left.id.localeCompare(right.id));
  assert.deepEqual(roster(scoped.state),roster(opening),'WAVE4_SCOPED_TABLE_ROSTER_SOURCE_MISMATCH');
  const state=prepareOfficialCurrentProductFirstRoundV1({...opening,...scoped.state,
    ...(area.bile ? {officialReleaseBileAssaultTiming:scoped.state.officialCorrosiveBileDamagePolicy.policyHash} : {}),
    ...(area.bombard ? {officialReleaseBombardPhysicalPlacement:scoped.state.officialBombardSourceBundle.bundleHash} : {}),
    ...(lifecycle ? {officialPvpRosterLifecycleVersion:2} : {}),
    ...(support?.selected.length || support?.support.length ? {officialPvpRosterSupportVersion:6} : {}),
    ...(rosterSourceVersion >= 3 ? {officialPvpRosterReactionVersion:3} : {}),
    ...(dash ? {officialArtanisDashEnabled:true} : {}),
    ...(stand ? {officialArtanisStandEnabled:true, officialArtanisRedirectSelection:true} : {}),
    ...(lifecycle?.turret ? {officialTurretActivationEndOwner:'overwatch_v1'} : {}),
    ...(lifecycle?.griffin ? {officialReleaseDroneAssaultTiming:scoped.state.officialSabotageDronePhaseEndPolicy.policyHash} : {}),
    ...(seeker ? {officialSeekerAssaultTiming:{
      definitionId:'unit:raven/seeker-missile-movement-phase@1',
      sourceBundleHash:scoped.state.officialCharacteristicStatusFamilySourceBundle.bundleHash,
    }} : {}),
    ...(rosterSourceVersion >= 6 && lifecycle?.ingress ? {officialPvpDroneGliding:true} : {}),
    ...(rosterSourceVersion >= 6 && roachling ? {officialPvpIndependentRoachlingCombat:true} : {}),
    ...(playerRepairs?{officialPvpShuttleEndsActivation:true}:{}),
    ...(rosterImpactRoutes?{officialChargeImpactEffectOwnersV1:true}:{}),
    ...((creepPlacement.length||lifecycle?.tumor||sentryField)&&!includeNativeCreepDisplacement&&!area.wall?{
      officialBattlefieldAssetComponentProfile:getOfficialReleaseBattlefieldAssetComponentProfileV2(inputs.context),
    }:{}),
    ...(reaver?{officialEngineeringBeaconRoundEnd:scoped.state.officialBattlefieldAssetFamilySourceBundle.bundleHash}:{}),
    ...(directed&&slayer?{officialSlayerDirectedActionsPolicy:slayerPolicy}:{}),
    ...(slayerElevated?wave4SlayerElevatedTerrainPolicy(opening.board):{}),
    ...wave4PhasePassHandoffBinding(abilityScope),
    ...(phasePrism?{officialPhasePrismPlacementPolicy:OFFICIAL_PHASE_PRISM_PLACEMENT_POLICY_V1}:{}),
    ...(hasWave4ReserveAuraScope(abilityScope)?{officialSpatialAuraScope:'battlefield_only_v1'}:{}),
    ...(detonation?{officialFaqReactionPolicy:structuredClone(OFFICIAL_FAQ_REACTION_POLICY_V13)}:{}),
    ...(scarabScope||roachling||lifecycle?.holo?{officialMissionSupplyProfile:createOfficialMissionSupplyProfileV2({
      context:inputs.context,missionRecordKey:opening.mission.recordKey,
    })}:{}),
    officialModelGapTransitPolicy:OFFICIAL_PHYSICAL_GAP_TRANSIT_POLICY_V13});
  return {state,sourceDefinitionIds,characteristicRuntimeDefinitionIds:characteristicDefinitionIds,roundControl:true,
    roundDefinitionIds:sourceDefinitionIds,runtimeOptions:{includeRanged:true,includeMelee:true,includeArmourChoices:true,
      includePrecisionChoices:true,includeReleasePhaseControl:true,
      ...area.runtime,
      ...(area.storm.length && (area.bile || seeker || lifecycle?.griffin || scoped.state.officialPoisonousEssencePolicy)
        ? {includeSharedAssaultEffectOrder:true,includeAdditionalAssaultEffectOrder:true} : {}),
      ...(support?.support.length ? {includeStandaloneFreedomFighters:true,includeReleaseQueenPsionicLink:true,includeReleaseQueenDomineering:true} : {}),
      ...(armourOrdinals ? {includeArmourOrdinals:true} : {}),
      ...(seeker ? {includeRavenSeekerMissileRules:true, includeRavenSeekerPaidImpact:true, includeRavenSeekerPhaseEnd:true} : {}),
      ...(timing?{includeArmourReactions:true,includeReleaseOverseerChargeReaction:true,
        includeBeforeRangedEvadeReaction:true,includeBeforeMeleeEvadeReaction:true,includeBeforeTemplateEvadeReaction:true,
        includeBeforeHitsEvadeReaction:true}:{}),
      ...(defiler||instinctive?{includeTargetReactions:true,includeReleaseZergTargetReactions:true}:{}),
      ...(targetReaction ? {includeTargetReactions:true} : {}),
      ...(rosterReactions.length ? {includeMixedRosterReactions:true,includeReleaseInheritedHitsReactions:true} : {}),
      ...(flamer?{includeFirebatFlamerAttack:true,includeFirebatFlamerFight:true}:{}),
      ...(siege?{includeTemplateAttacks:true,includeTemplateBatchOrder:true}:{}),
      ...(detonation?{includeHits:true}:{}),
      ...(weaponDefinitionIds.length?{weaponDefinitionIds}:{}),
      ...(stukov?{includeIndependentSupportReactions:true,includeReleaseOpticalFlareRestoration:true,
        includeLungeDirectContinuation:true,includeLungeDeferredReaction:true,includeCorrodeRoundCleanup:true}:{}),
      ...(fireWall?{includeFireWallMovement:true,includeFireWallDeployAndDisengage:true,includeFireWallCharge:true,
        includeFireWallCloseRanks:true,includeFireWallRelocationSet:true,includeFireWallOverlap:true,
        includeFireWallSpecialUnitSet:true,...(scarabScope?{includeFireWallSummonSet:true}:{})}:{}),
      ...(lifecycle?.ingress ? {includePointDefenseChoices:true} : {}),
      ...(lifecycle?.holo && fireWall ? {includeFireWallSummonSet:true} : {}),
      ...(lifecycle?.respawn && fireWall ? {includeFireWallRespawnSet:true} : {}),
      ...(cocoon?{includeFireWallMorphSet:true,includeFireWallRespawnSet:true}:{}),
      ...(phasePrism?{includeFireWallPhasePrism:true}:{}),
      ...(tokenRoundEndFireWallScope&&fireWall&&tokenRoundEnd?{includeFireWallTokenRoundEnd:true}:{}),
      ...(roachling?{includeFireWallMultiModelSummon:true}:{}),
      ...(reaver?{includeReleaseBeaconLifecycle:true}:{}),
      ...(directed&&scarabScope?{includeScarabLinkedDefender:true}:{})},
    scenario:{kind:'wave4_pvp_scoped_factory_opening',scale:opening.engagementScale,
      ...(flamer?{firebatTemplateEngineeringMillimetres:[190,60]}:{}),
      ...(siege?{shockCannonTemplateDiameterMillimetres:inputs.pvpBlastTemplateGeometryAsset.geometry.diameterMm}:{}),
      ...(turret?{infestedMissileTurretEngineeringMillimetres:80}:{}),
      ...(expanded?{abilityScope}:{}),fullMatchAdmission:false}};
}

export function wave4PvpEntryWitness(domain,check,toward=null,{required=true}={}){
  let raw=domain;
  while(raw.sourceDomain)raw=raw.sourceDomain;
  const rejected=new Set();
  const candidates=[];
  for(const edge of raw.constraints.entrySegments.filter(row=>row.kind!=='unit_base_perimeter')){
    for(const fraction of [0.3,0.5,0.7,0.15,0.85]){
      const option=wave3EntryPlacement(raw,edge,fraction);
      for(const adjustment of [0,500,850,1200,-500]){
        const dx=edge.side==='left'?-adjustment:edge.side==='right'?adjustment:0;
        const dy=edge.side==='bottom'?-adjustment:edge.side==='top'?adjustment:0;
        const adjust=point=>({...point,xMilliInches:point.xMilliInches+dx,yMilliInches:point.yMilliInches+dy});
        const attempt={...option,path:option.path.map(adjust),placements:option.placements.map(adjust)};
        candidates.push({edge,parameters:attempt});
      }
    }
  }
  if(toward){
    const distance=({parameters})=>{
      const point=parameters.path.at(-1);
      return Math.hypot(point.xMilliInches-toward.xInches*1000,point.yMilliInches-toward.yInches*1000);
    };
    candidates.sort((a,b)=>distance(a)-distance(b));
  }
  for(const row of candidates){
    try{check(raw,row.parameters);return row;}
    catch(error){
      if(!/^(SELECTED_SPATIAL_|MODEL_BASE_GEOMETRY_|SPECIAL_TERRAIN_|FORCE_WALL_|TOKEN_MODEL_END_OVERLAP_PROHIBITED)/u.test(error.message))throw error;
      rejected.add(error.message.split(':')[0]);
    }
  }
  if(!required)return null;
  throw Error('WAVE4_SCOPED_ENTRY_WITNESS_REQUIRED:'+domain.pieceId+':'+[...rejected].join(','));
}

export function wave4PvpPylonEntryWitness(domain, check) {
  let raw=domain;
  while(raw.sourceDomain)raw=raw.sourceDomain;
  const [leader,...followers]=raw.constraints.modelProfiles;
  const slots=[[1,0],[-1,0],[0,1],[1,1],[-1,1],[2,0],[-2,0],[0,2]];
  if(!leader||followers.length>slots.length)return null;
  const step=Math.ceil(Math.max(...raw.constraints.modelProfiles.flatMap(model=>
    [model.baseWidthMilliInches,model.baseDepthMilliInches])))+100;
  for(const edge of raw.constraints.entrySegments.filter(row=>row.definitionId===WAVE4_PVP_PYLON_DEFINITIONS.conduit)){
    for(const fraction of [0,0.25,0.5,0.75,0.125,0.375,0.625,0.875]){
      const along=Math.floor(edge.maximumAlongEdgeMilliInches*fraction);
      const start=resolveOfficialSelectedRosterDeployStartV1(raw,edge,along,leader);
      const angle=along/edge.radiusMilliInches, outwardX=Math.cos(angle), outwardY=Math.sin(angle);
      const point=(forward,lateral)=>({...start,
        xMilliInches:Math.round(start.xMilliInches+forward*outwardX-lateral*outwardY),
        yMilliInches:Math.round(start.yMilliInches+forward*outwardY+lateral*outwardX)});
      for(const distance of [1500,2250,1000]){
        const parameters={leadingModelId:leader.modelId,entrySegmentId:edge.segmentId,entryAlongEdgeMilliInches:along,
          path:[point(distance,0)],placements:followers.map((model,index)=>{
            const [lateral,forward]=slots[index];
            return {modelId:model.modelId,...point(distance+forward*step,lateral*step),rotationDegrees:0};
          })};
        try{check(raw,parameters);return {edge,parameters};}
        catch(error){
          if(!/^(SELECTED_SPATIAL_|MODEL_BASE_GEOMETRY_|SPECIAL_TERRAIN_|FORCE_WALL_)/u.test(error.message))throw error;
        }
      }
    }
  }
  return null;
}
