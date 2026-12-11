import {OFFICIAL_PSIONIC_STORM_DEFINITION_IDS} from './official-psionic-storm-source-rules-v1.mjs';
import {OFFICIAL_FORCE_WALL_DEFINITION_ID,OFFICIAL_TELEKINETIC_PUSH_DEFINITION_ID,OFFICIAL_PSI_LIGHTNING_DEFINITION_ID} from './official-force-wall-v1.mjs';
import {OFFICIAL_BOMBARD_DEFINITION_ID} from './official-bombard-runtime-v1.mjs';

export function selectOfficialPvpAreaAbilitiesV1(ids) {
  const bileId='unit:ravager/corrosive-bile-movement-phase@1';
  const bile=ids.includes(bileId), bombard=ids.includes(OFFICIAL_BOMBARD_DEFINITION_ID);
  const upgrades=ids.filter(id=>['unit:ravager/bloated-bile-ducts-any-phase@1','unit:ravager/potent-bile-assault-phase@1'].includes(id));
  const wall=ids.includes(OFFICIAL_FORCE_WALL_DEFINITION_ID);
  const characteristics=ids.filter(id=>wall && [OFFICIAL_FORCE_WALL_DEFINITION_ID,OFFICIAL_TELEKINETIC_PUSH_DEFINITION_ID,OFFICIAL_PSI_LIGHTNING_DEFINITION_ID].includes(id));
  const storm=ids.filter(id=>OFFICIAL_PSIONIC_STORM_DEFINITION_IDS.includes(id));
  if(storm.some(id=>id.startsWith('unit:high_templar/')))characteristics.push('unit:high_templar/our-minds-as-one-any-phase@1');
  return {bile,bombard,wall,storm,characteristics,sourceIds:[...(bile?[bileId,...upgrades]:[]),...(bombard?[OFFICIAL_BOMBARD_DEFINITION_ID]:[]),
    ...(storm.length?OFFICIAL_PSIONIC_STORM_DEFINITION_IDS:[])],
    roster:{...(bile?{includeCorrosiveBile:true,includeCorrosiveBileDamage:true,
      ...(upgrades.length?{corrosiveBileUpgradeDefinitionIds:upgrades}:{})}:{}),
      ...(bombard?{includeBombardPlacement:true,includeBombardTargeting:true,includeBombardReplacement:true,includeBombardRemovalLifecycle:true}:{}),
      ...(wall?{includeForceWallTraversal:true}:{}),...(storm.length?{includePsionicStormAssaultDamage:true}:{})},
    runtime:{...(bile?{includeHits:true,includeReleaseBileAssaultOrder:!storm.length,includeBilePhysicalPlacement:true}:{}),
      ...(storm.length?{selectedStormDefinitionIds:storm,includePsionicStormSourceRules:true,includePsionicStormGeometryEvidence:true,
        includePsionicStormPhaseEnd:true,includePsionicStormPhaseEndDefence:true,includePsionicStormAssaultDamage:true,includePsionicStormAssaultOrder:true,
        includePsionicStormMovementPass:true,includePsionicStormEquivalentNameOverlap:true,includePsionicStormNamedOverlapChoices:true,
        includePsionicStormAssaultSameName:true,includePsionicStormCast:true,includePsionicStormTokenCleanup:true}:{}),
    }};
}
