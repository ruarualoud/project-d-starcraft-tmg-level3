import assert from 'node:assert/strict';

export const precisionField = 'convertedFailedHitDieIndices';

export function readPrecisionPool(domain, seat) {
  if (domain?.actionType !== 'choose_ranged_precision_hits') return null;
  assert.equal(domain.parameterKind, 'official_ranged_precision_selection_v1');
  assert.equal(domain.sideKey, seat);
  assert.deepEqual(domain.parameterSchema.required, [precisionField]);
  const field = domain.parameterSchema[precisionField], facts = domain.constraints;
  const rolls = facts.hitRolls, thresholds = facts.thresholdByDieIndex, failed = field.items.enum;
  assert.equal(facts.defenceDiceRolled, false);
  assert.equal(facts.mayDecline, true);
  assert.equal(field.uniqueItems, true);
  assert.equal(field.maxItems, facts.maximumConvertedDice);
  assert.ok(Array.isArray(rolls) && rolls.every(d => Number.isInteger(d) && d >= 1 && d <= 6));
  assert.ok(Array.isArray(thresholds) && thresholds.length === rolls.length && thresholds.every(Number.isSafeInteger));
  assert.ok(Array.isArray(failed) && failed.every(i => Number.isSafeInteger(i) && i >= 0 && i < rolls.length));
  assert.equal(new Set(failed).size, failed.length);
  assert.ok(Number.isSafeInteger(field.maxItems) && field.maxItems >= 0 && field.maxItems <= failed.length);
  return {rolls, thresholds, failed, maximumConversions:field.maxItems};
}

export function precisionSelections(pool) {
  const limit = 512, failed = pool.failed, max = pool.maximumConversions;
  const rows = [[]];
  for (const die of failed) {
    const previous = rows.length;
    for (let i = 0; i < previous; i++) {
      if (rows[i].length === max) continue;
      rows.push([...rows[i], die]);
      if (rows.length > limit) break;
    }
    if (rows.length > limit) break;
  }
  if (rows.length <= limit) return {selections:rows, complete:true};

  // For very large pools, cover decline and different amounts and indices
  // of conversion, keeping the ordinary finite-menu budget.
  const sampled = new Map([['', []]]);
  const sizes = Math.min(max, limit - 1);
  const windows = Math.min(failed.length, Math.floor((limit - 1) / sizes));
  for (let i = 1; i <= sizes; i++) {
    const size = Math.ceil(i * max / sizes);
    for (let j = 0; j < windows; j++) {
      const start = Math.floor(j * failed.length / windows);
      const selected = Array.from({length:size}, (_, k) => failed[(start + k) % failed.length]).sort((a,b) => a-b);
      sampled.set(selected.join(','), selected);
    }
  }
  return {selections:[...sampled.values()], complete:false};
}

export function visiblePrecisionSelection(pool, parameters) {
  assert.deepEqual(Object.keys(parameters), [precisionField]);
  const selected = parameters[precisionField];
  assert.ok(Array.isArray(selected) && selected.length <= pool.maximumConversions
    && new Set(selected).size === selected.length && selected.every(index => pool.failed.includes(index)));
  return {[precisionField]:selected};
}
