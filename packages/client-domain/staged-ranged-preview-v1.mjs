import {hashStarcraftTmgClientContract as hash} from './portable-contract-hash-v1.mjs';
import {matchesStarcraftTmgStagedTemplatePreviewV1} from './staged-template-preview-v1.mjs';
import {matchesStarcraftTmgStagedMeleePreviewActionV1} from './staged-melee-preview-v1.mjs';

function sameSelectedIds(canonical, requested) {
  return Array.isArray(canonical) && Array.isArray(requested)
    && canonical.length === requested.length && canonical.every((id,i) => id === requested[i]);
}

function matchesHitPoolSelection(plan, entry, selected, parameters) {
  if (!plan || !selected || !parameters || !plan.canonicalParameters) return false;
  const {rangedPlanHash,...body} = plan;
  const choices = plan.canonicalParameters;
  if (rangedPlanHash !== hash(body) || plan.targetUnitId !== selected.targetUnitId
    || choices.targetUnitId !== selected.targetUnitId || choices.attackMode !== parameters.attackMode
    || parameters.attackMode !== entry.attackMode) return false;
  let nativeDomain = entry;
  while (nativeDomain.sourceDomain) nativeDomain = nativeDomain.sourceDomain;
  if (typeof nativeDomain.domainId !== 'string' || plan.domainId !== nativeDomain.domainId) return false;

  const keys = ['attackerModelIds','pointDefenseSourcePieceIds','pointDefenseRemovedDieIds'];
  for (const key of keys) {
    const requested = parameters[key];
    if (requested !== undefined && (!Array.isArray(requested) || !requested.every(id=>typeof id === 'string'))) return false;
    if (!sameSelectedIds(choices[key] ?? [], [...(requested ?? [])].sort())) return false;
  }
  const modelIds = choices.attackerModelIds;
  if ((modelIds !== undefined) !== (parameters.attackerModelIds !== undefined)) return false;
  const sources = choices.pointDefenseSourcePieceIds ?? [], dice = choices.pointDefenseRemovedDieIds ?? [];
  if (modelIds === undefined && !sources.length && !dice.length) return plan.attackPlanHash === selected.attackPlanHash;
  // A model subset or point defense changes the dice pool and its hash. Bind the
  // recomputed plan to this native domain and its offered choices for this target.
  if (modelIds !== undefined && (!modelIds.length || new Set(modelIds).size !== modelIds.length
    || !nativeDomain.parameterSchema?.attackerModelIds || !modelIds.every(id=>selected.eligibleAttackerModelIds?.includes(id))
    || selected.requiredAttackerModelIds?.some(id=>!modelIds.includes(id)))) return false;
  const defense = selected.pointDefenseChoice;
  return new Set(sources).size === sources.length && new Set(dice).size === dice.length
    && sources.every(id=>defense?.availableSourcePieceIds?.includes(id))
    && dice.every(id=>defense?.removableDieIds?.includes(id) && (!modelIds || modelIds.some(model=>id.startsWith(model+':attack:'))))
    && (!dice.length || dice.length <= sources.length * defense.maximumDiceRemovedPerSelectedSource);
}

// PRECISION starts with the hit pool, before the player's conversion choice.
// Accept that Native stage only when it seals the exact selected attack plan.
// This does not instantiate attacks or infer any Rules outcome in the client.
export function matchesStarcraftTmgParameterizedPreviewActionV1(action,entry,parameters){
  if(action&&entry&&action.actionType===entry.actionType)return true;
  const pointDefense = action?.actionType === 'declare_ranged_attack_before_point_defense';
  const targetReaction = ['declare_ranged_attack_before_target_reaction', 'declare_melee_attack_before_target_reaction'].includes(action?.actionType);
  if (pointDefense || targetReaction) {
    for (const [owner,kind] of [
      ['starcraft-tmg-official-current-product-match-runtime-v1','release_native'],
      ['starcraft-tmg-characteristic-status-component-v2',pointDefense ? 'point_defense' : 'target_reaction'],
    ]) {
      if (action.executorId !== owner) continue;
      const source = action.sourceAction;
      if (action.sourceRuntimeKind !== kind || !source || action.sourceActionHash !== hash(source)
        || ['actionType','pieceId','sideKey','phase'].some(key => source[key] !== action[key])) return false;
      action = source;
    }
  }
  if(entry?.actionType==='blast_template_attack')return matchesStarcraftTmgStagedTemplatePreviewV1(action,entry,parameters);
  if(matchesStarcraftTmgStagedMeleePreviewActionV1(action,entry,parameters))return true;
  if(pointDefense || action?.actionType==='declare_ranged_attack_before_target_reaction') {
    const source=action.sourceAction;
    const plan=source?.rangedPlan;
    const selected=entry?.constraints?.targetPlans?.find(row=>row.targetUnitId===parameters?.targetUnitId);
    const choices=plan?.canonicalParameters;
    const {rangedPlanHash,...planBody}=plan??{};
    if (pointDefense) {
      const available = plan?.attackPoolRemoval?.pointDefenseAvailableSourcePieceIds;
      const offered = selected?.pointDefenseChoice?.availableSourcePieceIds;
      if (action.delegateKind !== 'ranged' || !choices || !action.declarationParameters
        || hash(choices) !== hash(action.declarationParameters) || !Array.isArray(available) || !available.length
        || !Array.isArray(offered) || hash(available) !== hash(offered)
        || choices.pointDefenseSourcePieceIds?.length || choices.pointDefenseRemovedDieIds?.length) return false;
    }
    return entry?.actionType==='ranged_attack'
      &&entry.parameterKind==='official_selected_roster_ranged_target_v1'
      &&action.executorId===(pointDefense ? 'starcraft-tmg-point-defense-choice-v1' : 'starcraft-tmg-attack-target-reaction-v1')
      &&source?.actionType==='ranged_attack'&&action.sourceActionHash===hash(source)
      &&[action,source].every(row=>row.pieceId===entry.pieceId&&row.sideKey===entry.sideKey
        &&row.phase===entry.phase&&row.weaponName===entry.weaponName&&row.targetId===parameters?.targetUnitId)
      &&!!selected&&plan?.profileKey===entry.profileKey&&plan.domainId===(entry.sourceDomain?.domainId??entry.domainId)
      &&plan.targetUnitId===selected.targetUnitId&&rangedPlanHash===hash(planBody)&&!!choices
      &&hash(choices.attackerModelIds??[])===hash([...(parameters?.attackerModelIds??[])].sort())
      &&hash(choices.pointDefenseSourcePieceIds??[])===hash([...(parameters?.pointDefenseSourcePieceIds??[])].sort())
      &&hash(choices.pointDefenseRemovedDieIds??[])===hash([...(parameters?.pointDefenseRemovedDieIds??[])].sort())
      &&(choices.attackerModelIds?.length||choices.pointDefenseSourcePieceIds?.length||choices.pointDefenseRemovedDieIds?.length
        ? true : plan.attackPlanHash===selected.attackPlanHash);
  }
  if(entry?.actionType!=='ranged_attack'||entry.parameterKind!=='official_selected_roster_ranged_target_v1'
    ||action?.actionType!=='roll_ranged_attack_hit_pool')return false;
  let stage=action;
  for(let depth=0;stage?.sourceAction&&depth<8;depth++){
    if(stage.actionType!=='roll_ranged_attack_hit_pool'||stage.sourceActionHash!==hash(stage.sourceAction)
      ||stage.pieceId!==entry.pieceId||stage.sideKey!==entry.sideKey||stage.phase!==entry.phase)return false;
    stage=stage.sourceAction;
  }
  const attack=stage?.attackAction,plan=attack?.rangedPlan,
    selected=entry.constraints?.targetPlans?.find(p=>p.targetUnitId===parameters?.targetUnitId);
  return stage?.actionType==='roll_ranged_attack_hit_pool'
    &&stage.executorId==='starcraft-tmg-ranged-precision-choice-v1'
    &&stage.pieceId===entry.pieceId&&stage.sideKey===entry.sideKey&&stage.phase===entry.phase
    &&Number.isSafeInteger(stage.precisionValue)&&stage.precisionValue>=0
    &&stage.precisionValue===plan?.activePrecisionValue
    &&attack?.actionType==='ranged_attack'&&stage.attackActionHash===hash(attack)
    &&attack.pieceId===entry.pieceId&&attack.sideKey===entry.sideKey&&attack.phase===entry.phase
    &&attack.targetId===parameters?.targetUnitId&&stage.targetId===attack.targetId
    &&attack.weaponName===entry.weaponName&&stage.weaponName===attack.weaponName
    &&plan?.attackPlanHash===stage.attackPlanHash&&plan.profileKey===entry.profileKey
    &&matchesHitPoolSelection(plan,entry,selected,parameters);
}
