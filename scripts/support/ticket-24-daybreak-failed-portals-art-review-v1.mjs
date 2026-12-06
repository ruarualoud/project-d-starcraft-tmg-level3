#!/usr/bin/env node

// Diagnostic image only. It overlays authored rule contours and the small
// disconnected raster components on the frozen art; it does not edit either.
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { DAYBREAK_SEMANTIC_GEOMETRY_V4 as raw } from
  "../../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-candidate-v4.mjs";
import { DAYBREAK_SEMANTIC_GEOMETRY_V5 as rawV5 } from
  "../../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-candidate-v5.mjs";
import { DAYBREAK_SEMANTIC_GEOMETRY_V7 as rawV7 } from
  "../../content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-candidate-v7.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const version = process.argv.includes("--v7") ? 7
  : process.argv.includes("--v5") ? 5 : 4;
const binding = version === 7 ? rawV7 : version === 5 ? rawV5 : raw;
const { width, height } = binding.art.pixelSize;
const board = binding.battlefield;
const reportFile = path.join(ROOT,
  version === 5
    ? "build/ticket-24-semantic-source-topology-v5-candidate-v1/source-topology-report.json"
    : "build/ticket-24-semantic-source-topology-v1/source-topology-report.json");
const report = version === 7 ? null : JSON.parse(await readFile(reportFile, "utf8"));
const daybreak = report?.maps.find((map) => map.slug === "daybreak");
if (version !== 7 && (!daybreak || daybreak.sourceModule
  !== `content/competitive-map-semantic-geometry/r8-maps/daybreak-semantic-geometry-candidate-v${version}.mjs`)) {
  throw new Error(`Daybreak v${version} topology report is stale or missing`);
}
const outputFile = path.join(ROOT,
  version === 7
    ? "build/ticket-24-slice-254r8-16-daybreak-v7-local-ramp-v1/daybreak-v7-contours-art-review.png"
    : version === 5
    ? "build/ticket-24-semantic-source-topology-v5-candidate-v1/daybreak-high-contours-art-review.png"
    : "build/ticket-24-semantic-source-topology-v1/daybreak-failed-portals-art-review.png");
const pixelNorm = (point) => ({ x: point[0] / 1000 * width,
  y: (1 - point[1] / 1000) * height });
const pixelInches = (x, y) => ({ x: x / board.widthInches * width,
  y: (1 - y / board.heightInches) * height });
const esc = (value) => String(value).replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const suspectHighIds = version >= 5
  ? binding.regions.filter((region) => (
    region.semanticClass === "standable_high_ground"))
    .map((region) => region.regionId)
  : ["pad_center_west", "pad_center_east",
    "pad_center_north", "pad_south_center_2"];
const highOutlines = suspectHighIds.flatMap((id) => {
  const region = binding.regions.find((entry) => entry.regionId === id);
  if (!region) throw new Error(`missing Daybreak region ${id}`);
  return region.geometry.rings.map((ring, ringIndex) => {
    const points = ring.map((point) => {
      const p = pixelNorm(point);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(" ");
    return `<polygon points="${points}" fill="none"
      stroke="${ringIndex ? "#ffd166" : "#53dcff"}" stroke-width="3"
      stroke-dasharray="${ringIndex ? "8 6" : "none"}" />`;
  });
});
const rampIds = version >= 5
  ? binding.regions.filter((region) => region.semanticClass === "ramp_access")
    .map((region) => region.regionId)
  : ["ramp_pcw_east", "ramp_pce_west",
    "ramp_pnc2_south", "ramp_psc2_north"];
const rampLines = rampIds.flatMap((id) => {
  const region = binding.regions.find((entry) => entry.regionId === id);
  if (!region) throw new Error(`missing Daybreak ramp ${id}`);
  const points = region.geometry.path.map((point) => {
    const p = pixelNorm(point);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(" ");
  const label = pixelNorm(region.geometry.path[0]);
  return [
    `<polyline points="${points}" fill="none" stroke="#ff4fae"
      stroke-width="8" stroke-linecap="round" />`,
    `<text x="${label.x + 9}" y="${label.y - 9}" fill="#ffe2f1"
      font-size="17" font-weight="bold" font-family="Arial"
      paint-order="stroke" stroke="#06111d" stroke-width="5">${esc(id)}</text>`,
  ];
});
const fragments = (daybreak?.highGround || []).flatMap((region) => (
  region.components.slice(1).map((component) => {
    const b = component.boundsInches;
    const topLeft = pixelInches(b.xMin, b.yMax);
    const bottomRight = pixelInches(b.xMax, b.yMin);
    const label = `${region.regionId}: ${component.cellCount} cells`;
    return `<rect x="${topLeft.x.toFixed(1)}" y="${topLeft.y.toFixed(1)}"
      width="${(bottomRight.x - topLeft.x).toFixed(1)}"
      height="${(bottomRight.y - topLeft.y).toFixed(1)}"
      fill="#ffb020" fill-opacity="0.22" stroke="#ffb020"
      stroke-width="3" stroke-dasharray="8 5" />
      <text x="${topLeft.x.toFixed(1)}" y="${(topLeft.y - 8).toFixed(1)}"
        fill="#fff2c0" font-size="16" font-weight="bold"
        font-family="Arial" paint-order="stroke" stroke="#06111d"
        stroke-width="5">${esc(label)}</text>`;
  })));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}"
  height="${height}" viewBox="0 0 ${width} ${height}">
  <g>${[...highOutlines, ...rampLines, ...fragments].join("\n")}</g>
  <rect x="8" y="8" width="1160" height="35" fill="#06111d"
    fill-opacity="0.86" rx="4" />
  <text x="20" y="32" fill="#ffffff" font-size="18" font-family="Arial">
    Daybreak v${version}: cyan = high contour; yellow = authored holes; pink = ramp; orange box = detached raster piece
  </text></svg>`;
await mkdir(path.dirname(outputFile), { recursive: true });
await sharp(path.join(ROOT, binding.art.assetPath.slice(1)))
  .composite([{ input: Buffer.from(svg) }]).png().toFile(outputFile);
console.log(JSON.stringify({ outputFile: path.relative(ROOT, outputFile),
  suspectHighRegionCount: suspectHighIds.length,
  rampCount: rampIds.length,
  fragmentCount: fragments.length,
  sourceBindingHash: version === 7
    ? createOfficialCompetitiveMapSemanticGeometryBindingV1(binding).bindingHash
    : daybreak.bindingHash,
  providerCalls: 0, trainingTruth: false }));
