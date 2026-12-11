import {createOfficialArtanisCommanderBundleV2, ARTANIS_COMMANDER_ID} from './official-protoss-unique-family-adapter-v1.mjs';
import {createOfficialTerranFreedomFightersBundleV2, createOfficialTerranMissionSupplyBundleV2, OFFICIAL_MEDIC_FACILITIES_ID} from './official-terran-unique-family-adapter-v1.mjs';
import {createOfficialQueenPsionicLinkSourceV1, OFFICIAL_QUEEN_PSIONIC_LINK_DEFINITION_ID, ZAGARA_PSIONIC_LINK_DEFINITION_ID} from './official-match-lifecycle-family-adapter-v1.mjs';
import {createOfficialDomineeringPresenceSourceBundleV2, OFFICIAL_DOMINEERING_PRESENCE_DEFINITION_ID} from './official-zerg-unique-family-adapter-v1.mjs';
import {JIM_RAYNOR_COMMANDER_DEFINITION_ID, TASSADAR_COMMANDER_DEFINITION_ID, ZAGARA_COMMANDER_DEFINITION_ID, OFFICIAL_OMEGA_NETWORK_CARD_DEFINITION_ID} from './official-selected-roster-ability-runtime-v1.mjs';
import {OFFICIAL_KERRIGAN_TARGETED_ACTIVE_DEFINITION_IDS} from './official-targeted-active-ability-policy-v1.mjs';

const freedom = 'unit:jim_raynor/freedom-fighters-any-phase@1';
const selectedAbilities = new Set([JIM_RAYNOR_COMMANDER_DEFINITION_ID,TASSADAR_COMMANDER_DEFINITION_ID,ZAGARA_COMMANDER_DEFINITION_ID,
  ...OFFICIAL_KERRIGAN_TARGETED_ACTIVE_DEFINITION_IDS,'unit:kerrigan_swarm_raptor__zergling_/leap-assault-phase@1']);
const supportAbilities = new Set([ARTANIS_COMMANDER_ID,freedom,OFFICIAL_MEDIC_FACILITIES_ID,
  OFFICIAL_QUEEN_PSIONIC_LINK_DEFINITION_ID,ZAGARA_PSIONIC_LINK_DEFINITION_ID,OFFICIAL_DOMINEERING_PRESENCE_DEFINITION_ID]);

export function selectOfficialPvpRosterSupportV1(selectedIds,candidates,opening,identities) {
  const selected = selectedIds.filter(id=>selectedAbilities.has(id));
  const support = selectedIds.filter(id=>supportAbilities.has(id));
  const omega = candidates.some(row=>row.factionRecordKey==='tactical_cards:kerrigan_s_swarm');
  if(omega) selected.push(OFFICIAL_OMEGA_NETWORK_CARD_DEFINITION_ID);
  if(selected.length){
    // Preserve existing side capabilities and Combat Shield's activation window in mixed armies.
    const legacy=opening.officialSelectedRosterAbilitySourceBundle;
    const retained=new Set([...(legacy?.passiveBindings ?? []).filter(row=>['commander','zerg_creep','speed_on_creep'].includes(row.effectKind)),
      ...(legacy?.routes ?? []).filter(row=>row.effectKind==='combat_shield')].map(row=>row.sourceFeatureHash));
    selected.push(...identities.filter(row=>retained.has(row.sourceFeatureHash)).map(row=>row.definitionId));
  }
  return {selected:[...new Set(selected)],support,omega};
}

export function installOfficialPvpSupportSourcesV1(state,catalogue,ids) {
  const routes=[];
  if(ids.includes(ARTANIS_COMMANDER_ID)){
    const bundle=createOfficialArtanisCommanderBundleV2(catalogue,false);
    state.officialProtossUniqueFamilySourceBundle=bundle;
    routes.push(...bundle.routes);
  }
  const terran=ids.filter(id=>id===freedom || id===OFFICIAL_MEDIC_FACILITIES_ID);
  if(terran.length){
    const bundle=terran.includes(OFFICIAL_MEDIC_FACILITIES_ID)
      ? createOfficialTerranMissionSupplyBundleV2(catalogue,terran) : createOfficialTerranFreedomFightersBundleV2(catalogue);
    state.officialTerranUniqueFamilySourceBundle=bundle;
    routes.push(...bundle.routes);
  }
  if(routes.length) state.officialContextualSupplyModifierRoutes=[...(state.officialContextualSupplyModifierRoutes ?? []),...routes];
  if(ids.includes(OFFICIAL_QUEEN_PSIONIC_LINK_DEFINITION_ID)) state.officialQueenPsionicLinkSource=createOfficialQueenPsionicLinkSourceV1(catalogue);
  if(ids.includes(OFFICIAL_DOMINEERING_PRESENCE_DEFINITION_ID)) state.officialQueenDomineeringPresenceSourceBundle=createOfficialDomineeringPresenceSourceBundleV2(catalogue);
}
