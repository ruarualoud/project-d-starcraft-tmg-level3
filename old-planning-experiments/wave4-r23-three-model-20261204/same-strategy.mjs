import assert from 'node:assert/strict';

export function assertSameStrategy(baseline, control) {
  const plan = value => {
    const {createdAt, updatedAt, planHash, lastValidatedAuthority, ...strategy} = value.planState.plan;
    const {stateHash, legalSpaceHash, spatialActionSpaceHash, spatialObservationHash, ...binding} = lastValidatedAuthority;
    return {...strategy, lastValidatedAuthority:binding};
  };
  const memory = value => {
    const {authority, ...contents} = value.matchMemory;
    const {stateHash, ...binding} = authority;
    return {...contents, authority:binding};
  };
  assert.deepEqual(plan(baseline.input), plan(control.input));
  assert.deepEqual(memory(baseline.input), memory(control.input));
  assert.equal(baseline.historyHash, control.historyHash);
}
