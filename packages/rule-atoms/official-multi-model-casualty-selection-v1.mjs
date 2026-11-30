function fail(code, detail = "") {
  throw new Error(detail ? `${code}:${detail}` : code);
}

function object(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function freezeDeep(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freezeDeep(child);
  return Object.freeze(value);
}

export function targetEdges(graph, targetPieceId, activeModelIds) {
  const active = new Set(activeModelIds);
  return graph.modelEdges.filter((edge) => (
    edge.leftUnitId === targetPieceId && active.has(edge.leftModelId)
      || edge.rightUnitId === targetPieceId && active.has(edge.rightModelId)
  ));
}

function targetModelId(edge, targetPieceId) {
  return edge.leftUnitId === targetPieceId ? edge.leftModelId : edge.rightModelId;
}

function enemyUnitId(edge, targetPieceId) {
  return edge.leftUnitId === targetPieceId ? edge.rightUnitId : edge.leftUnitId;
}

export function enemyUnitIds(edges, targetPieceId) {
  return [...new Set(edges.map((edge) => enemyUnitId(edge, targetPieceId)))].sort();
}

function casualtyTier(modelId, edges, targetPieceId) {
  const contacts = edges.filter((edge) => targetModelId(edge, targetPieceId) === modelId);
  if (contacts.length === 0) return 1;
  return contacts.some((edge) => Number(edge.horizontalBaseGapMilliInches) === 0) ? 3 : 2;
}

export function legalNextEngagedCasualties(graph, targetPieceId, remainingModelIds, alreadyAllocatedModelIds = []) {
  const edges = targetEdges(graph, targetPieceId, remainingModelIds);
  const currentEnemyUnitIds = enemyUnitIds(edges, targetPieceId);
  const blocked = new Set(alreadyAllocatedModelIds);
  const rows = remainingModelIds.filter(modelId => !blocked.has(modelId)).map((modelId) => {
    const afterIds = remainingModelIds.filter((id) => id !== modelId);
    const afterEnemyUnitIds = enemyUnitIds(
      targetEdges(graph, targetPieceId, afterIds),
      targetPieceId,
    );
    return {
      modelId,
      tier: casualtyTier(modelId, edges, targetPieceId),
      preservesAllEngagements: currentEnemyUnitIds.every((id) => (
        afterEnemyUnitIds.includes(id)
      )),
    };
  });
  const preserving = rows.filter((row) => row.preservesAllEngagements);
  if (preserving.length === 0) {
    return rows.map((row) => row.modelId).sort((left, right) => left.localeCompare(right));
  }
  const minimumTier = Math.min(...preserving.map((row) => row.tier));
  return preserving.filter((row) => row.tier === minimumTier)
    .map((row) => row.modelId)
    .sort((left, right) => left.localeCompare(right));
}

// One prefix evaluator for model guidance, tool validation and final execution.
// The caller supplies the current Rules-owned contract, never model-made edges.
export function inspectOfficialMultiModelCasualtySelectionV1({
  targetPieceId, selectionContract, casualtyModelIds = [], complete = true,
}) {
  const contract = selectionContract;
  if (!object(contract) || !String(targetPieceId || '')
    || !Array.isArray(contract.candidateModelIds)
    || !Number.isSafeInteger(contract.casualtyCount)
    || !Array.isArray(contract.relevantModelEdges)) {
    fail('MULTI_MODEL_CASUALTY_SELECTION_CONTRACT_INVALID');
  }
  const graph = {modelEdges: contract.relevantModelEdges};
  let remaining = [...contract.candidateModelIds];
  const alreadyAllocated = contract.alreadyAllocatedModelIds ?? [];
  const next = () => contract.orderedRemovalRequired
    ? legalNextEngagedCasualties(graph, targetPieceId, [...remaining, ...alreadyAllocated], alreadyAllocated)
    : [...remaining];
  const reject = (code, index, allowedValues) => freezeDeep({
    valid:false, code, invalidIndex:index, legalNextModelIds:allowedValues,
    acceptedPrefix:Array.isArray(casualtyModelIds) ? casualtyModelIds.slice(0,index ?? 0) : [],
    remainingChoices:remaining, casualtyCount:contract.casualtyCount,
    trainingTruth:false,
  });
  if (!Array.isArray(casualtyModelIds)
    || casualtyModelIds.length > contract.casualtyCount
    || (complete && casualtyModelIds.length !== contract.casualtyCount)) {
    return reject('casualty_count_invalid', null, next());
  }
  for (const [index, modelId] of casualtyModelIds.entries()) {
    const allowed = next();
    if (!remaining.includes(modelId)) return reject('casualty_model_not_remaining', index, allowed);
    if (!allowed.includes(modelId)) return reject('casualty_removal_order_invalid', index, allowed);
    remaining = remaining.filter(id => id !== modelId);
  }
  return freezeDeep({valid:true, acceptedPrefix:[...casualtyModelIds],
    legalNextModelIds:casualtyModelIds.length < contract.casualtyCount ? next() : [],
    remainingChoices:remaining, casualtyCount:contract.casualtyCount,
    complete:casualtyModelIds.length === contract.casualtyCount, trainingTruth:false});
}
