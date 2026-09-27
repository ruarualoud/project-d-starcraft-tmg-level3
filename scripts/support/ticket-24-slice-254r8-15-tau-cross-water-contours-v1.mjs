#!/usr/bin/env node

// Author a static art-aligned Tau Cross water binding. This script is offline:
// the emitted binding contains polygons only, with no runtime pixel inference.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import v3 from "../../content/competitive-map-semantic-geometry/r8-maps/tau-cross-semantic-geometry-v3.mjs";
import {
  cleanGridMajority, loadPng, measureComponents, rgbToHsv,
} from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ART = "assets/client/battlefield/maps/brood-war/tau-cross-display-v3.png";
const BRIDGE_OVERLAY =
  "assets/client/battlefield/maps/brood-war/tau-cross-north-bridge-overlay-v1.png";
const BRIDGE_OVERLAY_SHA256 =
  "3611f740398f59a08f5076392241b9636d9470aaff20bef6f70478920555ec48";
const OUTPUT = path.join(ROOT,
  "build/ticket-24-slice-254r8-15-tau-cross-candidate-v1/tau-cross-semantic-geometry-v4.mjs");
const GRID = 200;
const image = loadPng(ART);
assert.equal(createHash("sha256").update(readFileSync(path.join(ROOT, ART)))
  .digest("hex"), v3.art.sha256, "frozen art changed");
assert.equal(createHash("sha256").update(readFileSync(path.join(ROOT,
  BRIDGE_OVERLAY))).digest("hex"), BRIDGE_OVERLAY_SHA256,
"bridge overlay changed");

// The original texture-band predicate admitted dry, low-saturation stone.
// Mean saturation on each 5x5 normalized cell separates the blue river from
// floor texture. Components are reviewed against the X-river and bridges;
// dark south-centre pits and side decorations are intentionally excluded.
const grid = new Uint8Array(GRID * GRID);
for (let gy = 0; gy < GRID; gy += 1) {
  for (let gx = 0; gx < GRID; gx += 1) {
    let saturation = 0;
    let count = 0;
    for (let y = Math.floor(gy * image.height / GRID);
      y < Math.floor((gy + 1) * image.height / GRID); y += 1) {
      for (let x = Math.floor(gx * image.width / GRID);
        x < Math.floor((gx + 1) * image.width / GRID); x += 1) {
        const pixel = (y * image.width + x) * 4;
        saturation += rgbToHsv(image.data[pixel], image.data[pixel + 1],
          image.data[pixel + 2]).s;
        count += 1;
      }
    }
    const normalizedX = (gx + 0.5) * 1000 / GRID;
    const normalizedY = 1000 - (gy + 0.5) * 1000 / GRID;
    // v3 art explicitly repaints the central bridge/land strip. Its dry
    // dark-blue pixels can still exceed the saturation threshold; preserve
    // the reviewed physical strip instead of letting it rejoin the river.
    const centreLand = normalizedX >= 465 && normalizedX <= 550
      && normalizedY >= 480 && normalizedY <= 522.5;
    // Proving Grounds places a real 32 mm objective at (27,24) inches, in
    // the original north river. A visible deck must be added to the art before
    // promotion; this quarantined candidate measures the required dry deck.
    const northBridge = normalizedX >= 435 && normalizedX <= 565
      && normalizedY >= 635 && normalizedY <= 700;
    grid[gy * GRID + gx] = Number(!centreLand && !northBridge
      && saturation / count >= 0.7);
  }
}
const components = measureComponents(cleanGridMajority(grid), {
  minCells: 100, epsilon: 8,
});
function ringArea(ring) {
  return Math.abs(ring.reduce((sum, point, index) => {
    const next = ring[(index + 1) % ring.length];
    return sum + point[0] * next[1] - next[0] * point[1];
  }, 0) / 2);
}
const selected = [
  [0, 899, "river_southeast_basin"],
  [1, 837, "river_southwest_basin"],
  [9, 149, "river_north_center_lower"],
  [10, 141, "river_north_center_upper"],
  [4, 190, "river_north_tip"],
  [5, 180, "river_east_branch"],
  [7, 168, "river_west_branch"],
];
const water = selected.map(([index, expectedCells, regionId]) => {
  const component = components[index];
  assert.equal(component?.size, expectedCells,
    `${regionId}: reviewed component drift`);
  return {
    regionId,
    label: regionId.replaceAll("_", " "),
    semanticClass: "impassable_water",
    rulesSemantics: "blocks_movement_and_placement",
    artEvidence: `tau-cross-display-v3.png: 200-cell mean saturation >= 0.7; reviewed component #${index}, ${expectedCells} cells`,
    reviewNote: "Art-aligned blue river; wooden bridges and dry centre strip remain walkable. Unselected blue decorations are not promoted to water.",
    linkedRegionId: null,
    geometry: { kind: "polygon", rings: [component.outer,
      ...component.holes.filter((ring) => ring.length >= 3
        && ringArea(ring) >= 25)] },
  };
});
const nonWaterOrCentre = v3.regions.filter((region) =>
  region.semanticClass !== "impassable_water"
    || region.regionId === "river_center_pool_south")
  .map((region) => {
    if (!region.regionId.startsWith("river_center_pool_")) return region;
    const revised = structuredClone(region);
    revised.geometry.rings = revised.geometry.rings.map((ring) => ring.map(
      ([x, y]) => [x, region.regionId.endsWith("_north") && y === 518
        ? 521 : region.regionId.endsWith("_south") && y >= 479
          ? 479 : y]));
    revised.reviewNote += " | v4: shoreline moved at most 3 normalized units (~3 art px), within the contour tolerance, so the official 32 mm centre marker clears the conservative 0.25in Rules cells.";
    return revised;
  });
assert.equal(v3.regions.length - nonWaterOrCentre.length, 12,
  "old measured-water region denominator changed");
const v4 = {
  ...v3,
  version: "4.0.0",
  art: { ...v3.art, overlays: [{
    overlayId: "tau_cross_proving_grounds_north_bridge_v1",
    assetPath: `/${BRIDGE_OVERLAY}`,
    sha256: BRIDGE_OVERLAY_SHA256,
    rectangleNormalized: { xMin: 435, xMax: 565, yMin: 635, yMax: 700 },
  }] },
  regions: [...water, ...nonWaterOrCentre],
  review: {
    ...v3.review,
    authoredAt: "2026-09-27",
    author: "project-d-map-repair",
    method: "frozen_art_cell_mean_saturation_reviewed_water_v1",
    contourToleranceNormalized: 8,
    ambiguities: [
      "The seven reviewed river components follow the Tau Cross X topology; the dry corridor at x435..565,y635..700 is paired with the SHA-pinned transparent Proving Grounds bridge overlay. The v3 centre-land repaint is excluded from saturation classification; the old north-pool polygon is removed because it overlaps the newly measured north river. The south-pool shoreline moves by at most 3 art pixels within contour tolerance for the official 32 mm marker disc under 0.25in Rules cells.",
      "Five dark-blue side/pit components are visual decoration or dry cavities, not river; this classification needs full-size visual acceptance before registration.",
      "200-grid contours have roughly 5 normalized-unit resolution. The original map art and official mission/deployment coordinates are unchanged.",
    ],
  },
};
createOfficialCompetitiveMapSemanticGeometryBindingV1(v4);
mkdirSync(path.dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT,
  "// Ticket 24 / Slice 254-R8-15 — Tau Cross art-aligned water geometry v4.\n"
  + "// Generated offline by scripts/support/ticket-24-slice-254r8-15-tau-cross-water-contours-v1.mjs.\n"
  + "// The v3 art and geometry remain immutable history.\n\n"
  + `export const TAU_CROSS_SEMANTIC_GEOMETRY_V4 = Object.freeze(${JSON.stringify(v4, null, 2)});\n\n`
  + "export default TAU_CROSS_SEMANTIC_GEOMETRY_V4;\n");
console.log(JSON.stringify({ output: OUTPUT, artHash: v4.art.sha256,
  measuredWaterRegions: water.length, totalRegions: v4.regions.length }));
