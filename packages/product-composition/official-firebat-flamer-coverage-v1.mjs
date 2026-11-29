import { hashStarcraftTmgContract as hash } from '../authoritative-engine/referee-crypto-v1.mjs';
import { verifyOfficialFirebatSourceBundleV1 } from '../source-data/official-firebat-source-v1.mjs';
import { prepareOfficialFirebatModelSubstitutionV1 } from '../rule-atoms/official-firebat-model-substitution-v1.mjs';
import { createOfficialModelBaseFootprintV1, createOfficialPhysicalFootprintV1,
  evaluateOfficialPhysicalFootprintRelationV1 } from '../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import { normalizeOfficialElevationV1 } from '../rule-atoms/official-elevation-contract-v1.mjs';
import { evaluateOfficialElevatedLineOfSightV1 } from '../rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import { projectOfficialRangedTerrainForLosV1 } from './official-ranged-terrain-projection-v1.mjs';
import { inspectOfficialSelectedRosterRangedTargetGeometryV1 } from './official-selected-roster-ranged-action-runtime-v1.mjs';
import { enumerateOfficialSelectedRosterMeleeActionsV1, instantiateOfficialSelectedRosterMeleeActionV1,
  projectOfficialSelectedRosterCloseRanksMovementV1 } from './official-selected-roster-melee-action-runtime-v1.mjs';

const sourceRecordKey = 'rules_sections:iuUyObNTQ2M8xK4IUqzC';
const templateProcedureHash = '54f32e49d17618e2bfc3c9c98c049b3402dc2403132ec3c7a43981f1832414b9';
const queryKind = 'firebat_flamer_coverage';
const active = piece => piece?.isOnField === true && !piece.isDestroyed && piece.currentModels > 0;
const models = piece => piece.models.filter(model => model.isOnField !== false && !model.isDestroyed);
const seal = (body, key) => ({ ...body, [key]: hash(body) });

function hasFrozenTemplateProcedure(value) {
  if (typeof value === 'string') return value.startsWith('<b>BLAST TEMPLATE (BT) / FLAMER TEMPLATE (FT)</b>')
    && hash(value) === templateProcedureHash;
  return Boolean(value && typeof value === 'object' && Object.values(value).some(hasFrozenTemplateProcedure));
}

function templateFootprint(attacker, target, modelId, geometry) {
  const dx = target.center.xMilliInches - attacker.center.xMilliInches;
  const dy = target.center.yMilliInches - attacker.center.yMilliInches;
  const length = Math.hypot(dx, dy);
  if (attacker.shape !== 'round' || !length) throw Error('FIREBAT_FLAMER_ORIGIN_INVALID');
  const widthMilliInches = Math.round(geometry.lengthMillimetres / 25.4 * 1000);
  const depthMilliInches = Math.round(geometry.widthMillimetres / 25.4 * 1000);
  const halfLength = widthMilliInches / 2, halfWidth = depthMilliInches / 2;
  const offset = attacker.radiusMilliInches + halfLength;
  // Approximate the measured silhouette with an engineering polygon. The
  // narrow tip sits on the base edge, with its axis aimed at the target point.
  const outline = [[-1, 0], [0.4, -0.97], [0.6, -1], [0.8, -0.82], [0.95, -0.48],
    [1, 0], [0.95, 0.48], [0.8, 0.82], [0.6, 1], [0.4, 0.97]];
  return createOfficialPhysicalFootprintV1({
    objectId: 'flamer-template:' + modelId, kind: 'weapon_template', shape: 'measured_contour',
    widthMilliInches, depthMilliInches, rotationDegrees: Math.atan2(dy, dx) * 180 / Math.PI,
    center: { xMilliInches: Math.round(attacker.center.xMilliInches + dx / length * offset),
      yMilliInches: Math.round(attacker.center.yMilliInches + dy / length * offset) },
    localVerticesMilliInches: outline.map(([x, y]) => ({
      xMilliInches: Math.round(x * halfLength), yMilliInches: Math.round(y * halfWidth),
    })),
  });
}

export function createOfficialFirebatFlamerCoverageV1({ context, sourceBundle }) {
  verifyOfficialFirebatSourceBundleV1(sourceBundle);
  const rules = context.dataset.recordsByKey[sourceRecordKey];
  if (context.allowEngineeringEstimatedGeometry !== true || !rules || !hasFrozenTemplateProcedure(rules.payload)
    || sourceBundle.normalizedDatasetHash !== context.dataset.datasetHash) {
    throw Error('FIREBAT_FLAMER_ENGINEERING_SOURCE_REQUIRED');
  }
  const geometry = Object.freeze({ sourceKind: 'official_product_photo_engineering_estimate',
    lengthMillimetres: 190, widthMillimetres: 60, contour: 'engineering_teardrop_polygon' });
  const descriptor = seal({ runtimeId: 'starcraft-tmg-firebat-flamer-coverage-v1', runtimeVersion: '1.0.0',
    queryKind, geometry, sourceBundleHash: sourceBundle.bundleHash, rulesRecordKey: sourceRecordKey,
    rulesRecordHash: rules.sourceRecordHash, templateProcedureHash,
    mutationAuthority: false, productionRoomEligible: false, trainingTruth: false }, 'runtimeHash');

  function query(state, request) {
    const attackKind = state.phase === 'assault' ? 'ranged' : 'close_combat';
    const route = sourceBundle.routes.find(row => row.attackKind === attackKind);
    const actor = state.pieces.find(row => row.id === request?.pieceId);
    const primary = state.pieces.find(row => row.id === request?.primaryTargetUnitId);
    if (request?.queryKind !== queryKind || !Array.isArray(request.shots) || !route
      || Object.keys(request).some(key => !['queryKind', 'pieceId', 'primaryTargetUnitId', 'shots',
        ...(attackKind === 'close_combat' ? ['fightParameters'] : [])].includes(key))
      || request.shots.some(shot => !shot || Object.keys(shot).sort().join(',') !== 'attackerModelId,targetModelId')
      || !active(actor) || state.activeSideKey !== actor.sideKey || !active(primary)
      || primary.sideKey === actor.sideKey) throw Error('FIREBAT_FLAMER_REQUEST_INVALID');
    const profileKey = route.recordKey + '::' + route.phase + '::' + route.weaponName;
    let attackState = state, eligibleModelIds, sourceProfileHash, allowedPairs;
    if (attackKind === 'ranged') {
      const source = inspectOfficialSelectedRosterRangedTargetGeometryV1({
        state, pieceId: actor.id, targetUnitId: primary.id, profileKey,
      });
      eligibleModelIds = source.geometry.eligibleAttackerModelIds;
      sourceProfileHash = source.profile.profileHash;
      allowedPairs = source.geometry.pairs.filter(row => row.visible && row.withinMaximumRange);
    } else {
      const domain = enumerateOfficialSelectedRosterMeleeActionsV1(state).parameterDomains.find(row =>
        row.actionType === 'fight' && row.pieceId === actor.id && row.profileKey === profileKey);
      if (!domain) throw Error('FIREBAT_FLAMER_FIGHT_REQUIRED');
      const { action } = instantiateOfficialSelectedRosterMeleeActionV1(state, domain, request.fightParameters);
      const plan = action.meleePlan;
      if (!plan.canonicalParameters.allocations.some(row => row.targetUnitId === primary.id)) {
        throw Error('FIREBAT_FLAMER_FIGHT_PRIMARY_NOT_ALLOCATED');
      }
      eligibleModelIds = plan.contributingModelIds;
      sourceProfileHash = plan.sourceProfileHash;
      if (plan.closeRanksGeometry) attackState = projectOfficialSelectedRosterCloseRanksMovementV1(state, action);
    }
    const substitution = prepareOfficialFirebatModelSubstitutionV1({ state: attackState, pieceId: actor.id,
      attackKind, eligibleModelIds, templateModelIds: request.shots.map(shot => shot.attackerModelId), sourceBundle });
    const attacker = attackState.pieces.find(row => row.id === actor.id);
    const projection = projectOfficialRangedTerrainForLosV1(attackState).projected;
    const base = (piece, model) => createOfficialModelBaseFootprintV1({
      piece, model, dataBundle: state.officialModelBaseGeometryDataBundle,
    });
    const shots = substitution.templateModelIds.map(attackerModelId => {
      const { targetModelId } = request.shots.find(shot => shot.attackerModelId === attackerModelId);
      const targetModel = models(primary).find(model => model.id === targetModelId);
      if (!targetModel || primary.combatTag !== 'ground' || allowedPairs && !allowedPairs.some(row =>
        row.attackerModelId === attackerModelId && row.targetModelId === targetModelId)) {
        throw Error('FIREBAT_FLAMER_TARGET_POINT_INVALID');
      }
      const originModel = models(attacker).find(model => model.id === attackerModelId);
      const target = base(primary, targetModel);
      const template = templateFootprint(base(attacker, originModel), target, attackerModelId, geometry);
      const elevation = normalizeOfficialElevationV1(targetModel.elevation);
      const batches = [];
      for (const unit of attackState.pieces.filter(piece => active(piece) && piece.combatTag === primary.combatTag)) {
        if (models(unit).length !== unit.currentModels) throw Error('FIREBAT_FLAMER_MODEL_DENOMINATOR_INVALID');
        const affectedModelIds = models(unit).filter(model => {
          if (model.id === attackerModelId || normalizeOfficialElevationV1(model.elevation) !== elevation
            || !evaluateOfficialPhysicalFootprintRelationV1({ left: template, right: base(unit, model) }).overlappingInteriors) return false;
          const trace = evaluateOfficialElevatedLineOfSightV1({ state: projection, attacker,
            attackerModelId, target: unit, targetModelId: model.id, dataBundle: state.officialTerrainLosDataBundle });
          return !trace.assessments.some(row => row.terrainEffectiveSize >= 2 && row.blockingTerrainTrace === true);
        }).map(model => model.id).sort();
        if (!affectedModelIds.length) continue;
        const mainTarget = unit.id === primary.id;
        batches.push({ unitId: unit.id, sideKey: unit.sideKey, mainTarget, affectedModelIds,
          baseAttackDice: affectedModelIds.length, surgeDice: 0,
          fixedSurgeResult: mainTarget ? affectedModelIds.length : 0, appliesRateOfAttackModifiers: mainTarget });
      }
      if (!batches.some(batch => batch.mainTarget)) throw Error('FIREBAT_FLAMER_PRIMARY_NOT_COVERED');
      batches.sort((a, b) => Number(b.mainTarget) - Number(a.mainTarget) || a.unitId.localeCompare(b.unitId));
      return { attackerModelId, targetModelId, targetPoint: target.center, elevation, template, batches };
    });
    return seal({ schemaVersion: 'starcraft_tmg_firebat_flamer_coverage_query_v1', ok: true, queryKind,
      sourceProfileHash, stateHash: hash(state), coverageRuntimeHash: descriptor.runtimeHash,
      result: { substitution, shots, geometry, completeAttackResolution: false },
      mutationAuthority: false, rulesAuthority: true, trainingTruth: false }, 'queryReceiptHash');
  }
  return Object.freeze({ descriptor, query });
}
