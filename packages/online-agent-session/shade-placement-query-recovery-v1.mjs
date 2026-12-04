import { DARK_SWARM_MODEL_OVERLAP, isDarkSwarmPointDomain } from './native-shade-point-rejection-v1.mjs';
import {isDeepStrictEqual} from 'node:util';

// Permit one local requery of a settled reply whose exact point was rejected
// by the pre-typed Shade/model overlap check. Never resend the paid request.
export function planSavedShadePlacementRequeryV1(choice,authority,parameters){
  const failure=choice?.parameterRecoveryHistory?.at(-1);
  const dark = failure?.reason === DARK_SWARM_MODEL_OVERLAP;
  const previous = dark ? choice?.darkSwarmPlacementQueryRecovery : choice?.shadePlacementQueryRecovery;
  const receiptContractRepair=!dark && previous?.corrected===false
    &&previous.repairVersion!=='shade-point-receipt-contract-v2'
    &&previous.freshReceipt?.status==='unknown'
    &&previous.freshReceipt.reason==='spatial_candidate_rejection_invalid'
    &&previous.freshReceipt.authority?.stateHash===authority?.stateHash;
  if(choice?.status!=='provider_output_invalid'||choice.stage!=='action'||choice.completedDecision
    ||(previous&&!receiptContractRepair)||failure?.kind!=='unclassified_authority_or_rules_failure'
    ||failure.action!=='needs_attention'||(!dark && failure.reason!=='BATTLEFIELD_ASSET_TOKEN_OVERLAPS_MODEL')
    ||!Number.isSafeInteger(failure.totalRounds)||!Number.isSafeInteger(failure.maximumRounds)
    ||failure.totalRounds>=failure.maximumRounds||!isDeepStrictEqual(choice.authority,authority)
    ||!Number.isSafeInteger(parameters?.coordinate?.xMilliInches)
    ||!Number.isSafeInteger(parameters?.coordinate?.yMilliInches)
    ||!choice.attemptKeys?.length||failure.attemptKey!==choice.attemptKeys.at(-1)
    ||!choice.processedAttemptKeys?.includes(failure.attemptKey)
    ||!choice.attemptKeys.every(key=>choice.attempts?.[key]?.status==='completed'))return null;
  const action=choice.actionIndex?.find(row=>row.id===failure.domainId)?.action;
  let native=action;while(native?.sourceDomain&&native.sourceDomain!==native)native=native.sourceDomain;
  const receipt=choice.queryReceipts?.find(row=>row.queryReceiptHash===failure.queryReceiptHash);
  if(choice.plannerResult?.recommendedCandidateId!==failure.domainId
    || (dark ? !isDarkSwarmPointDomain(native) : !(native?.actionType === 'set_psionic_transfer_shade'
      && native.parameterKind === 'official_psionic_transfer_token_placement_v1'))
    ||receipt?.queryKind!=='instantiate_parameterized_action'||receipt.status!=='unknown'
    ||receipt.reason!==failure.reason||receipt.failureStage!=='instantiate_current_rules_domain'
    ||receipt.safeFailureClass!=='implementation_error'||receipt.mayRepairSameChoice!==true
    ||receipt.repairContext?.doesNotProveProposalLegal!==true
    ||receipt.repairContext.actionType!==native.actionType
    ||!['roomId','matchBindingHash','seatKey','stateRevision','stateHash','legalSpaceHash','spatialObservationHash']
      .every(key=>receipt.authority?.[key]===authority[key]))return null;
  return {repairVersion:dark ? 'dark-swarm-point-receipt-v1' : 'shade-point-receipt-contract-v2',
    ...(previous?{priorLocalRequery:structuredClone(previous)}:{}),
    domainId:failure.domainId,parameters:structuredClone(parameters),
    attemptKey:failure.attemptKey,priorFailure:structuredClone(failure),priorReceipt:structuredClone(receipt),
    providerRequestRepeated:false,trainingTruth:false};
}
