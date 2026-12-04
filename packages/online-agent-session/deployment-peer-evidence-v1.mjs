import {spatialQueryReceiptRejectionV1} from './spatial-query-receipt-contract-v1.mjs';

const queryKind = 'space.solve_formation';

function checkedOption(input, domain, receipt, request = {queryKind, requestId:receipt?.requestId}) {
  if (spatialQueryReceiptRejectionV1({input, request, receipt})
      || receipt.authority.spatialObservationHash !== input.spatialActionSpace.authority.spatialObservationHash
      || receipt.status !== 'exact' || !receipt.rulesAuthority || !receipt.result?.rulesAuthority
      || receipt.result.domainId !== domain.domainId || receipt.result.pieceId !== domain.pieceId) return null;
  return receipt.result.formationOptions?.find(option => option.rulesAuthority && option.completeFormationPlacementChecked
    && option.domainId === domain.domainId && option.actionHash && option.canonicalParameters) || null;
}

function describe(domain, option, receipt, status) {
  const supply = domain.constraints.supply;
  const row = {candidateId:domain.domainId, unitId:domain.pieceId, supplyCost:supply.requestedSupply,
    remainingSupplyIfDeployed:supply.available - supply.requestedSupply, status};
  if (!option) return {...row, queryReason:receipt?.reason ?? null};
  const edges = option.relationshipComparison?.relationships || [];
  const markers = edges.filter(e => e.edgeKind === 'objective_relationship').map(e => ({
    markerId:e.targetId, gapMilliInches:e.minimumBaseEdgeDistanceMilliInches ?? null,
    eligibleToContest:e.markerQualification?.status === 'exact' ? e.markerQualification.eligibleToContest : null,
    qualificationScope:e.markerQualification?.scope ?? null,
  }));
  const opponents = edges.filter(e => e.edgeKind === 'unit_spatial_relationship' && e.relation === 'opposed').map(e => ({unitId:e.targetId,
      baseGapMilliInches:e.minimumBaseEdgeDistanceMilliInches ?? null,
      visibleModelPairs:e.visiblePairCount ?? e.visibleModelPairCount ?? null,
      unknownModelPairs:e.unknownModelPairCount ?? null}));
  const metrics = option.tacticalMetrics;
  const bounds = metrics?.formationEnvelopeMilliInches;
  const footprint = Number.isSafeInteger(metrics?.modelCount) && metrics.modelCount > 0
    && bounds && [bounds.minimumX,bounds.maximumX,bounds.minimumY,bounds.maximumY].every(Number.isSafeInteger)
    && bounds.maximumX >= bounds.minimumX && bounds.maximumY >= bounds.minimumY
    ? {modelCount:metrics.modelCount, widthMilliInches:bounds.maximumX - bounds.minimumX,
      depthMilliInches:bounds.maximumY - bounds.minimumY} : null;
  return {...row, receiptHash:receipt.queryReceiptHash, actionHash:option.actionHash,
    entry:option.canonicalParameters.entrySegmentId ?? null, anchor:option.anchor, footprint, markers, opponents};
}

export async function collectDeploymentPeerEvidence(input, choice, query) {
  if (choice.stage !== 'planning' || choice.status !== 'generating' || choice.plannerResult
      || choice.deploymentComparison || choice.deploymentPeerEvidence
      || (choice.attemptKeys?.length ?? 0) !== (choice.processedAttemptKeys?.length ?? 0)
      || input.roomProjection?.state?.phase !== 'movement' || !choice.queryReceipts?.length) return null;
  const space = input.spatialActionSpace;
  if (!space?.authority || choice.authority?.spatialActionSpaceHash !== space.actionSpaceHash
      || !['roomId','stateRevision','stateHash','matchBindingHash','seatKey','legalSpaceHash','spatialObservationHash']
        .every(k=>choice.authority[k] != null && choice.authority[k] === space.authority[k])) return null;
  const domains = (space.parameterDomains || []).filter(d => {
    const s = d.constraints?.supply;
    return d.actionType === 'deploy' && s?.mode === 'finite' && s.pieceId === d.pieceId
      && s.poolRequirementSatisfied === true && Number.isSafeInteger(s.available)
      && Number.isSafeInteger(s.requestedSupply) && s.requestedSupply >= 0 && s.available >= s.requestedSupply;
  });
  const checked = new Map();
  for (const receipt of choice.queryReceipts) {
    const domain = domains.find(d=>d.domainId === receipt?.result?.domainId);
    const option = domain && checkedOption(input, domain, receipt);
    if (option) checked.set(domain.pieceId,{domain, receipt, option});
  }
  if (!checked.size) return null;
  const [primary] = checked.values();
  const alternatives = domains.filter(d => d.pieceId !== primary.domain.pieceId);
  const measured = alternatives.filter(d => checked.has(d.pieceId));
  const pool = measured.length ? measured : alternatives;
  const alternative = pool.find(d => d.constraints.supply.requestedSupply !== primary.domain.constraints.supply.requestedSupply) || pool[0];
  if (!alternative) return null;
  const source = primary.receipt.result;
  const anchor = source.preferredAnchor ?? primary.option.anchor;
  if (!Number.isSafeInteger(anchor?.xMilliInches) || !Number.isSafeInteger(anchor?.yMilliInches)) return null;
  const objectives = source.formationIntent?.objectives || [];
  const request = {requestId:'deployment-comparison-alternative',queryKind,arguments:{
    domainId:alternative.domainId,preferredAnchor:anchor,formationObjectives:objectives,maximumOptions:1,
    maximumCandidateAttempts:16,tacticalPurpose:'Compare a reserve deployment at the same preferred anchor and with the same objectives.',
  }};
  const cached = checked.get(alternative.pieceId);
  const receipt = cached?.receipt ?? await query(request);
  const other = cached?.option ?? checkedOption(input,alternative,receipt,request);
  const miss = !spatialQueryReceiptRejectionV1({input,request,receipt})
    && receipt.authority.spatialObservationHash === space.authority.spatialObservationHash
    && receipt.reason === 'RULES_QUERY_NO_LEGAL_FORMATION_OPTION'
    && receipt.repairContext?.domainId === alternative.domainId;

  const summary = {authority:choice.authority, primaryPreferredAnchor:anchor, peerPreferredAnchor:cached?.receipt.result.preferredAnchor ?? anchor, objectives,
    peerObjectives:cached?.receipt.result.formationIntent?.objectives ?? objectives,
    rows:[describe(primary.domain,primary.option,primary.receipt,'checked'),
      describe(alternative,other,receipt,other ? 'checked' : miss ? 'bounded_miss' : 'unverified')],
    otherCandidateIdsNotCompared:alternatives.filter(d=>d.domainId!==alternative.domainId).map(d=>d.domainId),
    scope:'Each checked row describes one complete legal formation at its actual anchor. Unverified or unsampled placements have no geometric verdict. Visible pairs alone do not establish a legal attack.'};
  return {summary,request,receipt:other && !cached ? receipt : null};
}
