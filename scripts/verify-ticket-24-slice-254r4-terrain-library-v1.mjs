#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R4 — official-guideline terrain library and
 * deterministic editor gate.
 *
 * Proves:
 *   1. DERIVATION, not duplication: every Rules-relevant row of the contract
 *      snapshot is re-derived here from the live adapter catalogue and the
 *      reference compilations and deep-equalled (scale battlefields, target
 *      counts, base profiles, clearance classes, piece-type footprints from
 *      the compiler slot grammar, the 3in major-spacing floor from the minimum
 *      observed compiled separation);
 *   2. deterministic seeded generation: identical seed → identical layout hash
 *      (twice), different seed → different layout; generated Standard layout
 *      on the Lost Temple semantic binding passes the preview while keeping
 *      every piece out of the authored water polygons;
 *   3. every editor operation works and fails closed on bad input;
 *   4. live audit: induced spacing violation and induced semantic-water
 *      violation both flip the certification preview to failing, and removing
 *      the offending piece restores the passing state;
 *   5. the pure editor reachability preview AGREES with the official
 *      `auditOfficialCompetitiveMapSpatialReachabilityV1`
 *      (map_topology_preview authority) on identical rectangle geometry;
 *   6. nothing here claims Rules authority (no room certification function is
 *      called; flags asserted).
 *
 * No Provider call, no credential read, no source refresh, no Room mutation.
 */

import assert from "node:assert/strict";

import {
  createOfficialCompetitiveMapTabletopAdapterCatalogueV1,
} from "../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import {
  compileOfficialCompetitiveMapTwoLayerV1,
} from "../packages/product-composition/official-competitive-map-two-layer-compiler-v1.mjs";
import {
  auditOfficialCompetitiveMapSpatialReachabilityV1,
} from "../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";
import {
  createOfficialCompetitiveMapSemanticGeometryCatalogueV1,
  getOfficialCompetitiveMapSemanticGeometryV1,
} from "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import {
  applyOfficialCompetitiveMapTerrainEditorOperationV1,
  auditOfficialCompetitiveMapTerrainLayoutV1,
  createOfficialCompetitiveMapTerrainLibraryV1,
  generateSeededTerrainLayoutV1,
  terrainLibraryScaleV1,
  terrainThemeForSeedV1,
  terrainThemeTokensV1,
  verifyOfficialCompetitiveMapTerrainLibraryV1,
} from "../packages/product-composition/official-competitive-map-terrain-library-v1.mjs";
import { OFFICIAL_COMPETITIVE_MAP_TERRAIN_LIBRARY_CONTRACT_V1 } from
  "../content/competitive-map-semantic-geometry/terrain-library-contract-v1.mjs";

const checks = [];
function check(id, fn) {
  const result = fn();
  checks.push({ id, passed: true, ...(result !== undefined
    ? { detail: result } : {}) });
  return result;
}

const library = createOfficialCompetitiveMapTerrainLibraryV1();
const contract = OFFICIAL_COMPETITIVE_MAP_TERRAIN_LIBRARY_CONTRACT_V1;

// ── 1. Derivation proof against the live official contracts ───────────────
const adapterCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();

check("adapter_catalogue_hash_matches_provenance", () => {
  assert.equal(adapterCatalogue.catalogueHash,
    contract.derivedFrom.adapterCatalogueHash);
});

check("scale_battlefields_derived_from_adapter_profiles", () => {
  const live = Object.fromEntries(adapterCatalogue.engagementScaleProfiles.map(
    (profile) => [profile.engagementScale, profile]));
  for (const scale of contract.engagementScales) {
    const profile = live[scale.engagementScale];
    assert.ok(profile, scale.engagementScale);
    assert.deepEqual(scale.battlefield, profile.battlefield);
    assert.equal(scale.currentMissionDeploymentGeometryCoverage,
      profile.currentMissionDeploymentGeometryCoverage);
  }
});

const referenceCompilations = {};
check("reference_compilation_hashes_match_provenance", () => {
  for (const scale of contract.engagementScales) {
    const compilation = compileOfficialCompetitiveMapTwoLayerV1({
      adapterCatalogue, seedId: scale.referenceSeedId });
    referenceCompilations[scale.engagementScale] = compilation;
    const provenance = contract.derivedFrom
      .referenceCompilations[scale.engagementScale];
    assert.equal(provenance.seedId, scale.referenceSeedId);
    assert.equal(compilation.compilationHash, provenance.compilationHash);
    assert.deepEqual(scale.targetCounts, compilation.rulesLayer.targetCounts);
  }
});

check("base_profiles_and_clearances_derived_verbatim", () => {
  assert.deepEqual(contract.baseProfiles, adapterCatalogue.baseProfiles);
  assert.deepEqual(contract.clearanceByClassInches,
    adapterCatalogue.clearanceByClassInches);
});

check("piece_type_footprints_derived_from_compiler_slot_grammar", () => {
  // The compiler's balanced-compensation placements use the slot grammar
  // footprints; the editor's default footprints must be among them.
  const observed = new Set();
  let minMajor = Number.MAX_SAFE_INTEGER;
  const distance = (left, right) => {
    const dx = Math.max(0, left.xMin - right.xMax, right.xMin - left.xMax);
    const dy = Math.max(0, left.yMin - right.yMax, right.yMin - left.yMax);
    return Math.hypot(dx, dy);
  };
  for (const adapter of adapterCatalogue.adapters) {
    const compilation = compileOfficialCompetitiveMapTwoLayerV1({
      adapterCatalogue, seedId: adapter.seedId });
    for (const piece of compilation.rulesLayer.terrainPieces) {
      if (piece.rulesFootprintOrigin === "balanced_compensation_placement") {
        observed.add([piece.terrainKind, piece.size,
          Math.round((piece.footprint.xMax - piece.footprint.xMin) * 1000) / 1000,
          Math.round((piece.footprint.yMax - piece.footprint.yMin) * 1000) / 1000,
        ].join("|"));
      }
    }
    const majors = compilation.rulesLayer.terrainPieces.filter((piece) => (
      piece.size >= 2 && piece.terrainKind !== "grass"));
    for (let a = 0; a < majors.length; a += 1) {
      for (let b = a + 1; b < majors.length; b += 1) {
        minMajor = Math.min(minMajor, distance(majors[a].footprint,
          majors[b].footprint));
      }
    }
  }
  for (const type of contract.pieceTypes) {
    assert.ok(observed.has([type.terrainKind, type.size,
      type.defaultFootprintInches.width, type.defaultFootprintInches.height,
    ].join("|")), `type ${type.typeId} footprint not in compiler slot grammar`);
  }
  assert.ok(minMajor >= contract.spacing.majorStructureMinimumSeparationInches
    - 0.001, `compiled spacing floor ${minMajor}`);
  assert.equal(contract.spacing.majorStructureMinimumSeparationInches,
    Math.floor(minMajor));
  return { minObservedMajorSeparation: Number(minMajor.toFixed(3)) };
});

// ── 2. Library integrity ──────────────────────────────────────────────────
check("library_verifies_and_hash_stable", () => {
  assert.equal(verifyOfficialCompetitiveMapTerrainLibraryV1(library), true);
  const again = createOfficialCompetitiveMapTerrainLibraryV1();
  assert.equal(again.libraryHash, library.libraryHash);
  assert.equal(library.rulesTruth,
    "editor_preview_derived_from_official_guideline_contracts");
  assert.equal(library.certificationPreviewOnly, true);
  assert.equal(library.trainingTruth, false);
});

check("five_presentation_themes_cover_minimum_eras", () => {
  for (const themeId of ["brood_war_jungle", "brood_war_badlands",
    "brood_war_platform", "starcraft_2_technology", "starcraft_2_alien"]) {
    const theme = terrainThemeTokensV1(library, themeId);
    for (const klass of ["impassable_water", "standable_high_ground",
      "cliff_edge", "ramp_access", "grass_sight", "ordinary_cover"]) {
      assert.ok(theme.classTokens[klass], `${themeId}:${klass}`);
    }
    for (const type of contract.pieceTypes) {
      assert.ok(theme.pieceStyles[type.typeId]?.length >= 2,
        `${themeId}:${type.typeId} styles`);
    }
  }
  assert.equal(terrainThemeForSeedV1(library, "sc1_lost_temple_v1"),
    "brood_war_jungle");
  assert.equal(terrainThemeForSeedV1(library, "sc2_shakuras_plateau_2_0_v1"),
    "starcraft_2_alien");
});

// ── 3. Deterministic seeded generation on the semantic Lost Temple ────────
const semanticCatalogue = createOfficialCompetitiveMapSemanticGeometryCatalogueV1();
const lostTemple = getOfficialCompetitiveMapSemanticGeometryV1(
  semanticCatalogue, "sc1_lost_temple_v1");

const layoutA = generateSeededTerrainLayoutV1(library, {
  engagementScale: "Standard", seedText: "gate-254r4-layout-a",
  semanticBinding: lostTemple });
const layoutA2 = generateSeededTerrainLayoutV1(library, {
  engagementScale: "Standard", seedText: "gate-254r4-layout-a",
  semanticBinding: lostTemple });
const layoutB = generateSeededTerrainLayoutV1(library, {
  engagementScale: "Standard", seedText: "gate-254r4-layout-b",
  semanticBinding: lostTemple });

check("seeded_generation_deterministic", () => {
  assert.equal(layoutA.layoutHash, layoutA2.layoutHash);
  assert.notEqual(layoutA.layoutHash, layoutB.layoutHash);
  assert.equal(layoutA.semanticBindingSeedId, "sc1_lost_temple_v1");
});

check("generated_layout_passes_preview_and_respects_water", () => {
  const audit = auditOfficialCompetitiveMapTerrainLayoutV1(library, layoutA,
    { semanticBinding: lostTemple });
  assert.equal(audit.certificationPreview.status, "passing_preview");
  assert.deepEqual(audit.certificationPreview.failures, []);
  assert.equal(audit.enabledPieceCount,
    contract.engagementScales.find((entry) => (
      entry.engagementScale === "Standard")).targetCounts.total);
  assert.equal(audit.completeBaseTransit.everyCurrentBaseProfileTransits, true);
  assert.equal(audit.missionReachability
    .everyTargetReachableByAtLeastOneCurrentBaseFromBothSides, true);
  assert.equal(audit.semanticViolations.length, 0);
  assert.equal(audit.certificationPreview.authority,
    "editor_preview_only_not_rules_certification");
  assert.equal(audit.certificationPreview.rulesAuthority, false);
  return { layoutHash: layoutA.layoutHash,
    spacing: audit.spacing.minimumMajorSeparationInches };
});

// ── 4. Editor operations ──────────────────────────────────────────────────
check("editor_add_rotate_move_changeType_changeStyle", () => {
  let layout = applyOfficialCompetitiveMapTerrainEditorOperationV1(library,
    layoutA, { kind: "add", typeId: "ordinary_cover_s1",
      centreInches: { x: 27, y: 32 } });
  const added = layout.pieces.at(-1);
  assert.equal(added.provenance, "manual_editor");
  assert.equal(added.size, 1);
  layout = applyOfficialCompetitiveMapTerrainEditorOperationV1(library, layout,
    { kind: "rotate", pieceId: added.pieceId, deltaDegrees: 45 });
  assert.equal(layout.pieces.at(-1).rotationDegrees, 45);
  layout = applyOfficialCompetitiveMapTerrainEditorOperationV1(library, layout,
    { kind: "move", pieceId: added.pieceId, centreInches: { x: 26, y: 31 } });
  assert.deepEqual(layout.pieces.at(-1).centreInches, { x: 26, y: 31 });
  layout = applyOfficialCompetitiveMapTerrainEditorOperationV1(library, layout,
    { kind: "translate", pieceId: added.pieceId, dxInches: 1, dyInches: -1 });
  assert.deepEqual(layout.pieces.at(-1).centreInches, { x: 27, y: 30 });
  layout = applyOfficialCompetitiveMapTerrainEditorOperationV1(library, layout,
    { kind: "changeType", pieceId: added.pieceId, typeId: "grass_s2" });
  assert.equal(layout.pieces.at(-1).terrainKind, "grass");
  assert.equal(layout.pieces.at(-1).size, 2);
  layout = applyOfficialCompetitiveMapTerrainEditorOperationV1(library, layout,
    { kind: "changeStyle", pieceId: added.pieceId, styleId: "jungle_fern",
      themeId: "brood_war_jungle" });
  assert.equal(layout.pieces.at(-1).styleId, "jungle_fern");
  return { pieceId: added.pieceId, operations: layout.operationLog.length };
});

check("editor_disable_enable_remove", () => {
  const target = layoutA.pieces[0];
  let layout = applyOfficialCompetitiveMapTerrainEditorOperationV1(library,
    layoutA, { kind: "disable", pieceId: target.pieceId });
  assert.equal(layout.pieces[0].disabled, true);
  const disabledAudit = auditOfficialCompetitiveMapTerrainLayoutV1(library,
    layout, { semanticBinding: lostTemple });
  assert.equal(disabledAudit.enabledPieceCount, layoutA.pieces.length - 1);
  assert.equal(disabledAudit.certificationPreview.status, "failing_preview");
  layout = applyOfficialCompetitiveMapTerrainEditorOperationV1(library, layout,
    { kind: "enable", pieceId: target.pieceId });
  assert.equal(layout.pieces[0].disabled, false);
  const restoredAudit = auditOfficialCompetitiveMapTerrainLayoutV1(library,
    layout, { semanticBinding: lostTemple });
  assert.equal(restoredAudit.certificationPreview.status, "passing_preview");
  layout = applyOfficialCompetitiveMapTerrainEditorOperationV1(library, layout,
    { kind: "remove", pieceId: target.pieceId });
  assert.equal(layout.pieces.length, layoutA.pieces.length - 1);
  assert.equal(layout.pieces.some((entry) => (
    entry.pieceId === target.pieceId)), false);
});

check("editor_fails_closed_on_bad_input", () => {
  assert.throws(() => applyOfficialCompetitiveMapTerrainEditorOperationV1(
    library, layoutA, { kind: "move", pieceId: "ghost",
      centreInches: { x: 1, y: 1 } }), /TERRAIN_EDITOR_PIECE_UNKNOWN/u);
  assert.throws(() => applyOfficialCompetitiveMapTerrainEditorOperationV1(
    library, layoutA, { kind: "changeType", pieceId: layoutA.pieces[0].pieceId,
      typeId: "hover_tank" }), /TERRAIN_LIBRARY_PIECE_TYPE_UNKNOWN/u);
  assert.throws(() => applyOfficialCompetitiveMapTerrainEditorOperationV1(
    library, layoutA, { kind: "changeStyle",
      pieceId: layoutA.pieces[0].pieceId, styleId: "neon_pink",
      themeId: "brood_war_jungle" }), /TERRAIN_EDITOR_STYLE_INVALID/u);
  assert.throws(() => applyOfficialCompetitiveMapTerrainEditorOperationV1(
    library, layoutA, { kind: "teleport" }),
    /TERRAIN_EDITOR_OPERATION_UNKNOWN/u);
});

// ── 5. Induced failure and restored certification preview ─────────────────
check("induced_spacing_violation_fails_then_restores", () => {
  const majors = layoutA.pieces.filter((entry) => entry.size >= 2
    && entry.terrainKind !== "grass");
  assert.ok(majors.length >= 2);
  const anchor = majors[0];
  const crowded = applyOfficialCompetitiveMapTerrainEditorOperationV1(library,
    layoutA, { kind: "move", pieceId: majors[1].pieceId,
      centreInches: { x: anchor.centreInches.x + 2.5,
        y: anchor.centreInches.y } });
  const failed = auditOfficialCompetitiveMapTerrainLayoutV1(library, crowded,
    { semanticBinding: lostTemple });
  assert.equal(failed.certificationPreview.status, "failing_preview");
  assert.ok(failed.certificationPreview.failures.some((entry) => (
    entry.startsWith("spacing:") || entry.startsWith("overlap:"))),
    JSON.stringify(failed.certificationPreview.failures));
  const restored = applyOfficialCompetitiveMapTerrainEditorOperationV1(library,
    crowded, { kind: "remove", pieceId: majors[1].pieceId });
  const reAdded = applyOfficialCompetitiveMapTerrainEditorOperationV1(library,
    restored, { kind: "add", typeId: majors[1].typeId,
      pieceId: majors[1].pieceId, centreInches: majors[1].centreInches,
      rotationDegrees: majors[1].rotationDegrees });
  const restoredAudit = auditOfficialCompetitiveMapTerrainLayoutV1(library,
    reAdded, { semanticBinding: lostTemple });
  assert.equal(restoredAudit.certificationPreview.status, "passing_preview",
    JSON.stringify(restoredAudit.certificationPreview.failures));
  return { failureSample: failed.certificationPreview.failures[0] };
});

check("induced_semantic_water_violation_fails_then_restores", () => {
  // The south lake tail reaches normalized (744, 14)-(767, 31) → inches
  // (40.2-41.4, 0.5-1.1); placing a piece at (41, 2) must be flagged.
  const moved = applyOfficialCompetitiveMapTerrainEditorOperationV1(library,
    layoutA, { kind: "move", pieceId: layoutA.pieces[0].pieceId,
      centreInches: { x: 40.8, y: 1.6 } });
  const failed = auditOfficialCompetitiveMapTerrainLayoutV1(library, moved,
    { semanticBinding: lostTemple });
  assert.equal(failed.certificationPreview.status, "failing_preview");
  assert.ok(failed.semanticViolations.includes(layoutA.pieces[0].pieceId),
    JSON.stringify(failed.certificationPreview.failures));
  const restored = applyOfficialCompetitiveMapTerrainEditorOperationV1(library,
    moved, { kind: "move", pieceId: layoutA.pieces[0].pieceId,
      centreInches: layoutA.pieces[0].centreInches });
  const restoredAudit = auditOfficialCompetitiveMapTerrainLayoutV1(library,
    restored, { semanticBinding: lostTemple });
  assert.equal(restoredAudit.certificationPreview.status, "passing_preview");
});

// ── 6. Preview agrees with the official reachability audit ────────────────
check("preview_matches_official_reachability_audit", () => {
  const scale = terrainLibraryScaleV1(library, "Standard");
  const preview = auditOfficialCompetitiveMapTerrainLayoutV1(library, layoutA);
  const terrainPieces = layoutA.pieces.filter((entry) => !entry.disabled)
    .map((entry) => ({ terrainPieceId: entry.pieceId, size: entry.size,
      terrainKind: entry.terrainKind, footprint: entry.footprintInches,
      standableHorizontalSurface: entry.standableHorizontalSurface,
      accessPoints: [] }));
  const quarter = [0.25, 0.75];
  const areaTargets = [["south_west", quarter[0], quarter[0]],
    ["south_east", quarter[1], quarter[0]],
    ["north_west", quarter[0], quarter[1]],
    ["north_east", quarter[1], quarter[1]]].map(([name, x, y]) => ({
    targetId: `mission-quarter-${name}`, targetKind: "mission_quarter",
    coordinate: { x: scale.battlefield.widthInches * x,
      y: scale.battlefield.heightInches * y },
    accessDistanceInches: 3 }));
  const official = auditOfficialCompetitiveMapSpatialReachabilityV1({
    seedId: "editor-preview-254r4", auditAuthority: "map_topology_preview",
    battlefield: scale.battlefield, terrainPieces,
    baseProfiles: adapterCatalogue.baseProfiles,
    entryEdgesBySide: {
      editor_south: { segments: [{ segmentId: "south", side: "bottom",
        startInches: 0, endInches: scale.battlefield.widthInches }] },
      editor_north: { segments: [{ segmentId: "north", side: "top",
        startInches: 0, endInches: scale.battlefield.widthInches }] },
    },
    missionMarkers: [], areaTargets });
  assert.equal(official.rulesTruth, "map_topology_preview_reachability_audit");
  assert.equal(official.spatialReachabilityCertified,
    preview.completeBaseTransit.everyCurrentBaseProfileTransits
      && preview.missionReachability
        .everyTargetReachableByAtLeastOneCurrentBaseFromBothSides);
  for (const side of official.targetReachabilityBySide) {
    for (const target of side.targets) {
      const previewTarget = preview.missionReachability.targets.find(
        (entry) => entry.targetId === target.targetId);
      const sideIndex = side.sideId === "editor_south" ? 0 : 1;
      assert.equal(target.reachableByAtLeastOneCurrentBase,
        previewTarget.perSide[sideIndex],
        `${target.targetId}:${side.sideId}`);
    }
  }
  return { officialCertified: official.spatialReachabilityCertified };
});

console.log(JSON.stringify({
  ok: true,
  slice: "ticket-24-slice-254r4",
  checks: checks.length,
  libraryHash: library.libraryHash,
  layoutHash: layoutA.layoutHash,
  pieces: layoutA.pieces.length,
  providerCalls: 0,
}, null, 2));
