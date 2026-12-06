// Read-only source instance-ownership diagnostic. Does not subtract conflict
// pixels, merge terrain pieces, fill holes or grant semantic/Room authority.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { classifyOfficialPremadeSourceLayeringV1 } from "./official-premade-source-layering-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { PNG } = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"))("pngjs");
function inputPath(relative) {
  const result = path.resolve(ROOT, relative);
  if (!result.startsWith(`${ROOT}${path.sep}`)) throw new Error("OFFICIAL_OWNERSHIP_PATH_OUTSIDE_WORKTREE");
  return result;
}

export async function auditOfficialPremadeSourceMaskOwnershipV1(input) {
  const geometry = JSON.parse(await readFile(input.geometryFile, "utf8"));
  const manifest = JSON.parse(await readFile(input.maskManifestFile, "utf8"));
  if (manifest.mapId !== geometry.mapId) throw new Error("OFFICIAL_OWNERSHIP_MAP_MISMATCH");
  const files = new Map(manifest.maskFiles.map((row) => [row.id, row.path]));
  if (files.size !== manifest.maskFiles.length || files.size !== geometry.proposals.length) {
    throw new Error("OFFICIAL_OWNERSHIP_MASK_DENOMINATOR_MISMATCH");
  }
  const art = PNG.sync.read(await readFile(inputPath(geometry.sourceArt.path)));
  const owners = Array.from({ length: art.width * art.height }, () => null);
  const overlaps = new Map();
  const masks = [];
  for (const proposal of geometry.proposals) {
    if (!files.has(proposal.instanceId)) throw new Error("OFFICIAL_OWNERSHIP_MASK_MISSING");
    const mask = PNG.sync.read(await readFile(inputPath(files.get(proposal.instanceId))));
    const [left, top, right, bottom] = proposal.searchWindowPixels;
    if (mask.width !== right - left || mask.height !== bottom - top) {
      throw new Error("OFFICIAL_OWNERSHIP_WINDOW_MISMATCH");
    }
    let foregroundPixels = 0;
    for (let y = 0; y < mask.height; y += 1) for (let x = 0; x < mask.width; x += 1) {
      if (mask.data[(y * mask.width + x) * 4] < 128) continue;
      const gx = left + x; const gy = top + y;
      if (gx < 0 || gx >= art.width || gy < 0 || gy >= art.height) {
        throw new Error("OFFICIAL_OWNERSHIP_MASK_OUTSIDE_ART");
      }
      foregroundPixels += 1;
      const cell = gy * art.width + gx;
      const previous = owners[cell] || [];
      for (const id of previous) {
        const pair = [id, proposal.instanceId].sort().join(" × ");
        overlaps.set(pair, (overlaps.get(pair) || 0) + 1);
      }
      owners[cell] = [...previous, proposal.instanceId];
    }
    masks.push({ instanceId: proposal.instanceId, path: files.get(proposal.instanceId), foregroundPixels });
  }
  const squareInchesPerPixel = geometry.battlefield.widthInches
    * geometry.battlefield.heightInches / (art.width * art.height);
  const sourceLayeringVerification = geometry.sourceLayerRelationships?.length
    ? classifyOfficialPremadeSourceLayeringV1({
      instanceIds: geometry.proposals.map(p => p.instanceId),
      sourceLayerRelationships: geometry.sourceLayerRelationships,
      overlaps: [...overlaps].map(([pair, amount]) => ({ instances: pair.split(" × "), amount })),
      instanceAreas: Object.fromEntries(masks.map(row => [row.instanceId, row.foregroundPixels])),
    }) : null;
  let conflictPixels = 0;
  for (let cell = 0; cell < owners.length; cell += 1) {
    if ((owners[cell]?.length || 0) < 2) continue;
    conflictPixels += 1;
    const i = cell * 4;
    for (let channel = 0; channel < 3; channel += 1) {
      art.data[i + channel] = Math.round(art.data[i + channel] * 0.35
        + [245, 70, 180][channel] * 0.65);
    }
  }
  const report = { schema: "starcraft_tmg_official_source_mask_ownership_audit_v1",
    version: "1.0.0", mapId: geometry.mapId, masks,
    sourcePixelOwnershipOverlapFree: overlaps.size === 0,
    conflictPixels, overlaps: [...overlaps].map(([pair, pixels]) => ({
      pair, pixels, areaSquareInches: Number((pixels * squareInchesPerPixel).toFixed(6)),
    })).sort((a, b) => b.pixels - a.pixels),
    semanticOverlapVerdict: "unassigned_attributes_and_instance_boundaries_require_review",
    ...(sourceLayeringVerification ? { sourceLayeringVerification } : {}),
    shapeChanged: false, rulesAuthorityGranted: false, roomAdmitted: false, trainingTruth: false };
  await mkdir(input.outputDirectory, { recursive: true });
  await writeFile(path.join(input.outputDirectory, "source-overlap-review.png"), PNG.sync.write(art));
  await writeFile(path.join(input.outputDirectory, "source-ownership-audit.json"), JSON.stringify(report, null, 2));
  return report;
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]);
    return pairs;
  }, []));
  if (!options.geometry || !options.masks || !options.out) throw new Error("OFFICIAL_OWNERSHIP_ARGUMENT_MISSING");
  const result = await auditOfficialPremadeSourceMaskOwnershipV1({
    geometryFile: path.resolve(options.geometry), maskManifestFile: path.resolve(options.masks),
    outputDirectory: path.resolve(options.out),
  });
  console.log(JSON.stringify({ mapId: result.mapId, masks: result.masks.length,
    overlappingPairs: result.overlaps.length, overlapFree: result.sourcePixelOwnershipOverlapFree,
    rulesAuthorityGranted: false }));
}
