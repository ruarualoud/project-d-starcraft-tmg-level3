import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadWave4TurretInputs, bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { createStarcraftTmgLevel3HttpAdapter } from '../packages/http-adapter/handler-v1.mjs';
import { createRosterWorkspaceServerV1 } from './serve-ticket-27-slice-271-roster-workspace-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { loadWave4VirusEffectsInputs } from './compile-wave4-virus-effects.mjs';
import { loadWave4StukovUnitInputs } from './compile-wave4-stukov-units.mjs';
import { loadWave4StukovUnitInputsV2 } from './compile-wave4-stukov-units-v2.mjs';
import { loadWave4StukovUnitInputsV3 } from './compile-wave4-stukov-units-v3.mjs';
import { loadWave4TalDarimThresholdInputs } from './compile-wave4-tal-darim-threshold.mjs';
import { loadWave4AddedCardInputs } from './compile-wave4-added-cards.mjs';
import { loadWave4ReaverInputs } from './compile-wave4-reaver.mjs';
import { FIREBAT_CREEP_COMPILATION, loadWave4FirebatInputs } from './compile-wave4-firebat.mjs';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { loadWave4FireWallSummonInputs } from './support/wave4-fire-wall-summon-room-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const sourceResult=await read(path.resolve(process.argv[2]));
const firebatFlamerSource=sourceResult.schema==='starcraft_tmg_wave4_firebat_flamer_attack_v1';
const firebatMeleeSource=sourceResult.schema==='starcraft_tmg_wave4_firebat_flamer_melee_v1';
const firebatAttackSource=firebatFlamerSource||firebatMeleeSource;
assert.ok(sourceResult.status==='passed_scoped'||sourceResult.schema==='starcraft_tmg_wave4_detonation_ranged_host_v1'&&sourceResult.status==='passed_scoped_ranged_host_only'
 ||sourceResult.schema==='starcraft_tmg_wave4_detonation_nested_host_v1'&&sourceResult.status==='passed_scoped_melee_hits_nested'
 ||firebatFlamerSource&&sourceResult.status==='passed_scoped_native_ranged'
 ||firebatMeleeSource&&sourceResult.status==='passed_scoped_native_melee');
const directory=path.resolve(process.argv[3]);
assert.ok(directory.startsWith(path.join(root,'build/wave4-web')+path.sep));
const webRoot=process.argv[4]?path.resolve(process.argv[4]):path.join(root,'apps/starcraft-tmg-expo/dist-product');
if(process.argv[4])assert.ok(webRoot.startsWith(path.join(root,'build/wave4-web')+path.sep));
const delayedSource=['starcraft_tmg_wave4_detonation_delayed_v1','starcraft_tmg_wave4_detonation_delayed_control_web_source_v1'].includes(sourceResult.schema);
const stormPhotonSource=['starcraft_tmg_wave4_detonation_storm_v1','starcraft_tmg_wave4_detonation_photon_v1'].includes(sourceResult.schema);
const disengageSource=sourceResult.schema==='starcraft_tmg_wave4_detonation_disengage_v1';
const consumeSource=sourceResult.schema==='starcraft_tmg_wave4_consume_web_source_v1';
const talDarimSource=sourceResult.schema==='starcraft_tmg_wave4_tal_darim_threshold_v1';
const terranChargeSource=sourceResult.schema==='starcraft_tmg_wave4_terran_charge_v1';
const reaverSummonSource=sourceResult.schema==='starcraft_tmg_wave4_reaver_summon_v1';
const scarabTimedLifeSource=sourceResult.schema==='starcraft_tmg_wave4_scarab_timed_life_v1';
const reaverSiegeSource=sourceResult.schema==='starcraft_tmg_wave4_reaver_siege_triangulation_v1';
const talDarimVariantSource=sourceResult.schema==='starcraft_tmg_wave4_tal_darim_variants_v1';
const talDarimOverwatchSource=sourceResult.schema==='starcraft_tmg_wave4_tal_darim_pylon_overwatch_v1';
const talDarimConduitSource=sourceResult.schema==='starcraft_tmg_wave4_tal_darim_warp_conduit_v1';
const slayerSeekSource=['starcraft_tmg_wave4_slayer_seek_v2','starcraft_tmg_wave4_slayer_seek_v3','starcraft_tmg_wave4_slayer_seek_v4',
  'starcraft_tmg_wave4_slayer_seek_v5','starcraft_tmg_wave4_slayer_seek_v6','starcraft_tmg_wave4_slayer_seek_v7'].includes(sourceResult.schema);
const slayerRectangularSource=sourceResult.schema==='starcraft_tmg_wave4_slayer_placement_v7';
const slayerPlacementSource=slayerRectangularSource||['starcraft_tmg_wave4_slayer_placement_v2','starcraft_tmg_wave4_slayer_placement_v3','starcraft_tmg_wave4_slayer_placement_v4','starcraft_tmg_wave4_slayer_placement_v5','starcraft_tmg_wave4_slayer_placement_v6'].includes(sourceResult.schema);
const scarabDetonationSource=sourceResult.schema==='starcraft_tmg_wave4_scarab_detonation_v1';
const scarabInfestedDetonationSource=scarabDetonationSource&&sourceResult.infestedDetonation===true;
const scarabDirectAttackSource=scarabDetonationSource&&!scarabInfestedDetonationSource;
const scarabWebTrigger=scarabDetonationSource&&process.argv.includes('--scarab-web-trigger');
const fireWallPlacementSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_placement_v1';
const fireWallMovementSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_movement_v1';
const fireWallChargeSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_charge_v1';
const fireWallChargeReplanSource=fireWallChargeSource&&sourceResult.results.some(row=>row.replanRevision);
const fireWallOverlapSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_overlap_v1';
const fireWallDeployDisengageSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_deploy_disengage_v1';
const fireWallCloseRanksSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_close_ranks_v1';
const fireWallCloseRanksDisplacement=fireWallCloseRanksSource&&sourceResult.results.some(row=>row.displacedAfterWallBeforeFight);
const fireWallRespawnSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_respawn_v1';
const fireWallSetSource=fireWallRespawnSource||sourceResult.schema==='starcraft_tmg_wave4_fire_wall_set_v1';
const fireWallSpecialSetSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_special_set_v1';
const fireWallMorphSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_morph_v1';
const fireWallRoachlingSource=sourceResult.schema==='starcraft_tmg_wave4_fire_wall_roachling_v1';
const phasePrismSource=sourceResult.schema==='starcraft_tmg_wave4_phase_prism_fire_wall_v1';
const fireWallGeneratedSetSource=fireWallSpecialSetSource||fireWallMorphSource||fireWallRoachlingSource
  ||sourceResult.schema==='starcraft_tmg_wave4_fire_wall_summon_v1';
const fireWallWitness=fireWallPlacementSource||fireWallMovementSource||fireWallChargeSource||fireWallDeployDisengageSource||fireWallCloseRanksSource||fireWallSetSource||fireWallGeneratedSetSource||fireWallOverlapSource;
const talDarimGeometrySource=talDarimVariantSource||talDarimOverwatchSource||talDarimConduitSource;
const reaverSource=reaverSummonSource||scarabTimedLifeSource||reaverSiegeSource;
const addedCardSource=['starcraft_tmg_wave4_added_card_active_v1','starcraft_tmg_wave4_added_status_reactions_v1'].includes(sourceResult.schema);
const directedWitness=slayerSeekSource||slayerPlacementSource||scarabDetonationSource;
const baseInputs=fireWallMorphSource||fireWallRoachlingSource?await loadWave4FirebatInputs(root)
  :phasePrismSource||fireWallChargeReplanSource||slayerRectangularSource||slayerSeekSource&&sourceResult.premadeRamp===true||scarabInfestedDetonationSource
  ?await compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true})
  :fireWallGeneratedSetSource?await loadWave4FireWallSummonInputs(root,{spawnVariants:sourceResult.spawnVariants===true}):fireWallWitness||firebatAttackSource?await loadWave4FirebatInputs(root,fireWallCloseRanksDisplacement?FIREBAT_CREEP_COMPILATION:undefined)
  :reaverSource||talDarimGeometrySource||directedWitness?await loadWave4ReaverInputs(root,{includeScarabGeometry:true,
  includeTalDarimVariantGeometry:talDarimGeometrySource||directedWitness}):addedCardSource||terranChargeSource?await loadWave4AddedCardInputs(root):talDarimSource?await loadWave4TalDarimThresholdInputs(root):stormPhotonSource||disengageSource||consumeSource?await loadWave4StukovUnitInputsV3(root):sourceResult.schema==='starcraft_tmg_wave4_detonation_target_v1'||delayedSource?await loadWave4StukovUnitInputsV2(root):['starcraft_tmg_wave4_stukov_infestation_native_v1','starcraft_tmg_wave4_plagued_munitions_v1',
   'starcraft_tmg_wave4_infested_infantry_base_wiring_v1','starcraft_tmg_wave4_detonation_ranged_host_v1','starcraft_tmg_wave4_detonation_nested_host_v1',
   'starcraft_tmg_wave4_bio_kill_switch_v1','starcraft_tmg_wave4_corrode_web_source_v1','starcraft_tmg_wave4_detonation_template_v1','starcraft_tmg_wave4_detonation_outside_v1','starcraft_tmg_wave4_detonation_overwatch_v1','starcraft_tmg_wave4_overwatch_coexistence_v1','starcraft_tmg_wave4_detonation_khassar_web_source_v1','starcraft_tmg_wave4_detonation_declaration_v1'].includes(sourceResult.schema)?await loadWave4StukovUnitInputs(root)
  :sourceResult.schema==='starcraft_tmg_wave4_virus_creep_native_v1'?await loadWave4VirusEffectsInputs(root):await loadWave4TurretInputs(root);
const rooms=new Map();
let droneInputs;
const ephemeralPort=process.argv.includes('--ephemeral-port');
const service={liveEnabled:false,scope:'Wave4 source-bound Native successors; scoped local Web acceptance',rooms:[],
  ...(ephemeralPort?{ephemeralPort:true}:{})};
const specsPath=process.argv.slice(5).find(arg=>!arg.startsWith('--'));
const specs=specsPath?await read(path.resolve(specsPath))
  :disengageSource&&process.argv.includes('--disengage-last')
  ?sourceResult.results.filter(row=>row.kind==='last'&&row.use).map(proof=>({
    id:proof.id,definitionId:'unit:'+proof.unitKey+'/detonation-any-phase@1',
    flow:'detonation-disengage-initiation',initial:true,
    minimumSourceRevision:proof.trace.find(row=>row.actionType==='disengage').revision-1,
    ...(proof.unitKey==='infested_marine'?{phoneSide:'player1'}:{}),
  })) :sourceResult.schema==='starcraft_tmg_wave4_detonation_target_v1'&&process.argv.includes('--trooper-target')
  ?sourceResult.results.filter(row=>row.unitKey==='infested_trooper'&&!row.useDark).map(proof=>({
    id:proof.id,flow:'detonation-target',definitionId:'unit:infested_trooper/detonation-any-phase@1',
    minimumContinuationDepth:1,phoneSide:'player2',
  })) :sourceResult.schema==='starcraft_tmg_wave4_detonation_declaration_v1'&&process.argv.includes('--trooper-declaration')
  ?sourceResult.results.filter(row=>row.unitKey==='infested_trooper').map(proof=>({
    id:proof.id,flow:proof.numeric?'detonation-declaration':'detonation-template',
    definitionId:'unit:infested_trooper/detonation-any-phase@1',minimumContinuationDepth:1,phoneSide:'player2',
    ...(proof.numeric?{}:{declarationDefinitionId:'unit:siege_tank/'+proof.id+'-assault-phase@1'}),
  })) :stormPhotonSource&&process.argv.includes('--trooper-storm')
  ?sourceResult.results.filter(row=>row.kind==='storm'&&row.unitKey==='infested_trooper'&&row.use).map(proof=>({
    id:proof.id,flow:'detonation-storm-photon',definitionId:'unit:infested_trooper/detonation-any-phase@1',
    minimumContinuationDepth:1,phoneSide:'player2',
  })) :stormPhotonSource&&process.argv.includes('--marine-photon')
  ?sourceResult.results.filter(row=>row.kind==='photon'&&row.unitKey==='infested_marine'&&row.use).map(proof=>({
    id:proof.id,flow:'detonation-storm-photon',definitionId:'unit:infested_marine/detonation-any-phase@1',
    minimumContinuationDepth:1,phoneSide:'player1',
  })) :delayedSource&&process.argv.includes('--trooper-bile')
  ?sourceResult.results.filter(row=>row.kind==='bile'&&row.unitKey==='infested_trooper'&&row.use).map(proof=>({
    id:proof.id,flow:'detonation-delayed',definitionId:'unit:infested_trooper/detonation-any-phase@1',
    minimumContinuationDepth:1,phoneSide:'player2',requireOriginalSourceDeath:true,
  })) :delayedSource&&process.argv.includes('--marine-drone')
  ?sourceResult.results.filter(row=>row.kind==='drone'&&row.unitKey==='infested_marine'&&row.use).map(proof=>({
    id:proof.id,flow:'detonation-delayed',definitionId:'unit:infested_marine/detonation-any-phase@1',
    minimumContinuationDepth:1,phoneSide:'player2',requireOriginalSourceDeath:true,
  })) :sourceResult.schema==='starcraft_tmg_wave4_detonation_outside_v1'&&process.argv.includes('--trooper-seeker')
  ?sourceResult.results.filter(row=>row.unitKey==='infested_trooper'&&row.use).map(proof=>({
    id:proof.id,flow:'detonation-outside',definitionId:'unit:infested_trooper/detonation-any-phase@1',
    minimumSourceRevision:proof.windows.find(row=>row.kind==='before_casualty_batch').revision,phoneSide:'player2',
  })) :sourceResult.schema==='starcraft_tmg_wave4_bio_kill_switch_v1'&&process.argv.includes('--trooper-bio-kill-switch')
  ?sourceResult.results.filter(row=>row.targetKey==='infested_trooper'&&row.use).map(proof=>({
    id:proof.id,flow:'bio-kill-switch',definitionId:'unit:infested_trooper/detonation-any-phase@1',
    minimumSourceRevision:proof.trace.find(row=>row.definitionId==='unit:infested_trooper/detonation-any-phase@1').revision-1,
    phoneSide:'player2',
  })) :firebatMeleeSource
  ?[{id:'firebat-flamer-melee',flow:'firebat-flamer-melee',initial:true,phoneSide:'player1'}]
  :firebatFlamerSource
  ?[{id:'firebat-flamer',flow:'firebat-flamer',initial:true,phoneSide:'player1'}]
  :phasePrismSource
  ?sourceResult.results.map(proof=>({
    id:'phase-prism-'+(proof.wounded?'wall-wounded':proof.id),sourceCaseId:proof.id,definitionId:sourceResult.definitionId,
    flow:'phase-prism',phoneSide:'player2',minimumSourceRevision:proof.prismRevision-1,
    phasePrism:{actorId:proof.actorId,targetPieceId:proof.targetPieceId,withWall:proof.withWall,wounded:Boolean(proof.wounded)},
  }))
  :fireWallRoachlingSource
  ?sourceResult.results.filter(row=>row.replanRevision).map(proof=>({
    id:'fire-wall-roachling',sourceCaseId:proof.id,definitionId:sourceResult.definitionId,placementDefinitionId:sourceResult.definitionId,
    flow:'fire-wall-roachling',phoneSide:'player2',expectedChildId:proof.childId,summonSetWaitingRevision:proof.replanRevision-1,
  }))
  :fireWallMorphSource
  ?sourceResult.results.filter(row=>row.damageBeforePlacementAndSourceRemoval).map(proof=>({
    id:'fire-wall-morph',sourceCaseId:proof.id,definitionId:sourceResult.definitionId,placementDefinitionId:sourceResult.definitionId,
    flow:'fire-wall-morph',phoneSide:'player2',expectedChildId:proof.childId,sourceModelId:proof.sourceModelId,
    ...(proof.lastModelWitness?{lastMorphSource:proof.lastModelWitness}:{}),
  }))
  :fireWallGeneratedSetSource
  ?sourceResult.results.filter(proof=>proof.withWall).map(proof=>({
    id:(fireWallSpecialSetSource?'fire-wall-special-set-':'fire-wall-summon-')+proof.id,
    sourceCaseId:proof.id,definitionId:sourceResult.definitionId,placementDefinitionId:proof.definitionId,
    flow:fireWallSpecialSetSource?'fire-wall-special-set':'fire-wall-summon',phoneSide:'player2',
    ...(sourceResult.holoDecoy ? { holoDecoy: true } : {}),
    expectedChildId:proof.childId,...(fireWallSpecialSetSource?{specialSetPayment:proof.paymentType}:{}),
  })):fireWallSetSource
  ?sourceResult.results.filter(proof=>(proof.placementResumed||fireWallRespawnSource)&&proof.withWall!==false).map(proof=>({
    id:'fire-wall-set-'+proof.id,sourceCaseId:proof.id,definitionId:sourceResult.definitionId,
    placementDefinitionId:proof.definitionId,paidWith:proof.paidWith,flow:'fire-wall-set',phoneSide:'player2',
    ...(proof.entryFromReserves?{entryFromReserves:true}:{}),
    ...(proof.onTableReplanVerified?{onTableSetReplan:{waitingRevision:proof.replanRevision-1,
      oldLeaderId:proof.casualtyModelIds[0],newLeaderId:proof.replacementLeaderId}}
      :proof.replacementLeaderId?{reserveSetReplan:true}:{}),
    ...(fireWallRespawnSource?{respawnSet:true,originalContactModelId:proof.originalContactModelId,
      expectedRespawnedModelId:proof.returnedId,expectedRespawnUnitDestroyed:proof.destroyedBeforePlacement,
      ...(proof.replacementContactModelId?{replacementContactModelId:proof.replacementContactModelId}:{})}:{}),
    ...(proof.anchorPieceId?{anchorPieceId:proof.anchorPieceId,anchorModelId:proof.anchorModelId}:{}),
    ...(proof.nonEntryEdge?{nonEntryEdge:proof.nonEntryEdge}:{}),...(proof.protossWarpGate?{protossWarpGate:true}:{}),
  })):fireWallCloseRanksSource
  ?sourceResult.results.filter(proof=>proof.actualFightResolved).map(proof=>({
    id:proof.displacedAfterWallBeforeFight?'fire-wall-close-ranks-displacement':proof.replanRevision?'fire-wall-close-ranks-replan':'fire-wall-close-ranks',
    sourceCaseId:proof.id,definitionId:sourceResult.definitionId,flow:'fire-wall-close-ranks',phoneSide:'player2',
    ...(proof.replanRevision?{fireWallCloseRanksReplan:{waitingRevision:proof.replanRevision-1,
      oldLeaderId:proof.originalLeaderId,newLeaderId:proof.replacementLeaderId}}:{}),
    ...(proof.displacedAfterWallBeforeFight?{fireWallCloseRanksDisplacement:{waitingRevision:proof.movementRevision-1,
      tokenId:proof.displacedTokenId}}:{}),
  })):fireWallOverlapSource
  ?sourceResult.results.map(proof=>({
    id:'fire-wall-overlap-'+proof.id,sourceCaseId:proof.id,definitionId:sourceResult.definitionId,
    flow:proof.placementDefinitionId?'fire-wall-set':'fire-wall-overlap',wallOverlap:true,
    phoneSide:proof.choosingSideKey??'player1',motionActionType:proof.placementDefinitionId?'resolve_relocation_ability':'move',
    ...(proof.placementDefinitionId?{placementDefinitionId:proof.placementDefinitionId,paidWith:proof.paidWith}:{}),
    chosenTokenId:proof.chosenTokenId,retainedTokenId:proof.retainedTokenId,
    expectedWallSourceSideKey:proof.sourceSideKey,destroyedBeforeMovement:proof.destroyedBeforeMovement,
  })):fireWallDeployDisengageSource
  ?sourceResult.results.filter(proof=>proof.movementResumed).map(proof=>({
    id:'fire-wall-'+(proof.replan?proof.id:proof.actionType),sourceCaseId:proof.id,definitionId:sourceResult.definitionId,
    flow:'fire-wall-deploy-disengage',motionActionType:proof.actionType,phoneSide:'player2',
    ...(proof.replan?{fireWallMotionReplan:proof.replan}:{}),
  })):fireWallChargeReplanSource?sourceResult.results.filter(proof=>proof.replanRevision).map(proof=>({
    id:'fire-wall-charge-terran-replan',sourceCaseId:proof.id,definitionId:sourceResult.definitionId,flow:'fire-wall-charge',
    phoneSide:'player2',fireWallChargeReplan:{waitingRevision:proof.replanRevision-1,chargeRoll:proof.chargeRoll},
  })):fireWallChargeSource?[
  {id:'fire-wall-charge',sourceCaseId:'survivor',definitionId:sourceResult.definitionId,flow:'fire-wall-charge',phoneSide:'player2'},
]:fireWallMovementSource?[
  {id:'fire-wall-movement',definitionId:sourceResult.definitionId,flow:'fire-wall-movement',phoneSide:'player2',
    requiredPendingKey:'pendingOfficialFireWallMovement'},
]:fireWallPlacementSource?[
  {id:'fire-wall-placement',definitionId:sourceResult.definitionId,flow:'fire-wall-placement',phoneSide:'player1',
    minimumSourceRevision:2},
]:slayerPlacementSource?sourceResult.results.map((proof,index)=>({
  id:proof.roomId.replace('wave4-slayer-multi-','slayer-place-'),sourceCaseId:proof.roomId,definitionId:proof.definitionId,
  flow:'slayer-placement',phoneSide:index===0?'player1':'player2',
})):scarabInfestedDetonationSource?sourceResult.results.map(proof=>({
  id:'scarab-infested-detonation',sourceCaseId:proof.id,definitionId:proof.infestedDetonationWitness.definitionId,
  flow:'scarab-infested-detonation',phoneSide:'player2',minimumSourceRevision:proof.infestedDetonationWitness.reactionRevision-1,
  originalScarabDetonation:proof.infestedDetonationWitness,
})):scarabDetonationSource&&sourceResult.linkedTriggerPair?sourceResult.results.map(proof=>{
  const charge=proof.definitionId.includes('/explosive-charge-');
  return {id:charge?'solarite-scarab-explosive-charge':'phasing-scarab-proximity',sourceCaseId:proof.id,definitionId:proof.definitionId,
    flow:charge?'scarab-explosive-charge':'scarab-proximity',
    phoneSide:scarabWebTrigger?(charge?'player1':'player2'):(charge?'player2':'player1'),
    ...(scarabWebTrigger?{scarabTriggerActionType:charge?'resolve_charge':'finish_activation'}:{})};
}):scarabDetonationSource?[
  {id:'phasing-scarab-proximity',sourceCaseId:'phasing_scarab-proximity-detonation',
    definitionId:'unit:phasing_scarab/proximity-detonation-assault-phase@1',flow:'scarab-proximity',phoneSide:'player1'},
]:slayerSeekSource?sourceResult.results.map((proof,index)=>({
  id:'slayer-seek-'+proof.id,sourceCaseId:proof.id,definitionId:sourceResult.definitionId,
  flow:'slayer-seek',phoneSide:index===0?'player1':'player2',
})):talDarimVariantSource?[
  {id:'proxy-pylon',definitionId:'card:tal_darim/proxy-pylon-any@1',flow:'tal-darim-variant',phoneSide:'player1',minimumSourceRevision:2},
  {id:'slayer-blink',definitionId:'unit:slayer__stalker_/blink-movement-phase@1',flow:'tal-darim-variant',phoneSide:'player2',minimumSourceRevision:3},
]:talDarimOverwatchSource?[
  {id:'tal-darim-overwatch',definitionId:'unit:tal_darim_pylon/overwatch-assault-phase@1',flow:'tal-darim-overwatch',phoneSide:'player1'},
]:talDarimConduitSource?[
  {id:'tal-darim-warp-conduit',definitionId:sourceResult.definitionId,flow:'tal-darim-warp-conduit',phoneSide:'player1'},
]:reaverSiegeSource?sourceResult.results.slice(0,2).map((proof,index)=>({
  id:'siege-'+proof.variant,sourceCaseId:proof.variant,definitionId:proof.siege.definitionId,
  flow:'reaver-siege',phoneSide:index===0?'player1':'player2',minimumSourceRevision:proof.actions.indexOf('resolve_relocation_ability'),
})):scarabTimedLifeSource?sourceResult.results.map((proof,index)=>({
  id:'timed-life-'+proof.variant,sourceCaseId:proof.variant,definitionId:proof.roundEnd.definitionId,
  flow:'scarab-timed-life',phoneSide:index%2===0?'player1':'player2',
  minimumSourceRevision:proof.actions.indexOf('resolve_unit_timed_life'),
})):reaverSummonSource?[
  {id:'scarab-move',sourceCaseId:'scarab',definitionId:'unit:reaver/scarab-movement-phase@1',
    flow:'reaver-summon',phoneSide:'player1',minimumSourceRevision:2},
  {id:'scarab-decline',sourceCaseId:'solarite-scarab',definitionId:'unit:reaver/solarite-scarab-movement-phase@1',
    flow:'reaver-summon',phoneSide:'player2',minimumSourceRevision:2,declineChildMove:true},
]:[
  {id:'infected-ordinary-move',initial:true},
  {id:'clean-blink',initial:true},
  {id:'clean-recall',initial:true},
  {id:'growing-restoration-exception',definitionId:'unit:infested_missile_turret/infestation-any-phase@1'},
];
assert.ok(Array.isArray(specs)&&specs.length&&specs.every(spec=>typeof spec.id==='string'&&(spec.initial||typeof spec.definitionId==='string')));
for(const spec of specs) {
  const proof=talDarimGeometrySource?sourceResult:sourceResult.results.find(row=>firebatMeleeSource
    ?row.nativeColdReplay&&!row.closeRanks:firebatFlamerSource
    ?row.kind==='ranged'&&row.attack?.coldReplay:fireWallMovementSource
    ?row.originalPathAutoResumed&&row.casualtyModelCount>0:fireWallPlacementSource
    ?row.purchased&&row.actualPaidPlacement:slayerPlacementSource
    ?(spec.sourceCaseId?row.roomId===spec.sourceCaseId:row.definitionId===spec.definitionId):(row.id||row.variant)===(spec.sourceCaseId||spec.id)||row.definitionId==='card:'+spec.id+'/stukov-s-creep-any@1');
  assert.ok(proof?.coldReplay||firebatFlamerSource&&proof?.attack?.coldReplay||firebatMeleeSource&&proof?.nativeColdReplay
    ||(reaverSource||talDarimGeometrySource||directedWitness)&&proof?.readOnlyColdReplay);
  const inputs=delayedSource&&proof.kind==='drone'
    ?(droneInputs ||= await loadWave4StukovUnitInputsV3(root)):baseInputs;
  const sourceDirectory=path.join(root,proof.directoryRef||proof.runRef);
  assert.ok(sourceDirectory.startsWith(path.join(root,'build/wave4-web')+path.sep));
  const sourceAuthority=await read(path.join(sourceDirectory,'authority.json'));
  const scope=await read(path.join(sourceDirectory,'scope.json'));
  const source=await bindWave4TurretRoom({inputs,state:sourceAuthority.state,...scope,
    ...(slayerPlacementSource?{humanConfirmed:true}:{}),
    directory:path.join(directory,'source-bindings',spec.id)});
  const nativeSource=source.open({readOnly:true,directory:sourceDirectory});
  let prefix,prefixReceipts,sourceDisengagePlan,sourceConsumeParameters,sourceParameters,sourceStandardMoveParameters,fireWallCasualtyIndex,fireWallMovingUnitId,fireWallFightParameters,fireWallFightProfileKey,scarabAttackName,sourceRespawnReplanParameters;
  let scarabTriggerParameters;
  try {
    await nativeSource.restoreDependencies(proof.roomId,sourceAuthority);
    const bundle=await nativeSource.store.loadReplayBundle(proof.roomId);
    const journal=bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    if(firebatAttackSource){
      const declaration=journal[0]?.action?.sourceAction;
      assert.equal(declaration?.actionType,firebatMeleeSource?'firebat_flamer_fight':'firebat_flamer_attack');
      if(firebatMeleeSource)assert.equal(scope.runtimeOptions.includeFirebatFlamerFight,true);
      else assert.equal(declaration.coverageReceiptHash,proof.queryReceiptHash);
      sourceParameters=declaration.canonicalParameters;
    }
    if(reaverSummonSource){
      const unwrap=action=>{while(action.sourceAction)action=action.sourceAction;return action;};
      const actions=journal.map(row=>unwrap(row.action));
      sourceParameters=actions.find(action=>action.definitionId===spec.definitionId)?.unitLifecyclePlan?.canonicalParameters;
      sourceStandardMoveParameters=actions.find(action=>action.actionType==='move'&&action.pieceId===proof.childId)?.parameters;
      assert.ok(sourceParameters?.placementPlan&&(proof.declined||sourceStandardMoveParameters?.path),'REAVER_SIGNED_SUMMON_INTENT_REQUIRED');
    }else if(phasePrismSource){
      const receipt=journal[proof.prismRevision-1];
      let action=receipt.action;
      while(action&&!action.unitLifecyclePlan)action=action.sourceAction;
      assert.equal(action?.definitionId,spec.definitionId);
      assert.equal(receipt.applyingSeatKey,spec.phoneSide);
      assert.ok(receipt.refereeSignature);
      sourceParameters=action.unitLifecyclePlan.canonicalParameters;
      assert.equal(sourceParameters.activeUnitId,proof.actorId);
      assert.equal(sourceParameters.targetUnitId,proof.targetPieceId);
    }else if(fireWallChargeSource){
      const receipt=journal[proof.boundaryRevision-1];
      assert.ok(receipt.events.some(event=>event.type==='fire_wall_triggered_before_movement'&&event.chargeResolutionPlanHash));
      const replan=spec.fireWallChargeReplan;
      const movementReceipt=replan?journal[replan.waitingRevision]:receipt;
      if(replan){
        assert.equal(movementReceipt.applyingSeatKey,spec.phoneSide);
        assert.ok(movementReceipt.confirmationProofHash&&movementReceipt.refereeSignature);
        assert.ok(journal[replan.waitingRevision-1].events.some(event=>event.type==='fire_wall_movement_replan_required'));
      }
      let action=movementReceipt.action;
      while(action&&!action.chargeResolutionPlan)action=action.sourceAction;
      sourceParameters=action?.chargeResolutionPlan?.canonicalParameters;
      assert.equal(sourceParameters?.outcome,'success');
    }else if(fireWallDeployDisengageSource||fireWallOverlapSource){
      const receipt=journal[proof.boundaryRevision-1];
      if(fireWallOverlapSource){
        assert.ok(receipt.events.some(event=>event.type==='fire_wall_source_choice_opened'
          &&event.tokenIds.includes(spec.chosenTokenId)&&event.tokenIds.includes(spec.retainedTokenId)));
        assert.ok(journal[proof.choiceRevision-1]?.events.some(event=>event.type==='fire_wall_source_chosen'&&event.chosenTokenId===spec.chosenTokenId));
      }else assert.ok(receipt.events.some(event=>event.type==='fire_wall_triggered_before_movement'));
      const motionReceipt=spec.fireWallMotionReplan?journal[spec.fireWallMotionReplan.waitingRevision]:receipt;
      let action=motionReceipt.action;
      while(action&&!action.spatialPlan&&!(fireWallOverlapSource&&action.relocationPlan))action=action.sourceAction;
      assert.equal(action?.actionType,spec.motionActionType);
      sourceParameters=(action.spatialPlan??action.relocationPlan).canonicalParameters;
      if(spec.fireWallMotionReplan)assert.equal(sourceParameters.leadingModelId,spec.fireWallMotionReplan.newLeaderId);
      fireWallMovingUnitId=action.pieceId;
      assert.ok(fireWallMovingUnitId&&(sourceParameters?.path?.length
        ||fireWallOverlapSource&&sourceParameters?.placements?.length));
    }else if(fireWallCloseRanksSource){
      const receipt=journal[proof.boundaryRevision-1];
      assert.ok(receipt.events.some(event=>event.type==='fire_wall_triggered_before_movement'&&event.fightPlanHash));
      let action=receipt.action;
      while(action&&!action.meleePlan)action=action.sourceAction;
      assert.ok(action?.meleePlan.closeRanksGeometry);
      sourceParameters=action.meleePlan.canonicalParameters;
      fireWallMovingUnitId=action.pieceId;
      fireWallFightProfileKey=action.meleePlan.profileKey;
      const replan=spec.fireWallCloseRanksReplan;
      const displacement=spec.fireWallCloseRanksDisplacement;
      const continuation=journal[replan?.waitingRevision??displacement?.waitingRevision??proof.movementRevision];
      let followup=continuation?.action;
      while(followup&&!followup.fireWallFightContinuation)followup=followup.sourceAction;
      fireWallFightParameters=followup?.fireWallFightContinuation?.parameters;
      assert.equal(fireWallFightParameters?.closeRanksMode,replan||displacement?'move':'decline');
      if(replan){
        assert.equal(continuation.applyingSeatKey,spec.phoneSide);
        assert.ok(continuation.refereeSignature);
        assert.equal(sourceParameters.leadingModelId,replan.oldLeaderId);
        assert.equal(fireWallFightParameters.leadingModelId,replan.newLeaderId);
        assert.deepEqual(fireWallFightParameters.path,[proof.replacementPosition]);
        assert.ok(journal[replan.waitingRevision-1].events.some(event=>event.type==='fire_wall_movement_replan_required'));
      }
      if(displacement){
        assert.equal(continuation.applyingSeatKey,spec.phoneSide);
        assert.ok(continuation.refereeSignature);
        assert.deepEqual(fireWallFightParameters.tokenDisplacements.map(row=>row.tokenId),[displacement.tokenId]);
        assert.ok(continuation.events.some(row=>row.type==='battlefield_token_displaced'&&row.tokenId===displacement.tokenId));
      }
    }else if(fireWallSetSource){
      const receipt=journal[proof.boundaryRevision-1];
      assert.ok(receipt.events.some(event=>event.type==='fire_wall_triggered_before_movement'
        &&(event.relocationDefinitionId??event.protossDefinitionId??event.respawnDefinitionId)===spec.placementDefinitionId));
      const replan=spec.onTableSetReplan;
      const intentReceipt=replan?journal[replan.waitingRevision]:receipt;
      if(replan){
        assert.equal(intentReceipt.applyingSeatKey,spec.phoneSide);
        assert.ok(intentReceipt.refereeSignature);
        const priorEvents=journal.slice(0,replan.waitingRevision).flatMap(row=>row.events);
        assert.equal(priorEvents.filter(event=>event.type==='relocation_resource_paid').length,1);
        assert.ok(priorEvents.some(event=>event.type==='automatic_hits_damage'&&event.casualtyModelIds.includes(replan.oldLeaderId)));
        assert.ok(priorEvents.some(event=>event.type==='fire_wall_set_replan_required'));
      }
      let action=intentReceipt.action;
      while(action&&!action.relocationPlan&&!action.protossUniquePlan&&!action.unitLifecyclePlan)action=action.sourceAction;
      assert.equal(action?.definitionId,spec.placementDefinitionId);
      sourceParameters=(action.relocationPlan??action.protossUniquePlan??action.unitLifecyclePlan).canonicalParameters;
      fireWallMovingUnitId=action.pieceId;
      if(replan){
        assert.equal(sourceParameters.leadingModelId,replan.newLeaderId);
        assert.deepEqual(sourceParameters.placements.map(row=>row.modelId),[replan.newLeaderId]);
        assert.equal(sourceParameters.paymentCardInstanceIds,undefined);
      }
      if(spec.replacementContactModelId){
        let followup=journal.find(row=>row.events.some(event=>event.type==='fire_wall_set_resumed'
          &&event.originalRespawnPlanHash===action.unitLifecyclePlan.planHash))?.action;
        while(followup&&!followup.fireWallSetParentHash)followup=followup.sourceAction;
        sourceRespawnReplanParameters=followup?.sourceAction?.unitLifecyclePlan?.canonicalParameters;
        assert.equal(sourceRespawnReplanParameters?.placementPlan.placements[0].contactModelId,spec.replacementContactModelId);
      }
    }else if(fireWallRoachlingSource){
      const replan=journal[proof.replanRevision-1],afterHits=journal[proof.replanRevision-2];
      const trigger=journal[proof.boundaryRevision-1];
      assert.ok(trigger.events.some(event=>event.type==='fire_wall_triggered_before_movement'
        &&event.summonDefinitionId===spec.definitionId&&event.pieceId===spec.expectedChildId));
      assert.ok(afterHits.events.some(event=>event.type==='fire_wall_set_replan_required'&&event.pieceId===spec.expectedChildId));
      assert.ok(replan.events.some(event=>event.type==='fire_wall_set_resumed'&&event.originalSummonPlanHash));
      let action=replan.action;
      while(action&&!action.unitLifecyclePlan)action=action.sourceAction;
      assert.equal(action?.definitionId,spec.definitionId);
      const {parentContactModelId,placementPlan}=action.unitLifecyclePlan.canonicalParameters;
      sourceParameters={parentContactModelId,placementPlan:{leadingModelId:placementPlan.leadingModelId,
        placements:placementPlan.placements.map(({modelId,xMilliInches,yMilliInches,rotationDegrees})=>
          ({modelId,xMilliInches,yMilliInches,rotationDegrees}))}};
      fireWallMovingUnitId=action.pieceId;
    }else if(fireWallGeneratedSetSource){
      const receipt=journal[(proof.morphRevision??proof.boundaryRevision)-1];
      assert.ok(receipt.events.some(event=>event.type==='fire_wall_triggered_before_movement'
        &&(event.morphDefinitionId??event.specialSetDefinitionId??event.summonDefinitionId)===spec.placementDefinitionId
        &&event.pieceId===spec.expectedChildId));
      let action=receipt.action;
      while(action&&!action.unitLifecyclePlan)action=action.sourceAction;
      assert.equal(action?.definitionId,spec.placementDefinitionId);
      sourceParameters=action.unitLifecyclePlan.canonicalParameters;
      fireWallMovingUnitId=action.pieceId;
    }else if(fireWallMovementSource){
      fireWallCasualtyIndex=journal.findIndex(receipt=>receipt.events.some(event=>event.type==='fire_wall_movement_resumed'));
      assert.ok(fireWallCasualtyIndex>0);
      let action=journal[fireWallCasualtyIndex].action;
      while(action?.sourceAction)action=action.sourceAction;
      assert.equal(action?.actionType,'choose_automatic_hits_casualties');
      sourceParameters=action.canonicalParameters;
      assert.ok(sourceParameters.casualtySelectionHash||sourceParameters.casualtyModelIds);
    }else if(fireWallPlacementSource){
      let action=journal.find(row=>row.events.some(event=>event.type==='battlefield_asset_created'&&event.assetKind==='fire_wall'))?.action;
      while(action&&!action.characteristicStatusPlan)action=action.sourceAction;
      assert.equal(action?.definitionId,spec.definitionId);
      sourceParameters=action.characteristicStatusPlan.canonicalParameters;
      assert.equal(sourceParameters.positions.length,1);
    }else if(slayerPlacementSource){
      let action=journal.find(row=>row.events.some(event=>event.type==='bloodshard_blink_target_marked'))?.action;
      while(action&&!action.relocationPlan)action=action.sourceAction;
      assert.equal(action?.definitionId,spec.definitionId);
      sourceParameters=action.relocationPlan.canonicalParameters;
      assert.ok(sourceParameters.bloodshardTargetUnitId&&sourceParameters.placements.length===2,'SLAYER_SIGNED_PLACEMENT_REQUIRED');
    }else if(addedCardSource||terranChargeSource||reaverSiegeSource||talDarimVariantSource){
      const unwrap=action=>{while(action.sourceAction||action.attackAction)action=action.sourceAction||action.attackAction;return action;},
        actions=journal.map(r=>unwrap(r.action)),producer=actions.find(a=>a.definitionId===spec.definitionId);
      sourceParameters=producer?.characteristicStatusPlan?.canonicalParameters||producer?.relocationPlan?.canonicalParameters
        ||producer?.battlefieldAssetPlan?.canonicalParameters||producer?.reactionPlan?.canonicalParameters||producer?.unitLifecyclePlan?.canonicalParameters;
      sourceStandardMoveParameters=actions.find(a=>a.actionType==='move'&&a.pieceId==='actor')?.spatialPlan?.canonicalParameters;
      assert.ok(sourceParameters&&(terranChargeSource||reaverSiegeSource||talDarimVariantSource||sourceStandardMoveParameters),'WAVE4_SIGNED_INTENT_PARAMETERS_REQUIRED');
    }
    if(spec.flow==='detonation-disengage-initiation'){let a=journal.find(r=>r.action.actionType==='disengage')?.action;while(a&&!a.spatialPlan)a=a.sourceAction;sourceDisengagePlan=a?.spatialPlan;assert.equal(sourceDisengagePlan?.spatialPlanHash,proof.originalPlanHash);}
    if(['consume-plague-initiation','consume-dark-swarm-initiation'].includes(spec.flow)){
      let a=journal.find(r=>r.action.actionType===(spec.flow==='consume-plague-initiation'?'cast_plague':'resolve_reaction_family_ability')
        &&JSON.stringify(r.action).includes(spec.definitionId))?.action;
      while(a&&!a.plaguePlan&&!a.reactionPlan)a=a.sourceAction;
      sourceConsumeParameters=a?.plaguePlan?.canonicalParameters||a?.reactionPlan?.canonicalParameters;assert.ok(sourceConsumeParameters?.sacrificeModelId);
    }
    const actionHasDefinition=(action,definitionId)=>Boolean(action&&(action.definitionId===definitionId
      ||actionHasDefinition(action.sourceAction,definitionId)));
    const conduitDeployRow=talDarimConduitSource?journal.findIndex(receipt=>receipt.events.some(event=>event.entrySource?.definitionId===spec.definitionId)):-1;
    if(talDarimConduitSource){
      assert.ok(conduitDeployRow>=0,'TAL_DARIM_CONDUIT_SIGNED_USE_REQUIRED');
      let action=journal[conduitDeployRow].action;
      while(action&&!action.spatialPlan)action=action.sourceAction;
      assert.equal(action?.spatialPlan?.entrySource?.definitionId,spec.definitionId);
      sourceParameters=action.spatialPlan.canonicalParameters;
    }
    const seekRow=slayerSeekSource?journal.findIndex(receipt=>receipt.events.some(event=>event.seekBloodshedAuthorization)):-1;
    if(slayerSeekSource){
      assert.ok(seekRow>0,'SLAYER_SEEK_SIGNED_MOVEMENT_REQUIRED');
      let action=journal[seekRow].action;
      while(action&&!action.reactionPlan)action=action.sourceAction;
      sourceParameters=action?.reactionPlan?.canonicalParameters;
      assert.ok(sourceParameters?.seekBloodshedMoveHash,'SLAYER_SEEK_SIGNED_INTENT_REQUIRED');
    }
    const scarabTriggerRow=scarabDirectAttackSource?journal.findIndex(receipt=>receipt.events.some(event=>
      event.type==='scarab_detonation_attack_required'&&event.opportunities.some(option=>option.definitionId===spec.definitionId))):-1;
    if(scarabDirectAttackSource){
      const trigger=spec.definitionId.includes('/explosive-charge-')?'charge_succeeded':'unit_activation_finished';
      assert.ok(scarabTriggerRow>=0&&journal[scarabTriggerRow].events.some(event=>event.type===trigger),
        'SCARAB_SIGNED_TRIGGER_REQUIRED');
      if(spec.scarabTriggerActionType==='resolve_charge'){
        let resolution=journal[scarabTriggerRow].action;
        while(resolution&&!resolution.chargeResolutionPlan)resolution=resolution.sourceAction;
        scarabTriggerParameters=resolution?.chargeResolutionPlan?.canonicalParameters;
        assert.equal(scarabTriggerParameters?.outcome,'success');
      }
      scarabAttackName=journal.slice(scarabTriggerRow+1).flatMap(receipt=>receipt.events)
        .find(event=>event.type==='close_combat_attack')?.weaponName;
      assert.ok(scarabAttackName);
      let action=journal[scarabTriggerRow+1]?.action;
      while(action&&!action.meleePlan)action=action.sourceAction||action.attackAction;
      assert.equal(action?.meleePlan?.scarabDetonation?.definitionId,spec.definitionId);
      sourceParameters=action.meleePlan.canonicalParameters;
    }
    const waitingRevision=spec.fireWallChargeReplan?.waitingRevision??spec.fireWallMotionReplan?.waitingRevision??spec.onTableSetReplan?.waitingRevision
      ??spec.fireWallCloseRanksReplan?.waitingRevision??spec.fireWallCloseRanksDisplacement?.waitingRevision??spec.summonSetWaitingRevision;
    const hintedPrefix=waitingRevision??((fireWallChargeSource||fireWallDeployDisengageSource||fireWallCloseRanksSource||fireWallSetSource||fireWallGeneratedSetSource||fireWallOverlapSource)?(proof.morphRevision??proof.boundaryRevision)-1:fireWallMovementSource?fireWallCasualtyIndex:scarabTriggerRow>=0?scarabTriggerRow+(spec.scarabTriggerActionType?0:1):slayerSeekSource?seekRow:talDarimConduitSource?conduitDeployRow:talDarimOverwatchSource?journal.findIndex(receipt=>actionHasDefinition(receipt.action,spec.definitionId))
      :spec.minimumSourceRevision??(spec.minimumContinuationDepth?proof.trace?.find(row=>row.stackDepth>=spec.minimumContinuationDepth)?.revision-1:0));
    if(talDarimOverwatchSource)assert.ok(hintedPrefix>=0,'TAL_DARIM_OVERWATCH_SIGNED_USE_REQUIRED');
    const lastPrefix=spec.scarabTriggerActionType||scarabInfestedDetonationSource||waitingRevision!==undefined?hintedPrefix:journal.length;
    for(let count=Number.isSafeInteger(hintedPrefix)?hintedPrefix:0;count<=lastPrefix;count++) {
      const replay=nativeSource.engine.replay({initialEnvelope:bundle.initialEnvelope,journal:journal.slice(0,count)});
      assert.equal(replay.ok,true);
      const menu = () => source.runtime.enumerate(replay.envelope.state,{matchBinding:replay.envelope.matchBinding});
      if((!spec.minimumContinuationDepth||(replay.envelope.state.officialBeforeCasualtyContinuations?.length||0)>=spec.minimumContinuationDepth)
       &&(!(spec.fireWallMotionReplan||spec.fireWallChargeReplan)||replay.envelope.state.pendingOfficialFireWallMovement?.stage==='replan')
       &&(!(spec.onTableSetReplan||fireWallRoachlingSource)||replay.envelope.state.pendingOfficialFireWallMovement?.stage==='set')
       &&(!(spec.fireWallCloseRanksReplan||spec.fireWallCloseRanksDisplacement)||replay.envelope.state.pendingOfficialFireWallMovement?.stage==='fight'
         &&replay.envelope.state.pendingOfficialFireWallMovement.closeRanksCommitted===false)
       &&(spec.initial || (spec.requiredPendingKey?Boolean(replay.envelope.state[spec.requiredPendingKey]):
        scarabTimedLifeSource ? menu().candidates.some(row=>row.actionType==='resolve_unit_timed_life'
          &&row.sourceAction.definitionId===spec.definitionId&&row.sourceAction.pieceId===proof.childId)
          : talDarimConduitSource ? menu().parameterDomains.some(row=>row.actionType==='deploy'&&row.pieceId==='reserve')
          : (fireWallDeployDisengageSource||fireWallOverlapSource) ? menu().parameterDomains.some(row=>row.actionType===spec.motionActionType
            &&row.pieceId===fireWallMovingUnitId&&(!spec.placementDefinitionId||row.definitionId===spec.placementDefinitionId))
          : fireWallCloseRanksSource ? menu().parameterDomains.some(row=>row.actionType==='fight'
            &&row.pieceId===fireWallMovingUnitId&&row.profileKey===fireWallFightProfileKey)
          : (fireWallSetSource||fireWallGeneratedSetSource) ? menu().parameterDomains.some(row=>row.definitionId===spec.placementDefinitionId
            &&row.pieceId===fireWallMovingUnitId)
          : spec.scarabTriggerActionType ? menu().parameterDomains.some(row=>row.actionType===spec.scarabTriggerActionType)
          : menu().parameterDomains.some(row=>(fireWallChargeSource&&row.actionType==='resolve_charge')||row.definitionId===spec.definitionId
            ||scarabDetonationSource&&row.constraints.scarabDetonation?.definitionId===spec.definitionId)))) {
        prefix=replay.envelope;prefixReceipts=count;break;
      }
    }
  } finally {nativeSource.close();}
  assert.ok(prefix,'SIGNED_VIRUS_PREFIX_REQUIRED:'+spec.id);
  const roomDirectory=path.join(directory,'rooms',spec.id);
  const generatedPrefix=scope.roundControl&&prefix.state.pieces.some(p=>!sourceAuthority.state.pieces.some(prior=>prior.id===p.id));
  const bound=await bindWave4TurretRoom({inputs,state:prefix.state,...scope,directory:roomDirectory,humanConfirmed:true,
    ...(consumeSource||addedCardSource||terranChargeSource||reaverSource||talDarimVariantSource||fireWallGeneratedSetSource?{humanParameterConstraints:true}:{}),
    ...(generatedPrefix?{runtimeInitialState:sourceAuthority.state,expectedNativeRuntimeHash:source.runtime.descriptor.runtimeHash}:{}),
    scenario:{...scope.scenario,kind:'web_from_signed_native_virus_prefix',sourceRoomId:proof.roomId,
      ...(scarabTimedLifeSource ? {verifiedScarabTimedLifePrefix:true} : {}),
      ...(reaverSiegeSource ? {verifiedReaverSiegePrefix:true} : {}),
      ...(talDarimVariantSource ? {verifiedTalDarimVariantPrefix:true} : {}),
      ...(talDarimOverwatchSource ? {verifiedTalDarimOverwatchPrefix:true} : {}),
      ...(talDarimConduitSource ? {verifiedTalDarimConduitPrefix:true} : {}),
      ...(fireWallRoachlingSource ? {verifiedRoachlingSummonReplan:true} : {}),
      sourceStateHash:prefix.stateHash,sourceBindingHash:prefix.matchBindingHash,sourcePrefixReceipts:prefixReceipts}});
  const native=bound.open();
  const roomId='product-wave4-web-'+spec.id;
  const credentials=await native.create(roomId,bound.authority);
  const adapter=createStarcraftTmgLevel3HttpAdapter({roomRuntime:native.room,assetRoot:root});
  rooms.set(roomId,{native,adapter});
  const links={};
  for(const side of ['player1','player2']) {
    const issued=await native.room.issueSeatRecovery({roomId,seatToken:credentials[side].seatToken});
    assert.equal(issued.ok,true);links[side]='/room/'+roomId+'#recovery='+encodeURIComponent(issued.recovery.recoveryToken);
  }
  const originalResolutionHash=proof.originalResolutionHash||(['detonation-overwatch','detonation-khassar','detonation-declaration','detonation-template','detonation-target','detonation-delayed','detonation-storm-photon'].includes(spec.flow)?proof.frames?.[0]?.rows?.[0]?.attackResolutionHash:null);
  service.rooms.push({...spec,kind:spec.id,roomId,links,sourcePrefixReceipts:prefixReceipts,
    ...(talDarimConduitSource ? {sourceParameters,entrySource:proof.entrySource} : {}),
    ...(slayerSeekSource ? {sourceParameters,modelsMoved:proof.modelsMoved,distanceMilliInches:proof.distanceMilliInches} : {}),
    ...(slayerSeekSource&&proof.position ? {seekSurface:{position:proof.position,accessPointIds:proof.accessPointIds,
      placements:proof.placements,...(proof.premadeSeedId?{premadeSeedId:proof.premadeSeedId,
        roomFreezeHash:proof.roomFreezeHash,rangedSightProjection:proof.rangedSightProjection}:{})}} : {}),
    ...(scarabDirectAttackSource ? {sourceParameters,scarabAttackName} : {}),
    ...(scarabTriggerParameters ? {scarabTriggerParameters} : {}),
    ...(slayerPlacementSource||firebatAttackSource ? {sourceParameters} : {}),
    ...(fireWallWitness||phasePrismSource ? {sourceParameters} : {}),
    ...(sourceRespawnReplanParameters?{sourceRespawnReplanParameters}:{}),
    ...(fireWallDeployDisengageSource||fireWallCloseRanksSource||fireWallSetSource||fireWallGeneratedSetSource||fireWallOverlapSource ? {fireWallMovingUnitId} : {}),
    ...(fireWallCloseRanksSource ? {fireWallFightParameters,fireWallFightProfileKey} : {}),
    ...(fireWallMovementSource ? {movementActionType:proof.actionType,declaredMotionRevision:proof.boundaryRevision} : {}),
    ...(scarabTimedLifeSource||reaverSiegeSource ? {expectedChildId:proof.childId} : {}),
    ...((addedCardSource||terranChargeSource||reaverSummonSource||reaverSiegeSource||talDarimVariantSource)?{sourceParameters,...(sourceStandardMoveParameters?{sourceStandardMoveParameters}:{})}:{}),
    ...(sourceConsumeParameters?{expectedConsumeParameters:sourceConsumeParameters,expectedCasterId:'defiler',expectedAttackTargetId:'victim',
      expectedCastTargetId:spec.flow==='consume-plague-initiation'?'target':null}:{}),
    ...(spec.flow==='detonation-delayed'?{delayedKind:proof.kind,originalSourceId:proof.sourceId}:{}),
    ...(['detonation-disengage','detonation-disengage-initiation'].includes(spec.flow)?{disengageKind:proof.kind,expectedOriginalPlanHash:proof.originalPlanHash,
      expectedCasualtyModelIds:proof.frames[0].rows[0].casualty.casualtyModelIds,expectedSurvivorModelIds:proof.frames[0].rows[0].casualty.remainingModelIds,
      ...(proof.kind==='last'?{expectedActorSupplyLoss:prefix.state.pieces.find(p=>p.id==='actor').currentSupply}:{}),
      ...(sourceDisengagePlan?{expectedDisengageParameters:sourceDisengagePlan.canonicalParameters}:{}),
      expectedActorLocations:prefix.state.pieces.find(p=>p.id==='actor').models.map(m=>{const target=sourceDisengagePlan?.finalModelPositions.find(p=>p.modelId===m.id);return{id:m.id,xInches:target?target.xMilliInches/1000:m.xInches,yInches:target?target.yMilliInches/1000:m.yInches};})}:{}),
    ...(spec.flow==='detonation-storm-photon'?{continuationKind:proof.kind,originalSourceId:proof.kind==='storm'?'actor':null,counterTargetId:'defender',expectedOriginalSourcePlanHash:proof.originalSourcePlanHash}:{}),
    ...(originalResolutionHash?{expectedOriginalResolutionHash:originalResolutionHash}:{}),
    sourceRoomId:proof.roomId,sourceStateHash:prefix.stateHash,sourceBindingHash:prefix.matchBindingHash});
}
const reply=(response,status=200)=>({status,headers:{'content-type':'application/json'},response});
const server=await createRosterWorkspaceServerV1({root,webRoot,
  dataDirectory:directory,lazyWorkspace:true,liveEnabled:false,port:ephemeralPort||directedWitness||fireWallWitness||firebatAttackSource||phasePrismSource?0:5484,
  productHandler:async request=>{
    const roomId=request.pathname.match(/\/rooms\/([^/]+)/)?.[1];
    const item=rooms.get(roomId);
    if(request.pathname.endsWith('/product/v1/catalogue'))return reply({ok:true,presets:[],setups:[],modes:['human_vs_human'],map:{}});
    if(request.pathname.endsWith('/product/v1/rooms'))return reply({ok:true,rooms:[]});
    if(!item)return request.pathname.startsWith('/starcraft-tmg-level3/')||request.pathname.startsWith('/__')
      ?reply({ok:false,reason:'OFFLINE_VIRUS_SCOPE_ONLY'},404):null;
    if(request.pathname.endsWith('/revision')) {
      const current=await item.native.store.loadRoom(roomId);
      return reply({ok:true,roomId,stateRevision:current.stateRevision,stateHash:current.envelope.stateHash});
    }
    if(request.pathname.endsWith('/provider-key'))return request.method==='GET'
      ?reply({ok:true,provider:{configured:false,usedFor:[],liveEnabled:false}}):reply({ok:false,reason:'LIVE_PROVIDER_DISABLED'},409);
    if(request.pathname.startsWith('/starcraft-tmg-level3/api/v1/'))return item.adapter.handle(request);
    return reply({ok:false,reason:'OFFLINE_VIRUS_SCOPE_ONLY'},404);
  }});
service.origin=server.origin;
await atomicWrite(path.join(directory,'service.private.json'),JSON.stringify(service,null,2)+'\n');
console.log(JSON.stringify({status:'ready',origin:server.origin,rooms:service.rooms.length,liveEnabled:false}));
const shutdown=()=>{for(const item of rooms.values())item.native.close();server.close?.();process.exit(0);};
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
