import assert from 'node:assert/strict';
import { hashStarcraftTmgContract } from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import { resolveOfficialArmourChoiceV1 } from '../../packages/rule-atoms/official-armour-choice-kernel-v1.mjs';

const weaponName = 'Shock Cannon';
const batchRollActions = new Set([
  'blast_template_attack',
  'resolve_blast_template_batch',
  'roll_ranged_attack_hit_pool',
  'resolve_ranged_attack_defence_pool',
  'resolve_ranged_attack_evade_pool',
]);

function sourceAction(action) {
  while (action.sourceAction) action = action.sourceAction;
  return action;
}

function shockCannonDeclaration(action) {
  if (action.weaponName !== weaponName) return undefined;
  if (action.actionType === 'blast_template_attack') return action;
  if (action.actionType !== 'roll_ranged_attack_hit_pool' || action.delegateKind !== 'template'
    || !['blast_template_attack', 'resolve_blast_template_batch'].includes(action.attackAction?.actionType)) return undefined;
  assert.equal(action.attackActionHash, hashStarcraftTmgContract(action.attackAction),
    'Shock Cannon hit stage must seal the signed template declaration');
  assert.equal(action.pieceId, action.attackAction.pieceId);
  assert.equal(action.weaponName, action.attackAction.weaponName);
  assert.equal(action.sideKey, action.attackAction.sideKey);
  assert.equal(action.targetId, action.attackAction.targetId);
  return action.attackAction.actionType === 'blast_template_attack' ? action.attackAction : undefined;
}

function succeeds(roll, threshold) {
  return roll === 6 || (roll !== 1 && roll >= threshold);
}

function verifySignedTemplateDice(event) {
  const { hit, effects, armour, evade } = event.stages;
  assert.ok(event.chanceReveals.every(roll => Number.isInteger(roll) && roll >= 1 && roll <= 6));
  assert.deepEqual(event.chanceReveals, [
    ...hit.rolls, ...effects.surgeRolls,
    ...armour.rolls, ...armour.unusedPreallocatedRolls,
    ...evade.rolls, ...evade.unusedPreallocatedRolls,
  ], 'Template stage dice must match the signed chance reveals');
  assert.equal(hit.rolls.length, hit.dice);
  assert.equal(hit.thresholdByDieIndex.length, hit.dice);
  const successfulHitIndices = hit.rolls.flatMap((roll, index) =>
    succeeds(roll, hit.thresholdByDieIndex[index]) ? [index] : []);
  assert.deepEqual(hit.successfulHitDieIndices, successfulHitIndices);
  const failedHitIndices = hit.rolls.flatMap((_, index) => successfulHitIndices.includes(index) ? [] : [index]);
  assert.deepEqual(hit.failedHitDieIndices, failedHitIndices);
  const convertedHitIndices = new Set(hit.convertedFailedHitDieIndices);
  assert.equal(convertedHitIndices.size, hit.convertedFailedHitDieIndices.length);
  assert.ok([...convertedHitIndices].every(index => failedHitIndices.includes(index)));
  assert.equal(hit.hits, successfulHitIndices.length + convertedHitIndices.size);

  assert.equal(armour.rolls.length, armour.dice);
  const { saves } = resolveOfficialArmourChoiceV1({ rolls: armour.rolls, threshold: armour.threshold,
    tough: armour.toughValue ?? 0, convertedFailedDieIndices: armour.convertedFailedDieIndices ?? [] });
  assert.equal(armour.saves, saves);
  assert.equal(evade.rolls.length, evade.dice);
  assert.equal(evade.saves, evade.rolls.filter(roll => succeeds(roll, evade.effectiveThreshold)).length);
}

export function verifyWave4RangedTemplatePools(event, { mainRateModifier = 0 } = {}) {
  const { templateBatch: batch, stages } = event;
  const covered = batch.affectedModelIds.length;
  const declared = batch.declaredAffectedModelIds ?? batch.affectedModelIds;
  assert.ok(covered > 0 && batch.affectedModelIds.every(id => declared.includes(id)));
  assert.equal(batch.baseAttackDice, declared.length + (batch.mainTarget ? mainRateModifier : 0));
  assert.deepEqual(stages.effects.surgeRolls, []);
  assert.deepEqual(stages.effects.surgeResults, batch.mainTarget ? [covered] : []);
  assert.equal(stages.effects.surgeCapacity, stages.effects.surgeMatched ? covered : 0);
  assert.equal(stages.effects.bypassedArmourHits,
    Math.min(stages.hit.hits, stages.effects.surgeCapacity + stages.effects.criticalHitCapacity));

  const { guardianShieldDice, pointDefenseDice } = stages.effects.attackPoolRemoval;
  assert.equal(stages.effects.printedRateOfAttack, null);
  assert.equal(stages.effects.burstFireApplied, false);
  if (!batch.mainTarget) assert.equal(stages.effects.lockedInApplied, false);
  if (!batch.mainTarget) assert.equal(stages.hit.dice, covered - guardianShieldDice - pointDefenseDice);
  assert.equal(stages.hit.dice, stages.effects.effectiveRateOfAttack);
  const { armour, evade, damage } = stages;
  assert.equal(armour.dice, stages.hit.hits - stages.effects.bypassedArmourHits);
  assert.equal(evade.damagePoolBeforeEvade, stages.hit.hits - armour.saves);
  assert.equal(evade.dice, evade.eligible ? evade.damagePoolBeforeEvade : 0);
  assert.equal(evade.confirmedDamageDice, evade.damagePoolBeforeEvade - evade.saves);
  assert.equal(damage.damagePoolDice, evade.confirmedDamageDice);
  assert.equal(damage.totalDamage, damage.damagePoolDice * damage.damagePerDie);
  verifySignedTemplateDice(event);
}

export function verifyWave4SiegeSettlements(receipts, { adaptiveBatchOrder = false, requireComplete = true } = {}) {
  const completed = [];
  let shot;
  let signedBatchAction;
  let batchRolls = [];
  let pendingCasualtyRolls;
  let signedCasualtyChoice;
  let declaredPieceId;
  function consumeBatchRolls(reveals) {
    assert.deepEqual(reveals, batchRolls, 'Shock Cannon batch dice must match the signed action reveals');
    batchRolls = [];
  }
  for (const receipt of receipts) {
    const action = sourceAction(receipt.action);
    const revision = receipt.postStateRevision;
    const declaration = shockCannonDeclaration(action);
    if (declaration) {
      assert.equal(shot, undefined, 'Shock Cannon must finish before another declaration');
      const { primaryTargetUnitId, primaryTargetModelId, templateCenter, batchOrderUnitIds } = declaration.canonicalParameters;
      assert.ok(primaryTargetModelId && Number.isFinite(templateCenter.xInches) && Number.isFinite(templateCenter.yInches));
      assert.ok(batchOrderUnitIds.includes(primaryTargetUnitId) && declaration.templateDeclarationHash);
      shot = { pieceId: declaration.pieceId, attackRevision: revision, primaryTargetUnitId, primaryTargetModelId,
        templateCenter, templateDeclarationHash: declaration.templateDeclarationHash, batchOrderUnitIds, batches: [] };
    }
    const batchAction = action.actionType === 'roll_ranged_attack_hit_pool' && action.delegateKind === 'template'
      ? action.attackAction : action;
    if (shot && batchAction?.pieceId === shot.pieceId
      && ['blast_template_attack', 'resolve_blast_template_batch'].includes(batchAction.actionType)) {
      assert.equal(signedBatchAction, undefined, 'Shock Cannon must settle the current signed batch before selecting another');
      assert.ok(shot.batchOrderUnitIds.includes(batchAction.targetId));
      if (batchAction.rangedPlan) {
        const { rangedPlanHash, ...plan } = batchAction.rangedPlan;
        assert.equal(rangedPlanHash, hashStarcraftTmgContract(plan), 'Shock Cannon must seal the signed batch coverage');
        assert.equal(plan.templateBatch.unitId, batchAction.targetId);
      }
      signedBatchAction = batchAction;
    }
    // Reactions can generate independent dice while a template batch is paused.
    if (shot && action.pieceId === shot.pieceId && batchRollActions.has(action.actionType)) {
      batchRolls.push(...(receipt.chanceReveal?.reveals ?? []).map(reveal => reveal.outcome));
    }
    if (shot && action.actionType === 'choose_blast_template_casualties') {
      assert.ok(shot.pendingCasualty, 'Shock Cannon casualties require a pending batch');
      assert.equal(signedCasualtyChoice, undefined);
      assert.ok(receipt.refereeSignature && receipt.confirmationProofHash);
      assert.equal(receipt.action.sideKey, shot.pendingCasualty.ownerSideKey);
      assert.equal(receipt.applyingSeatKey, shot.pendingCasualty.ownerSideKey,
        'Shock Cannon casualties must be signed by the affected unit owner');
      signedCasualtyChoice = action.canonicalParameters;
    }
    let casualtyChoice;
    for (const event of receipt.events) {
      if (event.type === 'ranged_attack_declared' && event.profileKey?.endsWith('::' + weaponName)) {
        declaredPieceId = event.pieceId;
      }
      if (event.type === 'ranged_declaration_completed' && event.pieceId === declaredPieceId) {
        assert.fail('Shock Cannon declaration must close after its weapon completion');
      }
      if (event.type === 'ranged_attack' && event.weaponName === weaponName) {
        assert.equal(event.pieceId, shot?.pieceId, 'Shock Cannon needs a signed template declaration');
        const { targetId, templateBatch: batch, stages, attackResolutionHash, casualtyModelIds } = event;
        const covered = batch.affectedModelIds.length;
        assert.equal(targetId, signedBatchAction?.targetId, 'Shock Cannon must settle the signed batch target');
        assert.deepEqual(batch, signedBatchAction.rangedPlan?.templateBatch,
          'Shock Cannon settled coverage must match the signed batch coverage');
        assert.equal(event.sourceProfileHash, signedBatchAction.rangedPlan.sourceProfileHash);
        assert.equal(stages.hit.dice, signedBatchAction.rangedPlan.chance.layout.hit,
          'Shock Cannon attack dice must match the signed batch plan');
        assert.equal(batch.unitId, targetId);
        assert.equal(batch.mainTarget, targetId === shot.primaryTargetUnitId);
        assert.equal(batch.sourceRateOfAttackModifier, batch.mainTarget ? 4 : 0);
        assert.ok(attackResolutionHash);
        assert.ok(casualtyModelIds.every(id => batch.affectedModelIds.includes(id)));
        let defenderChoice;
        if (shot.pendingCasualty) {
          assert.deepEqual(shot.pendingCasualty, { targetId, ownerSideKey: batch.sideKey, resolutionHash: attackResolutionHash });
          assert.ok(signedCasualtyChoice, 'Shock Cannon casualties require the target owner’s signature');
          assert.equal(casualtyChoice?.sideKey, batch.sideKey);
          assert.equal(casualtyChoice.chanceReusedWithoutReroll, true);
          assert.deepEqual(event.chanceReveals, pendingCasualtyRolls, 'Shock Cannon resumed with different chance reveals');
          if (signedCasualtyChoice.casualtyModelIds) {
            assert.deepEqual(casualtyModelIds, signedCasualtyChoice.casualtyModelIds);
          }
          const { sideKey, chanceReusedWithoutReroll } = casualtyChoice;
          defenderChoice = { sideKey, chanceReusedWithoutReroll };
          delete shot.pendingCasualty;
          pendingCasualtyRolls = undefined;
          signedCasualtyChoice = undefined;
        }
        verifyWave4RangedTemplatePools(event, { mainRateModifier: 4 });
        if (!defenderChoice) consumeBatchRolls(event.chanceReveals);
        const supplyLost = event.currentSupplyBefore - event.currentSupplyAfter;
        const supply = receipt.events.filter(row => row.type === 'supply_loss_recorded' && row.unitId === targetId);
        assert.equal(supply.reduce((total, row) => total + row.supplyDelta, 0), supplyLost);
        assert.ok(supply.every(row => row.ownerSideKey === batch.sideKey));
        shot.batches.push({ revision, targetId, mainTarget: batch.mainTarget, coveredModels: covered,
          attackDice: stages.hit.dice, armourDice: stages.armour.dice, surgeResults: stages.effects.surgeResults,
          bypassedArmourHits: stages.effects.bypassedArmourHits, supplyLost, casualtyModelIds, attackResolutionHash,
          ...(defenderChoice ? { defenderChoice } : {}) });
        signedBatchAction = undefined;
        continue;
      }
      if (!shot) continue;
      if (event.type === 'blast_template_casualties_pending') {
        assert.equal(shot.pendingCasualty, undefined);
        const { targetId, ownerSideKey, resolutionHash, chanceReveals } = event;
        assert.ok(Array.isArray(chanceReveals) && chanceReveals.length);
        consumeBatchRolls(chanceReveals);
        shot.pendingCasualty = { targetId, ownerSideKey, resolutionHash };
        pendingCasualtyRolls = chanceReveals;
      }
      if (event.type === 'blast_template_defender_casualties_chosen') casualtyChoice = event;
      if (event.type === 'blast_template_batch_skipped') {
        assert.equal(event.reason, 'no_remaining_declared_affected_model');
        assert.ok(signedBatchAction?.targetId === event.targetId
          && signedBatchAction.skipReason === event.reason && !signedBatchAction.rangedPlan,
        'Shock Cannon skipped batch must match the signed no-coverage action');
        assert.equal(batchRolls.length, 0, 'Skipped Shock Cannon batches must not roll');
        shot.batches.push({ revision, targetId: event.targetId, skipped: event.reason });
        signedBatchAction = undefined;
      }
      if (event.type === 'ranged_weapon_completed' && event.pieceId === shot.pieceId) {
        assert.equal(receipt.events.filter(row => row.type === event.type && row.pieceId === shot.pieceId).length, 1);
        assert.equal(shot.pendingCasualty, undefined);
        assert.equal(signedBatchAction, undefined);
        assert.equal(batchRolls.length, 0);
        const order = shot.batches.map(batch => batch.targetId);
        assert.equal(order[0], shot.batchOrderUnitIds[0]);
        assert.deepEqual(adaptiveBatchOrder ? [...order].sort() : order,
          adaptiveBatchOrder ? [...shot.batchOrderUnitIds].sort() : shot.batchOrderUnitIds);
        if (event.pieceId === declaredPieceId) {
          const completions = receipt.events.filter(row => row.type === 'ranged_declaration_completed'
            && row.pieceId === shot.pieceId);
          assert.equal(completions.length, 1, 'Shock Cannon declaration must close once with the weapon');
          assert.ok(receipt.events.indexOf(completions[0]) > receipt.events.indexOf(event),
            'Shock Cannon declaration must close after its weapon completion');
          declaredPieceId = undefined;
        }
        completed.push({ ...shot, completedRevision: revision });
        shot = undefined;
      }
    }
  }
  if (requireComplete) assert.equal(shot, undefined, 'Shock Cannon has unresolved template batches');
  return { completed, ...(shot ? { pending: shot } : {}) };
}
