import {OFFICIAL_GRIFFIN_SUPPORT_DEFINITION_ID, OFFICIAL_POINT_DEFENSE_LASER_DEFINITION_ID, OFFICIAL_PYLON_WARP_IN_DEFINITION_ID, OFFICIAL_QUEEN_SPAWN_CREEP_DEFINITION_ID,
  OFFICIAL_RAPID_INGRESS_DEFINITION_ID, OFFICIAL_RAVEN_DEPLOY_AUTO_TURRET_DEFINITION_ID} from '../../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import {OFFICIAL_AUTO_TURRET_OVERWATCH_DEFINITION_ID} from '../../packages/rule-atoms/official-overwatch-attack-policy-v1.mjs';
import {OFFICIAL_PYLON_INGENUITY_DEFINITION_ID, OFFICIAL_PYLON_WARP_CONDUIT_DEFINITION_ID} from '../../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';
import {OFFICIAL_SABOTAGE_DRONE_PHASE_END_DEFINITION_ID} from '../../packages/product-composition/official-sabotage-drone-phase-end-v1.mjs';
import {OFFICIAL_RAVEN_SHRAPNEL_SHELLS_DEFINITION_ID} from '../../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';

export function bindWave4PvpRosterLifecycleV2({sources, sets, characteristicDefinitionIds, dependencies}) {
  const producers = sources.unitLifecycleDefinitionIds;
  const turret = producers.includes(OFFICIAL_RAVEN_DEPLOY_AUTO_TURRET_DEFINITION_ID);
  const ingress = producers.includes(OFFICIAL_RAPID_INGRESS_DEFINITION_ID);
  const griffin = producers.includes(OFFICIAL_GRIFFIN_SUPPORT_DEFINITION_ID);
  const holo = producers.some(id => id.startsWith('unit:nova_') && id.endsWith('/holo-decoy-movement-phase@1'));
  function add(family, ...ids) {
    sets[family] = [...new Set([...(sets[family] ?? []), ...ids])];
  }
  add('unitLifecycleDefinitionIds', ...producers);
  if (turret) {
    add('structureDefinitionIds', 'unit:auto_turret/structure-any-phase@1');
    add('reactionDefinitionIds', OFFICIAL_AUTO_TURRET_OVERWATCH_DEFINITION_ID);
    add('rangedWeaponDefinitionIds', 'unit:auto_turret/gauss-cannon-assault-phase@1');
    add('unitRoundEndDefinitionIds', 'unit:auto_turret/timed-life-any-phase@1');
    if (sources.selectedIds.includes(OFFICIAL_RAVEN_SHRAPNEL_SHELLS_DEFINITION_ID)) characteristicDefinitionIds.push(OFFICIAL_RAVEN_SHRAPNEL_SHELLS_DEFINITION_ID);
  }
  if (ingress) {
    dependencies.push(OFFICIAL_POINT_DEFENSE_LASER_DEFINITION_ID);
    add('structureDefinitionIds', 'unit:point_defense_drone/structure-any-phase@1');
    add('relocationDefinitionIds', 'unit:point_defense_drone/gliding-any-phase@1');
  }
  if (griffin) {
    add('structureDefinitionIds', 'unit:sabotage_drone/structure-any-phase@1');
    characteristicDefinitionIds.push(OFFICIAL_SABOTAGE_DRONE_PHASE_END_DEFINITION_ID);
  }
  if (producers.includes(OFFICIAL_PYLON_WARP_IN_DEFINITION_ID)) {
    add('structureDefinitionIds', 'unit:pylon/structure-any-phase@1');
    add('battlefieldModifierDefinitionIds', OFFICIAL_PYLON_INGENUITY_DEFINITION_ID, OFFICIAL_PYLON_WARP_CONDUIT_DEFINITION_ID);
  }
  if (holo) {
    dependencies.push('unit:holo_decoy/decoy-any-phase@1');
    characteristicDefinitionIds.push('unit:holo_decoy/lethal-hologram-any-phase@1');
    add('unitRoundEndDefinitionIds', 'unit:holo_decoy/surprise-any-phase@1', 'unit:holo_decoy/timed-life-any-phase@1');
  }
  const tumor = producers.includes(OFFICIAL_QUEEN_SPAWN_CREEP_DEFINITION_ID);
  return {turret, ingress, griffin, holo, tumor, respawn:producers.some(id=>id.endsWith('/zergling-reconstitution-movement-phase@1'))};
}
