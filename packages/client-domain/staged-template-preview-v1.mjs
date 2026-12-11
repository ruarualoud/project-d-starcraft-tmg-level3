import {hashStarcraftTmgClientContract as hash} from './portable-contract-hash-v1.mjs';

const hitPool = 'roll_ranged_attack_hit_pool';
const wrappers = {
  'starcraft-tmg-official-current-product-match-runtime-v1': 'release_native',
  'starcraft-tmg-characteristic-status-component-v2': 'precision',
};

export function matchesStarcraftTmgStagedTemplatePreviewV1(action, entry, parameters) {
  if (entry?.parameterKind !== 'official_blast_template_declaration_v1' || entry.actionType !== 'blast_template_attack'
    || typeof entry.pieceId !== 'string' || action?.actionType !== hitPool || !parameters
    || (parameters.batchOrderUnitIds !== undefined && !Array.isArray(parameters.batchOrderUnitIds))) return false;
  const actorMatches = row => row && row.pieceId === entry.pieceId && row.sideKey === entry.sideKey && row.phase === entry.phase;
  let stage = action;
  for (let depth = 0; stage?.sourceAction; depth++) {
    if (depth >= 8 || stage.actionType !== hitPool || !actorMatches(stage)
      || !Object.hasOwn(wrappers, stage.executorId) || wrappers[stage.executorId] !== stage.sourceRuntimeKind
      || stage.sourceActionHash !== hash(stage.sourceAction)) return false;
    stage = stage.sourceAction;
  }
  const attack = stage?.attackAction;
  if (stage?.actionType !== hitPool || !actorMatches(stage) || stage.executorId !== 'starcraft-tmg-ranged-precision-choice-v1'
    || stage.delegateKind !== 'template' || !Number.isSafeInteger(stage.precisionValue) || stage.precisionValue < 0
    || attack?.actionType !== entry.actionType || !actorMatches(attack) || attack.executorId !== 'starcraft-tmg-blast-template-attack-v1'
    || stage.attackActionHash !== hash(attack) || stage.weaponName !== entry.weaponName || attack.weaponName !== entry.weaponName
    || stage.targetId !== attack.targetId || attack.batchIndex !== 0 || !attack.rangedPlan) return false;
  const {rangedPlanHash, ...plan} = attack.rangedPlan;
  if (typeof plan.attackPlanHash !== 'string' || rangedPlanHash !== hash(plan) || stage.attackPlanHash !== plan.attackPlanHash
    || plan.templateBatch?.unitId !== attack.targetId) return false;

  const target = entry.constraints?.targets?.find(row => row.unitId === parameters.primaryTargetUnitId
    && row.modelId === parameters.primaryTargetModelId && row.spotterModelId === parameters.spotterModelId);
  const choice = attack.canonicalParameters;
  if (!target || !choice || choice.primaryTargetUnitId !== target.unitId || choice.primaryTargetModelId !== target.modelId
    || choice.spotterModelId !== parameters.spotterModelId) return false;
  const point = parameters.templateCenter;
  if (point !== undefined && (!Number.isFinite(point?.xInches) || !Number.isFinite(point?.yInches))) return false;
  const x = point ? Math.round(point.xInches * 1000) : target.targetPoint?.xMilliInches;
  const y = point ? Math.round(point.yInches * 1000) : target.targetPoint?.yMilliInches;
  if (choice.templateCenter?.xInches !== x / 1000 || choice.templateCenter?.yInches !== y / 1000) return false;

  // At an explicitly shifted centre the native coverage may include different units.
  const order = choice.batchOrderUnitIds;
  if (order === undefined) return parameters.batchOrderUnitIds === undefined && attack.targetId === target.unitId;
  if (!Array.isArray(order) || !order.includes(target.unitId) || order[0] !== attack.targetId
    || new Set(order).size !== order.length) return false;
  const atDefaultCenter = target.targetPoint?.xMilliInches === x && target.targetPoint?.yMilliInches === y;
  const expected = parameters.batchOrderUnitIds ?? (atDefaultCenter ? target.defaultBatchOrderUnitIds : undefined);
  return expected === undefined || (Array.isArray(expected) && hash(expected) === hash(order));
}
