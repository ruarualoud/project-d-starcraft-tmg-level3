// Offline source authoring for the five actual temple assemblies. Native
// whole-instance masks are already reviewed; explicit original-art seams
// divide their exact union without resampling, smoothing or adding geometry.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { measureNativeCellEdgeMaskV1 } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import { orthogonalGeometryIntervalsV1 } from "./official-premade-source-geometry-verifier-v1.mjs";
import { drawLine } from "./ticket-24-slice-254r8-render-kit-v1.mjs";
import { expandOfficialPremadeSourcePartsV1 } from "../../packages/product-composition/official-premade-source-parts-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { PNG } = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"))("pngjs");
const RESEARCH = "build/ticket-24-official-premade-map-source-review-20261006-v1";
// Cuts are authored at visible incline/platform seams, not inferred heights.
// Port rectangles touch the actual incline union; transit is checked later
// by the original Rules and complete physical base, never by these counts.
const MAPS = [
  { id: "standard-d6-5", source: "standard-d6-5-source-authored-v2", pieces: [
    { id: "ramp-west", incline: { xSide: "left", x: 517, ySide: "below", y: 382 },
      base: [286, 383, 290, 476], top: [515, 382, 519, 476] },
    { id: "ramp-east", incline: { xSide: "right", x: 752, ySide: "above", y: 461 },
      base: [972, 365, 977, 459], top: [750, 365, 755, 459] },
  ] },
  { id: "standard-d6-6", source: "standard-d6-6-source-authored-v2", pieces: [
    { id: "ramp-west", incline: { xSide: "left", x: 271, ySide: "below", y: 423 },
      base: [44, 425, 49, 515], top: [269, 423, 273, 516] },
    { id: "ramp-east", incline: { xSide: "right", x: 992, ySide: "above", y: 422 },
      base: [1209, 328, 1214, 422], top: [990, 328, 994, 422] },
  ] },
  { id: "skirmish-d3-3", source: "skirmish-d3-3-source-authored-v1", pieces: [
    { id: "ramp-centre-west", incline: { xSide: "right", x: 320, ySide: "above", y: 376 },
      base: [538, 282, 543, 376], top: [318, 282, 322, 376] },
  ] },
];

function port(source, instanceId, role, pixels) {
  const [left, top, right, bottom] = pixels;
  const W = source.sourceArt.width; const H = source.sourceArt.height;
  const bw = source.battlefield.widthInches * 1000; const bh = source.battlefield.heightInches * 1000;
  return { accessPointId: `${instanceId}:incline:${role}`, role,
    footprint: { shape: "axis_aligned_rectangle", minXMilliInches: Math.round(left / W * bw),
      maxXMilliInches: Math.round(right / W * bw), minYMilliInches: Math.round((1 - bottom / H) * bh),
      maxYMilliInches: Math.round((1 - top / H) * bh) },
    connects: role === "base" ? ["ground", "mid"] : ["mid", "high"] };
}

function partition(proposal, spec) {
  const points = proposal.sourcePixelGeometry.flatMap(c => c.rings.flat());
  const left = Math.min(...points.map(p => p[0])); const right = Math.max(...points.map(p => p[0]));
  const top = Math.min(...points.map(p => p[1])); const bottom = Math.max(...points.map(p => p[1]));
  const width = right - left; const height = bottom - top;
  const grids = [new Uint8Array(width * height), new Uint8Array(width * height)];
  for (let y = top; y < bottom; y += 1) for (const [a, b] of orthogonalGeometryIntervalsV1(proposal.sourcePixelGeometry, y + 0.5)) {
    for (let x = a; x < b; x += 1) {
      const inclined = (spec.incline.xSide === "left" ? x < spec.incline.x : x >= spec.incline.x)
        && (spec.incline.ySide === "above" ? y < spec.incline.y : y >= spec.incline.y);
      grids[inclined ? 1 : 0][(y - top) * width + x - left] = 1;
    }
  }
  return grids.map((grid, i) => {
    const measured = measureNativeCellEdgeMaskV1(grid, width, height);
    if (!measured.occupiedCells) throw new Error(`TEMPLE_SOURCE_EMPTY_PART:${proposal.instanceId}`);
    return { partId: i === 0 ? "platform" : "incline",
      partRole: i === 0 ? "horizontal_platform" : "physical_incline",
      sourcePixelGeometry: measured.components.map(c => ({ rings: c.rings.map(r => r.map(([x, y]) => [x + left, y + top])) })),
      sourcePartitionEvidence: { method: "reviewed_original_art_seam_exact_native_mask_partition_v1",
        sourceSeamPixels: spec.incline, occupiedPixels: measured.occupiedCells,
        officialPerPieceAttributesInferred: false, realRulesTraversalValidated: false } };
  });
}

function overlay(art, proposals, specs) {
  const out = new PNG({ width: art.width, height: art.height }); art.data.copy(out.data);
  for (const proposal of proposals.filter(p => p.sourceParts)) for (const part of proposal.sourceParts) {
    const rgb = part.partRole === "horizontal_platform" ? [30, 185, 240] : [235, 153, 65];
    for (let y = 0; y < out.height; y += 1) for (const [left, right] of orthogonalGeometryIntervalsV1(part.sourcePixelGeometry, y + 0.5)) {
      for (let x = left; x < right; x += 1) for (let c = 0; c < 3; c += 1) {
        const k = (y * out.width + x) * 4 + c; out.data[k] = Math.round(out.data[k] * 0.78 + rgb[c] * 0.22);
      }
    }
    for (const component of part.sourcePixelGeometry) for (const ring of component.rings) ring.forEach(([x, y], i) => {
      const next = ring[(i + 1) % ring.length]; drawLine(out.data, out.width, out.height, x, y, next[0], next[1], rgb, 0);
    });
  }
  for (const spec of specs) for (const [role, rect] of [["base", spec.base], ["top", spec.top]]) {
    const [left, top, right, bottom] = rect; const rgb = role === "base" ? [80, 230, 125] : [220, 100, 240];
    for (const [a, b] of [[[left, top], [right, top]], [[right, top], [right, bottom]],
      [[right, bottom], [left, bottom]], [[left, bottom], [left, top]]]) drawLine(out.data, out.width, out.height, ...a, ...b, rgb, 1);
  }
  return out;
}

export async function authorOfficialPremadeTempleSourcePartsV1({ outputDirectory }) {
  await mkdir(outputDirectory, { recursive: true }); const maps = [];
  for (const spec of MAPS) {
    const sourcePath = path.join(ROOT, RESEARCH, spec.source, "source-geometry-proposals.json");
    const source = JSON.parse(await readFile(sourcePath, "utf8"));
    for (const piece of spec.pieces) {
      const proposal = source.proposals.find(p => p.instanceId === piece.id);
      if (!proposal?.pieceCandidates.includes("Lost Temple Ramp")) throw new Error("TEMPLE_SOURCE_IDENTITY_REQUIRED");
      proposal.sourceParts = partition(proposal, piece);
      proposal.sourceParts[1].sourceAccessPoints = [port(source, piece.id, "base", piece.base), port(source, piece.id, "top", piece.top)];
    }
    const expanded = expandOfficialPremadeSourcePartsV1(source);
    const art = PNG.sync.read(await readFile(path.join(ROOT, source.sourceArt.path)));
    const imageFile = `${spec.id}-temple-parts-overlay.png`;
    await writeFile(path.join(outputDirectory, imageFile), PNG.sync.write(overlay(art, source.proposals, spec.pieces)));
    await writeFile(path.join(outputDirectory, `${spec.id}-source-with-parts.json`), JSON.stringify(source, null, 2));
    const parts = source.proposals.filter(p => p.sourceParts).map(p => ({ instanceId: p.instanceId,
      sourceParts: p.sourceParts }));
    maps.push({ mapId: source.mapId, sourceArtSha256: source.sourceArt.sha256, physicalInstances: source.proposals.length,
      editableRuleParts: expanded.length, templeAssemblies: parts.length, parts,
      image: imageFile, source: `${spec.id}-source-with-parts.json`, exactSourcePartitionValidated: true,
      actualRulesMovementValidated: false, roomAdmitted: false, trainingTruth: false });
  }
  const result = { schema: "starcraft_tmg_official_temple_source_parts_authoring_v1", version: "1.0.0", maps,
    actualTempleAssemblies: maps.reduce((n, m) => n + m.templeAssemblies, 0), sourceRefreshPerformed: false,
    sourceArtChanged: false, electronicAttributesRequireExplicitSetup: true, roomAdmitted: false, trainingTruth: false };
  await writeFile(path.join(outputDirectory, "temple-source-parts.json"), JSON.stringify(result, null, 2));
  return result;
}
if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const outputDirectory = process.argv[process.argv.indexOf("--out") + 1];
  if (!outputDirectory || !process.argv.includes("--out")) throw new Error("TEMPLE_SOURCE_OUTPUT_REQUIRED");
  const result = await authorOfficialPremadeTempleSourcePartsV1({ outputDirectory: path.resolve(outputDirectory) });
  console.log(JSON.stringify({ maps: result.maps.length, assemblies: result.actualTempleAssemblies,
    exactPartitions: result.maps.every(m => m.exactSourcePartitionValidated), actualRulesMovementValidated: false }));
}
