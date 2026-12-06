// A navigable view of already-authorized facts. No new rules or tactical score.
const fields=['id','name','sideKey','currentModels','maxModels','currentSupply',
  'damageMarker','statuses','activatedPhases','usedActiveAbilities','usedReactions',
  'isOnField','isInReserves','isDestroyed','selectedUpgradeNames','combatTags',
  'coherencyStatus','models'];
export function projectActiveSandboxActionWindowV1(playerState,viewerSeat){
  const pending=playerState.pendingAction;
  const names=['schema','stage','round','phase','attackerSideKey','defenderSideKey',
    'attackerPieceId','targetPieceId','pieceId','sideKey'];
  return {actorSeat:playerState.activeSideKey,viewerSeat,
    viewerOwnsCurrentChoice:viewerSeat===playerState.activeSideKey,
    pending:pending?Object.fromEntries(names.filter(k=>Object.hasOwn(pending,k)).map(k=>[k,structuredClone(pending[k])])):null,
    // This describes the Native window; it does not recommend a strategy.
    menuScope:'current choice only; a non-acting viewer has no action menu; this does not prove absence of later activations',
    activationFlagScope:'activatedPhases alone does not identify whether a pending attack is already being resolved'};
}
export function summarizeActiveSandboxFactsV1(facts) {
  return {...facts,pieces:(facts.pieces||[]).map(piece=>Object.fromEntries(
    fields.filter(key=>Object.hasOwn(piece,key)).map(key=>[key,structuredClone(piece[key])]))),
    detailAccess:{kind:'read_unit',argument:'unitId',
      semantics:'完整本席可见单位资料，含装备与能力；未取得的字段不能视为不存在。',
      scope:'current_observation_only'}};
}
export function readActiveSandboxUnitFactsV1(facts,request) {
  if(!request||request.kind!=='read_unit'||typeof request.unitId!=='string'
    ||Object.keys(request).some(key=>!['kind','unitId'].includes(key)))
    throw Error('SANDBOX_FACT_REQUEST_SEMANTIC_FIELDS_REQUIRED');
  const piece=(facts.pieces||[]).find(p=>p.id===request.unitId);
  return piece?{status:'observed',unit:structuredClone(piece)}
    :{status:'not_in_current_player_view',unitId:request.unitId};
}
