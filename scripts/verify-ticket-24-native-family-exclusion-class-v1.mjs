#!/usr/bin/env node
// Concrete cross-class negative bug: a solid-only family must still inspect
// water explicitly forbidden by its exclusions. Reads saved cells, no Rules run.
import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { polygonUnion, rectangleUnion } from
  "./support/art-class-mask-boundary-review-v1.mjs";
import { ART_INVENTORY as rocks } from
  "./support/r8-4-map-specs/xelnaga-native-brown-rock-family-v3.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [outputArg] = process.argv.slice(2);
assert.ok(outputArg, "CONCRETE_BUG_OUTPUT_REQUIRED");
const output = path.resolve(root, outputArg);
assert.ok(output.startsWith(root + path.sep));
await mkdir(output, { recursive: true });
const bindingFile = "build/ticket-24-xelnaga-native-lowland-solids-source-v1/layer-b-binding.json";
const geometryFile = "build/ticket-24-xelnaga-native-lowland-solids-source-v1/compiled-geometry.json";
const binding = JSON.parse(await readFile(path.join(root, bindingFile), "utf8"));
const geometry = JSON.parse(await readFile(path.join(root, geometryFile), "utf8"));
const { width, height } = binding.art.pixelSize;
const toPixels = point => [point.x / 1000 * width, (1 - point.y / 1000) * height];
const waterSource = polygonUnion(width, height, binding.regions
  .filter(region => region.semanticClass === "impassable_water")
  .map(region => region.geometry.rings.map(ring => ring.map(toPixels))));
const waterActual = rectangleUnion(width, height, geometry.regions
  .filter(region => region.semanticClass === "impassable_water")
  .flatMap(region => region.footprintCells), binding.battlefield);
let point;
for (let y = 2; y < height - 2 && !point; y++) {
  for (let x = 2; x < width - 2; x++) {
    let covered = true;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const index = (y + dy) * width + x + dx;
      covered &&= waterSource[index] === 1 && waterActual[index] === 1;
    }
    if (covered) { point = [x, y]; break; }
  }
}
assert.ok(point, "SAVED_SOURCE_AND_ACTUAL_WATER_INTERIOR_REQUIRED");
const [x, y] = point;
const negativeRing = [[x - 1, y - 1], [x + 2, y - 1],
  [x + 2, y + 2], [x - 1, y + 2]];
const negative = polygonUnion(width, height, [[negativeRing]]);
const expectedSourcePixels = negative.reduce((n, value, i) => n + value * waterSource[i], 0);
const expectedActualPixels = negative.reduce((n, value, i) => n + value * waterActual[i], 0);
assert.equal(expectedSourcePixels, 9);
assert.equal(expectedActualPixels, 9);
const fixture = { ...rocks, familyId: "concrete_solid_family_water_exclusion_bug",
  regions: [rocks.regions[0]], exclusions: [{ regionId: "real_water_negative",
    pixelRing: negativeRing, forbiddenSemanticClasses: ["impassable_water"] }] };
const inventoryFile = path.join(output, "inventory.mjs");
await writeFile(inventoryFile, `// Generated concrete negative-case data.\nexport const ART_INVENTORY = ${JSON.stringify(fixture)};\n`);
const child = spawnSync(process.execPath, [
  "scripts/verify-ticket-24-native-floor-family-v1.mjs", bindingFile, geometryFile,
  path.relative(root, inventoryFile), path.relative(root, path.join(output, "family")),
], { cwd: root, encoding: "utf8", timeout: 60000 });
assert.ifError(child.error);
const report = JSON.parse(await readFile(path.join(output, "family/report.json"), "utf8"));
const result = { schema: "ticket24_native_family_cross_class_exclusion_bug_v1",
  bindingFile, geometryFile, bindingHash: binding.bindingHash,
  actualGeometryHash: geometry.semanticRulesGeometryHash,
  positiveClass: fixture.regions[0].expectedSemanticClass,
  excludedClass: "impassable_water", nativeNegativeRing: negativeRing,
  expectedSourcePixels, expectedActualPixels, actualNegative: report.negatives[0],
  childExitCode: child.status, familyCertified: report.certified,
  sharedNegativeCorrect: child.status === 1 && report.certified === false
    && report.negatives[0].sourceCovered === expectedSourcePixels
    && report.negatives[0].actualCovered === expectedActualPixels,
  sourceRecompiled: false, actualRulesReexecuted: false,
  fullArtworkAccepted: false, providerCalls: 0, roomMutations: 0 };
await writeFile(path.join(output, "report.json"), JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
assert.ok(result.sharedNegativeCorrect, "NATIVE_FAMILY_NEGATIVE_ONLY_CLASS_SILENTLY_UNCHECKED");
