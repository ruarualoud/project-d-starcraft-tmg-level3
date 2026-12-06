import assert from 'node:assert/strict';
import {inspectOfficialMultiModelCasualtySelectionV1 as inspectRemoval} from '../rule-atoms/official-multi-model-casualty-selection-v1.mjs';

const casualtyKinds = new Set([
  'official_automatic_hits_casualty_selection_v1',
  'official_blast_template_casualty_selection_v1',
  'official_direct_ability_damage_casualty_selection_v1',
  'official_selected_roster_melee_casualty_selection_v1',
  'official_selected_roster_ranged_casualty_selection_v1',
]);

// The native form enumerator already handles arrays with at most six options.
// Extend only previously unrepresented domains so recorded menus stay stable.
function largeExplicitContract(domain, seat) {
  if (!casualtyKinds.has(domain?.parameterKind) || domain.constraints.selectionMode !== 'explicit_model_ids') return null;
  const field = domain.parameterSchema.casualtyModelIds;
  if (field.items.enum.length <= 6) return null;
  const facts = domain.constraints, contract = facts.selectionContract;
  assert.equal(domain.sideKey, seat);
  assert.equal(facts.defenderSideKey, seat);
  assert.equal(facts.targetPieceId, domain.pieceId);
  assert.deepEqual(domain.parameterSchema.required, ['casualtyModelIds']);
  assert.equal(contract.selectionMode, facts.selectionMode);
  assert.deepEqual(contract.candidateModelIds, field.items.enum);
  assert.equal(contract.casualtyCount, facts.casualtyCount);
  assert.equal(field.minItems, contract.casualtyCount);
  assert.equal(field.maxItems, contract.casualtyCount);
  assert.equal(field.uniqueItems, true);
  assert.equal(field.orderedRemovalRequired, contract.orderedRemovalRequired);
  return contract;
}

export function explicitDefenderCasualtySamples(domain, seat) {
  const contract = largeExplicitContract(domain, seat);
  if (!contract) return null;
  const options = {targetPieceId: domain.pieceId, selectionContract: contract, complete: false};
  const first = inspectRemoval(options).legalNextModelIds;
  const ids = [...contract.candidateModelIds].sort();
  const samples = new Map(), limit = 12;
  const starts = Math.min(first.length, limit);
  // Spread the first loss across eligible bodies. Sweep in both directions
  // for different survivors, checking changing engagement priorities at every loss.
  for (const direction of [1, -1]) {
    for (let i = 0; i < starts && samples.size < limit; i++) {
      const selected = [first[Math.floor(i * first.length / starts)]];
      let cursor = ids.indexOf(selected[0]);
      while (selected.length < contract.casualtyCount) {
        const next = inspectRemoval({...options, casualtyModelIds: selected});
        assert.ok(next.valid && next.legalNextModelIds.length);
        const eligible = new Set(next.legalNextModelIds);
        do { cursor = (cursor + direction + ids.length) % ids.length; } while (!eligible.has(ids[cursor]));
        selected.push(ids[cursor]);
      }
      if (!contract.orderedRemovalRequired) selected.sort();
      samples.set(JSON.stringify(selected), {casualtyModelIds: selected});
    }
  }
  return [...samples.values()];
}

// Resolve only the defending player's own submitted loss.
export function readDefenderCasualtySelection(domain, parameters, seat) {
  if (Object.hasOwn(parameters ?? {}, 'casualtyModelIds')) {
    const contract = largeExplicitContract(domain, seat);
    if (!contract) return null;
    assert.deepEqual(Object.keys(parameters), ['casualtyModelIds']);
    const checked = inspectRemoval({targetPieceId: domain.pieceId, selectionContract: contract,
      casualtyModelIds: parameters.casualtyModelIds});
    assert.ok(checked.valid && checked.complete, checked.code);
    return {casualtyModelIds: checked.acceptedPrefix};
  }
  if (!Object.hasOwn(parameters ?? {}, 'casualtySelectionHash') || !casualtyKinds.has(domain?.parameterKind)) return null;
  assert.deepEqual(Object.keys(parameters), ['casualtySelectionHash']);
  const {constraints, pieceId} = domain;
  assert.equal(domain.sideKey, seat);
  assert.equal(constraints.defenderSideKey, seat);
  assert.equal(constraints.targetPieceId, pieceId);
  assert.equal(constraints.selectionMode, 'enumerated_hashes');
  assert.equal(typeof constraints.selectionContract.orderedRemovalRequired, 'boolean');
  const choice = parameters.casualtySelectionHash;
  assert.ok(domain.parameterSchema.casualtySelectionHash.enum.includes(choice));
  const selection = constraints.legalSelections.find(row => row.selectionHash === choice);
  assert.ok(selection && selection.targetPieceId === pieceId);
  const ids = selection.casualtyModelIds;
  assert.ok(Array.isArray(ids) && ids.length === constraints.casualtyCount && new Set(ids).size === ids.length);
  return selection;
}
