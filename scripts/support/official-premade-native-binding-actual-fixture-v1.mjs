// Specific reproduction: a preserved single source pixel from official
// Standard1 is rejected by the normalized >=1 polygon-area floor. This probes
// the real binding factory, not a substitute geometry implementation. The
// semantic class is fixture-only; no terrain agreement or Room is produced.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1,
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  createOfficialSemanticTerrainBoardRowsV1,
  querySemanticMapTerrainEffectV1, evaluateSemanticMapMovementLegalityV1,
  evaluateSemanticMapLineOfSightV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialPremadeTerrainAgreementDraftV1,
  editOfficialPremadeTerrainAgreementDraftV1,
  acceptOfficialPremadeTerrainAgreementV1 } from
  "../../packages/product-composition/official-premade-terrain-authoring-agreement-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { orthogonalGeometryIntervalsV1, continuousSourceGeometryOverlapsV1 } from
  "./official-premade-source-geometry-verifier-v1.mjs";
import { classifyOfficialPremadeSourceLayeringV1 } from "./official-premade-source-layering-v1.mjs";

const POLICY = "original_art_integer_pixel_edges_v1";
const area = ring => Math.abs(ring.reduce((n, p, i) => n + p[0] * ring[(i + 1) % ring.length][1]
  - ring[(i + 1) % ring.length][0] * p[1], 0) / 2);
const assert = (value, code) => { if (!value) throw new Error(code); };
function rawBinding(source, components, native = true) {
  return { schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
    seedId: source.mapId, displayName: "Actual source geometry fixture — not a playable map",
    gameEra: "official_tmg", art: { assetPath: `/assets/client/battlefield/maps/${source.mapId}.png`,
      sha256: source.sourceArt.sha256,
      pixelSize: { width: source.sourceArt.width, height: source.sourceArt.height }, origin: "top_left" },
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" }, battlefield: source.battlefield,
    regions: components.map(c => ({ regionId: `${c.instanceId}-source-component-${c.componentIndex + 1}`,
      label: c.instanceId, semanticClass: "ordinary_cover", artEvidence: source.sourceArt.path,
      reviewNote: "Geometry-only fixture; this semantic class assigns no actual map attributes.",
      geometry: { kind: "polygon", rings: c.component.rings.map(ring => ring.map(([x, y]) => (
        [x / source.sourceArt.width * 1000, (1 - y / source.sourceArt.height) * 1000]))),
      ...(native ? { sourcePixelRings: c.component.rings } : {}) } })),
    review: { authoredAt: "2026-10-06", author: "captured_source_geometry_fixture",
      method: "existing_native_source_pixel_edges", runtimePixelInference: false,
      contourToleranceNormalized: 0.001, ambiguities: ["Terrain attributes and published ART are not validated by this fixture."],
      ...(native ? { sourcePixelBoundaryPolicy: POLICY } : {}) },
    runtimePixelInferenceAllowed: false, rulesAuthorityBeforeIntegration: false, trainingTruth: false };
}
export async function verifyOfficialPremadeNativeBindingActualFixtureV1({ geometryFile, outputDirectory }) {
  const source = JSON.parse(await readFile(geometryFile, "utf8"));
  assert(source.measurementMethod === "shared_native_source_pixel_edges_v1", "ACTUAL_NATIVE_SOURCE_REQUIRED");
  const components = source.proposals.flatMap(p => p.sourcePixelGeometry.map((component, componentIndex) => ({
    instanceId: p.instanceId, componentIndex, component,
    areaPixels: area(component.rings[0]) - component.rings.slice(1).reduce((n, ring) => n + area(ring), 0) })));
  const actual = components.find(c => c.areaPixels === 1);
  assert(actual, "ACTUAL_ONE_PIXEL_COMPONENT_REQUIRED");
  await mkdir(outputDirectory, { recursive: true });
  const base = { schema: "starcraft_tmg_official_native_binding_actual_fixture_v1", mapId: source.mapId,
    geometryInput: geometryFile, actualInstanceId: actual.instanceId, actualComponentIndex: actual.componentIndex,
    sourcePixelRings: actual.component.rings, sourcePixels: actual.areaPixels,
    normalizedAreaBeforeRounding: actual.areaPixels * 1000000 / source.sourceArt.width / source.sourceArt.height,
    fixtureSemanticClassIsNotTerrainAgreement: true, publishedArtValidated: false,
    rulesAuthorityGranted: false, roomAdmitted: false, trainingTruth: false };
  let tiny;
  try { tiny = createOfficialCompetitiveMapSemanticGeometryBindingV1(rawBinding(source, [actual])); }
  catch (error) {
    const result = { ...base, passed: false, bugReproduced: error.message.startsWith("SEMANTIC_GEOMETRY_RING_DEGENERATE"),
      error: error.message };
    await writeFile(path.join(outputDirectory, "native-binding-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  }
  assert(JSON.stringify(tiny.regions[0].geometry.sourcePixelRings) === JSON.stringify(actual.component.rings),
    "ACTUAL_TINY_SOURCE_EDGES_NOT_RETAINED");
  assert(tiny.art.sha256 === source.sourceArt.sha256, "ACTUAL_NATIVE_ART_HASH_NOT_RETAINED");
  const full = createOfficialCompetitiveMapSemanticGeometryBindingV1(rawBinding(source, components));
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1(full);
  assert(full.regions.length === components.length && full.regions.every((r, i) => (
    JSON.stringify(r.geometry.sourcePixelRings) === JSON.stringify(components[i].component.rings))),
    "ACTUAL_SOURCE_COMPONENTS_OR_EDGES_CHANGED");
  let legacyError = null;
  try { createOfficialCompetitiveMapSemanticGeometryBindingV1(rawBinding(source, [actual], false)); }
  catch (error) { legacyError = error.message; }
  assert(legacyError?.startsWith("SEMANTIC_GEOMETRY_RING_DEGENERATE"), "LEGACY_AREA_FLOOR_CHANGED");
  let downstreamCompiler = null;
  try {
    const compiled = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding: tiny });
    downstreamCompiler = { accepted: true, geometryHash: compiled.semanticRulesGeometryHash, actualMapCertified: false };
  } catch (error) { downstreamCompiler = { accepted: false, error: error.message, actualMapCertified: false }; }
  const result = { ...base, passed: true, bugReproduced: false, nativeSourceComponentsRetained: full.regions.length,
    nativeSourceEdgesRetained: true, legacyAreaFloorPreserved: true,
    bindingHash: full.bindingHash, downstreamCompiler };
  await writeFile(path.join(outputDirectory, "geometry-only-binding.json"), JSON.stringify(full, null, 2));
  await writeFile(path.join(outputDirectory, "native-binding-fixture.json"), JSON.stringify(result, null, 2));
  return result;
}

// Separate stage for the observed downstream empty-cell bug. It consumes the
// saved binding; it does not rerun the already-green binding/legacy-floor gate.
export async function verifyOfficialPremadeNativeCellsActualFixtureV1({ bindingFile, geometryFile, outputDirectory }) {
  const started = performance.now();
  let binding; let sourceGeometry = null;
  if (bindingFile) binding = JSON.parse(await readFile(bindingFile, "utf8"));
  else {
    const source = JSON.parse(await readFile(geometryFile, "utf8"));
    sourceGeometry = source;
    assert(source.measurementMethod === "shared_native_source_pixel_edges_v1", "ACTUAL_NATIVE_SOURCE_REQUIRED");
    const components = source.proposals.flatMap(p => p.sourcePixelGeometry.map((component, componentIndex) => ({
      instanceId: p.instanceId, componentIndex, component })));
    binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(rawBinding(source, components));
  }
  assert(binding.review.sourcePixelBoundaryPolicy === POLICY, "ACTUAL_NATIVE_BINDING_REQUIRED");
  const onePixel = binding.regions.find(r => r.geometry.sourcePixelRings
    && area(r.geometry.sourcePixelRings[0]) === 1);
  const actual = onePixel || (!bindingFile ? binding.regions.slice().sort((a, b) => (
    area(a.geometry.sourcePixelRings[0]) - area(b.geometry.sourcePixelRings[0])))[0] : null);
  assert(actual, "ACTUAL_TINY_NATIVE_REGION_REQUIRED");
  await mkdir(outputDirectory, { recursive: true });
  const base = { schema: "starcraft_tmg_official_native_cells_actual_fixture_v1",
    stage: "compiled_native_cells", seedId: binding.seedId, bindingInput: bindingFile || null,
    nativeGeometryInput: geometryFile || null,
    actualRegionSelection: onePixel ? "captured_one_pixel_reproducer" : "smallest_component_in_new_frame",
    bindingHash: binding.bindingHash, actualRegionId: actual.regionId,
    fixtureSemanticClassIsNotTerrainAgreement: true, publishedArtValidated: false,
    rulesAuthorityGranted: false, roomAdmitted: false, trainingTruth: false };
  let tiny;
  try {
    const tinyBinding = createOfficialCompetitiveMapSemanticGeometryBindingV1({ ...binding,
      schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1", regions: [actual] });
    tiny = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding: tinyBinding });
  } catch (error) {
    const result = { ...base, passed: false, bugReproduced:
      error.message.startsWith("SEMANTIC_RULES_CELL_DENOMINATOR_INVALID"), error: error.message };
    await writeFile(path.join(outputDirectory, "native-cells-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  }
  assert(tiny.regions[0].footprintCells.length > 0, "ACTUAL_TINY_NATIVE_CELLS_MISSING");
  const compiled = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const boardRows = createOfficialSemanticTerrainBoardRowsV1(compiled);
  assert(compiled.regions.length === binding.regions.length, "ACTUAL_NATIVE_REGION_REMOVED");
  assert(compiled.sourcePixelCellGeometry?.policy === POLICY && compiled.cellResolutionMilliInches === 1,
    "ACTUAL_NATIVE_CELL_PRECISION_UNDECLARED");
  const W = binding.art.pixelSize.width; const H = binding.art.pixelSize.height;
  const widthMilli = Math.round(binding.battlefield.widthInches * 1000);
  const heightMilli = Math.round(binding.battlefield.heightInches * 1000);
  const rows = [];
  for (const source of binding.regions) {
    const region = compiled.regions.find(r => r.regionId === source.regionId);
    const boardRow = boardRows.find(r => r.semanticRegionId === source.regionId);
    assert(JSON.stringify(boardRow.footprintCells) === JSON.stringify(region.footprintCells),
      "ACTUAL_NATIVE_BOARD_CELLS_CHANGED");
    const points = source.geometry.sourcePixelRings.flat();
    const minX = Math.max(0, Math.min(...points.map(p => p[0])) - 1);
    const maxX = Math.min(W, Math.max(...points.map(p => p[0])) + 1);
    const minY = Math.max(0, Math.min(...points.map(p => p[1])) - 1);
    const maxY = Math.min(H, Math.max(...points.map(p => p[1])) + 1);
    let foreground = 0; let missing = 0; let extra = 0; let checked = 0; let edgeError = 0;
    for (const cell of region.footprintCells) {
      for (const value of [cell.minXMilliInches, cell.maxXMilliInches]) {
        edgeError = Math.max(edgeError, Math.abs(value - Math.round(value / widthMilli * W) / W * widthMilli));
      }
      for (const value of [cell.minYMilliInches, cell.maxYMilliInches]) {
        edgeError = Math.max(edgeError, Math.abs(value - (1 - Math.round((1 - value / heightMilli) * H) / H) * heightMilli));
      }
    }
    for (let y = minY; y < maxY; y += 1) {
      const intervals = orthogonalGeometryIntervalsV1([{ rings: source.geometry.sourcePixelRings }], y + 0.5);
      const cy = (1 - (y + 0.5) / H) * heightMilli;
      const actualCells = region.footprintCells.filter(c => cy >= c.minYMilliInches && cy < c.maxYMilliInches);
      for (let x = minX; x < maxX; x += 1) {
        const expected = intervals.some(([left, right]) => x + 0.5 >= left && x + 0.5 < right);
        const cx = (x + 0.5) / W * widthMilli;
        const present = actualCells.some(c => cx >= c.minXMilliInches && cx < c.maxXMilliInches);
        checked += 1; if (expected) foreground += 1;
        if (expected && !present) missing += 1; if (!expected && present) extra += 1;
      }
    }
    rows.push({ regionId: source.regionId, foregroundPixels: foreground, checkedPixels: checked,
      missingPixels: missing, extraPixels: extra, cellRects: region.footprintCells.length,
      edgeRoundingMaxErrorMilliInches: edgeError, boardCellsExact: true,
      passed: missing === 0 && extra === 0 && edgeError <= 0.50000001 });
  }
  const overlaps = continuousSourceGeometryOverlapsV1(compiled.regions.map(r => ({ instanceId: r.regionId,
    geometryInches: r.footprintCells.map(c => ({ rings: [[[c.minXMilliInches / 1000, c.minYMilliInches / 1000],
      [c.maxXMilliInches / 1000, c.minYMilliInches / 1000], [c.maxXMilliInches / 1000, c.maxYMilliInches / 1000],
      [c.minXMilliInches / 1000, c.maxYMilliInches / 1000]]] })) })));
  let sourceLayeringVerification = null;
  if (sourceGeometry?.sourceLayerRelationships?.length) {
    const owner = new Map(binding.regions.map(r => [r.regionId, r.label]));
    const instanceAreas = {};
    for (const r of compiled.regions) {
      const id = owner.get(r.regionId);
      instanceAreas[id] = (instanceAreas[id] || 0) + r.footprintCells.reduce((n, c) => n
        + (c.maxXMilliInches - c.minXMilliInches) * (c.maxYMilliInches - c.minYMilliInches) / 1000000, 0);
    }
    const layerInput = { instanceIds: sourceGeometry.proposals.map(p => p.instanceId),
      sourceLayerRelationships: sourceGeometry.sourceLayerRelationships,
      overlaps: overlaps.map(row => ({ instances: row.instances.map(id => owner.get(id)),
        amount: row.areaSquareInches })), instanceAreas, areaTolerance: 1e-8 };
    sourceLayeringVerification = classifyOfficialPremadeSourceLayeringV1(layerInput);
    // Regression guards for this exact lost-layer contract, not a broad test suite.
    assert(!classifyOfficialPremadeSourceLayeringV1({ ...layerInput,
      sourceLayerRelationships: [] }).sourceLayeringChecksPassed, "ACTUAL_UNDECLARED_SOURCE_OVERLAY_ACCEPTED");
    const upperId = layerInput.sourceLayerRelationships[0].overlayInstanceId;
    assert(!classifyOfficialPremadeSourceLayeringV1({ ...layerInput,
      instanceAreas: { ...instanceAreas, [upperId]: instanceAreas[upperId] + 1 } }).sourceLayeringChecksPassed,
    "ACTUAL_NONCONTAINED_SOURCE_OVERLAY_ACCEPTED");
    assert(sourceLayeringVerification.runtimeLayeringValidated === false
      && sourceLayeringVerification.rulesAuthorityGranted === false,
    "ACTUAL_SOURCE_OCCLUSION_PROMOTED_TO_GAMEPLAY");
  }
  const result = { ...base, passed: rows.every(r => r.passed)
      && (sourceLayeringVerification?.sourceLayeringChecksPassed ?? overlaps.length === 0),
    bugReproduced: false, nativeRegions: rows.length, sourcePixelCellGeometry: compiled.sourcePixelCellGeometry,
    emittedCellRects: compiled.totals.cellRects, foregroundPixels: rows.reduce((n, r) => n + r.foregroundPixels, 0),
    missingPixels: rows.reduce((n, r) => n + r.missingPixels, 0), extraPixels: rows.reduce((n, r) => n + r.extraPixels, 0),
    overlaps, ...(sourceLayeringVerification ? { sourceLayeringVerification,
      continuousOverlapFree: overlaps.length === 0 } : {}),
    rows, elapsedMilliseconds: Math.round(performance.now() - started),
    officialAttributesValidated: false, actualRoomOrRuleLifecycleValidated: false };
  await writeFile(path.join(outputDirectory, "geometry-only-compiled-cells.json"), JSON.stringify(compiled, null, 2));
  if (!bindingFile) await writeFile(path.join(outputDirectory, "geometry-only-binding.json"), JSON.stringify(binding, null, 2));
  await writeFile(path.join(outputDirectory, "native-cells-fixture.json"), JSON.stringify(result, null, 2));
  return result;
}
// Captured integration bug: an explicit fixture Size/group agreement is
// ignored by the class-only compiler. No fixture value is an actual map
// agreement. This stage does not repeat source/cell coverage gates.
export async function verifyOfficialPremadeAcceptedProfileActualFixtureV1({ bindingFile, geometryFile, compiledGeometryFile, outputDirectory }) {
  const binding = JSON.parse(await readFile(bindingFile, "utf8"));
  const source = JSON.parse(await readFile(geometryFile, "utf8"));
  const draft = createOfficialPremadeTerrainAgreementDraftV1({ geometry: source, sizeEvidence: { entries: [] } });
  const values = Object.fromEntries(draft.entries.map(entry => [entry.instanceId, {
    terrainGroupId: `fixture:${entry.instanceId}`, attributes: { size: 2, terrainKind: "ordinary",
      heightTier: "ground_level", standableHorizontalSurface: false, blocksPlacement: true,
      openingsPolicy: "no_openings_agreed" } }]));
  const agreement = acceptOfficialPremadeTerrainAgreementV1(
    editOfficialPremadeTerrainAgreementDraftV1(draft, values),
    { accepted: true, reference: "diagnostic_fixture_not_user_or_official_approval" });
  const regionInstances = Object.fromEntries(binding.regions.map(r => [r.regionId, r.label]));
  await mkdir(outputDirectory, { recursive: true });
  const base = { schema: "starcraft_tmg_official_accepted_profile_actual_fixture_v1",
    stage: "accepted_terrain_profile", seedId: binding.seedId,
    bindingInput: bindingFile, sourceInput: geometryFile,
    diagnosticAgreementNotUserApproval: true, officialAttributesValidated: false,
    roomAdmitted: false, trainingTruth: false };
  try {
    const compiled = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding,
      terrainAgreement: agreement, terrainRegionInstances: regionInstances });
    const boardRows = createOfficialSemanticTerrainBoardRowsV1(compiled);
    assert(compiled.regions.every(r => r.rulesClassification.size === 2
      && r.rulesClassification.blocksPlacement === true), "ACCEPTED_TERRAIN_PROFILE_IGNORED");
    assert(boardRows.length === agreement.counts.groups, "SOURCE_COMPONENTS_BECAME_SEPARATE_RULE_PIECES");
    assert(compiled.regions.every(r => r.sourceRegionIds?.length > 0
      && r.terrainInstanceIds?.length > 0 && r.terrainGroupId === r.regionId), "TERRAIN_GROUP_LINEAGE_MISSING");
    const retained = compiled.regions.flatMap(r => r.sourceRegionIds).sort();
    assert(JSON.stringify(retained) === JSON.stringify(binding.regions.map(r => r.regionId).sort()),
      "TERRAIN_COMPONENT_GROUP_DENOMINATOR_CHANGED");
    assert(boardRows.every(r => r.size === 2 && r.blocksPlacement === true
      && r.terrainGroupId && r.terrainInstanceIds?.length && r.setupAgreement.openings.length === 0),
      "ACCEPTED_TERRAIN_BOARD_ROWS_PROFILE_CHANGED");
    let savedCellsCompared = false;
    if (compiledGeometryFile) {
      const baseline = JSON.parse(await readFile(compiledGeometryFile, "utf8"));
      assert(baseline.bindingHash === binding.bindingHash, "SAVED_COMPONENT_CELLS_BINDING_MISMATCH");
      const byId = new Map(baseline.regions.map(r => [r.regionId, r]));
      assert(compiled.regions.every(r => JSON.stringify(r.footprintCells) === JSON.stringify(
        r.sourceRegionIds.flatMap(id => byId.get(id).footprintCells))), "GROUPING_CHANGED_SAVED_ACTUAL_CELLS");
      assert(boardRows.every((r, i) => JSON.stringify(r.footprintCells) === JSON.stringify(compiled.regions[i].footprintCells)),
        "GROUP_BOARD_ROWS_CHANGED_ACTUAL_CELLS");
      savedCellsCompared = true;
    }
    for (const query of [querySemanticMapTerrainEffectV1, evaluateSemanticMapMovementLegalityV1,
      evaluateSemanticMapLineOfSightV1]) {
      let queryError = null;
      try { query(compiled, { x: 0, y: 0 }); }
      catch (error) { queryError = error.message; }
      assert(queryError === "SEMANTIC_RULES_PROFILE_QUERY_REQUIRES_ROOM_RULES_CONTEXT",
        "CLASS_ONLY_ADVISORY_QUERY_STILL_ADMITS_PROFILE");
    }
    let draftError = null;
    try { compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding,
      terrainAgreement: draft, terrainRegionInstances: regionInstances }); }
    catch (error) { draftError = error.message; }
    assert(draftError === "PREMADE_TERRAIN_ACCEPTED_AGREEMENT_REQUIRED", "UNACCEPTED_DRAFT_COMPILED");
    await writeFile(path.join(outputDirectory, "profile-fixture-compiled.json"), JSON.stringify(compiled, null, 2));
    await writeFile(path.join(outputDirectory, "profile-fixture-board-rows.json"), JSON.stringify(boardRows, null, 2));
    const result = { ...base, passed: true, sourceComponents: retained.length,
      runtimeTerrainGroups: boardRows.length, explicitSizeRetained: 2,
      componentIdsPreserved: true, classOnlyAdvisoryQueryIsolated: true,
      savedActualCellRectanglesUnchanged: savedCellsCompared,
      unacceptedDraftRefused: true, nativeHeightRampAndRoomLifecycleValidated: false };
    await writeFile(path.join(outputDirectory, "accepted-profile-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    const result = { ...base, passed: false, error: error.message };
    await writeFile(path.join(outputDirectory, "accepted-profile-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  }
}
// The real Room overlay is a second attribute handoff. Consume the saved
// accepted-profile fixture; do not repeat its compiler/grouping gate.
export async function verifyOfficialPremadeProfileRoomOverlayActualFixtureV1({ bindingFile, compiledGeometryFile, outputDirectory }) {
  const binding = JSON.parse(await readFile(bindingFile, "utf8"));
  const geometry = JSON.parse(await readFile(compiledGeometryFile, "utf8"));
  await mkdir(outputDirectory, { recursive: true });
  const base = { schema: "starcraft_tmg_official_profile_room_overlay_actual_fixture_v1",
    stage: "room_profile_overlay", seedId: binding.seedId,
    bindingInput: bindingFile, savedCompiledInput: compiledGeometryFile,
    diagnosticAgreementNotUserApproval: true, officialAttributesValidated: false,
    actualRoomAdmitted: false, trainingTruth: false };
  try {
    const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry });
    const byId = new Map(geometry.regions.map(r => [r.regionId, r]));
    assert(overlay.rows.every(row => {
      const classification = byId.get(row.semanticRegionId)?.rulesClassification;
      return classification && row.size === classification.size
        && row.terrainKind === classification.terrainKind
        && row.heightTier === classification.heightTier
        && row.blocksPlacement === classification.blocksPlacement;
    }), "ROOM_OVERLAY_OVERWRITES_ACCEPTED_TERRAIN_PROFILE");
    assert(overlay.receipt.logicalTerrainGroupCount === geometry.regions.length,
      "ROOM_OVERLAY_LOGICAL_GROUP_DENOMINATOR_MISSING");
    assert(overlay.rows.every(row => row.terrainGroupId === row.semanticRegionId
      && row.terrainInstanceIds?.length && row.sourceRegionIds?.length), "ROOM_OVERLAY_GROUP_LINEAGE_MISSING");
    assert(geometry.regions.every(r => JSON.stringify(overlay.rows.filter(row => row.semanticRegionId === r.regionId)
      .map(row => row.footprint)) === JSON.stringify(r.footprintCells)), "ROOM_OVERLAY_CHANGED_ACTUAL_CELL_GEOMETRY");
    assert(overlay.receipt.cellResolutionMilliInches === geometry.cellResolutionMilliInches,
      "ROOM_OVERLAY_NATIVE_COORDINATE_PRECISION_MISREPORTED");
    // Real frozen kernel with official Marine/base data, scoped to the
    // captured1px rectangle. These are read-only geometry probes, not a
    // deployment history, live Room, move executor or whole-map approval.
    const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
    const { createOfficialTerrainLosDataBundleV1 } = await import(
      "../../packages/source-data/official-terrain-los-data-bundle-v1.mjs");
    const { evaluateOfficialLeadingModelTerrainV1 } = await import(
      "../../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs");
    const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
      path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
    const dataBundle = createOfficialTerrainLosDataBundleV1({ dataset: fixture.dataset });
    const tiny = overlay.rows.find(row => row.footprint.maxXMilliInches - row.footprint.minXMilliInches <= 44
      && row.footprint.maxYMilliInches - row.footprint.minYMilliInches <= 44);
    assert(tiny, "CAPTURED_NATIVE_TINY_ROOM_ROW_REQUIRED");
    const rect = tiny.footprint;
    const y = Math.round((rect.minYMilliInches + rect.maxYMilliInches) / 2);
    const left = rect.minXMilliInches - 2000;
    const right = rect.maxXMilliInches + 2000;
    const query = (name, from, to) => {
      const state = fixture.battleState({ pieces: [{ id: "native-profile-base-probe", sideKey: "player1",
        positions: [{ xInches: from.xMilliInches / 1000, yInches: from.yMilliInches / 1000 }] }] });
      state.phase = "movement"; state.rulesProcedureMode = true;
      state.board.terrain = [structuredClone(tiny)];
      const actor = state.pieces[0];
      try {
        const result = evaluateOfficialLeadingModelTerrainV1({ state, actor,
          leadingModelId: actor.models[0].id, path: [from, to], dataBundle });
        return { name, accepted: true, resultHash: result.resultHash, path: [from, to],
          modelBaseWidthInches: actor.models[0].baseWidthInches };
      } catch (error) { return { name, accepted: false, error: error.message, path: [from, to],
        modelBaseWidthInches: actor.models[0].baseWidthInches }; }
    };
    const probes = [
      query("size2_transit_through_actual_cell", { xMilliInches: left, yMilliInches: y },
        { xMilliInches: right, yMilliInches: y }),
      query("centre_outside_but_complete_base_endpoint_overlaps", { xMilliInches: left, yMilliInches: y },
        { xMilliInches: rect.minXMilliInches - 300, yMilliInches: y }),
      query("clear_parallel_path", { xMilliInches: left, yMilliInches: y + 2000 },
        { xMilliInches: right, yMilliInches: y + 2000 }),
    ];
    assert(probes[0].error?.startsWith("TERRAIN_LOS_LARGE_TERRAIN_MOVEMENT_BLOCKED:"),
      "PROFILE_SIZE2_TRANSIT_NOT_BLOCKED_BY_REAL_KERNEL");
    assert(probes[1].error?.startsWith("TERRAIN_LOS_MOVEMENT_ENDPOINT_OVERLAP:"),
      "PROFILE_FULL_BASE_EDGE_OVERLAP_NOT_BLOCKED_BY_REAL_KERNEL");
    assert(probes[2].accepted, "PROFILE_CLEAR_REAL_KERNEL_PATH_BLOCKED");
    await writeFile(path.join(outputDirectory, "profile-real-kernel-probes.json"), JSON.stringify({
      scope: "isolated_saved_actual_tiny_rectangle_not_live_room_or_whole_map", terrainRow: tiny,
      probes, actualRoomAdmitted: false, trainingTruth: false }, null, 2));
    await writeFile(path.join(outputDirectory, "profile-room-overlay.json"), JSON.stringify(overlay, null, 2));
    const result = { ...base, passed: true, actualRectangularRuleRows: overlay.rows.length,
      logicalTerrainGroups: overlay.receipt.logicalTerrainGroupCount,
      profileValuesPreserved: true, allSavedActualRectanglesUnchanged: true,
      groupMembershipRetained: true, nativeCoordinateQuantum: overlay.receipt.cellResolutionMilliInches,
      scopedRealKernelQueries: probes.map(p => ({ name: p.name, accepted: p.accepted, error: p.error || null })),
      nativeHeightRampAndRoomLifecycleValidated: false };
    await writeFile(path.join(outputDirectory, "profile-room-overlay-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    const result = { ...base, passed: false, error: error.message };
    await writeFile(path.join(outputDirectory, "profile-room-overlay-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  }
}
// Concrete freeze bug: its compiler call drops the accepted profile. Reuse
// frozen official deployment factories, without creating or mutating a Room.
// The deliberately unknown Size must be refused before adapter lookup.
export async function verifyOfficialPremadeFreezeProfileForwardingActualFixtureV1({
  bindingFile, geometryFile, compiledGeometryFile, outputDirectory,
}) {
  const binding = JSON.parse(await readFile(bindingFile, "utf8"));
  const source = JSON.parse(await readFile(geometryFile, "utf8"));
  const saved = JSON.parse(await readFile(compiledGeometryFile, "utf8"));
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { completeOfficialRoomDraftV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const { createOfficialMissionDeploymentDraftDataBundleV1 } = await import(
    "../../packages/source-data/official-mission-deployment-draft-data-bundle-v1.mjs");
  const { createOfficialDeploymentGeometryDataBundleV1 } = await import(
    "../../packages/source-data/official-deployment-geometry-data-bundle-v1.mjs");
  const { createOfficialDeploymentGeometryBindingV1 } = await import(
    "../../packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  const draftBundle = createOfficialMissionDeploymentDraftDataBundleV1({ dataset: fixture.dataset });
  const draft = completeOfficialRoomDraftV1(draftBundle, "faction_cards:mission_hold_position",
    "faction_cards:2NdngLtIeZAprsWr25hM");
  const geometryBundle = createOfficialDeploymentGeometryDataBundleV1({ dataset: fixture.dataset,
    missionDeploymentDraftDataBundle: draftBundle });
  const deployment = createOfficialDeploymentGeometryBindingV1({ deploymentGeometryDataBundle: geometryBundle,
    missionDeploymentDraftDataBundle: draftBundle, missionDeploymentDraftState: draft });
  const unknown = structuredClone(saved.terrainAuthoringAgreement);
  unknown.definitions[0].attributes.size = null;
  let actualError = null;
  try {
    certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1({ roomId: "freeze-forwarding-diagnostic-not-a-room",
      compilation: { seedId: binding.seedId }, adapterCatalogue: {},
      deploymentGeometryBinding: deployment, deploymentGeometryDataBundle: geometryBundle,
      semanticTerrain: { binding: { ...binding,
        schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1" },
      terrainAgreement: unknown, terrainRegionInstances: saved.terrainRegionInstances } });
  } catch (error) { actualError = error.message; }
  await mkdir(outputDirectory, { recursive: true });
  const base = { schema: "starcraft_tmg_official_freeze_profile_forwarding_actual_fixture_v1",
    stage: "freeze_profile_forwarding", seedId: binding.seedId,
    bindingInput: bindingFile, sourceInput: geometryFile, savedProfileInput: compiledGeometryFile,
    actualError, diagnosticAgreementNotUserApproval: true,
    deploymentRecordKey: deployment.deploymentRecordKey, deploymentBindingHash: deployment.bindingHash,
    officialAttributesValidated: false, actualRoomAdmitted: false, trainingTruth: false };
  if (!actualError?.startsWith("PREMADE_TERRAIN_SIZE_EXPLICIT_NUMBER_REQUIRED:")) {
    const result = { ...base, passed: false, bugReproduced: true,
      error: "FORMAL_ROOM_FREEZE_DROPS_EXPLICIT_TERRAIN_PROFILE" };
    await writeFile(path.join(outputDirectory, "freeze-profile-forwarding-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  }
  const { createOfficialPremadeMapAuthoringV1 } = await import(
    "../../packages/product-composition/official-premade-map-authoring-v1.mjs");
  const { compileOfficialSemanticRoomTerrainInputV1 } = await import(
    "../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs");
  const authored = createOfficialPremadeMapAuthoringV1({ sourceGeometry: source,
    terrainAgreement: saved.terrainAuthoringAgreement, artAssetPath: binding.art.assetPath,
    review: { author: "captured_author_composition_fixture", authoredAt: "2026-10-06" } });
  const prepared = compileOfficialSemanticRoomTerrainInputV1(authored.semanticTerrain);
  assert(prepared.geometry.terrainAuthoringAgreement.approvalReference
    === saved.terrainAuthoringAgreement.approvalReference, "AUTHOR_COMPOSITION_CHANGED_AGREEMENT");
  assert(prepared.geometry.regions.length === saved.regions.length
    && prepared.geometry.regions.every(region => {
      const original = saved.regions.find(row => row.regionId === region.regionId);
      return original && JSON.stringify(region.rulesClassification) === JSON.stringify(original.rulesClassification)
        && JSON.stringify(region.footprintCells) === JSON.stringify(original.footprintCells);
    }), "AUTHOR_TO_FREEZE_CHANGED_SAVED_PROFILE_OR_CELLS");
  assert(prepared.binding.regions.every(region => {
    const original = binding.regions.find(row => row.regionId === region.regionId);
    return original && JSON.stringify(region.geometry.sourcePixelRings)
      === JSON.stringify(original.geometry.sourcePixelRings);
  }), "AUTHOR_COMPOSITION_CHANGED_SOURCE_EDGES");
  const result = { ...base, passed: true, bugReproduced: false, unknownProfileRejectedAtActualFreeze: true,
    authorInterface: "source_geometry_plus_explicit_agreement", sourceComponents: prepared.binding.regions.length,
    logicalTerrainGroups: prepared.geometry.regions.length, actualRuleRows: prepared.overlay.rows.length,
    savedProfileAndActualCellsPreserved: true, sourceEdgesPreserved: true,
    adapterCatalogueAdmissionAndWholeRoomExecutionValidated: false };
  await writeFile(path.join(outputDirectory, "authored-semantic-input.json"), JSON.stringify(authored, null, 2));
  await writeFile(path.join(outputDirectory, "freeze-profile-forwarding-fixture.json"), JSON.stringify(result, null, 2));
  return result;
}
// Actual selected-roster move path (also used by human/bot play), not the
// older quarantined special-terrain executor. Two saved native shrub groups
// become explicit diagnostic Grass2 pieces; this is not a full map agreement.
export async function verifyOfficialPremadeLogicalGrassRemovalActualFixtureV1({ overlayFile, outputDirectory }) {
  const savedOverlay = JSON.parse(await readFile(overlayFile, "utf8"));
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const { createOfficialTerrainPieceV1 } = await import(
    "../../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs");
  const { createOfficialSpecialTerrainAgreementV1 } = await import(
    "../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs");
  const { enumerateOfficialSelectedRosterSpatialActionsV1, instantiateOfficialSelectedRosterSpatialActionV1,
    previewOfficialSelectedRosterSpatialActionV1, applyOfficialSelectedRosterSpatialActionV1 } = await import(
    "../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  // Pure initial-state factory only: no RoomRuntime, HTTP, SQLite or seats.
  const authority = createOfficialStandardRoomInitialStateAuthorityV1({ dataset: fixture.dataset,
    snapshot: fixture.snapshot, roomId: "native-grass-diagnostic-not-a-live-room" });
  const state = structuredClone(authority.state);
  const groupId = "fixture:shrubs-nw-1";
  const unaffectedGroupId = "fixture:shrubs-nw-2";
  const groups = savedOverlay.receipt.logicalTerrainGroups.filter(group =>
    [groupId, unaffectedGroupId].includes(group.terrainGroupId));
  assert(groups.length === 2, "CAPTURED_NATIVE_GRASS_GROUPS_REQUIRED");
  state.board.terrain = savedOverlay.rows.filter(row =>
    [groupId, unaffectedGroupId].includes(row.terrainGroupId)).map(row => ({ ...row,
    ...createOfficialTerrainPieceV1({ id: row.id, terrainKind: "grass", size: 2,
      footprint: row.footprint, standableHorizontalSurface: false, openings: [] }),
    terrainKind: "grass", size: 2, isRemoved: false, blocksPlacement: false }));
  state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({
    terrainDenominatorComplete: true, agreedDuringBattlefieldSetup: true,
    terrainEntries: state.board.terrain.map(row => ({ terrainId: row.id, terrainKind: "grass",
      adjacentElevationPairs: [], accessPoints: [] })) });
  // This scoped Grass2 board has no ramps. Do not retain access-point rows
  // referencing the initial factory's unrelated generic terrain pieces.
  state.board.accessPoints = [];
  state.officialCompetitiveMapRoomFreeze = { diagnosticOnly: true, roomAdmitted: false,
    overlayReceipt: { schema: savedOverlay.receipt.schema,
      terrainProfilePolicy: savedOverlay.receipt.terrainProfilePolicy,
      logicalTerrainGroupCount: groups.length, logicalTerrainGroups: groups } };
  state.phase = "movement"; state.round = 2; state.activeSideKey = "player1";
  state.phaseFirstActorByRound = { "2:movement": { round: 2, phase: "movement",
    chosenFirstActorSideKey: "player1" } };
  state.selectedRosterAbilityWindow = null;
  const actor = state.pieces.find(piece => piece.id === "player1-jim-raynor");
  assert(actor && actor.models.length === 1, "OFFICIAL_SINGLE_MODEL_ACTOR_REQUIRED");
  const groupRows = state.board.terrain.filter(row => row.terrainGroupId === groupId);
  const x = Math.round((Math.min(...groupRows.map(row => row.footprint.minXMilliInches))
    + Math.max(...groupRows.map(row => row.footprint.maxXMilliInches))) / 2);
  const y = Math.max(...groupRows.map(row => row.footprint.maxYMilliInches)) + 100;
  actor.isOnField = true; actor.isInReserves = false;
  actor.activatedPhases = { movement: false, assault: false, combat: false };
  actor.xInches = x / 1000; actor.yInches = (y + 2000) / 1000;
  actor.models[0] = { ...actor.models[0], xInches: actor.xInches, yInches: actor.yInches,
    elevation: "ground", supportTerrainIds: [], isOnField: true, isDestroyed: false };
  const legal = enumerateOfficialSelectedRosterSpatialActionsV1(state, { sideKey: "player1", includeDisabled: true });
  const domain = legal.parameterDomains.find(entry => entry.pieceId === actor.id && entry.actionType === "move");
  assert(domain, `ACTUAL_SELECTED_MOVE_UNAVAILABLE:${JSON.stringify(legal.candidates.filter(c => c.pieceId === actor.id))}`);
  const parameters = { leadingModelId: actor.models[0].id,
    path: [{ xMilliInches: x, yMilliInches: y, elevation: "ground", supportTerrainIds: [] }], placements: [] };
  const instantiated = instantiateOfficialSelectedRosterSpatialActionV1(state, domain, parameters);
  const preview = previewOfficialSelectedRosterSpatialActionV1(state, domain, parameters);
  const transition = applyOfficialSelectedRosterSpatialActionV1(state, instantiated.action);
  const removed = transition.state.board.terrain.filter(row => row.terrainGroupId === groupId && row.isRemoved === true);
  const remaining = transition.state.board.terrain.filter(row => row.terrainGroupId === groupId && row.isRemoved !== true);
  const untouched = transition.state.board.terrain.filter(row => row.terrainGroupId === unaffectedGroupId && row.isRemoved !== true);
  const result = { schema: "starcraft_tmg_official_logical_grass_removal_actual_fixture_v1",
    stage: "logical_grass_removal", savedOverlayInput: overlayFile,
    actorId: actor.id, actorModelBase: { shape: actor.models[0].baseShape,
      widthInches: actor.models[0].baseWidthInches, depthInches: actor.models[0].baseDepthInches },
    actualNativeGroup: groupId, groupRows: groupRows.length, removedRows: removed.length, remainingRows: remaining.length,
    unaffectedGroup: unaffectedGroupId, unaffectedRowsRetained: untouched.length,
    previewRemovedIds: preview.grassRemovedTerrainIds,
    actionRemovedIds: instantiated.action.spatialPlan.grassRemovedTerrainIds,
    eventRemovedIds: transition.events[0].grassRemovedTerrainIds,
    logicalGrassRemoval: instantiated.action.spatialPlan.logicalGrassRemoval || null,
    path: parameters.path, isolatedTerrainGroupScopeNotDeploymentHistory: true,
    diagnosticAttributesNotUserApproval: true, actualRoomAdmitted: false, trainingTruth: false,
    passed: removed.length === groupRows.length && remaining.length === 0
      && untouched.length === state.board.terrain.filter(row => row.terrainGroupId === unaffectedGroupId).length
      && JSON.stringify(preview.grassRemovedTerrainIds) === JSON.stringify(transition.events[0].grassRemovedTerrainIds),
  };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "logical-grass-removal-fixture.json"), JSON.stringify(result, null, 2));
  await writeFile(path.join(outputDirectory, "actual-selected-move-evidence.json"), JSON.stringify({
    action: instantiated.action, preview, event: transition.events[0],
    affectedTerrainBefore: groupRows, affectedTerrainAfter: transition.state.board.terrain.filter(row => row.terrainGroupId === groupId),
    stateBeforeUnchanged: state.board.terrain.every(row => row.isRemoved === false),
    actualRoomAdmitted: false, trainingTruth: false }, null, 2));
  return result;
}
// Second concrete group bug: the SAME rectangular physical piece, split into
// two adjacent exact cells, gives two different visibility witnesses. Neither
// witness clears the complete piece. This is a partition-invariance repro,
// not permission to replace arbitrary native polygons with their bbox.
export async function verifyOfficialLogicalTerrainPartitionSightActualFixtureV1({ outputDirectory }) {
  const { resolveOfficialLogicalTerrainSightGeometryV1 } = await import(
    "../../packages/product-composition/official-logical-terrain-sight-geometry-v1.mjs");
  const { createOfficialPhysicalFootprintV1 } = await import(
    "../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs");
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { createOfficialTerrainLosDataBundleV1 } = await import(
    "../../packages/source-data/official-terrain-los-data-bundle-v1.mjs");
  const { createOfficialTerrainPieceV1, evaluateOfficialTerrainLineOfSightV1 } = await import(
    "../../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  const bundle = createOfficialTerrainLosDataBundleV1({ dataset: fixture.dataset });
  const state = fixture.battleState({ pieces: [
    { id: "partition-sight-attacker", sideKey: "player1", positions: [{ xInches: 7, yInches: 10 }] },
    { id: "partition-sight-target", sideKey: "player2", positions: [{ xInches: 13, yInches: 10 }] },
  ] });
  const rect = { minXMilliInches: 10000, maxXMilliInches: 10200,
    minYMilliInches: 9000, maxYMilliInches: 11000 };
  const whole = createOfficialTerrainPieceV1({ id: "one-physical-size2-piece", terrainKind: "ordinary",
    size: 2, footprint: rect, standableHorizontalSurface: false, openings: [] });
  const cells = [0, 1].map(index => ({ ...createOfficialTerrainPieceV1({ id: `same-piece-cell-${index + 1}`,
    terrainKind: "ordinary", size: 2, footprint: { ...rect,
      minYMilliInches: 9000 + index * 1000, maxYMilliInches: 10000 + index * 1000 },
    standableHorizontalSurface: false, openings: [] }), terrainGroupId: "one-physical-size2-piece" }));
  const query = terrain => evaluateOfficialTerrainLineOfSightV1({
    state: { ...state, board: { ...state.board, terrain } }, attacker: state.pieces[0],
    attackerModelId: state.pieces[0].models[0].id, target: state.pieces[1],
    targetModelId: state.pieces[1].models[0].id, dataBundle: bundle });
  const wholeResult = query([whole]);
  const partitionResult = query(cells);
  const physical = piece => {
    const model = piece.models[0];
    return createOfficialPhysicalFootprintV1({ objectId: model.id, kind: "model_base",
      shape: model.baseShape, center: { xMilliInches: Math.round(model.xInches * 1000),
        yMilliInches: Math.round(model.yInches * 1000) },
      widthMilliInches: Math.round(model.baseWidthInches * 1000),
      depthMilliInches: Math.round(model.baseDepthInches * 1000),
      rotationDegrees: model.baseRotationDegrees || 0 });
  };
  const physicalInputs = { left: physical(state.pieces[0]), right: physical(state.pieces[1]) };
  const groupQuery = rectangles => resolveOfficialLogicalTerrainSightGeometryV1({ ...physicalInputs, rectangles });
  const groupWhole = groupQuery([rect]);
  const groupPartition = groupQuery(cells.map(c => c.footprint));
  const reversedPartition = groupQuery([...cells].reverse().map(c => c.footprint));
  // The same split-piece regression also needs a true gap counterexample:
  // using its enclosing rectangle would falsely block this central opening.
  const gapRectangles = [
    { ...rect, maxYMilliInches: 9500 }, { ...rect, minYMilliInches: 10500 },
  ];
  const groupGap = groupQuery(gapRectangles);
  const passed = wholeResult.visible === false && groupWhole.kind === "blocked"
    && groupPartition.kind === "blocked" && reversedPartition.kind === "blocked"
    && groupGap.kind === "clear" && groupGap.commonWitnessRequired === true;
  const result = { schema: "starcraft_tmg_logical_terrain_partition_sight_actual_fixture_v1",
    stage: "logical_piece_partition_sight", physicallyIdenticalUnionAndSize: true,
    wholeVisible: wholeResult.visible, partitionVisible: partitionResult.visible,
    passed, error: passed ? null : "LOGICAL_TERRAIN_COMMON_SIGHT_GEOMETRY_NOT_EQUIVALENT",
    wholePiece: whole, cellPieces: cells, wholeResult, partitionResult,
    physicalInputs, groupWhole, groupPartition, reversedPartition, gapRectangles, groupGap,
    frozenAtomPartitionBugRemains: partitionResult.visible !== wholeResult.visible,
    actualProductAttackQueryIntegrated: false,
    arbitraryPolygonBboxReplacementCertified: false,
    actualRoomAdmitted: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "logical-partition-sight-fixture.json"), JSON.stringify(result, null, 2));
  return { ...result, wholeResult: undefined, partitionResult: undefined, wholePiece: undefined, cellPieces: undefined };
}
// Independent product-stage reproduction. The frozen-atom comparison above
// stays passed/version-scoped; this enters the real selected-roster attack
// enumeration and preview used by human/bot rooms, without a live Room write.
export async function verifyOfficialLogicalTerrainRangedSightActualFixtureV1({ outputDirectory }) {
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const { createOfficialTerrainPieceV1 } = await import(
    "../../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs");
  const { createOfficialSpecialTerrainAgreementV1 } = await import(
    "../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs");
  const { createOfficialTerrainElevationAgreementV1 } = await import(
    "../../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs");
  const { enumerateOfficialSelectedRosterRangedActionsV1,
    previewOfficialSelectedRosterRangedActionV1 } = await import(
    "../../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  const authority = createOfficialStandardRoomInitialStateAuthorityV1({ dataset: fixture.dataset,
    snapshot: fixture.snapshot, roomId: "logical-sight-diagnostic-not-live-room" });
  const state = structuredClone(authority.state);
  const attacker = state.pieces.find(p => p.id === "player1-jim-raynor");
  const target = state.pieces.find(p => p.sideKey === "player2" && p.models.length === 1);
  assert(attacker?.models.length === 1 && target, "REAL_SELECTED_SINGLE_MODEL_PAIR_REQUIRED");
  state.phase = "assault"; state.activeSideKey = "player1";
  state.phaseFirstActorByRound = { [`${state.round}:assault`]: { round: state.round, phase: "assault",
    chosenFirstActorSideKey: "player1" } };
  state.selectedRosterAbilityWindow = null; state.board.accessPoints = [];
  for (const [piece, x] of [[attacker, 7], [target, 13]]) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.activatedPhases = { movement: false, assault: false, combat: false };
    piece.xInches = x; piece.yInches = 10;
    piece.models[0] = { ...piece.models[0], xInches: x, yInches: 10,
      elevation: "ground", supportTerrainIds: [], isOnField: true, isDestroyed: false };
  }
  const groupId = "diagnostic-same-physical-piece";
  // Explicit diagnostic Size9 isolates geometry from model Size; it assigns
  // no real-map value and is never accepted as an official/operator profile.
  const rect = { minXMilliInches: 10000, maxXMilliInches: 10200,
    minYMilliInches: 7000, maxYMilliInches: 13000 };
  const rowsFor = footprints => footprints.map((footprint, i) => ({
    ...createOfficialTerrainPieceV1({ id: `same-group-cell-${i + 1}`, terrainKind: "ordinary",
      size: 9, footprint, standableHorizontalSurface: false, openings: [] }),
    terrainGroupId: groupId, terrainInstanceIds: ["diagnostic-instance"],
    sourceRegionIds: ["diagnostic-region"], overlayRole: "premade_profile_actual_cell",
    elevation: "ground_level", heightTier: "ground_level", elevationSurface: false,
    impassable: false, openings: [], accessPoints: [], adjacentElevationPairs: [], isRemoved: false,
  }));
  const wholeRows = rowsFor([rect]);
  const splitRows = rowsFor([{ ...rect, maxYMilliInches: 10000 },
    { ...rect, minYMilliInches: 10000 }]);
  const gapRows = rowsFor([{ ...rect, maxYMilliInches: 9500 },
    { ...rect, minYMilliInches: 10500 }]);
  const observe = rows => {
    const current = structuredClone(state);
    current.board.terrain = rows;
    current.board.terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({ supportRelations: [] });
    current.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({
      terrainDenominatorComplete: true, agreedDuringBattlefieldSetup: true,
      terrainEntries: rows.map(row => ({ terrainId: row.id, terrainKind: "ordinary",
        adjacentElevationPairs: [], accessPoints: [] })) });
    current.officialCompetitiveMapRoomFreeze = { diagnosticOnly: true, roomAdmitted: false,
      overlayReceipt: { schema: "starcraft_tmg_official_premade_profile_room_overlay_v1",
        terrainProfilePolicy: "accepted_premade_group_rectangle_overlay_v1",
        logicalTerrainGroupCount: 1, logicalTerrainGroups: [{ terrainGroupId: groupId,
          terrainInstanceIds: ["diagnostic-instance"], sourceRegionIds: ["diagnostic-region"],
          rectangularRulesPieceIds: rows.map(row => row.id) }] } };
    const enumeration = enumerateOfficialSelectedRosterRangedActionsV1(current,
      { sideKey: "player1", includeDisabled: true });
    const domains = enumeration.parameterDomains.filter(domain => domain.pieceId === attacker.id);
    const previews = domains.map(domain => ({ domain,
      preview: previewOfficialSelectedRosterRangedActionV1(current, domain, { targetUnitId: target.id }) }));
    return { enabledDomains: domains.length, previews,
      diagnostics: enumeration.candidates.filter(candidate => candidate.pieceId === attacker.id) };
  };
  let observations;
  try { observations = { whole: observe(wholeRows), split: observe(splitRows), gap: observe(gapRows) }; }
  catch (error) {
    observations = { preparationError: error.message };
  }
  const passed = observations.whole?.enabledDomains === 0 && observations.split?.enabledDomains === 0
    && observations.gap?.enabledDomains > 0 && observations.gap.previews.length > 0;
  const result = { schema: "starcraft_tmg_logical_terrain_ranged_sight_actual_fixture_v1",
    stage: "logical_piece_ranged_sight", passed, attackerId: attacker.id, targetId: target.id,
    observations, wholeRows, splitRows, gapRows,
    error: passed ? null : "ACTUAL_SELECTED_RANGED_GROUP_SIGHT_NOT_EQUIVALENT",
    sameHumanBotSelectedRangedRuntime: true, frozenRuleAtomsUnchanged: true,
    pureInitialStateFactoryNotRoomPersistence: true, diagnosticSizeNotActualMapAgreement: true,
    actualRoomAdmitted: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "logical-ranged-sight-fixture.json"), JSON.stringify(result, null, 2));
  return { ...result, observations: Object.fromEntries(Object.entries(observations).map(([key, value]) =>
    [key, typeof value === "string" ? value : { enabledDomains: value.enabledDomains,
      previewCount: value.previews?.length, diagnostics: value.diagnostics } ])),
    wholeRows: undefined, splitRows: undefined, gapRows: undefined };
}
// Distinct concrete bug stage: actual cleanup action enumeration/Apply,
// retaining all official task marker coordinates and the fixed2000 roster.
export async function verifyOfficialLogicalTerrainMarkerControlActualFixtureV1({ outputDirectory }) {
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const { createOfficialCurrentProductMatchRuntimeV1 } = await import(
    "../../packages/product-composition/official-current-product-match-runtime-v1.mjs");
  const { createOfficialTerrainPieceV1 } = await import(
    "../../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs");
  const { createOfficialTerrainElevationAgreementV1 } = await import(
    "../../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs");
  const { createOfficialSpecialTerrainAgreementV1 } = await import(
    "../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  const authority = createOfficialStandardRoomInitialStateAuthorityV1({ dataset: fixture.dataset,
    snapshot: fixture.snapshot, roomId: "logical-marker-diagnostic-not-live-room" });
  const runtime = createOfficialCurrentProductMatchRuntimeV1({ state: structuredClone(authority.state), dataset: fixture.dataset });
  const state = structuredClone(authority.state);
  state.phase = "cleanup"; state.activeSideKey = state.firstPlayerSideKey;
  state.selectedRosterAbilityWindow = null;
  const actor = state.pieces.find(piece => piece.id === "player1-jim-raynor");
  const marker = state.board.missionMarkers.find(row => ["ground", "ground_level"].includes(row.elevation)
    && !row.supportTerrainPieceId);
  assert(actor?.models.length === 1 && marker, "ACTUAL_OFFICIAL_GROUND_MARKER_AND_SINGLE_MODEL_REQUIRED");
  actor.isOnField = true; actor.isInReserves = false;
  actor.xInches = marker.xInches - 3; actor.yInches = marker.yInches;
  actor.coherencyStatus = { schemaVersion: "starcraft_tmg_unit_coherency_status_v1",
    status: "in_coherency", isOutOfCoherency: false };
  actor.models[0] = { ...actor.models[0], xInches: actor.xInches, yInches: actor.yInches,
    elevation: "ground", supportTerrainIds: [], isOnField: true, isDestroyed: false };
  marker.controlSideKey = "player2"; marker.factionIndicatorSideKey = "player2";
  const x = Math.round(marker.xInches * 1000); const y = Math.round(marker.yInches * 1000);
  const rect = { minXMilliInches: x - 1700, maxXMilliInches: x - 1500,
    minYMilliInches: y - 3000, maxYMilliInches: y + 3000 };
  const groupId = "diagnostic-marker-obstructing-piece";
  const rowsFor = footprints => footprints.map((footprint, i) => ({
    ...createOfficialTerrainPieceV1({ id: `marker-group-cell-${i + 1}`, terrainKind: "ordinary",
      size: 9, footprint, standableHorizontalSurface: false, openings: [] }),
    terrainGroupId: groupId, terrainInstanceIds: ["diagnostic-marker-instance"],
    sourceRegionIds: ["diagnostic-marker-region"], overlayRole: "premade_profile_actual_cell",
    elevation: "ground_level", heightTier: "ground_level", elevationSurface: false,
    impassable: false, openings: [], accessPoints: [], adjacentElevationPairs: [], isRemoved: false,
  }));
  const rowSets = { whole: rowsFor([rect]),
    split: rowsFor([{ ...rect, maxYMilliInches: y }, { ...rect, minYMilliInches: y }]),
    gap: rowsFor([{ ...rect, maxYMilliInches: y - 500 }, { ...rect, minYMilliInches: y + 500 }]) };
  const observations = {};
  for (const [kind, rows] of Object.entries(rowSets)) {
    const current = structuredClone(state);
    current.board.terrain = rows; current.board.accessPoints = [];
    current.board.terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({ supportRelations: [] });
    current.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({
      terrainDenominatorComplete: true, agreedDuringBattlefieldSetup: true,
      terrainEntries: rows.map(row => ({ terrainId: row.id, terrainKind: "ordinary",
        adjacentElevationPairs: [], accessPoints: [] })) });
    current.officialCompetitiveMapRoomFreeze = { diagnosticOnly: true, roomAdmitted: false,
      overlayReceipt: { schema: "starcraft_tmg_official_premade_profile_room_overlay_v1",
        terrainProfilePolicy: "accepted_premade_group_rectangle_overlay_v1", logicalTerrainGroupCount: 1,
        logicalTerrainGroups: [{ terrainGroupId: groupId, terrainInstanceIds: ["diagnostic-marker-instance"],
          sourceRegionIds: ["diagnostic-marker-region"], rectangularRulesPieceIds: rows.map(row => row.id) }] } };
    try {
      const matchBinding = { rulesRuntimeBinding: { runtimeHash: runtime.descriptor.runtimeHash } };
      const enumeration = runtime.enumerate(current, { sideKey: state.firstPlayerSideKey, matchBinding });
      const candidate = enumeration.candidates.find(row => row.actionType === "determine_current_product_mission_marker_control");
      assert(candidate, "ACTUAL_CLEANUP_CONTROL_CANDIDATE_MISSING");
      const { isEnabled, disabledReason, score, details, ...action } = candidate;
      const transition = runtime.apply(current, action, { matchBinding, postRevision: 1 });
      const result = action.sourceAction.missionMarkerControlResolution.markerResults.find(row => row.markerId === marker.id);
      const appliedMarker = transition.state.board.missionMarkers.find(row => row.id === marker.id);
      observations[kind] = { nextControlSideKey: result.nextControlSideKey,
        appliedControlSideKey: appliedMarker.controlSideKey, supplyTotals: result.supplyTotals,
        inputControlUnmodified: current.board.missionMarkers.find(row => row.id === marker.id).controlSideKey === "player2",
        action, markerResult: result, events: transition.events,
        allOfficialMarkerCoordinatesRetained: transition.state.board.missionMarkers.every((row, i) =>
          row.xInches === state.board.missionMarkers[i].xInches && row.yInches === state.board.missionMarkers[i].yInches) };
    } catch (error) { observations[kind] = { error: error.message }; }
  }
  const passed = observations.whole.appliedControlSideKey === "player2"
    && observations.split.appliedControlSideKey === "player2"
    && observations.gap.appliedControlSideKey === "player1"
    && Object.values(observations).every(row => row.inputControlUnmodified && row.allOfficialMarkerCoordinatesRetained);
  const result = { schema: "starcraft_tmg_logical_terrain_marker_control_actual_fixture_v1",
    stage: "logical_piece_marker_control", passed,
    error: passed ? null : "ACTUAL_MISSION_CONTROL_CELL_PARTITION_CHANGES_CONTROL",
    observations, rowSets, marker, actorModel: actor.models[0],
    frozenTaskCoordinatesUnchanged: true, actualFixed2000RosterRetained: true,
    sameHumanBotCleanupEnumerationApply: true, scopedDiagnosticBoardNotDeploymentHistory: true,
    pureInitialStateFactoryNotRoomPersistence: true, diagnosticSizeNotActualMapAgreement: true,
    actualRoomAdmitted: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "logical-marker-control-fixture.json"), JSON.stringify(result, null, 2));
  return { ...result, observations: Object.fromEntries(Object.entries(observations).map(([kind, row]) =>
    [kind, { nextControlSideKey: row.nextControlSideKey, appliedControlSideKey: row.appliedControlSideKey,
      supplyTotals: row.supplyTotals, inputControlUnmodified: row.inputControlUnmodified,
      allOfficialMarkerCoordinatesRetained: row.allOfficialMarkerCoordinatesRetained, error: row.error }])),
    rowSets: undefined, marker: undefined, actorModel: undefined };
}
// Concrete native support bug: a real40mm base fits the saved48-rectangle
// surface union but no individual stripe can contain it. Size3/high is an
// explicit diagnostic setup, not an official geyser attribute or Room approval.
export async function verifyOfficialLogicalTerrainSurfaceMoveActualFixtureV1({ overlayFile, outputDirectory }) {
  const saved = JSON.parse(await readFile(overlayFile, "utf8"));
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const { createOfficialTerrainPieceV1 } = await import(
    "../../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs");
  const { createOfficialSpecialTerrainAgreementV1 } = await import(
    "../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs");
  const { deriveOfficialModelSurfacePlacementV2 } = await import(
    "../../packages/rule-atoms/official-engagement-graph-v2.mjs");
  const { enumerateOfficialSelectedRosterSpatialActionsV1, instantiateOfficialSelectedRosterSpatialActionV1,
    previewOfficialSelectedRosterSpatialActionV1, applyOfficialSelectedRosterSpatialActionV1 } = await import(
    "../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  const authority = createOfficialStandardRoomInitialStateAuthorityV1({ dataset: fixture.dataset,
    snapshot: fixture.snapshot, roomId: "native-surface-diagnostic-not-live-room" });
  const state = structuredClone(authority.state);
  const groupId = "fixture:geyser-south";
  const group = saved.receipt.logicalTerrainGroups.find(row => row.terrainGroupId === groupId);
  const rows = saved.rows.filter(row => row.terrainGroupId === groupId).map(row => ({ ...row,
    ...createOfficialTerrainPieceV1({ id: row.id, terrainKind: "ordinary", size: 3,
      footprint: row.footprint, standableHorizontalSurface: true, openings: [] }),
    heightTier: "high_ground", elevation: "high_ground", elevationSurface: true,
    semanticClass: "standable_high_ground", isRemoved: false }));
  assert(group && rows.length === group.rectangularRulesPieceIds.length, "CAPTURED_NATIVE_SURFACE_REQUIRED");
  state.board.terrain = rows; state.board.accessPoints = [];
  state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({
    terrainEntries: rows.map(row => ({ terrainId: row.id, terrainKind: "ordinary",
      adjacentElevationPairs: [], accessPoints: [] })) });
  state.officialCompetitiveMapRoomFreeze = { diagnosticOnly: true, roomAdmitted: false,
    overlayReceipt: { schema: saved.receipt.schema, terrainProfilePolicy: saved.receipt.terrainProfilePolicy,
      logicalTerrainGroupCount: 1, logicalTerrainGroups: [group] } };
  state.phase = "movement"; state.round = 2; state.activeSideKey = "player1";
  state.phaseFirstActorByRound = { "2:movement": { round: 2, phase: "movement", chosenFirstActorSideKey: "player1" } };
  state.selectedRosterAbilityWindow = null;
  const actor = state.pieces.find(piece => piece.id === "player1-jim-raynor");
  const supportIds = rows.map(row => row.id).sort();
  actor.isOnField = true; actor.isInReserves = false;
  actor.activatedPhases = { movement: false, assault: false, combat: false };
  actor.xInches = 26.8; actor.yInches = 9.15;
  actor.models[0] = { ...actor.models[0], xInches: actor.xInches, yInches: actor.yInches,
    elevation: "high", supportTerrainIds: supportIds, isOnField: true, isDestroyed: false };
  actor.models[0].supportTerrainIds = [...deriveOfficialModelSurfacePlacementV2(state,
    { pieceId: actor.id, modelId: actor.models[0].id }).supportTerrainIds];
  const legal = enumerateOfficialSelectedRosterSpatialActionsV1(state, { sideKey: "player1", includeDisabled: true });
  const domain = legal.parameterDomains.find(row => row.pieceId === actor.id && row.actionType === "move");
  assert(domain, `ACTUAL_NATIVE_SURFACE_MOVE_DOMAIN_REQUIRED:${JSON.stringify(legal.candidates.filter(row => row.pieceId === actor.id))}`);
  const endpoints = { inside: { xMilliInches: 27250, yMilliInches: 9150, elevation: "high", supportTerrainIds: supportIds },
    baseOverEdge: { xMilliInches: 25537, yMilliInches: 9150, elevation: "high", supportTerrainIds: supportIds },
    noAccessDescent: { xMilliInches: 29000, yMilliInches: 9150, elevation: "ground", supportTerrainIds: [] } };
  const observations = {};
  for (const [kind, endpoint] of Object.entries(endpoints)) {
    if (endpoint.elevation === "high") {
      const positionState = structuredClone(state);
      const positionModel = positionState.pieces.find(piece => piece.id === actor.id).models[0];
      positionModel.xInches = endpoint.xMilliInches / 1000; positionModel.yInches = endpoint.yMilliInches / 1000;
      endpoint.supportTerrainIds = [...deriveOfficialModelSurfacePlacementV2(positionState,
        { pieceId: actor.id, modelId: positionModel.id }).supportTerrainIds];
    }
    const parameters = { leadingModelId: actor.models[0].id, path: [endpoint], placements: [] };
    try {
      const instantiated = instantiateOfficialSelectedRosterSpatialActionV1(state, domain, parameters);
      const preview = previewOfficialSelectedRosterSpatialActionV1(state, domain, parameters);
      const transition = applyOfficialSelectedRosterSpatialActionV1(state, instantiated.action);
      observations[kind] = { applied: true, action: instantiated.action, preview, event: transition.events[0],
        modelAfter: transition.state.pieces.find(piece => piece.id === actor.id).models[0], error: null };
    } catch (error) { observations[kind] = { applied: false, error: String(error.message || error) }; }
  }
  const result = { schema: "starcraft_tmg_logical_native_surface_move_actual_fixture_v1",
    stage: "logical_piece_surface_move", savedOverlayInput: overlayFile, groupId, actualRectangleCount: rows.length,
    sourceRows: rows, actorBefore: actor.models[0], endpoints, observations,
    inputUnmodified: actor.models[0].xInches === 26.8 && actor.activatedPhases.movement === false,
    diagnosticSize3NotOfficialOrUserApproval: true, notLegalDeploymentHistory: true,
    roomAdmitted: false, trainingTruth: false,
    passed: observations.inside.applied && !observations.baseOverEdge.applied && !observations.noAccessDescent.applied };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "logical-surface-move-fixture.json"), JSON.stringify(result, null, 2));
  return { ...result, sourceRows: undefined, observations: Object.fromEntries(Object.entries(observations)
    .map(([kind, row]) => [kind, { applied: row.applied, error: row.error, modelAfter: row.modelAfter }])) };
}
// Exercise the real author->compile->overlay seam, not the already-passed
// isolated Move fixture. A standable ordinary setup piece need not invent a
// ramp; that does not give a ground model permission to change elevation.
export async function verifyOfficialNativeSurfaceAuthorOverlayActualFixtureV1({ geometryFile, compiledGeometryFile, outputDirectory,
  surfaceTier = "high_ground" }) {
  assert(["mid_ground", "high_ground"].includes(surfaceTier), "ACTUAL_NATIVE_AUTHOR_SURFACE_TIER_INVALID");
  const surfaceSize = surfaceTier === "mid_ground" ? 2 : 3;
  const modelElevation = surfaceTier === "mid_ground" ? "mid" : "high";
  const source = JSON.parse(await readFile(geometryFile, "utf8"));
  const previous = JSON.parse(await readFile(compiledGeometryFile, "utf8"));
  const agreement = structuredClone(previous.terrainAuthoringAgreement);
  const definition = agreement.definitions.find(row => row.instanceId === "geyser-south");
  assert(definition, "ACTUAL_NATIVE_AUTHOR_SURFACE_INSTANCE_REQUIRED");
  definition.attributes = { ...definition.attributes, size: surfaceSize, terrainKind: "ordinary",
    heightTier: surfaceTier, standableHorizontalSurface: true };
  const { createOfficialPremadeMapAuthoringV1 } = await import(
    "../../packages/product-composition/official-premade-map-authoring-v1.mjs");
  const { compileOfficialSemanticRoomTerrainInputV1 } = await import(
    "../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs");
  let authored = null; let compiled = null; let error = null; let noAccessDescent = null; let surfaceMove = null;
  try {
    authored = createOfficialPremadeMapAuthoringV1({ sourceGeometry: source, terrainAgreement: agreement,
      artAssetPath: "/assets/client/battlefield/maps/standard-d6-1.png",
      review: { author: "diagnostic_native_surface_not_actual_setup_approval", authoredAt: "2026-10-06" } });
    compiled = compileOfficialSemanticRoomTerrainInputV1(authored.semanticTerrain);
    const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
    const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
      "../../packages/product-composition/official-standard-room-factory-v1.mjs");
    const { deriveOfficialModelSurfacePlacementV2 } = await import(
      "../../packages/rule-atoms/official-engagement-graph-v2.mjs");
    const { enumerateOfficialSelectedRosterSpatialActionsV1, instantiateOfficialSelectedRosterSpatialActionV1,
      previewOfficialSelectedRosterSpatialActionV1, applyOfficialSelectedRosterSpatialActionV1 } = await import(
      "../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs");
    const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
      path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
    const authority = createOfficialStandardRoomInitialStateAuthorityV1({ dataset: fixture.dataset,
      snapshot: fixture.snapshot, roomId: "native-surface-author-diagnostic-not-live-room" });
    const state = structuredClone(authority.state);
    state.board.terrain = compiled.overlay.rows; state.board.specialTerrainAgreement = compiled.overlay.agreement;
    state.board.accessPoints = [];
    state.officialCompetitiveMapRoomFreeze = { diagnosticOnly: true, roomAdmitted: false,
      overlayReceipt: compiled.overlay.receipt };
    state.phase = "movement"; state.round = 2; state.activeSideKey = "player1";
    state.phaseFirstActorByRound = { "2:movement": { round: 2, phase: "movement", chosenFirstActorSideKey: "player1" } };
    state.selectedRosterAbilityWindow = null;
    const actor = state.pieces.find(piece => piece.id === "player1-jim-raynor");
    actor.isOnField = true; actor.isInReserves = false;
    actor.activatedPhases = { movement: false, assault: false, combat: false };
    actor.xInches = 26.8; actor.yInches = 9.15;
    actor.models[0] = { ...actor.models[0], xInches: actor.xInches, yInches: actor.yInches,
      elevation: modelElevation, supportTerrainIds: [], isOnField: true, isDestroyed: false };
    actor.models[0].supportTerrainIds = [...deriveOfficialModelSurfacePlacementV2(state,
      { pieceId: actor.id, modelId: actor.models[0].id }).supportTerrainIds];
    const legal = enumerateOfficialSelectedRosterSpatialActionsV1(state, { sideKey: "player1", includeDisabled: true });
    const domain = legal.parameterDomains.find(row => row.pieceId === actor.id && row.actionType === "move");
    assert(domain, "ACTUAL_NATIVE_AUTHOR_MOVE_DOMAIN_REQUIRED");
    if (surfaceTier === "mid_ground") {
      const endpoint = { xMilliInches: 27250, yMilliInches: 9150,
        elevation: modelElevation, supportTerrainIds: [] };
      const positionState = structuredClone(state);
      const positionModel = positionState.pieces.find(piece => piece.id === actor.id).models[0];
      positionModel.xInches = 27.25;
      endpoint.supportTerrainIds = [...deriveOfficialModelSurfacePlacementV2(positionState,
        { pieceId: actor.id, modelId: positionModel.id }).supportTerrainIds];
      const moveParameters = { leadingModelId: actor.models[0].id, path: [endpoint], placements: [] };
      const move = instantiateOfficialSelectedRosterSpatialActionV1(state, domain, moveParameters);
      const preview = previewOfficialSelectedRosterSpatialActionV1(state, domain, moveParameters);
      const applied = applyOfficialSelectedRosterSpatialActionV1(state, move.action);
      const modelAfter = applied.state.pieces.find(piece => piece.id === actor.id).models[0];
      surfaceMove = { applied: true, parameters: moveParameters, preview,
        event: applied.events[0], modelAfter,
        inputUnmodified: actor.models[0].xInches === 26.8 && actor.activatedPhases.movement === false };
    }
    const parameters = { leadingModelId: actor.models[0].id,
      path: [{ xMilliInches: 30000, yMilliInches: 9150, elevation: "ground", supportTerrainIds: [] }], placements: [] };
    try {
      instantiateOfficialSelectedRosterSpatialActionV1(state, domain, parameters);
      noAccessDescent = { refused: false };
    } catch (descentError) {
      noAccessDescent = { refused: true, error: String(descentError.message || descentError),
        correctAccessRefusal: String(descentError.message || descentError).startsWith("SELECTED_SPATIAL_ACCESS_POINT_REQUIRED:") };
    }
  } catch (cause) { error = String(cause.message || cause); }
  const surface = compiled?.geometry.regions.find(row => row.terrainGroupId === definition.terrainGroupId);
  const prior = previous.regions.find(row => row.terrainGroupId === definition.terrainGroupId);
  const surfaceRows = compiled?.overlay.rows.filter(row => row.terrainGroupId === definition.terrainGroupId) || [];
  const expectedRectangles = previous.regions.reduce((n, row) => n + row.footprintCells.length, 0);
  const result = { schema: "starcraft_tmg_native_surface_author_overlay_actual_fixture_v1",
    stage: "native_surface_author_overlay", sourceGeometryFile: geometryFile, priorCompiledGeometryFile: compiledGeometryFile,
    authored, error, surfaceTier, surfaceSize, surfaceMove, noAccessDescent,
    logicalGroupCount: compiled?.overlay.receipt.logicalTerrainGroupCount || 0,
    actualRectangleCount: compiled?.overlay.rows.length || 0, expectedRectangleCount: expectedRectangles,
    surfaceRectangleCount: surfaceRows.length,
    actualCellsUnchanged: Boolean(surface && JSON.stringify(surface.footprintCells) === JSON.stringify(prior.footprintCells)),
    surfaceAttributesRetained: surfaceRows.length > 0 && surfaceRows.every(row => row.size === surfaceSize
      && row.heightTier === surfaceTier && row.standableHorizontalSurface === true && row.elevationSurface === true),
    nativeBoundaryNotExpandedToGrid: Boolean(compiled && compiled.overlay.receipt.cellResolutionMilliInches === 1),
    rampNotInvented: Boolean(surface && surface.accessPoints.length === 0),
    diagnosticSize3NotOfficialOrUserApproval: surfaceSize === 3,
    diagnosticAttributesNotOfficialOrUserApproval: true, assetPublicationVerified: false,
    notLegalDeploymentHistory: true, roomAdmitted: false, trainingTruth: false,
    passed: !error && compiled?.overlay.rows.length === expectedRectangles
      && surfaceRows.length === prior.footprintCells.length && noAccessDescent?.correctAccessRefusal === true
      && (surfaceTier !== "mid_ground" || surfaceMove?.inputUnmodified === true
        && surfaceMove.modelAfter?.elevation === "mid" && surfaceMove.modelAfter?.xInches === 27.25) };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "native-surface-author-overlay-fixture.json"), JSON.stringify(result, null, 2));
  if (compiled) await writeFile(path.join(outputDirectory, "compiled-native-surface-overlay.json"), JSON.stringify(compiled, null, 2));
  return { ...result, authored: undefined };
}
// Concrete admission bug: the real product factory routes the official TMG
// seed through the unrelated classic RTS catalogue before its semantic freeze.
// Reuse the saved author input; do not re-run its already-passed source gates.
export async function verifyOfficialPremadeRoomFactoryAdmissionActualFixtureV1({ authoredFile, overlayFile, outputDirectory }) {
  const authored = JSON.parse(await readFile(authoredFile, "utf8"));
  const savedOverlay = JSON.parse(await readFile(overlayFile, "utf8"));
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  let authority = null; let error = null;
  try {
    authority = createOfficialStandardRoomInitialStateAuthorityV1({ dataset: fixture.dataset,
      snapshot: fixture.snapshot, roomId: "official-premade-factory-diagnostic-not-live-room",
      mapConfiguration: { seedId: authored.mapId, semanticTerrain: authored.semanticTerrain } });
  } catch (cause) { error = String(cause.message || cause); }
  const board = authority?.state.board;
  const result = { schema: "starcraft_tmg_official_premade_room_factory_actual_fixture_v1",
    stage: "official_seed_room_factory_admission", authoredInput: authoredFile, overlayInput: overlayFile,
    mapId: authored.mapId, error, bugReproduced: Boolean(error),
    factoryAuthorityProduced: Boolean(authority),
    mapSourceFamily: board?.battlefieldMapManifest.mapSourceFamily || null,
    boardSizeInches: board ? [board.widthInches, board.heightInches] : null,
    unitCount: authority?.state.pieces.length || 0,
    missionMarkerCount: board?.missionMarkers.length || 0,
    actualTerrainRowCount: board?.terrain.length || 0,
    expectedTerrainRowCount: savedOverlay.rows.length,
    logicalTerrainGroupsRetained: Boolean(board && savedOverlay.rows.every(row =>
      board.terrain.find(candidate => candidate.id === row.id)?.terrainGroupId === row.terrainGroupId)),
    nativeRowsAndSizesRetained: Boolean(board && savedOverlay.rows.every(row => {
      const actual = board.terrain.find(candidate => candidate.id === row.id);
      return actual && actual.size === row.size && JSON.stringify(actual.footprint) === JSON.stringify(row.footprint);
    })),
    inventedRtsPassages: board?.battlefieldMapManifest.passageSelectionCount ?? null,
    diagnosticTerrainAgreementNotUserOrOfficialApproval: true,
    assetPublicationVerified: false, liveRoomCreated: false, sqliteReplayOrWebVerified: false,
    trainingTruth: false };
  result.passed = !error && result.factoryAuthorityProduced
    && result.mapSourceFamily === "official_tmg_premade"
    && JSON.stringify(result.boardSizeInches) === "[54,36]" && result.unitCount === 15
    && result.missionMarkerCount === 5 && result.actualTerrainRowCount === result.expectedTerrainRowCount
    && result.logicalTerrainGroupsRetained && result.nativeRowsAndSizesRetained && result.inventedRtsPassages === 0;
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "official-premade-factory-fixture.json"), JSON.stringify(result, null, 2));
  if (authority) await writeFile(path.join(outputDirectory, "diagnostic-initial-state-authority.json"), JSON.stringify(authority, null, 2));
  return result;
}
// Same observed source-catalogue admission bug on the other official scale.
// The explicit all-Size2 agreement is diagnostic only, not user approval.
export async function verifyOfficialPremadeSkirmishRoomFactoryActualFixtureV1({ geometryFile, compiledGeometryFile, outputDirectory }) {
  const source = JSON.parse(await readFile(geometryFile, "utf8"));
  const savedCells = JSON.parse(await readFile(compiledGeometryFile, "utf8"));
  const { createOfficialPremadeMapAuthoringV1 } = await import(
    "../../packages/product-composition/official-premade-map-authoring-v1.mjs");
  const draft = createOfficialPremadeTerrainAgreementDraftV1({ geometry: source });
  const values = Object.fromEntries(source.proposals.map(row => [row.instanceId, {
    terrainGroupId: `diagnostic:${row.instanceId}`, attributes: { size: 2, terrainKind: "ordinary",
      heightTier: "ground_level", standableHorizontalSurface: false, blocksPlacement: true,
      openingsPolicy: "no_openings_agreed" } }]));
  const agreement = acceptOfficialPremadeTerrainAgreementV1(
    editOfficialPremadeTerrainAgreementDraftV1(draft, values), {
      accepted: true, reference: "diagnostic_fixture_not_user_or_official_approval" });
  const authored = createOfficialPremadeMapAuthoringV1({ sourceGeometry: source, terrainAgreement: agreement,
    artAssetPath: `/assets/client/battlefield/maps/${source.mapId}.png`,
    review: { author: "diagnostic_factory_admission_not_actual_setup_approval", authoredAt: "2026-10-06" } });
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { createOfficialSkirmish500RoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-skirmish-500-room-factory-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  let authority = null; let error = null;
  try {
    authority = createOfficialSkirmish500RoomInitialStateAuthorityV1({ dataset: fixture.dataset,
      snapshot: fixture.snapshot, roomId: "official-skirmish-factory-diagnostic-not-live-room",
      mapConfiguration: { seedId: source.mapId, semanticTerrain: authored.semanticTerrain } });
  } catch (cause) { error = String(cause.message || cause); }
  const board = authority?.state.board;
  const freeze = authority?.state.officialCompetitiveMapRoomFreeze;
  const canonicalFootprints = rows => rows.map(row => JSON.stringify([
    row.minXMilliInches, row.maxXMilliInches, row.minYMilliInches, row.maxYMilliInches])).sort();
  const expectedCells = savedCells.regions.flatMap(row => row.footprintCells);
  const expectedMarkers = authority?.state.officialDeploymentGeometryBinding.markerTargets;
  const result = { schema: "starcraft_tmg_official_premade_skirmish_factory_actual_fixture_v1",
    stage: "official_skirmish_room_factory_admission", sourceGeometryFile: geometryFile,
    compiledGeometryFile, mapId: source.mapId, error, bugReproduced: Boolean(error),
    factoryAuthorityProduced: Boolean(authority), mapSourceFamily: board?.battlefieldMapManifest.mapSourceFamily || null,
    boardSizeInches: board ? [board.widthInches, board.heightInches] : null,
    unitCount: authority?.state.pieces.length || 0,
    mineralSpentBySide: authority?.compositionEvidence.mineralSpentBySide || null,
    actualTerrainRowCount: board?.terrain.length || 0, expectedTerrainRowCount: expectedCells.length,
    logicalGroupCount: freeze?.overlayReceipt.logicalTerrainGroupCount || 0,
    nativeCellsPreserved: Boolean(board && JSON.stringify(canonicalFootprints(board.terrain.map(row => row.footprint)))
      === JSON.stringify(canonicalFootprints(expectedCells))),
    explicitSizesRetained: Boolean(board && board.terrain.every(row => row.size === 2)),
    missionMarkersRetained: Boolean(board && board.missionMarkers.length === expectedMarkers.length
      && expectedMarkers.every(row => board.missionMarkers.some(marker => marker.number === row.number
        && marker.xInches === row.coordinate.x && marker.yInches === row.coordinate.y))),
    missionMarkerCount: board?.missionMarkers.length || 0,
    inventedRtsPassages: board?.battlefieldMapManifest.passageSelectionCount ?? null,
    diagnosticTerrainAgreementNotUserOrOfficialApproval: true,
    liveRoomCreated: false, sqliteReplayOrWebVerified: false, trainingTruth: false };
  result.passed = !error && result.factoryAuthorityProduced
    && result.mapSourceFamily === "official_tmg_premade" && JSON.stringify(result.boardSizeInches) === "[36,36]"
    && result.unitCount === 5 && result.mineralSpentBySide.player1 === 500 && result.mineralSpentBySide.player2 === 500
    && result.actualTerrainRowCount === result.expectedTerrainRowCount && result.logicalGroupCount === source.proposals.length
    && result.nativeCellsPreserved && result.explicitSizesRetained && result.missionMarkersRetained && result.inventedRtsPassages === 0;
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "diagnostic-authored-semantic-input.json"), JSON.stringify(authored, null, 2));
  await writeFile(path.join(outputDirectory, "official-skirmish-factory-fixture.json"), JSON.stringify(result, null, 2));
  if (authority) await writeFile(path.join(outputDirectory, "diagnostic-initial-state-authority.json"), JSON.stringify(authority, null, 2));
  return result;
}
// Concrete service bug: Room factories know the official layouts but the real
// HTTP map port omits them. This stage exercises only discovery/preview; it
// neither repeats source/cell gates nor admits a diagnostic setup into a Room.
export async function verifyOfficialPremadeMapConfiguratorServiceActualFixtureV1({ geometryFile, compiledGeometryFile, outputDirectory }) {
  const source = JSON.parse(await readFile(geometryFile, "utf8"));
  const savedCells = JSON.parse(await readFile(compiledGeometryFile, "utf8"));
  const { createOfficialCompetitiveMapConfiguratorV1 } = await import(
    "../../packages/product-composition/official-competitive-map-configurator-v1.mjs");
  const { createStarcraftTmgLevel3HttpAdapter, STARCRAFT_TMG_LEVEL3_MAX_BODY_BYTES } = await import(
    "../../packages/http-adapter/handler-v1.mjs");
  const { createStarcraftTmgRoomRuntime } = await import("../../packages/room-runtime/in-memory-room-v1.mjs");
  const runtime = createStarcraftTmgRoomRuntime();
  const adapter = createStarcraftTmgLevel3HttpAdapter({ roomRuntime: runtime,
    mapConfigurationPort: createOfficialCompetitiveMapConfiguratorV1() });
  const before = await runtime.health();
  const trace = [];
  const request = async (method, endpoint, body = {}) => {
    const result = await adapter.handle({ method, pathname: `/starcraft-tmg-level3/api/v1/${endpoint}`, body });
    trace.push({ method, endpoint, status: result.status,
      error: result.response.result.message || result.response.result.reason || null });
    return result;
  };
  let error = null; let discovery = null; let pending = null; let partial = null; let complete = null;
  let rawBindingRejected = null; let bodyBytes = null; let nativeContoursRetained = false;
  let nativeCellsRetained = false; let explicitAttributesRetained = false;
  try {
    discovery = (await request("GET", "map-configurator")).response.result.catalogue;
    const official = discovery.maps.filter(row => row.mapSourceFamily === "official_tmg_premade");
    assert(official.length === 9 && discovery.counts.officialPremade === 9, "OFFICIAL_PREMADE_MAPS_MISSING_FROM_HTTP_CATALOGUE");
    assert(official.filter(row => row.engagementScale === "Standard").length === 6
      && official.filter(row => row.engagementScale === "Skirmish").length === 3
      && official.every(row => row.formalTaskRoomEligible === false), "OFFICIAL_SOURCE_SCALE_OR_ADMISSION_MISREPORTED");
    const initial = await request("POST", "map-configurator/preview", { seedId: source.mapId });
    assert(initial.status === 200, "OFFICIAL_SOURCE_PREVIEW_HTTP_REJECTED");
    pending = initial.response.result.preview;
    assert(pending.terrainAgreementDraft.status === "draft_pending_explicit_terrain_agreement"
      && pending.rulesTerrain.length === 0 && !pending.roomCertificationEligible,
    "UNKNOWN_TERRAIN_PROPERTIES_BECAME_GAMEPLAY_DEFAULTS");
    const edited = await request("POST", "map-configurator/preview", { seedId: source.mapId,
      terrainSetup: { valuesByInstance: { [source.proposals[0].instanceId]: { attributes: { size: 2 } } } } });
    assert(edited.status === 200, "PARTIAL_TERRAIN_SETUP_PREVIEW_REJECTED");
    partial = edited.response.result.preview;
    assert(partial.terrainAgreementDraft.entries[0].attributes.size === 2 && partial.rulesTerrain.length === 0,
      "PARTIAL_TERRAIN_EDIT_IGNORED_OR_ADMITTED");
    const grassId = source.proposals.find(row => /shrubs/.test(row.instanceId)).instanceId;
    const valuesByInstance = Object.fromEntries(source.proposals.map(row => [row.instanceId, {
      terrainGroupId: `diagnostic:${row.instanceId}`, attributes: { size: row.instanceId === grassId ? 3 : 2,
        terrainKind: row.instanceId === grassId ? "grass" : "ordinary", heightTier: "ground_level",
        standableHorizontalSurface: false, blocksPlacement: row.instanceId !== grassId,
        openingsPolicy: "no_openings_agreed" } }]));
    const body = { seedId: source.mapId, terrainSetup: { valuesByInstance } };
    bodyBytes = Buffer.byteLength(JSON.stringify(body));
    assert(bodyBytes < STARCRAFT_TMG_LEVEL3_MAX_BODY_BYTES, "SETUP_REQUEST_REQUIRES_OVERSIZED_NATIVE_BINDING");
    const compiled = await request("POST", "map-configurator/preview", body);
    assert(compiled.status === 200, "COMPLETE_TERRAIN_SETUP_PREVIEW_REJECTED");
    complete = compiled.response.result.preview;
    nativeContoursRetained = source.proposals.every(original => {
      const actual = complete.sourceOutlines.find(row => row.instanceId === original.instanceId);
      return actual && JSON.stringify(actual.sourcePixelGeometry) === JSON.stringify(original.sourcePixelGeometry);
    });
    const canonical = cells => cells.map(row => JSON.stringify([row.minXMilliInches, row.maxXMilliInches,
      row.minYMilliInches, row.maxYMilliInches])).sort();
    nativeCellsRetained = JSON.stringify(canonical(complete.rulesTerrain.map(row => row.footprintMilliInches)))
      === JSON.stringify(canonical(savedCells.regions.flatMap(row => row.footprintCells)));
    explicitAttributesRetained = complete.rulesTerrain.every(row => row.size === (row.instanceId === grassId ? 3 : 2)
      && row.terrainKind === (row.instanceId === grassId ? "grass" : "ordinary")
      && row.blocksPlacement === (row.instanceId !== grassId));
    assert(nativeContoursRetained && nativeCellsRetained && explicitAttributesRetained, "HTTP_NATIVE_SOURCE_OR_EXPLICIT_PROFILE_DRIFT");
    assert(!complete.roomCertificationEligible && complete.rulesAuthorityGranted === false
      && complete.previewMayMutateRoom === false && complete.trainingTruth === false,
    "PREVIEW_PROMOTED_TO_ROOM_OR_TRAINING_TRUTH");
    rawBindingRejected = (await request("POST", "map-configurator/preview", {
      seedId: source.mapId, semanticTerrain: { binding: {} } })).status === 400;
    assert(rawBindingRejected, "CLIENT_CAN_REPLACE_PINNED_NATIVE_SOURCE");
  } catch (cause) { error = String(cause.message || cause); }
  const after = await runtime.health();
  const roomStoreUnchanged = JSON.stringify(before.store) === JSON.stringify(after.store);
  const result = { schema: "starcraft_tmg_official_premade_map_configurator_service_actual_fixture_v1",
    stage: "official_map_configurator_service", passed: !error && roomStoreUnchanged, error,
    bugReproduced: error === "OFFICIAL_PREMADE_MAPS_MISSING_FROM_HTTP_CATALOGUE", geometryFile, compiledGeometryFile,
    mapsRegistered: discovery?.counts || null, pendingDefinitions: pending?.terrainAgreementDraft.counts || null,
    partialDefinitions: partial?.terrainAgreementDraft.counts || null,
    actualCompiledRectangles: complete?.rulesTerrain.length || 0, bodyBytes, nativeContoursRetained,
    nativeCellsRetained, explicitAttributesRetained, rawBindingRejected, roomStoreUnchanged, trace,
    diagnosticAttributesNotActualSetupApproval: true, liveRoomCreated: false,
    sqliteReplayOrWebVerified: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "official-map-configurator-service-fixture.json"), JSON.stringify(result, null, 2));
  if (pending) await writeFile(path.join(outputDirectory, "official-map-pending-preview.json"), JSON.stringify(pending, null, 2));
  if (complete) await writeFile(path.join(outputDirectory, "official-map-explicit-profile-preview.json"), JSON.stringify(complete, null, 2));
  return result;
}
// Specific POST-rooms seam bug, independent of the already-green preview.
// Use the real frozen Standard factory, then stop BEFORE runtime.createRoom:
// diagnostic attributes must never be presented as actual map admission.
export async function verifyOfficialPremadeRoomSetupHttpActualFixtureV1({ geometryFile, compiledGeometryFile, outputDirectory }) {
  const source = JSON.parse(await readFile(geometryFile, "utf8"));
  const expectedCells = JSON.parse(await readFile(compiledGeometryFile, "utf8"));
  const { createOfficialCompetitiveMapConfiguratorV1 } = await import(
    "../../packages/product-composition/official-competitive-map-configurator-v1.mjs");
  const { createStarcraftTmgLevel3HttpAdapter } = await import("../../packages/http-adapter/handler-v1.mjs");
  const { createStarcraftTmgRoomRuntime } = await import("../../packages/room-runtime/in-memory-room-v1.mjs");
  const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  const runtime = createStarcraftTmgRoomRuntime();
  const before = await runtime.health();
  const preparedInputs = []; let authority = null;
  const stopBeforeRoom = "DIAGNOSTIC_FACTORY_PROBE_STOP_BEFORE_ROOM_ADMISSION";
  const adapter = createStarcraftTmgLevel3HttpAdapter({ roomRuntime: runtime,
    createRoomId: () => "official-native-setup-http-diagnostic-not-room",
    mapConfigurationPort: createOfficialCompetitiveMapConfiguratorV1(),
    initialStateFactory: async input => {
      preparedInputs.push(input.mapConfiguration);
      authority = createOfficialStandardRoomInitialStateAuthorityV1({ ...input,
        dataset: fixture.dataset, snapshot: fixture.snapshot });
      throw new Error(stopBeforeRoom);
    } });
  const valuesByInstance = Object.fromEntries(source.proposals.map(row => [row.instanceId, {
    terrainGroupId: `diagnostic:${row.instanceId}`, attributes: { size: 2, terrainKind: "ordinary",
      heightTier: "ground_level", standableHorizontalSurface: false, blocksPlacement: true,
      openingsPolicy: "no_openings_agreed" } }]));
  const requestBody = { title: "Diagnostic setup boundary probe, not an admitted Room",
    mapConfiguration: { seedId: source.mapId, terrainSetup: { valuesByInstance } } };
  const trace = [];
  const request = async body => {
    const result = await adapter.handle({ method: "POST", pathname: "/starcraft-tmg-level3/api/v1/rooms", body });
    trace.push({ status: result.status, error: result.response.result.message || result.response.result.reason || null });
    return result;
  };
  let error = null; let incompleteBlockedBeforeFactory = false; let clientSourceBlockedBeforeFactory = false;
  let nativeCellsRetained = false; let markersRetained = false;
  try {
    const first = await request(requestBody);
    assert(authority && first.status === 400 && first.response.result.message === stopBeforeRoom,
      `OFFICIAL_ROOM_HTTP_SETUP_NOT_COMPOSED:${first.response.result.message || first.response.result.reason}`);
    const prepared = preparedInputs[0];
    assert(prepared.semanticTerrain?.binding.seedId === source.mapId
      && prepared.semanticTerrain.binding.art.sha256 === source.sourceArt.sha256
      && prepared.terrainSetup === undefined, "CLIENT_SETUP_NOT_REPLACED_WITH_SERVER_NATIVE_AUTHOR_INPUT");
    const canonical = cells => cells.map(row => JSON.stringify([row.minXMilliInches, row.maxXMilliInches,
      row.minYMilliInches, row.maxYMilliInches])).sort();
    nativeCellsRetained = JSON.stringify(canonical(authority.state.board.terrain.map(row => row.footprint)))
      === JSON.stringify(canonical(expectedCells.regions.flatMap(row => row.footprintCells)));
    const targets = authority.state.officialDeploymentGeometryBinding.markerTargets;
    markersRetained = authority.state.board.missionMarkers.length === targets.length && targets.every(row =>
      authority.state.board.missionMarkers.some(marker => marker.number === row.number
        && marker.xInches === row.coordinate.x && marker.yInches === row.coordinate.y));
    assert(nativeCellsRetained && markersRetained && authority.state.board.widthInches === 54
      && authority.state.board.heightInches === 36 && authority.state.pieces.length === 15
      && authority.compositionEvidence.mineralSpentBySide.player1 === 2000
      && authority.compositionEvidence.mineralSpentBySide.player2 === 2000,
    "HTTP_SETUP_FACTORY_MAP_TASK_ROSTER_DRIFT");
    const calls = preparedInputs.length;
    const partial = await request({ mapConfiguration: { seedId: source.mapId,
      terrainSetup: { valuesByInstance: { [source.proposals[0].instanceId]: valuesByInstance[source.proposals[0].instanceId] } } } });
    incompleteBlockedBeforeFactory = partial.status === 400 && preparedInputs.length === calls
      && partial.response.result.message.startsWith("PREMADE_CONFIGURATOR_COMPLETE_SETUP_REQUIRED");
    const replaced = await request({ mapConfiguration: { ...requestBody.mapConfiguration,
      semanticTerrain: { binding: { seedId: source.mapId } } } });
    clientSourceBlockedBeforeFactory = replaced.status === 400 && preparedInputs.length === calls
      && replaced.response.result.message.startsWith("PREMADE_CONFIGURATOR_CLIENT_SOURCE_REPLACEMENT_REJECTED");
    assert(incompleteBlockedBeforeFactory && clientSourceBlockedBeforeFactory,
      "INCOMPLETE_OR_CLIENT_REPLACED_SOURCE_REACHED_ROOM_FACTORY");
  } catch (cause) { error = String(cause.message || cause); }
  const after = await runtime.health();
  const roomStoreUnchanged = JSON.stringify(before.store) === JSON.stringify(after.store);
  const result = { schema: "starcraft_tmg_official_premade_room_setup_http_actual_fixture_v1",
    stage: "official_room_setup_http", passed: !error && roomStoreUnchanged, error,
    bugReproduced: Boolean(error?.startsWith("OFFICIAL_ROOM_HTTP_SETUP_NOT_COMPOSED:")), trace,
    sourceGeometryFile: geometryFile, compiledGeometryFile, actualFactoryCalls: preparedInputs.length,
    factoryAuthorityProduced: Boolean(authority), nativeCellsRetained, markersRetained,
    incompleteBlockedBeforeFactory, clientSourceBlockedBeforeFactory, roomStoreUnchanged,
    boardSizeInches: authority ? [authority.state.board.widthInches, authority.state.board.heightInches] : null,
    units: authority?.state.pieces.length || 0, minerals: authority?.compositionEvidence.mineralSpentBySide || null,
    actualTerrainRectangles: authority?.state.board.terrain.length || 0,
    setupRequestBytes: Buffer.byteLength(JSON.stringify(requestBody)),
    diagnosticAttributesNotActualSetupApproval: true, stoppedBeforeRuntimeCreateRoom: true,
    liveRoomCreated: false, sqliteReplayOrWebVerified: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "official-room-setup-http-fixture.json"), JSON.stringify(result, null, 2));
  if (authority) await writeFile(path.join(outputDirectory, "diagnostic-factory-authority-before-room-admission.json"), JSON.stringify(authority, null, 2));
  return result;
}
export async function verifyOfficialProductHostCreationActualFixtureV1({ outputDirectory }) {
  // Frozen source/Skill receipts live in the project tree; execute the current
  // worktree code without copying or regenerating those unrelated artifacts.
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
  const { createTicket20HumanAgentDemoFixtureV1 } = await import("./ticket20-human-agent-demo-fixture-v1.mjs");
  const { createStarcraftTmgLevel3HttpAdapter } = await import("../../packages/http-adapter/handler-v1.mjs");
  const { createStarcraftTmgRefereeCrypto } = await import("../../packages/authoritative-engine/referee-crypto-v1.mjs");
  const { OFFICIAL_PREMADE_NATIVE_SOURCE_CANDIDATES_V1: candidates } = await import(
    "../../content/official-premade-native-source-candidates-v1.mjs");
  const { createOfficialCompetitiveMapConfiguratorV1 } = await import(
    "../../packages/product-composition/official-competitive-map-configurator-v1.mjs");
  const refereeCrypto = createStarcraftTmgRefereeCrypto();
  const fixture = await createTicket20HumanAgentDemoFixtureV1({ root,
    roomId: "diagnostic-product-host-original", roomProfile: "standard_2000_live",
    attachBot: false, autoDrive: false, refereeCrypto });
  const store = fixture.roomRuntime.roomStore;
  const originalBefore = await store.loadRoom(fixture.roomId);
  const setup = fixture.productRoomSetup;
  let sequence = 0;
  const adapter = createStarcraftTmgLevel3HttpAdapter({
    roomRuntime: setup?.roomRuntime || fixture.roomRuntime,
    roomSetupPort: setup,
    initialStateFactory: setup?.initialStateFactory,
    mapConfigurationPort: createOfficialCompetitiveMapConfiguratorV1(),
    createRoomId: () => `diagnostic-product-host-new-${++sequence}` });
  const trace = []; const rooms = []; let error = null; let restoredChecks = [];
  const request = async (method, endpoint, body, credential) => {
    const response = await adapter.handle({ method,
      pathname: `/starcraft-tmg-level3/api/v1/${endpoint}`, body,
      ...(credential ? { headers: { authorization: `Bearer ${credential.seatToken}` } } : {}) });
    trace.push({ method, endpoint, status: response.status,
      reason: response.response.result.reason || null, message: response.response.result.message || null });
    return response.response.result;
  };
  const definitionsFor = seedId => Object.fromEntries(candidates.maps
    .find(row => row.sourceGeometry.mapId === seedId).sourceGeometry.proposals.map(row => [row.instanceId, {
      terrainGroupId: `diagnostic:${row.instanceId}`, attributes: { size: 2, terrainKind: "ordinary",
        heightTier: "ground_level", standableHorizontalSurface: false, blocksPlacement: true,
        openingsPolicy: "no_openings_agreed" } }]));
  const cases = [
    { setupId: "official-standard-2000-hold-gauntlet-v1", scenarioRef: "standard-hold-gauntlet-v1",
      rosterRefs: { player1: "standard-2000-terran-v1", player2: "standard-2000-kerrigan-v1" },
      seedId: "standard-d6-1", scale: "Standard", width: 54, units: 15, markers: 5, budget: 2000 },
    { setupId: "official-skirmish-500-hold-char-plains-v1", scenarioRef: "skirmish-hold-char-plains-v1",
      rosterRefs: { player1: "skirmish-500-terran-v1", player2: "skirmish-500-kerrigan-v1" },
      seedId: "skirmish-d3-1", scale: "Skirmish", width: 36, units: 5, markers: 3, budget: 500 },
  ];
  try {
    for (const row of cases) {
      const created = await request("POST", "rooms", { setupId: row.setupId, scenarioRef: row.scenarioRef,
        rosterRefs: row.rosterRefs, surfaceMode: "classic", title: "Diagnostic host wiring, not official map approval",
        mapConfiguration: { seedId: row.seedId, terrainSetup: { valuesByInstance: definitionsFor(row.seedId) } } });
      assert(created.ok && created.credential?.seatToken,
        `PRODUCT_HOST_ROOM_CREATION_UNAVAILABLE:${created.reason || "credential_missing"}`);
      const aggregate = await store.loadRoom(created.roomId);
      const state = aggregate.envelope.state;
      assert(state.engagementScale === row.scale && state.board.widthInches === row.width
        && state.board.heightInches === 36 && state.pieces.length === row.units
        && state.board.missionMarkers.length === row.markers
        && ["player1", "player2"].every(side => state.armyResourceBudgetsBySide[side].mineralSpent === row.budget),
      "PRODUCT_HOST_MAP_SCALE_ROSTER_TASK_DRIFT");
      const legal = await request("POST", `rooms/${created.roomId}/legal-space`, {}, created.credential);
      assert(legal.ok && legal.legalSpace.finiteActions.length > 0,
        `PRODUCT_HOST_ROOM_OWN_RULES_UNAVAILABLE:${legal.reason || "no_initial_actions"}`);
      const selected = legal.legalSpace.finiteActions[0];
      const previewResult = await request("POST", `rooms/${created.roomId}/preview`,
        { candidateId: selected.actionKey }, created.credential);
      assert(previewResult.ok, `PRODUCT_HOST_OWN_RULES_PREVIEW_FAILED:${previewResult.reason}`);
      const preview = previewResult.preview;
      const confirmation = await request("POST", `rooms/${created.roomId}/confirm`, {
        previewId: preview.previewId, previewToken: preview.previewToken,
        previewContentHash: preview.previewSeal.contentHash }, created.credential);
      assert(confirmation.ok, `PRODUCT_HOST_CONFIRM_FAILED:${confirmation.reason}`);
      const control = await request("POST", `rooms/${created.roomId}/control-lease`,
        { sessionId: "diagnostic-product-host-session" }, created.credential);
      assert(control.ok, `PRODUCT_HOST_CONTROL_FAILED:${control.reason}`);
      const applied = await request("POST", `rooms/${created.roomId}/apply`, {
        previewId: preview.previewId, confirmationId: confirmation.confirmation.confirmationId,
        leaseId: control.controlLease.leaseId, leaseFence: control.controlLease.leaseFence,
        expectedStateRevision: 0, idempotencyKey: `diagnostic-initial-action-${row.scale}` }, created.credential);
      assert(applied.ok, `PRODUCT_HOST_OWN_RULES_APPLY_FAILED:${applied.reason}`);
      const afterAction = await store.loadRoom(created.roomId);
      assert(afterAction.stateRevision === 1 && afterAction.envelope.stateHash !== aggregate.envelope.stateHash,
        "PRODUCT_HOST_APPLY_DID_NOT_ADVANCE_OWN_ROOM");
      rooms.push({ roomId: created.roomId, credential: created.credential, scale: row.scale,
        rulesRuntimeHash: aggregate.envelope.matchBinding.rulesRuntimeBinding.runtimeHash,
        initialStateHash: aggregate.envelope.stateHash, stateHash: afterAction.envelope.stateHash,
        stateRevision: afterAction.stateRevision, appliedAction: selected.action.actionType,
        terrainRectangles: state.board.terrain.length });
    }
    assert(rooms[0].rulesRuntimeHash !== rooms[1].rulesRuntimeHash, "PRODUCT_HOST_CROSS_SCALE_RUNTIME_REUSED");
    const catalogue = await request("GET", "room-setups");
    assert(catalogue.ok && catalogue.catalogue.profiles.length === 2
      && catalogue.catalogue.profilesAreCurrentFactoryBudgetsNotScaleLimits === true,
    "PRODUCT_HOST_EXPLICIT_SETUP_CATALOGUE_UNAVAILABLE");
    for (const invalid of [
      { ...cases[0], rosterRefs: { ...cases[0].rosterRefs, player2: "unknown-roster" } },
      { ...cases[0], scenarioRef: "unknown-scenario" },
      { ...cases[0], seedId: cases[1].seedId },
    ]) {
      const result = await request("POST", "rooms", { setupId: invalid.setupId,
        rosterRefs: invalid.rosterRefs, scenarioRef: invalid.scenarioRef,
        mapConfiguration: { seedId: invalid.seedId,
          terrainSetup: { valuesByInstance: definitionsFor(invalid.seedId) } } });
      assert(!result.ok && /PRODUCT_ROOM_(ROSTER_REF_UNKNOWN|SCENARIO_REF_UNKNOWN|MAP_SCALE_MISMATCH)/.test(result.message),
        "PRODUCT_HOST_INVALID_REFERENCE_OR_SCALE_FELL_BACK");
    }
    const { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } = await import(
      "./official-development-tranche-source-lock-fixture-v1.mjs");
    const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root });
    const { createOfficialProductRoomSetupPortV1 } = await import(
      "../../packages/product-composition/official-product-room-setup-port-v1.mjs");
    const restored = createOfficialProductRoomSetupPortV1({ ...source, refereeCrypto,
      existingRoomId: fixture.roomId, existingRoomRuntime: fixture.roomRuntime });
    for (const room of rooms) {
      const legal = await restored.roomRuntime.legalSpace({ roomId: room.roomId, seatToken: room.credential.seatToken });
      const replay = await restored.roomRuntime.replayRoom({ roomId: room.roomId, seatToken: room.credential.seatToken });
      assert(legal.ok && replay.ok && replay.matchesCurrent && replay.replay.appliedCount === 1
        && replay.replay.envelope.stateHash === room.stateHash,
        `PRODUCT_HOST_SAVED_INITIAL_STATE_RESTORE_FAILED:${legal.reason || replay.reason || "state_drift"}`);
      restoredChecks.push({ roomId: room.roomId, legalSpaceAvailable: true, oneActionReplayMatches: true });
    }
  } catch (cause) { error = String(cause.message || cause); }
  const originalUnchanged = JSON.stringify(originalBefore) === JSON.stringify(await store.loadRoom(fixture.roomId));
  const result = { schema: "starcraft_tmg_official_product_host_creation_actual_fixture_v1",
    stage: "official_product_host_creation", passed: !error && originalUnchanged, error,
    bugReproduced: error === "PRODUCT_HOST_ROOM_CREATION_UNAVAILABLE:INITIAL_STATE_FACTORY_UNAVAILABLE",
    trace, rooms: rooms.map(({ credential, ...safe }) => safe), restoredChecks, originalUnchanged,
    diagnosticAttributesNotActualSetupApproval: true, diagnosticMemoryRoomsOnly: true,
    sqliteReplayOrWebVerified: false, agentDecisionOrProviderCalled: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "official-product-host-creation-fixture.json"), JSON.stringify(result, null, 2));
  return result;
}
export async function verifyOfficialClientRoomCreationActualFixtureV1({ outputDirectory, engagementScale = "Skirmish" }) {
  assert(["Skirmish", "Standard"].includes(engagementScale), "CLIENT_FIXTURE_SCALE_UNKNOWN");
  const standard = engagementScale === "Standard";
  const seedId = standard ? "standard-d6-1" : "skirmish-d3-1";
  const codeRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const evidenceRoot = path.resolve(codeRoot, "../..");
  const { createTicket20HumanAgentDemoFixtureV1 } = await import("./ticket20-human-agent-demo-fixture-v1.mjs");
  const { createStarcraftTmgLevel3HttpAdapter } = await import("../../packages/http-adapter/handler-v1.mjs");
  const { createOfficialCompetitiveMapConfiguratorV1 } = await import("../../packages/product-composition/official-competitive-map-configurator-v1.mjs");
  const { OFFICIAL_PREMADE_NATIVE_SOURCE_CANDIDATES_V1: candidates } = await import("../../content/official-premade-native-source-candidates-v1.mjs");
  const { createStarcraftTmgClientDomain } = await import("../../packages/client-domain/client-domain-v1.mjs");
  const { createHttpStarcraftTmgAuthoritativeTransportAdapter } = await import("../../packages/client-domain/authoritative-transport-adapters-v1.mjs");
  const { createInMemoryStarcraftTmgLifecycleAdapter } = await import("../../packages/client-domain/lifecycle-adapters-v1.mjs");
  const { createAsyncStorageStarcraftTmgProjectionStoreAdapter } = await import("../../packages/client-domain/projection-store-adapters-v1.mjs");
  const fixture = await createTicket20HumanAgentDemoFixtureV1({ root: codeRoot, evidenceRoot,
    roomId: "diagnostic-client-create-original", roomProfile: "standard_2000_live", attachBot: false, autoDrive: false });
  const originalBefore = JSON.stringify(await fixture.roomRuntime.roomStore.loadRoom(fixture.roomId));
  const adapter = createStarcraftTmgLevel3HttpAdapter({ roomSetupPort: fixture.productRoomSetup,
    mapConfigurationPort: createOfficialCompetitiveMapConfiguratorV1(), createRoomId: () => "diagnostic-client-create-new" });
  const trace = []; const secrets = []; const views = []; const backingMap = new Map();
  const lifecycle = createInMemoryStarcraftTmgLifecycleAdapter();
  const transport = createHttpStarcraftTmgAuthoritativeTransportAdapter({ baseUrl: "http://127.0.0.1",
    fetchImpl: async (url, init) => {
      const pathname = new URL(url).pathname;
      const response = await adapter.handle({ method: init.method, pathname, headers: init.headers,
        body: init.body ? JSON.parse(init.body) : {} });
      if (response.response.result.credential?.seatToken) secrets.push(response.response.result.credential.seatToken);
      const text = JSON.stringify(response.response);
      trace.push({ method: init.method, pathname, status: response.status,
        responseBytes: Buffer.byteLength(text),
        hasAuthorization: Boolean(init.headers.authorization) });
      return new Response(text, { status: response.status });
    } });
  const client = createStarcraftTmgClientDomain({ transport, lifecycle,
    projectionStore: createAsyncStorageStarcraftTmgProjectionStoreAdapter({ asyncStorage: {
      async getItem(key) { return backingMap.get(key) ?? null; },
      async setItem(key, value) { backingMap.set(key, value); },
      async removeItem(key) { backingMap.delete(key); },
    } }) });
  client.subscribe(view => views.push(view));
  const valuesByInstance = Object.fromEntries(candidates.maps.find(row => row.sourceGeometry.mapId === seedId)
    .sourceGeometry.proposals.map(row => [row.instanceId, { terrainGroupId: `diagnostic:${row.instanceId}`,
      attributes: { size: 2, terrainKind: "ordinary", heightTier: "ground_level", standableHorizontalSurface: false,
        blocksPlacement: true, openingsPolicy: "no_openings_agreed" } }]));
  const intent = { type: "create_room", setupId: standard ? "official-standard-2000-hold-gauntlet-v1" : "official-skirmish-500-hold-char-plains-v1",
    scenarioRef: standard ? "standard-hold-gauntlet-v1" : "skirmish-hold-char-plains-v1",
    rosterRefs: standard ? { player1: "standard-2000-terran-v1", player2: "standard-2000-kerrigan-v1" }
      : { player1: "skirmish-500-terran-v1", player2: "skirmish-500-kerrigan-v1" },
    mapConfiguration: { seedId, terrainSetup: { valuesByInstance } }, surface: "expo_web", locale: "zh" };
  let error = null; let created = null; let legal = null;
  try {
    created = await client.dispatch(intent);
    assert(created.ok, `CLIENT_OFFICIAL_ROOM_CREATION_UNAVAILABLE:${created.rejection?.code || "unknown"}`);
    assert(created.roomId === "diagnostic-client-create-new" && client.read().locator.roomId === created.roomId,
      "CLIENT_CREATED_ROOM_NOT_BOUND");
    legal = await client.dispatch({ type: "load_legal_space" });
    assert(legal.ok && client.read().legalSpace.finiteActions.length > 0, "CLIENT_NEW_ROOM_HOST_AUTHORITY_UNAVAILABLE");
    assert(backingMap.size > 0 && client.read().recovery.cacheStatus === "verified_write",
      "CLIENT_NATIVE_MAP_PROJECTION_NOT_CACHED");
    const publicValues = JSON.stringify([created, legal, client.read(), views, [...backingMap.values()]]);
    assert(secrets.length === 1 && !secrets.some(secret => publicValues.includes(secret))
      && !Object.hasOwn(created, "credential"), "CLIENT_CREATION_CREDENTIAL_LEAKED");
    assert(trace.filter(row => row.method === "POST" && row.pathname.endsWith("/rooms")).length === 1
      && trace[0].hasAuthorization === false, "CLIENT_CREATION_DUPLICATED_OR_OLD_SEAT_SENT");
    const rejected = await client.dispatch({ ...intent, state: {} });
    assert(!rejected.ok && rejected.rejection.code === "CLIENT_AUTHORITY_FIELD_REJECTED", "CLIENT_CREATE_ACCEPTED_STATE");
  } catch (cause) { error = String(cause.message || cause); }
  const originalUnchanged = originalBefore === JSON.stringify(await fixture.roomRuntime.roomStore.loadRoom(fixture.roomId));
  const result = { schema: "starcraft_tmg_official_client_room_creation_actual_fixture_v1",
    stage: "official_client_room_creation", engagementScale, seedId, passed: !error && originalUnchanged, error,
    bugReproduced: error === "CLIENT_OFFICIAL_ROOM_CREATION_UNAVAILABLE:CLIENT_INTENT_UNSUPPORTED"
      || error === "CLIENT_OFFICIAL_ROOM_CREATION_UNAVAILABLE:TRANSPORT_RESPONSE_TOO_LARGE",
    projectionCacheBytes: [...backingMap.values()].map(value => Buffer.byteLength(value)),
    trace, boundRoomId: client.read().locator?.roomId || null, originalUnchanged,
    privateCredentialInMemoryOnly: !error, diagnosticAttributesNotActualSetupApproval: true,
    actualWebOrSQLiteVerified: false, agentDecisionOrProviderCalled: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "official-client-room-creation-fixture.json"), JSON.stringify(result, null, 2));
  return result;
}

// Specific latency reproduction: one native-map Preview normalizes the same
// immutable pre-state three times. Restore the saved diagnostic Room; never
// create/replay a Room or apply the proposed deployment in this probe.
export async function verifyOfficialNativePreviewNormalizationActualFixtureV1({ outputDirectory, savedRoomDirectory, baselineResultFile = null }) {
  const codeRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const evidenceRoot = path.resolve(codeRoot, "../..");
  const { Session } = await import("node:inspector");
  const { createSqliteStarcraftTmgRoomStore } = await import("../../packages/room-store/sqlite-room-store-v1.mjs");
  const { createStarcraftTmgPrivatePayloadCodec } = await import("../../packages/room-store/room-store-v1.mjs");
  const { createStarcraftTmgRefereeCrypto } = await import("../../packages/authoritative-engine/referee-crypto-v1.mjs");
  const { createStarcraftTmgAuthoritativeEngine } = await import("../../packages/authoritative-engine/transition-v1.mjs");
  const { createStarcraftTmgRoomRuntime } = await import("../../packages/room-runtime/in-memory-room-v1.mjs");
  const { createOfficialCurrentProductMatchRuntimeV1 } = await import("../../packages/product-composition/official-current-product-match-runtime-v1.mjs");
  const { createOfficialProductRoomSetupPortV1 } = await import("../../packages/product-composition/official-product-room-setup-port-v1.mjs");
  const { createStarcraftTmgLevel3HttpAdapter } = await import("../../packages/http-adapter/handler-v1.mjs");
  const { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } = await import("./official-development-tranche-source-lock-fixture-v1.mjs");
  const { createStarcraftTmgClientDomain } = await import("../../packages/client-domain/client-domain-v1.mjs");
  const { createHttpStarcraftTmgAuthoritativeTransportAdapter } = await import("../../packages/client-domain/authoritative-transport-adapters-v1.mjs");
  const { createInMemoryStarcraftTmgProjectionStoreAdapter } = await import("../../packages/client-domain/projection-store-adapters-v1.mjs");
  const { createInMemoryStarcraftTmgLifecycleAdapter } = await import("../../packages/client-domain/lifecycle-adapters-v1.mjs");
  const privateState = JSON.parse(await readFile(path.join(savedRoomDirectory, "worker-private.json"), "utf8"));
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: evidenceRoot });
  const store = createSqliteStarcraftTmgRoomStore({ filename: path.join(savedRoomDirectory, "room.sqlite"),
    privatePayloadCodec: createStarcraftTmgPrivatePayloadCodec({ key: privateState.encryptionKey, trustLevel: "development_persistent" }) });
  const roomId = "diagnostic-native-standard-sqlite";
  const before = await store.loadRoom(roomId);
  const replayBundle = await store.loadReplayBundle(roomId);
  assert(before?.stateRevision === 6 && replayBundle?.initialEnvelope, "NATIVE_NORMALIZATION_SAVED_REVISION_REQUIRED");
  const crypto = createStarcraftTmgRefereeCrypto({ ...privateState, trustLevel: "development_persistent" });
  const fallback = createStarcraftTmgRoomRuntime({ roomStore: store,
    authorityEngine: createStarcraftTmgAuthoritativeEngine({ refereeCrypto: crypto,
      rulesRuntime: createOfficialCurrentProductMatchRuntimeV1({ dataset: source.dataset, state: replayBundle.initialEnvelope.state }) }) });
  const setup = createOfficialProductRoomSetupPortV1({ ...source, refereeCrypto: crypto,
    existingRoomRuntime: fallback, existingRoomId: "unused-normalization-fallback" });
  const adapter = createStarcraftTmgLevel3HttpAdapter({ roomSetupPort: setup });
  const trace = [];
  const transport = createHttpStarcraftTmgAuthoritativeTransportAdapter({ baseUrl: "http://127.0.0.1",
    fetchImpl: async (url, init) => {
      const pathname = new URL(url).pathname; const started = Date.now();
      const response = await adapter.handle({ method: init.method, pathname, headers: init.headers,
        body: init.body ? JSON.parse(init.body) : {} });
      const text = JSON.stringify(response.response);
      trace.push({ method: init.method, pathname, status: response.status, milliseconds: Date.now() - started,
        responseBytes: Buffer.byteLength(text), reason: response.response.result.reason || null });
      return new Response(text, { status: response.status });
    } });
  const client = createStarcraftTmgClientDomain({ transport, projectionStore: createInMemoryStarcraftTmgProjectionStoreAdapter(),
    lifecycle: createInMemoryStarcraftTmgLifecycleAdapter() });
  const session = new Session(); session.connect();
  const inspectorCall = (method, params = {}) => new Promise((resolve, reject) =>
    session.post(method, params, (error, result) => error ? reject(error) : resolve(result)));
  let error = null; let preview = null; let normalizationCalls = null; let previewMilliseconds = null;
  try {
    const bound = await client.bootstrap({ route: { roomId }, principal: { seatToken: privateState.credentials.player1 }, surface: "expo_web", locale: "zh" });
    assert(bound.ok, `NATIVE_NORMALIZATION_RESTORE_FAILED:${bound.rejection?.code}`);
    const legal = await client.dispatch({ type: "load_legal_space" });
    assert(legal.ok, "NATIVE_NORMALIZATION_LEGAL_SPACE_UNAVAILABLE");
    const domain = client.read().legalSpace.parameterDomains.find(row => row.pieceId === "player1-goliath-2" && row.actionType === "deploy");
    assert(domain, "NATIVE_NORMALIZATION_DOMAIN_UNAVAILABLE");
    await inspectorCall("Profiler.enable");
    await inspectorCall("Profiler.startPreciseCoverage", { callCount: true, detailed: false });
    const started = Date.now();
    preview = await client.dispatch({ type: "preview_parameterized", domainId: domain.domainId,
      parameters: { leadingModelId: "player1-goliath-2-model-1", entrySegmentId: "red-entry-1",
        entryAlongEdgeMilliInches: 34000, path: [{ xMilliInches: 34000, yMilliInches: 33000 }], placements: [] } });
    previewMilliseconds = Date.now() - started;
    const coverage = await inspectorCall("Profiler.takePreciseCoverage");
    await inspectorCall("Profiler.stopPreciseCoverage");
    const module = coverage.result.find(row => row.url.endsWith("/packages/authoritative-engine/transition-v1.mjs"));
    normalizationCalls = module?.functions.find(row => row.functionName === "normalizeAuthorityState")?.ranges?.[0]?.count ?? null;
    assert(preview.ok, `NATIVE_NORMALIZATION_PREVIEW_FAILED:${preview.rejection?.code}`);
    // One first pre-state validation plus the necessary new post-state
    // normalization. Repeated immutable pre-state work is the concrete bug.
    assert(Number.isInteger(normalizationCalls) && normalizationCalls <= 2,
      `NATIVE_PREVIEW_REPEATS_PRESTATE_NORMALIZATION:${normalizationCalls}`);
    if (baselineResultFile) {
      const baseline = JSON.parse(await readFile(baselineResultFile, "utf8"));
      assert(JSON.stringify(preview.view.pendingPreview.core) === JSON.stringify(baseline.pendingPreview.core),
        "NATIVE_PREVIEW_CANONICAL_CORE_CHANGED");
    }
  } catch (cause) { error = String(cause.message || cause); }
  finally { session.disconnect(); }
  const after = await store.loadRoom(roomId); store.close();
  const unchangedState = after?.stateRevision === before.stateRevision && after?.envelope.stateHash === before.envelope.stateHash;
  const result = { schema: "starcraft_tmg_native_preview_normalization_actual_fixture_v1",
    stage: "native_preview_normalization", passed: !error && unchangedState, error,
    bugReproduced: String(error || "").startsWith("NATIVE_PREVIEW_REPEATS_PRESTATE_NORMALIZATION:"),
    normalizationCalls, previewMilliseconds, expectedMaximumNormalizationCalls: 2,
    unchangedState, beforeStateRevision: before.stateRevision, afterStateRevision: after?.stateRevision,
    beforeStateHash: before.envelope.stateHash, afterStateHash: after?.envelope.stateHash,
    pendingPreview: preview?.view?.pendingPreview || null, baselineResultFile,
    canonicalCoreCompared: Boolean(baselineResultFile) && !error,
    trace, roomCreated: false, actionApplied: false,
    diagnosticAttributesNotActualSetupApproval: true, actualWebVerified: false,
    agentDecisionOrProviderCalled: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "native-preview-normalization-fixture.json"), JSON.stringify(result, null, 2));
  return result;
}

export async function verifyOfficialHostEvidenceRootActualFixtureV1({ outputDirectory }) {
  const codeRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const evidenceRoot = path.resolve(codeRoot, "../..");
  const { createTicket20HumanAgentDemoFixtureV1 } = await import("./ticket20-human-agent-demo-fixture-v1.mjs");
  let error = null;
  let coverage = null;
  try {
    const fixture = await createTicket20HumanAgentDemoFixtureV1({ root: codeRoot, evidenceRoot,
      roomId: "diagnostic-host-evidence-root", roomProfile: "standard_2000_live",
      attachBot: false, autoDrive: false });
    coverage = fixture.coverage;
    assert(fixture.createdRoom.ok && fixture.productRoomSetup.readCatalogue().profiles.length === 2,
      "HOST_FROZEN_EVIDENCE_ROOT_INITIALIZATION_FAILED");
  } catch (cause) { error = String(cause.message || cause); }
  const result = { schema: "starcraft_tmg_official_host_evidence_root_actual_fixture_v1",
    stage: "host_evidence_root", passed: !error, error, codeRoot, evidenceRoot, coverage,
    bugReproduced: Boolean(error?.includes("ENOENT") && error?.includes(codeRoot + "/build/")),
    diagnosticMemoryRoomOnly: true, actualWebHostStarted: false,
    agentDecisionOrProviderCalled: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "host-evidence-root-fixture.json"), JSON.stringify(result, null, 2));
  return result;
}

// Concrete map-editor bug: a declared Grass piece retained an ordinary
// Size1 value and the actual native-map compiler accepted it. This uses the
// existing product preview, not an alternative Rules or terrain classifier.
export async function verifyOfficialPremadeGrassSizeActualFixtureV1({ outputDirectory }) {
  const { createOfficialPremadeMapConfiguratorV1 } = await import(
    "../../packages/product-composition/official-premade-map-configurator-v1.mjs");
  const { OFFICIAL_PREMADE_NATIVE_SOURCE_CANDIDATES_V1: candidates } = await import(
    "../../content/official-premade-native-source-candidates-v1.mjs");
  const source = candidates.maps.find(row => row.sourceGeometry.mapId === "standard-d6-1").sourceGeometry;
  const grass = source.proposals.find(row => row.pieceCandidates.some(name => name.startsWith("Shrubs")));
  const valuesByInstance = Object.fromEntries(source.proposals.map(row => [row.instanceId, {
    terrainGroupId: row.instanceId,
    attributes: { size: 2, terrainKind: "ordinary", heightTier: "ground_level",
      standableHorizontalSurface: false, blocksPlacement: true, openingsPolicy: "no_openings_agreed" },
  }]));
  const configurator = createOfficialPremadeMapConfiguratorV1();
  const rows = [];
  for (const size of [1, 2]) {
    const values = structuredClone(valuesByInstance);
    values[grass.instanceId].attributes = { ...values[grass.instanceId].attributes,
      terrainKind: "grass", size, blocksPlacement: false };
    let error = null; let preview = null;
    try { preview = configurator.preview({ seedId: source.mapId,
      terrainSetup: { valuesByInstance: values } }); }
    catch (caught) { error = caught.message; }
    const cells = preview?.rulesTerrain.filter(row => row.instanceId === grass.instanceId) || [];
    rows.push({ requestedSize: size, error, previewStatus: preview?.status || null,
      compiledGrassCells: cells.length, compiledSizes: [...new Set(cells.map(row => row.size))],
      roomCertificationEligible: preview?.roomCertificationEligible ?? false });
  }
  const invalidRejected = rows[0].error?.startsWith("PREMADE_TERRAIN_GRASS_SIZE_MUST_BE_TWO") === true;
  const validPreserved = rows[1].error === null && rows[1].compiledGrassCells > 0
    && rows[1].compiledSizes.length === 1 && rows[1].compiledSizes[0] === 2;
  const result = { schema: "starcraft_tmg_native_grass_size_bug_fixture_v1",
    concreteBug: "declared_grass_size_one_accepted_by_product_map_preview",
    mapId: source.mapId, instanceId: grass.instanceId, rows, invalidRejected, validPreserved,
    passed: invalidRejected && validPreserved, diagnosticAgreementOnly: true,
    officialMapApproved: false, roomCreated: false, oldRoomMutated: false,
    frozenSourceRefreshed: false, rulesKernelChanged: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "native-grass-size-fixture.json"), JSON.stringify(result, null, 2));
  return result;
}

// Concrete forwarding failure: setup editors silently dropped explicit
// Access Points. These diagnostic ports prove transport/compilation only,
// not source-author approval, navigable entrances or a playable native ramp.
export async function verifyOfficialNativeRampAccessForwardingActualFixtureV1({ outputDirectory }) {
  const { OFFICIAL_PREMADE_NATIVE_SOURCE_CANDIDATES_V1: sources } = await import(
    "../../content/official-premade-native-source-candidates-v1.mjs");
  const { createOfficialPremadeMapConfiguratorV1 } = await import(
    "../../packages/product-composition/official-premade-map-configurator-v1.mjs");
  const configurator = createOfficialPremadeMapConfiguratorV1();
  const observations = [];
  for (const mapId of ["standard-d6-5", "standard-d6-6", "skirmish-d3-3"]) {
    const source = sources.maps.find(row => row.sourceGeometry.mapId === mapId).sourceGeometry;
    const proposal = source.proposals.find(row => row.pieceCandidates.includes("Lost Temple Ramp"));
    const vertices = proposal.sourcePixelGeometry.flatMap(component => component.rings.flat());
    const ends = [...vertices].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const point = ([x, y]) => ({ x: Math.round(x / source.sourceArt.width * source.battlefield.widthInches * 1000),
      y: Math.round((1 - y / source.sourceArt.height) * source.battlefield.heightInches * 1000) });
    const ports = [["base", ends[0], ["ground", "mid"]], ["top", ends.at(-1), ["mid", "high"]]]
      .map(([role, vertex, connects]) => {
        const p = point(vertex);
        return { accessPointId: `${mapId}:${proposal.instanceId}:${role}`, role,
          footprint: { shape: "axis_aligned_rectangle", minXMilliInches: p.x - 250,
            maxXMilliInches: p.x + 250, minYMilliInches: p.y - 250, maxYMilliInches: p.y + 250 }, connects };
      });
    const valuesByInstance = Object.fromEntries(source.proposals.map(row => [row.instanceId, {
      terrainGroupId: row.instanceId,
      attributes: { size: 2, terrainKind: "ordinary", heightTier: "ground_level",
        standableHorizontalSurface: false, blocksPlacement: true, openingsPolicy: "no_openings_agreed" },
    }]));
    valuesByInstance[proposal.instanceId] = { terrainGroupId: proposal.instanceId, accessPoints: ports,
      attributes: { size: 1, terrainKind: "ramp", heightTier: "mid_ground",
        standableHorizontalSurface: true, blocksPlacement: false, openingsPolicy: "no_openings_agreed" } };
    const input = { seedId: mapId, terrainSetup: { valuesByInstance } };
    const originalInput = JSON.stringify(input);
    const draft = createOfficialPremadeTerrainAgreementDraftV1({ geometry: source, sizeEvidence: sources.sizeEvidence });
    const edited = editOfficialPremadeTerrainAgreementDraftV1(draft, valuesByInstance);
    const entry = edited.entries.find(row => row.instanceId === proposal.instanceId);
    let agreement = null; let preview = null; let error = null;
    try {
      agreement = acceptOfficialPremadeTerrainAgreementV1(edited, {
        accepted: true, reference: "diagnostic_access_forwarding_not_actual_setup_approval" });
      preview = configurator.preview(input);
    } catch (caught) { error = caught.message; }
    const definition = agreement?.definitions.find(row => row.instanceId === proposal.instanceId);
    const compiledPorts = preview?.terrainAccessPoints || [];
    const retained = value => JSON.stringify(value) === JSON.stringify(ports);
    observations.push({ mapId, instanceId: proposal.instanceId, inputPorts: ports,
      editedPorts: entry?.accessPoints || null, acceptedPorts: definition?.accessPoints || null,
      previewPorts: compiledPorts, error, editedRetained: retained(entry?.accessPoints),
      acceptedRetained: retained(definition?.accessPoints),
      previewRetained: ports.every(port => compiledPorts.some(row => row.terrainGroupId === proposal.instanceId
        && JSON.stringify(row.accessPoint) === JSON.stringify(port))) && compiledPorts.length === 2,
      inputUnmodified: JSON.stringify(input) === originalInput,
      diagnosticPortPositionsNotNavigabilityProof: true, formalMapApproved: false });
  }
  const result = { schema: "starcraft_tmg_native_ramp_access_forwarding_bug_fixture_v1",
    concreteBug: "explicit_setup_access_points_silently_dropped_before_native_compiler",
    observations, passed: observations.every(row => row.editedRetained && row.acceptedRetained
      && row.previewRetained && !row.error && row.inputUnmodified),
    sourceArtApproved: false, rampMoveProved: false, roomCreated: false,
    oldRoomMutated: false, rulesKernelChanged: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "native-ramp-access-forwarding-fixture.json"), JSON.stringify(result, null, 2));
  return result;
}

// Concrete admission discrepancy: the actual saved Room rejects a full
// base intersecting an upright Size2 wall, while its task audit had zero
// blockers. Replay the operator's saved preset through the original setup
// compiler and projection, never inventing terrain or rewriting that Room.
export async function verifyOfficialNativeOrdinaryReachabilityActualFixtureV1({
  approvedPresetFile, mapConfigurationFile, outputDirectory, requireWholeQuarterAdmission = false,
}) {
  const preset = JSON.parse(await readFile(approvedPresetFile, "utf8"));
  const saved = JSON.parse(await readFile(mapConfigurationFile, "utf8"));
  assert(preset.userDecisionReference && preset.valuesByInstance
    && saved.userDecisionReference === preset.userDecisionReference,
  "ACTUAL_APPROVED_PRESET_AND_ROOM_MAP_REQUIRED");
  const { createOfficialPremadeMapConfiguratorV1 } = await import(
    "../../packages/product-composition/official-premade-map-configurator-v1.mjs");
  const { semanticReachabilityTerrainViewV1 } = await import(
    "../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs");
  const mapConfiguration = createOfficialPremadeMapConfiguratorV1().prepareRoomConfiguration({
    seedId: preset.mapId, terrainSetup: { valuesByInstance: preset.valuesByInstance },
  }, { roomId: "diagnostic-native-ordinary-reachability-not-live-room" });
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1(mapConfiguration.semanticTerrain);
  const cellKey = (kind, size, standable, f) => JSON.stringify([kind, size, Boolean(standable),
    f.minXMilliInches, f.maxXMilliInches, f.minYMilliInches, f.maxYMilliInches]);
  const compiledKeys = geometry.regions.flatMap(r => r.footprintCells.map(f => cellKey(
    r.rulesClassification.terrainKind, r.rulesClassification.size,
    r.rulesClassification.standableHorizontalSurface, f))).sort();
  const savedKeys = saved.boardTerrain.map(r => cellKey(r.terrainKind, r.size,
    r.standableHorizontalSurface, r.footprint)).sort();
  assert(JSON.stringify(compiledKeys) === JSON.stringify(savedKeys),
    "ACTUAL_APPROVED_ROOM_MAP_CHANGED_BEFORE_REACHABILITY_PROBE");
  const beforeGeometry = JSON.stringify(geometry);
  const view = semanticReachabilityTerrainViewV1(geometry);
  const expected = saved.boardTerrain.filter(r => r.terrainKind === "ordinary"
    && r.size >= 2 && !r.standableHorizontalSurface);
  const expectedKeys = expected.map(r => cellKey(r.terrainKind, r.size, false, r.footprint)).sort();
  const actualKeys = view.pieces.filter(r => r.terrainKind === "ordinary"
    && r.size >= 2 && !r.standableHorizontalSurface).map(r => cellKey(r.terrainKind, r.size, false, {
      minXMilliInches: Math.round(r.footprint.xMin * 1000),
      maxXMilliInches: Math.round(r.footprint.xMax * 1000),
      minYMilliInches: Math.round(r.footprint.yMin * 1000),
      maxYMilliInches: Math.round(r.footprint.yMax * 1000),
    })).sort();
  const projectionCorrect = expectedKeys.length > 0
    && JSON.stringify(actualKeys) === JSON.stringify(expectedKeys)
    && JSON.stringify(geometry) === beforeGeometry;
  let factoryError = null; let audit = null; let factoryAccepted = false;
  if (projectionCorrect) {
    const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
    const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
      "../../packages/product-composition/official-standard-room-factory-v1.mjs");
    const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
      path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
    try {
      const authority = createOfficialStandardRoomInitialStateAuthorityV1({ dataset: fixture.dataset,
        snapshot: fixture.snapshot, roomId: "diagnostic-native-ordinary-reachability-not-live-room",
        mapConfiguration });
      audit = authority.state.officialCompetitiveMapRoomFreeze.missionSpatialReachabilityAudit;
      factoryAccepted = true;
    } catch (cause) { factoryError = cause.message; audit = cause.reachabilityAudit || null; }
  }
  const auditConsumedAllBlockers = audit?.blockingTerrainPieceIds.length === expectedKeys.length;
  const quarterTargets = audit?.baseProfileAudits.flatMap(base => base.sideAudits.flatMap(side =>
    side.targetAudits.filter(target => target.targetKind === "mission_quarter"))) || [];
  const wholeQuarterAreaSemanticsApplied = Boolean(audit && quarterTargets.length
    === audit.baseProfileAudits.length * 2 * 4 && quarterTargets.every(target => target.areaFootprint
      && (target.reachable ? target.witness?.accessMode === "whole_base_quarter_area"
        : target.failureCode === "no_reachable_whole_base_in_quarter")));
  const result = { schema: "starcraft_tmg_native_ordinary_reachability_bug_fixture_v1",
    concreteBug: requireWholeQuarterAdmission ? "native_whole_quarter_is_treated_as_center_point_control"
      : "native_upright_size_two_plus_cells_dropped_from_official_task_projection",
    mapId: preset.mapId, approvedPresetFile, mapConfigurationFile,
    actualSavedRoomId: saved.roomId, actualSavedMapRevision: saved.revision,
    expectedOrdinaryBlockerCells: expectedKeys.length, actualOrdinaryBlockerCells: actualKeys.length,
    expectedPhysicalGroups: [...new Set(expected.map(r => r.terrainGroupId))].sort(),
    savedAndCompiledCellsIdentical: true, projectionCorrect, inputGeometryUnmodified: beforeGeometry === JSON.stringify(geometry),
    factoryAccepted, factoryError, auditConsumedAllBlockers,
    audit: audit ? { auditHash: audit.auditHash, blockingTerrainPieceCount: audit.blockingTerrainPieceIds.length,
      baseProfileIds: audit.baseProfileIds, targetIds: audit.targetIds,
      everyEntrySegmentUsable: audit.everyEntrySegmentUsable,
      everyRequiredTargetReachableByAtLeastOneCurrentBase: audit.everyRequiredTargetReachableByAtLeastOneCurrentBase,
      opposingSidesConnectedForEveryCurrentBase: audit.opposingSidesConnectedForEveryCurrentBase,
      targetReachabilityBySide: audit.targetReachabilityBySide, baseProfileAudits: audit.baseProfileAudits } : null,
    quarterAreaAdmission: requireWholeQuarterAdmission ? {
      factoryAccepted, wholeQuarterAreaSemanticsApplied,
      quarterTargetCount: quarterTargets.length,
      wholeBaseAreaWitnessCount: quarterTargets.filter(target => target.witness?.accessMode
        === "whole_base_quarter_area").length,
    } : null,
    passed: projectionCorrect && auditConsumedAllBlockers && (!requireWholeQuarterAdmission || (
      factoryAccepted && wholeQuarterAreaSemanticsApplied
        && audit?.everyRequiredTargetReachableByAtLeastOneCurrentBase)),
    frozenSourceRefreshed: false, liveRoomCreated: false, oldRoomMutated: false,
    officialMapApproved: false, sqliteReplayOrWebVerified: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "native-ordinary-reachability-fixture.json"), JSON.stringify(result, null, 2));
  if (audit) await writeFile(path.join(outputDirectory, "actual-current-map-task-audit.json"), JSON.stringify(audit, null, 2));
  return { ...result, audit: audit ? { ...result.audit, targetReachabilityBySide: undefined,
    baseProfileAudits: undefined } : null };
}

// Check the actual shared draft constructor and original geometry binding.
// The initial red exposed this fixture's incorrect selected-profile projection,
// not a constructor rejection. An optional pair keeps that red minimal; the
// default checks the frozen profile denominator without creating any Room.
export async function verifyOfficialTaskDraftBindingActualFixtureV1({
  sourceRoot, outputDirectory, missionRecordKey, deploymentRecordKey,
}) {
  const { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } = await import(
    "./official-development-tranche-source-lock-fixture-v1.mjs");
  const { createOfficialMissionDeploymentDraftDataBundleV1 } = await import(
    "../../packages/source-data/official-mission-deployment-draft-data-bundle-v1.mjs");
  const { createOfficialDeploymentGeometryDataBundleV1 } = await import(
    "../../packages/source-data/official-deployment-geometry-data-bundle-v1.mjs");
  const { createOfficialDeploymentGeometryBindingV1 } = await import(
    "../../packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs");
  const { completeOfficialRoomDraftV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({ root: sourceRoot });
  const bundle = createOfficialMissionDeploymentDraftDataBundleV1({ dataset: source.dataset });
  const geometryBundle = createOfficialDeploymentGeometryDataBundleV1({ dataset: source.dataset,
    missionDeploymentDraftDataBundle: bundle });
  const before = JSON.stringify(bundle);
  const cases = [];
  for (const mission of bundle.missionProfiles.filter(row => !missionRecordKey
    || row.recordKey === missionRecordKey)) {
    for (const deployment of bundle.deploymentProfiles.filter(row => row.engagementScale
      === mission.engagementScale && (!deploymentRecordKey || row.recordKey === deploymentRecordKey))) {
      try {
        const draft = completeOfficialRoomDraftV1(bundle, mission.recordKey,
          deployment.recordKey, mission.engagementScale);
        const binding = createOfficialDeploymentGeometryBindingV1({
          deploymentGeometryDataBundle: geometryBundle,
          missionDeploymentDraftDataBundle: bundle, missionDeploymentDraftState: draft });
        const passed = draft.stage === "complete"
          && draft.selectedMission.profile.recordKey === mission.recordKey
          && draft.selectedDeployment.profile.recordKey === deployment.recordKey
          && binding.deploymentRecordKey === deployment.recordKey
          && binding.engagementScale === mission.engagementScale
          && binding.markerTargets.length === (mission.engagementScale === "Standard" ? 5 : 3);
        cases.push({ scale: mission.engagementScale, missionRecordKey: mission.recordKey,
          deploymentRecordKey: deployment.recordKey, passed,
          selectedMissionRecordKey: draft.selectedMission.profile.recordKey,
          selectedDeploymentRecordKey: draft.selectedDeployment.profile.recordKey,
          draftStage: draft.stage, draftBindingHash: draft.draftBinding.bindingHash,
          geometryBinding: binding });
      } catch (cause) {
        cases.push({ scale: mission.engagementScale, missionRecordKey: mission.recordKey,
          deploymentRecordKey: deployment.recordKey, passed: false, error: cause.message, stack: cause.stack });
      }
    }
  }
  const result = { schema: "starcraft_tmg_official_task_draft_binding_bug_fixture_v1",
    concreteBug: "fixture_misreads_selected_profile_record_key",
    sourceSnapshotHash: source.snapshot.snapshotHash, normalizedDatasetHash: source.dataset.datasetHash,
    profileCounts: bundle.counts, caseCount: cases.length,
    passedCaseCount: cases.filter(row => row.passed).length,
    inputBundleUnmodified: JSON.stringify(bundle) === before, cases,
    passed: cases.length > 0 && cases.every(row => row.passed) && JSON.stringify(bundle) === before,
    sourceRefreshed: false, liveRoomCreated: false, oldRoomMutated: false,
    mapGeometryAudited: false, officialMapApproved: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "official-task-draft-binding-fixture.json"), JSON.stringify(result, null, 2));
  return { ...result, cases: cases.filter(row => !row.passed) };
}

// Concrete lost-part reproduction using one frozen physical temple mask.
// The diagnostic split is not approved platform/ramp geometry. Only the
// authoring/compiler/source-count transport is under test; no Room is made.
export async function verifyOfficialNativePhysicalPartsActualFixtureV1({ geometryFile, outputDirectory }) {
  const source = JSON.parse(await readFile(geometryFile, "utf8"));
  const { measureNativeCellEdgeMaskV1 } = await import("./ticket-24-slice-254r8-2-measure-kit-v1.mjs");
  const temple = source.proposals.find(p => p.pieceCandidates.includes("Lost Temple Ramp"));
  assert(temple, "ACTUAL_PHYSICAL_TEMPLE_SOURCE_REQUIRED");
  const points = temple.sourcePixelGeometry.flatMap(c => c.rings.flat());
  const left = Math.min(...points.map(p => p[0])); const right = Math.max(...points.map(p => p[0]));
  const top = Math.min(...points.map(p => p[1])); const bottom = Math.max(...points.map(p => p[1]));
  const cut = Math.floor((left + right) / 2);
  const width = right - left; const height = bottom - top;
  const grids = [new Uint8Array(width * height), new Uint8Array(width * height)];
  for (let y = top; y < bottom; y += 1) {
    for (const [a, b] of orthogonalGeometryIntervalsV1(temple.sourcePixelGeometry, y + 0.5)) {
      for (let x = a; x < b; x += 1) grids[x < cut ? 0 : 1][(y - top) * width + x - left] = 1;
    }
  }
  temple.sourceParts = grids.map((grid, index) => ({ partId: `diagnostic-${index + 1}`,
    partRole: "diagnostic_partition_not_approved_surface",
    sourcePixelGeometry: measureNativeCellEdgeMaskV1(grid, width, height).components.map(c => ({
      rings: c.rings.map(r => r.map(([x, y]) => [x + left, y + top])),
    })) }));
  await mkdir(outputDirectory, { recursive: true });
  const base = { schema: "starcraft_tmg_native_physical_parts_actual_fixture_v1",
    geometryInput: geometryFile, mapId: source.mapId, physicalInstanceId: temple.instanceId,
    originalPhysicalInstances: source.proposals.length, diagnosticSourceSplitNotTerrainApproval: true,
    actualRoomAdmitted: false, trainingTruth: false };
  try {
    const draft = createOfficialPremadeTerrainAgreementDraftV1({ geometry: source, sizeEvidence: { entries: [] } });
    assert(draft.entries.length === source.proposals.length + 1, "ACTUAL_NATIVE_PHYSICAL_PARTS_DROPPED");
    const entries = draft.entries.filter(e => e.sourceInstanceId === temple.instanceId);
    assert(entries.length === 2, "ACTUAL_NATIVE_PHYSICAL_PART_IDENTITY_LOST");
    const values = Object.fromEntries(draft.entries.map(e => [e.instanceId, {
      terrainGroupId: `diagnostic:${e.instanceId}`, attributes: { size: entries.includes(e) ? 1 : 2,
        terrainKind: "ordinary", heightTier: entries.includes(e) ? "mid_ground" : "ground_level",
        standableHorizontalSurface: entries.includes(e), blocksPlacement: !entries.includes(e),
        openingsPolicy: "no_openings_agreed" },
    }]));
    const agreement = acceptOfficialPremadeTerrainAgreementV1(editOfficialPremadeTerrainAgreementDraftV1(draft, values),
      { accepted: true, reference: "diagnostic_source_parts_not_user_or_official_approval" });
    const { createOfficialPremadeMapAuthoringV1 } = await import("../../packages/product-composition/official-premade-map-authoring-v1.mjs");
    const { compileOfficialPremadeMapRoomSourceV1 } = await import("../../packages/product-composition/official-premade-map-room-source-v1.mjs");
    const authored = createOfficialPremadeMapAuthoringV1({ sourceGeometry: source, terrainAgreement: agreement,
      artAssetPath: `/assets/client/battlefield/maps/${source.mapId}.png`,
      review: { author: "specific_lost_part_reproducer", authoredAt: "2026-10-07" } });
    const compiled = compileOfficialCompetitiveMapSemanticRulesGeometryV1(authored.semanticTerrain);
    const roomSource = compileOfficialPremadeMapRoomSourceV1({ seedId: source.mapId, semanticTerrain: authored.semanticTerrain });
    assert(authored.receipt.sourceInstances === source.proposals.length, "ACTUAL_PARTS_MULTIPLIED_PHYSICAL_SOURCE_COUNT");
    assert(compiled.regions.filter(r => r.terrainInstanceIds.some(id => entries.some(e => e.instanceId === id))).length === 2,
      "ACTUAL_PART_RULE_PROFILES_MERGED");
    const { expandOfficialPremadeSourcePartsV1 } = await import("../../packages/product-composition/official-premade-source-parts-v1.mjs");
    let missingRejected = false; let extraRejected = false;
    const missing = structuredClone(source); missing.proposals.find(p => p.instanceId === temple.instanceId).sourceParts.pop();
    try { expandOfficialPremadeSourcePartsV1(missing); } catch (e) { missingRejected = [
      "PREMADE_SOURCE_PARTITION_REQUIRED", "PREMADE_SOURCE_PARTITION_COVERAGE_MISMATCH",
    ].some(code => e.message.startsWith(code)); }
    const extra = structuredClone(source); extra.proposals.find(p => p.instanceId === temple.instanceId).sourceParts[0]
      .sourcePixelGeometry.push({ rings: [[[0, 0], [1, 0], [1, 1], [0, 1]]] });
    try { expandOfficialPremadeSourcePartsV1(extra); } catch (e) { extraRejected = e.message.startsWith("PREMADE_SOURCE_PARTITION_COVERAGE_MISMATCH"); }
    assert(missingRejected && extraRejected, "ACTUAL_PARTITION_MISSING_OR_EXTRA_ACCEPTED");
    const result = { ...base, passed: true, partDefinitions: entries.length, editableDefinitions: draft.entries.length,
      sourcePartsRetained: true, physicalCountPreserved: true, missingRejected, extraRejected,
      roomSourceCompiled: Boolean(roomSource.compilation), compiledGroups: compiled.regions.length,
      actualSurfaceAccessOrMovementValidated: false };
    await writeFile(path.join(outputDirectory, "parts-fixture-authoring.json"), JSON.stringify(authored, null, 2));
    await writeFile(path.join(outputDirectory, "native-physical-parts-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    const result = { ...base, passed: false, error: error.message };
    await writeFile(path.join(outputDirectory, "native-physical-parts-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  }
}

// Actual frozen temple partition absent from the public configurator's pinned
// candidate/recommendation path. This stage tests preview/source transport;
// signed Room execution is deliberately not claimed.
export async function verifyOfficialNativeTemplePresetActualFixtureV1({ partsFile, outputDirectory }) {
  const actual = JSON.parse(await readFile(partsFile, "utf8"));
  const { createOfficialPremadeMapConfiguratorV1 } = await import("../../packages/product-composition/official-premade-map-configurator-v1.mjs");
  const { compileOfficialPremadeMapRoomSourceV1 } = await import("../../packages/product-composition/official-premade-map-room-source-v1.mjs");
  const configurator = createOfficialPremadeMapConfiguratorV1();
  await mkdir(outputDirectory, { recursive: true });
  const base = { schema: "starcraft_tmg_native_temple_preset_actual_fixture_v1", partsInput: partsFile,
    geometryAndProfilesAreElectronicCandidateNotOfficialPieceStats: true,
    actualRoomAdmitted: false, actualRulesMovementValidated: false, trainingTruth: false };
  try {
    const maps = [];
    for (const map of actual.maps) {
      const initial = configurator.preview({ seedId: map.mapId });
      assert(initial.terrainAgreementDraft.entries.length === map.editableRuleParts, "ACTUAL_TEMPLE_PINNED_PARTS_MISSING");
      const preset = initial.recommendedTerrainSetup;
      assert(preset.pendingSurfaceInstanceIds.length === 0, "ACTUAL_TEMPLE_PRESET_PARTS_PENDING");
      const preview = configurator.preview({ seedId: map.mapId, terrainSetup: { valuesByInstance: preset.valuesByInstance } });
      assert(preview.status === "explicit_setup_rules_preview_not_room_admission", "ACTUAL_TEMPLE_PRESET_PREVIEW_NOT_COMPILED");
      const inclines = preview.selectionReceipt.filter(d => d.sourcePartRole === "physical_incline");
      assert(inclines.length === map.templeAssemblies && inclines.every(d => d.attributes.terrainKind === "ramp"
        && d.attributes.size === 1 && d.attributes.heightTier === "mid_ground" && d.accessPoints.length === 2),
      "ACTUAL_TEMPLE_FIXED_INCLINE_PROFILE_OR_PORTS_LOST");
      assert(preview.terrainAccessPoints.length === map.templeAssemblies * 2, "ACTUAL_TEMPLE_PORT_DENOMINATOR_CHANGED");
      const configuration = configurator.prepareRoomConfiguration({ seedId: map.mapId,
        terrainSetup: { valuesByInstance: preset.valuesByInstance } }, { roomId: `temple-source-transport-${map.mapId}` });
      compileOfficialPremadeMapRoomSourceV1(configuration);
      maps.push({ mapId: map.mapId, physicalInstances: map.physicalInstances,
        editableRuleParts: preview.selectionReceipt.length, inclineCount: inclines.length,
        ports: preview.terrainAccessPoints.length, rows: preview.rulesTerrain.length,
        acceptedAuthoringNotRoomAdmission: true });
      await writeFile(path.join(outputDirectory, `${map.mapId}-configuration.json`), JSON.stringify(configuration, null, 2));
      await writeFile(path.join(outputDirectory, `${map.mapId}-preview.json`), JSON.stringify(preview, null, 2));
    }
    const result = { ...base, passed: true, maps };
    await writeFile(path.join(outputDirectory, "native-temple-preset-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    const result = { ...base, passed: false, error: error.message };
    await writeFile(path.join(outputDirectory, "native-temple-preset-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  }
}

// Captured native ramp admission failure on the actual Skirmish3 incline.
// Consume the saved configuration; do not rerun its passed public-preview gate.
export async function verifyOfficialNativeTempleRampOverlayActualFixtureV1({ configurationFile, outputDirectory }) {
  const configuration = JSON.parse(await readFile(configurationFile, "utf8"));
  const semantic = configuration.semanticTerrain;
  await mkdir(outputDirectory, { recursive: true });
  const base = { schema: "starcraft_tmg_native_temple_ramp_overlay_actual_fixture_v1",
    configurationInput: configurationFile, mapId: semantic.binding.seedId,
    actualRoomAdmitted: false, completeTempleGroundToHighTraversalValidated: false, trainingTruth: false };
  try {
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1(semantic);
    const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding: semantic.binding, geometry });
    const ramps = overlay.rows.filter(r => r.terrainKind === "ramp");
    const regions = geometry.regions.filter(r => r.rulesClassification.terrainKind === "ramp");
    assert(ramps.length === regions.length && ramps.length > 0, "ACTUAL_NATIVE_RAMP_PHYSICAL_DENOMINATOR_CHANGED");
    assert(ramps.every(r => JSON.stringify([...r.footprintCells].sort((a,b)=>a.minXMilliInches-b.minXMilliInches
      || a.minYMilliInches-b.minYMilliInches || a.maxXMilliInches-b.maxXMilliInches || a.maxYMilliInches-b.maxYMilliInches))
      === JSON.stringify([...regions.find(g=>g.regionId===r.semanticRegionId).footprintCells].sort((a,b)=>a.minXMilliInches-b.minXMilliInches
      || a.minYMilliInches-b.minYMilliInches || a.maxXMilliInches-b.maxXMilliInches || a.maxYMilliInches-b.maxYMilliInches))),
    "ACTUAL_NATIVE_RAMP_UNION_CHANGED_OR_BBOX_SUBSTITUTED");
    const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
    const { createOfficialTerrainLosDataBundleV1 } = await import("../../packages/source-data/official-terrain-los-data-bundle-v1.mjs");
    const { createOfficialSpecialTerrainAgreementV1, certifyOfficialSpecialTerrainPlanV1 } = await import(
      "../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs");
    const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../.."),
      runtimeHash: "0".repeat(64) });
    const dataBundle = createOfficialTerrainLosDataBundleV1({ dataset: fixture.dataset });
    const receipts = [];
    for (const ramp of ramps) {
      const entry = overlay.agreement.terrainEntries.find(e => e.terrainId === ramp.id);
      const basePort = entry.accessPoints.find(p => p.role === "base");
      assert(entry.accessPoints.length === 2 && basePort, "ACTUAL_NATIVE_RAMP_TWO_UNIQUE_PORTS_REQUIRED");
      const midX = Math.round((ramp.footprint.minXMilliInches + ramp.footprint.maxXMilliInches)/2);
      const portX = Math.round((basePort.footprint.minXMilliInches + basePort.footprint.maxXMilliInches)/2);
      const direction = portX > midX ? 1 : -1;
      const y = Math.round((basePort.footprint.minYMilliInches + basePort.footprint.maxYMilliInches)/2);
      const start = { xMilliInches: portX + direction * 1700, yMilliInches: y, elevation: "ground" };
      const end = { xMilliInches: portX - direction * 1700, yMilliInches: y, elevation: "mid" };
      const query = (name, from, to, declare = true) => {
        const state = fixture.battleState({ pieces: [{ id: "native-real-incline-marine", sideKey: "player1",
          positions: [{ xInches: from.xMilliInches/1000, yInches: from.yMilliInches/1000 }] }] });
        state.phase = "movement"; const actor = state.pieces[0]; actor.models[0].elevation = from.elevation;
        state.board.terrain = [structuredClone(ramp)];
        state.board.specialTerrainAgreement = createOfficialSpecialTerrainAgreementV1({ terrainEntries: [entry] });
        const plan = { planId: name, movementType: "move", leadingModelId: actor.models[0].id,
          maxDistanceMilliInches: 6000, path: [from, to],
          placements: [{ modelId: actor.models[0].id, ...to, supportTerrainIds: to.elevation === "mid" ? [ramp.id] : [] }],
          elevationTransitions: declare ? [{ segmentIndex: 0, accessPointId: basePort.accessPointId }] : [],
          gapMouths: [], coherencyGapMouths: [] };
        try { const certified = certifyOfficialSpecialTerrainPlanV1({ state, actor, plan,
          procedureKind: "special_terrain_movement_check", dataBundle });
          return { name, accepted: true, planHash: certified.planHash, result: certified.result }; }
        catch(error) { return { name, accepted: false, error: error.message }; }
      };
      const forward = query(`${ramp.id}:ground_to_mid`, start, end);
      const backward = query(`${ramp.id}:mid_to_ground`, end, start);
      const undeclared = query(`${ramp.id}:missing_base_port`, start, end, false);
      const partial = query(`${ramp.id}:base_overhang`, start, { ...end,
        yMilliInches: ramp.footprint.minYMilliInches + 100 });
      assert(forward.accepted && backward.accepted, `ACTUAL_NATIVE_RAMP_RULES_TRAVERSAL_REJECTED:${JSON.stringify([forward,backward])}`);
      assert(!undeclared.accepted && !partial.accepted, "ACTUAL_NATIVE_RAMP_UNDECLARED_OR_PARTIAL_BASE_ACCEPTED");
      receipts.push({ rampId: ramp.id, actualCellRects: ramp.footprintCells.length, uniquePorts: entry.accessPoints.length,
        sourceUnionPreserved: true, forward, backward, undeclared, partial });
    }
    await writeFile(path.join(outputDirectory, "actual-ramp-overlay.json"), JSON.stringify(overlay, null, 2));
    const result = { ...base, passed: true, rampCount: ramps.length, receipts, originalSpecialTerrainKernelCalled: true,
      actualGroundMidRulesTraversalValidated: true };
    await writeFile(path.join(outputDirectory, "native-temple-ramp-overlay-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  } catch (error) {
    const result = { ...base, passed: false, error: error.message };
    await writeFile(path.join(outputDirectory, "native-temple-ramp-overlay-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  }
}

export async function verifyOfficialNativeTemplePresentationActualFixtureV1({ authorityFile, outputDirectory }) {
  const authority = JSON.parse(await readFile(authorityFile, "utf8"));
  const { projectStarcraftTmgBattlefieldPresentationV1 } = await import("../../packages/client-domain/battlefield-presentation-v1.mjs");
  const scene = projectStarcraftTmgBattlefieldPresentationV1({ roomProjection: {
    room: { roomId: "native-temple-presentation-diagnostic", stateRevision: 0 }, state: authority.state } });
  const actualCells = authority.state.board.terrain.flatMap(row => row.footprintCells || [row.footprint]);
  const expectedSourceCellCount = authority.state.officialCompetitiveMapRoomFreeze.semanticTerrainCertificate.decompositionByRegion
    .reduce((count, region) => count + region.cellRectCount, 0);
  const projectedCells = scene.terrain.map(row => ({ minXMilliInches: row.xMilliInches-row.widthMilliInches/2,
    maxXMilliInches: row.xMilliInches+row.widthMilliInches/2,
    minYMilliInches: row.yMilliInches-row.depthMilliInches/2,maxYMilliInches: row.yMilliInches+row.depthMilliInches/2 }));
  const near = (a,b) => ["minXMilliInches","maxXMilliInches","minYMilliInches","maxYMilliInches"].every(k=>Math.abs(a[k]-b[k])<=0.5);
  const same = expectedSourceCellCount === actualCells.length && actualCells.length === projectedCells.length
    && actualCells.every((cell,index)=>near(cell,projectedCells[index]));
  const result = { schema:"starcraft_tmg_native_temple_presentation_actual_fixture_v1", authorityFile,
    passed:same, expectedSourceCellCount, actualNativeCellCount:actualCells.length, actualProjectedCellCount:projectedCells.length,
    nativeRulesEntitiesNotMultiplied:true, actualBrowserVerified:false, trainingTruth:false,
    error:same?null:"ACTUAL_NATIVE_RAMP_RENDERED_AS_BOUNDING_RECTANGLE" };
  await mkdir(outputDirectory,{recursive:true});
  await writeFile(path.join(outputDirectory,"native-temple-presentation-fixture.json"),JSON.stringify(result,null,2));
  return result;
}

export async function verifyOfficialNativeTempleTaskFreezeActualFixtureV1({ configurationFile, outputDirectory }) {
  const configuration = JSON.parse(await readFile(configurationFile, "utf8"));
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const { createOfficialSkirmish500RoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-skirmish-500-room-factory-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  const base = { schema: "starcraft_tmg_native_temple_task_freeze_actual_fixture_v1",
    configurationFile, mapId: configuration.seedId, liveRoomCreated: false, webVerified: false,
    actualRoomAdmitted: false, sourceRefreshed: false, trainingTruth: false };
  await mkdir(outputDirectory, { recursive: true });
  try {
    const factory = configuration.seedId.startsWith("skirmish-")
      ? createOfficialSkirmish500RoomInitialStateAuthorityV1 : createOfficialStandardRoomInitialStateAuthorityV1;
    const authority = factory({ dataset: fixture.dataset, snapshot: fixture.snapshot,
      roomId: `diagnostic-temple-freeze-${configuration.seedId}`, mapConfiguration: configuration });
    const frozen = authority.state.officialCompetitiveMapRoomFreeze;
    const audit = frozen.missionSpatialReachabilityAudit;
    assert(frozen.overlayReceipt.accessPointCount > 0 && audit.blockingTerrainPieceIds.length > 0,
      "ACTUAL_NATIVE_TEMPLE_TASK_OR_PORTS_DROPPED");
    assert(audit.everyRequiredTargetReachableByAtLeastOneCurrentBase,
      "ACTUAL_NATIVE_TEMPLE_TASK_TARGET_UNREACHABLE");
    assert(frozen.semanticTerrainCertificate.accessTopology.every(region => region.accessPointCount > 0
      && region.audits.some(port => port.groundMidHighRouteCertified))
      && frozen.semanticTerrainCertificate.everyStandableHighGroundReachableThroughDeclaredRamp,
      "ACTUAL_NATIVE_TEMPLE_REAL_TOPOLOGY_RECEIPT_MISSING");
    const quarterTargets = audit.baseProfileAudits.flatMap(base => base.sideAudits.flatMap(side =>
      side.targetAudits.filter(target => target.targetKind === "mission_quarter")));
    assert(quarterTargets.length > 0 && quarterTargets.every(target => target.areaFootprint),
      "ACTUAL_NATIVE_TEMPLE_QUARTER_AREA_SEMANTICS_DROPPED");
    await writeFile(path.join(outputDirectory, "actual-initial-authority.json"), JSON.stringify(authority, null, 2));
    const result = { ...base, passed: true, originalFactoryFreezeValidated: true,
      boardSizeInches: [authority.state.board.widthInches, authority.state.board.heightInches],
      accessPointCount: frozen.overlayReceipt.accessPointCount,
      audit: { auditHash: audit.auditHash, blockingTerrainPieceCount: audit.blockingTerrainPieceIds.length,
        baseProfileIds: audit.baseProfileIds, targetIds: audit.targetIds,
        everyRequiredTargetReachableByAtLeastOneCurrentBase: audit.everyRequiredTargetReachableByAtLeastOneCurrentBase,
        opposingSidesConnectedForEveryCurrentBase: audit.opposingSidesConnectedForEveryCurrentBase },
      actualAuthorityFile: path.join(outputDirectory, "actual-initial-authority.json") };
    await writeFile(path.join(outputDirectory, "native-temple-task-freeze-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  } catch(error) {
    const result = { ...base, passed: false, error: error.message };
    await writeFile(path.join(outputDirectory, "native-temple-task-freeze-fixture.json"), JSON.stringify(result, null, 2));
    return result;
  }
}

// Reproduce the actual selected-roster Move seam using saved, real temple
// geometry. This is a conditional Rules fixture, never a Room/deploy history.
export async function verifyOfficialNativeTempleSelectedMoveActualFixtureV1({ overlayFile, outputDirectory }) {
  const overlay = JSON.parse(await readFile(overlayFile, "utf8"));
  const { createOfficialMarineChargeFixtureV2 } = await import("./official-marine-charge-fixture-v2.mjs");
  const { createOfficialStandardRoomInitialStateAuthorityV1 } = await import(
    "../../packages/product-composition/official-standard-room-factory-v1.mjs");
  const { deriveOfficialModelSurfacePlacementV2 } = await import("../../packages/rule-atoms/official-engagement-graph-v2.mjs");
  const { enumerateOfficialSelectedRosterSpatialActionsV1, instantiateOfficialSelectedRosterSpatialActionV1,
    applyOfficialSelectedRosterSpatialActionV1 } = await import(
    "../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs");
  const fixture = await createOfficialMarineChargeFixtureV2({ root: path.resolve(
    path.dirname(fileURLToPath(import.meta.url)), "../../../.."), runtimeHash: "0".repeat(64) });
  const initial = createOfficialStandardRoomInitialStateAuthorityV1({ dataset: fixture.dataset,
    snapshot: fixture.snapshot, roomId: "native-temple-selected-move-diagnostic" });
  const base = { schema: "starcraft_tmg_native_temple_selected_move_actual_fixture_v1",
    savedOverlay: overlayFile, mapId: overlay.receipt.seedId, actualRoomAdmitted: false,
    notLegalDeploymentHistory: true, trainingTruth: false };
  const observations = [];
  try {
    for (const ramp of overlay.rows.filter(r => r.terrainKind === "ramp")) {
      const ports = overlay.agreement.terrainEntries.find(e => e.terrainId === ramp.id).accessPoints;
      const top = ports.find(p => p.role === "top");
      const basePort = ports.find(p => p.role === "base");
      const topX = Math.round((top.footprint.minXMilliInches + top.footprint.maxXMilliInches) / 2);
      const baseX = Math.round((basePort.footprint.minXMilliInches + basePort.footprint.maxXMilliInches) / 2);
      const direction = Math.sign(baseX - topX);
      const y = Math.round((top.footprint.minYMilliInches + top.footprint.maxYMilliInches) / 2);
      const mid = { xMilliInches: topX + direction * 1700, yMilliInches: y, elevation: "mid" };
      const high = { xMilliInches: topX - direction * 1700, yMilliInches: y, elevation: "high" };
      for (const [name, from, to, declared] of [
        ["mid_to_high", mid, high, true], ["high_to_mid", high, mid, true],
        ["missing_top_port", mid, high, false],
        ["ramp_edge_overhang", high, { ...mid, yMilliInches: ramp.footprint.minYMilliInches + 100 }, true],
      ]) {
        const state = structuredClone(initial.state);
        state.board.terrain = structuredClone(overlay.rows);
        state.board.specialTerrainAgreement = structuredClone(overlay.agreement);
        state.board.accessPoints = [];
        state.officialCompetitiveMapRoomFreeze = { diagnosticOnly: true, roomAdmitted: false,
          overlayReceipt: structuredClone(overlay.receipt) };
        state.phase = "movement"; state.round = 2; state.activeSideKey = "player1";
        state.phaseFirstActorByRound = { "2:movement": { round: 2, phase: "movement", chosenFirstActorSideKey: "player1" } };
        state.selectedRosterAbilityWindow = null;
        const actor = state.pieces.find(p => p.id === "player1-jim-raynor");
        actor.isOnField = true; actor.isInReserves = false;
        actor.activatedPhases = { movement: false, assault: false, combat: false };
        actor.xInches = from.xMilliInches / 1000; actor.yInches = from.yMilliInches / 1000;
        Object.assign(actor.models[0], { xInches: actor.xInches, yInches: actor.yInches,
          elevation: from.elevation, supportTerrainIds: [], isOnField: true, isDestroyed: false });
        actor.models[0].supportTerrainIds = [...deriveOfficialModelSurfacePlacementV2(state,
          { pieceId: actor.id, modelId: actor.models[0].id }).supportTerrainIds];
        const atEnd = structuredClone(state);
        const endModel = atEnd.pieces.find(p => p.id === actor.id).models[0];
        endModel.xInches = to.xMilliInches / 1000; endModel.yInches = to.yMilliInches / 1000;
        const endpoint = { ...to, supportTerrainIds: [...deriveOfficialModelSurfacePlacementV2(atEnd,
          { pieceId: actor.id, modelId: endModel.id }).supportTerrainIds] };
        const domain = enumerateOfficialSelectedRosterSpatialActionsV1(state,
          { sideKey: "player1", includeDisabled: true }).parameterDomains.find(d => d.pieceId === actor.id && d.actionType === "move");
        assert(domain, "ACTUAL_TEMPLE_SELECTED_MOVE_DOMAIN_MISSING");
        const parameters = { leadingModelId: actor.models[0].id, path: [endpoint], placements: [],
          elevationTransitions: declared ? [{ segmentIndex: 0, accessPointId: top.accessPointId }] : [] };
        try {
          const move = instantiateOfficialSelectedRosterSpatialActionV1(state, domain, parameters);
          const applied = applyOfficialSelectedRosterSpatialActionV1(state, move.action);
          observations.push({ rampId: ramp.id, name, accepted: true, parameters,
            before: actor.models[0], after: applied.state.pieces.find(p => p.id === actor.id).models[0], events: applied.events });
        } catch(error) { observations.push({ rampId: ramp.id, name, accepted: false, parameters, error: error.message }); }
      }
    }
    assert(observations.length > 0 && observations.every(r => r.accepted === ["mid_to_high", "high_to_mid"].includes(r.name)),
      `ACTUAL_TEMPLE_SELECTED_MOVE_NOT_CLOSED:${JSON.stringify(observations.map(({rampId,name,accepted,error})=>({rampId,name,accepted,error})))}`);
    const result = { ...base, passed: true, observations, actualSelectedRosterMoveApplyValidated: true };
    await mkdir(outputDirectory, { recursive: true });
    await writeFile(path.join(outputDirectory, "native-temple-selected-move-fixture.json"), JSON.stringify(result, null, 2));
    return { ...result, observations: observations.map(({rampId,name,accepted,error,after})=>({rampId,name,accepted,error,after})) };
  } catch(error) {
    const result = { ...base, passed: false, observations, error: error.message };
    await mkdir(outputDirectory, { recursive: true });
    await writeFile(path.join(outputDirectory, "native-temple-selected-move-fixture.json"), JSON.stringify(result, null, 2));
    return { ...result, observations: observations.map(({rampId,name,accepted,error})=>({rampId,name,accepted,error})) };
  }
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]); return pairs;
  }, []));
  const cellsStage = options.stage === "compiled_native_cells";
  const profileStage = options.stage === "accepted_terrain_profile";
  const overlayStage = options.stage === "room_profile_overlay";
  const freezeStage = options.stage === "freeze_profile_forwarding";
  const grassStage = options.stage === "logical_grass_removal";
  const sightStage = options.stage === "logical_piece_partition_sight";
  const rangedSightStage = options.stage === "logical_piece_ranged_sight";
  const markerControlStage = options.stage === "logical_piece_marker_control";
  const surfaceMoveStage = options.stage === "logical_piece_surface_move";
  const surfaceAuthorStage = options.stage === "native_surface_author_overlay";
  const officialFactoryStage = options.stage === "official_seed_room_factory_admission";
  const officialSkirmishFactoryStage = options.stage === "official_skirmish_room_factory_admission";
  const officialConfiguratorStage = options.stage === "official_map_configurator_service";
  const officialSetupHttpStage = options.stage === "official_room_setup_http";
  const officialProductHostStage = options.stage === "official_product_host_creation";
  const hostEvidenceRootStage = options.stage === "host_evidence_root";
  const officialClientCreationStage = options.stage === "official_client_room_creation";
  const nativeNormalizationStage = options.stage === "native_preview_normalization";
  const grassSizeStage = options.stage === "native_grass_size";
  const rampAccessStage = options.stage === "native_ramp_access_forwarding";
  const nativeOrdinaryReachabilityStage = options.stage === "native_ordinary_reachability";
  const nativeQuarterAreaStage = options.stage === "native_quarter_area_admission";
  const taskDraftBindingStage = options.stage === "official_task_draft_binding";
  const nativePhysicalPartsStage = options.stage === "native_physical_parts";
  const nativeTemplePresetStage = options.stage === "native_temple_preset";
  const nativeTempleRampStage = options.stage === "native_temple_ramp_overlay";
  const nativeTempleMoveStage = options.stage === "native_temple_selected_move";
  const nativeTempleFreezeStage = options.stage === "native_temple_task_freeze";
  const nativeTemplePresentationStage = options.stage === "native_temple_presentation";
  assert(options.out && (nativeTemplePresentationStage ? options.authority : nativeTempleFreezeStage ? options.configuration : nativeTempleMoveStage ? options.overlay : nativeTempleRampStage ? options.configuration : nativeTemplePresetStage ? options["parts-file"] : taskDraftBindingStage ? options["source-root"] : nativeOrdinaryReachabilityStage || nativeQuarterAreaStage ? options["approved-preset"] && options["map-configuration"] : rampAccessStage || grassSizeStage ? true : nativeNormalizationStage ? options["saved-room-directory"] : sightStage || rangedSightStage || markerControlStage || officialProductHostStage || hostEvidenceRootStage || officialClientCreationStage ? true : grassStage || surfaceMoveStage ? options.overlay
    : officialFactoryStage ? options.authored && options.overlay
    : officialSkirmishFactoryStage || officialConfiguratorStage || officialSetupHttpStage ? options.geometry && options.compiled
    : surfaceAuthorStage ? options.geometry && options.compiled
    : freezeStage ? options.binding && options.geometry && options.compiled
    : overlayStage ? options.binding && options.compiled
    : profileStage ? options.binding && options.geometry
    : cellsStage ? options.binding || options.geometry : options.geometry), "ACTUAL_NATIVE_BINDING_ARGUMENT_REQUIRED");
  const result = nativeTemplePresentationStage ? await verifyOfficialNativeTemplePresentationActualFixtureV1({
    authorityFile:path.resolve(options.authority),outputDirectory:path.resolve(options.out),
  }) : nativeTempleFreezeStage ? await verifyOfficialNativeTempleTaskFreezeActualFixtureV1({
    configurationFile: path.resolve(options.configuration), outputDirectory: path.resolve(options.out),
  }) : nativeTempleMoveStage ? await verifyOfficialNativeTempleSelectedMoveActualFixtureV1({
    overlayFile: path.resolve(options.overlay), outputDirectory: path.resolve(options.out),
  }) : nativeTempleRampStage ? await verifyOfficialNativeTempleRampOverlayActualFixtureV1({
    configurationFile: path.resolve(options.configuration), outputDirectory: path.resolve(options.out),
  }) : nativeTemplePresetStage ? await verifyOfficialNativeTemplePresetActualFixtureV1({
    partsFile: path.resolve(options["parts-file"]), outputDirectory: path.resolve(options.out),
  }) : nativePhysicalPartsStage ? await verifyOfficialNativePhysicalPartsActualFixtureV1({
    geometryFile: path.resolve(options.geometry), outputDirectory: path.resolve(options.out),
  }) : taskDraftBindingStage ? await verifyOfficialTaskDraftBindingActualFixtureV1({
    sourceRoot: path.resolve(options["source-root"]), outputDirectory: path.resolve(options.out),
    missionRecordKey: options["mission"], deploymentRecordKey: options["deployment"],
  }) : nativeOrdinaryReachabilityStage || nativeQuarterAreaStage ? await verifyOfficialNativeOrdinaryReachabilityActualFixtureV1({
    approvedPresetFile: path.resolve(options["approved-preset"]),
    mapConfigurationFile: path.resolve(options["map-configuration"]),
    outputDirectory: path.resolve(options.out),
    requireWholeQuarterAdmission: nativeQuarterAreaStage,
  }) : rampAccessStage ? await verifyOfficialNativeRampAccessForwardingActualFixtureV1({
    outputDirectory: path.resolve(options.out),
  }) : grassSizeStage ? await verifyOfficialPremadeGrassSizeActualFixtureV1({
    outputDirectory: path.resolve(options.out),
  }) : nativeNormalizationStage ? await verifyOfficialNativePreviewNormalizationActualFixtureV1({
    outputDirectory: path.resolve(options.out), savedRoomDirectory: path.resolve(options["saved-room-directory"]),
    baselineResultFile: options["baseline-result"] ? path.resolve(options["baseline-result"]) : null,
  }) : officialClientCreationStage ? await verifyOfficialClientRoomCreationActualFixtureV1({
    outputDirectory: path.resolve(options.out),
    engagementScale: options["engagement-scale"] || "Skirmish",
  }) : hostEvidenceRootStage ? await verifyOfficialHostEvidenceRootActualFixtureV1({
    outputDirectory: path.resolve(options.out),
  }) : officialProductHostStage ? await verifyOfficialProductHostCreationActualFixtureV1({
    outputDirectory: path.resolve(options.out),
  }) : officialSetupHttpStage ? await verifyOfficialPremadeRoomSetupHttpActualFixtureV1({
    geometryFile: path.resolve(options.geometry), compiledGeometryFile: path.resolve(options.compiled),
    outputDirectory: path.resolve(options.out),
  }) : officialConfiguratorStage ? await verifyOfficialPremadeMapConfiguratorServiceActualFixtureV1({
    geometryFile: path.resolve(options.geometry), compiledGeometryFile: path.resolve(options.compiled),
    outputDirectory: path.resolve(options.out),
  }) : officialSkirmishFactoryStage ? await verifyOfficialPremadeSkirmishRoomFactoryActualFixtureV1({
    geometryFile: path.resolve(options.geometry), compiledGeometryFile: path.resolve(options.compiled),
    outputDirectory: path.resolve(options.out),
  }) : officialFactoryStage ? await verifyOfficialPremadeRoomFactoryAdmissionActualFixtureV1({
    authoredFile: path.resolve(options.authored), overlayFile: path.resolve(options.overlay),
    outputDirectory: path.resolve(options.out),
  }) : surfaceAuthorStage ? await verifyOfficialNativeSurfaceAuthorOverlayActualFixtureV1({
    geometryFile: path.resolve(options.geometry), compiledGeometryFile: path.resolve(options.compiled),
    outputDirectory: path.resolve(options.out), surfaceTier: options["surface-tier"] || "high_ground",
  }) : surfaceMoveStage ? await verifyOfficialLogicalTerrainSurfaceMoveActualFixtureV1({
    overlayFile: path.resolve(options.overlay), outputDirectory: path.resolve(options.out),
  }) : markerControlStage ? await verifyOfficialLogicalTerrainMarkerControlActualFixtureV1({
    outputDirectory: path.resolve(options.out),
  }) : rangedSightStage ? await verifyOfficialLogicalTerrainRangedSightActualFixtureV1({
    outputDirectory: path.resolve(options.out),
  }) : sightStage ? await verifyOfficialLogicalTerrainPartitionSightActualFixtureV1({
    outputDirectory: path.resolve(options.out),
  }) : grassStage ? await verifyOfficialPremadeLogicalGrassRemovalActualFixtureV1({
    overlayFile: path.resolve(options.overlay), outputDirectory: path.resolve(options.out),
  }) : freezeStage ? await verifyOfficialPremadeFreezeProfileForwardingActualFixtureV1({
    bindingFile: path.resolve(options.binding), geometryFile: path.resolve(options.geometry),
    compiledGeometryFile: path.resolve(options.compiled), outputDirectory: path.resolve(options.out)
  }) : overlayStage ? await verifyOfficialPremadeProfileRoomOverlayActualFixtureV1({
    bindingFile: path.resolve(options.binding), compiledGeometryFile: path.resolve(options.compiled),
    outputDirectory: path.resolve(options.out) }) : profileStage ? await verifyOfficialPremadeAcceptedProfileActualFixtureV1({
    bindingFile: path.resolve(options.binding), geometryFile: path.resolve(options.geometry),
    compiledGeometryFile: options["baseline-cells"] ? path.resolve(options["baseline-cells"]) : null,
    outputDirectory: path.resolve(options.out) }) : cellsStage ? await verifyOfficialPremadeNativeCellsActualFixtureV1({
    bindingFile: options.binding ? path.resolve(options.binding) : null,
    geometryFile: options.geometry ? path.resolve(options.geometry) : null, outputDirectory: path.resolve(options.out) })
    : await verifyOfficialPremadeNativeBindingActualFixtureV1({
      geometryFile: path.resolve(options.geometry), outputDirectory: path.resolve(options.out) });
  console.log(JSON.stringify(result));
  if (!result.passed) process.exitCode = 1;
}
