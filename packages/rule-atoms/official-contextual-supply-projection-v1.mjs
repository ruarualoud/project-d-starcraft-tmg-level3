import { hashStarcraftTmgContract } from
  "../authoritative-engine/referee-crypto-v1.mjs";
import { evaluateOfficialBaseMeasurementV1 } from
  "./official-model-base-geometry-rules-kernel-v1.mjs";
import { resolveOfficialCurrentProductPieceCapabilityV1 } from
  "../product-composition/official-current-product-state-facts-v1.mjs";

export const OFFICIAL_CONTEXTUAL_SUPPLY_PROJECTION_VERSION = "1.2.0";

const SIDE_KEYS = new Set(["player1", "player2"]);

const CONTEXTS = new Set([
  "supply_pool_calculation", "mission_marker_control",
  "objective_completion", "disengage_check",
]);

function fail(code, detail = "") {
  throw new Error(detail ? `${code}:${detail}` : code);
}
function freezeDeep(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freezeDeep(child);
  return Object.freeze(value);
}
function normalized(value) {
  return String(value || "").normalize("NFC").trim().toLowerCase();
}
function activePiece(piece) {
  return piece?.isOnField === true && piece?.isDestroyed !== true
    && Number(piece?.currentModels || 0) > 0;
}
function livePiece(piece) {
  return piece?.isDestroyed !== true && Number(piece?.currentModels || 0) > 0;
}

function poolCapacity(input, state, sideKey) {
  let value;
  if (Object.hasOwn(input, "capacity")) {
    value = input.capacity;
  } else if (Object.hasOwn(state?.officialRoundSupplyState?.supplyPoolBySide || {},
    sideKey)) {
    value = state.officialRoundSupplyState.supplyPoolBySide[sideKey];
  } else {
    value = state?.players?.[sideKey]?.supply;
  }
  if (value === null) return null;
  const result = Number(value);
  if (!Number.isSafeInteger(result) || result < 0) {
    fail("CONTEXTUAL_SUPPLY_POOL_CAPACITY_INVALID", sideKey);
  }
  return result;
}
function activeModels(piece) {
  return (piece?.models || []).filter((model) => model?.isOnField !== false
    && model?.isDestroyed !== true);
}
function fieldedFeature(piece, route) {
  const selected = new Set((piece?.selectedUpgradeNames || []).map(normalized));
  const equipment = new Set((piece?.equipment || []).map((entry) => normalized(
    entry.equipmentName || entry.name)).filter(Boolean));
  const cost = piece?.compositionKind === "large"
    ? Number(route.costByComposition?.large || 0)
    : Number(route.costByComposition?.small || 0);
  return cost === 0 || selected.has(normalized(route.abilityName))
    || equipment.has(normalized(route.abilityName));
}
function routeValid(route) {
  return route?.schema === "starcraft_tmg_official_contextual_supply_route_v1"
    && route.routeHash === hashStarcraftTmgContract(Object.fromEntries(
      Object.entries(route).filter(([key]) => key !== "routeHash")))
    && route.trainingTruth === false;
}
function effectValid(effect, piece) {
  if (effect?.effectKind !== "contextual_supply_bonus") return true;
  const body = Object.fromEntries(Object.entries(effect).filter(([key]) => (
    key !== "effectHash")));
  return effect.schema === "starcraft_tmg_official_contextual_supply_effect_v1"
    && effect.effectHash === hashStarcraftTmgContract(body)
    && effect.targetPieceId === piece.id
    && effect.expiresAt === "round_end"
    && Number.isSafeInteger(Number(effect.modifier))
    && Number(effect.modifier) > 0
    && Number.isSafeInteger(Number(effect.roundApplied))
    && Array.isArray(effect.contexts) && effect.contexts.length > 0
    && effect.contexts.every((entry) => (
      entry === "mission_marker_control" || entry === "objective_completion"))
    && effect.trainingTruth === false;
}
function within(state, source, target, rangeMilliInches) {
  if (!activePiece(source) || !activePiece(target)) return false;
  return activeModels(source).some((sourceModel) => activeModels(target).some((targetModel) => (
    evaluateOfficialBaseMeasurementV1({ state,
      dataBundle: state.officialModelBaseGeometryDataBundle,
      source: { kind: "model", unitId: source.id, modelId: sourceModel.id },
      target: { kind: "model", unitId: target.id, modelId: targetModel.id },
    }).distanceMilliInches <= Number(rangeMilliInches))));
}
export function projectOfficialContextualSupplyValueV1(input = {}) {
  const { state } = input;
  const piece = state?.pieces?.find((entry) => entry.id === input.pieceId);
  const context = String(input.context || "");
  if (!piece || !CONTEXTS.has(context)) {
    fail("CONTEXTUAL_SUPPLY_INPUT_INVALID", `${input.pieceId || ""}:${context}`);
  }
  const baseSupply = Number(piece.currentSupply);
  if (!Number.isSafeInteger(baseSupply) || baseSupply < 0) {
    fail("CONTEXTUAL_SUPPLY_BASE_INVALID", piece.id);
  }
  const routes = state.officialContextualSupplyModifierRoutes || [];
  if (!Array.isArray(routes) || routes.some((route) => !routeValid(route))) {
    fail("CONTEXTUAL_SUPPLY_ROUTE_BUNDLE_INVALID");
  }
  const applicableDefinitionIds = [];
  let modifier = 0;
  let replacement = null;
  let floor = 0;
  const sourceRoutes = routes.filter((route) => route.recordKey === piece.officialUnitRecordKey
    && fieldedFeature(piece, route));
  if (context === "supply_pool_calculation") {
    const zero = sourceRoutes.find((route) => route.effectKind === "supply_pool_zero");
    if (zero && livePiece(piece)) {
      replacement = 0;
      applicableDefinitionIds.push(zero.definitionId);
    }
  }
  if (["mission_marker_control", "objective_completion", "disengage_check"].includes(context)) {
    const commander = resolveOfficialCurrentProductPieceCapabilityV1(state, {
      pieceId: piece.id,
      capability: "commander_contextual_supply_bonus",
    });
    if (activePiece(piece) && commander.enabled) {
      modifier += 1;
      applicableDefinitionIds.push(...commander.sources.map((entry) => entry.definitionId));
    }
  }
  if (["mission_marker_control", "objective_completion"].includes(context)) {
    const contextualEffects = (piece.officialAbilityEffects || []).filter((effect) => (
      effect.effectKind === "contextual_supply_bonus"));
    if (contextualEffects.some((effect) => !effectValid(effect, piece))) {
      fail("CONTEXTUAL_SUPPLY_EFFECT_INVALID", piece.id);
    }
    const activeEffects = contextualEffects.filter((effect) => (
      Number(effect.roundApplied) === Number(state.round)
        && effect.contexts.includes(context)));
    modifier += activeEffects.reduce((sum, effect) => sum + Number(effect.modifier || 0), 0);
    applicableDefinitionIds.push(...activeEffects.map((effect) => effect.sourceDefinitionId));
    const floorRoutes = routes.filter((route) => route.effectKind === "mission_supply_floor"
      && route.contexts.includes(context));
    for (const route of floorRoutes) {
      const source = state.pieces.find((candidate) => (
        candidate.sideKey === piece.sideKey && candidate.officialUnitRecordKey === route.recordKey
          && activePiece(candidate) && fieldedFeature(candidate, route)
          && within(state, candidate, piece, route.rangeMilliInches)));
      if (!source) continue;
      floor = Math.max(floor, Number(route.minimumSupply));
      applicableDefinitionIds.push(route.definitionId);
    }
  }
  const afterReplacement = replacement === null ? baseSupply : replacement;
  const effectiveSupply = Math.max(floor, afterReplacement + modifier);
  const body = {
    schema: "starcraft_tmg_official_contextual_supply_projection_v1",
    semanticVersion: OFFICIAL_CONTEXTUAL_SUPPLY_PROJECTION_VERSION,
    pieceId: piece.id, context, baseSupply, replacement, modifier, floor,
    effectiveSupply,
    applicableDefinitionIds: [...new Set(applicableDefinitionIds.filter(Boolean))].sort(),
    currentSupplyStateNotMutated: true,
    rulesTruth: "official_contextual_supply_projection",
    trainingTruth: false,
  };
  return freezeDeep({ ...body, projectionHash: hashStarcraftTmgContract(body) });
}

export function projectOfficialContextualSupplyPoolV1(input = {}) {
  const state = input.state;
  const sideKey = String(input.sideKey || "");
  if (!state || !Array.isArray(state.pieces) || !SIDE_KEYS.has(sideKey)) {
    fail("CONTEXTUAL_SUPPLY_POOL_INPUT_INVALID", sideKey);
  }
  const capacity = poolCapacity(input, state, sideKey);
  const rows = state.pieces.filter((piece) => (
    piece?.sideKey === sideKey && livePiece(piece)
  )).map((piece) => {
    const projection = projectOfficialContextualSupplyValueV1({
      state,
      pieceId: piece.id,
      context: "supply_pool_calculation",
    });
    return {
      pieceId: piece.id,
      location: piece.isOnField === true ? "battlefield" : "reserves",
      effectiveSupply: projection.effectiveSupply,
      projectionHash: projection.projectionHash,
    };
  }).sort((left, right) => left.pieceId.localeCompare(right.pieceId));
  const committed = rows.filter((entry) => entry.location === "battlefield")
    .reduce((sum, entry) => sum + entry.effectiveSupply, 0);
  const reserve = rows.filter((entry) => entry.location === "reserves")
    .reduce((sum, entry) => sum + entry.effectiveSupply, 0);
  if (capacity !== null && committed > capacity) {
    fail("CONTEXTUAL_SUPPLY_POOL_CAP_EXCEEDED",
      `${sideKey}:${committed}:${capacity}`);
  }
  const body = {
    schema: "starcraft_tmg_official_contextual_supply_pool_v1",
    semanticVersion: "1.0.0",
    sideKey,
    mode: capacity === null ? "unlimited" : "finite",
    capacity,
    committed,
    reserve,
    available: capacity === null ? null : capacity - committed,
    pieceSupplyRows: rows,
    contextualSupplyAppliedToEveryLivePiece: true,
    rulesTruth: "official_contextual_supply_pool_projection",
    trainingTruth: false,
  };
  return freezeDeep({ ...body,
    projectionHash: hashStarcraftTmgContract(body) });
}
