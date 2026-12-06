// A Host-owned receipt for changing the runtime binding at an exact accepted
// boundary, without changing the game state or rewriting its old journal.
export const UNCHANGED_RUNTIME_CONTINUATION_SCHEMA = 'ticket23_slice248_unchanged_runtime_continuation_v1';
export const UNCHANGED_RUNTIME_CONTINUATION_KIND = 'unchanged_state_runtime_contract_v1';
export function isOfficialUnchangedRuntimeContinuationV1(receipt) {
  return receipt?.schemaVersion === UNCHANGED_RUNTIME_CONTINUATION_SCHEMA
    && receipt.recoveryKind === UNCHANGED_RUNTIME_CONTINUATION_KIND
    && receipt.sameLogicalRoomId === true
    && receipt.sourceRoomId === receipt.targetRoomId
    && Number.isSafeInteger(receipt.sourceStateRevision) && receipt.sourceStateRevision > 0
    && (receipt.sourceStateRevision === receipt.sourceCurrentStateRevision
      ? receipt.boundarySelection == null
      : receipt.boundarySelection === "signed_historical_revision_v1"
        && receipt.sourceStateRevision < receipt.sourceCurrentStateRevision
        && receipt.excludedFirstStateRevision === receipt.sourceStateRevision + 1
        && Array.isArray(receipt.excludedReceiptHashes)
        && receipt.excludedReceiptHashes.length === receipt.sourceCurrentStateRevision - receipt.sourceStateRevision
        && receipt.excludedReceiptHashes.every(value => /^[a-f0-9]{64}$/.test(value))
        && /^[a-f0-9]{64}$/.test(receipt.savedBoundaryFileHash || ""))
    && receipt.targetStateRevision === 0
    && receipt.projectedStateHash === receipt.sourceStateHash
    && receipt.physicalLiveBoardUnchanged === true
    && receipt.originalAcceptedHistoryPreserved === true
    && receipt.targetReplayMatchesCurrent === true
    && receipt.targetRulesRuntimeVariant === 'singleton_identity_v6'
    && receipt.oldRulesRuntimeHash !== receipt.newRulesRuntimeHash
    && ['sourceStateHash','sourceJournalHeadHash','sourceMatchBindingHash',
      'oldRulesRuntimeHash','newRulesRuntimeHash','targetStateHash','targetMatchBindingHash']
      .every(key => /^[a-f0-9]{64}$/.test(receipt[key] || ''));
}
