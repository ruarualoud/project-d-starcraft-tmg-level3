// Reuse only an existing same-choice Native result. No new tactical intent,
// coordinates, targets, option budget or action is selected by this adapter.
export function reuseStarcraftTmgFormationIntentV1({authority,candidateId,queryReceipts=[],hostReceiptHash=null}={}) {
  const keys=['roomId','matchBindingHash','seatKey','stateRevision','stateHash','legalSpaceHash','spatialObservationHash'];
  const receipt=[...queryReceipts].reverse().find(r=>
    ['space.solve_formation','space.solve_static_formation','legal_formation_options'].includes(r?.queryKind)
    && r.ok===true && r.status==='exact' && r.rulesAuthority===true
    && typeof r.queryReceiptHash==='string' && r.queryReceiptHash.length>0
    && keys.every(k=>authority?.[k]!==undefined && r.authority?.[k]===authority[k])
    && r.result?.domainId===candidateId && r.result.rulesAuthority===true
    && Array.isArray(r.result.formationOptions) && r.result.formationOptions.length>0
    && r.result.formationOptions.every(o=>o.domainId===candidateId && o.rulesAuthority===true
      && o.completeFormationPlacementChecked===true && o.canonicalParameters && typeof o.canonicalParameters==='object'));
  if(!receipt)return null;
  const result=receipt.result,intent=result.formationIntent,maximumOptions=result.searchCoverage?.maximumOptions;
  if(!String(intent?.tacticalPurpose||'').trim() || !Array.isArray(intent.objectives) || !intent.objectives.length
    || !intent.objectives.every(o=>typeof o.kind==='string'&&Number.isInteger(o.weight)&&o.weight>=1&&o.weight<=5
      &&Array.isArray(o.targetIds)&&o.targetIds.every(id=>typeof id==='string'))
    || !Number.isInteger(maximumOptions)||maximumOptions<1||maximumOptions>8)return null;
  const anchor=result.preferredAnchor;
  if(anchor!=null&&(!Number.isInteger(anchor.xMilliInches)||!Number.isInteger(anchor.yMilliInches)))return null;
  return {formationSearchRequest:{...(anchor?{preferredAnchor:structuredClone(anchor)}:{}),maximumOptions,
      ...(receipt.queryReceiptHash===hostReceiptHash && result.searchCoverage?.maximumCandidateAttempts===96 ? {maximumCandidateAttempts:96}:{}),
      tacticalPurpose:intent.tacticalPurpose,formationObjectives:structuredClone(intent.objectives)},
    formationIntentSource:{kind:receipt.queryReceiptHash===hostReceiptHash?'model_adopted_host_opportunity_from_native_receipt':'reused_original_model_intent_from_native_receipt',queryReceiptHash:receipt.queryReceiptHash,
      candidateId,stateRevision:authority.stateRevision,parametersInferred:false,newSearchRequested:false,trainingTruth:false}};
}
