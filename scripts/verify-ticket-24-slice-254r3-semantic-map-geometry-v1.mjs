#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R3 — Lost Temple art-semantic geometry contract gate.
 *
 * Proves:
 *   1. the semantic geometry catalogue creates/verifies deterministically
 *      across the 20-map programme (as of Slice 254-R7 all 20 maps carry
 *      authored reviewed bindings: Lost Temple mask-traced in 254-R6, the
 *      other nineteen topology-anchored in 254-R7 — nothing invented);
 *   2. the Lost Temple binding covers every required semantic class
 *      (water impassable, standable high ground, cliff edges, ramp connectors,
 *      grass/sight foliage, ordinary cover) with art-following contours —
 *      every polygon is a reviewed multipolygon ring, never an axis-aligned
 *      rectangle;
 *   3. the binding pairs to the real art asset on disk (path + pixel size
 *      match the PNG header) and shares one coordinate transform;
 *   4. the alignment receipt samples every contour vertex and edge midpoint
 *      and demonstrates normalized -> pixel -> inch mapping with sub-rounding
 *      roundtrip error, and records the authored ambiguity list verbatim;
 *   5. class separation: impassable water never overlaps standable/cover/grass
 *      regions; ramps link to their high-ground polygon;
 *   6. authority flags: no runtime pixel inference, no Rules authority before
 *      Codex integration, no training truth.
 *
 * No Provider call, no credential read, no source refresh, no Room mutation.
 */

import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createOfficialCompetitiveMapSeedCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-seed-catalogue-v1.mjs";
import {
  auditSemanticGeometryClassSeparationV1,
  createOfficialCompetitiveMapSemanticGeometryBindingV1,
  createOfficialCompetitiveMapSemanticGeometryCatalogueV1,
  createSemanticGeometryAlignmentReceiptV1,
  getOfficialCompetitiveMapSemanticGeometryV1,
  normalizedToArtPixelV1,
  normalizedToInchesV1,
  SEMANTIC_TERRAIN_CLASSES_V1,
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1,
  verifyOfficialCompetitiveMapSemanticGeometryCatalogueV1,
} from "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Concrete Daybreak source false-green: two native tops overlap, while the
// public source audit checked only pairs containing an impassable region.
// This mode does not run the historical catalogue or any Rules/Room gate.
if (process.argv.includes("--captured-high-source-overlap")) {
  const captured = JSON.parse(readFileSync(path.join(ROOT,
    "build/ticket-24-native-paired-source-exclusion-green-v1/layer-b-binding.json"), "utf8"));
  const ids = ["native_pad_northeast", "native_pad_east_middle"];
  const regions = ids.map(id => captured.regions.find(region => region.regionId === id));
  assert.ok(regions.every(region => region?.semanticClass === "standable_high_ground"));
  const rawSchema = "starcraft_tmg_competitive_map_semantic_geometry_binding_v1";
  const bind = entries => createOfficialCompetitiveMapSemanticGeometryBindingV1({
    ...captured, schema: rawSchema, regions: entries });
  const directory = path.join(ROOT, "build/ticket-24-captured-high-source-overlap-v1");
  mkdirSync(directory, { recursive: true });
  const result = auditSemanticGeometryClassSeparationV1(bind(regions));
  writeFileSync(path.join(directory, result.overlapFree ? "red.json" : "green.json"),
    JSON.stringify({ capturedBindingHash: captured.bindingHash,
      regionIds: ids, sourceAudit: result, fullMapAcceptance: false,
      providerCalls: 0, roomMutations: 0 }, null, 2));
  assert.equal(result.overlapFree, false, "captured overlapping high tops must reject");
  assert.deepEqual(result.violations, [ids.join(" x ")]);
  assert.equal(auditSemanticGeometryClassSeparationV1(bind([
    regions[0], { ...regions[1], semanticClass: "grass_sight" },
  ])).overlapFree, true, "high/grass layering remains permitted");
  const ring = points => ({ kind: "polygon", rings: [points.map(([x, y]) => ({ x, y }))] });
  assert.equal(auditSemanticGeometryClassSeparationV1(bind([
    { ...regions[0], geometry: ring([[200,100],[200,200],[100,200],[100,100]]) },
    { ...regions[1], geometry: ring([[200,100],[300,100],[300,200],[200,200]]) },
  ])).overlapFree, true, "touching high boundaries are not overlapping area");
  console.log(JSON.stringify({ ok: true, capturedBindingHash: captured.bindingHash,
    focusedChecksPassed: 3, fullMapAcceptance: false, providerCalls: 0 }));
  process.exit(0);
}
// Narrow regression for the captured Ohana self-crossing authoring source.
// This mode never executes the historical twenty-map catalogue gate below.
if (process.argv.includes("--simple-ring-authoring")) {
  const { buildMapRawBinding } = await import(
    "./support/ticket-24-slice-254r8-4-map-authoring-v1.mjs");
  const { SPEC } = await import("./support/r8-4-map-specs/ohana-shore-candidate-v7.mjs");
  const { OHANA_SEMANTIC_GEOMETRY_V7: captured } = await import(
    "../build/ticket-24-ohana-v7-shore-adaptation-v1/candidate-binding.mjs");
  const legacy = createOfficialCompetitiveMapSemanticGeometryBindingV1(captured);
  const before = JSON.stringify(captured);
  let rejection;
  assert.throws(() => buildMapRawBinding(SPEC, captured.regions,
    { requireSimpleRings: true }), error => {
    rejection = error.simpleRingReport;
    return /^MAP_SOURCE_POLYGON_NOT_SIMPLE:/u.test(error.message)
      && rejection?.issues.some(issue => issue.regionId === "plateau_tr"
        && issue.kind === "nonadjacent_edge_intersection"
        && issue.edgeIndices[0] === 4 && issue.edgeIndices[1] === 11);
  }, "isolated authoring must reject the captured TR self-crossing before rasterization");
  assert.equal(JSON.stringify(captured), before, "preflight must not rewrite old source");
  assert.equal(createOfficialCompetitiveMapSemanticGeometryBindingV1(captured)
    .bindingHash, legacy.bindingHash, "legacy frozen source remains readable unchanged");
  const candidateFile = process.argv.find(arg => arg.startsWith("--candidate-file="))
    ?.slice("--candidate-file=".length);
  let repaired = null;
  if (candidateFile) {
    const filename = path.resolve(ROOT, candidateFile);
    assert.ok(filename.startsWith(path.join(ROOT, "build") + path.sep)
      && path.basename(filename) === "candidate-binding.mjs");
    const exports = await import(filename);
    const raw = Object.values(exports).find(value => value?.seedId === captured.seedId);
    assert.ok(raw, "repaired candidate must be the same map");
    const strict = buildMapRawBinding({ ...SPEC, bindingVersion: raw.version,
      art: raw.art, review: raw.review, ambiguities: raw.review.ambiguities },
    raw.regions, { requireSimpleRings: true });
    repaired = createOfficialCompetitiveMapSemanticGeometryBindingV1(strict);
    assert.equal(repaired.bindingHash,
      createOfficialCompetitiveMapSemanticGeometryBindingV1(raw).bindingHash);
  }
  const report = { schema: "ticket24_simple_ring_authoring_regression_v1",
    capturedBindingHash: legacy.bindingHash, capturedRejection: rejection,
    repairedBindingHash: repaired?.bindingHash || null,
    legacySourceUnchanged: true, providerCalls: 0, roomMutations: 0,
    trainingTruth: false };
  const directory = path.join(ROOT, "build/ticket-24-ohana-simple-ring-regression-v1");
  mkdirSync(directory, { recursive: true });
  writeFileSync(path.join(directory, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: true, ...report }, null, 2));
  process.exit(0);
}
const checks = [];
function check(id, fn) {
  const result = fn();
  checks.push({ id, passed: true, ...(result ? { detail: result } : {}) });
  return result;
}

// ── 1. Catalogue determinism and honest pending status ────────────────────
const seedCatalogue = createOfficialCompetitiveMapSeedCatalogueV1();
const catalogue = createOfficialCompetitiveMapSemanticGeometryCatalogueV1(
  { seedCatalogue });
const catalogueAgain = createOfficialCompetitiveMapSemanticGeometryCatalogueV1(
  { seedCatalogue });

check("catalogue_verifies", () => {
  assert.equal(verifyOfficialCompetitiveMapSemanticGeometryCatalogueV1(
    catalogue), true);
});
check("catalogue_deterministic_hash", () => {
  assert.equal(catalogue.catalogueHash, catalogueAgain.catalogueHash);
});
check("catalogue_covers_twenty_maps", () => ({
  maps: catalogue.counts.maps,
  authored: catalogue.counts.authored,
  pending: catalogue.counts.pending,
}) && assert.equal(catalogue.counts.maps, 20)
  && assert.equal(catalogue.counts.authored, 20)
  && assert.equal(catalogue.counts.pending, 0));
check("pending_maps_not_invented", () => {
  // 254-R7 follow-up: no map remains pending; every entry now carries a real
  // reviewed binding that verifies (Lost Temple mask-traced, the nineteen
  // others topology-anchored with disclosed provenance).
  for (const entry of catalogue.entries) {
    assert.equal(entry.status, "authored_reviewed_pending_rules_integration");
    assert.equal(verifyOfficialCompetitiveMapSemanticGeometryBindingV1(
      entry.binding), true);
    assert.equal(entry.regionCount, entry.binding.regions.length);
  }
});
check("catalogue_authority_flags", () => {
  assert.equal(catalogue.runtimePixelInferenceAllowed, false);
  assert.equal(catalogue.rulesAuthorityBeforeIntegration, false);
  assert.equal(catalogue.contoursAreAuthoredReviewedBuildAssets, true);
  assert.equal(catalogue.artAndRulesProjectionShareCoordinateSystem, true);
  assert.equal(catalogue.trainingTruth, false);
});

// ── 2. Lost Temple binding: classes, contours, authority ──────────────────
const binding = getOfficialCompetitiveMapSemanticGeometryV1(
  catalogue, "sc1_lost_temple_v1");

check("lost_temple_binding_verifies_and_rebuilds", () => {
  assert.equal(verifyOfficialCompetitiveMapSemanticGeometryBindingV1(binding),
    true);
  const rebuilt = createOfficialCompetitiveMapSemanticGeometryBindingV1({
    ...binding,
    schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
  });
  assert.equal(rebuilt.bindingHash, binding.bindingHash);
});

const byClass = (klass) => binding.regions.filter((entry) => (
  entry.semanticClass === klass));

check("lost_temple_class_denominator", () => {
  const counts = Object.fromEntries(SEMANTIC_TERRAIN_CLASSES_V1.map((klass) => [
    klass, byClass(klass).length,
  ]));
  assert.ok(counts.impassable_water + counts.impassable_void >= 4,
    `water/void regions: ${JSON.stringify(counts)}`);
  assert.ok(counts.standable_high_ground >= 3, "high ground regions");
  assert.ok(counts.cliff_edge >= 3, "cliff edges");
  assert.ok(counts.ramp_access >= 2, "ramp connectors");
  assert.ok(counts.grass_sight >= 4, "grass/sight regions");
  assert.ok(counts.ordinary_cover >= 2, "ordinary cover regions");
  return counts;
});

check("contours_are_never_axis_aligned_rectangles", () => {
  for (const region of binding.regions) {
    if (region.geometry.kind !== "polygon") continue;
    const ring = region.geometry.rings[0];
    assert.ok(ring.length >= 5,
      `${region.regionId}: ${ring.length} vertices is rectangle-class`);
    const hasAngledEdge = ring.some((point, index) => {
      const next = ring[(index + 1) % ring.length];
      return point.x !== next.x && point.y !== next.y;
    });
    assert.ok(hasAngledEdge,
      `${region.regionId}: every edge is axis-aligned (rectangle family)`);
  }
});

check("ramps_link_to_standable_high_ground", () => {
  for (const ramp of byClass("ramp_access")) {
    const target = binding.regions.find((entry) => (
      entry.regionId === ramp.linkedRegionId));
    assert.ok(target, `${ramp.regionId}: missing link target`);
    assert.equal(target.semanticClass, "standable_high_ground");
    assert.deepEqual(ramp.geometry.connects, ["ground", "high"]);
    assert.ok(ramp.geometry.widthNormalized > 0);
  }
});

check("cliff_edges_link_to_their_high_ground", () => {
  for (const cliff of byClass("cliff_edge")) {
    const target = binding.regions.find((entry) => (
      entry.regionId === cliff.linkedRegionId));
    assert.ok(target, `${cliff.regionId}: missing link target`);
    assert.equal(target.semanticClass, "standable_high_ground");
    assert.ok(cliff.geometry.path.length >= 2);
  }
});

check("class_separation_water_never_overlaps_standable_or_cover", () => {
  const audit = auditSemanticGeometryClassSeparationV1(binding);
  assert.equal(audit.overlapFree, true,
    `overlaps: ${audit.violations.join(", ")}`);
});

// ── 3. Art pairing: real asset, real pixel size ───────────────────────────
check("art_asset_exists_and_pixel_size_matches_png_header", () => {
  const filename = path.join(ROOT, binding.art.assetPath);
  const bytes = readFileSync(filename);
  assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG");
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  assert.equal(width, binding.art.pixelSize.width);
  assert.equal(height, binding.art.pixelSize.height);
  return { pixelSize: `${width}x${height}` };
});

check("coordinate_transform_is_single_shared_system", () => {
  assert.equal(binding.normalizedSpace.width, 1000);
  assert.equal(binding.normalizedSpace.height, 1000);
  assert.equal(binding.normalizedSpace.origin, "bottom_left");
  assert.equal(binding.art.origin, "top_left");
  assert.equal(binding.battlefield.origin, "bottom_left");
  assert.equal(binding.battlefield.widthInches, 54);
  assert.equal(binding.battlefield.heightInches, 36);
  // Art aspect 1536:1024 == board aspect 54:36 == 3:2: uniform scale, no skew.
  assert.ok(Math.abs(
    binding.art.pixelSize.width / binding.art.pixelSize.height
      - binding.battlefield.widthInches / binding.battlefield.heightInches)
    < 1e-9, "art and board aspect must match for a skew-free transform");
});

// ── 4. Alignment receipt: normalized -> pixel -> inch evidence ────────────
const receipt = createSemanticGeometryAlignmentReceiptV1(binding);

check("alignment_receipt_samples_vertices_and_midpoints", () => {
  assert.equal(receipt.demonstratesNormalizedPixelInchMapping, true);
  assert.equal(receipt.allSamplePixelsInsideArt, true);
  assert.ok(receipt.maxRoundtripErrorNormalized <= 0.01,
    `roundtrip ${receipt.maxRoundtripErrorNormalized}`);
  const vertexSamples = receipt.samples.filter((entry) => (
    entry.sampleKind === "vertex")).length;
  const declaredVertices = binding.regions.reduce((sum, region) => sum + (
    region.geometry.kind === "polygon"
      ? region.geometry.rings.reduce((inner, ring) => inner + ring.length, 0)
      : region.geometry.path.length), 0);
  assert.equal(vertexSamples, declaredVertices);
  assert.ok(receipt.samples.some((entry) => entry.sampleKind === "edge_midpoint"));
  return { samples: receipt.sampleCount, vertices: vertexSamples };
});

check("alignment_anchor_temple_plateau_vertex_maps_through_all_spaces", () => {
  // R6: the plateau region was re-authored from segmentation as
  // `central_temple_mound`; its ring vertex (512, 569) normalized must land at
  // pixel (786.432, 441.344) and inch (27.648, 20.484) — the exact transform
  // the overlay and any future Rules projection both consume.
  const vertex = binding.regions.find((entry) => (
    entry.regionId === "central_temple_mound")).geometry.rings[0][1];
  assert.deepEqual(vertex, { x: 512, y: 569 });
  const pixel = normalizedToArtPixelV1(vertex, binding);
  const inches = normalizedToInchesV1(vertex, binding);
  assert.deepEqual(pixel, { x: 786.432, y: 441.344 });
  assert.deepEqual(inches, { x: 27.648, y: 20.484 });
  return { normalized: vertex, pixel, inches };
});

check("alignment_receipt_records_ambiguities_verbatim", () => {
  assert.ok(receipt.ambiguities.length >= 3);
  assert.deepEqual(receipt.ambiguities, binding.review.ambiguities);
  assert.ok(receipt.ambiguities.some((entry) => entry.includes("void")),
    "void absorption must be disclosed");
  assert.ok(receipt.ambiguities.some((entry) => entry.includes("temple")),
    "temple plateau uncertainty must be disclosed");
});

check("region_areas_are_physical_and_sane", () => {
  const water = receipt.totalsByClass.impassable_water;
  const highGround = receipt.totalsByClass.standable_high_ground;
  assert.ok(water.areaSquareInches > 50, `water ${water.areaSquareInches}in²`);
  assert.ok(highGround.areaSquareInches > 10,
    `high ground ${highGround.areaSquareInches}in²`);
  const plateau = receipt.regionSummaries.find((entry) => (
    entry.regionId === "central_temple_mound"));
  // R6: the mound top is the measured light-dirt component (≈9.1 in²);
  // topology's old rectangle claimed 42 in² — the mask-following ring must
  // stay far below that over-claim.
  assert.ok(plateau.areaSquareInches > 6 && plateau.areaSquareInches < 42,
    `plateau ${plateau.areaSquareInches}in²`);
  return { waterIn2: water.areaSquareInches,
    highGroundIn2: highGround.areaSquareInches,
    plateauIn2: plateau.areaSquareInches };
});

check("receipt_authority_flags", () => {
  assert.equal(receipt.runtimePixelInferenceUsed, false);
  assert.equal(receipt.rulesAuthority, false);
  assert.equal(receipt.trainingTruth, false);
});

// ── 5. Rejection paths fail closed ────────────────────────────────────────
check("pixel_inference_binding_rejected", () => {
  assert.throws(() => createOfficialCompetitiveMapSemanticGeometryBindingV1({
    ...binding,
    schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
    runtimePixelInferenceAllowed: true,
  }), /SEMANTIC_GEOMETRY_BINDING_AUTHORITY_FLAGS_INVALID/u);
});
check("unknown_seed_lookup_fails_closed", () => {
  // 254-R7 follow-up: every real seed is now authored, so the fail-closed
  // probe uses a seed id outside the programme.
  assert.throws(() => getOfficialCompetitiveMapSemanticGeometryV1(
    catalogue, "sc1_not_a_real_map_v1"),
    /SEMANTIC_GEOMETRY_BINDING_UNKNOWN/u);
});
check("tampered_binding_hash_rejected", () => {
  const tampered = { ...binding,
    regions: binding.regions.map((region, index) => index === 0
      ? { ...region, label: "tampered" } : region) };
  assert.throws(() => verifyOfficialCompetitiveMapSemanticGeometryBindingV1(
    tampered), /SEMANTIC_GEOMETRY_BINDING_HASH_INVALID/u);
});

console.log(JSON.stringify({
  ok: true,
  slice: "ticket-24-slice-254r3",
  checks: checks.length,
  authoredMaps: catalogue.counts.authored,
  pendingMaps: catalogue.counts.pending,
  lostTempleRegions: binding.regions.length,
  lostTempleRegionClasses: binding.counts.byClass,
  bindingHash: binding.bindingHash,
  receiptHash: receipt.receiptHash,
  alignmentSamples: receipt.sampleCount,
  maxRoundtripErrorNormalized: receipt.maxRoundtripErrorNormalized,
  artPixelSize: binding.art.pixelSize,
  providerCalls: 0,
}, null, 2));
