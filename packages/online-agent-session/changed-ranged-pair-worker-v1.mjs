import {verifyOfficialAttackProfileCatalogueV1} from '../source-data/official-attack-profile-catalogue-v1.mjs';
import {parentPort} from 'node:worker_threads';
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {applyOfficialPhaseInitiativeV1, enumerateOfficialPhaseInitiativeActionsV1} from '../rule-atoms/official-phase-initiative-executor-v1.mjs';
import {projectOfficialSelectedRosterRangedFirepowerV1, inspectOfficialSelectedRosterRangedTargetGeometryV1} from '../product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';

function inspect({state, stateHash, seat, args}) {
  if (hash(state) !== stateHash) throw Error('snapshot_mismatch');
  const enemy = state.pieces.find(p => p.id === args.enemyUnitId);
  const own = state.pieces.find(p => p.id === args.ownUnitId);
  if (!enemy || !own || enemy.sideKey === seat || own.sideKey !== seat) throw Error('pair_mismatch');
  const choices = enumerateOfficialPhaseInitiativeActionsV1(state, {sideKey:seat}).filter(a => a.isEnabled);
  if (choices.length !== 2 || ![own.sideKey,enemy.sideKey].every(side =>
    choices.some(c => c.chosenFirstActorSideKey === side && c.actionType === 'choose_first_actor'))) throw Error('menu_mismatch');
  const directions = choices.map(choice => {
    const [source,target] = choice.chosenFirstActorSideKey === seat ? [own,enemy] : [enemy,own];
    const next = applyOfficialPhaseInitiativeV1(state, choice).state;
    if (next.activeSideKey !== source.sideKey || next.phase !== 'assault') throw Error('menu_mismatch');
    const profiles = projectOfficialSelectedRosterRangedFirepowerV1(next, source.id).profiles;
    if (!profiles.length) {
      const catalogue = next.officialAttackProfileCatalogue;
      verifyOfficialAttackProfileCatalogueV1(catalogue);
      const key = source.officialUnitRecordKey;
      const noRangedProfile = catalogue.unitRecordKeys.includes(key) &&
        ![...catalogue.profiles,...catalogue.templateProfiles].some(p => p.recordKey === key && p.phase === 'assault');
      return {firstActor:source.sideKey, shooterId:source.id, targetId:target.id, weapons:[],
        relation:noRangedProfile ? 'cannot_target' : 'unknown',
        reason:noRangedProfile ? 'no_ordinary_ranged_weapon' : 'loadout_unresolved'};
    }
    if (profiles.length > 4) throw Error('unsupported_loadout');
    const weapons = profiles.map(p => {
      try {
        const {geometry} = inspectOfficialSelectedRosterRangedTargetGeometryV1({
          state:next, pieceId:source.id, targetUnitId:target.id, profileKey:p.profileKey
        });
        if (!geometry.eligibleAttackerModelIds?.length) throw Error('empty_geometry');
        return {weapon:p.weaponName, relation:'geometry_allows', eligibleModels:geometry.eligibleAttackerModelIds.length};
      } catch (error) {
        const code = String(error.code || error.message).split(':')[0];
        return code === 'SELECTED_RANGED_NO_VISIBLE_TARGET_IN_RANGE'
          ? {weapon:p.weaponName, relation:'cannot_target', ruleCode:code}
          : {weapon:p.weaponName, relation:'unknown',reason:'unsupported_rule_or_data'};
      }
    });
    return {firstActor:source.sideKey, shooterId:source.id, targetId:target.id, weapons,
      relation:weapons.some(w=>w.relation==='geometry_allows') ? 'geometry_allows'
        : weapons.every(w=>w.relation==='cannot_target') ? 'cannot_target' : 'unknown'};
  });
  return {status:'checked', scope:'ordinary_direct_shot', directions, otherTargets:'not_checked'};
}


async function inspectRunWitness({state, stateHash, seat, args}) {
  if (hash(state) !== stateHash) throw Error('snapshot_mismatch');
  const onboard = state.pieces.filter(p => p.isOnField && !p.isDestroyed);
  const own = onboard.find(p => p.id === args.ownUnitId && p.sideKey === seat);
  const enemy = onboard.find(p => p.id === args.enemyUnitId && p.sideKey !== seat);
  if (!own || !enemy || onboard.length !== 2 || ![own,enemy].every(p => p.currentModels === 1 &&
      p.models.length === 1 && !p.activatedPhases?.assault && p.models[0].elevation === 'ground')) {
    return {status:'unknown',reason:'unsupported_board'};
  }
  const choice = enumerateOfficialPhaseInitiativeActionsV1(state,{sideKey:seat}).find(c =>
    c.isEnabled && c.chosenFirstActorSideKey === enemy.sideKey);
  if (!choice) return {status:'unknown',reason:'first_actor_unavailable'};
  const opened = applyOfficialPhaseInitiativeV1(state,choice).state;
  const spatial = await import('../product-composition/official-selected-roster-spatial-action-runtime-v1.mjs');
  const abilities = await import('../product-composition/official-selected-roster-ability-runtime-v1.mjs');
  const domain = spatial.enumerateOfficialSelectedRosterSpatialActionsV1(opened,{sideKey:enemy.sideKey})
    .parameterDomains.find(d => d.pieceId === enemy.id && d.actionType === 'run');
  if (!domain) return {status:'unknown',reason:'no_run_domain'};
  const model = enemy.models[0], target = own.models[0];
  const dx = Math.round((target.xInches-model.xInches)*1000), dy = Math.round((target.yInches-model.yInches)*1000);
  const alongX = Math.abs(dx) >= Math.abs(dy);
  // A single short orthogonal approach. Failure says nothing about other routes.
  const travel = Math.min(3000,domain.constraints.maxDistanceMilliInches,Math.floor(Math.max(Math.abs(dx),Math.abs(dy))/2));
  if (!(travel>0)) return {status:'unknown',reason:'no_probe_distance'};
  const point = {xMilliInches:Math.round(model.xInches*1000)+(alongX?Math.sign(dx)*travel:0),
    yMilliInches:Math.round(model.yInches*1000)+(alongX?0:Math.sign(dy)*travel),elevation:model.elevation,
    supportTerrainIds:model.supportTerrainIds||[],rotationDegrees:model.baseRotationDegrees||0};
  const run = spatial.instantiateOfficialSelectedRosterSpatialActionV1(opened,domain,
    {leadingModelId:model.id,placements:[],path:[point]}).action;
  const moved = spatial.applyOfficialSelectedRosterSpatialActionV1(opened,run).state;
  const finishDomain = abilities.enumerateOfficialSelectedRosterAbilityActionsV1(moved,{sideKey:enemy.sideKey})
    .parameterDomains.find(d=>d.actionType==='finish_activation'&&d.pieceId===enemy.id);
  if (!finishDomain) return {status:'unknown',reason:'handoff_unresolved'};
  const finish = abilities.instantiateOfficialSelectedRosterAbilityActionV1(moved,finishDomain,{}).action;
  const next = abilities.applyOfficialSelectedRosterAbilityActionV1(moved,finish).state;
  if (next.phase!=='assault'||next.activeSideKey!==seat||next.pieces.find(p=>p.id===own.id)?.activatedPhases?.assault) {
    return {status:'unknown',reason:'handoff_unresolved'};
  }
  const profiles = projectOfficialSelectedRosterRangedFirepowerV1(next,own.id).profiles;
  if (profiles.length>4) return {status:'unknown',reason:'unsupported_loadout'};
  for (const p of profiles) {
    try {
      const {geometry} = inspectOfficialSelectedRosterRangedTargetGeometryV1({
        state:next,pieceId:own.id,targetUnitId:enemy.id,profileKey:p.profileKey});
      if (geometry.eligibleAttackerModelIds?.length) return {status:'witness',
        scope:'one_native_run_and_ordinary_shot_geometry',opener:enemy.sideKey,runner:enemy.id,
        endpointMilliInches:[point.xMilliInches,point.yMilliInches],runMilliInches:travel,shooter:own.id,
        target:enemy.id,weapon:p.weaponName,ownActivationUnspent:true,
        condition:'Opponent chooses this Run and finishes; no intervening effect changes the board. The opponent may choose another action.',
        otherRoutes:'not_checked',hitOrDamage:'not_checked'};
    } catch(error) {
      if (String(error.code||error.message).split(':')[0]!=='SELECTED_RANGED_NO_VISIBLE_TARGET_IN_RANGE') throw error;
    }
  }
  return {status:'unknown',reason:'sample_did_not_open_shot',
    ...(profiles.length ? {sampledResponse:'cannot_target',opener:enemy.sideKey,runner:enemy.id,
      endpointMilliInches:[point.xMilliInches,point.yMilliInches],runMilliInches:travel,
      shooter:own.id,target:enemy.id,ownActivationUnspent:true,otherRoutes:'not_checked'} : {})};
}

parentPort.once('message', async message => {
  try {parentPort.postMessage(message.inspection==='conditional_run' ? await inspectRunWitness(message) : inspect(message));}
  catch {parentPort.postMessage({status:'unknown',reason:'unsupported_state_or_data'});}
});
