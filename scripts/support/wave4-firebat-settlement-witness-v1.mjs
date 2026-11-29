import assert from 'node:assert/strict';
import { verifyWave4RangedTemplatePools } from './wave4-siege-settlement-witness-v1.mjs';

function verifyMeleePools(event) {
  const { stages, templateBatch } = event;
  assert.equal(stages.hitRolls.length, templateBatch.affectedModelIds.length);
  assert.deepEqual(stages.surgeRolls, []);
  assert.equal(stages.surgeResult, templateBatch.mainTarget ? templateBatch.affectedModelIds.length : 0);
  assert.equal(stages.armourDice, stages.hits - stages.bypassedArmourDice);
  const damageBeforeEvade = stages.hits - stages.armourSaves;
  assert.equal(stages.evadeDice, stages.evadeEligible ? damageBeforeEvade : 0);
  assert.equal(stages.totalDamage, (damageBeforeEvade - stages.evadeSaves) * stages.damagePerDie);
}

function sourceAction(action) {
  while (action.sourceAction) action = action.sourceAction;
  return action;
}

export function verifyWave4FirebatSettlements(receipts, { requireComplete = true, rangedOnly = false } = {}) {
  const completed = [];
  let shot;

  for (const receipt of receipts) {
    const { action, events, postStateRevision: revision } = receipt;
    const source = sourceAction(action);
    if (shot?.pending && !shot.melee && source.actionType === 'choose_blast_template_casualties'
      && source.pieceId === shot.pending.targetId) {
      assert.equal(action.sideKey, shot.pending.ownerSideKey);
      assert.equal(receipt.applyingSeatKey, shot.pending.ownerSideKey,
        'Fire it Up casualties must be signed by the affected unit owner');
      assert.equal(shot.casualtySelectionRevision, undefined);
      shot.casualtySelectionRevision = revision;
    }
    for (const event of events) {
      if (['firebat_flamer_declared', 'firebat_flamer_fight_declared'].includes(event.type)) {
        const melee = event.type === 'firebat_flamer_fight_declared';
        if (rangedOnly && melee) continue;
        assert.equal(shot, undefined, 'Firebat must complete its previous weapon');
        const { pieceId, batchIds, numericModelIds, coverageReceiptHash } = event;
        const flamerModelIds = melee ? [event.templateModelId] : event.flamerModelIds;
        assert.ok(coverageReceiptHash && numericModelIds.every(id => !flamerModelIds.includes(id)));
        assert.equal(new Set(batchIds).size, batchIds.length);
        shot = { pieceId, melee, declarationRevision: revision, coverageReceiptHash, batchIds,
          resolved: [], skipped: [], removed: new Set() };
        continue;
      }
      if (!shot) continue;
      const { pieceId, melee, resolved, skipped, removed } = shot;
      const damageType = melee ? 'close_combat_attack' : 'ranged_attack';
      const completionType = melee ? 'firebat_melee_weapon_completed' : 'ranged_weapon_completed';
      const pendingMatches = melee
        ? event.type === 'melee_attack_roll_resolved_pending_defender_casualty' && event.attackerPieceId === pieceId
        : event.type === 'blast_template_casualties_pending';
      if (pendingMatches) {
        assert.equal(shot.pending, undefined);
        shot.pending = event;
      }
      if (event.type === 'blast_template_batch_skipped' && !melee && source.pieceId === pieceId) {
        assert.equal(event.reason, 'no_remaining_declared_affected_model');
        assert.ok(source.actionType === 'resolve_blast_template_batch' && source.targetId === event.targetId
          && source.skipReason === event.reason && !source.rangedPlan,
        'Fire it Up skipped batch must match the signed no-coverage action');
        assert.equal(receipt.chanceReveal?.reveals.length ?? 0, 0, 'Skipped Fire it Up batches must not roll');
        skipped.push(source.selectedBatchId);
      }
      if (event.type === damageType && event.pieceId === pieceId && event.firebatBatchId) {
        const { firebatBatchId: batchId, targetId, templateBatch, casualtyModelIds, stages } = event;
        const affected = templateBatch?.affectedModelIds ?? [];
        if (templateBatch) {
          assert.equal(templateBatch.unitId, targetId);
          assert.ok(affected.length && affected.every(id => !removed.has(id)), 'removed model returned to a later template batch');
          assert.ok(casualtyModelIds.every(id => affected.includes(id)));
          assert.equal(templateBatch.appliesRateOfAttackModifiers, templateBatch.mainTarget);
          if (melee) verifyMeleePools(event);
          else verifyWave4RangedTemplatePools(event);
        }
        const casualty = shot.pending;
        let casualtyOwner;
        if (casualty) {
          casualtyOwner = melee ? casualty.defenderSideKey : casualty.ownerSideKey;
          if (templateBatch) assert.equal(templateBatch.sideKey, casualtyOwner);
          if (melee) {
            const choice = events.find(row => row.type === 'melee_defender_casualty_selection_resolved'
              && row.pendingHash === casualty.pendingHash);
            assert.ok(choice);
            assert.equal(action.sideKey, casualtyOwner);
            assert.equal(receipt.applyingSeatKey, casualtyOwner,
              'Flame Strike casualties must be signed by the affected unit owner');
            assert.equal(choice.targetPieceId, targetId);
            assert.equal(choice.defenderSideKey, casualtyOwner);
            assert.deepEqual(choice.casualtyModelIds, casualtyModelIds);
            assert.deepEqual(stages, casualty.stages, 'Flame Strike resumed with different dice or damage');
          } else {
            const choice = events.find(row => row.type === 'blast_template_defender_casualties_chosen');
            assert.ok(choice && shot.casualtySelectionRevision);
            assert.equal(casualty.targetId, targetId);
            assert.equal(casualty.resolutionHash, event.attackResolutionHash);
            assert.equal(choice.sideKey, casualtyOwner);
            assert.equal(choice.chanceReusedWithoutReroll, true);
            assert.deepEqual(event.chanceReveals, casualty.chanceReveals, 'Fire it Up resumed with different dice');
          }
          delete shot.pending;
          delete shot.casualtySelectionRevision;
        }
        const supply = events.filter(row => row.type === 'supply_loss_recorded' && row.unitId === targetId);
        const supplyLost = event.currentSupplyBefore - event.currentSupplyAfter;
        assert.equal(supply.reduce((sum, row) => sum + row.supplyDelta, 0), supplyLost);
        const targetOwner = templateBatch?.sideKey ?? casualtyOwner;
        if (targetOwner) assert.ok(supply.every(row => row.ownerSideKey === targetOwner));
        for (const id of casualtyModelIds) removed.add(id);
        const targetKind = templateBatch ? (templateBatch.mainTarget ? 'primary' : 'spillover') : 'numeric';
        resolved.push({ revision, batchId, targetId, targetKind,
          ...(templateBatch ? { coveredModels: affected.length, targetOwner } : {}),
          attackDice: melee ? stages.hitRolls.length : stages.hit.dice,
          armourDice: melee ? stages.armourDice : stages.armour.dice,
          evadeDice: melee ? stages.evadeDice : stages.evade.dice,
          ...(!templateBatch ? {} : { fixedSurge: melee ? stages.surgeResult : stages.effects.surgeResults[0] ?? 0 }),
          totalDamage: melee ? stages.totalDamage : stages.damage.totalDamage, casualtyModelIds, supplyLost,
          ...(casualtyOwner ? { casualtyOwner, reusedOriginalDice: true } : {}) });
      }
      if (event.type === completionType && event.pieceId === pieceId) {
        assert.equal(events.filter(row => row.type === completionType && row.pieceId === pieceId).length, 1);
        assert.equal(shot.pending, undefined);
        assert.deepEqual([...resolved.map(row => row.batchId), ...skipped].sort(), [...shot.batchIds].sort());
        completed.push({ pieceId, melee, declarationRevision: shot.declarationRevision,
          coverageReceiptHash: shot.coverageReceiptHash, completionRevision: revision, resolved, skipped });
        shot = undefined;
      }
    }
  }
  if (requireComplete) assert.equal(shot, undefined, 'Firebat has unresolved weapon batches');
  return { completed, ...(shot ? { pendingDeclarationRevision: shot.declarationRevision } : {}) };
}
