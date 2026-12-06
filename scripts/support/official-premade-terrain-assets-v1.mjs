// Offline official terrain-key asset library. Geometry comes from each PDF
// image's soft mask, not a bounding box or a quota-based class assignment.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GRID, measureComponents, ringAreaNorm2 } from
  "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
// Names reviewed against printed page115/PDF117, including the actual
// top-view icon. These ordinals belong to the recorded pdfimages extraction.
const ASSETS = [
  ["Head Statue", 12], ["Statue Shard", 14], ["Vespene Geyser", 16],
  ["Shrubs A", 48], ["Shrubs B", 50], ["Protoss Banner", 52],
  ["Temple Obelisk", 54], ["Wall Set 1", 60], ["Wall Set 2", 56],
  ["Wall Set 3", 58], ["Wall Set 4", 62], ["Wall Set 5", 64],
  ["Wall Set 6", 66], ["Lost Temple Ramp", 68],
];
const slug = (name) => name.toLowerCase().replaceAll(" ", "-");
function fail(code, detail) { throw new Error(`${code}:${detail}`); }

export function measureOfficialTerrainAssetFootprintV1(mask) {
  const grid = new Uint8Array(GRID * GRID);
  // Centre resampling supports images smaller than the measurement grid;
  // zero-width windows would otherwise erase narrow branches. No cleanup,
  // dilation, simplification, hole filling, or dropped components.
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      const px = Math.min(mask.width - 1, Math.floor((x + 0.5) * mask.width / GRID));
      const py = Math.min(mask.height - 1, Math.floor((y + 0.5) * mask.height / GRID));
      const offset = (py * mask.width + px) * 4;
      if (mask.data[offset] !== mask.data[offset + 1]
        || mask.data[offset] !== mask.data[offset + 2]) {
        fail("OFFICIAL_TERRAIN_ASSET_MASK_NOT_GREYSCALE", `${px},${py}`);
      }
      grid[y * GRID + x] = mask.data[offset] >= 128 ? 1 : 0;
    }
  }
  const components = measureComponents(grid, { minCells: 1, minHoleCells: 1,
    boundaryPolicy: "cell_edges_v1", epsilon: 0 });
  if (!components.length) fail("OFFICIAL_TERRAIN_ASSET_EMPTY", "soft mask");
  const geometryArea = components.reduce((sum, component) => (
    sum + ringAreaNorm2(component.outer)
      - component.holes.reduce((area, hole) => area + ringAreaNorm2(hole), 0)), 0);
  const occupiedCells = grid.reduce((sum, value) => sum + value, 0);
  if (geometryArea !== occupiedCells * 25) {
    fail("OFFICIAL_TERRAIN_ASSET_AREA_NOT_PRESERVED", String(geometryArea));
  }
  return { schema: "starcraft_tmg_official_terrain_key_footprint_v1",
    localSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    components: components.map((component) => ({
      rings: [component.outer, ...component.holes], occupiedCells: component.size })),
    measurement: { grid: GRID, resampling: "nearest_pixel_centre",
      boundaryPolicy: "cell_edges_v1", epsilon: 0, alphaThreshold: 128,
      occupiedCells, geometryAreaNormalized: geometryArea,
      sampledAreaPreserved: true, originalPixelExactnessClaimed: false,
      maximumResamplingStepPixels: { x: mask.width / GRID, y: mask.height / GRID } },
    actualTerrainRulesAssigned: false, trainingTruth: false };
}

export async function createOfficialPremadeTerrainAssetLibraryV1(input) {
  await mkdir(input.outputDirectory, { recursive: true });
  const assets = [];
  for (const [name, ordinal] of ASSETS) {
    const imageFile = `source-117-${String(ordinal).padStart(3, "0")}.png`;
    const maskFile = `source-117-${String(ordinal + 1).padStart(3, "0")}.png`;
    const imageBytes = await readFile(path.join(input.imagesDirectory, imageFile));
    const maskBytes = await readFile(path.join(input.imagesDirectory, maskFile));
    const image = PNG.sync.read(imageBytes);
    const mask = PNG.sync.read(maskBytes);
    if (image.width !== mask.width || image.height !== mask.height) {
      fail("OFFICIAL_TERRAIN_ASSET_MASK_DIMENSIONS_MISMATCH", name);
    }
    const footprint = measureOfficialTerrainAssetFootprintV1(mask);
    const transparent = new PNG({ width: image.width, height: image.height });
    image.data.copy(transparent.data);
    for (let i = 0; i < image.data.length; i += 4) {
      transparent.data[i + 3] = mask.data[i];
    }
    const transparentBytes = PNG.sync.write(transparent);
    const file = `${slug(name)}-top-view.png`;
    await writeFile(path.join(input.outputDirectory, file), transparentBytes);
    assets.push({ assetId: `official_tmg_terrain:${slug(name)}`, name,
      source: { printedPage: 115, pdfPage: 117, imageFile, maskFile,
        imageSha256: sha256(imageBytes), maskSha256: sha256(maskBytes),
        authority: "official_rulebook_terrain_key_top_view",
        labelReview: "reviewed_against_rendered_pdf117_2026-10-06" },
      image: { path: file, sha256: sha256(transparentBytes),
        width: image.width, height: image.height }, footprint,
      rulesProfileStatus: "unassigned_requires_explicit_terrain_agreement",
      terrainSize: null, semanticClass: null, roomAdmitted: false,
      trainingTruth: false });
  }
  const library = { schema: "starcraft_tmg_official_premade_terrain_asset_library_v1",
    version: "1.0.0", sourceLayoutManifest: input.sourceLayoutManifest,
    assets, counts: { assets: assets.length, footprintMeasured: assets.length,
      sampledAreaPreserved: assets.filter((asset) => (
        asset.footprint.measurement.sampledAreaPreserved)).length },
    poseAndPhysicalScaleStillRequired: true, rulesAuthorityGranted: false,
    runtimePixelInferenceAllowed: false, trainingTruth: false };
  await writeFile(path.join(input.outputDirectory, "terrain-assets.json"),
    JSON.stringify(library, null, 2));
  return library;
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]);
    return pairs;
  }, []));
  for (const key of ["images", "out", "layout-manifest"]) {
    if (!options[key]) fail("OFFICIAL_TERRAIN_ASSET_ARGUMENT_MISSING", key);
  }
  const library = await createOfficialPremadeTerrainAssetLibraryV1({
    imagesDirectory: path.resolve(options.images),
    outputDirectory: path.resolve(options.out), sourceLayoutManifest: options["layout-manifest"],
  });
  console.log(JSON.stringify({ counts: library.counts,
    rulesAuthorityGranted: library.rulesAuthorityGranted,
    components: library.assets.map((asset) => ({ name: asset.name,
      components: asset.footprint.components.length,
      holes: asset.footprint.components.reduce((sum, component) => (
        sum + component.rings.length - 1), 0) })) }));
}
