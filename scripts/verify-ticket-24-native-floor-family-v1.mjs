#!/usr/bin/env node
// Shared native-family source/cell coverage, parameterised by inventory and
// saved binding/cells. Exclusions inspect their own classes, not only positives.
// Does not infer terrain from colour, execute Rules or certify all ART families.
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { polygonUnion, rectangleUnion, boundary, squaredDistances } from
  "./support/art-class-mask-boundary-review-v1.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [bindingArg, geometryArg, inventoryArg, outputArg] = process.argv.slice(2);
const inside = arg => {
  assert.ok(typeof arg === "string");
  const file = path.resolve(root, arg);
  assert.ok(file.startsWith(root + path.sep)); return file;
};
const binding = JSON.parse(await readFile(inside(bindingArg), "utf8"));
// Source-only evidence is explicit, never an old geometry substituted under
// the new binding when a genuine source conflict prevents compilation.
const sourceOnly = geometryArg === "--source-only";
const geometry = sourceOnly ? null : JSON.parse(await readFile(inside(geometryArg), "utf8"));
const { ART_INVENTORY: inventory } = await import(pathToFileURL(inside(inventoryArg)));
assert.equal(binding.seedId, inventory.seedId);
if (geometry) assert.equal(binding.bindingHash, geometry.bindingHash);
assert.deepEqual(binding.art.pixelSize, inventory.pixelSize);
assert.equal(inventory.pixelOrigin, "top_left");
const { width, height } = inventory.pixelSize;
const px = p => [p.x / 1000 * width, (1 - p.y / 1000) * height];
const classes = new Map();
const semanticClasses = new Set([
  ...inventory.regions.map(reference => reference.expectedSemanticClass),
  ...(inventory.exclusions ?? []).flatMap(reference => reference.forbiddenSemanticClasses),
]);
for (const semanticClass of semanticClasses) {
  classes.set(semanticClass, {
    source: polygonUnion(width, height, binding.regions.filter(r =>
      r.semanticClass === semanticClass && r.geometry.kind === "polygon")
      .map(r => r.geometry.rings.map(ring => ring.map(px)))),
    actual: geometry ? rectangleUnion(width, height, geometry.regions.filter(r =>
      r.semanticClass === semanticClass).flatMap(r => r.footprintCells), binding.battlefield) : null,
  });
}
const rows = inventory.regions.map(reference => {
  const rings = reference.pixelRings ?? [reference.pixelRing];
  const expected = polygonUnion(width, height, [rings]);
  const distances = squaredDistances(boundary(expected, width, height), width, height);
  const masks = classes.get(reference.expectedSemanticClass);
  const row = { regionId: reference.regionId, pixels: 0,
    sourceCovered: 0, actualCovered: geometry ? 0 : null,
    sourceDeepMissing: 0, actualDeepMissing: geometry ? 0 : null };
  for (let i = 0; i < expected.length; i++) {
    if (!expected[i]) continue;
    row.pixels++; row.sourceCovered += masks.source[i];
    if (geometry) row.actualCovered += masks.actual[i];
    if (distances[i] > binding.review.contourToleranceNormalized ** 2) {
      row.sourceDeepMissing += masks.source[i] ? 0 : 1;
      if (geometry) row.actualDeepMissing += masks.actual[i] ? 0 : 1;
    }
  }
  assert.ok(row.pixels > 0);
  row.sourceCoverageFraction = row.sourceCovered / row.pixels;
  row.actualCoverageFraction = geometry ? row.actualCovered / row.pixels : null;
  return row;
});
const negatives = (inventory.exclusions ?? []).map(reference => {
  const expected = polygonUnion(width, height, [[reference.pixelRing]]);
  const row = { regionId: reference.regionId, sourceCovered: 0, actualCovered: geometry ? 0 : null };
  for (let i = 0; i < expected.length; i++) {
    if (!expected[i]) continue;
    row.sourceCovered += reference.forbiddenSemanticClasses.some(c => classes.get(c)?.source[i]) ? 1 : 0;
    if (geometry) row.actualCovered += reference.forbiddenSemanticClasses.some(c => classes.get(c)?.actual?.[i]) ? 1 : 0;
  }
  return row;
});
const certified = rows.every(row => row.sourceDeepMissing === 0 && (!geometry || row.actualDeepMissing === 0))
  && negatives.every(row => row.sourceCovered === 0 && (!geometry || row.actualCovered === 0));
const report = { schema: "ticket24_native_terrain_family_regression_v1", familyId: inventory.familyId,
  bindingHash: binding.bindingHash, geometryHash: geometry?.semanticRulesGeometryHash ?? null,
  certifiedScope: geometry ? "source_and_actual_family_coverage" : "source_only_family_coverage",
  actualCompiledCandidateAvailable: Boolean(geometry),
  independentNativeReference: inventoryArg, toleranceNormalized: binding.review.contourToleranceNormalized,
  inspectedSemanticClasses: [...semanticClasses],
  rows, negatives, certified, referenceDoesNotIndependentlyCertifyArtwork: true,
  wholeArtworkAccepted: false, actualRulesExecuted: false, roomMutations: 0, providerCalls: 0 };
await mkdir(inside(outputArg), { recursive: true });
await writeFile(path.join(inside(outputArg), "report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
if (!certified) process.exitCode = 1;
