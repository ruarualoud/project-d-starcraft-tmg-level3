// Ticket 24 / Slice 254-R8-2 — PoC measurement toolkit (offline).
//
// Shared deterministic helpers for the R8-2 human-reviewed authoring run:
// PNG decode, HSV predicates, 200x200 majority grid, 4-connected components,
// Moore boundary tracing with holes, Douglas-Peucker simplification in
// normalized units. Mirrors the R8-1 toolchain's geometry conventions
// (5-unit grid quantization, epsilon 6) so candidate and re-measured
// contours stay comparable. No runtime use; no Provider; no credentials.

import path from "node:path";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");

export const GRID = 200; // 200x200 cells => 5 normalized units per cell
export const DP_EPSILON = 6;

export function repoRoot() { return ROOT; }
export function loadPng(rel) {
  return PNG.sync.read(readFileSync(path.join(ROOT, rel)));
}
export function rgbToHsv(r, g, b) {
  const rn = r / 255; const gn = g / 255; const bn = b / 255;
  const max = Math.max(rn, gn, bn); const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d > 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  if (h < 0) h += 360;
  return { h, s: max === 0 ? 0 : d / max, v: max };
}
// Local luminance stddev texture over an 8px window (same idea as v2 tool).
export function textureMap(png) {
  const { width, height, data } = png;
  const luma = new Float32Array(width * height);
  for (let i = 0; i < width * height; i += 1) {
    luma[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  }
  const window = 4;
  const texture = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let sum = 0; let sum2 = 0; let n = 0;
      for (let dy = -window; dy <= window; dy += 2) {
        for (let dx = -window; dx <= window; dx += 2) {
          const xx = x + dx; const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
          const v = luma[yy * width + xx];
          sum += v; sum2 += v * v; n += 1;
        }
      }
      const mean = sum / n;
      texture[y * width + x] = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    }
  }
  return texture;
}

// Build a 200x200 boolean grid from a full-res pixel predicate.
// predicate({h,s,v}, r, g, b, x, y, texture) -> boolean
export function maskGrid(png, predicate, texture = null) {
  const { width, height, data } = png;
  const grid = new Uint8Array(GRID * GRID);
  for (let gy = 0; gy < GRID; gy += 1) {
    const y0 = Math.floor(gy * height / GRID);
    const y1 = Math.floor((gy + 1) * height / GRID);
    for (let gx = 0; gx < GRID; gx += 1) {
      const x0 = Math.floor(gx * width / GRID);
      const x1 = Math.floor((gx + 1) * width / GRID);
      let hit = 0; let total = 0;
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const i = (y * width + x) * 4;
          const r = data[i]; const g = data[i + 1]; const b = data[i + 2];
          total += 1;
          if (predicate(rgbToHsv(r, g, b), r, g, b, x, y,
            texture ? texture[y * width + x] : 0)) hit += 1;
        }
      }
      // Majority, y axis: grid row 0 = art top = normalized y 1000 side.
      grid[gy * GRID + gx] = hit * 2 > total ? 1 : 0;
    }
  }
  return grid;
}

// Majority-vote grid cleanup (same idea as the R8-1 toolchain's 200x200
// cleaning pass): a cell keeps/assumes filled state when at least 5 of its
// 3x3 neighbourhood (including itself) are filled. Removes single-cell
// speckle and diagonal pinches so crack tracing yields one outer ring per
// genuinely connected body.
export function cleanGridMajority(grid, passes = 1) {
  let current = grid;
  for (let pass = 0; pass < passes; pass += 1) {
    const next = new Uint8Array(GRID * GRID);
    for (let gy = 0; gy < GRID; gy += 1) {
      for (let gx = 0; gx < GRID; gx += 1) {
        let count = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const x = gx + dx; const y = gy + dy;
            if (x < 0 || y < 0 || x >= GRID || y >= GRID) continue;
            count += current[y * GRID + x];
          }
        }
        next[gy * GRID + gx] = count >= 5 ? 1 : 0;
      }
    }
    current = next;
  }
  return current;
}

export function components4(grid, minCells = 24, dimensions = {}) {
  const width = dimensions.width ?? GRID; const height = dimensions.height ?? GRID;
  const seen = new Uint8Array(width * height);
  const out = [];
  for (let start = 0; start < width * height; start += 1) {
    if (!grid[start] || seen[start]) continue;
    const cells = [];
    const queue = [start];
    seen[start] = 1;
    for (let q = 0; q < queue.length; q += 1) {
      const cell = queue[q];
      cells.push(cell);
      const cx = cell % width; const cy = Math.floor(cell / width);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = cx + dx; const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const next = ny * width + nx;
        if (grid[next] && !seen[next]) { seen[next] = 1; queue.push(next); }
      }
    }
    if (cells.length >= minCells) {
      out.push({ cells: new Set(cells), size: cells.length, index: -1 });
    }
  }
  out.sort((a, b) => b.size - a.size);
  out.forEach((component, index) => { component.index = index; });
  return out;
}

export function douglasPeucker(points, epsilon) {
  if (points.length <= 3) return points;
  const first = points[0]; const last = points[points.length - 1];
  let maxDist = 0; let index = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const d = pointSegmentDistanceXY(points[i], first, last);
    if (d > maxDist) { maxDist = d; index = i; }
  }
  if (maxDist <= epsilon) return [first, last];
  const left = douglasPeucker(points.slice(0, index + 1), epsilon);
  const right = douglasPeucker(points.slice(index), epsilon);
  return [...left.slice(0, -1), ...right];
}
function pointSegmentDistanceXY(p, a, b) {
  const dx = b[0] - a[0]; const dy = b[1] - a[1];
  if (dx === 0 && dy === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1,
    ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

// Moore boundary tracing over cell CENTERS (same convention as the R8-1
// toolchain, scripts/support/ticket-24-art-segmentation-v2.mjs): the ring
// walks the boundary cells of the component in 8-neighbourhood order;
// vertices map to normalized space at cell centers ((cx+0.5)*5,
// 1000-(cy+0.5)*5). Deterministic: start at the topmost-leftmost cell with
// fixed initial backtrack.
function mooreTraceCells(cellSet) {
  let start = -1;
  for (const cell of cellSet) {
    if (start < 0
      || Math.floor(cell / GRID) < Math.floor(start / GRID)
      || (Math.floor(cell / GRID) === Math.floor(start / GRID)
        && cell % GRID < start % GRID)) start = cell;
  }
  const DIRS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0],
    [-1, -1]];
  const ring = [];
  let current = start;
  let backtrack = 6;
  const maxSteps = cellSet.size * 8 + 16;
  let second = -1;
  for (let step = 0; step < maxSteps; step += 1) {
    ring.push(current);
    const cx = current % GRID; const cy = Math.floor(current / GRID);
    let nextCell = -1; let nextBacktrack = backtrack;
    for (let i = 0; i < 8; i += 1) {
      const direction = (backtrack + 1 + i) % 8;
      const nx = cx + DIRS[direction][0]; const ny = cy + DIRS[direction][1];
      const next = ny * GRID + nx;
      if (nx >= 0 && nx < GRID && ny >= 0 && ny < GRID && cellSet.has(next)) {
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
}

function cellCenterNorm(cell) {
  return [(cell % GRID) * 5 + 2.5, 1000 - (Math.floor(cell / GRID) * 5 + 2.5)];
}

// Exact union boundary for explicitly opted-in native authoring masks. Walking
// cell centres loses thin necks and can backtrack along the image border. Cell
// edges keep the mask's area; a right turn resolves diagonal corner contacts.
// No DP, dilation, class inference or physical-clearance policy is involved.
function cellEdgeComponent(component, dimensions = {}) {
  const width = dimensions.width ?? GRID; const height = dimensions.height ?? GRID;
  const sourcePixels = dimensions.sourcePixels === true;
  const edges = [], outgoing = new Map();
  const key = (x, y) => `${x},${y}`;
  const add = (x, y, nx, ny, direction) => {
    const edge = { from: [x, y], to: [nx, ny], direction, id: edges.length };
    edges.push(edge);
    const at = key(x, y);
    if (!outgoing.has(at)) outgoing.set(at, []);
    outgoing.get(at).push(edge);
  };
  for (const cell of component.cells) {
    const x = cell % width, y = Math.floor(cell / width);
    const has = (xx, yy) => xx >= 0 && yy >= 0 && xx < width && yy < height
      && component.cells.has(yy * width + xx);
    if (!has(x, y - 1)) add(x, y, x + 1, y, 0);
    if (!has(x + 1, y)) add(x + 1, y, x + 1, y + 1, 1);
    if (!has(x, y + 1)) add(x + 1, y + 1, x, y + 1, 2);
    if (!has(x - 1, y)) add(x, y + 1, x, y, 3);
  }
  const visited = new Set(), loops = [];
  const priority = [1, 0, 3, 2];
  for (const start of edges) {
    if (visited.has(start.id)) continue;
    const ring = [];
    let edge = start;
    while (true) {
      if (visited.has(edge.id)) throw new Error("CELL_EDGE_BOUNDARY_REUSED_EDGE");
      visited.add(edge.id);
      ring.push(edge.from);
      if (key(...edge.to) === key(...start.from)) break;
      const choices = (outgoing.get(key(...edge.to)) || [])
        .filter(next => !visited.has(next.id))
        .sort((a, b) => priority.indexOf((a.direction - edge.direction + 4) % 4)
          - priority.indexOf((b.direction - edge.direction + 4) % 4));
      if (!choices.length) throw new Error("CELL_EDGE_BOUNDARY_NOT_CLOSED");
      edge = choices[0];
    }
    const area = ring.reduce((sum, [x, y], i) => {
      const [nx, ny] = ring[(i + 1) % ring.length];
      return sum + x * ny - nx * y;
    }, 0) / 2;
    const corners = ring.filter(([x, y], i) => {
      const [px, py] = ring[(i + ring.length - 1) % ring.length];
      const [nx, ny] = ring[(i + 1) % ring.length];
      return (x - px) * (ny - y) !== (y - py) * (nx - x);
    }).map(([x, y]) => sourcePixels ? [x, y] : [x * 5, 1000 - y * 5]);
    loops.push({ area, ring: corners });
  }
  const outer = loops.filter(loop => loop.area > 0);
  if (outer.length !== 1 || loops.some(loop => loop.area === 0)) {
    throw new Error("CELL_EDGE_BOUNDARY_REQUIRES_EXPLICIT_COMPONENT_SPLIT");
  }
  const anchor = [...component.cells].sort((a, b) => a - b)[Math.floor(component.size / 2)];
  return { ...component, anchorNormalized: sourcePixels
    ? [anchor % width + 0.5, Math.floor(anchor / width) + 0.5] : cellCenterNorm(anchor),
    outer: outer[0].ring, holes: loops.filter(loop => loop.area < 0).map(loop => loop.ring),
    epsilonUsed: 0, boundaryPolicy: "cell_edges_v1" };
}

// Same cell-edge walk on an explicitly dimensioned native mask. Integer pixel
// edges preserve shared instance boundaries; no per-crop resampling, filtering,
// hole filling or dropped components. Legacy200-grid callers remain unchanged.
export function measureNativeCellEdgeMaskV1(grid, width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0
    || grid.length !== width * height) throw new Error("NATIVE_CELL_EDGE_MASK_DIMENSIONS_INVALID");
  const components = components4(grid, 1, { width, height })
    .map(component => cellEdgeComponent(component, { width, height, sourcePixels: true }));
  const occupiedCells = grid.reduce((sum, value) => sum + (value ? 1 : 0), 0);
  const polygonArea = components.reduce((sum, component) => sum + ringAreaNorm2(component.outer)
    - component.holes.reduce((area, ring) => area + ringAreaNorm2(ring), 0), 0);
  if (polygonArea !== occupiedCells) throw new Error("NATIVE_CELL_EDGE_MASK_AREA_NOT_PRESERVED");
  return { components: components.map(component => ({ rings: [component.outer, ...component.holes],
    occupiedCells: component.size })), occupiedCells, polygonArea,
    coordinateSpace: { width, height, origin: "top_left", unit: "source_pixel_edge" } };
}

// One-pass measurement: 4-connected components over the (cleaned) grid,
// ownership map, enclosed background components (holes), Moore-traced and
// DP-simplified normalized rings. Hole ownership follows the R8-1
// convention: a background component enclosed by filled cells belongs to the
// first owning component found along its boundary.
export function measureComponents(grid, options = {}) {
  const epsilon = options.epsilon ?? DP_EPSILON;
  const minCells = options.minCells ?? 24;
  const minHoleCells = options.minHoleCells ?? 6;
  const comps = components4(grid, minCells);
  if (options.boundaryPolicy === "cell_edges_v1") {
    if (epsilon !== 0) throw new Error("CELL_EDGE_EXACT_BOUNDARY_REQUIRES_ZERO_EPSILON");
    // Exact mode preserves every hole, including ones below the legacy filter.
    return comps.map(cellEdgeComponent);
  }
  const ownerByCell = new Map();
  for (const comp of comps) {
    for (const cell of comp.cells) ownerByCell.set(cell, comp.index);
  }
  // Background components, computed once for the whole grid.
  const seen = new Uint8Array(GRID * GRID);
  const holesByOwner = new Map();
  for (let start = 0; start < GRID * GRID; start += 1) {
    if (grid[start] || seen[start]) continue;
    const cells = [];
    const queue = [start];
    seen[start] = 1;
    let touchesBorder = false;
    let owner = -1;
    while (queue.length) {
      const current = queue.pop();
      cells.push(current);
      const cx = current % GRID; const cy = Math.floor(current / GRID);
      if (cx === 0 || cy === 0 || cx === GRID - 1 || cy === GRID - 1) {
        touchesBorder = true;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx; const ny = cy + dy;
        if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
        const next = ny * GRID + nx;
        if (grid[next]) {
          if (owner < 0 && ownerByCell.has(next)) owner = ownerByCell.get(next);
          continue;
        }
        if (!seen[next]) { seen[next] = 1; queue.push(next); }
      }
    }
    if (!touchesBorder && owner >= 0 && cells.length >= minHoleCells) {
      if (!holesByOwner.has(owner)) holesByOwner.set(owner, []);
      holesByOwner.get(owner).push(cells);
    }
  }
  return comps.map((comp) => {
    const outerCells = mooreTraceCells(comp.cells);
    const outer = douglasPeucker(outerCells.map(cellCenterNorm), epsilon);
    if (outer.length < 3) return null;
    const holes = (holesByOwner.get(comp.index) || [])
      .map((cells) => douglasPeucker(
        mooreTraceCells(new Set(cells)).map(cellCenterNorm), epsilon))
      .filter((ring) => ring.length >= 3);
    const anchorCell = [...comp.cells]
      .sort((a, b) => a - b)[Math.floor(comp.size / 2)];
    return { index: comp.index, size: comp.size, cells: comp.cells,
      anchorNormalized: cellCenterNorm(anchorCell),
      outer, holes, epsilonUsed: epsilon };
  }).filter(Boolean);
}

// Split a measured component's cells by half-plane predicates and re-measure
// each piece on its own solo grid (used for the Abyssal Reef ocean ring,
// whose full-board bbox exceeds the adapter raster bound; cuts follow the
// recorded straight lines in the review data).
export function splitComponentCellsRaw(component, pieces) {
  const out = [];
  for (const { name, contains } of pieces) {
    const solo = new Uint8Array(GRID * GRID);
    let count = 0;
    for (const cell of component.cells) {
      const cx = cell % GRID; const cy = Math.floor(cell / GRID);
      const nx = cx * 5 + 2.5; const ny = 1000 - (cy * 5 + 2.5);
      if (contains(nx, ny)) { solo[cell] = 1; count += 1; }
    }
    if (count < 12) continue;
    const comps = measureComponents(solo, { minCells: 12 });
    comps.forEach((comp, index) => {
      out.push({ name: comps.length > 1 ? `${name}_${index + 1}` : name,
        rings: [comp.outer, ...comp.holes.filter((ring) => (
          ringAreaAbsValue(ring) >= 25))] });
    });
  }
  return out;
}
function ringAreaAbsValue(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const [x1, y1] = ring[i]; const [x2, y2] = ring[(i + 1) % ring.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum / 2);
}

export function ringBoundsNorm(ring) {
  const xs = ring.map((p) => p[0]); const ys = ring.map((p) => p[1]);
  return { xMin: Math.min(...xs), xMax: Math.max(...xs),
    yMin: Math.min(...ys), yMax: Math.max(...ys) };
}
export function ringAreaNorm2(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const [x1, y1] = ring[i]; const [x2, y2] = ring[(i + 1) % ring.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum / 2);
}
export function asciiGrid(grid, cols = 96, rows = 64) {
  const lines = [];
  for (let r = 0; r < rows; r += 1) {
    let line = "";
    for (let c = 0; c < cols; c += 1) {
      const gx0 = Math.floor(c * GRID / cols); const gx1 = Math.floor((c + 1) * GRID / cols);
      const gy0 = Math.floor(r * GRID / rows); const gy1 = Math.floor((r + 1) * GRID / rows);
      let hit = 0; let total = 0;
      for (let gy = gy0; gy < gy1; gy += 1) for (let gx = gx0; gx < gx1; gx += 1) {
        total += 1; if (grid[gy * GRID + gx]) hit += 1;
      }
      const share = hit / total;
      line += share > 0.5 ? "#" : share > 0.15 ? "+" : " ";
    }
    lines.push(line);
  }
  return lines.join("\n");
}
