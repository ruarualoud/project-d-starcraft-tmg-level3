#!/usr/bin/env node
// Regression for the captured Daybreak native authoring mask only.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { measureComponents, ringAreaNorm2 } from
  "./support/ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import { auditMapSourceSimpleRingsV1 } from
  "./support/ticket-24-slice-254r8-4-map-authoring-v1.mjs";

const input = JSON.parse(await readFile(process.argv[2], "utf8"));
assert.equal(input.grid, 200);
const grid = new Uint8Array(40000);
for (const cell of input.cells) grid[cell] = 1;
const components = measureComponents(grid, { epsilon: 0, minCells: 1,
  minHoleCells: 1, boundaryPolicy: "cell_edges_v1" });
assert.equal(components.length, input.expectedComponentCount);
const regions = components.map((component, index) => ({ regionId: `captured-${index}`,
  geometry: { kind: "polygon", rings: [component.outer, ...component.holes] } }));
const preflight = auditMapSourceSimpleRingsV1(regions);
assert.equal(preflight.certified, true, JSON.stringify(preflight.issues));
const area = components.reduce((sum, component) => sum + ringAreaNorm2(component.outer)
  - component.holes.reduce((holes, ring) => holes + ringAreaNorm2(ring), 0), 0);
assert.equal(area, input.cells.length * 25, "cell-edge contours preserve occupied area");
console.log(JSON.stringify({ passed: true, components: components.length,
  cells: input.cells.length, area, simpleRings: preflight.certified,
  scope: "captured_native_authoring_mask_only", rulesAuthority: false }));
