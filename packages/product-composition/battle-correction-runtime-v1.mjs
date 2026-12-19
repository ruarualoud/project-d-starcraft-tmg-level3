import { supportsSharedStateV1, enableSharedStateV1 } from '../authoritative-engine/rules-state-parts-v1.mjs';
import { isDeepStrictEqual } from "node:util";
import { hashStarcraftTmgContract as hash } from "../authoritative-engine/referee-crypto-v1.mjs";
import { resolveOfficialEffectiveCombatProfileV1 } from "./official-characteristic-status-family-adapter-v1.mjs";
import { applyOfficialSelectedRosterResolvedDamageV1 } from "./official-selected-roster-ranged-action-runtime-v1.mjs";

const executorId = "starcraft-tmg-local-battle-correction-v1";
const executorVersion = "1.0.0";
const policyId = "room-policy:human-correction-consent-v1";
const move = "propose_battle_movement_correction";
const damage = "propose_battle_damage_correction";
const decide = "review_battle_correction";
export const BATTLE_CORRECTION_ACTION_TYPES = Object.freeze([move, damage, decide]);
const otherSide = side => side === "player1" ? "player2" : "player1";
const fail = code => { throw new Error(code); };
const phaseEligible = phase => ["movement", "assault", "combat"].includes(phase);
const onField = piece => piece?.isOnField === true && piece.isDestroyed !== true && piece.isInReserves !== true;
const onFieldModels = piece => piece.models.filter(model => model.isOnField !== false && model.isDestroyed !== true);
const point = (piece) => ({ x: Number(piece.xInches), y: Number(piece.yInches) });
const schema = (properties) => ({ type: "object", required: Object.keys(properties), properties });

function canPropose(state, sideKey) {
  return state.officialBattleCorrectionVersion === 1 && state.activeSideKey === sideKey
    && ["player1", "player2"].includes(sideKey) && phaseEligible(state.phase)
    && !state.gameOver && !state.terminal
    && !Object.entries(state).some(([key, value]) => key.startsWith("pending") && value && (!Array.isArray(value) || value.length));
}

function correctionDomain(state, sideKey, actionType, properties, constraints = {}) {
  const body = { schemaVersion: "starcraft_tmg_official_parameter_domain_v1", semanticVersion: "1.0.0",
    actionType, parameterKind: "battle_correction_v1", sideKey, phase: state.phase, executorId, executorVersion,
    ruleAtomIds: [policyId], confirmationClass: "explicit_human", parameterSchema: schema(properties), constraints,
    trainingTruth: false };
  return { ...body, domainId: "sc-domain-" + hash(body) };
}

function domains(state, sideKey) {
  const pending = state.pendingBattleCorrection;
  if (pending) return pending.reviewer === sideKey ? [correctionDomain(state, sideKey, decide,
    { decision: { type: "string", enum: ["accept", "decline"] } }, { correction: pending.correction })] : [];
  if (!canPropose(state, sideKey)) return [];
  const pieces = state.pieces.filter(piece => onField(piece) && Array.isArray(piece.models) && onFieldModels(piece).length);
  if (!pieces.length) return [];
  const targetUnitId = { type: "string", enum: pieces.map(piece => piece.id) };
  const reason = { type: "string", minLength: 1, maxLength: 240 };
  const coordinate = { type: "object", required: ["xMilliInches", "yMilliInches"],
    properties: { xMilliInches: { type: "integer" }, yMilliInches: { type: "integer" } } };
  return [correctionDomain(state, sideKey, move, { targetUnitId, coordinate, reason }),
    correctionDomain(state, sideKey, damage, { targetUnitId, damageMarker: { type: "integer", minimum: 0 }, reason })];
}

function buildCorrection(state, actionType, parameters) {
  const target = state.pieces.find(piece => piece.id === parameters.targetUnitId && onField(piece));
  const reason = typeof parameters.reason === "string" ? parameters.reason.trim() : "";
  if (!target || !reason || reason.length > 240) fail("BATTLE_CORRECTION_INPUT_INVALID");
  const models = onFieldModels(target);
  if (!models.length) fail("BATTLE_CORRECTION_NO_MODELS");
  if (actionType === damage) {
    const profile = resolveOfficialEffectiveCombatProfileV1(state, target);
    const before = Number(target.damageMarker ?? 0), after = parameters.damageMarker;
    const capacity = Number(profile.hitPoints) + (target.firstModelShieldCapacityApplied ? Number(profile.shield || 0) : 0);
    if (!Number.isSafeInteger(after) || after < 0 || after >= capacity || before === after) {
      fail("BATTLE_CORRECTION_DAMAGE_REQUIRES_LIVING_MODEL");
    }
    return { kind: "damage", pieceId: target.id, before, after, reason };
  }
  const coordinate = parameters.coordinate;
  if (!coordinate || Object.keys(coordinate).length !== 2 || !Number.isSafeInteger(coordinate.xMilliInches)
    || !Number.isSafeInteger(coordinate.yMilliInches)) fail("BATTLE_CORRECTION_COORDINATE_INVALID");
  const lead = models.find(model => model.id === target.leadingModelId) ?? models[0];
  const before = point(lead), after = { x: coordinate.xMilliInches / 1000, y: coordinate.yMilliInches / 1000 };
  const shiftX = after.x - before.x, shiftY = after.y - before.y;
  if ((!shiftX && !shiftY) || !Number.isFinite(shiftX) || !Number.isFinite(shiftY)) fail("BATTLE_CORRECTION_COORDINATE_INVALID");
  const places = models.map(model => {
    const pos = point(model), x = Math.round((pos.x + shiftX) * 1000) / 1000;
    const y = Math.round((pos.y + shiftY) * 1000) / 1000;
    if (![x, y].every(Number.isFinite) || x < 0 || y < 0
      || x > state.board.widthInches || y > state.board.heightInches) fail("BATTLE_CORRECTION_OUTSIDE_TABLE");
    return { id: model.id, x, y };
  });
  return { kind: "movement", pieceId: target.id, before, after, reason, places };
}

function instantiateCorrection(state, domain, parameters) {
  const fresh = domains(state, domain.sideKey).find(row => row.domainId === domain.domainId);
  if (!fresh || !isDeepStrictEqual(fresh, domain) || !parameters || typeof parameters !== "object"
    || Object.keys(parameters).length !== fresh.parameterSchema.required.length
    || fresh.parameterSchema.required.some(key => !Object.hasOwn(parameters, key))) fail("BATTLE_CORRECTION_DOMAIN_STALE");
  const pending = state.pendingBattleCorrection;
  let canonicalParameters, correction;
  if (domain.actionType === decide) {
    if (!["accept", "decline"].includes(parameters.decision)) fail("BATTLE_CORRECTION_DECISION_INVALID");
    canonicalParameters = { decision: parameters.decision };
    correction = pending.correction;
  } else {
    correction = buildCorrection(state, domain.actionType, parameters);
    canonicalParameters = domain.actionType === move
      ? { targetUnitId: correction.pieceId, coordinate: { xMilliInches: parameters.coordinate.xMilliInches,
        yMilliInches: parameters.coordinate.yMilliInches }, reason: correction.reason }
      : { targetUnitId: correction.pieceId, damageMarker: correction.after, reason: correction.reason };
  }
  const action = { actionType: domain.actionType, sideKey: domain.sideKey, phase: state.phase,
    executorId, executorVersion, ruleAtomIds: [policyId], domainId: domain.domainId, canonicalParameters, correction,
    trainingTruth: false };
  return { action, canonicalParameters };
}

function applyCorrection(state, action, options) {
  const domain = domains(state, action.sideKey).find(row => row.domainId === action.domainId);
  if (!domain || !isDeepStrictEqual(action, instantiateCorrection(state, domain, action.canonicalParameters).action)
    || options?.chanceReveals?.length) fail("BATTLE_CORRECTION_ACTION_STALE");
  const next = structuredClone(state);
  const { places, ...summary } = action.correction;
  let event;
  if (action.actionType !== decide) {
    next.pendingBattleCorrection = { proposer: action.sideKey, reviewer: otherSide(action.sideKey), correction: action.correction };
    next.activeSideKey = next.pendingBattleCorrection.reviewer;
    event = "battle_correction_proposed";
  } else {
    next.activeSideKey = next.pendingBattleCorrection.proposer;
    delete next.pendingBattleCorrection;
    event = "battle_correction_declined";
    if (action.canonicalParameters.decision === "accept") {
      const target = next.pieces.find(piece => piece.id === summary.pieceId);
      if (summary.kind === "movement") {
        for (const model of onFieldModels(target)) {
          const place = places.find(row => row.id === model.id);
          model.xInches = place.x;
          model.yInches = place.y;
        }
        Object.assign(target, { xInches: summary.after.x, yInches: summary.after.y });
      } else {
        const profile = resolveOfficialEffectiveCombatProfileV1(next, target);
        const shielded = (target.statuses ?? []).some(status =>
          String(typeof status === "string" ? status : status.statusName ?? status.name).toLowerCase() === "shielded");
        applyOfficialSelectedRosterResolvedDamageV1(next, target, profile, {
          casualtyModelIds: [], remainingModelIds: onFieldModels(target).map(model => model.id),
          postDamageMarker: summary.after, targetDestroyed: false, shieldedBefore: shielded,
          shieldedAfter: shielded && summary.after <= Number(profile.shield ?? 0),
        });
      }
      next.manualAdjudicationUsed = true;
      next.eligibleForTraining = false;
      event = "battle_correction_applied";
    }
  }
  const events = [{ type: event, sideKey: action.sideKey, correction: summary, trainingTruth: false }];
  next.log.push({ id: "log-" + (next.log.length + 1), round: next.round, phase: next.phase, action, events });
  return { ok: true, state: next, action, events, trainingTruth: false };
}

export function withBattleCorrectionRuntimeV1(runtime) {
  const { runtimeHash: originalRuntimeHash, ...base } = runtime.descriptor;
  const body = { ...base, catalogueHash: hash({ catalogue: base.catalogueHash, policyId }),
    executableRuleAtomIds: [...base.executableRuleAtomIds, policyId].sort(),
    executableRuleAtomCount: base.executableRuleAtomCount + 1,
    executorManifest: [...base.executorManifest, { executorId, executorVersion, actionTypes: [...BATTLE_CORRECTION_ACTION_TYPES] }],
    battleCorrectionBaseRuntimeHash: originalRuntimeHash };
  const descriptor = Object.freeze({ ...body, runtimeHash: hash(body) });
  const wrapped = Object.freeze({
    ...runtime, descriptor,
    enumerate(state, options = {}) {
      const corrections = domains(state, options.sideKey ?? state.activeSideKey);
      if (state.pendingBattleCorrection) return { candidates: [], parameterDomains: corrections };
      const native = runtime.enumerate(state, options);
      return { ...native, rulesRuntimeHash: descriptor.runtimeHash, parameterDomains: [...native.parameterDomains, ...corrections] };
    },
    instantiate(state, domain, parameters, options) {
      if (domain.executorId === executorId) return instantiateCorrection(state, domain, parameters);
      if (state.pendingBattleCorrection) fail("BATTLE_CORRECTION_REVIEW_REQUIRED");
      return runtime.instantiate(state, domain, parameters, options);
    },
    apply(state, action, options) {
      if (action.executorId === executorId) return applyCorrection(state, action, options);
      if (state.pendingBattleCorrection) fail("BATTLE_CORRECTION_REVIEW_REQUIRED");
      return runtime.apply(state, action, options);
    },
  });
  if (supportsSharedStateV1(runtime.apply)) enableSharedStateV1(wrapped.apply);
  return wrapped;
}
