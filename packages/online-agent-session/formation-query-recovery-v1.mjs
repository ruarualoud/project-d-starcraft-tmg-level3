import {isDeepStrictEqual} from 'node:util';

// The nested-domain geometry fix permits one fresh read-only query. A paid
// planner reply is reused only after every attempt settled and authority matches.
export function planStarcraftTmgFormationQueryRecoveryV1(choice, authority) {
  const failure=choice?.placementToolFailure;
  if(choice?.status!=='provider_output_invalid'||choice.stage!=='action'
    ||choice.completedDecision||choice.formationQueryRecovery
    ||failure?.queryKind!=='space.solve_formation'
    ||failure.reason!=='RULES_QUERY_IMPLEMENTATION_TYPE_ERROR'
    ||failure.receipt?.failureStage!=='search_current_rules_domain'
    ||failure.receipt.safeFailureClass!=='type_error'
    ||failure.receipt.authority?.stateHash!==choice.authority?.stateHash
    ||!isDeepStrictEqual(choice.authority,authority))return null;
  const plannerAttempt=choice.plannerResultAttemptKey;
  if(!plannerAttempt||!choice.attemptKeys?.length
    ||!choice.processedAttemptKeys?.includes(plannerAttempt)
    ||!choice.attemptKeys.includes(plannerAttempt)
    ||!choice.attemptKeys.every(key=>choice.attempts?.[key]?.status==='completed'))return null;
  const selected=choice.actionIndex?.find(row=>row.id===choice.plannerResult?.recommendedCandidateId)?.action;
  if(selected?.actionType!=='resolve_relocation_ability'
    ||selected.parameterKind!=='official_relocation_family_plan_v1'
    ||!['direct_place','extra_move'].includes(selected.effectKind)
    ||!choice.plannerResult?.formationSearchRequest)return null;
  return {
    schemaVersion:'starcraft_tmg_formation_query_recovery_v1',
    repairVersion:'prepared-relocation-constraints-v1',
    reason:failure.reason,queryReceiptHash:failure.receipt.queryReceiptHash,
    plannerAttemptKey:plannerAttempt,authority:structuredClone(authority),
    priorFailure:structuredClone(failure),providerRequestRepeated:false,
    rulesAuthority:false,trainingTruth:false,
  };
}
