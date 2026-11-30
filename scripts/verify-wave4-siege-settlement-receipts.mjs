import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allowsOfficialTemplateAdaptiveBatchOrderV13 } from '../packages/rule-atoms/official-template-batch-order-policy-v13.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { openWave3EngineeringStoreV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { verifyWave4FirebatSettlements } from './support/wave4-firebat-settlement-witness-v1.mjs';
import { verifyWave4SiegeSettlements } from './support/wave4-siege-settlement-witness-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidenceDirectory = path.join(root, 'docs/development/wave4/evidence');
const trooperDeclaration = process.argv.includes('--trooper-declaration');
const v28Terminal = process.argv.includes('--v28-terminal');
assert.ok(!(trooperDeclaration && v28Terminal));
const v28Source = {
  name: 'pvp-engineering-web-token-round-end-fire-wall-full-budget-match-standard',
  web: true, attackRevision: 185, verifyUnmodifiedPool: true, requiresManualCasualties: true,
  exactTerminalReplay: true,
  coldReplayRef: 'pvp-engineering-web-token-round-end-fire-wall-full-budget-terminal-replay-standard.public.json',
};
const sources = v28Terminal ? [v28Source] : trooperDeclaration ? [{ name: 'detonation-declaration-trooper' }] : [
  { name: 'pvp-siege-template-printed-native', verifyUnmodifiedPool: true },
  { name: 'firebat-siege-template-coexistence' },
  { name: 'detonation-declaration' },
  { name: 'pvp-siege-template-aftershock-sizes-native', verifyTargetSize: true, verifyUnmodifiedPool: true },
  { name: 'pvp-siege-template-friendly-splash-native', verifyUnmodifiedPool: true },
  { name: 'pvp-engineering-web-siege-detonation-match-standard', web: true, requiresManualCasualties: true },
  { name: 'pvp-engineering-web-infested-turret-match-standard', web: true, requiresManualCasualties: true },
  { name: 'pvp-engineering-web-tal-darim-full-budget-match-standard', web: true,
    coldReplayRef: 'pvp-engineering-web-tal-darim-full-budget-terminal-replay-standard.public.json' },
  { name: 'pvp-engineering-web-tactics-full-budget-combat-standard', web: true, checkpoint: true },
  { name: 'pvp-engineering-web-tactics-full-budget-siege-spillover-standard', web: true, checkpoint: true, attackRevision: 76 },
  { name: 'pvp-engineering-web-tactics-full-budget-match-standard', web: true, attackRevision: 109,
    stagedArmour: { declaration: 108, reaction: 111, armour: 112, tough: 113,
      shots: [[48, 48], [76, 79], [109, 116], [150, 153]],
      batches: [[114, false, 1, []], [115, false, 1, []], [116, true, 6, [2]]] },
    coldReplayRef: 'pvp-engineering-web-tactics-full-budget-terminal-replay-standard.public.json' },
  { name: 'pvp-engineering-web-creep-displacement-full-budget-siege-standard', web: true, checkpoint: true,
    verifyUnmodifiedPool: true, siegeModeRevision: 45 },
  { name: 'pvp-engineering-web-creep-displacement-full-budget-siege-reaction-standard', web: true,
    checkpoint: true, attackRevision: 93, verifyUnmodifiedPool: true,
    stagedArmour: { declaration: 92, reaction: 95, armour: 96, tough: 97,
      shots: [[57, 57], [93, 98]], batches: [[98, true, 5, [1]]] } },
  { name: 'pvp-engineering-web-creep-displacement-full-budget-siege-spillover-standard', web: true,
    checkpoint: true, attackRevision: 133, verifyUnmodifiedPool: true,
    stagedArmour: { declaration: 132, reaction: 135, armour: 136, tough: 137,
      shots: [[57, 57], [93, 98], [133, 139]], batches: [[138, false, 1, []], [139, true, 5, [1]]] } },
  { name: 'pvp-engineering-web-creep-displacement-full-budget-siege-fifth-round-standard', web: true,
    checkpoint: true, attackRevision: 174, verifyUnmodifiedPool: true,
    stagedArmour: { declaration: 173, hit: 178, reaction: 180, armour: 181, tough: 182, batchRevision: 183,
      shots: [[57, 57], [93, 98], [133, 139], [174, 183]],
      batches: [[176, false, 1, []], [177, false, 1, []], [183, true, 5, [1]]] } },
  { name: 'pvp-engineering-web-creep-displacement-full-budget-match-standard', web: true, attackRevision: 174,
    coldReplayRef: 'pvp-engineering-web-creep-displacement-full-budget-terminal-replay-standard.public.json' },
  { name: 'pvp-engineering-web-slayer-elevated-full-budget-combat-standard', web: true, checkpoint: true,
    siegeModeRevision: 48, verifyUnmodifiedPool: true },
  { name: 'pvp-engineering-web-slayer-elevated-full-budget-siege-defender-standard', web: true, checkpoint: true,
    attackRevision: 85, siegeModeRevision: 48, verifyUnmodifiedPool: true,
    requiresManualCasualties: true, requiresSpillover: false },
  { name: 'pvp-engineering-web-slayer-elevated-full-budget-siege-spillover-standard', web: true, checkpoint: true,
    attackRevision: 120, siegeModeRevision: 48, verifyUnmodifiedPool: true },
  { name: 'pvp-engineering-web-slayer-elevated-full-budget-match-standard', web: true, attackRevision: 157,
    siegeModeRevision: 48, verifyTargetSize: true, verifyUnmodifiedPool: true, exactTerminalReplay: true,
    coldReplayRef: 'pvp-engineering-web-slayer-elevated-full-budget-terminal-replay-standard.public.json' },
];

function verifyStagedArmour(receipts, completed, settlement, options, expected) {
  assert.deepEqual(completed.map(shot => [shot.attackRevision, shot.completedRevision]), expected.shots);
  assert.deepEqual(settlement.batches.map(batch => [batch.revision, batch.mainTarget, batch.attackDice, batch.surgeResults]),
    expected.batches);
  function eventAt(revision, type, seat) {
    const receipt = receipts.find(row => row.postStateRevision === revision);
    assert.equal(receipt.applyingSeatKey, seat);
    const events = receipt.events.filter(event => event.type === type);
    assert.equal(events.length, 1);
    return events[0];
  }
  const { attackRevision, completedRevision } = settlement;
  const { hit: hitRevision = attackRevision, batchRevision = settlement.batches[0].revision } = expected;
  const declared = eventAt(expected.declaration, 'ranged_attack_declared', 'player2');
  const hit = eventAt(hitRevision, 'ranged_precision_hit_pool_rolled', 'player2');
  const reaction = eventAt(expected.reaction, 'reaction_ability_resolved', 'player1');
  const armour = eventAt(expected.armour, 'ranged_armour_pool_rolled_pending_tough', 'player2');
  const tough = eventAt(expected.tough, 'ranged_tough_choice_committed', 'player1');
  const batch = eventAt(batchRevision, 'ranged_attack', 'player2');
  const consumed = eventAt(batchRevision, 'ranged_armour_reaction_consumed', 'player2');
  const completion = eventAt(completedRevision, 'ranged_declaration_completed', 'player2');
  assert.ok(declared.profileKey.endsWith('::Shock Cannon'));
  assert.equal(declared.targetNotYetSelected, true);
  assert.equal(declared.pieceId, settlement.pieceId);
  assert.equal(completion.pieceId, settlement.pieceId);
  assert.ok(completion.declarationHash);
  assert.equal(receipts.filter(row => row.postStateRevision >= expected.declaration && row.postStateRevision <= completedRevision)
    .flatMap(row => row.events).filter(event => event.type === 'ranged_declaration_completed').length, 1);
  assert.equal(reaction.definitionId, 'card:forge/ground-armor-any@2');
  assert.equal(reaction.triggerHash, consumed.triggerHash);
  assert.equal(consumed.savedHitDiceReused, true);
  assert.equal(hit.defenceDiceRolled, false);
  assert.equal(tough.evadeDiceRolled, false);
  assert.equal(armour.targetId, batch.targetId);
  assert.equal(tough.targetId, batch.targetId);
  assert.deepEqual(hit.hitRolls, batch.stages.hit.rolls);
  assert.deepEqual(armour.armourFacts.armour.rolls, batch.stages.armour.rolls);
  assert.deepEqual(tough.convertedFailedArmourDieIndices, batch.stages.armour.convertedFailedDieIndices);

  const changedDeclaration = structuredClone(receipts);
  let hitAction = changedDeclaration.find(row => row.postStateRevision === attackRevision).action;
  while (hitAction.sourceAction) hitAction = hitAction.sourceAction;
  hitAction.attackAction.canonicalParameters.templateCenter.xInches += 1;
  assert.throws(() => verifyWave4SiegeSettlements(changedDeclaration, options), /must seal the signed template declaration/);
  if (hitRevision !== attackRevision) {
    const changedBatch = structuredClone(receipts);
    let batchAction = changedBatch[hitRevision - 1].action;
    while (batchAction.sourceAction) batchAction = batchAction.sourceAction;
    assert.equal(batchAction.attackAction.selectedBatchUnitId, batch.targetId);
    batchAction.attackAction.selectedBatchUnitId = settlement.batches[0].targetId;
    assert.throws(() => verifyWave4SiegeSettlements(changedBatch, options), /must seal the signed template declaration/);
  }
  return { declarationRevision: expected.declaration, hitRevision, reactionRevision: expected.reaction,
    armourRevision: expected.armour, toughRevision: expected.tough,
    reactionDefinitionId: reaction.definitionId, savedHitDiceReused: true, tamperedStagedDeclarationRejected: true,
    ...(hitRevision !== attackRevision ? { tamperedStagedBatchRejected: true } : {}) };
}

const results = [];
const verifiedShots = new Set();
for (const { name, web, verifyTargetSize, verifyUnmodifiedPool, requiresManualCasualties, coldReplayRef,
  checkpoint, attackRevision, stagedArmour, siegeModeRevision, requiresSpillover, exactTerminalReplay } of sources) {
  const evidenceRef = name + '.public.json';
  const evidence = JSON.parse(await fs.readFile(path.join(evidenceDirectory, evidenceRef), 'utf8'));
  const cases = (evidence.results ?? [evidence]).filter(row => row.declarationAbility !== 'Head Shot');
  for (const entry of cases) {
    const { roomId, stateHash } = entry;
    const revision = web ? entry.revision : entry.signedActions;
    const evidenceRoom = path.join(root, entry.directoryRef ?? evidence.directoryRef);
    const directory = web ? path.join(evidenceRoom, 'rooms', roomId) : evidenceRoom;
    const store = openWave3EngineeringStoreV1({ directory, filename: 'room.sqlite', readOnly: true });
    try {
      const head = await store.loadRoom(roomId);
      if (checkpoint) assert.ok(head.stateRevision >= revision);
      else {
        assert.equal(head.envelope.stateHash, stateHash);
        assert.equal(head.stateRevision, revision);
      }
      const bundle = await store.loadReplayBundle(roomId);
      const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition')
        .map(row => row.payload.payload.receipt).slice(0, revision);
      assert.equal(receipts.length, revision);
      assert.equal(receipts.at(-1).postStateHash, stateHash);
      assert.ok(receipts.every(receipt => receipt.refereeSignature));
      if (web) assert.ok(receipts.every(receipt => receipt.confirmationProofHash));
      const options = { adaptiveBatchOrder: allowsOfficialTemplateAdaptiveBatchOrderV13(head.envelope.state) };
      const { completed, pending } = verifyWave4SiegeSettlements(receipts, options);
      for (const shot of completed) verifiedShots.add(roomId + ':' + shot.attackRevision);
      if (attackRevision === undefined) assert.equal(completed.length, 1);
      assert.equal(pending, undefined);
      const settlement = attackRevision === undefined ? completed[0] : completed.find(shot => shot.attackRevision === attackRevision);
      assert.ok(settlement?.batches.some(batch => batch.mainTarget));
      const armourReaction = stagedArmour ? verifyStagedArmour(receipts, completed, settlement, options, stagedArmour) : undefined;
      let siegeMode;
      if (siegeModeRevision) {
        const transforms = receipts.filter(receipt => receipt.postStateRevision < settlement.attackRevision)
          .flatMap(receipt => receipt.events.filter(event => event.type === 'unit_mode_transformed'
            && event.modeStatusName === 'siege_mode' && event.pieceId === settlement.pieceId)
            .map(event => ({ receipt, event })));
        const { receipt, event } = transforms.at(-1);
        const payments = receipt.events.filter(row => row.type === 'ability_resource_paid');
        assert.equal(payments.length, 1);
        const [payment] = payments;
        const conversion = receipt.events.find(row => row.type === 'faction_unit_resource_conversion_applied'
          && row.pieceId === settlement.pieceId && row.paidAbilityDefinitionId === event.sourceDefinitionId);
        assert.equal(conversion.printedResourceType, 'CP');
        assert.equal(conversion.resourceType, payment.resourceType);
        assert.equal(conversion.resourceCost, payment.resourceCost);
        assert.equal(receipt.postStateRevision, siegeModeRevision);
        assert.equal(receipt.applyingSeatKey, receipts[settlement.attackRevision - 1].applyingSeatKey);
        siegeMode = { revision: siegeModeRevision, pieceId: event.pieceId, active: event.active,
          effectiveSize: event.effectiveSize, sideKey: receipt.applyingSeatKey,
          resourceType: payment.resourceType, resourceCost: payment.resourceCost };
        assert.deepEqual(siegeMode, { revision: siegeModeRevision, pieceId: settlement.pieceId, active: true,
          effectiveSize: 3, sideKey: 'player2', resourceType: 'BM', resourceCost: 1 });
        assert.deepEqual(entry.siegeModeTransforms, [siegeMode]);
      }
      const findShockCannon = (entries, where = () => true) => entries
        .filter(receipt => receipt.postStateRevision >= settlement.attackRevision && receipt.postStateRevision <= settlement.completedRevision)
        .flatMap(receipt => receipt.events)
        .find(event => event.type === 'ranged_attack' && event.weaponName === 'Shock Cannon' && where(event));
      const resolvedDamage = settlement.batches.filter(batch => !batch.skipped).map(batch => ({
        revision: batch.revision,
        targetId: batch.targetId,
        ...findShockCannon(receipts, event => event.attackResolutionHash === batch.attackResolutionHash).stages.damage,
      }));
      const tamperedSpillover = structuredClone(receipts);
      const spillover = findShockCannon(tamperedSpillover, event => !event.templateBatch.mainTarget);
      const expectsSpillover = requiresSpillover ?? (!web || attackRevision !== undefined
        && (stagedArmour?.batches.some(([, mainTarget]) => !mainTarget) ?? true));
      if (expectsSpillover) assert.ok(spillover);
      if (spillover) {
        spillover.stages.effects.surgeResults = [1];
        assert.throws(() => verifyWave4SiegeSettlements(tamperedSpillover, options), { name: 'AssertionError' });
        spillover.stages.effects.surgeResults = [];
        spillover.stages.effects.lockedInApplied = true;
        assert.throws(() => verifyWave4SiegeSettlements(tamperedSpillover, options), { name: 'AssertionError' });
      }
      const changedDamage = structuredClone(receipts);
      const attack = findShockCannon(changedDamage);
      attack.stages.damage.totalDamage += 1;
      assert.throws(() => verifyWave4SiegeSettlements(changedDamage, options), { name: 'AssertionError' });
      const changedHitPool = structuredClone(receipts);
      findShockCannon(changedHitPool).stages.hit.dice += 1;
      assert.throws(() => verifyWave4SiegeSettlements(changedHitPool, options), /match the signed batch plan/);
      const completionEvents = receipts[settlement.completedRevision - 1].events;
      const declarationCompletion = completionEvents.findIndex(event =>
        event.type === 'ranged_declaration_completed' && event.pieceId === settlement.pieceId);
      if (declarationCompletion !== -1) {
        const earlyClose = structuredClone(receipts);
        const events = earlyClose[settlement.completedRevision - 1].events;
        const [completion] = events.splice(declarationCompletion, 1);
        events.unshift(completion);
        assert.throws(() => verifyWave4SiegeSettlements(earlyClose, options), /close after its weapon completion/);
      }
      const changedCoveredModel = structuredClone(receipts);
      const changedCoverage = findShockCannon(changedCoveredModel).templateBatch;
      changedCoverage.affectedModelIds[0] += ':unsigned-substitute';
      assert.throws(() => verifyWave4SiegeSettlements(changedCoveredModel, options), /settled coverage must match/);
      const changedSignedBatch = structuredClone(receipts);
      let declaredBatch = changedSignedBatch[settlement.attackRevision - 1].action;
      while (declaredBatch.sourceAction) declaredBatch = declaredBatch.sourceAction;
      if (declaredBatch.delegateKind === 'template') declaredBatch = declaredBatch.attackAction;
      declaredBatch.rangedPlan.rangedPlanHash += ':tampered';
      assert.throws(() => verifyWave4SiegeSettlements(changedSignedBatch, options),
        /must seal the signed (template declaration|batch coverage)/);
      const skippedBatch = settlement.batches.find(batch => batch.skipped);
      if (skippedBatch) {
        const changedSkip = structuredClone(receipts);
        const skip = changedSkip[skippedBatch.revision - 1].events.find(event =>
          event.type === 'blast_template_batch_skipped' && event.targetId === skippedBatch.targetId);
        skip.targetId += ':unsigned-substitute';
        assert.throws(() => verifyWave4SiegeSettlements(changedSkip, options), /skipped batch must match the signed no-coverage action/);
      }
      const changedStageDie = structuredClone(receipts);
      const changedDice = findShockCannon(changedStageDie).stages.hit.rolls;
      changedDice[0] = changedDice[0] % 6 + 1;
      assert.throws(() => verifyWave4SiegeSettlements(changedStageDie, options), /stage dice must match the signed chance reveals/);
      const changedHitIndex = structuredClone(receipts);
      findShockCannon(changedHitIndex).stages.hit.successfulHitDieIndices.push(-1);
      assert.throws(() => verifyWave4SiegeSettlements(changedHitIndex, options), { name: 'AssertionError' });
      const changedSignedReveal = structuredClone(receipts);
      const firstSignedRoll = changedSignedReveal[settlement.attackRevision - 1].chanceReveal?.reveals[0];
      assert.ok(firstSignedRoll, 'The selected Shock Cannon declaration needs a signed roll to verify');
      firstSignedRoll.outcome = firstSignedRoll.outcome % 6 + 1;
      assert.throws(() => verifyWave4SiegeSettlements(changedSignedReveal, options), /must match the signed action reveals/);
      const poolChecks = v28Terminal ? completed.flatMap(shot => shot.batches) : settlement.batches;
      if (verifyUnmodifiedPool) for (const batch of poolChecks.filter(batch => !batch.skipped)) {
        assert.equal(batch.attackDice, batch.coveredModels + (batch.mainTarget ? 4 : 0));
      }
      let signedShotBatches;
      let firebatBatchRevisions;
      if (v28Terminal) {
        signedShotBatches = completed.map(shot => [shot.attackRevision, shot.completedRevision,
          shot.batches.map(batch => batch.revision)]);
        assert.deepEqual(signedShotBatches, [[69, 71, [69, 71]], [132, 134, [132, 133, 134]], [185, 187, [185, 187]]]);
        const firebat = verifyWave4FirebatSettlements(receipts);
        assert.deepEqual(firebat, entry.firebatSettlements);
        assert.equal(firebat.completed.length, 1);
        firebatBatchRevisions = firebat.completed[0].resolved.map(batch => batch.revision);
        assert.deepEqual(firebatBatchRevisions, [80, 83]);
      }
      const selectedBatches = settlement.batches.filter(batch => batch.defenderChoice);
      if (selectedBatches.length) {
        const changedRoll = structuredClone(receipts);
        const resumed = findShockCannon(changedRoll, event =>
          event.attackResolutionHash === selectedBatches[0].attackResolutionHash);
        resumed.chanceReveals[0] = resumed.chanceReveals[0] % 6 + 1;
        assert.throws(() => verifyWave4SiegeSettlements(changedRoll, options), /different chance reveals/);
        const changedSigner = structuredClone(receipts);
        const casualty = changedSigner.find(receipt => receipt.postStateRevision > settlement.attackRevision
          && receipt.postStateRevision <= selectedBatches[0].revision
          && receipt.action.actionType === 'choose_blast_template_casualties');
        assert.ok(casualty);
        casualty.applyingSeatKey = casualty.applyingSeatKey === 'player1' ? 'player2' : 'player1';
        assert.throws(() => verifyWave4SiegeSettlements(changedSigner, options), /signed by the affected unit owner/);
      }
      const aftershockTargets = verifyTargetSize ? completed.flatMap(shot => shot.batches).filter(batch => !batch.skipped)
        .map(batch => {
          const target = head.envelope.state.pieces.find(piece => piece.id === batch.targetId);
          const resolved = receipts[batch.revision - 1].events.find(event =>
            event.type === 'ranged_attack' && event.attackResolutionHash === batch.attackResolutionHash);
          const { damagePerDie, totalDamage } = resolved.stages.damage;
          assert.equal(damagePerDie, Math.max(1, target.sizeCharacteristic));
          return { targetId: target.id, mainTarget: batch.mainTarget, size: target.sizeCharacteristic, damagePerDie, totalDamage };
        }) : [];
      if (verifyTargetSize) assert.equal(new Set(aftershockTargets.map(target => target.size)).size, 2);
      if (web) {
        if (checkpoint) assert.equal(evidence.status, 'verified_signed_combat_checkpoint');
        else assert.ok(entry.terminal && entry.recoveredBothSeats);
        assert.deepEqual(completed, entry.siegeSettlements.completed);
      }
      if (requiresManualCasualties) assert.ok(selectedBatches.length > 0);
      if (coldReplayRef) {
        const cold = JSON.parse(await fs.readFile(path.join(evidenceDirectory, coldReplayRef), 'utf8')).results[0];
        const { newSignedActions, ...replayed } = cold;
        assert.equal(newSignedActions, 0);
        assert.ok(cold.recoveredBothSeats);
        for (const key of ['roomId', 'revision', 'stateHash', 'round', 'scores', 'winnerSideKey', 'terminal', 'siegeSettlements']) {
          assert.deepEqual(cold[key], entry[key], key);
        }
        if (exactTerminalReplay) assert.deepEqual(replayed, entry);
      }
      if (stagedArmour || siegeModeRevision) {
        const inventory = JSON.parse(await fs.readFile(
          path.join(root, 'content/source-releases/wave4-20261127/abilities/ability-diff.json'), 'utf8'));
        const sourceHeld = inventory.definitions.filter(definition => definition.sourceHolds.length);
        assert.equal(sourceHeld.length, 39);
        const scope = JSON.parse(await fs.readFile(path.join(directory, 'scope.json'), 'utf8'));
        const roomDefinitions = new Set([...scope.sourceDefinitionIds, ...scope.roundDefinitionIds,
          ...scope.characteristicRuntimeDefinitionIds]);
        assert.ok(sourceHeld.every(definition => !roomDefinitions.has(definition.definitionId)));
      }
      results.push({ evidenceRef, roomId, signedActions: revision, stateHash,
        ...(entry.declarationAbility ? { declarationAbility: entry.declarationAbility } : {}),
        ...(web ? (checkpoint ? { webCheckpoint: true } : { webTerminal: true }) : {}),
        ...(coldReplayRef ? { coldReplayRef } : {}),
        ...(signedShotBatches ? { signedShotBatches, firebatBatchRevisions } : {}),
        ...(armourReaction ? { armourReaction, completedShotsInRoom: completed.length } : {}),
        ...(siegeMode ? { siegeMode } : {}),
        ...(verifyTargetSize ? { aftershockTargets } : {}),
        attackerDestroyed: head.envelope.state.pieces.find(piece => piece.id === settlement.pieceId).isDestroyed === true,
        settlement, resolvedDamage, ...(verifyUnmodifiedPool ? { unmodifiedMainAndSplashPoolsVerified: true } : {}),
        ...(spillover ? { unauthorizedSpilloverSurgeRejected: true, unauthorizedSpilloverLockedInRejected: true } : {}),
        ...(selectedBatches.length ? { signedCasualtyBatches: selectedBatches.length, tamperedResumeRollRejected: true,
          wrongDefenderSignerRejected: true } : {}),
        tamperedDamageRejected: true, tamperedStageDieRejected: true, tamperedHitIndexRejected: true,
        tamperedHitPoolSizeRejected: true,
        ...(declarationCompletion !== -1 ? { prematureDeclarationClosureRejected: true } : {}),
        signedBatchCoverageVerified: true, tamperedCoveredModelRejected: true, tamperedSignedBatchSealRejected: true,
        ...(skippedBatch ? { signedSkipVerified: true, tamperedSkippedTargetRejected: true } : {}),
        batchDiceMatchSignedActionReveals: true, tamperedSignedRollRejected: true });
    } finally {
      store.close();
    }
  }
}
assert.equal(results.length, v28Terminal ? 1 : trooperDeclaration ? 2 : 21);
assert.equal(verifiedShots.size, v28Terminal ? 3 : trooperDeclaration ? 2 : 21);
const report = { schema: 'starcraft_tmg_wave4_siege_settlement_receipts_v1', status: 'verified_existing_scope_receipts',
  verifiedDistinctShots: verifiedShots.size, results, sourceHeldDefinitions: 39, fullMatchAdmission: false, newGameAtoms: 0 };
const output = path.join(evidenceDirectory, v28Terminal ? 'pvp-siege-template-v28-terminal-audit.public.json'
  : trooperDeclaration ? 'pvp-siege-template-trooper-declaration-audit.public.json'
  : 'pvp-siege-template-settlement-audit.public.json');
await atomicWrite(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ evidenceRef: path.relative(root, output), verifiedShots: verifiedShots.size }));
