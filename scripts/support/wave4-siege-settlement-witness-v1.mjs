import assert from 'node:assert/strict';

const weaponName = 'Shock Cannon';

function sourceAction(action) {
  while (action.sourceAction) action = action.sourceAction;
  return action;
}

export function verifyWave4SiegeSettlements(receipts, { adaptiveBatchOrder = false, requireComplete = true } = {}) {
  const completed = [];
  let shot;
  for (const receipt of receipts) {
    const action = sourceAction(receipt.action);
    const revision = receipt.postStateRevision;
    if (action.actionType === 'blast_template_attack' && action.weaponName === weaponName) {
      assert.equal(shot, undefined, 'Shock Cannon must finish before another declaration');
      const { primaryTargetUnitId, primaryTargetModelId, templateCenter, batchOrderUnitIds } = action.canonicalParameters;
      assert.ok(primaryTargetModelId && Number.isFinite(templateCenter.xInches) && Number.isFinite(templateCenter.yInches));
      assert.ok(batchOrderUnitIds.includes(primaryTargetUnitId) && action.templateDeclarationHash);
      shot = { pieceId: action.pieceId, attackRevision: revision, primaryTargetUnitId, primaryTargetModelId,
        templateCenter, templateDeclarationHash: action.templateDeclarationHash, batchOrderUnitIds, batches: [] };
    }
    let casualtyChoice;
    for (const event of receipt.events) {
      if (event.type === 'ranged_attack' && event.weaponName === weaponName) {
        assert.equal(event.pieceId, shot?.pieceId, 'Shock Cannon needs a signed template declaration');
        const { targetId, templateBatch: batch, stages, attackResolutionHash, casualtyModelIds } = event;
        const covered = batch.affectedModelIds.length;
        assert.equal(batch.unitId, targetId);
        assert.equal(batch.mainTarget, targetId === shot.primaryTargetUnitId);
        assert.equal(batch.sourceRateOfAttackModifier, batch.mainTarget ? 4 : 0);
        if (!batch.declaredAffectedModelIds) assert.equal(batch.baseAttackDice, covered + batch.sourceRateOfAttackModifier);
        assert.deepEqual(stages.effects.surgeRolls, []);
        assert.deepEqual(stages.effects.surgeResults, batch.mainTarget ? [covered] : []);
        assert.equal(stages.effects.surgeCapacity, stages.effects.surgeMatched ? covered : 0);
        assert.equal(stages.effects.bypassedArmourHits,
          Math.min(stages.hit.hits, stages.effects.surgeCapacity + stages.effects.criticalHitCapacity));
        const { guardianShieldDice, pointDefenseDice } = stages.effects.attackPoolRemoval;
        if (!batch.mainTarget) assert.equal(stages.hit.dice, covered - guardianShieldDice - pointDefenseDice);
        assert.equal(stages.hit.dice, stages.effects.effectiveRateOfAttack);
        assert.equal(stages.armour.dice, stages.hit.hits - stages.effects.bypassedArmourHits);
        const { armour, evade, damage } = stages;
        assert.equal(evade.damagePoolBeforeEvade, stages.hit.hits - armour.saves);
        assert.equal(evade.dice, evade.eligible ? evade.damagePoolBeforeEvade : 0);
        assert.equal(evade.confirmedDamageDice, evade.damagePoolBeforeEvade - evade.saves);
        assert.equal(damage.damagePoolDice, evade.confirmedDamageDice);
        assert.equal(damage.totalDamage, damage.damagePoolDice * damage.damagePerDie);
        assert.ok(attackResolutionHash);
        assert.ok(casualtyModelIds.every(id => batch.affectedModelIds.includes(id)));
        let defenderChoice;
        if (shot.pendingCasualty) {
          assert.deepEqual(shot.pendingCasualty, { targetId, ownerSideKey: batch.sideKey, resolutionHash: attackResolutionHash });
          assert.equal(casualtyChoice?.sideKey, batch.sideKey);
          assert.equal(casualtyChoice.chanceReusedWithoutReroll, true);
          const { sideKey, chanceReusedWithoutReroll } = casualtyChoice;
          defenderChoice = { sideKey, chanceReusedWithoutReroll };
          delete shot.pendingCasualty;
        }
        const supplyLost = event.currentSupplyBefore - event.currentSupplyAfter;
        const supply = receipt.events.filter(row => row.type === 'supply_loss_recorded' && row.unitId === targetId);
        assert.equal(supply.reduce((total, row) => total + row.supplyDelta, 0), supplyLost);
        assert.ok(supply.every(row => row.ownerSideKey === batch.sideKey));
        shot.batches.push({ revision, targetId, mainTarget: batch.mainTarget, coveredModels: covered,
          attackDice: stages.hit.dice, armourDice: stages.armour.dice, surgeResults: stages.effects.surgeResults,
          bypassedArmourHits: stages.effects.bypassedArmourHits, supplyLost, casualtyModelIds, attackResolutionHash,
          ...(defenderChoice ? { defenderChoice } : {}) });
        continue;
      }
      if (!shot) continue;
      if (event.type === 'blast_template_casualties_pending') {
        assert.equal(shot.pendingCasualty, undefined);
        const { targetId, ownerSideKey, resolutionHash } = event;
        shot.pendingCasualty = { targetId, ownerSideKey, resolutionHash };
      }
      if (event.type === 'blast_template_defender_casualties_chosen') casualtyChoice = event;
      if (event.type === 'blast_template_batch_skipped') {
        shot.batches.push({ revision, targetId: event.targetId, skipped: event.reason });
      }
      if (event.type === 'ranged_weapon_completed' && event.pieceId === shot.pieceId) {
        assert.equal(receipt.events.filter(row => row.type === event.type && row.pieceId === shot.pieceId).length, 1);
        assert.equal(shot.pendingCasualty, undefined);
        const order = shot.batches.map(batch => batch.targetId);
        assert.equal(order[0], shot.batchOrderUnitIds[0]);
        assert.deepEqual(adaptiveBatchOrder ? [...order].sort() : order,
          adaptiveBatchOrder ? [...shot.batchOrderUnitIds].sort() : shot.batchOrderUnitIds);
        completed.push({ ...shot, completedRevision: revision });
        shot = undefined;
      }
    }
  }
  if (requireComplete) assert.equal(shot, undefined, 'Shock Cannon has unresolved template batches');
  return { completed, ...(shot ? { pending: shot } : {}) };
}
