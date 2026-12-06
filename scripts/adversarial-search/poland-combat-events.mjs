const resolved=new Set(['ranged_attack','close_combat_attack','impact_damage','melee_attack']);

export function resolvedCombatEvents(events){
  return events.filter(event=>resolved.has(event.type)&&event.pieceId&&event.targetId);
}

export function describeCombat(event,names){
  const stages=event.stages;
  return {type:event.type,attacker:event.pieceId,attackerName:names.get(event.pieceId),
    target:event.targetId,targetName:names.get(event.targetId),weapon:event.weaponName,
    hits:stages?.hit?.hits??stages?.hits,damage:stages?.damage?.totalDamage??stages?.totalDamage,
    removed:event.casualtyModelIds??[],resolution:event.attackResolutionHash??event.resolutionHash};
}
