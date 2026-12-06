#!/usr/bin/env node

// Source/art review aid for the four Lost Temple central-temple ramps.
// It cannot approve terrain, alter Rules, or create a Room. Existing Rules
// receipts remain the only authority for the proposed movement paths.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { LOST_TEMPLE_SEMANTIC_GEOMETRY_V6 } from
  "../content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-candidate-v6.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 } from
  "../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { diagnoseSemanticRampClearanceV1 } from
  "./support/semantic-ramp-clearance-diagnostic-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputRel = process.argv.find((arg) => arg.startsWith("--output-dir="))
  ?.slice("--output-dir=".length)
  || "build/ticket-24-lost-temple-central-gate-diagnostic-v1";
const OUTPUT = path.resolve(ROOT, outputRel);
if (!OUTPUT.startsWith(`${ROOT}${path.sep}`)) {
  throw new Error("central gate diagnostic must stay inside this worktree");
}
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
  LOST_TEMPLE_SEMANTIC_GEOMETRY_V6);
const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding, geometry,
  overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3 });
const high = binding.regions.find((region) => (
  region.regionId === "central_temple_mound"));
const gates = overlay.gateIndex.filter((gate) => (
  gate.regionId === high?.regionId));
if (high?.geometry?.kind !== "polygon" || gates.length !== 4) {
  throw new Error("Lost Temple central temple source or gate count changed");
}
const art = binding.art;
const width = art.pixelSize.width;
const height = art.pixelSize.height;
const point = ({ x, y }) => ({ x: x * width / 1000,
  y: (1000 - y) * height / 1000 });
const inchPoint = (x, y) => ({ x: x * width / binding.battlefield.widthInches,
  y: (binding.battlefield.heightInches - y) * height
    / binding.battlefield.heightInches });
const rectSvg = (rect, fill, stroke = "none", opacity = 0.45) => {
  const left = inchPoint(rect.xMin, rect.yMax);
  const right = inchPoint(rect.xMax, rect.yMin);
  return `<rect x="${left.x}" y="${left.y}" width="${right.x - left.x}"
    height="${right.y - left.y}" fill="${fill}" fill-opacity="${opacity}"
    stroke="${stroke}" stroke-width="2" />`;
};
const rim = overlay.rows.filter((row) => (
  row.semanticRegionId === high.regionId
    && row.overlayRole === "cliff_rim"));
const rimSvg = rim.map((row) => rectSvg({
  xMin: row.footprint.minXMilliInches / 1000,
  xMax: row.footprint.maxXMilliInches / 1000,
  yMin: row.footprint.minYMilliInches / 1000,
  yMax: row.footprint.maxYMilliInches / 1000,
}, "#f92d48", "#f92d48", 0.62)).join("");
const gateSvg = gates.map((gate, index) => {
  const rect = gate.gateFootprint;
  const centre = inchPoint((rect.xMin + rect.xMax) / 2,
    (rect.yMin + rect.yMax) / 2);
  return `${rectSvg(rect, "#ffb531", "#ffe17d", 0.45)}
    <text x="${centre.x}" y="${centre.y}" fill="#ffffff"
      text-anchor="middle" dominant-baseline="middle" font-size="15"
      font-family="Arial" font-weight="bold">${["N", "S", "E", "W"][index]}</text>`;
}).join("");
const contourSvg = high.geometry.rings.map((ring) => (
  `<polygon points="${ring.map((vertex) => {
    const p = point(vertex); return `${p.x},${p.y}`;
  }).join(" ")}" fill="none" stroke="#38f2e8"
    stroke-width="4" />`)).join("");
const connectorSvg = gates.map((gate) => {
  const source = binding.regions.find((region) => (
    region.regionId === gate.sourceRampRegionId));
  return `<polyline points="${source.geometry.path.map((vertex) => {
    const p = point(vertex); return `${p.x},${p.y}`;
  }).join(" ")}" fill="none" stroke="#ff8cff" stroke-width="4" />`;
}).join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}"
  height="${height}" viewBox="0 0 ${width} ${height}">
  ${rimSvg}${gateSvg}${contourSvg}${connectorSvg}
  <rect x="470" y="340" width="560" height="42" fill="#08131c"
    fill-opacity="0.9" rx="5" />
  <text x="485" y="368" fill="white" font-size="20"
    font-family="Arial">cyan: authored high top · amber: ramp terrain · red: cliff rim</text>
</svg>`;
await mkdir(OUTPUT, { recursive: true });
const artPath = path.join(ROOT, art.assetPath.slice(1));
const full = await sharp(artPath).composite([{ input: Buffer.from(svg) }])
  .png().toBuffer();
await sharp(full).toFile(path.join(OUTPUT, "lost-temple-central-full.png"));
await sharp(full).extract({ left: 465, top: 255, width: 610,
  height: 470 }).toFile(path.join(OUTPUT, "lost-temple-central-crop.png"));
const profiles = [{ baseId: "round_25mm", radiusMilliInches: 492 },
  { baseId: "round_32mm", radiusMilliInches: 630 }];
const gateRows = gates.map((gate) => ({
  accessPointId: gate.accessPointId,
  sourceRampRegionId: gate.sourceRampRegionId,
  gateFootprint: gate.gateFootprint,
  assignedCellCount: gate.assignedCellCount,
  localCellCount: gate.localCellCount,
  localGateBoundingCellCount: gate.localGateBoundingCellCount,
  profiles: profiles.map((profile) => {
    const diagnostic = diagnoseSemanticRampClearanceV1({ binding, geometry,
      overlay, gate, baseRadiusMilliInches: profile.radiusMilliInches });
    return { baseId: profile.baseId,
      gateNodeCount: diagnostic.gateNodeCount,
      reachableGateNodeCount: diagnostic.reachableGateNodeCount,
      highLandingNodeCount: diagnostic.highLandingNodeCount,
      reachableHighLandingNodeCount:
        diagnostic.reachableHighLandingNodeCount };
  }),
}));
const north = gates.find((gate) => (
  gate.sourceRampRegionId === "temple_ramp_north"));
const south = gates.find((gate) => (
  gate.sourceRampRegionId === "temple_ramp_south"));
const report = { schema: "ticket24_lost_temple_central_gate_art_diagnostic_v1",
  sourceModule: "content/competitive-map-semantic-geometry/r8-poc/"
    + "lost-temple-semantic-geometry-candidate-v6.mjs",
  bindingHash: binding.bindingHash,
  overlayCompilerVersion: SEMANTIC_ROOM_OVERLAY_LOCAL_RAMP_CORRIDOR_V3,
  overlayHash: overlay.receipt.overlayHash,
  artPath: art.assetPath,
  highRegionId: high.regionId,
  highArtEvidence: high.artEvidence,
  highSourceRings: high.geometry.rings,
  cliffRimPieceCount: rim.length,
  northSouthUncoveredVerticalBandInches: Number((north.gateFootprint.yMin
    - south.gateFootprint.yMax).toFixed(3)),
  gateRows,
  fullImage: path.relative(ROOT,
    path.join(OUTPUT, "lost-temple-central-full.png")),
  cropImage: path.relative(ROOT,
    path.join(OUTPUT, "lost-temple-central-crop.png")),
  officialRulesApplied: false, formalRoomAccepted: false,
  artAlignmentReviewed: false, providerCalls: 0, trainingTruth: false,
  caveat: "Raster source/grid review only. Endpoint legality belongs to official Special Terrain Rules; prior failed relaxation is not imported." };
report.reportHash = createHash("sha256").update(JSON.stringify(report))
  .digest("hex");
await writeFile(path.join(OUTPUT, "central-gate-report.json"),
  `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ reportFile: path.relative(ROOT,
  path.join(OUTPUT, "central-gate-report.json")),
  bindingHash: report.bindingHash,
  northSouthUncoveredVerticalBandInches:
    report.northSouthUncoveredVerticalBandInches,
  gateRows: report.gateRows.map((gate) => ({
    sourceRampRegionId: gate.sourceRampRegionId,
    profiles: gate.profiles })),
  reportHash: report.reportHash, providerCalls: 0, trainingTruth: false }));
