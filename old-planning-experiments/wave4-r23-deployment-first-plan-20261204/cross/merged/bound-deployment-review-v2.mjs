import {boundDeploymentSurvey} from './deployment-comparison-v1.mjs';
import {isReserveUnitChoice} from './deployment-choice-review-v1.mjs';
import {spatialQueryReceiptRejectionV1} from './spatial-query-receipt-contract-v1.mjs';
import {verifyDeploymentProbeReading} from './deployment-probe-reading-v1.mjs';

export const BOUND_DEPLOYMENT_REVIEW_V2 = 'bound_deployment_review_v2';

export const boundDeploymentFields = Object.freeze({
  selectedRow: 'Reference the row for your recommendedCandidateId. Use other_current_choice only for a different legal choice.',
  goal: 'One short clause naming the intended board effect and its timing.',
  opponentEffect: 'Name the relevant observed opponent change. Does it distinguish these placements? Give the reason or say unknown.',
  payoffStatus: 'Measured means the relative benefit itself is witnessed. Conditional means it relies on a stated condition. Unresolved means no distinguishing payoff is established.',
  marginalPayoff: 'One brief relative tradeoff between the two bound placements, including what the more costly row buys or why that benefit is unestablished. State the beneficiary or lane if evidenced.',
  switchIf: 'One observable condition that would change the preference.',
});

const point = p => Number.isSafeInteger(p?.xMilliInches) && Number.isSafeInteger(p?.yMilliInches);
const authorityFields = ['roomId','matchBindingHash','stateRevision','stateHash','legalSpaceHash','seatKey','spatialObservationHash'];

function peerWitness(input, choice, row) {
  if (row.status !== 'checked') return null;
  const receipt = choice.queryReceipts?.find(r => r.queryReceiptHash === row.receiptHash);
  if (receipt?.queryKind === 'instantiate_parameterized_action') {
    const result = receipt.result, params = result?.canonicalParameters;
    if (spatialQueryReceiptRejectionV1({input,request:{queryKind:receipt.queryKind,requestId:receipt.requestId},receipt})
      || receipt.authority.spatialObservationHash !== choice.authority.spatialObservationHash
      || receipt.status !== 'exact' || !receipt.rulesAuthority || !result?.proposalAccepted || !result.completeFormationPlacementChecked
      || result.domainId !== row.candidateId || result.actionHash !== row.actionHash || result.action?.actionType !== 'deploy'
      || result.action.sideKey !== choice.authority.seatKey || result.action.pieceId !== row.unitId
      || !Array.isArray(params?.placements) || !params.path?.length) return null;
    const end = params.path.at(-1);
    return {candidateId:result.domainId,unitId:result.action.pieceId,actionHash:result.actionHash,receiptRef:receipt.queryReceiptHash,
      entry:params.entrySegmentId,anchor:{xMilliInches:end.xMilliInches,yMilliInches:end.yMilliInches},witnessedModelCount:1+params.placements.length};
  }
  if (spatialQueryReceiptRejectionV1({input, request:{queryKind:'space.solve_formation', requestId:receipt?.requestId},receipt})
      || receipt.status !== 'exact' || !receipt.rulesAuthority || !receipt.result?.rulesAuthority
      || receipt.authority.spatialObservationHash !== choice.authority.spatialObservationHash
      || receipt.result.pieceId !== row.unitId || receipt.result.domainId !== row.candidateId) return null;
  const option = receipt.result.formationOptions?.find(o => o.actionHash === row.actionHash
    && o.domainId === row.candidateId && o.pieceId === row.unitId && o.rulesAuthority && o.completeFormationPlacementChecked);
  if (!option) return null;
  return {candidateId:row.candidateId, unitId:row.unitId, actionHash:option.actionHash, receiptRef:receipt.queryReceiptHash,
    entry:option.canonicalParameters?.entrySegmentId, anchor:option.anchor, witnessedModelCount:option.tacticalMetrics?.modelCount};
}

export function boundDeploymentRows(input, choice) {
  if (choice.stage !== 'planning' || !isReserveUnitChoice(input)) return null;
  const space = input.spatialActionSpace, authority = space.authority;
  const menu = input.legalSpace;
  if (!authority || !Array.isArray(menu?.parameterDomains) || menu.sideKey !== authority.seatKey
      || !['roomId','matchBindingHash','stateRevision','stateHash','legalSpaceHash'].every(k => menu[k] != null && menu[k] === authority[k])
      || !authorityFields.every(k => authority[k] != null && authority[k] === choice.authority?.[k])
      || space.actionSpaceHash !== choice.authority.spatialActionSpaceHash) return null;
  const peer = choice.deploymentPeerEvidence;
  const source = peer || boundDeploymentSurvey({...input,deploymentComparison:choice.deploymentComparison});
  if (!source || !authorityFields.every(k => source.authority?.[k] === authority[k])
      || source.authority.spatialActionSpaceHash !== space.actionSpaceHash) return null;
  const rows = [];
  for (const sampled of source.rows) {
    const row = peer ? peerWitness(input,choice,sampled) : sampled.status === 'exact' ? {
      candidateId:sampled.candidateId,unitId:sampled.unit,actionHash:sampled.actionHash,
      receiptRef:sampled.evidenceRef,entry:sampled.actualEntry,anchor:sampled.anchor,
    } : null;
    if (!row || !/^[a-f0-9]{64}$/.test(row.actionHash) || !row.receiptRef || !row.entry || !point(row.anchor)
        || rows.some(r => r.unitId === row.unitId || r.actionHash === row.actionHash)) continue;
    const domain = menu.parameterDomains.find(d => d.domainId === row.candidateId && d.pieceId === row.unitId
      && d.actionType === 'deploy' && d.sideKey === menu.sideKey);
    const cost = domain?.constraints?.supply;
    const modelCount = domain?.constraints?.modelProfiles?.length;
    if (!modelCount || (peer && row.witnessedModelCount !== modelCount)
        || cost?.mode !== 'finite' || !cost.poolRequirementSatisfied || cost.pieceId !== row.unitId
        || !Number.isSafeInteger(cost.available) || !Number.isSafeInteger(cost.requestedSupply)
        || cost.requestedSupply < 0 || cost.available < cost.requestedSupply) continue;
    const unit = input.spatialObservation?.offTableUnits?.find(u => u.unitId === row.unitId);
    rows.push({ref:rows.length ? 'B' : 'A',candidateId:row.candidateId,unitId:row.unitId,
      unitName:unit?.unitName ?? unit?.name ?? row.unitId,entry:row.entry,anchor:row.anchor,
      actionHash:row.actionHash,receiptRef:row.receiptRef,modelCount,supplyCost:cost.requestedSupply,
      remainingSupply:cost.available - cost.requestedSupply});
    if (rows.length === 2) return rows;
  }
  return null;
}

export function readBoundDeploymentReview(raw, rows, candidateId, error, probe = null) {
  const review = raw?.deploymentChoiceReview;
  const selected = rows.find(r => r.candidateId === candidateId);
  if (!review || review.selectedRow !== (selected?.ref ?? 'other_current_choice'))
    throw error('PLANNER_DEPLOYMENT_ROW_MISMATCH','Use the bound placement row belonging to the recommended candidate.');
  const facts = {selectedRow:review.selectedRow, comparedPlacements:structuredClone(rows)};
  if (!['measured','conditional','unresolved'].includes(review.payoffStatus))
    throw error('PLANNER_DEPLOYMENT_PAYOFF_STATUS_REQUIRED','Specify the evidence status of the relative payoff.');
  for (const key of ['goal','opponentEffect','marginalPayoff','switchIf']) {
    if (typeof review[key] !== 'string' || !review[key].trim() || review[key].length > 320)
      throw error('PLANNER_DEPLOYMENT_SHORT_BASIS_REQUIRED','Give one concise public basis per field.');
    facts[key] = review[key].trim();
  }
  if (probe) Object.assign(facts,verifyDeploymentProbeReading(review,probe,error));
  if (Object.keys(review).some(k => !Object.hasOwn(boundDeploymentFields,k)
    && !(probe && ['evidenceRef','observedEffect','choiceBasis'].includes(k))
    && !(probe?.roles && ['chargeActorId','chargeTargetId','selectedExposure'].includes(k))))
    throw error('PLANNER_DEPLOYMENT_HOST_FACTS_READ_ONLY','Model counts, resources and placement identities come from the Rules menu and its placement receipt.');
  return {...facts,payoffStatus:review.payoffStatus};
}
