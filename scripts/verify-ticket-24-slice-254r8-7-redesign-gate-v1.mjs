#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-7 — Lost Temple + Frost tabletop REDESIGN gate.
 *
 * One run per redesigned map (or a comma list). Same check families as the
 * R8-4 per-map gate, against the v3 redesign bindings (art + rules edited
 * in sync, user-authorized 2026-09-25):
 *   1. contract + class separation + alignment receipt, adapter compile;
 *   2. real rules queries with negative controls (impassable / structure
 *      LoS / elevation-through-declared-ramp);
 *   3. five-base diagnostic matrix;
 *   4. base-aware topology + player-swap fairness, PLUS redesign
 *      invariants: the art-true v2 bindings keep their recorded hard fails
 *      (instrument unchanged), the v3 bindings clear them all, the binding
 *      art sha256 matches the v3 art file on disk, and the redesign ledger
 *      parses;
 *   5. overlay/route renders + desktop 1500x1050 / 390x844 review viewer
 *      screenshots with zero browser errors.
 *
 * Preview evidence only: this is NOT Room/Rules/Agent same-version wiring
 * (Codex owns integration). No Provider calls, no credentials, no Room
 * mutation, no runtime pixel inference.
 *
 * Usage: node scripts/verify-ticket-24-slice-254r8-7-redesign-gate-v1.mjs --map lost-temple[,frost]
 */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import {
  auditSemanticGeometryClassSeparationV1,
  createOfficialCompetitiveMapSemanticGeometryBindingV1,
  createSemanticGeometryAlignmentReceiptV1,
  verifyOfficialCompetitiveMapSemanticGeometryBindingV1,
} from "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import {
  compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  evaluateSemanticMapLineOfSightV1,
  evaluateSemanticMapMovementLegalityV1,
  querySemanticMapTerrainEffectV1,
  snapSemanticMapPreviewCoordinateV1,
} from "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { auditOfficialCompetitiveMapSpatialReachabilityV1 } from
  "../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";
import { evaluateBaseAwareTopology } from
  "./support/ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { renderOverlay, renderRoutesOverlay, viewerHtml } from
  "./support/ticket-24-slice-254r8-render-kit-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_ROOT = path.join(ROOT, "build/ticket-24-slice-254r8-7-redesign-gate-v1");
const MAPS = {
  "lost-temple": {
    dir: "content/competitive-map-semantic-geometry/r8-poc",
    v2: "lost-temple-semantic-geometry-v2.mjs",
    v3: "lost-temple-semantic-geometry-v3.mjs",
    constV2: "LOST_TEMPLE_SEMANTIC_GEOMETRY_V2",
    constV3: "LOST_TEMPLE_SEMANTIC_GEOMETRY_V3",
    ledger: "lost-temple-tabletop-redesign-ledger-v1.mjs",
    ledgerConst: "LOST_TEMPLE_TABLETOP_REDESIGN_LEDGER_V1",
    v2HardFails: ["topology-zone-centre:ground_size3plus"],
  },
  frost: {
    dir: "content/competitive-map-semantic-geometry/r8-maps",
    v2: "frost-semantic-geometry-v2.mjs",
    v3: "frost-semantic-geometry-v3.mjs",
    constV2: "FROST_SEMANTIC_GEOMETRY_V2",
    constV3: "FROST_SEMANTIC_GEOMETRY_V3",
    ledger: "frost-tabletop-redesign-ledger-v1.mjs",
    ledgerConst: "FROST_TABLETOP_REDESIGN_LEDGER_V1",
    v2HardFails: ["topology-zone-centre:ground_size3plus",
      "topology-zone-tower_n:ground_size3plus",
      "topology-zone-tower_s:ground_size3plus"],
  },
  "cloud-kingdom": {
    dir: "content/competitive-map-semantic-geometry/r8-maps",
    v2: "cloud-kingdom-semantic-geometry-v2.mjs",
    v3: "cloud-kingdom-semantic-geometry-v3.mjs",
    constV2: "CLOUD_KINGDOM_SEMANTIC_GEOMETRY_V2",
    constV3: "CLOUD_KINGDOM_SEMANTIC_GEOMETRY_V3",
    ledger: "cloud-kingdom-tabletop-redesign-ledger-v1.mjs",
    ledgerConst: "CLOUD_KINGDOM_TABLETOP_REDESIGN_LEDGER_V1",
    v2HardFails: ["topology-zone-centre:ground_size3plus",
      "topology-zone-direct_choke:ground_size3plus"],
  },
  destination: {
    dir: "content/competitive-map-semantic-geometry/r8-maps",
    v2: "destination-semantic-geometry-v2.mjs",
    v3: "destination-semantic-geometry-v3.mjs",
    constV2: "DESTINATION_SEMANTIC_GEOMETRY_V2",
    constV3: "DESTINATION_SEMANTIC_GEOMETRY_V3",
    ledger: "destination-tabletop-redesign-ledger-v1.mjs",
    ledgerConst: "DESTINATION_TABLETOP_REDESIGN_LEDGER_V1",
    v2HardFails: ["topology-zone-centre:ground_size3plus",
      "topology-zone-west_bridges:ground_size3plus",
      "topology-zone-east_bridges:ground_size3plus"],
  },
  "fighting-spirit": {
    dir: "content/competitive-map-semantic-geometry/r8-maps",
    v2: "fighting-spirit-semantic-geometry-v2.mjs",
    v3: "fighting-spirit-semantic-geometry-v3.mjs",
    constV2: "FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V2",
    constV3: "FIGHTING_SPIRIT_SEMANTIC_GEOMETRY_V3",
    ledger: "fighting-spirit-tabletop-redesign-ledger-v1.mjs",
    ledgerConst: "FIGHTING_SPIRIT_TABLETOP_REDESIGN_LEDGER_V1",
    v2HardFails: ["topology-zone-centre:ground_size3plus"],
  },
  ohana: {
    dir: "content/competitive-map-semantic-geometry/r8-maps",
    v2: "ohana-semantic-geometry-v2.mjs",
    v3: "ohana-semantic-geometry-v3.mjs",
    constV2: "OHANA_SEMANTIC_GEOMETRY_V2",
    constV3: "OHANA_SEMANTIC_GEOMETRY_V3",
    ledger: "ohana-tabletop-redesign-ledger-v1.mjs",
    ledgerConst: "OHANA_TABLETOP_REDESIGN_LEDGER_V1",
    v2HardFails: ["topology-zone-centre:ground_size3plus",
      "topology-zone-tower_w:ground_size3plus"],
  },
};
const requireExpo = createRequire(path.join(ROOT, "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const BASE_PROFILES = [
  { baseId: "round_32mm", shape: "round", widthMm: 32, depthMm: 32 },
  { baseId: "round_40mm", shape: "round", widthMm: 40, depthMm: 40 },
  { baseId: "round_50mm", shape: "round", widthMm: 50, depthMm: 50 },
  { baseId: "round_80mm", shape: "round", widthMm: 80, depthMm: 80 },
  { baseId: "rectangle_40x100mm", shape: "rectangle", widthMm: 40, depthMm: 100 },
];

function resolveChromiumExecutable() {
  const cacheRoot = path.join(os.homedir(), "Library/Caches/ms-playwright");
  const candidates = [];
  if (existsSync(cacheRoot)) {
    for (const entry of readdirSync(cacheRoot, { withFileTypes: true })) {
      if (!entry.name.startsWith("chromium_headless_shell-")) continue;
      const base = path.join(cacheRoot, entry.name);
      for (const sub of readdirSync(base, { withFileTypes: true })) {
        const candidate = path.join(base, sub.name, "chrome-headless-shell");
        if (existsSync(candidate)) candidates.push(candidate);
      }
    }
  }
  candidates.sort().reverse();
  if (candidates.length) return candidates[0];
  const systemChrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  return existsSync(systemChrome) ? systemChrome : null;
}

function cellsBlockedForStanding(geometry) {
  return geometry.regions.filter((region) => (
    region.rulesClassification.terrainKind === "impassable"
      || region.rulesClassification.standableHorizontalSurface))
    .flatMap((region) => region.footprintCells);
}
function isOpenGround(geometry, x, y) {
  const mx = Math.round(x * 1000); const my = Math.round(y * 1000);
  return !cellsBlockedForStanding(geometry).some((cell) => (
    mx >= cell.minXMilliInches && mx <= cell.maxXMilliInches
      && my >= cell.minYMilliInches && my <= cell.maxYMilliInches));
}
function openGroundNear(geometry, x, y) {
  for (let step = 0; step < 40; step += 1) {
    for (const [dx, dy] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5],
      [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]]) {
      const cx = x + dx * step; const cy = y + dy * step;
      if (cx >= 0.5 && cy >= 0.5
        && cx <= geometry.battlefield.widthInches - 0.5
        && cy <= geometry.battlefield.heightInches - 0.5
        && isOpenGround(geometry, cx, cy)) {
        return { x: Number(cx.toFixed(3)), y: Number(cy.toFixed(3)) };
      }
    }
  }
  throw new Error(`no open ground near ${x},${y}`);
}
function regionCellCenterInches(geometry, regionId) {
  const region = geometry.regions.find((entry) => entry.regionId === regionId);
  if (!region) throw new Error(`region missing: ${regionId}`);
  const cell = region.footprintCells[0];
  return { x: (cell.minXMilliInches + cell.maxXMilliInches) / 2000,
    y: (cell.minYMilliInches + cell.maxYMilliInches) / 2000 };
}

function rulesEvidence(geometry) {
  const evidence = [];
  const impassable = geometry.regions.find((region) => (
    region.rulesClassification.terrainKind === "impassable"));
  if (impassable) {
    const inside = regionCellCenterInches(geometry, impassable.regionId);
    const outside = openGroundNear(geometry, inside.x, inside.y);
    const effect = querySemanticMapTerrainEffectV1(geometry, inside);
    const blocked = evaluateSemanticMapMovementLegalityV1(geometry,
      { path: [outside, inside] });
    const controlDirections = [[3, 0], [-3, 0], [0, 3], [0, -3],
      [2.2, 2.2], [-2.2, 2.2], [2.2, -2.2], [-2.2, -2.2]];
    let legalControl = null;
    for (const [dx, dy] of controlDirections) {
      const result = evaluateSemanticMapMovementLegalityV1(geometry,
        { path: [outside, openGroundNear(geometry, outside.x + dx, outside.y + dy)] });
      if (result.legal) { legalControl = result; break; }
    }
    assert.equal(effect.movementBlocked, true, "impassable blocks at point");
    assert.equal(blocked.legal, false, "path into impassable illegal");
    assert.ok(blocked.violations.some((v) => v.regionId === impassable.regionId),
      "blocked path violations name the impassable region");
    assert.ok(legalControl, "at least one nearby path legal (negative control)");
    evidence.push({ kind: "movement_blocked_by_impassable",
      regionId: impassable.regionId, semanticClass: impassable.semanticClass,
      violations: blocked.violations.map((v) => v.code),
      negativeControlLegal: true });
  }
  const structure = geometry.regions.find((region) => (
    region.semanticClass === "impassable_structure"));
  if (structure) {
    const centre = regionCellCenterInches(geometry, structure.regionId);
    let los = null;
    for (const [dx, dy] of [[-2.5, 0], [2.5, 0], [0, -2.5], [0, 2.5]]) {
      const a = openGroundNear(geometry, centre.x + dx, centre.y + dy);
      const b = openGroundNear(geometry, centre.x - dx, centre.y - dy);
      const candidate = evaluateSemanticMapLineOfSightV1(geometry,
        { attacker: a, target: b });
      if (candidate.blockingRegionIds.includes(structure.regionId)) {
        los = { ...candidate, a, b };
        break;
      }
    }
    assert.ok(los, "structure blocks at least one LoS probe");
    assert.equal(los.visible, false, "structure blocks LoS");
    let controlVisible = false;
    for (const [dx, dy] of [[0, 3], [0, -3], [3, 0], [-3, 0]]) {
      const control = evaluateSemanticMapLineOfSightV1(geometry, {
        attacker: los.a,
        target: openGroundNear(geometry, los.a.x + dx, los.a.y + dy) });
      if (control.visible) { controlVisible = true; break; }
    }
    assert.ok(controlVisible, "LoS negative control visible in some direction");
    evidence.push({ kind: "structure_blocks_los",
      regionId: structure.regionId, blockingRegionIds: los.blockingRegionIds });
  }
  const standable = geometry.regions.find((region) => (
    region.semanticClass === "standable_high_ground"));
  if (standable) {
    let direct = null;
    const cells = standable.footprintCells.filter((_, index) => (
      index % Math.max(1, Math.floor(standable.footprintCells.length / 4)) === 0));
    outer: for (const cell of cells) {
      const top = { x: (cell.minXMilliInches + cell.maxXMilliInches) / 2000,
        y: (cell.minYMilliInches + cell.maxYMilliInches) / 2000 };
      for (const [dx, dy] of [[0, -6], [0, 6], [-6, 0], [6, 0],
        [-4, -4], [4, -4], [-4, 4], [4, 4]]) {
        const below = openGroundNear(geometry, top.x + dx, top.y + dy);
        const candidate = evaluateSemanticMapMovementLegalityV1(geometry,
          { path: [below, top] });
        if (candidate.violations.some((v) => (
          v.code === "elevation_crossing_outside_declared_access_point"))) {
          direct = candidate;
          break outer;
        }
      }
    }
    assert.ok(direct, "direct cliff crossing carries the elevation violation code");
    assert.equal(direct.legal, false, "direct cliff crossing illegal");
    const top = regionCellCenterInches(geometry, standable.regionId);
    const access = (standable.accessPoints || [])[0];
    assert.ok(access, "declared ramp present");
    const approach = access.groundApproachPath[0];
    const rampPoint = { x: (access.footprint.minXMilliInches
        + access.footprint.maxXMilliInches) / 2000,
      y: (access.footprint.minYMilliInches
        + access.footprint.maxYMilliInches) / 2000 };
    let through = evaluateSemanticMapMovementLegalityV1(geometry,
      { path: [{ x: approach.x, y: approach.y }, rampPoint, top] });
    if (!through.legal && through.violations.some((v) => (
      v.code === "elevation_crossing_outside_declared_access_point"
        && v.regionId !== standable.regionId))) {
      const nearest = standable.footprintCells.reduce((best, cell) => {
        const centre = { x: (cell.minXMilliInches + cell.maxXMilliInches) / 2000,
          y: (cell.minYMilliInches + cell.maxYMilliInches) / 2000 };
        const d = Math.hypot(centre.x - rampPoint.x, centre.y - rampPoint.y);
        return !best || d < best.d ? { centre, d } : best;
      }, null);
      through = evaluateSemanticMapMovementLegalityV1(geometry,
        { path: [{ x: approach.x, y: approach.y }, rampPoint, nearest.centre] });
    }
    assert.equal(through.legal, true, "declared ramp legal");
    evidence.push({ kind: "elevation_crossing_requires_declared_ramp",
      regionId: standable.regionId, throughRampLegal: through.legal });
  }
  return evidence;
}

async function evaluateVariant(raw, adapter) {
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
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
  return { binding, geometry, anchors, targets, topology };
}

async function gateMap(slug, adapter, browser, origin, report) {
  const spec = MAPS[slug];
  const checks = report.maps[slug].checks;
  const check = (id, detail) => {
    checks.push({ id, passed: true, ...(detail !== undefined ? { detail } : {}) });
    console.log(`ok [${slug}] ${id}`);
  };
  const v3Module = await import(path.join(ROOT, spec.dir, spec.v3));
  const raw = v3Module[spec.constV3];
  assert.ok(raw, `content module export ${spec.constV3}`);
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
  assert.equal(verifyOfficialCompetitiveMapSemanticGeometryBindingV1(binding), true);
  const separation = auditSemanticGeometryClassSeparationV1(binding);
  assert.equal(separation.overlapFree, true, separation.violations.join(","));
  const receipt = createSemanticGeometryAlignmentReceiptV1(binding);
  assert.ok(receipt.demonstratesNormalizedPixelInchMapping);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
  check("contract-separation-compile", { regions: binding.regions.length,
    cells: geometry.totals.cellRects, samples: receipt.sampleCount });

  const evidence = rulesEvidence(geometry);
  check("rules-queries", { evidence: evidence.map((e) => e.kind) });

  const { anchors, targets: areaTargets, topology } = await evaluateVariant(
    raw, adapter);
  const blockerRows = geometry.regions.flatMap((region) => {
    const classification = region.rulesClassification;
    return region.footprintCells.map((cell, index) => ({
      terrainPieceId: `${region.regionId}:cell-${index + 1}`,
      size: classification.size,
      terrainKind: classification.terrainKind,
      footprint: { xMin: cell.minXMilliInches / 1000,
        xMax: cell.maxXMilliInches / 1000,
        yMin: cell.minYMilliInches / 1000,
        yMax: cell.maxYMilliInches / 1000 },
      standableHorizontalSurface: classification.standableHorizontalSurface,
      accessPoints: (region.accessPoints || []).map((ap) => ({
        accessPointId: ap.accessPointId, role: ap.role,
        footprint: { xMin: ap.footprint.minXMilliInches / 1000,
          xMax: ap.footprint.maxXMilliInches / 1000,
          yMin: ap.footprint.minYMilliInches / 1000,
          yMax: ap.footprint.maxYMilliInches / 1000 },
        connects: [...ap.connects],
        groundApproachPath: ap.groundApproachPath.map((p) => ({ x: p.x, y: p.y })),
      })),
    }));
  });
  const audit = auditOfficialCompetitiveMapSpatialReachabilityV1({
    seedId: binding.seedId, auditAuthority: "map_topology_preview",
    battlefield: { ...binding.battlefield }, terrainPieces: blockerRows,
    baseProfiles: BASE_PROFILES, entryAnchorsBySide: anchors,
    areaTargets });
  const chassisMatrix = audit.baseProfileAudits.map((entry) => ({
    baseId: entry.baseId,
    allSidesCanEnter: entry.allSidesCanEnter,
    opposingSidesConnected: entry.opposingSidesConnected,
    allRequiredTargetsReachable: entry.allRequiredTargetsReachable }));
  check("five-base-diagnostics", { chassisMatrix });

  // Redesign invariants: v2 keeps its recorded hard fails (the instrument
  // is unchanged), v3 clears every hard fail, the art hash matches the file
  // on disk, and the ledger parses with the recorded schema.
  const v2Module = await import(path.join(ROOT, spec.dir, spec.v2));
  const v2 = await evaluateVariant(v2Module[spec.constV2], adapter);
  assert.deepEqual(
    v2.topology.fairnessSignature.asymmetricAccessHardFailures,
    spec.v2HardFails, "art-true v2 hard fails unchanged (instrument stable)");
  assert.deepEqual(
    topology.fairnessSignature.asymmetricAccessHardFailures, [],
    "v3 redesign clears every asymmetric-access hard fail");
  const artBytes = await readFile(path.join(ROOT,
    binding.art.assetPath.replace(/^\//, "")));
  assert.equal(sha256(artBytes), raw.art.sha256,
    "v3 binding art sha256 matches the art file on disk");
  const ledgerModule = await import(path.join(ROOT, spec.dir, spec.ledger));
  const ledger = ledgerModule[spec.ledgerConst];
  assert.equal(ledger?.schema, "starcraft_tmg_tabletop_redesign_ledger_v1");
  assert.equal(ledger?.trainingTruth, false);
  check("base-aware-topology-fairness", {
    hardFails: topology.fairnessSignature.asymmetricAccessHardFailures,
    symmetricAbsence: topology.fairnessSignature.symmetricAbsenceDiagnostics,
    v2HardFails: spec.v2HardFails,
    advisoryEvaluation: topology.fairnessSignature.advisoryEvaluation,
    entryCapacityRatio: topology.fairnessSignature.entryCapacityRatio });

  // renders + browser screenshots
  const dir = path.join(OUT_ROOT, slug);
  await mkdir(dir, { recursive: true });
  const art = PNG.sync.read(artBytes);
  renderOverlay(art, binding.regions, "layerB",
    path.join(dir, "overlay-layer-b-rules.png"));
  renderRoutesOverlay(art, binding,
    { targets: areaTargets, topology },
    path.join(dir, "overlay-routes-base-aware.png"));
  await writeFile(path.join(dir, "review-viewer.html"),
    viewerHtml(slug, binding, artBytes.toString("base64")));
  const artifacts = {};
  for (const name of ["overlay-layer-b-rules.png",
    "overlay-routes-base-aware.png"]) {
    artifacts[name] = sha256(await readFile(path.join(dir, name)));
  }

  const shots = [];
  for (const viewport of [
    { id: "desktop", width: 1500, height: 1050, touch: false },
    { id: "narrow-390", width: 390, height: 844, touch: true },
  ]) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      hasTouch: viewport.touch, reducedMotion: "reduce" });
    const page = await context.newPage();
    page.on("pageerror", (error) => report.browserErrors.push(String(error)));
    page.on("console", (message) => {
      if (message.type() === "error") report.browserErrors.push(message.text());
    });
    await page.goto(`${origin}/${slug}/review-viewer.html`);
    await page.locator('[data-testid="board"] image').waitFor();
    const rows = await page.locator('[data-testid^="row-"]').count();
    assert.equal(rows, binding.regions.length, "one row per region");
    if (viewport.id === "narrow-390") {
      const overflow = await page.evaluate(() => (
        document.documentElement.scrollWidth
          - document.documentElement.clientWidth));
      assert.ok(overflow <= 0, `390px overflow ${overflow}`);
    }
    const file = path.join(dir, `screenshot-${viewport.id}-rules-on.png`);
    await page.screenshot({ path: file });
    shots.push({ name: path.basename(file),
      sha256: sha256(await readFile(file)) });
    await page.locator('[data-testid="toggle-off"]').click();
    const fileOff = path.join(dir, `screenshot-${viewport.id}-overlay-off.png`);
    await page.screenshot({ path: fileOff });
    shots.push({ name: path.basename(fileOff),
      sha256: sha256(await readFile(fileOff)) });
    await context.close();
  }
  check("browser-screenshots", { shots: shots.map((s) => s.name) });

  Object.assign(report.maps[slug], {
    seedId: binding.seedId, bindingHash: binding.bindingHash,
    regionCount: binding.regions.length,
    rulesEvidence: evidence, chassisMatrix,
    topologyFairness: topology.fairnessSignature,
    artifacts, screenshots: shots });
}

async function main() {
  const args = process.argv.slice(2);
  const slugs = (args[args.indexOf("--map") + 1] || "").split(",").filter(Boolean);
  if (slugs.length === 0) throw new Error("--map <slug[,slug2,...]> required");
  for (const slug of slugs) {
    if (!MAPS[slug]) throw new Error(`unknown redesign map: ${slug}`);
  }
  const adapterCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();

  const report = { schema: "starcraft_tmg_ticket_24_r8_7_redesign_gate_report_v1",
    version: "1.0.0", maps: {}, browserErrors: [], providerCalls: 0,
    trainingTruth: false };
  await mkdir(OUT_ROOT, { recursive: true });
  const reportPath = path.join(OUT_ROOT, "r8-7-gate-report.json");
  if (existsSync(reportPath)) {
    try {
      const prior = JSON.parse(await readFile(reportPath, "utf8"));
      if (prior && prior.maps) Object.assign(report.maps, prior.maps);
    } catch { /* corrupt prior report: start fresh */ }
  }

  const server = http.createServer(async (request, response) => {
    const urlPath = decodeURIComponent((request.url || "/").split("?")[0]);
    const relative = urlPath.replace(/^\/+/, "");
    const file = path.join(OUT_ROOT, relative);
    if (!file.startsWith(OUT_ROOT) || !existsSync(file)) {
      response.writeHead(404); response.end("not found"); return;
    }
    response.writeHead(200, { "content-type":
      file.endsWith(".html") ? "text/html; charset=utf-8" : "image/png" });
    response.end(await readFile(file));
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;

  const { chromium } = requireExpo("playwright");
  const executablePath = resolveChromiumExecutable();
  const browser = await chromium.launch({ headless: true,
    ...(executablePath ? { executablePath } : {}) });
  try {
    for (const slug of slugs) {
      report.maps[slug] = { checks: [] };
      const adapter = adapterCatalogue.adapters.find((entry) => (
        entry.seedId === `sc1_${slug.replace(/-/g, "_")}_v1`
          || entry.seedId.includes(slug.replace(/-/g, "_"))));
      if (!adapter) throw new Error(`no tabletop adapter for ${slug}`);
      await gateMap(slug, adapter, browser, origin, report);
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(report.browserErrors, [],
    report.browserErrors.join(" | "));
  const checkCount = Object.values(report.maps).reduce((sum, entry) => (
    sum + entry.checks.length), 0);
  report.checkCount = checkCount;
  report.reportHash = createHash("sha256")
    .update(JSON.stringify({ ...report, reportHash: undefined })).digest("hex");
  await writeFile(reportPath, JSON.stringify(report, null, 2));
  console.log(`PASS ${checkCount} checks for ${slugs.length} map(s), `
    + `0 browser errors`);
  console.log(`report: ${path.relative(ROOT, reportPath)}`);
  console.log(`reportHash ${report.reportHash}`);
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
