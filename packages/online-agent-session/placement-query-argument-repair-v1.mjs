import {isDeepStrictEqual} from 'node:util';
const KINDS=new Set(['space.solve_formation','legal_formation_options']);
// A Rules query-argument refusal is not a geometric search miss, a Rules
// illegality certificate, or an implementation exception. Only the exact
// current, explicitly repairable refusal may return to its own Planner.
export function classifyStarcraftTmgPlacementArgumentRepairV1({choice,authority,request,receipt}){
 if(!choice?.plannerResult||!isDeepStrictEqual(choice.authority,authority)
  ||!KINDS.has(request?.queryKind)||receipt?.queryKind!==request.queryKind
  ||receipt.status!=='unknown'||receipt.reason!=='FORMATION_OBJECTIVE_TARGETS_UNKNOWN'
  ||receipt.failureStage!=='validate_query_arguments'||receipt.safeFailureClass!=='query_arguments_invalid'
  ||receipt.mayRepairSameChoice!==true||receipt.repairContext?.kind!=='formation_objective_targets'
  ||!Array.isArray(receipt.repairContext.unknownTargetIds)||!receipt.repairContext.unknownTargetIds.length
  ||!Array.isArray(receipt.repairContext.availableTargets)
  ||receipt.repairContext.geometryEvaluationAttempted!==false
  ||!receipt.queryReceiptHash)return null;
 for(const field of ['roomId','matchBindingHash','seatKey','stateRevision','stateHash','legalSpaceHash','spatialObservationHash']){
  if(receipt.authority?.[field]!==authority[field])return null;
 }
 const candidateId=choice.plannerResult.recommendedCandidateId;
 if(request.arguments?.domainId!==candidateId||!choice.actionIndex?.some(row=>row.id===candidateId&&row.kind==='parameterized'))return null;
 const attemptKey=choice.plannerResultAttemptKey;
 if(!attemptKey||choice.attempts?.[attemptKey]?.status!=='completed'
  ||choice.attempts[attemptKey].stage!=='planning'
  ||!choice.processedAttemptKeys?.includes(attemptKey)
  ||!choice.attemptKeys?.every(key=>choice.attempts?.[key]?.status==='completed')
  ||choice.placementArgumentRepairs?.some(r=>r.queryReceiptHash===receipt.queryReceiptHash&&r.plannerAttemptKey===attemptKey))return null;
 return {schemaVersion:'starcraft_tmg_placement_argument_repair_v1',candidateId,plannerAttemptKey:attemptKey,
  queryKind:request.queryKind,queryReceiptHash:receipt.queryReceiptHash,reason:receipt.reason,
  repairContext:structuredClone(receipt.repairContext),targetResolutionScope:'currently_positioned_geometry_targets',
  absentFromGeometryDoesNotProveUnitIdDoesNotExist:true,geometryEvaluationAttempted:false,
  provesNoLegalAction:false,identifiersRewritten:false,strategyRecommendationProvided:false,
  rulesAuthority:false,trainingTruth:false};
}
