import { hashStarcraftTmgContract } from "../authoritative-engine/referee-crypto-v1.mjs";
import { resolveOfficialMissionMarkerControlV2 } from
  "../rule-atoms/official-mission-marker-control-kernel-v1.mjs";
import { evaluateOfficialEffectiveSizeV1 } from
  "../rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs";
import { evaluateOfficialTerrainLineOfSightToMissionMarkerV1 } from
  "../rule-atoms/official-terrain-los-rules-kernel-v1.mjs";
import { adaptOfficialLogicalGroundTerrainLosV1 } from
  "./official-logical-ground-terrain-los-adapter-v1.mjs";

const SIDE_KEYS = ["player1", "player2"];
const isProfile = row => row.overlayRole === "premade_profile_actual_cell" && row.terrainGroupId;
const fail = (code, id = "") => { throw new Error(`${code}${id ? `:${id}` : ""}`); };
function freezeDeep(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freezeDeep(child);
  return Object.freeze(value);
}
function sightProjection(state) {
  return { ...state, board: { ...state.board, terrain: state.board.terrain.map(row => {
    if (row.isRemoved === true || row.terrainKind === "ordinary") return row;
    if (!["grass", "impassable", "ramp"].includes(row.terrainKind)) {
      fail("MISSION_MARKER_TERRAIN_KIND_UNSUPPORTED", row.id);
    }
    const body = { schema: row.schema, id: row.id, terrainKind: "ordinary", size: row.size,
      footprint: row.footprint, standableHorizontalSurface: row.standableHorizontalSurface === true,
      setupAgreement: row.setupAgreement, rulesTruth: "official_core_terrain_setup_agreement", trainingTruth: false };
    return { ...row, ...body, terrainHash: hashStarcraftTmgContract(body) };
  }) } };
}
function markerSight(state, projected, piece, model, marker, dataBundle, sizeByModel) {
  if (!sizeByModel.has(model.id)) {
    const sizeResult = evaluateOfficialEffectiveSizeV1({ state: projected, subjectKind: "model",
      unitId: piece.id, modelId: model.id, dataBundle });
    sizeByModel.set(model.id, sizeResult.subject.effectiveSize);
  }
  const size = sizeByModel.get(model.id);
  const raw = evaluateOfficialTerrainLineOfSightToMissionMarkerV1({ state: projected,
    attacker: piece, attackerModelId: model.id, attackerEffectiveSize: size, marker,
    excludedTerrainIds: [...new Set([...(model.supportTerrainIds || []),
      ...(marker.supportTerrainPieceId ? [marker.supportTerrainPieceId] : [])])], dataBundle });
  // The frozen marker query has a flat result, not an elevated unit-pair
  // result. Normalize only the subject metadata consumed by the same ground
  // union Adapter; preserve every legacy assessment's actual blocking verdict.
  const inherited = { ...raw,
    attacker: { unitId: piece.id, modelId: model.id, effectiveSize: size, flying: false },
    target: { markerId: marker.id, effectiveSize: 0, flying: false },
    assessments: raw.assessments.map(row => ({ ...row, terrainEffectiveSize: row.terrainSize,
      terrainSupportChain: [], attackerEffectiveSize: size, targetEffectiveSize: 0 })) };
  return adaptOfficialLogicalGroundTerrainLosV1({ state, attacker: piece, attackerModel: model,
    marker, inheritedResult: inherited });
}
function resolveControlFromQualifiedUnits(prior, qualified, ineligibleUnits) {
  // Frozen V2's sticky-control comparison, applied to corrected visibility.
  // Supply/status/coherency are NOT recalculated on a filtered army: nearby
  // supply-floor sources must remain present even if they cannot see the point.
  const supplyTotals = Object.fromEntries(SIDE_KEYS.map(side => [side,
    qualified[side].reduce((total, row) => total + row.currentSupply, 0)]));
  const sides = SIDE_KEYS.filter(side => qualified[side].length > 0);
  let nextControlSideKey = prior.previousControlSideKey;
  let result = "no_contest_sticky_control";
  if (sides.length === 1) {
    [nextControlSideKey] = sides;
    result = nextControlSideKey === prior.previousControlSideKey
      ? "sole_contestant_retains_control" : "sole_contestant_takes_control";
  } else if (sides.length === 2) {
    if (supplyTotals.player1 > supplyTotals.player2) nextControlSideKey = "player1";
    else if (supplyTotals.player2 > supplyTotals.player1) nextControlSideKey = "player2";
    else result = "tied_supply_no_transfer";
    if (supplyTotals.player1 !== supplyTotals.player2) result = nextControlSideKey === prior.previousControlSideKey
      ? "higher_supply_retains_control" : "higher_supply_reclaims_control";
  }
  return { ...prior, nextControlSideKey, factionIndicatorSideKey: nextControlSideKey,
    controlChanged: nextControlSideKey !== prior.previousControlSideKey, result, supplyTotals,
    contestingUnitsBySide: qualified, ineligibleUnits };
}

// One product control entry used by cleanup enumerate/Apply and casualty
// projections. The old frozen result is returned verbatim on ordinary rooms.
// Only setup-authored ground pieces get the shared union visibility Adapter.
export function resolveOfficialCurrentProductMissionMarkerControlV1(input = {}) {
  const state = input.state;
  const profileRows = (state?.board?.terrain || []).filter(row => isProfile(row) && row.isRemoved !== true);
  if (!profileRows.length) return resolveOfficialMissionMarkerControlV2(input);
  const eligibilityState = { ...state, board: { ...state.board,
    terrain: state.board.terrain.filter(row => !isProfile(row)) } };
  // All real units/models/positions, modifiers and supply sources are retained.
  // This kernel result is only the non-group eligibility superset, not control
  // truth. Legacy terrain still participates normally; profile geometry is
  // rechecked against the unchanged complete board before any final verdict.
  const candidate = resolveOfficialMissionMarkerControlV2({ ...input, state: eligibilityState });
  const projected = sightProjection(state);
  const dataBundle = input.terrainLosDataBundle || state.officialTerrainLosDataBundle;
  const pieceById = new Map(state.pieces.map(piece => [piece.id, piece]));
  const markerById = new Map(state.board.missionMarkers.map(marker => [marker.id, marker]));
  const sizeByModel = new Map(); const checks = [];
  const markerResults = candidate.markerResults.map(prior => {
    const marker = markerById.get(prior.markerId);
    const qualified = { player1: [], player2: [] };
    const ineligibleUnits = [...prior.ineligibleUnits];
    for (const side of SIDE_KEYS) for (const unit of prior.contestingUnitsBySide[side]) {
      const piece = pieceById.get(unit.unitId);
      const visible = [];
      for (const id of unit.eligibleModelIds) {
        const model = piece.models.find(row => row.id === id);
        const sight = markerSight(state, projected, piece, model, marker, dataBundle, sizeByModel);
        checks.push({ markerId: marker.id, unitId: piece.id, modelId: id, visible: sight.visible,
          resultHash: sight.resultHash, groups: (sight.logicalGroundTerrainSight?.groups || []).map(group => ({
            terrainGroupId: group.terrainGroupId, memberCount: group.memberIds.length,
            geometry: group.geometry })) });
        if (sight.visible) visible.push({ modelId: id, resultHash: sight.resultHash });
      }
      if (visible.length) qualified[side].push({ ...unit,
        eligibleModelIds: visible.map(row => row.modelId).sort(),
        lineOfSightResultHashes: visible.map(row => row.resultHash).sort() });
      else ineligibleUnits.push({ unitId: piece.id, sideKey: side,
        reason: "no_model_within_three_same_elevation_and_line_of_sight" });
    }
    return resolveControlFromQualifiedUnits(prior, qualified,
      ineligibleUnits.sort((a, b) => a.unitId.localeCompare(b.unitId)));
  });
  const { controlResolutionHash, ...candidateBody } = candidate;
  const body = { ...candidateBody, schemaVersion: "starcraft_tmg_current_product_mission_marker_control_v1",
    geometryScope: "setup_authored_ground_piece_union_and_original_marker_eligibility_v1",
    lineOfSightPolicy: "same_elevation_physical_piece_common_sight_marker_size_zero",
    markerResults, logicalGroundTerrainControl: {
      nonGroupEligibilityResultHash: controlResolutionHash,
      eligibilityProjectionIsNotFinalControl: true, allUnitAndSupplySourceStateRetained: true,
      geometryChecks: checks, sharedAttackGroundUnionAdapter: true,
      nativeHighRampSupportOpeningsCertified: false, frozenRuleAtomsUnchanged: true,
      trainingTruth: false } };
  return freezeDeep({ ...body, controlResolutionHash: hashStarcraftTmgContract(body) });
}
