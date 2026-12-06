// Offline registration of reviewed official terrain-key assets to a layout.
// Search windows are not geometry; the fitted asset's actual alpha contours
// become the placement proposal. Neither class quotas nor Rule defaults run.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { drawLine } from "./ticket-24-slice-254r8-render-kit-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
function fail(code, detail) { throw new Error(`${code}:${detail}`); }
const fixed = (value) => Number(value.toFixed(4));

function foregroundSamples(image, count) {
  const foreground = [];
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      const i = (y * image.width + x) * 4;
      if (image.data[i + 3] < 240) continue;
      foreground.push([x + 0.5 - image.width / 2, y + 0.5 - image.height / 2,
        image.data[i], image.data[i + 1], image.data[i + 2]]);
    }
  }
  if (!foreground.length) fail("OFFICIAL_LAYOUT_POSE_ASSET_EMPTY", "alpha>=240");
  return Array.from({ length: Math.min(count, foreground.length) }, (_, i) => (
    foreground[Math.floor(i * foreground.length / Math.min(count, foreground.length))]));
}

function searchPoses(art, window, ranges, samples) {
  const [left, top, right, bottom] = window;
  const candidates = [];
  for (const angle of ranges.angles) {
    for (const scale of ranges.scales) {
      let best = null;
      const cosine = Math.cos(angle * Math.PI / 180) * scale;
      const sine = Math.sin(angle * Math.PI / 180) * scale;
      const offsets = samples.map(([x, y, r, g, b]) => (
        [x * cosine - y * sine, x * sine + y * cosine, r, g, b]));
      for (const y of ranges.ys) {
        for (const x of ranges.xs) {
          let error = 0;
          for (const [dx, dy, r, g, b] of offsets) {
            const px = Math.floor(x + dx);
            const py = Math.floor(y + dy);
            if (px < left || px >= right || py < top || py >= bottom
              || px < 0 || px >= art.width || py < 0 || py >= art.height) {
              error = Infinity;
              break;
            }
            const i = (py * art.width + px) * 4;
            error += (r - art.data[i]) ** 2 + (g - art.data[i + 1]) ** 2
              + (b - art.data[i + 2]) ** 2;
            if (best && error >= best.error) break;
          }
          if (Number.isFinite(error) && (!best || error < best.error)) {
            best = { x, y, angle, scale, error,
              rmsColourDistance: Math.sqrt(error / (samples.length * 3)) };
          }
        }
      }
      if (best) candidates.push(best);
    }
  }
  return candidates.sort((a, b) => a.error - b.error);
}

function steps(min, max, step) {
  return Array.from({ length: Math.floor((max - min) / step + 0.00001) + 1 }, (_, i) => (
    fixed(min + i * step)));
}

export function fitOfficialPremadeTerrainAssetPoseV1({ art, reference, window }) {
  const [left, top, right, bottom] = window;
  if (![left, top, right, bottom].every(Number.isFinite) || right <= left || bottom <= top) {
    fail("OFFICIAL_LAYOUT_POSE_WINDOW_INVALID", JSON.stringify(window));
  }
  const coarseSamples = foregroundSamples(reference, 128);
  const coarseCandidates = searchPoses(art, window, {
    angles: steps(0, 345, 15), scales: steps(0.45, 1.1, 0.05),
    xs: steps(left + (right - left) * 0.3, left + (right - left) * 0.7, 3),
    ys: steps(top + (bottom - top) * 0.3, top + (bottom - top) * 0.7, 3),
  }, coarseSamples);
  if (!coarseCandidates.length) return { status: "no_fit_in_reviewed_window" };
  // Retain distinct scale/rotation basins rather than refining a single
  // sparse winner. Otherwise aliasing can shrink a wall or misclassify a
  // rotated shrub even when a better, full-sized registration exists.
  const seeds = [];
  for (const candidate of coarseCandidates) {
    if (seeds.some((seed) => Math.abs(seed.scale - candidate.scale) < 0.049
      && Math.abs(seed.angle - candidate.angle) < 14.9)) continue;
    seeds.push(candidate);
    if (seeds.length === 8) break;
  }
  const fineSamples = foregroundSamples(reference, 512);
  const fineCandidates = seeds.flatMap((coarse) => searchPoses(art, window, {
    angles: steps(coarse.angle - 7, coarse.angle + 7, 1),
    scales: steps(Math.max(0.1, coarse.scale - 0.06), coarse.scale + 0.06, 0.01),
    xs: steps(coarse.x - 4, coarse.x + 4, 1), ys: steps(coarse.y - 4, coarse.y + 4, 1),
  }, fineSamples)).sort((a, b) => a.error - b.error);
  const fine = fineCandidates[0];
  if (!fine) return { status: "no_refined_fit_in_reviewed_window" };
  return { status: "pose_candidate_requires_overlay_review", ...fine,
    angle: fixed((fine.angle % 360 + 360) % 360),
    rmsColourDistance: fixed(fine.rmsColourDistance), samples: fineSamples.length,
    refinedBasins: seeds.length,
    method: "official_rgba_multibasin_rgb_registration_v2",
    geometryOrRulesAuthorityGranted: false };
}

function projectAssetFootprint(asset, pose, map, art) {
  const cosine = Math.cos(pose.angle * Math.PI / 180) * pose.scale;
  const sine = Math.sin(pose.angle * Math.PI / 180) * pose.scale;
  return asset.footprint.components.map((component) => ({
    rings: component.rings.map((ring) => ring.map(([nx, ny]) => {
      const localX = nx / 1000 * asset.image.width - asset.image.width / 2;
      const localY = (1 - ny / 1000) * asset.image.height - asset.image.height / 2;
      const x = pose.x + localX * cosine - localY * sine;
      const y = pose.y + localX * sine + localY * cosine;
      return [fixed(x / art.width * map.widthInches),
        fixed((1 - y / art.height) * map.heightInches)];
    })) }));
}

export async function proposeOfficialPremadeLayoutAssetPlacementsV1(input) {
  const sourceManifest = JSON.parse(await readFile(input.sourceManifestFile, "utf8"));
  const windowsBytes = await readFile(input.windowsFile);
  const windows = JSON.parse(windowsBytes.toString("utf8"));
  const map = sourceManifest.maps.find((entry) => entry.mapId === windows.mapId);
  if (!map) fail("OFFICIAL_LAYOUT_POSE_MAP_UNKNOWN", windows.mapId);
  const artBytes = await readFile(path.resolve(ROOT, map.displayArt.path));
  if (sha256(artBytes) !== map.displayArt.sha256) fail("OFFICIAL_LAYOUT_POSE_ART_CHANGED", map.mapId);
  const art = PNG.sync.read(artBytes);
  const libraryBytes = await readFile(input.assetLibraryFile);
  const library = JSON.parse(libraryBytes.toString("utf8"));
  const images = new Map();
  for (const asset of library.assets) {
    const bytes = await readFile(path.resolve(path.dirname(input.assetLibraryFile), asset.image.path));
    if (sha256(bytes) !== asset.image.sha256) fail("OFFICIAL_LAYOUT_POSE_ASSET_CHANGED", asset.name);
    images.set(asset.name, PNG.sync.read(bytes));
  }
  const proposals = [];
  for (const instance of windows.instances) {
    const candidates = instance.pieces.map((name) => {
      const asset = library.assets.find((entry) => entry.name === name);
      if (!asset) fail("OFFICIAL_LAYOUT_POSE_ASSET_UNKNOWN", name);
      const pose = fitOfficialPremadeTerrainAssetPoseV1({ art,
        reference: images.get(name), window: instance.window });
      return { asset, pose };
    }).filter((candidate) => Number.isFinite(candidate.pose.rmsColourDistance))
      .sort((a, b) => a.pose.rmsColourDistance - b.pose.rmsColourDistance);
    const best = candidates[0];
    proposals.push({ instanceId: instance.instanceId, searchWindowPixels: instance.window,
      ...(best ? { piece: best.asset.name, assetId: best.asset.assetId,
        pose: best.pose, geometryInches: projectAssetFootprint(best.asset, best.pose, map, art),
        alternativeClassCandidates: candidates.slice(1).map((candidate) => ({
          piece: candidate.asset.name, rmsColourDistance: candidate.pose.rmsColourDistance,
          pose: candidate.pose })) } : { status: "no_pose_candidate" }),
      overlayReviewed: false, semanticClass: null, terrainSize: null,
      actualTerrainRulesAssigned: false, roomAdmitted: false, trainingTruth: false });
    input.onProgress?.({ instanceId: instance.instanceId, piece: best?.asset.name,
      rms: best?.pose.rmsColourDistance, candidates: candidates.length });
  }
  const foundCounts = Object.fromEntries(library.assets.map((asset) => [asset.name,
    proposals.filter((proposal) => proposal.piece === asset.name).length]));
  const assemblyAudit = map.assembly.map((entry) => ({ piece: entry.piece,
    expected: entry.count, found: foundCounts[entry.piece] || 0,
    matches: entry.count === foundCounts[entry.piece] }));
  await mkdir(input.outputDirectory, { recursive: true });
  const overlay = new PNG({ width: art.width, height: art.height });
  art.data.copy(overlay.data);
  for (const proposal of proposals) {
    for (const component of proposal.geometryInches || []) {
      for (const ring of component.rings) {
        for (let i = 0; i < ring.length; i += 1) {
          const [x0, y0] = ring[i]; const [x1, y1] = ring[(i + 1) % ring.length];
          drawLine(overlay.data, art.width, art.height,
            x0 / map.widthInches * art.width, (1 - y0 / map.heightInches) * art.height,
            x1 / map.widthInches * art.width, (1 - y1 / map.heightInches) * art.height,
            [80, 210, 235], 0);
        }
      }
    }
  }
  await writeFile(path.join(input.outputDirectory, "asset-footprint-overlay.png"),
    PNG.sync.write(overlay));
  const report = { schema: "starcraft_tmg_official_layout_asset_pose_proposals_v1",
    version: "1.0.0", mapId: map.mapId, battlefield: map.battlefield,
    sourceArt: map.displayArt, assetLibrarySha256: sha256(libraryBytes),
    reviewedSearchWindowsSha256: sha256(windowsBytes), proposals, assemblyAudit,
    classQuotaAssignmentUsed: false, fittedPoses: proposals.filter((proposal) => proposal.pose).length,
    allAssemblyCountsMatch: assemblyAudit.every((entry) => entry.matches),
    electronicMapConversionComplete: false, rulesAuthorityGranted: false,
    roomAdmitted: false, trainingTruth: false };
  await writeFile(path.join(input.outputDirectory, "asset-pose-proposals.json"),
    JSON.stringify(report, null, 2));
  return report;
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(process.argv.slice(2).reduce((pairs, item, i, args) => {
    if (item.startsWith("--")) pairs.push([item.slice(2), args[i + 1]]);
    return pairs;
  }, []));
  for (const key of ["source-manifest", "assets", "windows", "out"]) {
    if (!options[key]) fail("OFFICIAL_LAYOUT_POSE_ARGUMENT_MISSING", key);
  }
  const report = await proposeOfficialPremadeLayoutAssetPlacementsV1({
    sourceManifestFile: path.resolve(options["source-manifest"]),
    assetLibraryFile: path.resolve(options.assets), windowsFile: path.resolve(options.windows),
    outputDirectory: path.resolve(options.out), onProgress: (row) => console.log(JSON.stringify(row)),
  });
  console.log(JSON.stringify({ mapId: report.mapId, fittedPoses: report.fittedPoses,
    allAssemblyCountsMatch: report.allAssemblyCountsMatch,
    electronicMapConversionComplete: report.electronicMapConversionComplete }));
}
