import assert from 'node:assert/strict';

// Exact-state predecessors for observed native transitions. An absent predecessor is unknown.
export function goalOperators(goal, targets, journal) {
  const parents = new Map();
  const put = (after, before, action) => {
    if (!parents.has(after)) parents.set(after, new Map());
    parents.get(after).set(before + ':' + action, {before, action});
  };
  for (const r of journal) {
    put(r.postStateHash, r.preStateHash, r.proposalHash);
    if (targets.has(r.postStateHash)) put(goal, r.preStateHash, r.proposalHash);
  }
  return {
    matches: (state, obligation) => obligation === goal ? targets.has(state.ref) : state.ref === obligation,
    regress: obligation => [...(parents.get(obligation)?.values() ?? [])],
  };
}

export function rollKernel(receipt) {
  const bundle = receipt.chanceReveal;
  if (!bundle) return {total:1, outcomes:[{id:'forced', weight:1}]};
  const n = bundle.spec.count, total = 6 ** n;
  if (bundle.spec.kind !== 'fixed_roll_sequence' || bundle.spec.faces !== 6 || !Number.isSafeInteger(total)) {
    return {total:1, outcomes:[]};
  }
  assert.equal(n, bundle.reveals.length);
  return {total, outcomes:[{id:'d6-' + bundle.reveals.map(r=>r.outcome).join('-'), weight:1}]};
}

export function reverseEvidence(result) {
  return {operators:result.reverse.links.length, capped:result.reverse.capped,
    witness:result.verifiedWitness?.map(r=>({before:r.beforeGoal, after:r.afterGoal, action:r.action,
      owner:r.owner,outcome:r.outcome,probability:r.probability})) ?? null};
}
