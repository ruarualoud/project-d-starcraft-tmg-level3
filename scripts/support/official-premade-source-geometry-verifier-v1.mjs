// Focused offline verifier for the captured local-grid junction drift.
// Checks binary-mask geometry and coordinate transforms, not terrain semantics,
// visual ART approval, legality, official tasks or runtime/Room authority.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { classifyOfficialPremadeSourceLayeringV1 } from "./official-premade-source-layering-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { PNG } = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"))("pngjs");
function localFile(relative) {
  const file = path.resolve(ROOT, relative);
  if (!file.startsWith(`${ROOT}${path.sep}`)) throw new Error("OFFICIAL_GEOMETRY_VERIFY_PATH_OUTSIDE_WORKTREE");
  return file;
}
function bounds(components) {
  const points = components.flatMap(c => c.rings.flat());
  return { minX: Math.min(...points.map(p => p[0])), maxX: Math.max(...points.map(p => p[0])),
    minY: Math.min(...points.map(p => p[1])), maxY: Math.max(...points.map(p => p[1])) };
}
export function orthogonalGeometryIntervalsV1(components, y) {
  const intervals = [];
  for (const component of components) {
    const hits = [];
    for (const ring of component.rings) for (let i = 0; i < ring.length; i += 1) {
      const a = ring[i]; const b = ring[(i + 1) % ring.length];
      if (a[0] !== b[0] && a[1] !== b[1]) throw new Error("OFFICIAL_GEOMETRY_VERIFY_NON_ORTHOGONAL_RING");
      if ((a[1] > y) !== (b[1] > y)) hits.push(a[0]);
    }
    hits.sort((a, b) => a - b);
    if (hits.length % 2) throw new Error("OFFICIAL_GEOMETRY_VERIFY_ODD_SCANLINE_INTERSECTIONS");
    for (let i = 0; i + 1 < hits.length; i += 2) intervals.push([hits[i], hits[i + 1]]);
  }
  intervals.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const interval of intervals) {
    const last = merged[merged.length - 1];
    if (last && interval[0] <= last[1]) last[1] = Math.max(last[1], interval[1]);
    else merged.push([...interval]);
  }
  return merged;
}
export function continuousSourceGeometryOverlapsV1(proposals) {
  const overlaps = [];
  for (let i = 0; i < proposals.length; i += 1) for (let j = i + 1; j < proposals.length; j += 1) {
    const a = proposals[i]; const b = proposals[j];
    const ba = bounds(a.geometryInches); const bb = bounds(b.geometryInches);
    if (Math.min(ba.maxX, bb.maxX) <= Math.max(ba.minX, bb.minX)
      || Math.min(ba.maxY, bb.maxY) <= Math.max(ba.minY, bb.minY)) continue;
    const ys = [...new Set([...a.geometryInches, ...b.geometryInches]
      .flatMap(c => c.rings.flat().map(p => p[1])))].sort((a, b) => a - b);
    let area = 0; const examples = [];
    for (let k = 0; k + 1 < ys.length; k += 1) {
      const y = (ys[k] + ys[k + 1]) / 2;
      for (const ax of orthogonalGeometryIntervalsV1(a.geometryInches, y)) {
        for (const bx of orthogonalGeometryIntervalsV1(b.geometryInches, y)) {
          const left = Math.max(ax[0], bx[0]); const right = Math.min(ax[1], bx[1]);
          if (right <= left) continue;
          area += (right - left) * (ys[k + 1] - ys[k]);
          if (examples.length < 3) examples.push({ xInterval: [left, right], yInterval: [ys[k], ys[k + 1]] });
        }
      }
    }
    if (area > 1e-10) overlaps.push({ instances: [a.instanceId, b.instanceId], areaSquareInches: area, examples });
  }
  return overlaps;
}
export async function verifyOfficialPremadeNativeSourceGeometryV1(input) {
  const geometry = JSON.parse(await readFile(input.geometryFile, "utf8"));
  const manifest = JSON.parse(await readFile(input.maskManifestFile, "utf8"));
  if (geometry.mapId !== manifest.mapId) throw new Error("OFFICIAL_GEOMETRY_VERIFY_MAP_MISMATCH");
  const files = new Map(manifest.maskFiles.map(row => [row.id, row.path]));
  if (files.size !== manifest.maskFiles.length || files.size !== geometry.proposals.length
    || new Set(geometry.proposals.map(p => p.instanceId)).size !== geometry.proposals.length) {
    throw new Error("OFFICIAL_GEOMETRY_VERIFY_DENOMINATOR_MISMATCH");
  }
  const rows = [];
  for (const proposal of geometry.proposals) {
    if (!files.has(proposal.instanceId)) throw new Error("OFFICIAL_GEOMETRY_VERIFY_MASK_MISSING");
    const mask = PNG.sync.read(await readFile(localFile(files.get(proposal.instanceId))));
    const [left, top, right, bottom] = proposal.searchWindowPixels;
    if (mask.width !== right - left || mask.height !== bottom - top || !proposal.sourcePixelGeometry?.length) {
      throw new Error("OFFICIAL_GEOMETRY_VERIFY_NATIVE_GEOMETRY_MISSING");
    }
    const native = proposal.sourcePixelGeometry; const extent = bounds(native);
    const integerEdges = native.every(c => c.rings.every(r => r.every(p => p.every(Number.isInteger))));
    const boundsMatch = extent.minX >= left && extent.maxX <= right && extent.minY >= top && extent.maxY <= bottom;
    let missingPixels = 0; let extraPixels = 0; let foregroundPixels = 0;
    for (let y = 0; y < mask.height; y += 1) {
      const intervals = orthogonalGeometryIntervalsV1(native, top + y + 0.5);
      for (let x = 0; x < mask.width; x += 1) {
        const filled = mask.data[(y * mask.width + x) * 4] >= 128;
        const centre = left + x + 0.5;
        const covered = intervals.some(([a, b]) => centre >= a && centre < b);
        if (filled) foregroundPixels += 1;
        if (filled && !covered) missingPixels += 1;
        if (!filled && covered) extraPixels += 1;
      }
    }
    let transformMaxErrorInches = 0;
    if (native.length !== proposal.geometryInches.length) throw new Error("OFFICIAL_GEOMETRY_VERIFY_COMPONENT_TRANSFORM_MISMATCH");
    native.forEach((component, c) => component.rings.forEach((ring, r) => {
      const target = proposal.geometryInches[c].rings[r];
      if (target?.length !== ring.length) throw new Error("OFFICIAL_GEOMETRY_VERIFY_RING_TRANSFORM_MISMATCH");
      ring.forEach(([x, y], i) => {
        transformMaxErrorInches = Math.max(transformMaxErrorInches,
          Math.abs(target[i][0] - x / geometry.sourceArt.width * geometry.battlefield.widthInches),
          Math.abs(target[i][1] - (1 - y / geometry.sourceArt.height) * geometry.battlefield.heightInches));
      });
    }));
    rows.push({ instanceId: proposal.instanceId, foregroundPixels, missingPixels, extraPixels,
      components: native.length, holes: native.reduce((sum, c) => sum + c.rings.length - 1, 0),
      integerEdges, boundsMatch, transformMaxErrorInches,
      passed: integerEdges && boundsMatch && missingPixels === 0 && extraPixels === 0
        && transformMaxErrorInches <= 0.00000051 });
  }
  const overlaps = continuousSourceGeometryOverlapsV1(geometry.proposals);
  const ringArea = ring => Math.abs(ring.reduce((n, p, i) => n
    + p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1], 0) / 2);
  const sourceLayeringVerification = geometry.sourceLayerRelationships?.length
    ? classifyOfficialPremadeSourceLayeringV1({
      instanceIds: geometry.proposals.map(p => p.instanceId),
      sourceLayerRelationships: geometry.sourceLayerRelationships,
      overlaps: overlaps.map(row => ({ instances: row.instances, amount: row.areaSquareInches })),
      instanceAreas: Object.fromEntries(geometry.proposals.map(p => [p.instanceId,
        p.geometryInches.reduce((n, c) => n + ringArea(c.rings[0])
          - c.rings.slice(1).reduce((sum, r) => sum + ringArea(r), 0), 0)])),
      // Arithmetic accumulation tolerance only; no contour or spatial expansion.
      areaTolerance: 1e-8,
    }) : null;
  const result = { schema: "starcraft_tmg_official_native_source_geometry_verification_v1", version: "1.0.0",
    mapId: geometry.mapId, geometryInput: path.relative(ROOT, input.geometryFile),
    maskManifestInput: path.relative(ROOT, input.maskManifestFile),
    sourceArtSha256: geometry.sourceArt.sha256, method: "native_pixel_coverage_and_continuous_scanline_area",
    masksUnchanged: true, sourceOwnershipGateRepeated: false, rows, overlaps,
    completeDenominator: rows.length === files.size,
    binaryMaskGeometryExact: rows.every(row => row.passed),
    continuousOverlapFree: overlaps.length === 0,
    ...(sourceLayeringVerification ? { sourceLayeringVerification } : {}),
    passed: rows.every(row => row.passed)
      && (sourceLayeringVerification?.sourceLayeringChecksPassed ?? overlaps.length === 0),
    exactnessScope: "recorded_binary_masks_not_visual_art_semantics_or_final_rules_raster",
    fullVisualOutlineApproval: false, terrainAttributesAssigned: false,
    rulesAuthorityGranted: false, roomAdmitted: false, trainingTruth: false };
  await mkdir(input.outputDirectory, { recursive: true });
  await writeFile(path.join(input.outputDirectory, "native-source-geometry-verification.json"), JSON.stringify(result, null, 2));
  return result;
}
if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]); return pairs;
  }, []));
  for (const key of ["geometry", "mask-manifest", "out"]) {
    if (!options[key]) throw new Error("OFFICIAL_GEOMETRY_VERIFY_ARGUMENT_MISSING");
  }
  const result = await verifyOfficialPremadeNativeSourceGeometryV1({ geometryFile: path.resolve(options.geometry),
    maskManifestFile: path.resolve(options["mask-manifest"]), outputDirectory: path.resolve(options.out) });
  console.log(JSON.stringify({ mapId: result.mapId, masks: result.rows.length,
    binaryMaskGeometryExact: result.binaryMaskGeometryExact, continuousOverlapFree: result.continuousOverlapFree,
    passed: result.passed, rulesAuthorityGranted: false }));
  if (!result.passed) process.exitCode = 1;
}
