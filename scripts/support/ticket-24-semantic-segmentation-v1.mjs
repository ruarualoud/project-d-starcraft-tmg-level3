#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R6 (SS5a) — OFFLINE authoring segmentation for the
 * Lost Temple semantic-map repair.
 *
 * The user rejected the hand-drawn SS1 classification (high-ground/cliff
 * bodies traversable, central walls missing, grass overly broad) and
 * explicitly requested image-processing segmentation FIRST. This script is a
 * deterministic, reproducible BUILD-time tool — never shipped, never run at
 * runtime (runtime pixel inference remains forbidden; the binding contract
 * keeps `runtimePixelInferenceAllowed:false`). It:
 *
 *   1. decodes the frozen art with the repo-local pngjs (no new dependency);
 *   2. derives candidate masks: deterministic k-means colour clusters,
 *      Sobel edge strength, and per-cluster 4-connected components;
 *   3. writes the byte-identical source copy, every intermediate mask PNG,
 *      a palette-combined class map, an edge map, and ASCII review maps;
 *   4. writes segmentation-report.json with cluster centroids (RGB/HSV),
 *      component bounding boxes/areas and CONCRETE anchor pixels (art-pixel
 *      and normalized coordinates) a reviewer can point at;
 *   5. derives named CANDIDATE masks from the clusters (water / foliage /
 *      light-ground / stone — cluster unions documented below) plus a
 *      luminance-texture map, then extracts simplified multipolygon contours
 *      (majority grid cleanup, 4-connected components, Moore boundary
 *      tracing with hole detection, Douglas-Peucker simplification) into
 *      proposed-contours.json with an overlay PNG for visual review.
 *
 * Everything is written under
 * build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/segmentation/.
 * The original art is never modified. No Provider call, no network, no Rules
 * code. Classification decisions remain a human/agent REVIEW step (SS5b);
 * this tool only proposes masks and anchors.
 */

import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const EXPO_DIR = path.join(ROOT, "apps/starcraft-tmg-expo");
const ART_PATH = "assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png";
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/segmentation");
const K = 10;
const KMEANS_ITERATIONS = 20;
const MIN_COMPONENT_PIXELS = 600; // ~0.04% of the 1536x1024 art
const ASCII_COLS = 96;
const ASCII_ROWS = 64;

const requireExpo = createRequire(path.join(EXPO_DIR, "package.json"));
const { PNG } = requireExpo("pngjs");

function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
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

async function main() {
  const started = Date.now();
  await mkdir(OUT_DIR, { recursive: true });
  const sourceBytes = await readFile(path.join(ROOT, ART_PATH));
  const sourceSha = createHash("sha256").update(sourceBytes).digest("hex");
  const png = PNG.sync.read(sourceBytes);
  const { width, height, data } = png;
  if (width !== 1536 || height !== 1024) {
    throw new Error(`ART_SIZE_UNEXPECTED:${width}x${height}`);
  }
  // Preserve the original alongside the masks (byte-identical copy).
  await copyFile(path.join(ROOT, ART_PATH), path.join(OUT_DIR,
    "source-lost-temple-display-v2.png"));

  const pixelCount = width * height;
  const luma = new Float32Array(pixelCount);
  for (let i = 0; i < pixelCount; i += 1) {
    const o = i * 4;
    luma[i] = 0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2];
  }

  // ── 1. Sobel edge strength on luminance ─────────────────────────────────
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
  await writeFile(path.join(OUT_DIR, "mask-edges-sobel.png"),
    PNG.sync.write(edgePng));

  // ── 2. Deterministic k-means colour clustering ──────────────────────────
  const rng = mulberry32(20260923);
  const sampleStride = 4;
  const samples = [];
  for (let i = 0; i < pixelCount; i += sampleStride) {
    const o = i * 4;
    samples.push([data[o], data[o + 1], data[o + 2]]);
  }
  // k-means++ style deterministic seeding from the fixed PRNG.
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
  // Stable cluster ordering: darkest centroid first for readable masks.
  const order = [...Array(K).keys()].sort((a, b) => (
    (centroids[a][0] + centroids[a][1] + centroids[a][2])
      - (centroids[b][0] + centroids[b][1] + centroids[b][2])));
  const remap = new Uint8Array(K);
  order.forEach((cluster, index) => { remap[cluster] = index; });
  for (let i = 0; i < pixelCount; i += 1) assign[i] = remap[assign[i]];
  const orderedCentroids = order.map((cluster) => centroids[cluster]);

  // ── 3. Per-cluster masks + combined palette map ─────────────────────────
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
  await writeFile(path.join(OUT_DIR, "combined-clusters.png"),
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
    await writeFile(path.join(OUT_DIR,
      `mask-cluster-${String(c).padStart(2, "0")}.png`),
      PNG.sync.write(maskPng));
    const centroid = orderedCentroids[c].map((value) => Math.round(value));
    clusterReports.push({ cluster: c, centroidRgb: centroid,
      centroidHsv: rgbToHsv(...centroid), pixels: count,
      share: Math.round((count / pixelCount) * 10000) / 10000,
      meanEdgeStrength: 0, components: [] });
  }

  // ── 4. Connected components per cluster with concrete anchors ───────────
  const visited = new Uint8Array(pixelCount);
  const meanEdge = new Float64Array(K);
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
      if (area < MIN_COMPONENT_PIXELS) continue;
      const anchorX = Math.round(sumX / area);
      const anchorY = Math.round(sumY / area);
      components.push({
        areaPixels: area,
        bboxArtPixel: { xMin, yMin, xMax, yMax },
        anchorArtPixel: { x: anchorX, y: anchorY },
        anchorNormalized: {
          x: Math.round((anchorX / width) * 1000),
          // normalized origin is bottom-left; art origin top-left.
          y: Math.round(1000 - (anchorY / height) * 1000),
        },
        meanEdgeStrength: Math.round((edgeSum / area) * 100) / 100,
      });
    }
    components.sort((a, b) => b.areaPixels - a.areaPixels);
    clusterReports[c].components = components.slice(0, 24);
    clusterReports[c].componentCount = components.length;
    meanEdge[c] = components.reduce((sum, entry) => sum
      + entry.meanEdgeStrength * entry.areaPixels, 0)
      / Math.max(1, components.reduce((sum, entry) => sum + entry.areaPixels, 0));
    clusterReports[c].meanEdgeStrength = Math.round(meanEdge[c] * 100) / 100;
  }

  // ── 5. ASCII review maps (96x64 reviewer grid) ──────────────────────────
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
    ...orderedCentroids.map((centroid, c) => {
      const rgb = centroid.map((value) => Math.round(value));
      return `  ${CHARS[c]} = rgb(${rgb.join(",")}) hsv(${JSON.stringify(
        rgbToHsv(...rgb))}) px=${clusterReports[c].pixels}`;
    }),
    "",
    ...lines,
    "",
  ].join("\n");
  await writeFile(path.join(OUT_DIR, "ascii-clusters.txt"), ascii, "utf8");

  // ── 6. Luminance texture map (local stddev, 8px window, 2x downsampled) ──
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
  await writeFile(path.join(OUT_DIR, "mask-texture-luma-stddev.png"),
    PNG.sync.write(texturePng));

  // ── 7. Named candidate masks (cluster unions, reviewer-named) ───────────
  // Cluster identities come from the measured centroids above:
  //   0 rgb(30,34,12)  dark olive   -> dense foliage/jungle shadow
  //   2 rgb(30,42,73)  dark blue    -> water body
  //   5 rgb(69,84,116) grey-blue    -> water shore/shallows
  //   7 rgb(44,116,194) bright blue -> water highlight / mineral crystal
  //   3,4,6 browns v>=0.29          -> sunlit (elevated) dirt ground
  //   8,9 low-saturation light grey -> stone/rubble/wall highlights
  const CANDIDATES = [
    { id: "water", clusters: [2, 5, 7], colour: [40, 110, 220] },
    { id: "foliage", clusters: [0], colour: [46, 140, 60] },
    { id: "light_ground", clusters: [3, 4, 6], colour: [190, 150, 90] },
    { id: "stone", clusters: [8, 9], colour: [200, 200, 205] },
  ];

  // ── 8. Grid cleanup + contour extraction (Moore tracing, holes, DP) ─────
  const GRID = 200; // 200x200 cells => 5 normalized units per cell
  const MIN_COMPONENT_CELLS = 24; // 600 norm-units^2 ~ 1.1 in^2
  const DP_EPSILON = 6; // normalized units; inside the +/-16 review tolerance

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
    // Two 3x3 majority passes to drop specks and pinhole noise.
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

  // Moore-neighbour boundary tracing with Jacob's stopping criterion.
  const traceRing = (grid, cells) => {
    const inSet = new Set(cells);
    // Start: topmost, then leftmost cell of the component.
    let start = cells[0];
    for (const cell of cells) {
      if ((cell / GRID | 0) < (start / GRID | 0)
        || ((cell / GRID | 0) === (start / GRID | 0)
          && cell % GRID < start % GRID)) start = cell;
    }
    const DIRS = [[0, -1], [1, -1], [1, 0], [1, 1],
      [0, 1], [-1, 1], [-1, 0], [-1, -1]]; // clockwise from N
    const ring = [];
    let current = start;
    let backtrack = 6; // entered from the W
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
      if (nextCell < 0) break; // isolated single cell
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
    const stack = [[0, points.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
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
        stack.push([a, maxIndex], [maxIndex, b]);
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
    // Holes: background components fully enclosed by a kept component.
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
      if (cells.length < 6) continue; // pinhole
      // The hole belongs to the foreground component adjacent to it.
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
    // Per-class review PNG: mask tint over the faded source.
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
    await writeFile(path.join(OUT_DIR,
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
    // from/to are normalized [0,1000] with bottom-left origin.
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
    for (const component of proposedByClass[candidate.id].components) {
      for (const ring of [component.outer, ...component.holes]) {
        for (let i = 0; i < ring.length; i += 1) {
          drawLine(ring[i], ring[(i + 1) % ring.length], candidate.colour);
        }
      }
    }
  }
  await writeFile(path.join(OUT_DIR, "proposed-contours-overlay.png"),
    PNG.sync.write(overlay));
  await writeFile(path.join(OUT_DIR, "proposed-contours.json"),
    `${JSON.stringify({
      schema: "starcraft_tmg_ticket_24_proposed_contours_v1",
      generatedAt: "2026-09-23T00:00:00.000Z",
      parameters: { grid: GRID, minComponentCells: MIN_COMPONENT_CELLS,
        douglasPeuckerEpsilon: DP_EPSILON, majorityPasses: 2 },
      normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
      candidates: proposedByClass,
    }, null, 2)}\n`, "utf8");

  // ── 9. Concrete wall probes + mineral specks (review evidence) ──────────
  // Four elongated strong-edge segments sit inside the central jungle ring's
  // measured holes (see proposed-contours.json foliage idx 0): the temple
  // wall arcs. Probe their edge strength at concrete source pixels so the
  // SS5b review and the defect gate can cite real pixels, never algebra.
  const WALL_PROBES = [
    { id: "wall_northwest", normalized: [408, 608] },
    { id: "wall_northeast", normalized: [595, 610] },
    { id: "wall_southwest", normalized: [410, 452] },
    { id: "wall_southeast", normalized: [585, 458] },
  ];
  const wallProbes = WALL_PROBES.map((probe) => {
    const px = Math.round(probe.normalized[0] / 1000 * width);
    const py = Math.round((1000 - probe.normalized[1]) / 1000 * height);
    let sum = 0; let count = 0; let strong = 0;
    const radius = 14;
    for (let y = Math.max(0, py - radius); y <= Math.min(height - 1, py + radius); y += 1) {
      for (let x = Math.max(0, px - radius); x <= Math.min(width - 1, px + radius); x += 1) {
        const value = edges[y * width + x] / edgeMax * 255;
        sum += value; count += 1;
        if (value > 110) strong += 1;
      }
    }
    return { id: probe.id, normalized: probe.normalized,
      artPixel: { x: px, y: py },
      meanEdgeStrength: Math.round((sum / count) * 100) / 100,
      strongEdgeShare: Math.round((strong / count) * 1000) / 1000 };
  });
  // Bright-blue cluster-7 specks are mineral crystals, not water: they sit
  // inside base shelves (e.g. the north plateau's enclosed field) and are
  // excluded from water regions, disclosed in the binding ambiguities.
  const mineralSpecks = proposedByClass.water.components
    .filter((entry) => entry.areaNormalized2 < 2000)
    .map((entry) => ({ anchorNormalized: entry.anchorNormalized,
      areaNormalized2: entry.areaNormalized2 }));

  const report = {
    schema: "starcraft_tmg_ticket_24_segmentation_report_v1",
    generatedAt: "2026-09-23T00:00:00.000Z",
    tool: "scripts/support/ticket-24-semantic-segmentation-v1.mjs",
    deterministicSeed: 20260923,
    art: { path: ART_PATH, sha256: sourceSha, pixelSize: { width, height } },
    parameters: { k: K, kmeansIterations: KMEANS_ITERATIONS,
      minComponentPixels: MIN_COMPONENT_PIXELS,
      asciiGrid: { cols: ASCII_COLS, rows: ASCII_ROWS },
      edgeOperator: "sobel-luminance", connectivity: 4,
      candidates: CANDIDATES.map((entry) => ({ id: entry.id,
        clusters: entry.clusters })),
      contourGrid: GRID, contourMinComponentCells: MIN_COMPONENT_CELLS,
      contourDouglasPeuckerEpsilon: DP_EPSILON },
    clusters: clusterReports,
    wallProbes,
    mineralSpecks,
    proposedContours: Object.fromEntries(Object.entries(proposedByClass)
      .map(([id, candidate]) => [id, {
        components: candidate.components.length,
        rings: candidate.components.reduce((sum, entry) => sum
          + 1 + entry.holes.length, 0),
        anchors: candidate.components.map((entry) => entry.anchorNormalized),
      }])),
    note: "Candidate masks only. Class naming and contour authoring are the "
      + "manual SS5b review step; nothing here is consumed at runtime and the "
      + "original art is byte-preserved (source copy sha256 matches).",
    elapsedSeconds: Math.round((Date.now() - started) / 100) / 10,
  };
  report.reportHash = createHash("sha256")
    .update(JSON.stringify(report)).digest("hex");
  await writeFile(path.join(OUT_DIR, "segmentation-report.json"),
    `${JSON.stringify(report, null, 2)}\n`, "utf8");

  console.log(ascii);
  console.log(JSON.stringify({ ok: true, k: K,
    outDir: path.relative(ROOT, OUT_DIR),
    clusters: clusterReports.map((entry) => ({
      cluster: entry.cluster, rgb: entry.centroidRgb, hsv: entry.centroidHsv,
      share: entry.share, components: entry.componentCount,
      topComponents: entry.components.slice(0, 5).map((component) => ({
        area: component.areaPixels,
        anchorArtPixel: component.anchorArtPixel,
        anchorNormalized: component.anchorNormalized,
        bbox: component.bboxArtPixel })) })),
    reportHash: report.reportHash }, null, 2));
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
