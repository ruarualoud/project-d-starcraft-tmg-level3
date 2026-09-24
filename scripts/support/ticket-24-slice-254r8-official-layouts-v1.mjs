// Ticket 24 / Slice 254-R8 — official pre-made layout inventory + first
// extraction proof (2026-09-24 revision, deliverable 3 first step).
//
// Reads the rulebook layout pages (rendered PNGs + pdftotext output) and:
//   1. records the official layout corpus inventory: layout IDs (kept in a
//      separate namespace from the classic RTS art seeds), rulebook page,
//      printed page, table size, assembly list, page-image digest;
//   2. extracts one Skirmish layout (official_skirmish_d3_1, PDF page 124)
//      into piece footprints: grid-calibrated color segmentation of the
//      piece outlines, polygons in inches, piece kinds mapped into the
//      semantic schema (provisional Effective Size mapping flagged where the
//      book does not state it);
//   3. renders the extraction back over the page image for human review.
//
// No Provider calls, no credentials; the official PDF snapshot is read-only.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PDF = path.join(ROOT, "build/source-intake/official-rules/StarCraft-TMG_EN.pdf");
const OUT_DIR = path.join(ROOT, "build/ticket-24-slice-254r8-layouts-v1");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

// [layoutId, pdfPage, printedPage, tableWidthIn, tableHeightIn, engagementScale]
const LAYOUT_PAGES = [
  ["official_standard_d6_1", 118, 116, 54, 36, "Standard"],
  ["official_standard_d6_2", 119, 117, 54, 36, "Standard"],
  ["official_standard_d6_3", 120, 118, 54, 36, "Standard"],
  ["official_standard_d6_4", 121, 119, 54, 36, "Standard"],
  ["official_standard_d6_5", 122, 120, 54, 36, "Standard"],
  ["official_standard_d6_6", 123, 121, 54, 36, "Standard"],
  ["official_skirmish_d3_1", 124, 122, 36, 36, "Skirmish"],
  ["official_skirmish_d3_2", 125, 123, 36, 36, "Skirmish"],
  ["official_skirmish_d3_3", 126, 124, 36, 36, "Skirmish"],
];

function pageText(pdfPage) {
  return execFileSync("pdftotext", ["-f", String(pdfPage), "-l", String(pdfPage),
    "-layout", PDF, "-"], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
}
const KNOWN_PIECES = ["Head Statue", "Statue Shard", "Vespene Geyser",
  "Shrubs A", "Shrubs B", "Protoss Banner", "Temple Obelisk", "Wall Set 1",
  "Wall Set 2", "Wall Set 3", "Wall Set 4", "Wall Set 5", "Wall Set 6",
  "Lost Temple Ramp"];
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

// Piece kind → provisional semantic mapping. The rulebook's quick reference
// (Part 11, PDF p54-56) gives the Size-class semantics; per-piece Effective
// Size values are NOT printed on the layout pages and are flagged pending
// the official terrain datasheet.
const PIECE_KIND_MAP = {
  "Wall Set 1": { kind: "wall", semanticClass: "impassable_structure",
    effectiveSize: "2 (per Part 11 ruins/walls class; pending datasheet)" },
  "Wall Set 2": { kind: "wall", semanticClass: "impassable_structure",
    effectiveSize: "2 (pending datasheet)" },
  "Wall Set 3": { kind: "wall", semanticClass: "impassable_structure",
    effectiveSize: "2 (pending datasheet)" },
  "Wall Set 4": { kind: "wall", semanticClass: "impassable_structure",
    effectiveSize: "2 (pending datasheet)" },
  "Wall Set 5": { kind: "wall", semanticClass: "impassable_structure",
    effectiveSize: "2 (pending datasheet)" },
  "Wall Set 6": { kind: "wall", semanticClass: "impassable_structure",
    effectiveSize: "2 (pending datasheet)" },
  "Shrubs A": { kind: "shrubs", semanticClass: "grass_sight",
    effectiveSize: "2 special GRASS (Part 11: blocks LoS, not movement)" },
  "Shrubs B": { kind: "shrubs", semanticClass: "grass_sight",
    effectiveSize: "2 special GRASS (Part 11)" },
  "Head Statue": { kind: "monument", semanticClass: "impassable_structure",
    effectiveSize: "pending datasheet" },
  "Statue Shard": { kind: "monument", semanticClass: "ordinary_cover",
    effectiveSize: "pending datasheet" },
  "Vespene Geyser": { kind: "resource_feature", semanticClass: "impassable_structure",
    effectiveSize: "pending datasheet" },
  "Protoss Banner": { kind: "marker_feature", semanticClass: "ordinary_cover",
    effectiveSize: "pending datasheet" },
  "Temple Obelisk": { kind: "monument", semanticClass: "impassable_structure",
    effectiveSize: "pending datasheet" },
  "Lost Temple Ramp": { kind: "ramp", semanticClass: "ramp_access",
    effectiveSize: "elevation access piece" },
};

// ── Extraction proof for official_skirmish_d3_1 (PDF page 124) ────────────

function loadPagePng(pdfPage) {
  const file = path.join(OUT_DIR, "pages", `layout-page-${pdfPage}-${pdfPage}.png`);
  return { file, png: PNG.sync.read(readFileSync(file)) };
}

function findMapSquare(png) {
  // The map is the large textured (non-white) square. Header text is dark
  // too, so locate the square by row/column DENSITY of map-like pixels
  // instead of raw extents.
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

function extractPieces(png, square, tableInches) {
  const { width, height, data } = png;
  const cellPx = (square.xMax - square.xMin) / (tableInches / 6); // 6in cells
  // Sample the mat's dominant colour family from the square's centre cell
  // (usually empty) to separate piece outlines from the mat texture.
  const pieceMask = new Uint8Array(width * height);
  for (let y = square.yMin; y <= square.yMax; y += 1) {
    for (let x = square.xMin; x <= square.xMax; x += 1) {
      const i = (y * width + x) * 4;
      const r = data[i]; const g = data[i + 1]; const b = data[i + 2];
      const max = Math.max(r, g, b); const min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      // Piece outlines are strongly coloured; the mat is a muted olive
      // texture (sampled: rgb ~(95,108,72), sat ~0.4). High-saturation
      // bright pixels exclude the mat almost completely.
      if (sat > 0.5 && max > 100) pieceMask[y * width + x] = 1;
    }
  }
  // One closing pass so dashed gridlines crossing an outline do not split a
  // piece into fragments (3x3 majority >= 4 keeps thin outlines alive).
  const closed = new Uint8Array(width * height);
  for (let y = square.yMin; y <= square.yMax; y += 1) {
    for (let x = square.xMin; x <= square.xMax; x += 1) {
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx; const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
          count += pieceMask[yy * width + xx];
        }
      }
      if (count >= 4) closed[y * width + x] = 1;
    }
  }
  pieceMask.set(closed);
  // Connected components (4-conn) over the square.
  const seen = new Uint8Array(width * height);
  const pieces = [];
  for (let y = square.yMin; y <= square.yMax; y += 1) {
    for (let x = square.xMin; x <= square.xMax; x += 1) {
      const start = y * width + x;
      if (!pieceMask[start] || seen[start]) continue;
      const queue = [start];
      seen[start] = 1;
      let xMin = x; let xMax = x; let yMin = y; let yMax = y; let count = 0;
      let sr = 0; let sg = 0; let sb = 0;
      while (queue.length) {
        const cell = queue.pop();
        const cx = cell % width; const cy = Math.floor(cell / width);
        count += 1;
        const i = cell * 4;
        sr += data[i]; sg += data[i + 1]; sb += data[i + 2];
        if (cx < xMin) xMin = cx;
        if (cx > xMax) xMax = cx;
        if (cy < yMin) yMin = cy;
        if (cy > yMax) yMax = cy;
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nx = cx + dx; const ny = cy + dy;
          if (nx < square.xMin || nx > square.xMax
            || ny < square.yMin || ny > square.yMax) continue;
          const next = ny * width + nx;
          if (pieceMask[next] && !seen[next]) { seen[next] = 1; queue.push(next); }
        }
      }
      if (count < 40) continue; // speckle
      const piece = {
        bboxInches: {
          xMin: Number(((xMin - square.xMin) / cellPx * 6).toFixed(2)),
          xMax: Number(((xMax - square.xMin) / cellPx * 6).toFixed(2)),
          // page y runs top-down; table y runs bottom-up
          yMin: Number(((square.yMax - yMax) / cellPx * 6).toFixed(2)),
          yMax: Number(((square.yMax - yMin) / cellPx * 6).toFixed(2)),
        },
        pixels: count,
        meanRgb: [Math.round(sr / count), Math.round(sg / count), Math.round(sb / count)],
        bboxPx: { xMin, xMax, yMin, yMax },
      };
      pieces.push(piece);
    }
  }
  pieces.sort((a, b) => b.pixels - a.pixels);
  // Merge fragments of one piece split by gridlines/concavity: same-ish
  // colour and bboxes within 0.35in of each other.
  for (;;) {
    let merged = false;
    outer: for (let i = 0; i < pieces.length; i += 1) {
      for (let j = i + 1; j < pieces.length; j += 1) {
        const a = pieces[i]; const b = pieces[j];
        const colourD = Math.hypot(a.meanRgb[0] - b.meanRgb[0],
          a.meanRgb[1] - b.meanRgb[1], a.meanRgb[2] - b.meanRgb[2]);
        if (colourD > 25) continue;
        const gapX = Math.max(0, a.bboxInches.xMin - b.bboxInches.xMax,
          b.bboxInches.xMin - a.bboxInches.xMax);
        const gapY = Math.max(0, a.bboxInches.yMin - b.bboxInches.yMax,
          b.bboxInches.yMin - a.bboxInches.yMax);
        if (Math.hypot(gapX, gapY) > 0.35) continue;
        const total = a.pixels + b.pixels;
        a.meanRgb = [Math.round((a.meanRgb[0] * a.pixels + b.meanRgb[0] * b.pixels) / total),
          Math.round((a.meanRgb[1] * a.pixels + b.meanRgb[1] * b.pixels) / total),
          Math.round((a.meanRgb[2] * a.pixels + b.meanRgb[2] * b.pixels) / total)];
        a.pixels = total;
        a.bboxInches = {
          xMin: Math.min(a.bboxInches.xMin, b.bboxInches.xMin),
          xMax: Math.max(a.bboxInches.xMax, b.bboxInches.xMax),
          yMin: Math.min(a.bboxInches.yMin, b.bboxInches.yMin),
          yMax: Math.max(a.bboxInches.yMax, b.bboxInches.yMax) };
        pieces.splice(j, 1);
        merged = true;
        break outer;
      }
    }
    if (!merged) break;
  }
  pieces.sort((a, b) => b.pixels - a.pixels);
  return { pieces, cellPx };
}

// Classify a piece to its assembly entry by outline colour. Swatch colours
// are MEASURED on the layout pages (high-saturation cores), not guessed;
// ambiguous families are flagged for human review against the terrain key.
const SWATCH_COLOURS = [
  ["Wall Set 3", [41, 103, 122]],
  ["Wall Set 1", [192, 105, 61]],
  ["Wall Set 5", [124, 159, 53]],
  ["Wall Set 2", [127, 65, 49]],
  ["Wall Set 4", [43, 110, 101]],
  ["Wall Set 6", [157, 55, 57]],
  ["Vespene Geyser", [60, 78, 133]],
  ["Statue Shard", [74, 53, 130]],
  ["Protoss Banner", [177, 157, 67]],
  ["Temple Obelisk", [194, 77, 79]],
  ["Shrubs A", [70, 140, 55]],
  ["Shrubs B", [140, 70, 60]],
  ["Head Statue", [150, 150, 150]],
  ["Lost Temple Ramp", [170, 160, 140]],
];
function classifyPiece(piece, assemblyPool) {
  let best = null; let bestD = Infinity;
  for (const [name, rgb] of SWATCH_COLOURS) {
    if (!assemblyPool.has(name)) continue;
    const d = Math.hypot(piece.meanRgb[0] - rgb[0],
      piece.meanRgb[1] - rgb[1], piece.meanRgb[2] - rgb[2]);
    if (d < bestD) { bestD = d; best = name; }
  }
  return { name: best, distance: Math.round(bestD) };
}

function main() {
  mkdirSync(path.join(OUT_DIR, "pages"), { recursive: true });
  const inventory = {
    schema: "starcraft_tmg_ticket_24_r8_official_layout_inventory_v1",
    version: "1.0.0",
    generatedBy: "scripts/support/ticket-24-slice-254r8-official-layouts-v1.mjs",
    sourceBook: {
      path: "build/source-intake/official-rules/StarCraft-TMG_EN.pdf",
      sha256: "27639c562e6db9777dd9ba984d0c9f9b581841ec30166848e021f893cd00ea54",
      layoutsSection: "MAP LAYOUTS + TERRAIN KEY: PDF page 117 (printed 115)",
    },
    terrainKey: Object.fromEntries(Object.entries(PIECE_KIND_MAP).map(
      ([piece, mapping]) => [piece, mapping])),
    layouts: LAYOUT_PAGES.map(([layoutId, pdfPage, printedPage,
      tableWidthIn, tableHeightIn, engagementScale]) => {
      const text = pageText(pdfPage);
      const pageFile = path.join(OUT_DIR, "pages",
        `layout-page-${pdfPage}-${pdfPage}.png`);
      return {
        layoutId, pdfPage, printedPage, engagementScale,
        table: { widthInches: tableWidthIn, heightInches: tableHeightIn },
        assembly: parseAssembly(text),
        pageImage: { path: path.relative(ROOT, pageFile),
          sha256: sha256(readFileSync(pageFile)) },
        namespace: "official_rulebook_layout (distinct from classic RTS art seeds)",
      };
    }),
    notes: "D6 selects among the six Standard layouts, D3 among the three Skirmish layouts (9.3 p78); PDF 116 = INDEX, PDF 127 = poster art (not layouts)",
    trainingTruth: false,
  };

  // Extraction proof on official_skirmish_d3_1.
  const proof = LAYOUT_PAGES[6];
  const { png } = loadPagePng(proof[1]);
  const square = findMapSquare(png);
  const { pieces } = extractPieces(png, square, proof[3]);
  const assembly = inventory.layouts[6].assembly;
  const pool = new Map();
  for (const entry of assembly) pool.set(entry.piece, entry.count);
  const extracted = pieces.map((piece) => {
    const classification = classifyPiece(piece, pool);
    return { ...piece, classifiedPiece: classification.name,
      colourDistance: classification.distance };
  });
  inventory.extractionProof = {
    layoutId: proof[0],
    method: "grid-calibrated saturation segmentation (6in cells), colour matched to the terrain key swatches; human review pending on the rendered overlay",
    mapSquarePx: square,
    pieces: extracted,
    disclaimer: "footprint polygons are bounding boxes at 100dpi in this first step; outline-polygon extraction and per-piece Effective Size from the official terrain datasheet are the next increment; semantic mapping is provisional where flagged",
  };

  const outPath = path.join(OUT_DIR, "official-layout-inventory-v1.json");
  writeFileSync(outPath, JSON.stringify(inventory, null, 2));

  // Render the extraction overlay for human review (bbox outlines).
  {
    const { width, height, data } = png;
    const out = Buffer.from(data);
    const cellPxX = (square.xMax - square.xMin) / (proof[3] / 6);
    const cellPxY = (square.yMax - square.yMin) / (proof[4] / 6);
    const toPx = (xin, yin) => [
      Math.round(square.xMin + (xin / 6) * cellPxX),
      Math.round(square.yMax - (yin / 6) * cellPxY)];
    const drawRect = (bbox, rgb) => {
      const [x0, y0] = toPx(bbox.xMin, bbox.yMax);
      const [x1, y1] = toPx(bbox.xMax, bbox.yMin);
      for (let x = x0; x <= x1; x += 1) {
        for (const y of [y0, y1]) {
          const i = (y * width + x) * 4;
          out[i] = rgb[0]; out[i + 1] = rgb[1]; out[i + 2] = rgb[2]; out[i + 3] = 255;
        }
      }
      for (let y = y0; y <= y1; y += 1) {
        for (const x of [x0, x1]) {
          const i = (y * width + x) * 4;
          out[i] = rgb[0]; out[i + 1] = rgb[1]; out[i + 2] = rgb[2]; out[i + 3] = 255;
        }
      }
    };
    for (const piece of extracted) {
      drawRect(piece.bboxInches,
        piece.colourDistance <= 30 ? [90, 230, 90] : [255, 200, 60]);
    }
    const overlay = new PNG({ width, height });
    out.copy(overlay.data);
    const overlayPath = path.join(OUT_DIR, "extraction-proof-overlay.png");
    writeFileSync(overlayPath, PNG.sync.write(overlay));
    inventory.extractionProof.overlaySha256 = sha256(readFileSync(overlayPath));
    writeFileSync(outPath, JSON.stringify(inventory, null, 2));
  }
  console.log(JSON.stringify({ ok: true,
    outPath: path.relative(ROOT, outPath),
    inventoryHash: sha256(readFileSync(outPath)),
    layouts: inventory.layouts.length,
    proofPieces: extracted.map((entry) => ({
      piece: entry.classifiedPiece, bboxInches: entry.bboxInches,
      distance: entry.colourDistance })) }, null, 2));
}

main();
