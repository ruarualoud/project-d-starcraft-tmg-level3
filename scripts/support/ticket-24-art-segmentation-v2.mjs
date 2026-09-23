#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-1 — deterministic ART-ALIGNED segmentation
 * toolchain v2 (OFFLINE authoring tool; never shipped, never run at runtime;
 * runtime pixel inference remains forbidden).
 *
 * Generalises the 254-R6 Lost Temple tool
 * (scripts/support/ticket-24-semantic-segmentation-v1.mjs) to any map art and
 * replaces its hand-picked Lost-Temple-only cluster unions with MEASURED
 * candidate classes derived from each cluster's own HSV/edge statistics. The
 * topology-anchor authoring route is rejected by the user and this tool never
 * reads any topology record: the ONLY input is the background art PNG.
 *
 * Pipeline (per map):
 *   1. decode the art with the repo-local pngjs (no new dependency);
 *   2. preprocessing evidence: byte-identical source copy + luma/Sobel edge
 *      map + luminance-texture map;
 *   3. candidate segmentation: deterministic k-means colour clusters
 *      (fixed seed), each cluster auto-assigned to a measured VISUAL
 *      candidate class (water_like / foliage_like / bare_ground /
 *      stone_like / dark_region / unassigned) by documented HSV rules;
 *   4. per-cluster 4-connected components with concrete anchors
 *      (art-pixel AND normalized coordinates);
 *   5. vectorization: majority-grid cleanup, Moore boundary tracing with
 *      hole detection, Douglas-Peucker simplification -> proposed-contours
 *      (normalized [0,1000]^2 multipolygon candidates, holes preserved);
 *   6. ambiguity detection: dark regions (void vs shadow), small bright-blue
 *      specks (mineral vs water), soft-boundary tolerance disclosure;
 *   7. params + provenance report (source sha256, tool version, every
 *      parameter) — the report is deterministic (no wall-clock fields).
 *
 * Default input set (R8-1 samples; formal bindings are authored in R8-2):
 *   Lost Temple, Blue Storm, Abyssal Reef.
 *
 * Output root: build/ticket-24-slice-254r8-art-aligned-segmentation-v1/<slug>/
 * Everything is classified by a HUMAN reviewer later (review bench); nothing
 * here carries rules semantics and nothing is consumed at runtime.
 */

import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

export const TOOL_VERSION = "ticket-24-art-segmentation-v2.1.0";
export const DETERMINISTIC_SEED = 20260923;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const DEFAULT_OUT_ROOT = path.join(ROOT,
  "build/ticket-24-slice-254r8-art-aligned-segmentation-v1");

export const SAMPLE_MAPS = Object.freeze([
  { slug: "lost-temple",
    seedId: "sc1_lost_temple_v1",
    art: "assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png" },
  { slug: "blue-storm",
    seedId: "sc1_blue_storm_1_2_v1",
    art: "assets/client/battlefield/maps/brood-war/blue-storm-display-v3.png" },
  { slug: "abyssal-reef",
    seedId: "sc2_abyssal_reef_le_v1",
    art: "assets/client/battlefield/maps/starcraft-2/abyssal-reef-display-v1.png" },
]);

// Measured visual-candidate classification rules (hue degrees, s/v in [0,1],
// texture = per-cluster mean local-luminance stddev). These name VISUAL
// candidates only; rules semantics are a later human step. Monochrome maps
// (e.g. Abyssal Reef, where the whole palette sits in the teal band) are
// handled by splitting the blue band at its own pixel-weighted median
// texture: smooth blue -> water_like, rough blue -> rough_ground.
export const CANDIDATE_RULES_V2 = Object.freeze([
  { id: "water_like", colour: [40, 110, 220],
    test: "h in [180,270] and s >= 0.25 and cluster mean texture <= "
      + "blue-band pixel-weighted median texture" },
  { id: "rough_ground", colour: [150, 110, 180],
    test: "h in [180,270] and s >= 0.25 and cluster mean texture > "
      + "blue-band pixel-weighted median texture (rough ice/rock/platform)" },
  { id: "foliage_like", colour: [46, 140, 60],
    test: "h in [60,175) and s >= 0.22" },
  { id: "bare_ground", colour: [190, 150, 90],
    test: "h in [15,60) and s >= 0.20 and v >= 0.28" },
  { id: "stone_like", colour: [200, 200, 205],
    test: "s < 0.22 and v >= 0.45" },
  { id: "dark_region", colour: [120, 60, 160],
    test: "v < 0.22 and s < 0.35 (hue classes win first: saturated dark "
      + "pixels such as jungle shadow stay foliage, not void candidates)" },
]);

function classifyCluster(hsv, meanTexture, blueBandMedianTexture) {
  const { h, s, v } = hsv;
  if (h >= 180 && h <= 270 && s >= 0.25) {
    return meanTexture <= blueBandMedianTexture ? "water_like" : "rough_ground";
  }
  if (h >= 60 && h < 175 && s >= 0.22) return "foliage_like";
  if (h >= 15 && h < 60 && s >= 0.20 && v >= 0.28) return "bare_ground";
  if (s < 0.22 && v >= 0.45) return "stone_like";
  if (v < 0.22 && s < 0.35) return "dark_region";
  return "unassigned";
}

const K = 10;
const KMEANS_ITERATIONS = 20;
const ASCII_COLS = 96;
const ASCII_ROWS = 64;
const GRID = 200; // 200x200 cells => 5 normalized units per cell
const MIN_COMPONENT_CELLS = 24; // 600 norm-units^2
const DP_EPSILON = 6; // normalized units
const MIN_COMPONENT_PIXEL_SHARE = 0.0004; // ~0.04% of the art
const SMALL_SPECK_AREA_NORM2 = 2000; // bright specks below this are ambiguous

const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
const { PNG } = requireExpo("pngjs");

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function rgbToHsv(r, g, b) {
  const rn = r / 255; const gn = g / 255; const bn = b / 255;
  const max = Math.max(rn, gn, bn); const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta > 0) {
    if (max === rn) h = 60 * (((gn - bn) / delta) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / delta + 2);
    else h = 60 * ((rn - gn) / delta + 4);
  }
  if (h < 0) h += 360;
  return { h: Math.round(h * 10) / 10,
    s: max === 0 ? 0 : Math.round((delta / max) * 1000) / 1000,
    v: Math.round(max * 1000) / 1000 };
}

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function segmentMap({ slug, seedId, art }, outRoot) {
  const outDir = path.join(outRoot, slug);
  await mkdir(outDir, { recursive: true });
  // Remove stale generated artifacts from earlier runs so a changed
  // classification never leaves orphan masks behind (the bench HTML and any
  // human exports are preserved).
  const GENERATED_PREFIXES = ["candidate-", "mask-", "combined-", "ascii-"];
  const GENERATED_FILES = new Set(["proposed-contours-overlay.png",
    "proposed-contours.json", "ambiguities.json", "segmentation-report.json"]);
  for (const entry of await readdir(outDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (GENERATED_FILES.has(entry.name)
      || GENERATED_PREFIXES.some((prefix) => entry.name.startsWith(prefix))) {
      await rm(path.join(outDir, entry.name), { force: true });
    }
  }
  const sourceBytes = await readFile(path.join(ROOT, art));
  const sourceSha = sha256(sourceBytes);
  const png = PNG.sync.read(sourceBytes);
  const { width, height, data } = png;
  await copyFile(path.join(ROOT, art), path.join(outDir,
    `source-${slug}.png`));

  const pixelCount = width * height;
  const minComponentPixels = Math.max(200,
    Math.round(pixelCount * MIN_COMPONENT_PIXEL_SHARE));
  const luma = new Float32Array(pixelCount);
  for (let i = 0; i < pixelCount; i += 1) {
    const o = i * 4;
    luma[i] = 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2];
  }

  // ── Sobel edge strength on luminance ────────────────────────────────────
  const edges = new Float32Array(pixelCount);
  let edgeMax = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      const gx = -luma[i - width - 1] - 2 * luma[i - 1] - luma[i + width - 1]
        + luma[i - width + 1] + 2 * luma[i + 1] + luma[i + width + 1];
      const gy = -luma[i - width - 1] - 2 * luma[i - width] - luma[i - width + 1]
        + luma[i + width - 1] + 2 * luma[i + width] + luma[i + width + 1];
      const magnitude = Math.hypot(gx, gy);
      edges[i] = magnitude;
      if (magnitude > edgeMax) edgeMax = magnitude;
    }
  }
  const edgePng = new PNG({ width, height });
  for (let i = 0; i < pixelCount; i += 1) {
    const value = Math.min(255, Math.round((edges[i] / edgeMax) * 255));
    const o = i * 4;
    edgePng.data[o] = value; edgePng.data[o + 1] = value;
    edgePng.data[o + 2] = value; edgePng.data[o + 3] = 255;
  }
  await writeFile(path.join(outDir, "mask-edges-sobel.png"),
    PNG.sync.write(edgePng));

  // ── Luminance texture map (local stddev, 8px window, 2x downsampled) ────
  // Computed before clustering because candidate classification uses the
  // per-cluster mean texture to split monochrome hue bands.
  const texture = new Float32Array(pixelCount);
  const TEX_RADIUS = 8;
  for (let y = TEX_RADIUS; y < height - TEX_RADIUS; y += 2) {
    for (let x = TEX_RADIUS; x < width - TEX_RADIUS; x += 2) {
      let sum = 0; let sumSq = 0; let n = 0;
      for (let dy = -TEX_RADIUS; dy <= TEX_RADIUS; dy += 4) {
        for (let dx = -TEX_RADIUS; dx <= TEX_RADIUS; dx += 4) {
          const value = luma[(y + dy) * width + (x + dx)];
          sum += value; sumSq += value * value; n += 1;
        }
      }
      const mean = sum / n;
      const deviation = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
      const i = y * width + x;
      texture[i] = deviation;
      texture[i + 1] = deviation;
      texture[i + width] = deviation;
      texture[i + width + 1] = deviation;
    }
  }
  let textureMax = 0;
  for (let i = 0; i < pixelCount; i += 1) {
    if (texture[i] > textureMax) textureMax = texture[i];
  }
  const texturePng = new PNG({ width, height });
  for (let i = 0; i < pixelCount; i += 1) {
    const value = Math.min(255, Math.round((texture[i] / textureMax) * 255));
    const o = i * 4;
    texturePng.data[o] = value; texturePng.data[o + 1] = value;
    texturePng.data[o + 2] = value; texturePng.data[o + 3] = 255;
  }
  await writeFile(path.join(outDir, "mask-texture-luma-stddev.png"),
    PNG.sync.write(texturePng));

  // ── Deterministic k-means colour clustering ─────────────────────────────
  const rng = mulberry32(DETERMINISTIC_SEED);
  const sampleStride = 4;
  const samples = [];
  for (let i = 0; i < pixelCount; i += sampleStride) {
    const o = i * 4;
    samples.push([data[o], data[o + 1], data[o + 2]]);
  }
  const centroids = [samples[Math.floor(rng() * samples.length)].slice()];
  while (centroids.length < K) {
    const distances = samples.map((pixel) => Math.min(...centroids.map(
      (centroid) => ((pixel[0] - centroid[0]) ** 2
        + (pixel[1] - centroid[1]) ** 2 + (pixel[2] - centroid[2]) ** 2))));
    const total = distances.reduce((sum, value) => sum + value, 0);
    let pick = rng() * total;
    let chosen = samples[samples.length - 1];
    for (let i = 0; i < samples.length; i += 1) {
      pick -= distances[i];
      if (pick <= 0) { chosen = samples[i]; break; }
    }
    centroids.push(chosen.slice());
  }
  const assign = new Uint8Array(pixelCount);
  const sums = Array.from({ length: K }, () => [0, 0, 0, 0]);
  for (let iteration = 0; iteration < KMEANS_ITERATIONS; iteration += 1) {
    for (const row of sums) { row[0] = 0; row[1] = 0; row[2] = 0; row[3] = 0; }
    for (let i = 0; i < pixelCount; i += 1) {
      const o = i * 4;
      const r = data[o]; const g = data[o + 1]; const b = data[o + 2];
      let best = 0; let bestDistance = Infinity;
      for (let c = 0; c < K; c += 1) {
        const distance = (r - centroids[c][0]) ** 2
          + (g - centroids[c][1]) ** 2 + (b - centroids[c][2]) ** 2;
        if (distance < bestDistance) { bestDistance = distance; best = c; }
      }
      assign[i] = best;
      sums[best][0] += r; sums[best][1] += g; sums[best][2] += b;
      sums[best][3] += 1;
    }
    for (let c = 0; c < K; c += 1) {
      if (sums[c][3] > 0) {
        centroids[c] = [sums[c][0] / sums[c][3], sums[c][1] / sums[c][3],
          sums[c][2] / sums[c][3]];
      }
    }
  }
  const order = [...Array(K).keys()].sort((a, b) => (
    (centroids[a][0] + centroids[a][1] + centroids[a][2])
      - (centroids[b][0] + centroids[b][1] + centroids[b][2])));
  const remap = new Uint8Array(K);
  order.forEach((cluster, index) => { remap[cluster] = index; });
  for (let i = 0; i < pixelCount; i += 1) assign[i] = remap[assign[i]];
  const orderedCentroids = order.map((cluster) => centroids[cluster]);

  // Per-cluster mean texture + blue-band pixel-weighted median texture.
  const textureSum = new Float64Array(K);
  const textureCount = new Float64Array(K);
  for (let i = 0; i < pixelCount; i += 1) {
    textureSum[assign[i]] += texture[i];
    textureCount[assign[i]] += 1;
  }
  const meanTexture = [...Array(K).keys()].map((c) => (
    textureCount[c] > 0 ? textureSum[c] / textureCount[c] : 0));
  const blueEntries = [];
  for (let c = 0; c < K; c += 1) {
    const hsv = rgbToHsv(...orderedCentroids[c].map((value) => Math.round(value)));
    if (hsv.h >= 180 && hsv.h <= 270 && hsv.s >= 0.25) {
      blueEntries.push({ cluster: c, meanTexture: meanTexture[c],
        pixels: textureCount[c] });
    }
  }
  blueEntries.sort((a, b) => a.meanTexture - b.meanTexture);
  let blueBandMedianTexture = Infinity;
  if (blueEntries.length > 1) {
    const half = blueEntries.reduce((sum, entry) => sum + entry.pixels, 0) / 2;
    let cumulative = 0;
    for (const entry of blueEntries) {
      cumulative += entry.pixels;
      if (cumulative >= half) { blueBandMedianTexture = entry.meanTexture; break; }
    }
  }

  // ── Per-cluster masks + combined palette map ────────────────────────────
  const PALETTE = [
    [8, 12, 24], [14, 52, 96], [26, 86, 142], [42, 122, 90], [70, 142, 62],
    [126, 128, 60], [150, 106, 52], [176, 148, 92], [120, 120, 128],
    [216, 208, 176],
  ];
  const combined = new PNG({ width, height });
  for (let i = 0; i < pixelCount; i += 1) {
    const colour = PALETTE[assign[i] % PALETTE.length];
    const o = i * 4;
    combined.data[o] = colour[0]; combined.data[o + 1] = colour[1];
    combined.data[o + 2] = colour[2]; combined.data[o + 3] = 255;
  }
  await writeFile(path.join(outDir, "combined-clusters.png"),
    PNG.sync.write(combined));

  const clusterReports = [];
  for (let c = 0; c < K; c += 1) {
    const maskPng = new PNG({ width, height });
    let count = 0;
    for (let i = 0; i < pixelCount; i += 1) {
      const o = i * 4;
      const on = assign[i] === c;
      if (on) count += 1;
      maskPng.data[o] = on ? 255 : 0; maskPng.data[o + 1] = on ? 255 : 0;
      maskPng.data[o + 2] = on ? 255 : 0; maskPng.data[o + 3] = 255;
    }
    await writeFile(path.join(outDir,
      `mask-cluster-${String(c).padStart(2, "0")}.png`),
      PNG.sync.write(maskPng));
    const centroid = orderedCentroids[c].map((value) => Math.round(value));
    const hsv = rgbToHsv(...centroid);
    clusterReports.push({ cluster: c, centroidRgb: centroid, centroidHsv: hsv,
      candidateClass: classifyCluster(hsv, meanTexture[c],
        blueBandMedianTexture),
      meanTexture: Math.round(meanTexture[c] * 100) / 100,
      pixels: count,
      share: Math.round((count / pixelCount) * 10000) / 10000,
      meanEdgeStrength: 0, components: [] });
  }

  // ── Connected components per cluster with concrete anchors ──────────────
  const visited = new Uint8Array(pixelCount);
  const stack = new Int32Array(pixelCount);
  for (let c = 0; c < K; c += 1) {
    visited.fill(0);
    const components = [];
    for (let start = 0; start < pixelCount; start += 1) {
      if (assign[start] !== c || visited[start]) continue;
      let top = 0;
      stack[top++] = start;
      visited[start] = 1;
      let area = 0;
      let xMin = width; let xMax = -1; let yMin = height; let yMax = -1;
      let sumX = 0; let sumY = 0; let edgeSum = 0;
      while (top > 0) {
        const i = stack[--top];
        const x = i % width; const y = (i / width) | 0;
        area += 1; sumX += x; sumY += y; edgeSum += edges[i];
        if (x < xMin) xMin = x; if (x > xMax) xMax = x;
        if (y < yMin) yMin = y; if (y > yMax) yMax = y;
        const neighbours = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1,
          y > 0 ? i - width : -1, y < height - 1 ? i + width : -1];
        for (const next of neighbours) {
          if (next >= 0 && !visited[next] && assign[next] === c) {
            visited[next] = 1;
            stack[top++] = next;
          }
        }
      }
      if (area < minComponentPixels) continue;
      const anchorX = Math.round(sumX / area);
      const anchorY = Math.round(sumY / area);
      components.push({
        areaPixels: area,
        bboxArtPixel: { xMin, yMin, xMax, yMax },
        anchorArtPixel: { x: anchorX, y: anchorY },
        anchorNormalized: {
          x: Math.round((anchorX / width) * 1000),
          y: Math.round(1000 - (anchorY / height) * 1000),
        },
        meanEdgeStrength: Math.round((edgeSum / area) * 100) / 100,
      });
    }
    components.sort((a, b) => b.areaPixels - a.areaPixels);
    clusterReports[c].components = components.slice(0, 24);
    clusterReports[c].componentCount = components.length;
    const totalArea = components.reduce((sum, entry) => sum + entry.areaPixels, 0);
    clusterReports[c].meanEdgeStrength = Math.round((components.reduce(
      (sum, entry) => sum + entry.meanEdgeStrength * entry.areaPixels, 0)
      / Math.max(1, totalArea)) * 100) / 100;
  }

  // ── ASCII review map ────────────────────────────────────────────────────
  const cellW = width / ASCII_COLS;
  const cellH = height / ASCII_ROWS;
  const CHARS = "0123456789";
  const lines = [];
  const cellCounts = new Uint16Array(K);
  for (let row = 0; row < ASCII_ROWS; row += 1) {
    let line = "";
    for (let col = 0; col < ASCII_COLS; col += 1) {
      cellCounts.fill(0);
      const x0 = Math.floor(col * cellW); const x1 = Math.floor((col + 1) * cellW);
      const y0 = Math.floor(row * cellH); const y1 = Math.floor((row + 1) * cellH);
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) cellCounts[assign[y * width + x]] += 1;
      }
      let best = 0;
      for (let c = 1; c < K; c += 1) {
        if (cellCounts[c] > cellCounts[best]) best = c;
      }
      line += CHARS[best];
    }
    lines.push(line);
  }
  const ascii = [
    `cluster ascii map (${ASCII_COLS}x${ASCII_ROWS}), one char = dominant k-means cluster`,
    ...clusterReports.map((entry, c) => (
      `  ${CHARS[c]} = rgb(${entry.centroidRgb.join(",")}) hsv(${JSON.stringify(
        entry.centroidHsv)}) candidate=${entry.candidateClass} px=${entry.pixels}`)),
    "",
    ...lines,
    "",
  ].join("\n");
  await writeFile(path.join(outDir, "ascii-clusters.txt"), ascii, "utf8");

  // ── Measured candidate classes (cluster unions by HSV + texture rule) ───
  const candidateIds = [...CANDIDATE_RULES_V2.map((rule) => rule.id), "unassigned"];
  const candidateClusters = Object.fromEntries(candidateIds.map((id) => [id, []]));
  clusterReports.forEach((entry, c) => {
    candidateClusters[entry.candidateClass].push(c);
  });
  const CANDIDATES = CANDIDATE_RULES_V2.map((rule) => ({
    id: rule.id, colour: rule.colour, clusters: candidateClusters[rule.id],
  })).filter((candidate) => candidate.clusters.length > 0);

  // ── Grid cleanup + contour extraction ───────────────────────────────────
  const gridFromMask = (maskOn) => {
    const grid = new Uint8Array(GRID * GRID);
    const counts = new Uint32Array(GRID * GRID);
    const totals = new Uint32Array(GRID * GRID);
    for (let y = 0; y < height; y += 1) {
      const gy = Math.min(GRID - 1, (y / height * GRID) | 0);
      for (let x = 0; x < width; x += 1) {
        const gx = Math.min(GRID - 1, (x / width * GRID) | 0);
        const cell = gy * GRID + gx;
        totals[cell] += 1;
        if (maskOn(y * width + x)) counts[cell] += 1;
      }
    }
    for (let cell = 0; cell < GRID * GRID; cell += 1) {
      grid[cell] = counts[cell] * 2 >= totals[cell] ? 1 : 0;
    }
    for (let pass = 0; pass < 2; pass += 1) {
      const nextGrid = grid.slice();
      for (let gy = 0; gy < GRID; gy += 1) {
        for (let gx = 0; gx < GRID; gx += 1) {
          let on = 0;
          for (let dy = -1; dy <= 1; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              const ny = gy + dy; const nx = gx + dx;
              if (ny < 0 || ny >= GRID || nx < 0 || nx >= GRID) continue;
              on += grid[ny * GRID + nx];
            }
          }
          nextGrid[gy * GRID + gx] = on >= 5 ? 1 : 0;
        }
      }
      grid.set(nextGrid);
    }
    return grid;
  };

  const gridComponents = (grid, target) => {
    const seen = new Uint8Array(GRID * GRID);
    const components = [];
    for (let start = 0; start < GRID * GRID; start += 1) {
      if (grid[start] !== target || seen[start]) continue;
      const cells = [];
      const queue = [start];
      seen[start] = 1;
      while (queue.length) {
        const cell = queue.pop();
        cells.push(cell);
        const cx = cell % GRID; const cy = (cell / GRID) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx; const ny = cy + dy;
          if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
          const next = ny * GRID + nx;
          if (!seen[next] && grid[next] === target) {
            seen[next] = 1;
            queue.push(next);
          }
        }
      }
      components.push(cells);
    }
    return components;
  };

  const traceRing = (grid, cells) => {
    const inSet = new Set(cells);
    let start = cells[0];
    for (const cell of cells) {
      if ((cell / GRID | 0) < (start / GRID | 0)
        || ((cell / GRID | 0) === (start / GRID | 0)
          && cell % GRID < start % GRID)) start = cell;
    }
    const DIRS = [[0, -1], [1, -1], [1, 0], [1, 1],
      [0, 1], [-1, 1], [-1, 0], [-1, -1]];
    const ring = [];
    let current = start;
    let backtrack = 6;
    const maxSteps = cells.length * 8 + 16;
    let second = -1;
    for (let step = 0; step < maxSteps; step += 1) {
      ring.push(current);
      const cx = current % GRID; const cy = (current / GRID) | 0;
      let nextCell = -1; let nextBacktrack = backtrack;
      for (let i = 0; i < 8; i += 1) {
        const direction = (backtrack + 1 + i) % 8;
        const nx = cx + DIRS[direction][0]; const ny = cy + DIRS[direction][1];
        const next = ny * GRID + nx;
        if (nx >= 0 && nx < GRID && ny >= 0 && ny < GRID && inSet.has(next)) {
          nextCell = next;
          nextBacktrack = (direction + 4) % 8;
          break;
        }
      }
      if (nextCell < 0) break;
      if (second < 0) second = nextCell;
      else if (current === start && nextCell === second && ring.length > 2) break;
      current = nextCell;
      backtrack = nextBacktrack;
    }
    return ring;
  };

  const douglasPeucker = (points, epsilon) => {
    if (points.length < 4) return points;
    const keep = new Uint8Array(points.length);
    keep[0] = 1; keep[points.length - 1] = 1;
    const dpStack = [[0, points.length - 1]];
    while (dpStack.length) {
      const [a, b] = dpStack.pop();
      const [ax, ay] = points[a]; const [bx, by] = points[b];
      const length = Math.hypot(bx - ax, by - ay);
      let maxDistance = -1; let maxIndex = -1;
      for (let i = a + 1; i < b; i += 1) {
        const [px, py] = points[i];
        const distance = length === 0
          ? Math.hypot(px - ax, py - ay)
          : Math.abs((by - ay) * px - (bx - ax) * py + bx * ay - by * ax)
            / length;
        if (distance > maxDistance) { maxDistance = distance; maxIndex = i; }
      }
      if (maxDistance > epsilon) {
        keep[maxIndex] = 1;
        dpStack.push([a, maxIndex], [maxIndex, b]);
      }
    }
    return points.filter((_, index) => keep[index]);
  };

  const cellToNormalized = (cell) => [
    Math.round(((cell % GRID) + 0.5) * (1000 / GRID)),
    Math.round(1000 - (((cell / GRID) | 0) + 0.5) * (1000 / GRID)),
  ];

  const proposedByClass = {};
  for (const candidate of CANDIDATES) {
    const maskOn = (i) => candidate.clusters.includes(assign[i]);
    const grid = gridFromMask(maskOn);
    const components = gridComponents(grid, 1)
      .filter((cells) => cells.length >= MIN_COMPONENT_CELLS)
      .sort((a, b) => b.length - a.length);
    const background = grid.map((value) => 1 - value);
    const backgroundComponents = gridComponents(background, 1);
    const borderTouched = new Set();
    for (let index = 0; index < backgroundComponents.length; index += 1) {
      for (const cell of backgroundComponents[index]) {
        const cx = cell % GRID; const cy = (cell / GRID) | 0;
        if (cx === 0 || cy === 0 || cx === GRID - 1 || cy === GRID - 1) {
          borderTouched.add(index);
          break;
        }
      }
    }
    const holeRings = [];
    for (let index = 0; index < backgroundComponents.length; index += 1) {
      if (borderTouched.has(index)) continue;
      const cells = backgroundComponents[index];
      if (cells.length < 6) continue;
      let owner = -1;
      for (const cell of cells) {
        const cx = cell % GRID; const cy = (cell / GRID) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const neighbour = (cy + dy) * GRID + (cx + dx);
          if (grid[neighbour] === 1) {
            owner = components.findIndex((component) => (
              component.includes(neighbour)));
            if (owner >= 0) break;
          }
        }
        if (owner >= 0) break;
      }
      if (owner < 0) continue;
      const ring = traceRing(background, cells).map(cellToNormalized);
      const simplified = douglasPeucker(ring, DP_EPSILON);
      if (simplified.length >= 3) {
        holeRings.push({ owner, ring: simplified });
      }
    }
    proposedByClass[candidate.id] = {
      colour: candidate.colour,
      clusters: candidate.clusters,
      components: components.map((cells, index) => {
        const outer = douglasPeucker(traceRing(grid, cells)
          .map(cellToNormalized), DP_EPSILON);
        const sum = cells.reduce((acc, cell) => {
          acc.x += cell % GRID; acc.y += (cell / GRID) | 0; return acc;
        }, { x: 0, y: 0 });
        const anchorCell = ((sum.y / cells.length) | 0) * GRID
          + ((sum.x / cells.length) | 0);
        return {
          index,
          areaCells: cells.length,
          areaNormalized2: cells.length * (1000 / GRID) ** 2,
          anchorNormalized: cellToNormalized(anchorCell),
          outer,
          holes: holeRings.filter((hole) => hole.owner === index)
            .map((hole) => hole.ring),
        };
      }).filter((component) => component.outer.length >= 3),
    };
    if (proposedByClass[candidate.id].components.length === 0) {
      // A cluster union that survives neither grid cleanup nor the minimum
      // component size is not a candidate; emitting an empty class would be a
      // phantom region. Skip its outputs entirely.
      delete proposedByClass[candidate.id];
      continue;
    }
    const reviewPng = new PNG({ width, height });
    for (let i = 0; i < pixelCount; i += 1) {
      const o = i * 4;
      const on = maskOn(i);
      reviewPng.data[o] = Math.round(data[o] * (on ? 0.35 : 0.75)
        + (on ? candidate.colour[0] * 0.65 : 0));
      reviewPng.data[o + 1] = Math.round(data[o + 1] * (on ? 0.35 : 0.75)
        + (on ? candidate.colour[1] * 0.65 : 0));
      reviewPng.data[o + 2] = Math.round(data[o + 2] * (on ? 0.35 : 0.75)
        + (on ? candidate.colour[2] * 0.65 : 0));
      reviewPng.data[o + 3] = 255;
    }
    await writeFile(path.join(outDir,
      `candidate-${candidate.id}-review.png`), PNG.sync.write(reviewPng));
  }

  // Combined proposed-contour overlay on the faded source.
  const overlay = new PNG({ width, height });
  for (let i = 0; i < pixelCount; i += 1) {
    const o = i * 4;
    overlay.data[o] = Math.round(data[o] * 0.55);
    overlay.data[o + 1] = Math.round(data[o + 1] * 0.55);
    overlay.data[o + 2] = Math.round(data[o + 2] * 0.55);
    overlay.data[o + 3] = 255;
  }
  const drawLine = (from, to, colour) => {
    let x0 = Math.round(from[0] / 1000 * width);
    let y0 = Math.round((1000 - from[1]) / 1000 * height);
    const x1 = Math.round(to[0] / 1000 * width);
    const y1 = Math.round((1000 - to[1]) / 1000 * height);
    const dx = Math.abs(x1 - x0); const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1; const sy = y0 < y1 ? 1 : -1;
    let error = dx - dy;
    for (let guard = 0; guard < 4 * (width + height); guard += 1) {
      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          const px = x0 + ox; const py = y0 + oy;
          if (px < 0 || px >= width || py < 0 || py >= height) continue;
          const o = (py * width + px) * 4;
          overlay.data[o] = colour[0]; overlay.data[o + 1] = colour[1];
          overlay.data[o + 2] = colour[2];
        }
      }
      if (x0 === x1 && y0 === y1) break;
      const twice = 2 * error;
      if (twice > -dy) { error -= dy; x0 += sx; }
      if (twice < dx) { error += dx; y0 += sy; }
    }
  };
  for (const candidate of CANDIDATES) {
    if (!proposedByClass[candidate.id]) continue;
    for (const component of proposedByClass[candidate.id].components) {
      for (const ring of [component.outer, ...component.holes]) {
        for (let i = 0; i < ring.length; i += 1) {
          drawLine(ring[i], ring[(i + 1) % ring.length], candidate.colour);
        }
      }
    }
  }
  await writeFile(path.join(outDir, "proposed-contours-overlay.png"),
    PNG.sync.write(overlay));

  const contoursDoc = {
    schema: "starcraft_tmg_ticket_24_proposed_contours_v2",
    toolVersion: TOOL_VERSION,
    deterministicSeed: DETERMINISTIC_SEED,
    map: { slug, seedId, art: { path: art, sha256: sourceSha,
      pixelSize: { width, height } } },
    parameters: { grid: GRID, minComponentCells: MIN_COMPONENT_CELLS,
      douglasPeuckerEpsilon: DP_EPSILON, majorityPasses: 2 },
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    candidates: proposedByClass,
  };
  const contoursBytes = Buffer.from(`${JSON.stringify(contoursDoc, null, 2)}\n`,
    "utf8");
  await writeFile(path.join(outDir, "proposed-contours.json"), contoursBytes);

  // ── Ambiguity detection (honest, anchored, never silently resolved) ─────
  const ambiguities = [];
  for (const component of proposedByClass.dark_region?.components ?? []) {
    ambiguities.push({
      kind: "dark_region_void_vs_shadow",
      candidateClass: "dark_region",
      anchorNormalized: component.anchorNormalized,
      areaNormalized2: component.areaNormalized2,
      note: "Dark pixels may be true void or painted shadow/rock shade; only a "
        + "human reviewer may assign impassable_void vs visual-only shadow.",
    });
  }
  for (const component of proposedByClass.water_like?.components ?? []) {
    if (component.areaNormalized2 < SMALL_SPECK_AREA_NORM2) {
      ambiguities.push({
        kind: "small_bright_speck_water_vs_mineral",
        candidateClass: "water_like",
        anchorNormalized: component.anchorNormalized,
        areaNormalized2: component.areaNormalized2,
        note: "Small blue component may be mineral crystal/decoration rather "
          + "than a water body (254-R6 Lost Temple mineral-speck precedent).",
      });
    }
  }
  const softBoundary = {
    kind: "soft_painterly_boundaries",
    candidateClass: null,
    anchorNormalized: null,
    areaNormalized2: null,
    note: "Generated painterly art: class boundaries are soft gradients. "
      + "Candidate contours follow the dominant class boundary within "
      + "+/-16 normalized units; reviewers may tighten per region.",
  };
  ambiguities.push(softBoundary);
  const ambiguitiesBytes = Buffer.from(`${JSON.stringify({
    schema: "starcraft_tmg_ticket_24_segmentation_ambiguities_v2",
    toolVersion: TOOL_VERSION,
    map: { slug, seedId },
    ambiguities,
  }, null, 2)}\n`, "utf8");
  await writeFile(path.join(outDir, "ambiguities.json"), ambiguitiesBytes);

  // ── Params + provenance report (deterministic: no wall-clock fields) ────
  const report = {
    schema: "starcraft_tmg_ticket_24_segmentation_report_v2",
    tool: "scripts/support/ticket-24-art-segmentation-v2.mjs",
    toolVersion: TOOL_VERSION,
    deterministicSeed: DETERMINISTIC_SEED,
    map: { slug, seedId },
    art: { path: art, sha256: sourceSha, pixelSize: { width, height } },
    parameters: { k: K, kmeansIterations: KMEANS_ITERATIONS,
      sampleStride, minComponentPixels, minComponentPixelShare:
        MIN_COMPONENT_PIXEL_SHARE,
      asciiGrid: { cols: ASCII_COLS, rows: ASCII_ROWS },
      edgeOperator: "sobel-luminance", connectivity: 4,
      candidateRules: CANDIDATE_RULES_V2.map((rule) => ({
        id: rule.id, test: rule.test })),
      contourGrid: GRID, contourMinComponentCells: MIN_COMPONENT_CELLS,
      contourDouglasPeuckerEpsilon: DP_EPSILON,
      smallSpeckAreaNorm2: SMALL_SPECK_AREA_NORM2,
      blueBandMedianTexture: Number.isFinite(blueBandMedianTexture)
        ? Math.round(blueBandMedianTexture * 100) / 100 : null },
    clusters: clusterReports,
    candidateClasses: Object.fromEntries(Object.entries(proposedByClass)
      .map(([id, candidate]) => [id, {
        clusters: candidate.clusters,
        components: candidate.components.length,
        rings: candidate.components.reduce((sum, entry) => sum
          + 1 + entry.holes.length, 0),
        anchors: candidate.components.map((entry) => entry.anchorNormalized),
      }])),
    ambiguityCount: ambiguities.length,
    artifactHashes: {
      "proposed-contours.json": sha256(contoursBytes),
      "ambiguities.json": sha256(ambiguitiesBytes),
    },
    note: "Measured visual candidates only. Class naming, boundary correction "
      + "and rules semantics are the human review step (review bench); "
      + "nothing here is consumed at runtime and the original art is "
      + "byte-preserved (source copy sha256 matches).",
  };
  report.reportHash = sha256(Buffer.from(JSON.stringify(report)));
  await writeFile(path.join(outDir, "segmentation-report.json"),
    `${JSON.stringify(report, null, 2)}\n`, "utf8");

  return { slug, seedId, outDir, sourceSha, width, height,
    candidates: Object.fromEntries(Object.entries(proposedByClass)
      .map(([id, candidate]) => [id, candidate.components.length])),
    ambiguityCount: ambiguities.length,
    reportHash: report.reportHash };
}

async function main() {
  const started = Date.now();
  const args = process.argv.slice(2);
  let outRoot = DEFAULT_OUT_ROOT;
  const maps = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--out-root") { outRoot = path.resolve(ROOT, args[i + 1]); i += 1; }
    else if (args[i] === "--map") { maps.push(args[i + 1]); i += 1; }
    else if (args[i] === "--art") { maps[maps.length - 1] = {
      slug: maps[maps.length - 1], seedId: maps[maps.length - 1],
      art: args[i + 1] }; i += 1; }
  }
  const selected = maps.length === 0
    ? SAMPLE_MAPS
    : maps.map((entry) => (typeof entry === "string"
      ? SAMPLE_MAPS.find((sample) => sample.slug === entry)
      : entry));
  if (selected.some((entry) => !entry)) {
    throw new Error(`UNKNOWN_MAP:${maps.join(",")}`);
  }
  const results = [];
  for (const map of selected) {
    const result = await segmentMap(map, outRoot);
    results.push(result);
    console.log(`[segmentation-v2] ${result.slug}: ${result.width}x${result.height}`
      + ` candidates=${JSON.stringify(result.candidates)}`
      + ` ambiguities=${result.ambiguityCount} report=${result.reportHash.slice(0, 12)}`);
  }
  console.log(JSON.stringify({ ok: true, toolVersion: TOOL_VERSION,
    outRoot: path.relative(ROOT, outRoot),
    maps: results.map((entry) => entry.slug),
    elapsedSeconds: Math.round((Date.now() - started) / 100) / 10 }, null, 2));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((error) => {
    console.error(String(error?.stack || error));
    process.exitCode = 1;
  });
}
