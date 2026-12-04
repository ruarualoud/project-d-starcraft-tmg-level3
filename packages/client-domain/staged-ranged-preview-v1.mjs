import {hashStarcraftTmgClientContract as hash} from './portable-contract-hash-v1.mjs';
import {matchesStarcraftTmgStagedMeleePreviewActionV1} from './staged-melee-preview-v1.mjs';

// PRECISION starts with the hit pool, before the player's conversion choice.
// Accept that Native stage only when it seals the exact selected attack plan.
// This does not instantiate attacks or infer any Rules outcome in the client.
export function matchesStarcraftTmgParameterizedPreviewActionV1(action,entry,parameters){
  if(action&&entry&&action.actionType===entry.actionType)return true;
  if(['declare_ranged_attack_before_target_reaction','declare_melee_attack_before_target_reaction'].includes(action?.actionType)
    &&action.executorId==='starcraft-tmg-characteristic-status-component-v2'){
    const source=action.sourceAction;
    if(action.sourceRuntimeKind!=='target_reaction'||!source||action.sourceActionHash!==hash(source)
      ||['actionType','pieceId','sideKey','phase'].some(key=>source[key]!==action[key]))return false;
    action=source;
  }
  if(matchesStarcraftTmgStagedMeleePreviewActionV1(action,entry,parameters))return true;
  if(action?.actionType==='declare_ranged_attack_before_target_reaction') {
    const source=action.sourceAction;
    const plan=source?.rangedPlan;
    const selected=entry?.constraints?.targetPlans?.find(row=>row.targetUnitId===parameters?.targetUnitId);
    const choices=plan?.canonicalParameters;
    const {rangedPlanHash,...planBody}=plan??{};
    return entry?.actionType==='ranged_attack'
      &&entry.parameterKind==='official_selected_roster_ranged_target_v1'
      &&action.executorId==='starcraft-tmg-attack-target-reaction-v1'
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
    &&stage.precisionValue>0&&stage.precisionValue===plan?.activePrecisionValue
    &&attack?.actionType==='ranged_attack'&&stage.attackActionHash===hash(attack)
    &&attack.pieceId===entry.pieceId&&attack.sideKey===entry.sideKey&&attack.phase===entry.phase
    &&attack.targetId===parameters?.targetUnitId&&stage.targetId===attack.targetId
    &&attack.weaponName===entry.weaponName&&stage.weaponName===attack.weaponName
    &&!!selected&&stage.attackPlanHash===selected.attackPlanHash
    &&plan?.attackPlanHash===stage.attackPlanHash&&plan.profileKey===entry.profileKey;
}
