import { hashStarcraftTmgContract } from '../authoritative-engine/referee-crypto-v1.mjs';

import { firstActorPairReceipt } from './changed-ranged-pair-query-v1.mjs';

const authorityFields = ['roomId', 'matchBindingHash', 'seatKey', 'stateRevision', 'stateHash', 'legalSpaceHash', 'spatialObservationHash'];

export function candidateEvidenceFacts(input, choice) {
  const space = input.spatialActionSpace;
  const authority = space?.authority;
  if (!authority || !authorityFields.every(key => authority[key] !== undefined && authority[key] === choice.authority?.[key])) return [];
  const receipts = (choice.queryReceipts || []).filter(receipt => receipt.status === 'exact' && receipt.queryReceiptHash &&
    authorityFields.every(key => receipt.authority?.[key] === authority[key]));
  const facts = [];
  function add(candidateId, scope, status, value, sourceRef) {
    const factId = 'fact-' + hashStarcraftTmgContract({candidateId,scope,status,value,sourceRef}).slice(0,20);
    facts.push({candidateId, factId, scope, status, value, sourceRef});
  }

  const selectedReceipt = firstActorPairReceipt(choice);
  const pairReceipt = selectedReceipt && receipts.find(receipt => receipt === selectedReceipt);
  if (pairReceipt) {
    for (const option of input.firstActorOptionRows || []) {
      add(option.candidateId, 'current_ordinary_shot', 'checked', option.currentShot, pairReceipt.queryReceiptHash);
      if (option.responseAfterRun) {
        add(option.candidateId, 'one_response_after_run', option.responseAfterRun.status,
          option.responseAfterRun, pairReceipt.queryReceiptHash);
      }
    }
  }

  for (const domain of space.parameterDomains || []) {
    const supply = domain.constraints?.supply;
    if (supply?.mode === 'finite' && supply.pieceId === domain.pieceId &&
        Number.isSafeInteger(supply.requestedSupply) && Number.isSafeInteger(supply.available)) {
      add(domain.domainId, 'supply_pool', 'checked', {pieceId: domain.pieceId,
        required: supply.requestedSupply, available: supply.available,
        ...(choice.comparisonPolicy==='consequences' && domain.actionType==='deploy' && supply.poolRequirementSatisfied===true &&
          supply.requestedSupply>=0 && supply.available>=supply.requestedSupply ? {remainingIfDeployed:supply.available-supply.requestedSupply} : {})}, authority.legalSpaceHash);
    }
    const peer = choice.deploymentPeerEvidence;
    const sampled = peer && peer.authority?.spatialActionSpaceHash === space.actionSpaceHash
      && peer.rows.find(row => row.candidateId === domain.domainId && row.unitId === domain.pieceId && row.status === 'checked');
    if (sampled && receipts.some(r => r.queryReceiptHash === sampled.receiptHash
      && r.result?.domainId === domain.domainId && r.result.formationOptions?.some(o => o.actionHash === sampled.actionHash))) {
      add(domain.domainId, 'sampled_deployment', 'checked', {
        pieceId:domain.pieceId, actionHash:sampled.actionHash, anchor:sampled.anchor,
        ...(sampled.footprint ? {footprint:sampled.footprint} : {}),
        remainingIfDeployed:sampled.remainingSupplyIfDeployed, markerQualifications:sampled.markers,
        observedOpponents:sampled.opponents,
      }, sampled.receiptHash);
    }
    const matches = receipts.filter(receipt => receipt.queryKind === 'instantiate_parameterized_action' &&
      receipt.result?.domainId === domain.domainId && receipt.result.proposalAccepted === true &&
      receipt.result.action?.actionType === domain.actionType && receipt.result.action?.pieceId === domain.pieceId);
    for (const receipt of matches) {
      add(domain.domainId, 'one_parameter_set', 'checked', {pieceId: domain.pieceId, actionType: domain.actionType,
        actionHash: receipt.result.actionHash}, receipt.queryReceiptHash);
    }
  }
  return facts;
}

export function candidateFactCitationIssue(facts, comparisons, scope = 'menu') {
  if (!facts?.length) return null;
  const owners = new Map(facts.map(fact => [fact.factId, fact.candidateId]));
  for (const comparison of comparisons) {
    if (comparison.citedFactIds === undefined) continue;
    if (!Array.isArray(comparison.citedFactIds) || comparison.citedFactIds.some(id =>
      !owners.has(id) || (scope === 'candidate' && owners.get(id) !== comparison.candidateId))) {
      return {candidateId:comparison.candidateId, expected:scope === 'candidate' ? 'Cite facts for this candidate, or use [].'
        : 'Use facts from the current menu, or use []. Each fact identifies the candidate it describes.'};
    }
  }
  return null;
}
