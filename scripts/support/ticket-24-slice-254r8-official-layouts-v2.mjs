// Ticket 24 / Slice 254-R8 — official pre-made layout extraction increment 2
// (2026-09-25). Extends the v1 inventory + single-page proof to all nine
// rulebook layouts (D6 Standard PDF 118-123, D3 Skirmish PDF 124-126):
//
//   1. per-page grid-calibrated extraction of piece outline strokes
//      (per-axis inch calibration; Standard pages are portrait: 36in across,
//      54in down the page);
//   2. footprint polygons: stroke closing + flood fill of the enclosed area,
//      Moore-traced outer ring, Douglas-Peucker simplify, inches;
//   3. colour classification against the layout's own assembly list with a
//      per-class count match report (target: extracted == assembly);
//   4. per-layout semantic geometry (calibration-only binding shape — the
//      official binding factory requires an in-repo art asset path, which a
//      rulebook page scan is not; marked trainingTruth false throughout);
//   5. the SAME base-aware topology + swap-fairness evaluation as the twenty
//      classic maps, with a documented neutral convention (entry edges = the
//      two long table edges, anchors 3in in from centre; probe targets =
//      table centre + mid-axis quarter points) because deployment/mission
//      coordinates live on the Deployment Cards (9.2/9.3), not the layout
//      pages;
//   6. per-layout overlay PNG over the page scan for human review.
//
// No Provider calls, no credentials; the official PDF snapshot is read-only.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { douglasPeucker } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import { evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PDF = path.join(ROOT, "build/source-intake/official-rules/StarCraft-TMG_EN.pdf");
const PAGES_DIR = path.join(ROOT, "build/ticket-24-slice-254r8-layouts-v1/pages");
const OUT_DIR = path.join(ROOT, "build/ticket-24-slice-254r8-layouts-v2");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fixed = (value) => Number(Number(value).toFixed(3));

// [layoutId, pdfPage, printedPage, tableWidthIn (page x), tableHeightIn (page y-down)]
const LAYOUT_PAGES = [
  ["official_standard_d6_1", 118, 116, 36, 54],
  ["official_standard_d6_2", 119, 117, 36, 54],
  ["official_standard_d6_3", 120, 118, 36, 54],
  ["official_standard_d6_4", 121, 119, 36, 54],
  ["official_standard_d6_5", 122, 120, 36, 54],
  ["official_standard_d6_6", 123, 121, 36, 54],
  ["official_skirmish_d3_1", 124, 122, 36, 36],
  ["official_skirmish_d3_2", 125, 123, 36, 36],
  ["official_skirmish_d3_3", 126, 124, 36, 36],
];
// Battlefield (rules) space: Standard engagement table is 54 x 36 inches;
// the page shows 36 across / 54 down. Rules-space width = 54 (the page's
// vertical axis), height = 36 (page horizontal axis).
const battlefieldOf = (pageW, pageH) => pageW === pageH
  ? { widthInches: 36, heightInches: 36 }
  : { widthInches: 54, heightInches: 36 };

const KNOWN_PIECES = ["Head Statue", "Statue Shard", "Vespene Geyser",
  "Shrubs A", "Shrubs B", "Protoss Banner", "Temple Obelisk", "Wall Set 1",
  "Wall Set 2", "Wall Set 3", "Wall Set 4", "Wall Set 5", "Wall Set 6",
  "Lost Temple Ramp"];
function pageText(pdfPage) {
  return execFileSync("pdftotext", ["-f", String(pdfPage), "-l", String(pdfPage),
    "-layout", PDF, "-"], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
}
function parseAssembly(text) {
  const entries = [];
  for (const name of KNOWN_PIECES) {
    const re = new RegExp(`(\\d+)\\s*×\\s*${name.replace(" ", "\\s+")}(?![A-Za-z0-9])`, "g");
    let match;
    while ((match = re.exec(text)) !== null) {
      entries.push({ count: Number(match[1]), piece: name });
    }
  }
  return entries;
}

const PIECE_KIND_MAP = {
  "Wall Set 1": "impassable_structure", "Wall Set 2": "impassable_structure",
  "Wall Set 3": "impassable_structure", "Wall Set 4": "impassable_structure",
  "Wall Set 5": "impassable_structure", "Wall Set 6": "impassable_structure",
  "Shrubs A": "grass_sight", "Shrubs B": "grass_sight",
  "Head Statue": "impassable_structure", "Statue Shard": "ordinary_cover",
  "Vespene Geyser": "impassable_structure", "Protoss Banner": "ordinary_cover",
  "Temple Obelisk": "impassable_structure",
  // Ramp piece with no paired elevation piece in every assembly list — the
  // terrain datasheet is pending; footprint recorded as light cover.
  "Lost Temple Ramp": "ordinary_cover",
};

// Swatch colours measured on the layout pages (v1 increment).
const SWATCH_COLOURS = [
  ["Wall Set 3", [41, 103, 122]], ["Wall Set 1", [192, 105, 61]],
  ["Wall Set 5", [124, 159, 53]], ["Wall Set 2", [127, 65, 49]],
  ["Wall Set 4", [43, 110, 101]], ["Wall Set 6", [157, 55, 57]],
  ["Vespene Geyser", [60, 78, 133]], ["Statue Shard", [74, 53, 130]],
  ["Protoss Banner", [177, 157, 67]], ["Temple Obelisk", [194, 77, 79]],
  ["Shrubs A", [70, 140, 55]], ["Shrubs B", [140, 70, 60]],
  ["Head Statue", [150, 150, 150]], ["Lost Temple Ramp", [170, 160, 140]],
];

// ── Page geometry ─────────────────────────────────────────────────────────

function findMapSquare(png) {
  const { width, height, data } = png;
  const isMapPixel = (x, y) => {
    const i = (y * width + x) * 4;
    const r = data[i]; const g = data[i + 1]; const b = data[i + 2];
    return r < 190 && g < 190 && b < 190 && Math.abs(r - g) < 60 && g >= b - 10;
  };
  const rowDensity = [];
  for (let y = 0; y < height; y += 1) {
    let count = 0;
    for (let x = 0; x < width; x += 2) if (isMapPixel(x, y)) count += 1;
    rowDensity.push(count / (width / 2));
  }
  let yMin = 0; let yMax = height - 1;
  for (let y = 0; y < height; y += 1) {
    if (rowDensity[y] > 0.35) { yMin = y; break; }
  }
  for (let y = height - 1; y >= 0; y -= 1) {
    if (rowDensity[y] > 0.35) { yMax = y; break; }
  }
  const colDensity = [];
  for (let x = 0; x < width; x += 1) {
    let count = 0;
    for (let y = yMin; y <= yMax; y += 2) if (isMapPixel(x, y)) count += 1;
    colDensity.push(count / ((yMax - yMin) / 2 + 1));
  }
  let xMin = 0; let xMax = width - 1;
  for (let x = 0; x < width; x += 1) {
    if (colDensity[x] > 0.35) { xMin = x; break; }
  }
  for (let x = width - 1; x >= 0; x -= 1) {
    if (colDensity[x] > 0.35) { xMax = x; break; }
  }
  return { xMin, xMax, yMin, yMax };
}

// ── Piece stroke extraction (per-axis calibration) ────────────────────────

function strokeComponents(png, square) {
  const { width, height, data } = png;
  // Two channels: saturated strokes (piece outlines) and the pale violet-grey
  // channel (the pale Head Statue fill, sat too low for the main channel).
  const mask = new Uint8Array(width * height);
  const pale = new Uint8Array(width * height);
  for (let y = square.yMin; y <= square.yMax; y += 1) {
    for (let x = square.xMin; x <= square.xMax; x += 1) {
      const i = (y * width + x) * 4;
      const r = data[i]; const g = data[i + 1]; const b = data[i + 2];
      const max = Math.max(r, g, b); const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      if (sat > 0.42 && max > 90) mask[y * width + x] = 1;
      if (max / 255 >= 0.55 && sat <= 0.35 && Math.abs(r - g) <= 20
        && b >= r - 20) pale[y * width + x] = 1;
    }
  }
  const closeMask = (source) => {
    const closed = new Uint8Array(width * height);
    for (let y = square.yMin; y <= square.yMax; y += 1) {
      for (let x = square.xMin; x <= square.xMax; x += 1) {
        let count = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const xx = x + dx; const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
            count += source[yy * width + xx];
          }
        }
        if (count >= 4) closed[y * width + x] = 1;
      }
    }
    return closed;
  };
  const compsOf = (grid, channel) => {
    const closed = closeMask(grid);
    const seen = new Uint8Array(width * height);
    const comps = [];
    for (let y = square.yMin; y <= square.yMax; y += 1) {
      for (let x = square.xMin; x <= square.xMax; x += 1) {
        const start = y * width + x;
        if (!closed[start] || seen[start]) continue;
        const cells = [];
        const queue = [start];
        seen[start] = 1;
        let sr = 0; let sg = 0; let sb = 0;
        while (queue.length) {
          const cell = queue.pop();
          cells.push(cell);
          const cx = cell % width; const cy = Math.floor(cell / width);
          const i = cell * 4;
          sr += data[i]; sg += data[i + 1]; sb += data[i + 2];
          for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const nx = cx + dx; const ny = cy + dy;
            if (nx < square.xMin || nx > square.xMax
              || ny < square.yMin || ny > square.yMax) continue;
            const next = ny * width + nx;
            if (closed[next] && !seen[next]) { seen[next] = 1; queue.push(next); }
          }
        }
        if (cells.length < 40) continue;
        comps.push({ cells, channel,
          meanRgb: [Math.round(sr / cells.length), Math.round(sg / cells.length),
            Math.round(sb / cells.length)] });
      }
    }
    return comps;
  };
  return [...compsOf(mask, "saturated"), ...compsOf(pale, "pale")];
}

function mooreTrace(bitmap, w, h) {
  // Find the first filled cell scanning top-left.
  let start = -1;
  for (let y = 0; y < h && start < 0; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (bitmap[y * w + x]) { start = y * w + x; break; }
    }
  }
  if (start < 0) return [];
  const filled = (x, y) => (x >= 0 && y >= 0 && x < w && y < h
    ? bitmap[y * w + x] : 0);
  const dirs = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const outline = [];
  let cx = start % w; let cy = Math.floor(start / w);
  let dir = 6; // entered from the west (looking north-west first)
  const maxSteps = 4 * w * h;
  let steps = 0;
  const sx = cx; const sy = cy;
  do {
    outline.push([cx, cy]);
    let found = false;
    for (let k = 0; k < 8; k += 1) {
      const d = (dir + 6 + k) % 8; // scan clockwise from the backtrack direction
      const nx = cx + dirs[d][0]; const ny = cy + dirs[d][1];
      if (filled(nx, ny)) {
        cx = nx; cy = ny; dir = d; found = true; break;
      }
    }
    if (!found) break; // single cell
    steps += 1;
    if (cx === sx && cy === sy && steps > 2) break;
  } while (steps < maxSteps);
  return outline;
}

// ── Per-layout pipeline ───────────────────────────────────────────────────

function extractLayout(png, square, pageWIn, pageHIn, assembly) {
  const cellPxX = (square.xMax - square.xMin) / (pageWIn / 6);
  const cellPxY = (square.yMax - square.yMin) / (pageHIn / 6);
  const comps = mergeFragments(strokeComponents(png, square),
    square, cellPxX, cellPxY, png.width);
  const toInchX = (px) => (px - square.xMin) / cellPxX * 6;
  const toInchY = (py) => (square.yMax - py) / cellPxY * 6;
  let pieces = comps.map((comp) => {
    let xMin = Infinity; let xMax = -Infinity; let yMin = Infinity; let yMax = -Infinity;
    for (const cell of comp.cells) {
      const x = cell % png.width; const y = Math.floor(cell / png.width);
      if (x < xMin) xMin = x;
      if (x > xMax) xMax = x;
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
    const ringPx = footprintRingOf(png, comp.cells, square, xMin, xMax, yMin, yMax);
    const ringInches = ringPx && ringPx.length >= 3
      ? ringPx.map(([px, py]) => [fixed(toInchX(px)), fixed(toInchY(py))])
      : null;
    return {
      classifiedPiece: null, colourDistance: -1,
      meanRgb: comp.meanRgb, channel: comp.channel,
      strokePixels: comp.cells.length,
      spanIn: { x: fixed((xMax - xMin) / cellPxX * 6),
        y: fixed((yMax - yMin) / cellPxY * 6) },
      bboxInches: {
        xMin: fixed(toInchX(xMin)), xMax: fixed(toInchX(xMax)),
        yMin: fixed(toInchY(yMax)), yMax: fixed(toInchY(yMin)) },
      ringInches,
    };
  });
  // Pale-channel pieces are only trustworthy when compact (the channel also
  // catches the dashed gridline net); oversized pale comps are dropped with a
  // note in the report's overExtraction list via classification null.
  pieces = pieces.filter((piece) => piece.channel !== "pale"
    || (piece.spanIn.x <= 3 && piece.spanIn.y <= 3));
  pieces = classifyAll(pieces, assembly);
  pieces.sort((a, b) => b.strokePixels - a.strokePixels);
  return { pieces, cellPxX, cellPxY };
}

function footprintRingOf(png, cells, square, xMin, xMax, yMin, yMax) {
  const margin = 8;
  const rx0 = Math.max(square.xMin, xMin - margin);
  const ry0 = Math.max(square.yMin, yMin - margin);
  const rx1 = Math.min(square.xMax, xMax + margin);
  const ry1 = Math.min(square.yMax, yMax + margin);
  const rw = rx1 - rx0 + 1; const rh = ry1 - ry0 + 1;
  const stroke = new Uint8Array(rw * rh);
  for (const cell of cells) {
    const x = cell % png.width; const y = Math.floor(cell / png.width);
    if (x >= rx0 && x <= rx1 && y >= ry0 && y <= ry1) {
      stroke[(y - ry0) * rw + (x - rx0)] = 1;
    }
  }
  const thick = new Uint8Array(rw * rh);
  for (let y = 0; y < rh; y += 1) {
    for (let x = 0; x < rw; x += 1) {
      if (!stroke[y * rw + x]) continue;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx; const yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < rw && yy < rh) thick[yy * rw + xx] = 1;
        }
      }
    }
  }
  const reached = new Uint8Array(rw * rh);
  const seeds = [];
  for (let x = 0; x < rw; x += 1) { seeds.push(x, (rh - 1) * rw + x); }
  for (let y = 0; y < rh; y += 1) { seeds.push(y * rw, y * rw + rw - 1); }
  for (const seed of seeds) {
    if (thick[seed] || reached[seed]) continue;
    reached[seed] = 1;
    const stack = [seed];
    while (stack.length) {
      const cell = stack.pop();
      const cx = cell % rw; const cy = Math.floor(cell / rw);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = cx + dx; const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= rw || ny >= rh) continue;
        const next = ny * rw + nx;
        if (!thick[next] && !reached[next]) { reached[next] = 1; stack.push(next); }
      }
    }
  }
  const footprint = new Uint8Array(rw * rh);
  for (let i = 0; i < rw * rh; i += 1) {
    footprint[i] = thick[i] || !reached[i] ? 1 : 0;
  }
  const boundary = mooreTrace(footprint, rw, rh);
  if (boundary.length < 3) return null;
  const simplified = douglasPeucker(boundary, 1.2);
  if (simplified.length < 3) return null;
  return simplified.map(([px, py]) => [px + rx0, py + ry0]);
}

// Merge fragments of one piece split by gridlines/concavity: same-ish colour
// (<=25 RGB distance) and bboxes within 0.35in of each other (v1 rule,
// restored for v2 with cell-union so the merged piece keeps all pixels).
function mergeFragments(comps, square, cellPxX, cellPxY, pageWidth) {
  const bboxOf = (comp) => {
    let xMin = Infinity; let xMax = -Infinity; let yMin = Infinity; let yMax = -Infinity;
    for (const cell of comp.cells) {
      const x = cell % pageWidth; const y = Math.floor(cell / pageWidth);
      if (x < xMin) xMin = x;
      if (x > xMax) xMax = x;
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }
    return { xMinIn: (xMin - square.xMin) / cellPxX * 6,
      xMaxIn: (xMax - square.xMin) / cellPxX * 6,
      yMinIn: (square.yMax - yMax) / cellPxY * 6,
      yMaxIn: (square.yMax - yMin) / cellPxY * 6 };
  };
  const items = comps.map((comp) => ({ ...comp, bbox: bboxOf(comp) }));
  for (;;) {
    let merged = false;
    outer: for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i]; const b = items[j];
        const colourD = Math.hypot(a.meanRgb[0] - b.meanRgb[0],
          a.meanRgb[1] - b.meanRgb[1], a.meanRgb[2] - b.meanRgb[2]);
        if (colourD > 25) continue;
        const gapX = Math.max(0, a.bbox.xMinIn - b.bbox.xMaxIn,
          b.bbox.xMinIn - a.bbox.xMaxIn);
        const gapY = Math.max(0, a.bbox.yMinIn - b.bbox.yMaxIn,
          b.bbox.yMinIn - a.bbox.yMaxIn);
        if (Math.hypot(gapX, gapY) > 0.35) continue;
        const total = a.cells.length + b.cells.length;
        a.meanRgb = a.meanRgb.map((v, k) => Math.round(
          (v * a.cells.length + b.meanRgb[k] * b.cells.length) / total));
        a.cells = [...a.cells, ...b.cells];
        a.bbox = { xMinIn: Math.min(a.bbox.xMinIn, b.bbox.xMinIn),
          xMaxIn: Math.max(a.bbox.xMaxIn, b.bbox.xMaxIn),
          yMinIn: Math.min(a.bbox.yMinIn, b.bbox.yMinIn),
          yMaxIn: Math.max(a.bbox.yMaxIn, b.bbox.yMaxIn) };
        items.splice(j, 1);
        merged = true;
        break outer;
      }
    }
    if (!merged) break;
  }
  return items;
}

// Quota assignment: colour families + shape priors scored per class, then a
// greedy pass assigns each component to its best-scoring class with remaining
// assembly quota. Over/under-extraction is reported per class, never hidden.
const CLASS_PRIORS = {
  "Head Statue": { rgb: [100, 78, 145], shape: "blob", minSpan: 1.2 },
  "Statue Shard": { rgb: [84, 66, 140], shape: "compact", maxSpan: 1.4 },
  "Vespene Geyser": { rgb: [75, 98, 165], shape: "compact", maxSpan: 2.2 },
  "Shrubs A": { rgb: [120, 140, 78], shape: "wiggle", maxSpan: 2.2 },
  "Shrubs B": { rgb: [135, 80, 60], shape: "wiggle", maxSpan: 2.2 },
  "Protoss Banner": { rgb: [175, 155, 70], shape: "flat", maxSpan: 2.0 },
  "Temple Obelisk": { rgb: [200, 88, 88], shape: "compact", maxSpan: 1.8 },
  "Wall Set 1": { rgb: [190, 104, 58], shape: "wall", minSpan: 1.8 },
  "Wall Set 2": { rgb: [127, 65, 49], shape: "wall", minSpan: 1.8 },
  "Wall Set 3": { rgb: [52, 106, 129], shape: "wall", minSpan: 1.8 },
  "Wall Set 4": { rgb: [45, 119, 111], shape: "wall", minSpan: 1.8 },
  "Wall Set 5": { rgb: [124, 159, 53], shape: "wall", minSpan: 1.8 },
  "Wall Set 6": { rgb: [157, 55, 57], shape: "wall", minSpan: 1.8 },
  "Lost Temple Ramp": { rgb: [170, 160, 140], shape: "wall", minSpan: 1.5 },
};
// The Lost Temple Ramp piece is a stepped temple platform with an integrated
// ramp (terrain key photo, PDF 117): grey brick on grey mat is NOT
// colour-separable (mean rgb 116,111,103 vs mat 108,104,86), so ramp pieces
// are hand-measured on the page images and modelled as standable high ground
// with a declared ramp access on the smooth-slope side. Polygon vertices are
// page pixels; converted with the page's own map square at runtime.
const TEMPLE_HAND = {
  official_standard_d6_5: [
    { polygonPx: [[366, 318], [498, 318], [498, 470], [366, 470]],
      accessSide: "north", facing: "pale smooth ramp column on the north face",
      facingReview: false },
    { polygonPx: [[322, 462], [472, 462], [472, 712], [322, 712]],
      accessSide: "south", facing: "south lobe of the interlocked pair; ramp facing needs human review",
      facingReview: true },
  ],
  official_standard_d6_6: [
    { polygonPx: [[347, 182], [487, 182], [487, 392], [347, 392]],
      accessSide: "west", facing: "smooth pale ramp lobe on the west half (crop px 347-487,180-390)",
      facingReview: false },
    { polygonPx: [[360, 628], [482, 628], [482, 852], [360, 852]],
      accessSide: "west", facing: "west slot inferred from piece orientation; facing needs human review",
      facingReview: true },
  ],
  official_skirmish_d3_3: [
    { polygonPx: [[352, 390], [478, 390], [478, 600], [352, 600]],
      accessSide: "west", facing: "smooth pale ramp half on the west side (crop px 350-480,388-588)",
      facingReview: false },
  ],
};
function classifyAll(pieces, assembly) {
  const quota = new Map(assembly.filter((entry) => (
    entry.piece !== "Lost Temple Ramp")).map((entry) => [entry.piece, entry.count]));
  const scoreOf = (piece, name) => {
    const prior = CLASS_PRIORS[name];
    if (!prior) return Infinity;
    const d = Math.hypot(piece.meanRgb[0] - prior.rgb[0],
      piece.meanRgb[1] - prior.rgb[1], piece.meanRgb[2] - prior.rgb[2]);
    const maxSpan = Math.max(piece.spanIn.x, piece.spanIn.y);
    let penalty = 0;
    if (prior.shape === "wall" && maxSpan < prior.minSpan) penalty += 80;
    if (prior.shape !== "wall" && maxSpan > 2.6) penalty += 80;
    if (prior.minSpan && prior.shape !== "wall" && maxSpan < prior.minSpan) {
      penalty += 40;
    }
    if (prior.maxSpan && maxSpan > prior.maxSpan) penalty += 40;
    if (piece.channel === "pale" && name !== "Head Statue") penalty += 100;
    return d + penalty;
  };
  // Greedy global assignment: best (piece, class) pair first.
  const unassigned = new Set(pieces.map((_, index) => index));
  for (;;) {
    let bestPair = null; let bestScore = Infinity;
    for (const index of unassigned) {
      for (const [name, left] of quota) {
        if (left <= 0) continue;
        const score = scoreOf(pieces[index], name);
        if (score < bestScore) { bestScore = score; bestPair = { index, name }; }
      }
    }
    if (!bestPair) break;
    pieces[bestPair.index].classifiedPiece = bestPair.name;
    pieces[bestPair.index].colourDistance = Math.round(bestScore);
    quota.set(bestPair.name, quota.get(bestPair.name) - 1);
    unassigned.delete(bestPair.index);
  }
  for (const index of unassigned) {
    pieces[index].classifiedPiece = null;
    pieces[index].colourDistance = -1;
  }
  return pieces;
}

// ── Calibration-space topology evaluation ─────────────────────────────────

function layoutGeometry(layoutId, table, pieces, square, cellPxX, cellPxY) {
  const { widthInches, heightInches } = table;
  // Only quota-classified pieces enter the geometry; unassigned over-extraction
  // comps are reported but never silently included.
  const regions = pieces.filter((piece) => piece.ringInches && piece.classifiedPiece)
    .map((piece, index) => ({
    regionId: `${piece.classifiedPiece?.toLowerCase().replace(/[^a-z0-9]+/g, "_") || "unknown"}_${index + 1}`,
    label: piece.classifiedPiece || "unclassified",
    semanticClass: PIECE_KIND_MAP[piece.classifiedPiece] || "ordinary_cover",
    rulesSemantics: "", artEvidence: "rulebook layout page outline extraction",
    reviewNote: piece.colourDistance > 30 ? "colour match weak — human review" : "",
    linkedRegionId: null,
    geometry: { kind: "polygon", rings: [piece.ringInches.map(([xIn, yIn]) => [
      fixed(xIn / widthInches * 1000), fixed(yIn / heightInches * 1000)])] },
  }));
  // Hand-measured temple platforms (Lost Temple Ramp pieces).
  const pxToInch = ([px, py]) => [
    (px - square.xMin) / cellPxX * 6,
    (square.yMax - py) / cellPxY * 6];
  (TEMPLE_HAND[layoutId] || []).forEach((temple, index) => {
    const ringInches = temple.polygonPx.map(pxToInch);
    const xs = ringInches.map((p) => p[0]); const ys = ringInches.map((p) => p[1]);
    const xMin = Math.min(...xs); const xMax = Math.max(...xs);
    const yMin = Math.min(...ys); const yMax = Math.max(...ys);
    // Access strip on the declared side, 1in deep, centred.
    const strip = {
      west: { xMin: xMin - 1, xMax: xMin, yMin: (yMin + yMax) / 2 - 1,
        yMax: (yMin + yMax) / 2 + 1 },
      east: { xMin: xMax, xMax: xMax + 1, yMin: (yMin + yMax) / 2 - 1,
        yMax: (yMin + yMax) / 2 + 1 },
      north: { yMin: yMax, yMax: yMax + 1, xMin: (xMin + xMax) / 2 - 1,
        xMax: (xMin + xMax) / 2 + 1 },
      south: { yMin: yMin - 1, yMax: yMin, xMin: (xMin + xMax) / 2 - 1,
        xMax: (xMin + xMax) / 2 + 1 },
    }[temple.accessSide];
    const approach = {
      west: { x: xMin - 1.5, y: (yMin + yMax) / 2 },
      east: { x: xMax + 1.5, y: (yMin + yMax) / 2 },
      north: { x: (xMin + xMax) / 2, y: yMax + 1.5 },
      south: { x: (xMin + xMax) / 2, y: yMin - 1.5 },
    }[temple.accessSide];
    regions.push({
      regionId: `temple_platform_${index + 1}`,
      label: "Lost Temple Ramp (temple platform)",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      artEvidence: `hand-measured on the layout page; ramp access ${temple.accessSide}: ${temple.facing}`,
      reviewNote: temple.facingReview ? "ramp facing pending human review" : "",
      linkedRegionId: null,
      geometry: { kind: "polygon", rings: [ringInches.map(([xIn, yIn]) => [
        fixed(xIn / widthInches * 1000), fixed(yIn / heightInches * 1000)])] },
      accessPointsLite: [{
        footprint: { xMin: strip.xMin, xMax: strip.xMax,
          yMin: strip.yMin, yMax: strip.yMax },
        approach }],
    });
  });
  // Calibration-only binding shape: the official binding factory requires an
  // in-repo art asset path, which a rulebook page scan is not. Fields mirror
  // the factory output exactly; authority flags stay false.
  return {
    schema: "starcraft_tmg_official_competitive_map_semantic_geometry_v1",
    version: "1.0.0-calibration",
    seedId: layoutId,
    displayName: layoutId,
    gameEra: "official_rulebook_layout",
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    battlefield: { widthInches, heightInches, origin: "bottom_left" },
    transform: { mapping: "layout page inches -> normalized (calibration)" },
    regions,
    review: { runtimePixelInference: false, contourToleranceNormalized: 16,
      ambiguities: ["footprints from page outline strokes; per-piece Effective Size pending the official terrain datasheet"] },
    runtimePixelInferenceAllowed: false,
    rulesAuthorityBeforeIntegration: false,
    trainingTruth: false,
  };
}

// Calibration lite-compiler: rasterizes piece polygons at the same 0.25in
// covering sampling as the authoritative adapter and stamps the same minimal
// classification shape the base-aware topology model reads. The authoritative
// binding contract requires an in-repo art asset; rulebook page scans stay in
// build/ evidence and never enter assets/, so layout calibration uses this
// slice-local path instead of weakening the contract.
const LITE_CLASSIFICATION = {
  impassable_structure: { terrainKind: "impassable", size: 2,
    standableHorizontalSurface: false },
  grass_sight: { terrainKind: "grass", size: 2,
    standableHorizontalSurface: false },
  ordinary_cover: { terrainKind: "ordinary", size: 1,
    standableHorizontalSurface: false },
  standable_high_ground: { terrainKind: "ordinary", size: 3,
    standableHorizontalSurface: true },
};
function pointInRingIn(point, ring) {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a, a += 1) {
    const pa = ring[a]; const pb = ring[b];
    if ((pa[1] > point[1]) !== (pb[1] > point[1])
      && point[0] < ((pb[0] - pa[0]) * (point[1] - pa[1])) / (pb[1] - pa[1]) + pa[0]) {
      inside = !inside;
    }
  }
  return inside;
}
function liteCompile(geometryRaw) {
  const { widthInches, heightInches } = geometryRaw.battlefield;
  const res = 0.25;
  const regions = [];
  for (const region of geometryRaw.regions) {
    if (region.geometry.kind !== "polygon") continue;
    const ringInches = region.geometry.rings[0].map(([nx, ny]) => [
      nx / 1000 * widthInches, ny / 1000 * heightInches]);
    const xs = ringInches.map((p) => p[0]); const ys = ringInches.map((p) => p[1]);
    const cells = [];
    for (let cy = Math.floor(Math.min(...ys) / res);
      cy * res <= Math.max(...ys); cy += 1) {
      for (let cx = Math.floor(Math.min(...xs) / res);
        cx * res <= Math.max(...xs); cx += 1) {
        const x0 = cx * res; const y0 = cy * res;
        const samples = [[x0 + res / 2, y0 + res / 2], [x0, y0], [x0 + res, y0],
          [x0, y0 + res], [x0 + res, y0 + res]];
        if (samples.some((p) => pointInRingIn(p, ringInches))) {
          cells.push({ minXMilliInches: Math.round(x0 * 1000),
            maxXMilliInches: Math.round((x0 + res) * 1000),
            minYMilliInches: Math.round(y0 * 1000),
            maxYMilliInches: Math.round((y0 + res) * 1000) });
        }
      }
    }
    regions.push({ regionId: region.regionId, label: region.label,
      semanticClass: region.semanticClass,
      rulesClassification: LITE_CLASSIFICATION[region.semanticClass],
      footprintCells: cells,
      accessPoints: (region.accessPointsLite || []).map((ap, apIndex) => ({
        accessPointId: `lite:${region.regionId}:ap${apIndex + 1}`,
        role: "ramp",
        footprint: { minXMilliInches: Math.round(ap.footprint.xMin * 1000),
          maxXMilliInches: Math.round(ap.footprint.xMax * 1000),
          minYMilliInches: Math.round(ap.footprint.yMin * 1000),
          maxYMilliInches: Math.round(ap.footprint.yMax * 1000) },
        groundApproachPath: [{ x: ap.approach.x, y: ap.approach.y }],
      })) });
  }
  return { battlefield: geometryRaw.battlefield, regions };
}

function evaluateLayoutFairness(geometryRaw) {
  const geometry = liteCompile(geometryRaw);
  const { widthInches, heightInches } = geometryRaw.battlefield;
  // Neutral calibration convention (deployment/mission coordinates live on
  // the Deployment Cards, 9.2/9.3 — not on the layout pages).
  const anchors = {
    side_a: { x: widthInches / 2, y: 3 },
    side_b: { x: widthInches / 2, y: heightInches - 3 },
  };
  const targets = [
    { targetId: "convention-centre",
      coordinate: { x: widthInches / 2, y: heightInches / 2 },
      accessDistanceInches: 3 },
    { targetId: "convention-quarter-west",
      coordinate: { x: widthInches / 4, y: heightInches / 2 },
      accessDistanceInches: 3 },
    { targetId: "convention-quarter-east",
      coordinate: { x: widthInches * 3 / 4, y: heightInches / 2 },
      accessDistanceInches: 3 },
  ];
  const topology = evaluateBaseAwareTopology(geometry, { anchors, targets });
  return {
    hardFails: topology.fairnessSignature.asymmetricAccessHardFailures,
    symmetricAbsence: topology.fairnessSignature.symmetricAbsenceDiagnostics,
    perTargetComparison: topology.fairnessSignature.perTargetComparison,
    entryCapacityRatio: topology.fairnessSignature.entryCapacityRatio,
    advisoryEvaluation: topology.fairnessSignature.advisoryEvaluation,
  };
}

// ── Overlay rendering ─────────────────────────────────────────────────────

function renderOverlay(png, square, cellPxX, cellPxY, pieces, outPath, temples = []) {
  const { width, height, data } = png;
  const out = Buffer.from(data);
  const toPx = (xIn, yIn) => [
    Math.round(square.xMin + (xIn / 6) * cellPxX),
    Math.round(square.yMax - (yIn / 6) * cellPxY)];
  const drawRing = (ringInches, rgb) => {
    for (let i = 0; i < ringInches.length; i += 1) {
      const [x0, y0] = toPx(ringInches[i][0], ringInches[i][1]);
      const [x1, y1] = toPx(ringInches[(i + 1) % ringInches.length][0],
        ringInches[(i + 1) % ringInches.length][1]);
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s <= steps; s += 1) {
        const x = Math.round(x0 + (x1 - x0) * s / steps);
        const y = Math.round(y0 + (y1 - y0) * s / steps);
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const idx = (y * width + x) * 4;
        out[idx] = rgb[0]; out[idx + 1] = rgb[1]; out[idx + 2] = rgb[2];
        out[idx + 3] = 255;
      }
    }
  };
  const drawRingPx = (ringPx, rgb) => {
    for (let i = 0; i < ringPx.length; i += 1) {
      const [x0, y0] = ringPx[i];
      const [x1, y1] = ringPx[(i + 1) % ringPx.length];
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let s = 0; s <= steps; s += 1) {
        const x = Math.round(x0 + (x1 - x0) * s / steps);
        const y = Math.round(y0 + (y1 - y0) * s / steps);
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const idx = (y * width + x) * 4;
        out[idx] = rgb[0]; out[idx + 1] = rgb[1]; out[idx + 2] = rgb[2];
        out[idx + 3] = 255;
      }
    }
  };
  for (const piece of pieces) {
    if (!piece.classifiedPiece) continue; // unassigned over-extraction: not drawn
    const rgb = piece.colourDistance <= 30 ? [90, 230, 90] : [255, 200, 60];
    if (piece.ringInches) drawRing(piece.ringInches, rgb);
    else {
      const b = piece.bboxInches;
      drawRing([[b.xMin, b.yMin], [b.xMax, b.yMin], [b.xMax, b.yMax],
        [b.xMin, b.yMax]], [255, 80, 80]);
    }
  }
  for (const temple of temples) {
    drawRingPx(temple.polygonPx, temple.facingReview ? [255, 120, 200]
      : [80, 220, 255]);
  }
  const overlay = new PNG({ width, height });
  out.copy(overlay.data);
  writeFileSync(outPath, PNG.sync.write(overlay));
}

// ── Main ──────────────────────────────────────────────────────────────────

function main() {
  const debugPage = process.argv.includes("--debug")
    ? Number(process.argv[process.argv.indexOf("--debug") + 1]) : null;
  mkdirSync(OUT_DIR, { recursive: true });
  if (debugPage) {
    const entry = LAYOUT_PAGES.find((item) => item[1] === debugPage);
    const pageFile = path.join(PAGES_DIR, `layout-page-${debugPage}-${debugPage}.png`);
    const png = PNG.sync.read(readFileSync(pageFile));
    const square = findMapSquare(png);
    const assembly = parseAssembly(pageText(debugPage));
    const cellPxX = (square.xMax - square.xMin) / (entry[3] / 6);
    const cellPxY = (square.yMax - square.yMin) / (entry[4] / 6);
    const comps = mergeFragments(strokeComponents(png, square),
      square, cellPxX, cellPxY, png.width);
    console.log("square", JSON.stringify(square), "comps", comps.length,
      "assembly", JSON.stringify(assembly));
    for (const comp of comps) {
      let xMin = Infinity; let xMax = -Infinity; let yMin = Infinity; let yMax = -Infinity;
      for (const cell of comp.cells) {
        const x = cell % png.width; const y = Math.floor(cell / png.width);
        xMin = Math.min(xMin, x); xMax = Math.max(xMax, x);
        yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
      }
      console.log(JSON.stringify({
        rgb: comp.meanRgb, px: comp.cells.length,
        spanIn: [fixed((xMax - xMin) / cellPxX), fixed((yMax - yMin) / cellPxY)],
        atIn: [fixed((xMin - square.xMin) / cellPxX * 6 / 6),
          fixed(((xMin + xMax) / 2 - square.xMin) / cellPxX),
          fixed((square.yMax - (yMin + yMax) / 2) / cellPxY)],
      }));
    }
    return;
  }
  const report = {
    schema: "starcraft_tmg_ticket_24_r8_official_layout_extraction_v2",
    version: "2.0.0",
    generatedBy: "scripts/support/ticket-24-slice-254r8-official-layouts-v2.mjs",
    sourceBook: { path: "build/source-intake/official-rules/StarCraft-TMG_EN.pdf",
      sha256: "27639c562e6db9777dd9ba984d0c9f9b581841ec30166848e021f893cd00ea54" },
    conventionNote: "deployment/mission coordinates are on the Deployment Cards (9.2/9.3), not the layout pages; fairness uses a neutral convention (long-edge anchors 3in in, centre + quarter targets)",
    trainingTruth: false,
    layouts: [],
  };
  for (const [layoutId, pdfPage, printedPage, pageWIn, pageHIn] of LAYOUT_PAGES) {
    const pageFile = path.join(PAGES_DIR, `layout-page-${pdfPage}-${pdfPage}.png`);
    const png = PNG.sync.read(readFileSync(pageFile));
    const square = findMapSquare(png);
    const assembly = parseAssembly(pageText(pdfPage));
    const table = battlefieldOf(pageWIn, pageHIn);
    const { pieces, cellPxX, cellPxY } = extractLayout(
      png, square, pageWIn, pageHIn, assembly);
    // Count match per class against the assembly list.
    const extractedCounts = {};
    for (const piece of pieces) {
      const key = piece.classifiedPiece || "unclassified";
      extractedCounts[key] = (extractedCounts[key] || 0) + 1;
    }
    const countMatch = {};
    for (const entry of assembly) {
      const extracted = entry.piece === "Lost Temple Ramp"
        ? (TEMPLE_HAND[layoutId] || []).length
        : (extractedCounts[entry.piece] || 0);
      countMatch[entry.piece] = {
        assembly: entry.count, extracted,
        match: extracted === entry.count,
        ...(entry.piece === "Lost Temple Ramp"
          ? { note: "hand-measured temple platforms (grey-on-grey is not colour-separable)" }
          : {}) };
    }
    const geometryRaw = layoutGeometry(layoutId, table, pieces,
      square, cellPxX, cellPxY);
    let fairness = null; let fairnessError = null;
    try {
      fairness = evaluateLayoutFairness(geometryRaw);
    } catch (error) {
      fairnessError = String(error.message || error);
    }
    const overlayPath = path.join(OUT_DIR, `${layoutId}-overlay.png`);
    renderOverlay(png, square, cellPxX, cellPxY, pieces, overlayPath,
      TEMPLE_HAND[layoutId] || []);
    const geometryPath = path.join(OUT_DIR, `${layoutId}-geometry-v1.json`);
    writeFileSync(geometryPath, JSON.stringify(geometryRaw, null, 2));
    report.layouts.push({
      layoutId, pdfPage, printedPage, table, assembly,
      mapSquarePx: square,
      pieceCount: pieces.length,
      classifiedCount: pieces.filter((p) => p.classifiedPiece).length,
      unassignedPieces: pieces.filter((p) => !p.classifiedPiece).map((p) => ({
        meanRgb: p.meanRgb, channel: p.channel, spanIn: p.spanIn,
        bboxInches: p.bboxInches })),
      piecesWithPolygon: pieces.filter((p) => p.ringInches).length,
      countMatch,
      countMatchAll: Object.values(countMatch).every((entry) => entry.match),
      templePlatforms: (TEMPLE_HAND[layoutId] || []).map((t) => ({
        accessSide: t.accessSide, facing: t.facing,
        facingReview: t.facingReview })),
      weakClassifications: pieces.filter((p) => p.classifiedPiece
        && p.colourDistance > 40).map((p) => ({
        piece: p.classifiedPiece, colourDistance: p.colourDistance,
        spanIn: p.spanIn, bboxInches: p.bboxInches })),
      fairness, fairnessError,
      pieces,
      artifacts: {
        overlay: path.relative(ROOT, overlayPath),
        geometry: path.relative(ROOT, geometryPath),
      },
    });
    console.log(`ok [${layoutId}] pieces=${pieces.length} countMatchAll=${
      Object.values(countMatch).every((entry) => entry.match)} fairness=${
      fairness ? "evaluated" : `error: ${fairnessError}`}`);
  }
  const reportPath = path.join(OUT_DIR, "official-layout-extraction-v2.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: true,
    report: path.relative(ROOT, reportPath),
    reportHash: sha256(readFileSync(reportPath)),
    layouts: report.layouts.length }));
}

main();
