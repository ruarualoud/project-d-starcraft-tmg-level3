import {hashStarcraftTmgClientContract as hash} from './portable-contract-hash-v1.mjs';
const same=(a,b)=>hash(a)===hash(b),body=(x,key)=>Object.fromEntries(Object.entries(x||{}).filter(([k])=>k!==key));
const sortedRows=(rows,model)=>Array.isArray(rows)&&rows.length&&rows.every(r=>r&&typeof r.targetUnitId==='string'&&(!model||typeof r.modelId==='string'))?[...rows].sort((a,b)=>
  (model?`${a.modelId}:${a.targetUnitId}`:a.targetUnitId).localeCompare(model?`${b.modelId}:${b.targetUnitId}`:b.targetUnitId)):null;
// Match a sealed first hit-pool stage to the user's selected Native proposal.
// This is request/plan binding; combat results remain entirely server-owned.
export function matchesStarcraftTmgStagedMeleePreviewActionV1(action,entry,parameters){
  const impact=entry?.actionType==='resolve_impact'&&entry.parameterKind==='official_selected_roster_impact_allocation_v1',
    fight=entry?.actionType==='fight'&&entry.parameterKind==='official_selected_roster_fight_v1';
  if(fight&&action?.actionType==='declare_melee_attack_before_target_reaction') {
    const source=action.sourceAction;
    const plan=source?.meleePlan;
    const canonical=plan?.canonicalParameters;
    const allocations=sortedRows(parameters?.allocations,false);
    if(!allocations||!canonical||!Array.isArray(action.targetUnitIds))return false;
    const targets=allocations.map(row=>row.targetUnitId).sort();
    return action.executorId==='starcraft-tmg-melee-target-reaction-v1'
      &&source.actionType==='fight'&&action.sourceActionHash===hash(source)
      &&[action,source].every(row=>row.pieceId===entry.pieceId&&row.sideKey===entry.sideKey
        &&row.phase===entry.phase&&row.weaponName===entry.weaponName)
      &&plan.domainId===(entry.sourceDomain?.domainId??entry.domainId)&&plan.profileKey===entry.profileKey
      &&plan.fightPlanHash===hash(body(plan,'fightPlanHash'))
      &&same(allocations,sortedRows(plan.allocations,false))
      &&same(targets,[...action.targetUnitIds].sort())&&targets.includes(action.targetId)
      &&Object.entries(parameters).every(([key,value])=>key==='allocations'
        ?same(allocations,sortedRows(canonical.allocations,false))
        :['surgeTargetUnitId','criticalTargetUnitId'].includes(key)?same(value||null,canonical[key]||null):same(value,canonical[key]));
  }
  if((!impact&&!fight)||action?.actionType!=='roll_melee_attack_hit_pool')return false;
  if(!parameters||!Array.isArray(parameters.allocations)||!sortedRows(parameters.allocations,impact)
    ||(entry.parameterSchema?.required||[]).some(k=>!Object.hasOwn(parameters,k)))return false;
  let stage=action;
  for(let depth=0;stage?.sourceAction&&depth<8;depth++){
    if(stage.actionType!=='roll_melee_attack_hit_pool'||stage.sourceActionHash!==hash(stage.sourceAction)
      ||stage.pieceId!==entry.pieceId||stage.sideKey!==entry.sideKey||stage.phase!==entry.phase)return false;
    stage=stage.sourceAction;
  }
  const attack=stage?.attackAction;
  if(stage?.actionType!=='roll_melee_attack_hit_pool'||stage.executorId!=='starcraft-tmg-melee-pool-choice-v1'
    ||stage.pieceId!==entry.pieceId||stage.sideKey!==entry.sideKey||stage.phase!==entry.phase
    ||attack?.actionType!==entry.actionType||stage.attackActionHash!==hash(attack)
    ||attack.pieceId!==entry.pieceId||attack.sideKey!==entry.sideKey||attack.phase!==entry.phase)return false;
  const plan=impact?attack.impactPlan:attack.meleePlan,field=impact?'impactPlanHash':'fightPlanHash';
  if(!plan||plan[field]!==hash(body(plan,field)))return false;
  if(impact){
    const totals=new Map();for(const r of parameters.allocations)totals.set(r.targetUnitId,(totals.get(r.targetUnitId)||0)+r.dice);
    const allocations=[...totals].map(([targetUnitId,dice])=>({targetUnitId,dice}));
    return attack.pendingHash===entry.constraints?.pendingHash
      &&same(sortedRows(attack.modelAllocations,true),sortedRows(parameters?.allocations,true))
      &&same(sortedRows(attack.allocations,false),sortedRows(allocations,false))
      &&same(sortedRows(plan.targets?.map(({targetUnitId,dice})=>({targetUnitId,dice})),false),sortedRows(allocations,false))
      &&['impactDice','baseHitThreshold','hitRollModifier','effectiveHitThreshold'].every(k=>plan[k]===entry.constraints?.[k])
      &&stage.targetId===plan.targets?.[0]?.targetUnitId;
  }
  const canonical=plan.canonicalParameters;
  if(!canonical||plan.profileKey!==entry.profileKey||plan.sourceProfileHash!==entry.constraints?.sourceProfileHash
    ||attack.weaponName!==entry.weaponName||plan.weaponName!==entry.weaponName
    ||plan.fightChancePlan?.fightChancePlanHash!==hash(body(plan.fightChancePlan,'fightChancePlanHash'))
    ||stage.targetId!==plan.fightChancePlan.targets?.[0]?.targetUnitId)return false;
  return Object.entries(parameters||{}).every(([key,value])=>key==='allocations'
    ?same(sortedRows(value,false),sortedRows(canonical.allocations,false))
    :['surgeTargetUnitId','criticalTargetUnitId'].includes(key)?same(value||null,canonical[key]||null):same(value,canonical[key]))
    &&same(sortedRows(plan.allocations,false),sortedRows(canonical.allocations,false))
    &&same(sortedRows(plan.fightChancePlan.targets?.map(({targetUnitId,dice})=>({targetUnitId,dice})),false),sortedRows(canonical.allocations,false));
}
