#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-7 — Lost Temple + Frost redesign diagnosis
 * (analytic, quantitative argument BEFORE any art/geometry edit).
 *
 * Per map:
 *   1. re-evaluates base-aware topology on the committed art-true binding and
 *      names the failing side and targets (ground_size3plus, official 4.6);
 *   2. floods the pure-ground passable(3.0in) grid from the failing anchor
 *      (region connectivity) and measures the pocket size;
 *   3. finds every blocked cell at the pocket front whose analytic corridor
 *      width (2 x nearest-blocker distance, freeWidthAt instrument) is in
 *      [1.0, 3.0) inches, clusters them into choke points and names the two
 *      nearest blocker regions (the blocking front, quantified);
 *   4. lists every ramp portal reachable from the pocket with its DECLARED
 *      gate width AND the measured analytic free width at the landing;
 *   5. renders art + rules boundaries + pocket tint + choke markers + gates
 *      + targets + anchor for review (art never edited).
 *
 * Deterministic, offline, no Provider calls, no runtime pixel inference.
 * Usage: node scripts/support/ticket-24-slice-254r8-7-redesign-diagnosis-v1.mjs [--map lost-temple,frost]
 */

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  snapSemanticMapPreviewCoordinateV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { buildFreeSpaceModel, evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { drawLine } from "./ticket-24-slice-254r8-render-kit-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";

const ROOT = repoRoot();
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-7-redesign-diagnosis-v1");
const CLEARANCE = 3.0;
const GATE_TOLERANCE = 0.35;
const MAPS = {
  "lost-temple": {
    module: "content/competitive-map-semantic-geometry/r8-poc/lost-temple-semantic-geometry-v2.mjs",
    constName: "LOST_TEMPLE_SEMANTIC_GEOMETRY_V2",
  },
  frost: {
    module: "content/competitive-map-semantic-geometry/r8-maps/frost-semantic-geometry-v2.mjs",
    constName: "FROST_SEMANTIC_GEOMETRY_V2",
  },
};
const requireExpo = createRequire(path.join(ROOT,
  "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fixed = (v) => Number(Number(v).toFixed(3));

async function diagnose(slug, catalogue) {
  const spec = MAPS[slug];
  const module_ = await import(path.join(ROOT, spec.module));
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
    module_[spec.constName]);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  const adapter = catalogue.adapters.find((entry) => entry.seedId === binding.seedId);
  const snap = (centre, openRadiusInches = 0) =>
    snapSemanticMapPreviewCoordinateV1(geometry, centre,
      { openRadiusInches }).coordinate;
  const anchors = Object.fromEntries(adapter.zones.filter((entry) => (
    entry.role === "deployment")).map((entry) => [entry.zoneId,
    snap(entry.centre, 1)]));
  const targets = adapter.zones.filter((entry) => (
    ["control", "contest"].includes(entry.role))).map((entry) => ({
    targetId: `topology-zone-${entry.zoneId}`,
    coordinate: snap(entry.centre), accessDistanceInches: 3 }));
  const topology = evaluateBaseAwareTopology(geometry, { anchors, targets });
  const hardFails = topology.fairnessSignature.asymmetricAccessHardFailures;

  const failing = {};
  for (const fail of hardFails) {
    const [targetId, profileId] = fail.split(":");
    if (profileId !== "ground_size3plus") continue;
    for (const sideId of topology.sideIds) {
      const route = topology.sides[sideId].routes[targetId]?.[profileId];
      if (!route?.reachable) (failing[sideId] ||= []).push(targetId);
    }
  }
  const failingSide = Object.keys(failing).sort((a, b) => (
    failing[b].length - failing[a].length))[0];
  const anchor = anchors[failingSide];

  // Region connectivity: flood the pure-ground passable grid from the anchor.
  const model = buildFreeSpaceModel(geometry);
  const grid = model.passable(CLEARANCE);
  const { width, height, xs, ys } = model;
  const cellOf = (point) => {
    let best = -1; let bestD = Infinity;
    for (let cell = 0; cell < grid.length; cell += 1) {
      if (!grid[cell]) continue;
      const d = Math.hypot(xs[cell % width] - point.x,
        ys[Math.floor(cell / width)] - point.y);
      if (d < bestD) { bestD = d; best = cell; }
    }
    return best;
  };
  const start = cellOf(anchor);
  const reachable = new Uint8Array(grid.length);
  const queue = [start];
  reachable[start] = 1;
  while (queue.length) {
    const current = queue.pop();
    const cx = current % width; const cy = Math.floor(current / width);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nx = cx + dx; const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const next = ny * width + nx;
      if (!grid[next] || reachable[next]) continue;
      reachable[next] = 1;
      queue.push(next);
    }
  }
  const pocketCells = reachable.reduce((sum, v) => sum + v, 0);
  const totalPassable = grid.reduce((sum, v) => sum + v, 0);

  // Per-target connectivity at 3.0in clearance: is any passable cell within
  // the access distance inside the anchor's ground component?
  const targetConnectivity = targets.map((target) => {
    let connected = false;
    for (let cell = 0; cell < grid.length && !connected; cell += 1) {
      if (!reachable[cell]) continue;
      if (Math.hypot(xs[cell % width] - target.coordinate.x,
        ys[Math.floor(cell / width)] - target.coordinate.y)
          <= target.accessDistanceInches) connected = true;
    }
    return { targetId: target.targetId,
      coordinate: target.coordinate,
      groundConnectedAt3in: connected };
  });

  const blockerRegions = geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
      || region.rulesClassification.standableHorizontalSurface))
    .map((region) => ({ regionId: region.regionId,
      semanticClass: region.semanticClass,
      rects: region.footprintCells.map((cell) => ({
        xMin: cell.minXMilliInches / 1000, xMax: cell.maxXMilliInches / 1000,
        yMin: cell.minYMilliInches / 1000, yMax: cell.maxYMilliInches / 1000 })) }));
  const nearestBlockers = (x, y, count) => blockerRegions.map((region) => {
    let d = Infinity;
    for (const rect of region.rects) {
      const cx = Math.max(rect.xMin, Math.min(x, rect.xMax));
      const cy = Math.max(rect.yMin, Math.min(y, rect.yMax));
      d = Math.min(d, Math.hypot(x - cx, y - cy));
    }
    return { regionId: region.regionId, semanticClass: region.semanticClass,
      distanceInches: fixed(d) };
  }).sort((a, b) => a.distanceInches - b.distanceInches).slice(0, count);

  // Blocking front: blocked cells near the pocket front whose corridor width
  // is in [1.0, 3.0) — wide enough to matter, too narrow for Size>=3.
  const candidates = [];
  for (let cell = 0; cell < grid.length; cell += 1) {
    if (grid[cell]) continue;
    const cx = cell % width; const cy = Math.floor(cell / width);
    let nearFront = false;
    for (let dy = -2; dy <= 2 && !nearFront; dy += 1) {
      for (let dx = -2; dx <= 2 && !nearFront; dx += 1) {
        const nx = cx + dx; const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        if (reachable[ny * width + nx]) nearFront = true;
      }
    }
    if (!nearFront) continue;
    const w = model.freeWidthAt(xs[cx], ys[cy]);
    if (w >= 1.0 && w < CLEARANCE) {
      candidates.push({ x: xs[cx], y: ys[cy], widthInches: w });
    }
  }
  const chokes = [];
  for (const candidate of candidates.sort((a, b) => (
    a.widthInches - b.widthInches))) {
    const cluster = chokes.find((entry) => (
      Math.hypot(entry.x - candidate.x, entry.y - candidate.y) <= 2.0));
    if (cluster) {
      cluster.cells += 1;
      cluster.widthInches = Math.min(cluster.widthInches, candidate.widthInches);
      cluster.x = fixed((cluster.x * (cluster.cells - 1) + candidate.x) / cluster.cells);
      cluster.y = fixed((cluster.y * (cluster.cells - 1) + candidate.y) / cluster.cells);
    } else {
      chokes.push({ x: candidate.x, y: candidate.y,
        widthInches: candidate.widthInches, cells: 1 });
    }
  }
  for (const choke of chokes) {
    choke.widthInches = fixed(choke.widthInches);
    choke.walls = nearestBlockers(choke.x, choke.y, 2);
  }

  // Reachable ramp portals: declared gate width + measured free width.
  const gates = [];
  for (const portal of model.portals) {
    for (const landing of portal.landings) {
      let reachableFromPocket = false;
      for (let cell = 0; cell < grid.length && !reachableFromPocket; cell += 1) {
        if (!reachable[cell]) continue;
        if (Math.hypot(xs[cell % width] - landing.x,
          ys[Math.floor(cell / width)] - landing.y)
            <= CLEARANCE / 2 + 0.55) reachableFromPocket = true;
      }
      if (!reachableFromPocket) continue;
      gates.push({ regionId: portal.regionId,
        landing: { x: fixed(landing.x), y: fixed(landing.y) },
        declaredGateWidthInches: fixed(landing.gateWidthInches),
        measuredFreeWidthInches: fixed(model.freeWidthAt(landing.x, landing.y)),
        passesSize3: landing.gateWidthInches + GATE_TOLERANCE
          >= CLEARANCE - 0.001 });
    }
  }

  console.log(`[${slug}] failing side: ${failingSide} targets: ${
    (failing[failingSide] || []).join(", ")}`);
  console.log(`[${slug}] pocket ${pocketCells}/${totalPassable} cells @3.0in`);
  console.log(`[${slug}] chokes: ${chokes.length}`);
  for (const choke of chokes) {
    console.log(`  (${choke.x},${choke.y}) w=${choke.widthInches}in walls=${
      choke.walls.map((w) => `${w.regionId}@${w.distanceInches}`).join(" / ")}`);
  }
  console.log(`[${slug}] reachable gates: ${gates.length} (failing: ${
    gates.filter((g) => !g.passesSize3).length})`);
  for (const gate of gates) {
    console.log(`  ${gate.regionId} (${gate.landing.x},${gate.landing.y}) declared=${
      gate.declaredGateWidthInches}in measured=${gate.measuredFreeWidthInches}in ${
      gate.passesSize3 ? "PASS" : "FAIL"}`);
  }

  // Evidence render.
  const art = PNG.sync.read(readFileSync(path.join(ROOT,
    binding.art.assetPath.replace(/^\//u, ""))));
  const { width: artW, height: artH, data } = art;
  const out = Buffer.from(data);
  const inchToPx = (point) => [
    point.x * artW / binding.battlefield.widthInches,
    artH - point.y * artH / binding.battlefield.heightInches];
  for (let cell = 0; cell < grid.length; cell += 1) {
    if (!reachable[cell]) continue;
    const [px, py] = inchToPx({ x: xs[cell % width],
      y: ys[Math.floor(cell / width)] });
    const block = 3;
    for (let dy = -block; dy <= block; dy += 1) {
      for (let dx = -block; dx <= block; dx += 1) {
        const xx = Math.round(px) + dx; const yy = Math.round(py) + dy;
        if (xx < 0 || yy < 0 || xx >= artW || yy >= artH) continue;
        const idx = (yy * artW + xx) * 4;
        out[idx] = Math.round(out[idx] * 0.65 + 80 * 0.35);
        out[idx + 1] = Math.round(out[idx + 1] * 0.65 + 200 * 0.35);
        out[idx + 2] = Math.round(out[idx + 2] * 0.65 + 255 * 0.35);
      }
    }
  }
  for (const choke of chokes) {
    const [px, py] = inchToPx(choke);
    for (const [dx, dy] of [[-9, 0], [9, 0], [0, -9], [0, 9]]) {
      drawLine(out, artW, artH, px, py, px + dx, py + dy, [255, 40, 40], 2);
    }
  }
  for (const gate of gates) {
    const [px, py] = inchToPx(gate.landing);
    const colour = gate.passesSize3 ? [90, 220, 120] : [255, 150, 40];
    drawLine(out, artW, artH, px - 7, py - 7, px + 7, py + 7, colour, 2);
    drawLine(out, artW, artH, px - 7, py + 7, px + 7, py - 7, colour, 2);
  }
  for (const target of targets) {
    const [px, py] = inchToPx(target.coordinate);
    for (const [dx, dy] of [[-6, 0], [6, 0], [0, -6], [0, 6]]) {
      drawLine(out, artW, artH, px, py, px + dx, py + dy, [255, 230, 60], 2);
    }
  }
  {
    const [px, py] = inchToPx(anchor);
    drawLine(out, artW, artH, px - 8, py - 8, px + 8, py + 8, [80, 160, 255], 2);
    drawLine(out, artW, artH, px - 8, py + 8, px + 8, py - 8, [80, 160, 255], 2);
  }
  const shotPath = path.join(OUT_DIR,
    `${slug}-${failingSide}-size3plus-pocket-chokes.png`);
  const png = new PNG({ width: artW, height: artH });
  out.copy(png.data);
  writeFileSync(shotPath, PNG.sync.write(png));

  return { slug, seedId: binding.seedId, bindingHash: binding.bindingHash,
    bindingVersion: binding.version,
    hardFails, failingSide, failingTargets: failing[failingSide] || [],
    anchor, pocketCells, totalPassableCells: totalPassable,
    targetConnectivity, chokes, reachableGates: gates,
    advisoryEvaluation: topology.fairnessSignature.advisoryEvaluation,
    entryCapacityRatio: topology.fairnessSignature.entryCapacityRatio,
    perTargetComparison: topology.fairnessSignature.perTargetComparison,
    shots: { pocketChokes: path.basename(shotPath) },
    sha256: { pocketChokes: sha256(readFileSync(shotPath)) } };
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const arg = process.argv.find((value) => value.startsWith("--map="));
  const slugs = arg ? arg.slice("--map=".length).split(",") : Object.keys(MAPS);
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const report = {
    schema: "starcraft_tmg_ticket_24_r8_7_redesign_diagnosis_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    clearanceInches: CLEARANCE, gateDeclaredToleranceInches: GATE_TOLERANCE,
    maps: {} };
  for (const slug of slugs) {
    report.maps[slug] = await diagnose(slug, catalogue);
  }
  const reportPath = path.join(OUT_DIR, "diagnosis.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`report: ${path.relative(ROOT, reportPath)}`);
  console.log(`reportHash ${sha256(readFileSync(reportPath))}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
