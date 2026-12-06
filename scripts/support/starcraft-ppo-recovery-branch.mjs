import assert from 'node:assert/strict';

// Run in memory against the original room's seat and rules, then verify the
// signed receipt from its exact starting envelope without touching its journal.
export function applyPpoNativeBranch({engine, aggregate, start, legal, proposal, actor, purpose}) {
  const auth = Object.values(aggregate.grants).find(g => g.authority.seatKey === actor).authority;
  const lease = engine.issueControlLease({seatAuthority: auth, sessionId: purpose, leaseFence: 1});
  const preview = engine.preview({envelope: start, proposal, seatAuthority: auth,
    expectedStateRevision: start.stateRevision, expectedStateHash: start.stateHash,
    expectedMatchBindingHash: start.matchBindingHash, expectedLegalSpaceHash: legal.legalSpaceHash});
  assert.ok(preview.ok, JSON.stringify(preview.rejection));
  const confirmation = engine.confirmPreview({envelope: start, preview: preview.preview, seatAuthority: auth});
  assert.ok(confirmation.ok);
  const applied = engine.apply({envelope: start, preview: preview.preview, confirmation: confirmation.confirmation,
    seatAuthority: auth, controlLease: lease, expectedStateRevision: start.stateRevision, idempotencyKey: purpose + '-' + start.stateRevision});
  assert.ok(applied.ok, JSON.stringify(applied.rejection));
  return applied;
}

function signBranch(input) {
  const applied = applyPpoNativeBranch(input);
  return {receipt: applied.receipt, stateHash: applied.envelope.stateHash, journalHeadHash: applied.envelope.journalHeadHash};
}

export function applyAndReplayPpoBranch(input) {
  // The receipt binds the accepted state. Keep only its hashes during independent replay.
  const signed = signBranch(input);
  const replay = input.engine.replay({initialEnvelope: input.start, journal: [signed.receipt], reuseVerifiedPrefix: false});
  assert.ok(replay.ok, replay.reason);
  assert.equal(replay.envelope.stateHash, signed.stateHash);
  assert.equal(replay.envelope.journalHeadHash, signed.journalHeadHash);
  return replay.envelope;
}
