#!/usr/bin/env node

// Human-review evidence for two V3.1 source-contact failures. Draw only the
// frozen authored contour, connector and measured raster gap over source art;
// never modify the image, source geometry or gameplay terrain.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const artRimCandidates = process.argv.includes("--art-rim-candidates");
const blueStorm = process.argv.includes("--blue-storm");
const clearanceReportArg = process.argv.find((arg) => (
  arg.startsWith("--clearance-report=")))?.slice("--clearance-report=".length);
const outputRel = process.argv.find((arg) => arg.startsWith("--output-dir="))
  ?.slice("--output-dir=".length)
  || "build/ticket-24-v3_1-art-contact-review-v1";
const OUTPUT = path.resolve(ROOT, outputRel);
if (!OUTPUT.startsWith(`${ROOT}${path.sep}`)) {
  throw new Error("art-contact output must stay inside this worktree");
}
const clearanceReport = clearanceReportArg
  ? JSON.parse(await readFile(path.resolve(ROOT, clearanceReportArg), "utf8"))
  : null;
const CASES = blueStorm ? [
  ["blue-storm", "content/competitive-map-semantic-geometry/r8-poc/"
    + "blue-storm-semantic-geometry-v2.mjs", "ramp_tr_west"],
] : artRimCandidates ? [
  ["lost-temple", "content/competitive-map-semantic-geometry/r8-poc/"
    + "lost-temple-semantic-geometry-candidate-v6.mjs", "north_plateau_ramp"],
  ["whirlwind", "content/competitive-map-semantic-geometry/r8-maps/"
    + "whirlwind-semantic-geometry-candidate-v4.mjs", "ramp_pbr_northwest"],
] : [
  ["lost-temple", "content/competitive-map-semantic-geometry/r8-poc/"
    + "lost-temple-semantic-geometry-v4.mjs", "north_plateau_ramp"],
  ["whirlwind", "content/competitive-map-semantic-geometry/r8-maps/"
    + "whirlwind-semantic-geometry-v2.mjs", "ramp_pbr_northwest"],
];
function escape(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
function nearestRectPoint(point, rect) {
  const x = Math.max(rect.minXMilliInches, Math.min(point.xMilliInches,
    rect.maxXMilliInches));
  const y = Math.max(rect.minYMilliInches, Math.min(point.yMilliInches,
    rect.maxYMilliInches));
  return { xMilliInches: x, yMilliInches: y,
    distanceMilliInches: Math.hypot(point.xMilliInches - x,
      point.yMilliInches - y) };
}
await mkdir(OUTPUT, { recursive: true });
const rows = [];
for (const [slug, sourceFile, rampId] of CASES) {
  const module_ = await import(path.join(ROOT, sourceFile));
  const raw = module_[Object.keys(module_).find((name) => (
    /_SEMANTIC_GEOMETRY_V\d+$/u.test(name)))];
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const ramp = binding.regions.find((entry) => entry.regionId === rampId);
  const surface = binding.regions.find((entry) => (
    entry.regionId === ramp.linkedRegionId));
  const compiledSurface = geometry.regions.find((entry) => (
    entry.regionId === ramp.linkedRegionId));
  const accessPoint = compiledSurface.accessPoints.find((entry) => (
    entry.sourceRampRegionId === rampId));
  const highEnd = accessPoint.groundApproachPathMilli.at(-1);
  const nearest = compiledSurface.footprintCells.map((rect) => (
    nearestRectPoint(highEnd, rect))).sort((left, right) => (
    left.distanceMilliInches - right.distanceMilliInches))[0];
  const { width, height } = binding.art.pixelSize;
  const pixel = (point) => ({ x: point.x / binding.normalizedSpace.width * width,
    y: (1 - point.y / binding.normalizedSpace.height) * height });
  const milliPixel = (point) => ({
    x: point.xMilliInches / (binding.battlefield.widthInches * 1000) * width,
    y: (1 - point.yMilliInches
      / (binding.battlefield.heightInches * 1000)) * height,
  });
  const line = (points) => points.map((point) => {
    const p = pixel(point); return `${p.x},${p.y}`;
  }).join(" ");
  const high = milliPixel(highEnd);
  const contact = milliPixel(nearest);
  const pathPixels = ramp.geometry.path.map(pixel);
  const middle = pathPixels.reduce((sum, point) => ({ x: sum.x + point.x,
    y: sum.y + point.y }), { x: 0, y: 0 });
  middle.x /= pathPixels.length; middle.y /= pathPixels.length;
  const stroke = accessPoint.gateWidthMilliInches
    / (binding.battlefield.widthInches * 1000) * width;
  const clearanceRamp = clearanceReport?.maps?.find((entry) => (
    entry.slug === slug))?.ramps?.find((entry) => (
    entry.accessPointId === accessPoint.accessPointId));
  const diagnosticNodes = clearanceRamp?.diagnosticNodes;
  const nodeLayer = [
    [diagnosticNodes?.reachableGateCentresMilliInches, "#ffbd59"],
    [diagnosticNodes?.highLandingCentresMilliInches, "#71ff79"],
  ].map(([points, color]) => (points || []).map((point) => {
    const p = milliPixel({ xMilliInches: point.x,
      yMilliInches: point.y });
    const radiusPixels = 630 / (binding.battlefield.widthInches * 1000)
      * width;
    return `<circle cx="${p.x}" cy="${p.y}" r="${radiusPixels}"
      fill="${color}" fill-opacity="0.2" stroke="${color}"
      stroke-width="2" />`;
  }).join("")).join("");
  const contour = surface.geometry.rings.map((ring, index) => (
    `<polygon points="${line(ring)}" fill="none" stroke="${index
      ? "#ffca62" : "#53f2e2"}" stroke-width="3" />`)).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}"
    height="${height}" viewBox="0 0 ${width} ${height}">
    ${contour}
    <polyline points="${line(ramp.geometry.path)}" fill="none"
      stroke="#fc477f" stroke-opacity="0.35" stroke-width="${stroke}" />
    <polyline points="${line(ramp.geometry.path)}" fill="none"
      stroke="#ff92b7" stroke-width="5" />
    <line x1="${high.x}" y1="${high.y}" x2="${contact.x}"
      y2="${contact.y}" stroke="#ffe05f" stroke-width="4" />
    <circle cx="${high.x}" cy="${high.y}" r="9" fill="#ffe05f" />
    <circle cx="${contact.x}" cy="${contact.y}" r="6" fill="#50edaa" />
    ${nodeLayer}
    <rect x="10" y="10" width="${Math.min(width - 20, 850)}" height="68"
      fill="#08131c" fill-opacity="0.88" rx="5" />
    <text x="24" y="37" fill="white" font-family="Arial" font-size="20">
      ${escape(slug)} · ${escape(rampId)}
    </text>
    <text x="24" y="64" fill="#ffe580" font-family="Arial" font-size="18">
      yellow gap ${Math.round(nearest.distanceMilliInches)} / half-width
      ${Math.round(accessPoint.gateWidthMilliInches / 2)} milli-inch
    </text></svg>`;
  const art = path.join(ROOT, binding.art.assetPath.slice(1));
  const fullPath = path.join(OUTPUT, `${slug}-full.png`);
  const cropPath = path.join(OUTPUT, `${slug}-ramp-crop.png`);
  const rendered = await sharp(art).composite([{ input: Buffer.from(svg) }])
    .png().toBuffer();
  await sharp(rendered).toFile(fullPath);
  const cropWidth = Math.min(700, width);
  const cropHeight = Math.min(520, height);
  const left = Math.max(0, Math.min(width - cropWidth,
    Math.round(middle.x - cropWidth / 2)));
  const top = Math.max(0, Math.min(height - cropHeight,
    Math.round(middle.y - cropHeight / 2)));
  await sharp(rendered).extract({ left, top, width: cropWidth,
    height: cropHeight }).toFile(cropPath);
  rows.push({ slug, rampId, sourceFile, bindingHash: binding.bindingHash,
    artAssetPath: binding.art.assetPath,
    compiledHighEndMilliInches: highEnd,
    nearestHighCellMilliInches: nearest,
    gateHalfWidthMilliInches: accessPoint.gateWidthMilliInches / 2,
    highEndOutsideHalfWidthByMilliInches: Math.max(0,
      nearest.distanceMilliInches - accessPoint.gateWidthMilliInches / 2),
    fullImage: path.relative(ROOT, fullPath),
    cropImage: path.relative(ROOT, cropPath),
    artAlignmentReviewed: false, formalRoomAccepted: false });
}
const report = { schema: "ticket24_v3_1_art_contact_review_v1", rows,
  artRimCandidates,
  providerCalls: 0, trainingTruth: false,
  caveat: "This renders source geometry over art for human review. It does not authorize widening contours or accepting either ramp." };
report.reportHash = createHash("sha256")
  .update(JSON.stringify(report)).digest("hex");
await writeFile(path.join(OUTPUT, "art-contact-report.json"),
  `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ outputDir: path.relative(ROOT, OUTPUT),
  rows: rows.map((row) => ({ slug: row.slug,
    excessMilliInches: Math.round(row.highEndOutsideHalfWidthByMilliInches),
    cropImage: row.cropImage })), reportHash: report.reportHash }));
