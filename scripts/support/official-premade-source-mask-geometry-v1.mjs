// Common geometry measurement for source-local masks. Uses the same cell-edge
// contour helper as the14 terrain assets; no second authoritative geometry.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { measureOfficialTerrainAssetFootprintV1 } from "./official-premade-terrain-assets-v1.mjs";
import { measureNativeCellEdgeMaskV1 } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import { drawLine } from "./ticket-24-slice-254r8-render-kit-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { PNG } = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"))("pngjs");
const fixed = (value) => Number(value.toFixed(6));

export async function measureOfficialPremadeSourceMasksV1({ masksFile, outputDirectory,
  reuseGeometryFiles = [], windowsFile = null, maskManifestFile = null,
  measurementPolicy = "local_200_grid_v1" }) {
  if (!["local_200_grid_v1", "native_source_pixels_v1"].includes(measurementPolicy)) {
    throw new Error("OFFICIAL_SOURCE_GEOMETRY_UNKNOWN_MEASUREMENT_POLICY");
  }
  const native = measurementPolicy === "native_source_pixels_v1";
  const report = JSON.parse(await readFile(masksFile, "utf8"));
  const art = PNG.sync.read(await readFile(path.resolve(ROOT, report.sourceArt.path)));
  const width = report.battlefield.widthInches;
  const height = report.battlefield.heightInches;
  const overlay = new PNG({ width: art.width, height: art.height });
  art.data.copy(overlay.data);
  const proposals = [];
  let manifest = null; let maskFiles = null;
  if (maskManifestFile) {
    manifest = JSON.parse(await readFile(maskManifestFile, "utf8"));
    if (manifest.mapId !== report.mapId) throw new Error("OFFICIAL_SOURCE_GEOMETRY_MASK_MAP_MISMATCH");
    maskFiles = new Map(manifest.maskFiles.map(row => [row.id, row.path]));
    if (maskFiles.size !== manifest.maskFiles.length) throw new Error("OFFICIAL_SOURCE_GEOMETRY_DUPLICATE_MASK");
  }
  for (const file of reuseGeometryFiles) {
    const saved = JSON.parse(await readFile(file, "utf8"));
    if (saved.mapId !== report.mapId || saved.sourceArt.sha256 !== report.sourceArt.sha256
      || JSON.stringify(saved.battlefield) !== JSON.stringify(report.battlefield)) {
      throw new Error("OFFICIAL_SOURCE_GEOMETRY_REUSE_INPUT_MISMATCH");
    }
    if (native && saved.measurementMethod !== "shared_native_source_pixel_edges_v1") {
      throw new Error("OFFICIAL_SOURCE_GEOMETRY_REUSE_POLICY_MISMATCH");
    }
    proposals.push(...saved.proposals);
  }
  for (const proposal of report.proposals) {
    if (maskFiles && !maskFiles.has(proposal.instanceId)) throw new Error("OFFICIAL_SOURCE_GEOMETRY_MASK_MISSING");
    const maskPath = maskFiles ? path.resolve(ROOT, maskFiles.get(proposal.instanceId))
      : path.join(path.dirname(masksFile), proposal.mask);
    if (maskFiles && !maskPath.startsWith(`${ROOT}${path.sep}`)) {
      throw new Error("OFFICIAL_SOURCE_GEOMETRY_MASK_PATH_OUTSIDE_WORKTREE");
    }
    const mask = PNG.sync.read(await readFile(maskPath));
    const [left, top, right, bottom] = proposal.searchWindowPixels;
    if (mask.width !== right - left || mask.height !== bottom - top) {
      throw new Error(`OFFICIAL_SOURCE_MASK_DIMENSIONS_MISMATCH:${proposal.instanceId}`);
    }
    let measured; let geometryInches; let sourcePixelGeometry;
    if (native) {
      const grid = new Uint8Array(mask.width * mask.height);
      for (let i = 0; i < grid.length; i += 1) {
        const offset = i * 4;
        if (mask.data[offset] !== mask.data[offset + 1] || mask.data[offset] !== mask.data[offset + 2]) {
          throw new Error("OFFICIAL_SOURCE_GEOMETRY_NATIVE_MASK_NOT_GREYSCALE");
        }
        grid[i] = mask.data[offset] >= 128 ? 1 : 0;
      }
      const traced = measureNativeCellEdgeMaskV1(grid, mask.width, mask.height);
      sourcePixelGeometry = traced.components.map(component => ({ rings:
        component.rings.map(ring => ring.map(([x, y]) => [left + x, top + y])) }));
      geometryInches = sourcePixelGeometry.map(component => ({ rings:
        component.rings.map(ring => ring.map(([x, y]) => [
          fixed(x / art.width * width), fixed((1 - y / art.height) * height)])) }));
      measured = { measurement: { resampling: "none", boundaryPolicy: "cell_edges_v1",
        epsilon: 0, alphaThreshold: 128, occupiedCells: traced.occupiedCells,
        geometryAreaSourcePixels: traced.polygonArea, sampledAreaPreserved: true,
        originalPixelExactnessClaimed: true, exactnessScope: "input_binary_mask_not_source_art_semantics",
        maximumResamplingStepPixels: { x: 0, y: 0 },
        sharedCoordinateGrid: "original_art_integer_pixel_edges" } };
    } else {
      measured = measureOfficialTerrainAssetFootprintV1(mask);
      geometryInches = measured.components.map((component) => ({
        rings: component.rings.map((ring) => ring.map(([nx, ny]) => [
          fixed((left + nx / 1000 * mask.width) / art.width * width),
          fixed((1 - (top + (1 - ny / 1000) * mask.height) / art.height) * height),
        ])),
      }));
    }
    if (proposals.some((saved) => saved.instanceId === proposal.instanceId)) {
      throw new Error(`OFFICIAL_SOURCE_GEOMETRY_DUPLICATE_INSTANCE:${proposal.instanceId}`);
    }
    proposals.push({ ...proposal,
      piece: proposal.pieceCandidates.length === 1 ? proposal.pieceCandidates[0] : null,
      componentIdentityStatus: proposal.pieceCandidates.length === 1
        ? "reviewed_window_identity" : "variant_unresolved_not_quota_assigned",
      geometryInches, ...(sourcePixelGeometry ? { sourcePixelGeometry } : {}), measurement: measured.measurement,
      rawImageHoleIsPassableGap: false, actualTerrainRulesAssigned: false });
  }
  for (const proposal of proposals) {
    for (const component of proposal.geometryInches) for (const ring of component.rings) {
      for (let i = 0; i < ring.length; i += 1) {
        const [x0, y0] = ring[i]; const [x1, y1] = ring[(i + 1) % ring.length];
        drawLine(overlay.data, art.width, art.height,
          x0 / width * art.width, (1 - y0 / height) * art.height,
          x1 / width * art.width, (1 - y1 / height) * art.height, [80, 210, 235], 0);
      }
    }
  }
  let completeInstanceSelection = false;
  if (windowsFile) {
    const windows = JSON.parse(await readFile(windowsFile, "utf8"));
    const expected = windows.instances.map((row) => row.instanceId).sort();
    const actual = proposals.map((row) => row.instanceId).sort();
    completeInstanceSelection = windows.mapId === report.mapId
      && JSON.stringify(expected) === JSON.stringify(actual);
  }
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(path.join(outputDirectory, "source-footprint-overlay.png"), PNG.sync.write(overlay));
  const result = { ...report, schema: "starcraft_tmg_official_premade_source_geometry_proposals_v1",
    proposals, reusedGeometryFiles: reuseGeometryFiles, completeInstanceSelection,
    measurementMethod: native ? "shared_native_source_pixel_edges_v1"
      : "shared_cell_edges_v1_no_cleanup_no_simplification",
    sourcePixelRegistrationRequired: false, geometryAuthorityGranted: false };
  await writeFile(path.join(outputDirectory, "source-geometry-proposals.json"), JSON.stringify(result, null, 2));
  return result;
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]);
    return pairs;
  }, []));
  if (!options.masks || !options.out) throw new Error("OFFICIAL_SOURCE_GEOMETRY_ARGUMENT_MISSING");
  const result = await measureOfficialPremadeSourceMasksV1({
    masksFile: path.resolve(options.masks), outputDirectory: path.resolve(options.out),
    reuseGeometryFiles: options.reuse ? options.reuse.split(",").map((file) => path.resolve(file)) : [],
    windowsFile: options.windows ? path.resolve(options.windows) : null,
    maskManifestFile: options["mask-manifest"] ? path.resolve(options["mask-manifest"]) : null,
    measurementPolicy: options["measurement-policy"] || "local_200_grid_v1",
  });
  console.log(JSON.stringify({ mapId: result.mapId, proposals: result.proposals.length,
    sampledAreaPreserved: result.proposals.every((p) => p.measurement.sampledAreaPreserved),
    rulesAuthorityGranted: false }));
}
