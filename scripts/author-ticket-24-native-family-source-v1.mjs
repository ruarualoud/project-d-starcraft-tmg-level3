#!/usr/bin/env node
// Shared offline family replacement, NOT compiler/task/Room admission.
// Preserve unrelated source objects, retire linked children of replaced bodies.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { authorNativeArtTerrainFamilyV1 } from
  "./support/native-art-terrain-family-authoring-v1.mjs";
import { buildMapRegions, buildMapRawBinding, auditMapSourceSimpleRingsV1,
  runMapMeasures } from
  "./support/ticket-24-slice-254r8-4-map-authoring-v1.mjs";
import { createNativePairedBoundaryProposalPredicateV1 } from
  "./support/native-art-paired-boundary-proposal-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1,
  auditSemanticGeometryClassSeparationV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [parentFile, inventoryFile, outputArg, version] = process.argv.slice(2);
const accessesOnly = process.argv.includes("--accesses-only");
const inside = filename => {
  assert.ok(typeof filename === "string" && filename.length > 0);
  const result = path.resolve(root, filename);
  assert.ok(result.startsWith(root + path.sep), "NATIVE_SOURCE_PATH_OUTSIDE_WORKTREE");
  return result;
};
assert.match(version ?? "", /^\d+\.\d+\.\d+$/u, "NEW_CANDIDATE_VERSION_REQUIRED");
const parent = JSON.parse(await readFile(inside(parentFile), "utf8"));
assert.notEqual(parent.version, version, "CANDIDATE_VERSION_MUST_CHANGE");
const { ART_INVENTORY: inventory } = await import(pathToFileURL(inside(inventoryFile)));
const artBytes = await readFile(inside(parent.art.assetPath.replace(/^\//u, "")));
const art = { ...parent.art, sha256: createHash("sha256").update(artBytes).digest("hex") };
const authored = authorNativeArtTerrainFamilyV1({ art, seedId: parent.seedId, inventory });
// Replacement is explicit in the annotation data; a partial family cannot
// silently erase every object of its class.
const replacing = new Set(accessesOnly ? [] : inventory.sourceClassesReplaced ?? []);
const explicitReplacementIds = accessesOnly ? null : inventory.sourceRegionIdsReplaced;
if (explicitReplacementIds) {
  assert.ok(Array.isArray(explicitReplacementIds) && explicitReplacementIds.length > 0,
    "EXPLICIT_NATIVE_REPLACEMENT_IDS_REQUIRED");
  assert.equal(new Set(explicitReplacementIds).size, explicitReplacementIds.length,
    "EXPLICIT_NATIVE_REPLACEMENT_IDS_DUPLICATE");
  for (const id of explicitReplacementIds) {
    assert.ok(replacing.has(parent.regions.find(r => r.regionId === id)?.semanticClass),
      "EXPLICIT_NATIVE_REPLACEMENT_PARENT_MISSING_OR_CLASS_MISMATCH");
  }
}
if (accessesOnly) {
  assert.ok(authored.ramps.length > 0, "EXPLICIT_NATIVE_ACCESSES_REQUIRED");
  for (const ramp of authored.ramps) {
    assert.equal(parent.regions.find(r => r.regionId === ramp.linked)?.semanticClass,
      "standable_high_ground", "NATIVE_ACCESS_PARENT_TARGET_MISSING");
    const previous = parent.regions.find(r => r.regionId === ramp.regionId);
    assert.ok(!previous || previous.semanticClass === "ramp_access",
      "NATIVE_ACCESS_REPLACEMENT_IS_NOT_ACCESS");
  }
} else {
  assert.ok(replacing.size > 0, "EXPLICIT_REPLACEMENT_CLASSES_REQUIRED");
  assert.ok(authored.regions.filter(r => r.kind === "hand")
    .every(r => replacing.has(r.semanticClass)), "FAMILY_REPLACEMENT_CLASS_MISMATCH");
}
const removedIds = new Set(accessesOnly ? authored.ramps.map(r => r.regionId)
  : explicitReplacementIds ?? parent.regions.filter(r => replacing.has(r.semanticClass)).map(r => r.regionId));
const removed = parent.regions.filter(r => removedIds.has(r.regionId)
  || !accessesOnly && removedIds.has(r.linkedRegionId));
const removedWithChildren = new Set(removed.map(r => r.regionId));
const retained = parent.regions.filter(r => !removedWithChildren.has(r.regionId));
const measures = {};
const proposedById = new Map(authored.regions.map(region => [region.regionId, region]));
const steps = (accessesOnly ? [] : authored.regions).map(step => {
  const reference = inventory.regions.find(r => r.sourceRegionId === step.regionId);
  const negatives = reference?.pairedNegativeSourceRegionIds ?? [];
  if (!negatives.length) return step;
  const negativeNormalizedPolygons = negatives.map(id => {
    // Same-candidate reviewed negatives take precedence over the old source.
    // Otherwise a corrected prop would still carve its historical footprint
    // out of the new high, making the family internally inconsistent.
    const region = proposedById.get(id) ?? parent.regions.find(r => r.regionId === id);
    const rings = region?.rings ?? (region?.geometry.kind === "polygon" ? region.geometry.rings : null);
    assert.ok(rings, "REVIEWED_PAIRED_NEGATIVE_SOURCE_MISSING");
    assert.ok(region.semanticClass.startsWith("impassable_"), "PAIRED_NEGATIVE_CLASS_INVALID");
    return rings;
  });
  measures[step.regionId] = {
    text: "Native reviewed body minus explicitly reviewed source negatives; no colour inference",
    fn: createNativePairedBoundaryProposalPredicateV1({
      pixelRings: reference.pixelRings ?? [reference.pixelRing], pixelSize: art.pixelSize,
      negativeNormalizedPolygons,
      negativeBoundaryPaddingNormalized: inventory.pairedBoundaryPaddingNormalized ?? 0,
    }), pick: [0], names: [step.regionId],
    // These are reviewed negative boundaries, not noisy colour segmentation.
    // Majority cleanup can fill the exclusions back in; DP shortcuts can cross
    // them even when the mask is correct. Preserve this trace and let the
    // public continuous source-separation check judge the result.
    cleanPasses: 0, epsilon: 0,
  };
  return { kind: "measured", measureKey: step.regionId,
    semanticClass: step.semanticClass, rulesSemantics: step.rulesSemantics,
    ...(step.rasterResolutionMilliInches ? {
      rasterResolutionMilliInches: step.rasterResolutionMilliInches } : {}),
    reviewNote: "Whole native body / reviewed common boundary proposal; not physical clearance or ART approval." };
});
const spec = { ...parent, art, bindingVersion: version, measures,
  regions: steps, ramps: authored.ramps,
  review: { ...parent.review, authoredAt: "2026-10-05",
    author: "codex-native-family-review", method: "native_family_isolated_candidate" },
  ambiguities: [...parent.review.ambiguities,
    accessesOnly
      ? "Access-only native proposal; every polygon/rim and unrelated access retained, no remeasurement or source classification change."
      : `Isolated replacement of ${[...replacing].join(",")}; old linked ramps/rims retired, not guessed or reused.`,
    "Native body source only: complete artwork, physical topology, official tasks and legal Room acceptance remain unproved.",
  ],
};
const output = inside(outputArg);
await mkdir(output, { recursive: true });
const measured = Object.keys(measures).length ? runMapMeasures(spec) : {};
await writeFile(path.join(output, "measurement-snapshot.json"), JSON.stringify({
  schema: "ticket24_native_family_paired_boundary_measurements_v1",
  seedId: parent.seedId, version, artSha256: art.sha256, inventoryFile,
  measurements: measured, rulesAuthority: false,
}, null, 2) + "\n");
// Preserve every reviewed body: split bodies need an explicit new inventory,
// never silently keep only the largest component.
for (const [id, result] of Object.entries(measured)) {
  assert.equal(result.components.length, 1, `PAIRED_NATIVE_BODY_COMPONENT_COUNT:${id}`);
}
const newRegions = buildMapRegions(spec, measured);
const simpleRings = auditMapSourceSimpleRingsV1(newRegions);
await writeFile(path.join(output, "simple-ring-preflight.json"), JSON.stringify(simpleRings, null, 2) + "\n");
assert.ok(simpleRings.certified, "NATIVE_FAMILY_SOURCE_RING_NOT_SIMPLE");
const raw = buildMapRawBinding(spec, [...retained, ...newRegions]);
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
const separation = auditSemanticGeometryClassSeparationV1(binding);
assert.deepEqual(binding.regions.filter(r => !newRegions.some(n => n.regionId === r.regionId)),
  retained, "UNRELATED_SOURCE_OBJECT_DRIFT");
await writeFile(path.join(output, "layer-b-binding.json"), JSON.stringify(binding, null, 2) + "\n");
const report = { schema: "ticket24_native_family_isolated_source_v1", seedId: parent.seedId,
  authorMode: accessesOnly ? "explicit_native_access_only" : "native_family_replacement",
  familyId: inventory.familyId, parentFile, parentBindingHash: parent.bindingHash,
  inventoryFile, bindingHash: binding.bindingHash, sourceGeometryHash: binding.geometryHash,
  version, replacedSemanticClasses: [...replacing], retiredRegionIds: [...removedWithChildren],
  explicitReplacementRegionIds: explicitReplacementIds ?? null,
  retainedRegionCount: retained.length, allUnrelatedSourceObjectsEqual: true,
  newRegionCount: newRegions.length, simpleRingsCertified: simpleRings.certified,
  pairedBoundaryMeasureCount: Object.keys(measures).length,
  pairedBoundaryContourPolicy: "unsmoothed_unsimplified_grid_trace_v1",
  pairedBoundaryPaddingNormalized: inventory.pairedBoundaryPaddingNormalized ?? 0,
  sourceSeparation: separation, actualCompiledGeometryAvailable: false,
  actualRulesExecuted: false, oldAccessesReused: false, newAccessesInferred: false,
  explicitNativeAccessCount: authored.ramps.length,
  parentSurfaceGeometryPreserved: accessesOnly,
  pixelRemeasurementExecuted: Object.keys(measures).length > 0,
  fullArtworkAccepted: false, formalRoomAccepted: false, providerCalls: 0 };
await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ seedId: parent.seedId, newRegionCount: newRegions.length,
  retainedRegionCount: retained.length, sourceSeparationViolationCount: separation.violations.length,
  bindingFile: path.relative(root, path.join(output, "layer-b-binding.json")),
  actualCompiledGeometryAvailable: false }));
