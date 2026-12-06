// Explicit offline source-pixel authoring after automatic segmentation stops.
// Contact labels partition the source union; observed overlays retain both masks.
// Neither source relation merges terrain groups,
// choose shrub variants, infer Size, or authorize runtime movement/LOS openings.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { measureOfficialPremadeSourceMasksV1 } from "./official-premade-source-mask-geometry-v1.mjs";
import { auditOfficialPremadeSourceMaskOwnershipV1 } from "./official-premade-source-mask-ownership-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { PNG } = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"))("pngjs");
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fail = (code) => { throw new Error(code); };
function localFile(relative) {
  const file = path.resolve(ROOT, relative);
  if (!file.startsWith(`${ROOT}${path.sep}`)) fail("OFFICIAL_AUTHOR_PATH_OUTSIDE_WORKTREE");
  return file;
}
function inside(x, y, ring) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i]; const [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

export async function authorOfficialPremadeSourceV1(input) {
  const authorBytes = await readFile(input.authoringFile);
  const author = JSON.parse(authorBytes);
  const fromSource = Boolean(input.sourceManifestFile);
  let saved; let lineage;
  if (fromSource) {
    if (input.geometryFile || input.maskManifestFile) fail("OFFICIAL_AUTHOR_AMBIGUOUS_INPUT_MODE");
    const manifestBytes = await readFile(input.sourceManifestFile);
    const manifest = JSON.parse(manifestBytes);
    const source = manifest.maps.find((row) => row.mapId === author.mapId);
    if (!source || !author.instances?.length) fail("OFFICIAL_AUTHOR_SOURCE_LAYOUT_MISSING");
    const ids = author.instances.map((row) => row.instanceId);
    if (new Set(ids).size !== ids.length || ids.some((id) => typeof id !== "string"
      || !/^[a-z0-9][a-z0-9-]*$/.test(id))) fail("OFFICIAL_AUTHOR_INVALID_SOURCE_INSTANCE_IDS");
    const outlineIds = (author.outlineReplacements || []).map((row) => row.instanceId);
    if (outlineIds.length !== ids.length || new Set(outlineIds).size !== ids.length
      || ids.some((id) => !outlineIds.includes(id))) fail("OFFICIAL_AUTHOR_INCOMPLETE_SOURCE_OUTLINES");
    if (author.instances.some((row) => !row.pieceCandidates?.length
      || row.pieceCandidates.some((piece) => !source.assembly.some((a) => a.piece === piece)))) {
      fail("OFFICIAL_AUTHOR_UNKNOWN_SOURCE_PIECE");
    }
    if (ids.length !== source.assembly.reduce((count, row) => count + row.count, 0)) {
      fail("OFFICIAL_AUTHOR_SOURCE_INSTANCE_COUNT_MISMATCH");
    }
    saved = { mapId: source.mapId, sourceArt: source.displayArt, battlefield: source.battlefield,
      sourceLineage: { manifest: path.relative(ROOT, input.sourceManifestFile),
        manifestSha256: sha(manifestBytes), pdfPage: source.pdfPage, printedPage: source.printedPage,
        assembly: source.assembly, countCheckDoesNotAssignVariants: true },
      proposals: author.instances.map((row) => ({ instanceId: row.instanceId,
        pieceCandidates: row.pieceCandidates })), rulesAuthorityGranted: false, trainingTruth: false };
    lineage = { mapId: source.mapId, maskFiles: [] };
  } else {
    saved = JSON.parse(await readFile(input.geometryFile, "utf8"));
    lineage = JSON.parse(await readFile(input.maskManifestFile, "utf8"));
  }
  const measurementPolicy = input.measurementPolicy || (fromSource
    ? "native_source_pixels_v1" : "local_200_grid_v1");
  const artBytes = await readFile(localFile(saved.sourceArt.path));
  const art = PNG.sync.read(artBytes);
  if (author.mapId !== saved.mapId || lineage.mapId !== saved.mapId
    || author.sourceArtSha256 !== saved.sourceArt.sha256 || sha(artBytes) !== saved.sourceArt.sha256) {
    fail("OFFICIAL_AUTHOR_SOURCE_MISMATCH");
  }
  if (author.coordinateSpace !== "source_pixels_top_left" || author.rulesAuthorityGranted !== false) {
    fail("OFFICIAL_AUTHOR_NOT_OFFLINE_SOURCE_LABELS");
  }
  const files = new Map(lineage.maskFiles.map((row) => [row.id, row.path]));
  const records = new Map(saved.proposals.map((p) => [p.instanceId, p]));
  if (files.size !== lineage.maskFiles.length || records.size !== saved.proposals.length
    || (!fromSource && files.size !== records.size)) fail("OFFICIAL_AUTHOR_DENOMINATOR_MISMATCH");
  const masks = new Map(); const originalHashes = {};
  for (const [id, proposal] of records) {
    if (fromSource) { masks.set(id, new Set()); originalHashes[id] = null; continue; }
    if (!files.has(id)) fail("OFFICIAL_AUTHOR_MASK_MISSING");
    const bytes = await readFile(localFile(files.get(id))); originalHashes[id] = sha(bytes);
    const image = PNG.sync.read(bytes);
    const [left, top, right, bottom] = proposal.searchWindowPixels;
    if (image.width !== right - left || image.height !== bottom - top) fail("OFFICIAL_AUTHOR_MASK_WINDOW_MISMATCH");
    const cells = new Set();
    for (let y = 0; y < image.height; y += 1) for (let x = 0; x < image.width; x += 1) {
      if (image.data[(y * image.width + x) * 4] < 128) continue;
      const gx = left + x; const gy = top + y;
      if (gx < 0 || gy < 0 || gx >= art.width || gy >= art.height) fail("OFFICIAL_AUTHOR_SOURCE_OUTSIDE_ART");
      cells.add(gy * art.width + gx);
    }
    masks.set(id, cells);
  }
  const changed = new Set(); const operations = [];
  const sourceLayers = author.sourceLayerRelationships ?? saved.sourceLayerRelationships ?? [];
  if (!Array.isArray(sourceLayers)) fail("OFFICIAL_AUTHOR_INVALID_SOURCE_LAYERS");
  for (const replacement of author.outlineReplacements || []) {
    if (!masks.has(replacement.instanceId)) fail("OFFICIAL_AUTHOR_UNKNOWN_INSTANCE");
    const rings = replacement.ringsSourcePixels;
    if (!rings?.length || rings.some((r) => r.length < 3 || r.some((p) => p.length !== 2
      || !p.every(Number.isFinite) || p[0] < 0 || p[1] < 0 || p[0] > art.width || p[1] > art.height))) {
      fail("OFFICIAL_AUTHOR_INVALID_OUTLINE");
    }
    const cells = new Set();
    const xs = rings[0].map((p) => p[0]); const ys = rings[0].map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y += 1) {
      for (let x = Math.floor(Math.min(...xs)); x < Math.ceil(Math.max(...xs)); x += 1) {
        if (inside(x + 0.5, y + 0.5, rings[0])
          && !rings.slice(1).some((r) => inside(x + 0.5, y + 0.5, r))) cells.add(y * art.width + x);
      }
    }
    if (!cells.size) fail("OFFICIAL_AUTHOR_EMPTY_OUTLINE");
    operations.push({ kind: "explicit_source_outline", instanceId: replacement.instanceId,
      beforePixels: masks.get(replacement.instanceId).size, afterPixels: cells.size,
      reviewNote: replacement.reviewNote });
    masks.set(replacement.instanceId, cells); changed.add(replacement.instanceId);
  }
  for (const split of author.instanceSeparators || []) {
    const [leftId, rightId] = split.instances;
    if (leftId === rightId || !masks.has(leftId) || !masks.has(rightId)) fail("OFFICIAL_AUTHOR_INVALID_SPLIT_IDS");
    const [a, b] = split.lineSourcePixels;
    if (!a || !b || [...a, ...b].some((v) => !Number.isFinite(v))
      || (a[0] === b[0] && a[1] === b[1])) fail("OFFICIAL_AUTHOR_INVALID_SEPARATOR");
    const union = new Set([...masks.get(leftId), ...masks.get(rightId)]);
    const partitionScope = split.partitionScope || "whole_union_legacy";
    if (!["whole_union_legacy", "shared_pixels_only"].includes(partitionScope)) {
      fail("OFFICIAL_AUTHOR_UNKNOWN_PARTITION_SCOPE");
    }
    if (partitionScope === "shared_pixels_only") {
      if (!split.instances.includes(split.positiveSideInstance)) fail("OFFICIAL_AUTHOR_INVALID_PARTITION_OWNER");
      const beforeLeft = masks.get(leftId); const beforeRight = masks.get(rightId);
      const shared = new Set([...beforeLeft].filter(cell => beforeRight.has(cell)));
      const afterLeft = new Set(beforeLeft); const afterRight = new Set(beforeRight);
      for (const cell of shared) {
        const x = cell % art.width + 0.5; const y = Math.floor(cell / art.width) + 0.5;
        const side = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
        const owner = side >= 0 ? split.positiveSideInstance
          : split.instances.find(id => id !== split.positiveSideInstance);
        (owner === leftId ? afterRight : afterLeft).delete(cell);
      }
      let nonSharedSourcePixelsChanged = 0;
      for (const cell of union) {
        if (shared.has(cell)) continue;
        if (beforeLeft.has(cell) !== afterLeft.has(cell)
          || beforeRight.has(cell) !== afterRight.has(cell)) nonSharedSourcePixelsChanged += 1;
      }
      if (!afterLeft.size || !afterRight.size || nonSharedSourcePixelsChanged !== 0
        || afterLeft.size + afterRight.size !== union.size) {
        fail("OFFICIAL_AUTHOR_CONTACT_PARTITION_CHANGED_NONSHARED_PIXELS");
      }
      masks.set(leftId, afterLeft); masks.set(rightId, afterRight);
      changed.add(leftId); changed.add(rightId);
      operations.push({ kind: "explicit_source_instance_partition", instances: split.instances,
        lineSourcePixels: split.lineSourcePixels, positiveSideInstance: split.positiveSideInstance,
        partitionScope, sharedPixelsAssigned: shared.size, nonSharedSourcePixelsChanged,
        originalUnionPixels: union.size, partitionPixels: afterLeft.size + afterRight.size,
        unionPreserved: true, reviewNote: split.reviewNote });
      continue;
    }
    const positive = new Set(); const negative = new Set();
    for (const cell of union) {
      const x = cell % art.width + 0.5; const y = Math.floor(cell / art.width) + 0.5;
      const side = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      (side >= 0 ? positive : negative).add(cell);
    }
    if (!positive.size || !negative.size || !split.instances.includes(split.positiveSideInstance)) {
      fail("OFFICIAL_AUTHOR_EMPTY_OR_INVALID_PARTITION");
    }
    const otherId = split.positiveSideInstance === leftId ? rightId : leftId;
    masks.set(split.positiveSideInstance, positive); masks.set(otherId, negative);
    changed.add(leftId); changed.add(rightId);
    operations.push({ kind: "explicit_source_instance_partition", instances: split.instances,
      lineSourcePixels: split.lineSourcePixels, positiveSideInstance: split.positiveSideInstance,
      originalUnionPixels: union.size, partitionPixels: positive.size + negative.size,
      unionPreserved: union.size === positive.size + negative.size, reviewNote: split.reviewNote });
  }
  for (const resolution of author.explicitOverlapOwners || []) {
    if (!resolution.instances.includes(resolution.owner) || resolution.instances.length !== 2
      || resolution.instances.some((id) => !masks.has(id))) fail("OFFICIAL_AUTHOR_INVALID_OVERLAP_OWNER");
    const [a, b] = resolution.instances.map((id) => masks.get(id));
    const conflict = [...a].filter((cell) => b.has(cell));
    if (conflict.length !== resolution.expectedSharedPixels) fail("OFFICIAL_AUTHOR_OVERLAP_SCOPE_CHANGED");
    const otherId = resolution.instances.find((id) => id !== resolution.owner);
    for (const cell of conflict) masks.get(otherId).delete(cell);
    changed.add(otherId);
    operations.push({ kind: "explicit_shared_pixel_owner", ...resolution, resolvedPixels: conflict.length,
      unionPreserved: true });
  }
  await mkdir(input.outputDirectory, { recursive: true });
  const proposals = []; const newFiles = new Map(files);
  for (const id of changed) {
    const cells = masks.get(id); if (!cells.size) fail("OFFICIAL_AUTHOR_INSTANCE_ERASED");
    const xs = [...cells].map((v) => v % art.width); const ys = [...cells].map((v) => Math.floor(v / art.width));
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1];
    const image = new PNG({ width: box[2] - box[0], height: box[3] - box[1] });
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
    for (const cell of cells) {
      const index = ((Math.floor(cell / art.width) - box[1]) * image.width + cell % art.width - box[0]) * 4;
      image.data[index] = 255; image.data[index + 1] = 255; image.data[index + 2] = 255;
    }
    const file = `${id}-authored-source-mask.png`; const absolute = path.join(input.outputDirectory, file);
    await writeFile(absolute, PNG.sync.write(image)); newFiles.set(id, path.relative(ROOT, absolute));
    const previous = records.get(id);
    proposals.push({ instanceId: id, pieceCandidates: previous.pieceCandidates,
      searchWindowPixels: box, mask: file, evidence: {
        method: "explicit_source_outline_and_instance_labels_v1", authoringSha256: sha(authorBytes),
        originalMaskSha256: originalHashes[id], foregroundPixels: cells.size,
        terrainGroupingChanged: false, colourIsGameplayAttribute: false },
      geometryAuthorityGranted: false, trainingTruth: false });
  }
  const maskReport = { ...saved, proposals, schema: "starcraft_tmg_official_source_authored_masks_v1",
    ...(sourceLayers.length ? { sourceLayerRelationships: sourceLayers } : {}),
    partialSelection: true, authoringSource: path.relative(ROOT, input.authoringFile),
    authoringSha256: sha(authorBytes), operations, rulesAuthorityGranted: false, roomAdmitted: false };
  const masksFile = path.join(input.outputDirectory, "source-mask-proposals.json");
  await writeFile(masksFile, JSON.stringify(maskReport, null, 2));
  const unchanged = saved.proposals.filter((p) => !changed.has(p.instanceId));
  const reuseFile = path.join(input.outputDirectory, "unchanged-source-geometry.json");
  await writeFile(reuseFile, JSON.stringify({ ...saved, proposals: unchanged }, null, 2));
  const measured = await measureOfficialPremadeSourceMasksV1({ masksFile,
    outputDirectory: input.outputDirectory, reuseGeometryFiles: unchanged.length ? [reuseFile] : [],
    windowsFile: input.windowsFile || (fromSource ? input.authoringFile : null), measurementPolicy });
  const manifestFile = path.join(input.outputDirectory, "source-mask-manifest.json");
  await writeFile(manifestFile, JSON.stringify({ mapId: saved.mapId,
    maskFiles: [...newFiles].map(([id, file]) => ({ id, path: file })) }, null, 2));
  const audit = await auditOfficialPremadeSourceMaskOwnershipV1({
    geometryFile: path.join(input.outputDirectory, "source-geometry-proposals.json"),
    maskManifestFile: manifestFile, outputDirectory: path.join(input.outputDirectory, "ownership") });
  const checks = (author.independentSourceLandmarks || []).map((check) => {
    const cells = masks.get(check.instanceId);
    if (!cells) fail("OFFICIAL_AUTHOR_UNKNOWN_LANDMARK_INSTANCE");
    const points = (values) => values.map(([x, y]) => ({ sourcePixel: [x, y],
      covered: cells.has(y * art.width + x) }));
    const foreground = points(check.foreground); const background = points(check.background);
    return { instanceId: check.instanceId, foreground, background,
      passed: foreground.every((p) => p.covered) && background.every((p) => !p.covered),
      usedToGenerateMask: false };
  });
  const result = { schema: "starcraft_tmg_official_source_authoring_receipt_v1",
    version: author.instanceSeparators?.some(row => row.partitionScope === "shared_pixels_only") ? "1.2.0" : "1.1.0",
    inputMode: fromSource ? "explicit_original_source_outlines" : "saved_mask_incremental_authoring",
    measurementPolicy,
    mapId: saved.mapId, authoringSha256: sha(authorBytes), sourceArtSha256: saved.sourceArt.sha256,
    changedInstances: [...changed], unchangedGeometryReused: unchanged.map((p) => p.instanceId),
    unchangedGeometryExact: unchanged.every((p) => JSON.stringify(p)
      === JSON.stringify(measured.proposals.find((q) => q.instanceId === p.instanceId))),
    operations, independentSourceLandmarks: checks,
    completeInstanceSelection: measured.completeInstanceSelection,
    sampledAreaPreserved: measured.proposals.every((p) => p.measurement.sampledAreaPreserved),
    sourcePixelOwnershipOverlapFree: audit.sourcePixelOwnershipOverlapFree,
    overlappingPairs: audit.overlaps.length,
    ...(sourceLayers.length ? { sourceLayerRelationships: sourceLayers,
      sourceLayeringVerification: audit.sourceLayeringVerification } : {}),
    sourceAuthoringChecksPassed: (audit.sourceLayeringVerification?.sourceLayeringChecksPassed
      ?? audit.sourcePixelOwnershipOverlapFree)
      && measured.completeInstanceSelection && checks.every((p) => p.passed),
    fullVisualOutlineApproval: false, terrainAttributesAssigned: false,
    rulesAuthorityGranted: false, roomAdmitted: false, trainingTruth: false };
  await writeFile(path.join(input.outputDirectory, "source-authoring-receipt.json"), JSON.stringify(result, null, 2));
  return result;
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]); return pairs;
  }, []));
  for (const key of ["authoring", "out", ...(options["source-manifest"] ? [] : ["geometry", "masks", "windows"])]) {
    if (!options[key]) fail("OFFICIAL_AUTHOR_ARGUMENT_MISSING");
  }
  const result = await authorOfficialPremadeSourceV1({ geometryFile: options.geometry ? path.resolve(options.geometry) : null,
    maskManifestFile: options.masks ? path.resolve(options.masks) : null,
    sourceManifestFile: options["source-manifest"] ? path.resolve(options["source-manifest"]) : null,
    measurementPolicy: options["measurement-policy"] || undefined,
    authoringFile: path.resolve(options.authoring),
    windowsFile: options.windows ? path.resolve(options.windows) : null, outputDirectory: path.resolve(options.out) });
  console.log(JSON.stringify(result));
}
