import { hashStarcraftTmgContract } from "../authoritative-engine/referee-crypto-v1.mjs";
import { createOfficialModelBaseFootprintV1, createOfficialPhysicalFootprintV1,
  evaluateOfficialPhysicalFootprintRelationV1 } from
  "../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs";
import { evaluateOfficialFlyingCoverV1 } from "../rule-atoms/official-flying-rules-kernel-v1.mjs";
import { resolveOfficialLogicalTerrainSightGeometryV1 } from
  "./official-logical-terrain-sight-geometry-v1.mjs";

const fail = (code, id = "") => { throw new Error(`${code}${id ? `:${id}` : ""}`); };
const same = (a, b) => Array.isArray(a) && Array.isArray(b)
  && JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// Product Adapter after the unchanged frozen elevation/Size kernel. Only
// explicit ground-profile groups change assessment granularity. Legacy rows
// and the original result object/hash remain untouched when no group exists.
export function adaptOfficialLogicalGroundTerrainLosV1({ state, attacker, attackerModel,
  target, targetModel, marker, inheritedResult }) {
  const boardRows = state.board?.terrain || [];
  const groupedRows = boardRows.filter(row => row.overlayRole === "premade_profile_actual_cell"
    && row.terrainGroupId);
  if (!groupedRows.length) return inheritedResult;
  const receipt = state.officialCompetitiveMapRoomFreeze?.overlayReceipt;
  if (receipt?.schema !== "starcraft_tmg_official_premade_profile_room_overlay_v1"
    || receipt.terrainProfilePolicy !== "accepted_premade_group_rectangle_overlay_v1"
    || !Array.isArray(receipt.logicalTerrainGroups)
    || receipt.logicalTerrainGroupCount !== receipt.logicalTerrainGroups.length
    || new Set(boardRows.map(row => row.id)).size !== boardRows.length) {
    fail("LOGICAL_SIGHT_SETUP_GROUP_DENOMINATOR_REQUIRED");
  }
  const catalogue = new Map(receipt.logicalTerrainGroups.map(group => [group.terrainGroupId, group]));
  if (catalogue.size !== receipt.logicalTerrainGroups.length) fail("LOGICAL_SIGHT_GROUP_DUPLICATE");
  const byId = new Map(inheritedResult.assessments.map(row => [row.terrainId, row]));
  const left = createOfficialModelBaseFootprintV1({ piece: attacker, model: attackerModel,
    dataBundle: state.officialModelBaseGeometryDataBundle });
  if (marker && (state.board.missionMarkers.find(row => row.id === marker.id) !== marker
    || Number(marker.diameterMillimeters) !== 32
    || !Number.isFinite(Number(marker.xInches)) || !Number.isFinite(Number(marker.yInches))
    || inheritedResult.target?.effectiveSize !== 0 || inheritedResult.target?.flying !== false)) {
    fail("LOGICAL_SIGHT_OFFICIAL_MARKER_SUBJECT_INVALID", marker?.id);
  }
  // Optional typed marker subject: no fictitious unit/profile or model base.
  // Its caller first runs the unchanged official marker query/eligibility.
  const right = marker ? createOfficialPhysicalFootprintV1({ objectId: marker.id,
    kind: "mission_marker", shape: "round",
    center: { xMilliInches: Math.round(marker.xInches * 1000),
      yMilliInches: Math.round(marker.yInches * 1000) },
    widthMilliInches: 1260, depthMilliInches: 1260 })
    : createOfficialModelBaseFootprintV1({ piece: target, model: targetModel,
      dataBundle: state.officialModelBaseGeometryDataBundle });
  const distance = evaluateOfficialPhysicalFootprintRelationV1({ left, right })
    .minimumSeparationMilliInches;
  const replacementIds = new Set(); const groups = []; const groupAssessments = [];
  for (const groupId of [...new Set(groupedRows.map(row => row.terrainGroupId))].sort()) {
    const definition = catalogue.get(groupId);
    const members = boardRows.filter(row => row.terrainGroupId === groupId);
    if (!definition?.rectangularRulesPieceIds?.length
      || new Set(definition.rectangularRulesPieceIds).size !== definition.rectangularRulesPieceIds.length
      || !same(members.map(row => row.id), definition.rectangularRulesPieceIds)) {
      fail("LOGICAL_SIGHT_GROUP_MEMBER_DENOMINATOR_MISMATCH", groupId);
    }
    if (members.some(row => row.overlayRole !== "premade_profile_actual_cell"
      || !["ordinary", "grass"].includes(row.terrainKind)
      || row.terrainKind !== members[0].terrainKind || row.size !== members[0].size
      || row.standableHorizontalSurface !== false || row.elevationSurface !== false
      || !same(row.terrainInstanceIds, definition.terrainInstanceIds)
      || !same(row.sourceRegionIds, definition.sourceRegionIds))) {
      fail("LOGICAL_SIGHT_GROUND_GROUP_PROFILE_MISMATCH", groupId);
    }
    const active = members.filter(row => row.isRemoved !== true);
    if (!active.length) continue;
    if (active.length !== members.length) fail("LOGICAL_SIGHT_PHYSICAL_GROUP_PARTIALLY_REMOVED", groupId);
    const inherited = active.map(row => byId.get(row.id));
    if (inherited.some(row => !row || row.topDownSurfaceExcluded === true
      || row.openSightOpeningIds?.length || row.terrainSupportChain?.length
      || row.terrainEffectiveSize !== active[0].size)) {
      fail("LOGICAL_SIGHT_GROUND_SUPPORT_OR_OPENING_NOT_IMPLEMENTED", groupId);
    }
    const size = inherited[0].terrainEffectiveSize;
    const geometry = size === 0 ? { kind: "clear", method: "size_zero_not_blocking" }
      : resolveOfficialLogicalTerrainSightGeometryV1({ left, right,
        rectangles: active.map(row => row.footprint) });
    if (!["blocked", "clear"].includes(geometry.kind)) {
      fail("LOGICAL_SIGHT_CONTINUOUS_GEOMETRY_UNPROVED", `${groupId}/${geometry.kind}`);
    }
    // Near means nearest edge to the complete union. Size is one physical
    // piece's inherited value, never the sum of its collision records.
    const attackerNear = inherited.some(row => row.attackerWithinOneInch === true);
    const targetNear = inherited.some(row => row.targetWithinOneInch === true);
    const closeQuarters = attackerNear && targetNear && distance <= 3001;
    const trace = size >= 1 && geometry.kind === "blocked";
    const a = inheritedResult.attacker; const b = inheritedResult.target;
    const fullCoverBlocks = !a.flying && !b.flying && trace
      && size >= a.effectiveSize && size >= b.effectiveSize;
    const attackerDirectCover = !a.flying && trace && attackerNear && size >= a.effectiveSize;
    const targetDirectCover = !b.flying && trace && targetNear && size >= b.effectiveSize;
    const directCoverBlocks = !closeQuarters && (attackerDirectCover || targetDirectCover);
    const assessment = { ...inherited[0], terrainId: groupId,
      rectangularRulesPieceIds: active.map(row => row.id).sort(),
      terrainAssessmentUnit: "setup_authored_physical_piece", terrainSize: size,
      blockingTerrain: size >= 1,
      rawBarrierProof: trace ? "complete_physical_piece_rectangle_union_blocks_all_base_segments" : null,
      visibilityWitness: geometry.kind === "clear" ? geometry.method : null,
      blockingTerrainTrace: trace, attackerWithinOneInch: attackerNear,
      targetWithinOneInch: targetNear, closeQuarters, fullCoverBlocks,
      attackerDirectCover, targetDirectCover, directCoverBlocks, elevationDeadZoneBlocks: false,
      blocksLineOfSight: fullCoverBlocks || directCoverBlocks };
    groupAssessments.push(assessment);
    groups.push({ terrainGroupId: groupId, memberIds: assessment.rectangularRulesPieceIds,
      terrainEffectiveSize: size, geometry });
    active.forEach(row => replacementIds.add(row.id));
  }
  if (!groups.length) return inheritedResult;
  const assessments = [...inheritedResult.assessments.filter(row => !replacementIds.has(row.terrainId)),
    ...groupAssessments].sort((a, b) => a.terrainId.localeCompare(b.terrainId));
  const blockingTerrainIds = assessments.filter(row => row.blocksLineOfSight).map(row => row.terrainId);
  const flyingCoverIntegration = inheritedResult.attacker.flying || inheritedResult.target.flying
    ? evaluateOfficialFlyingCoverV1({ attacker, target, traceEvidenceComplete: true,
      terrainChecks: assessments.map(row => ({ terrainId: row.terrainId,
        terrainEffectiveSize: row.terrainEffectiveSize,
        attackerEffectiveSize: inheritedResult.attacker.flying ? undefined : row.attackerEffectiveSize,
        targetEffectiveSize: inheritedResult.target.flying ? undefined : row.targetEffectiveSize,
        traceIntersects: row.blockingTerrainTrace || row.elevationDeadZoneBlocks,
        attackerWithinOneInch: row.attackerWithinOneInch, targetWithinOneInch: row.targetWithinOneInch,
        closeQuarters: row.closeQuarters,
        elevationDeadZoneAppliesToNonFlyingModel: row.elevationDeadZoneBlocks })) }) : null;
  if (flyingCoverIntegration && flyingCoverIntegration.lineOfSightBlocked !== (blockingTerrainIds.length > 0)) {
    fail("LOGICAL_SIGHT_FLYING_COVER_INTEGRATION_MISMATCH");
  }
  const { resultHash, ...inheritedBody } = inheritedResult;
  const body = { ...inheritedBody, schema: "starcraft_tmg_logical_ground_terrain_los_result_v1",
    assessments, blockingTerrainIds, flyingCoverIntegration, visible: blockingTerrainIds.length === 0,
    lineOfSightStatus: blockingTerrainIds.length ? "blocked_by_one_qualifying_terrain" : "visible",
    logicalGroundTerrainSight: { policy: "setup_authored_ground_piece_common_sight_v1",
      inheritedResultHash: resultHash, groups, frozenRuleAtomsUnchanged: true,
      originalDistinctPieceSizeAndElevationRulesRetained: true,
      nativeHighRampSupportOpeningsCertified: false, trainingTruth: false } };
  return Object.freeze({ ...body, resultHash: hashStarcraftTmgContract(body) });
}
