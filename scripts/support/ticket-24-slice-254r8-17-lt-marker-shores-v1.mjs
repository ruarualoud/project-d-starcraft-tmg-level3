#!/usr/bin/env node

// Ticket 24 / Slice 254-R8-17. Quarantined Lost Temple v5 candidate.
// Two fixed official 32 mm marker discs touch water in v4. Shrink only the
// adjacent water contours, then transfer original nearby dry texture only
// where the new Rules contour says land but the original art still shows blue.
// The full-image AI candidate was visually rejected for an obvious seam.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

import v4 from "../../content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v4.mjs";
import { pip, ringSelfIntersects } from
  "./ticket-24-slice-254r8-8-redesign-kit-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-17-lt-marker-shores-v1");
const ART_DIR = path.join(ROOT, "assets/client/battlefield/maps/brood-war");
const ORIGINAL = path.join(ART_DIR, "lost-temple-display-v4.png");
const CANDIDATE_ART = path.join(ART_DIR,
  "lost-temple-display-v5-candidate-c.png");
const CANDIDATE_BINDING = path.join(OUT_DIR,
  "lost-temple-semantic-geometry-v5.mjs");
const SHA = (buffer) => createHash("sha256").update(buffer).digest("hex");
const EXPECTED_ART_V4 =
  "b75cee3c6834f1c13fa39996f8b0eb82410e3659bf0649fee5c440113f19f865";

// Indices refer to the frozen v4 outer rings. The replacement points were
// checked to lie inside old water and to leave a simple, attached shoreline.
const EDITS = [
  { regionId: "northwest_water_system", fromIndex: 10, toIndex: 13,
    detour: [[370, 695], [350, 696], [330, 697], [310, 690]],
    officialSiteInches: [18, 24], marker: "Typhoon marker 1" },
  { regionId: "south_lake_system", fromIndex: 52, toIndex: 55,
    detour: [[712, 342], [690, 360], [665, 364], [640, 350], [620, 338]],
    officialSiteInches: [36, 12], marker: "Proving Grounds marker 2" },
];

function waterAt(normalizedX, normalizedY, rings) {
  return pip(normalizedX, normalizedY, rings[0])
    && !rings.slice(1).some((hole) => pip(normalizedX, normalizedY, hole));
}

function blueWater(data, offset) {
  return data[offset + 2] > data[offset] * 1.15
    && data[offset + 2] > data[offset + 1] * 1.12;
}

function replacement(region, edit) {
  const old = region.geometry.rings[0];
  assert.deepEqual(old[edit.fromIndex], edit.regionId ===
    "northwest_water_system" ? [393, 708] : [693, 308]);
  assert.deepEqual(old[edit.toIndex], edit.regionId ===
    "northwest_water_system" ? [283, 663] : [583, 303]);
  for (const point of edit.detour) {
    assert.ok(waterAt(point[0], point[1], region.geometry.rings),
      `${edit.regionId}: detour must stay in the old water`);
  }
  const next = [
    ...old.slice(0, edit.fromIndex + 1),
    ...edit.detour,
    ...old.slice(edit.toIndex),
  ];
  assert.ok(!ringSelfIntersects(next), `${edit.regionId}: self intersection`);
  return next;
}

function edgeDistance(point, ring) {
  let nearest = Infinity;
  for (let i = 0; i < ring.length; i += 1) {
    const a = ring[i]; const b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0]; const dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1,
      ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy)
      / (dx * dx + dy * dy || 1)));
    nearest = Math.min(nearest,
      Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dy));
  }
  return nearest;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  assert.equal(SHA(readFileSync(ORIGINAL)), EXPECTED_ART_V4,
    "frozen v4 art drift");
  const baseRaw = await sharp(ORIGINAL).ensureAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  const base = { width: baseRaw.info.width, height: baseRaw.info.height,
    data: baseRaw.data };
  const originalPixels = Buffer.from(base.data);
  assert.equal(base.width, 1536);
  assert.equal(base.height, 1024);
  const v5 = structuredClone(v4);
  v5.version = "5.0.0";
  const editReports = [];
  for (const edit of EDITS) {
    const region = v5.regions.find((entry) => (
      entry.regionId === edit.regionId));
    assert.ok(region, `${edit.regionId}: missing region`);
    const previousRings = structuredClone(region.geometry.rings);
    region.geometry.rings[0] = replacement(region, edit);
    const site = [edit.officialSiteInches[0] / 54 * 1000,
      edit.officialSiteInches[1] / 36 * 1000];
    assert.ok(!waterAt(...site, region.geometry.rings),
      `${edit.marker}: centre still in water`);
    const clearance = edgeDistance(site, region.geometry.rings[0]);
    assert.ok(clearance >= 24, `${edit.marker}: insufficient bank clearance`);
    let geometricDeltaPixels = 0;
    const bounds = { minX: base.width, minY: base.height, maxX: 0, maxY: 0 };
    for (let py = 0; py < base.height; py += 1) {
      for (let px = 0; px < base.width; px += 1) {
        const nx = (px + 0.5) / base.width * 1000;
        const ny = (1 - (py + 0.5) / base.height) * 1000;
        if (!waterAt(nx, ny, previousRings)
          || waterAt(nx, ny, region.geometry.rings)) continue;
        geometricDeltaPixels += 1;
        bounds.minX = Math.min(bounds.minX, px);
        bounds.minY = Math.min(bounds.minY, py);
        bounds.maxX = Math.max(bounds.maxX, px);
        bounds.maxY = Math.max(bounds.maxY, py);
      }
    }
    assert.ok(geometricDeltaPixels > 100 && geometricDeltaPixels < 8000,
      `${edit.regionId}: unexpected geometry change area`);
    // The reviewed v4 semantic coast sits a few pixels north of the visible
    // blue coast at these sites. Connect the new dry polygon to already-legal
    // land by replacing only blue pixels SOUTH of its mask that are on land
    // in the new Rules contour. No rule-water pixel or original dry pixel is
    // touched. This closes the false floating-peninsula art gap.
    let preexistingArtWaterOnRulesLand = 0;
    let ruleDeltaBluePixels = 0;
    let nearShoreDonorPixels = 0;
    let cleanGroundDonorPixels = 0;
    const nearYOffset = edit.regionId === "northwest_water_system" ? 35 : 45;
    const cleanXOffset = edit.regionId === "northwest_water_system" ? 0 : -50;
    for (let py = bounds.minY; py <= Math.min(base.height - 1,
      bounds.maxY + 24); py += 1) {
      for (let px = Math.max(0, bounds.minX - 8);
        px <= Math.min(base.width - 1, bounds.maxX + 8); px += 1) {
        const nx = (px + 0.5) / base.width * 1000;
        const ny = (1 - (py + 0.5) / base.height) * 1000;
        const offset = (py * base.width + px) * 4;
        if (waterAt(nx, ny, region.geometry.rings)
          || !blueWater(originalPixels, offset)) continue;
        const oldWater = waterAt(nx, ny, previousRings);
        if (oldWater) ruleDeltaBluePixels += 1;
        else preexistingArtWaterOnRulesLand += 1;
        const nearY = py + nearYOffset;
        const nearOffset = (nearY * base.width + px) * 4;
        const useNear = edgeDistance([nx, ny], region.geometry.rings[0]) < 14
          && nearY < base.height
          && !blueWater(originalPixels, nearOffset);
        const donorX = useNear ? px : px + cleanXOffset;
        const donorY = useNear ? nearY : py + 70;
        assert.ok(donorX >= 0 && donorX < base.width
          && donorY >= 0 && donorY < base.height);
        const donorOffset = (donorY * base.width + donorX) * 4;
        assert.ok(!blueWater(originalPixels, donorOffset),
          `${edit.regionId}: native donor must be dry`);
        originalPixels.copy(base.data, offset, donorOffset, donorOffset + 4);
        if (useNear) nearShoreDonorPixels += 1;
        else cleanGroundDonorPixels += 1;
      }
    }
    editReports.push({ regionId: edit.regionId, marker: edit.marker,
      officialSiteInches: edit.officialSiteInches,
      centreToWaterBoundaryNormalized: Number(clearance.toFixed(3)),
      geometricDeltaPixels, ruleDeltaBluePixels,
      preexistingArtWaterOnRulesLand, nearShoreDonorPixels,
      cleanGroundDonorPixels, pixelBounds: bounds });
    region.reviewNote += " | r8-17: the adjacent south bank moves only into "
      + "old water so the fixed official 32 mm marker disc has dry support; "
      + "original dry texture is transferred to art-blue pixels on new land.";
  }
  const artBytes = await sharp(base.data, { raw: {
    width: base.width, height: base.height, channels: 4 } })
    .png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(CANDIDATE_ART, artBytes);
  v5.art.assetPath = "/assets/client/battlefield/maps/brood-war/"
    + "lost-temple-display-v5-candidate-c.png";
  v5.art.sha256 = SHA(artBytes);
  v5.review.method = "art_rules_paired_marker_shoreline_revision_v5";
  v5.review.ambiguities.push(
    "r8-17 quarantine: two fixed official marker discs require paired "
    + "south-bank revisions; full-image AI edits were visually rejected, "
    + "so original dry pixels fill art-blue/new-Rules-land only; five "
    + "deployment and Room "
    + "acceptance are separate gates.");
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(v5);
  writeFileSync(CANDIDATE_BINDING,
    "// Generated quarantined v5 candidate by "
    + "scripts/support/ticket-24-slice-254r8-17-lt-marker-shores-v1.mjs\n"
    + "export const LOST_TEMPLE_SEMANTIC_GEOMETRY_V5 = Object.freeze("
    + JSON.stringify(v5, null, 2) + ");\n"
    + "export default LOST_TEMPLE_SEMANTIC_GEOMETRY_V5;\n");
  const report = { schema: "starcraft_tmg_lt_marker_shores_candidate_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    sourceArtSha256: EXPECTED_ART_V4,
    rejectedAiSourceSha256:
      "6c46e96bcab342507cacec0004e19cc65344ba3aa82a3aa4ab1e797b01dc7f96",
    artV5Sha256: v5.art.sha256, bindingHash: binding.bindingHash,
    edits: editReports,
    candidateBinding: path.relative(ROOT, CANDIDATE_BINDING) };
  writeFileSync(path.join(OUT_DIR, "candidate-evidence.json"),
    JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
