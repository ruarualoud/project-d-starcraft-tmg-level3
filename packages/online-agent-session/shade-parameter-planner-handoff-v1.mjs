import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {isDeepStrictEqual} from 'node:util';

// One Planner handoff after repeated exact Shade/model overlap. The exhausted
// Action budget, settled outputs, Native receipts and ambiguous-fee ledger stay.
export function planShadeParameterExhaustionReplanV1(choice,authority){
  const last=choice?.parameterRecoveryHistory?.at(-1),prior=choice?.parameterRecoveryHistory?.at(-2);
  if(choice?.status!=='provider_output_invalid'||choice.stage!=='action'||!choice.plannerResult
    ||choice.completedDecision||choice.shadeParameterExhaustionReplan||!isDeepStrictEqual(choice.authority,authority)
    ||last?.kind!=='rules_geometry_rejected'||last.action!=='needs_attention'
    ||last.reason!=='BATTLEFIELD_ASSET_TOKEN_OVERLAPS_MODEL'||last.totalRounds!==3||last.maximumRounds!==3
    ||last.sameCauseRounds<2||prior?.failureSignature!==last.failureSignature
    ||!last.feedback?.rejectedCoordinate||!isDeepStrictEqual(last.feedback.rejectedCoordinate,prior.feedback?.rejectedCoordinate)
    ||last.attemptKey!==choice.attemptKeys?.at(-1)||choice.attempts?.[last.attemptKey]?.status!=='completed'
    ||!choice.processedAttemptKeys?.includes(last.attemptKey)
    ||choice.plannerResult.recommendedCandidateId!==last.domainId)return null;
  let summary=choice.plannerResult.publicPlanSummary;
  if(typeof summary==='string'){try{summary=JSON.parse(summary);}catch{return null;}}
  const priorSummary=String(summary?.plan||''),priorGoal=String(choice.plannerResult.assessment?.currentGoal||'');
  if(!priorSummary.includes('finish_activation')||!priorGoal.includes('resolve_relocation_ability'))return null;
  let domain=choice.actionIndex?.find(row=>row.id===last.domainId)?.action;
  while(domain?.sourceDomain&&domain.sourceDomain!==domain)domain=domain.sourceDomain;
  if(domain?.actionType!=='set_psionic_transfer_shade'||domain.parameterKind!=='official_psionic_transfer_token_placement_v1')return null;
  const receipt=choice.queryReceipts?.find(row=>row.queryReceiptHash===last.queryReceiptHash);
  if(receipt?.status!=='rejected'||receipt.reason!==last.reason||receipt.safeFailureClass!=='typed_rules_error'
    ||receipt.failureStage!=='instantiate_current_rules_domain'||receipt.result?.proposalAccepted!==false
    ||receipt.result?.domainId!==last.domainId||receipt.repairContext?.doesNotProveProposalLegal!==true
    ||!['roomId','matchBindingHash','seatKey','stateRevision','stateHash','legalSpaceHash','spatialObservationHash']
      .every(key=>receipt.authority?.[key]===authority[key]))return null;
  const retry=choice.mapQueryPromptRetry;
  if(!choice.attemptKeys.every(key=>{
    const attempt=choice.attempts?.[key];
    if(attempt?.status==='completed')return choice.processedAttemptKeys.includes(key);
    return key===retry?.sourceAttemptKey&&retry.authorization==='explicit_user_single_attempt'
      &&retry.validationCountersPreserved===true&&attempt?.status==='provider_failed_after_possible_egress'
      &&attempt.providerHttpStatus===400;
  }))return null;
  return {version:'shade_parameter_exhaustion_planner_handoff_v1',authority:structuredClone(authority),
    domainId:last.domainId,queryReceiptHash:last.queryReceiptHash,attemptKey:last.attemptKey,
    plannerContradiction:{selectedAction:'set_psionic_transfer_shade',priorSummary,priorGoal},
    rejectedCoordinate:structuredClone(last.feedback.rejectedCoordinate),
    priorParameterRecoveryCount:choice.parameterRecoveryHistory.length,
    priorProposalValidationRounds:choice.proposalValidationRounds,
    priorStageQueryRounds:choice.stageQueryRounds,priorStageCorrectionRounds:choice.stageCorrectionRounds,
    additionalInvalidProposalAllowance:0,doesNotProveAbilityUnavailable:true,
    paidRequestRepeated:false,trainingTruth:false};
}
export function applyShadeParameterExhaustionReplanV1(choice,recovery,recordedAt){
  if(!recovery||choice.shadeParameterExhaustionReplan)throw Error('SHADE_PARAMETER_REPLAN_NOT_ADMITTED');
  choice.shadeParameterExhaustionReplan={...structuredClone(recovery),priorPlannerAttemptKey:choice.plannerResultAttemptKey,recordedAt};
  choice.failedPlannerResults=[...(choice.failedPlannerResults||[]),{plannerResult:structuredClone(choice.plannerResult),reason:'repeated_exact_shade_point_overlap',recordedAt}];
  choice.plannerResult=null;choice.stage='planning';choice.status='generating';
  choice.stageQueryRounds=0;choice.stageCorrectionRounds=0;
  choice.providerContinuationMessages.push({role:'user',content:JSON.stringify({
    kind:'exhausted_parameter_attempts_require_current_planner_decision',
    nativeRejectionReceiptHash:recovery.queryReceiptHash,rejectedCoordinate:recovery.rejectedCoordinate,
    facts:['The same Shade center overlapped a model in two exact Native validations; no action or payment was applied.',
      'The prior recommended ID selected set_psionic_transfer_shade while its public summary said finish_activation and its currentGoal referred to resolve_relocation_ability.',
      'legal_asset_placement_options now supports the current Shade domain and returns only candidates instantiated by Native.'],
    instruction:'Re-evaluate the current legal candidates and return a consistent candidate ID, goal and public reason. The rejected point does not prove the ability unavailable. If retaining a placement action, supply its placement intent for Native search. The Host selects neither an action nor a point. All prior replies, receipts and exhausted parameter counters remain; another invalid final proposal stops this handoff.'})});
  choice.warnings.push('SHADE_PARAMETER_EXHAUSTION_RETURNED_TO_PLANNER:history_preserved');
}

export function isShadePlannerAttemptInvalidatedV1(choice,key){
 const handoff=choice?.shadeParameterExhaustionReplan,attempt=choice?.attempts?.[key];
 return Boolean(handoff&&isDeepStrictEqual(handoff.authority,choice.authority)&&attempt?.status==='completed'&&attempt.stage==='planning'
  &&Number.isFinite(Date.parse(attempt.completedAt))&&Number.isFinite(Date.parse(handoff.recordedAt))&&Date.parse(attempt.completedAt)<=Date.parse(handoff.recordedAt));
}
export function planShadePlannerResurrectionRepairV1(choice,authority,artifact){
 const handoff=choice?.shadeParameterExhaustionReplan,key=choice?.attemptKeys?.at(-1),failed=choice?.attempts?.[key];
 if(!handoff||handoff.localPlannerResurrectionRepair||choice.completedDecision||!choice.plannerResult
  ||!isDeepStrictEqual(choice.authority,authority)||!isShadePlannerAttemptInvalidatedV1(choice,choice.plannerResultAttemptKey)
  ||choice.stage!=='action'||choice.status!=='generating'||failed?.status!=='provider_failed_after_possible_egress'
  ||failed.stage!=='planning'||failed.failure!=='provider_http_rejected'||failed.providerHttpStatus!==400||!artifact||artifact.promptArtifactHash!==failed.promptArtifactHash)return null;
 const {promptArtifactHash,...body}=artifact;if(hash(body)!==promptArtifactHash)return null;
 const projection=artifact.nodes?.find(n=>n.nodeId==='player-room-projection')?.content;
 if(artifact.nodes?.find(n=>n.nodeId==='agent-stage')?.content?.stage!=='planning'
  ||!['roomId','matchBindingHash','stateRevision','stateHash'].every(f=>projection?.room?.[f]===authority[f])
  ||projection?.viewer?.seatKey!==authority.seatKey||!Array.isArray(artifact.agentLoop?.continuationMessages))return null;
 const queryTurns=choice.attemptKeys.filter(k=>{const a=choice.attempts[k];return a.status==='completed'&&a.stage==='planning'
  &&Date.parse(a.startedAt)>Date.parse(handoff.recordedAt)&&a.safeOutput?.providerTurn?.toolCalls?.some(t=>['query_spatial_rules','query_memory','query_skill'].includes(t.name));});
 return {version:'invalidated_shade_planner_restore_v1',failedAttemptKey:key,invalidatedPlannerAttemptKey:choice.plannerResultAttemptKey,promptArtifactHash,
  originalContinuationMessages:structuredClone(artifact.agentLoop.continuationMessages),retainedCurrentContinuationMessages:structuredClone(choice.providerContinuationMessages||[]),
  recoveredStageQueryRoundFloor:queryTurns.length,queryRoundEvidenceAttemptKeys:queryTurns,priorProposalValidationRounds:choice.proposalValidationRounds,
  priorParameterRecoveryCount:choice.parameterRecoveryHistory?.length||0,providerRequestRepeated:false,trainingTruth:false};
}
export function applyShadePlannerResurrectionRepairV1(choice,repair,recordedAt){
 if(!repair||choice.shadeParameterExhaustionReplan.localPlannerResurrectionRepair)throw Error('SHADE_PLANNER_RESTORE_NOT_ADMITTED');
 choice.shadeParameterExhaustionReplan.localPlannerResurrectionRepair={...structuredClone(repair),recordedAt};
 choice.plannerResult=null;choice.stage='planning';choice.status='provider_failed_requires_explicit_retry';
 choice.providerContinuationMessages=structuredClone(repair.originalContinuationMessages);
 choice.stageQueryRounds=Math.max(Number(choice.stageQueryRounds||0),repair.recoveredStageQueryRoundFloor);
 choice.warnings.push('INVALIDATED_SHADE_PLANNER_EXCLUDED:original_failed_prompt_restored');
}
