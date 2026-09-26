#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-12 — Xel'naga Caverns SE-shoreline recession
 * revision generator (art + semantic geometry edited in sync;
 * user-authorized 2026-09-26: "若原图导致公平性/任务点不可达,可以修改原图
 * 到公平,但必须同步改美术和规则轮廓,不能隐式迁移任务点或修改官方任务
 * 规则").
 *
 * Finding (R8-12, audit + art verified): the official Skirmish CHAR PLAINS
 * red entry segment (bottom edge x 18-36in) opens onto the SE lake system —
 * the dry channel between water_west_south_system (east shore ~milli 20430)
 * and water_east_north_system (west shore ~milli 23130) is only ~2700 milli
 * (2.7in) wide at the table edge, so the official_task_geometry reachability
 * audit finds ZERO legal entry witnesses for the round_80mm and
 * rectangle_40x100mm chassis (the R8-11 documented certification policy
 * requires every current base to enter both sides). Art review of the SE
 * corner confirms the lake genuinely reaches the corner; the blue NE entry
 * admits every base (2+ witnesses each, incl. via the NE deck edge).
 *
 * Minimal recognisable revision (v3): the two water rings recede around the
 * red entry channel — water_west_south east shore to ~norm 536 (milli
 * 19296) and water_east_north west shore to ~norm 668 (milli 24048) for the
 * bottom ~norm 0-125 (milli 0-4500) — opening a >= 4.75in channel so all
 * five current chassis hold legal entry witnesses. Entry edges, mission
 * markers and mission rules are untouched (markers sit far from the carve).
 * ART — xelnaga-caverns-display-v3.png: only the vacated water pixels (old
 * ring minus new ring, both systems) are repainted to shore ground via the
 * deterministic tone-matched texture transfer of the r8-8 redesign kit.
 * v1 art and v2 binding stay on disk as immutable history. No mirror
 * surgery: the point-symmetric site (top edge x 13-15.5in) is not an
 * entry/marker zone and the traced water bodies are not point-symmetric —
 * minimal edit, documented in the ledger.
 *
 * Validation in this generator (fail-loud): ring simplicity, shrink-only,
 * holes intact, markers clear, official audit witnesses > 0 for EVERY base
 * on BOTH sides (full room-freeze-equivalent audit with ramp portals), real
 * Skirmish-500 factory boot (marker placement + policy trio), base-aware
 * topology fairness not regressed (0 asymmetric hard fails), per-variant
 * evidence renders + hashes. No Provider, no credentials.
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
import { createOfficialSkirmish500RoomInitialStateAuthorityV1 } from
  "../../packages/product-composition/official-skirmish-500-room-factory-v1.mjs";
import { createOfficialMissionDeploymentDraftDataBundleV1 } from
  "../../packages/source-data/official-mission-deployment-draft-data-bundle-v1.mjs";
import { createOfficialDeploymentGeometryDataBundleV1 } from
  "../../packages/source-data/official-deployment-geometry-data-bundle-v1.mjs";
import { completeOfficialRoomDraftV1 } from
  "../../packages/product-composition/official-standard-room-factory-v1.mjs";
import { createOfficialDeploymentGeometryBindingV1 } from
  "../../packages/rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import { buildOfficialSemanticRoomTerrainOverlayV1,
  semanticReachabilityTerrainViewV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-room-freeze-v1.mjs";
import { auditOfficialCompetitiveMapSpatialReachabilityV1 } from
  "../../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";
import { evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { renderOverlay, renderRoutesOverlay } from
  "./ticket-24-slice-254r8-render-kit-v1.mjs";
import { pip, ringSelfIntersects, fixed, repaintVacated } from
  "./ticket-24-slice-254r8-8-redesign-kit-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = repoRoot();
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-12-xelnaga-se-shoreline-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const ART_V1 = path.join(ROOT,
  "assets/client/battlefield/maps/starcraft-2/xelnaga-caverns-display-v1.png");
const ART_V3 = path.join(ROOT,
  "assets/client/battlefield/maps/starcraft-2/xelnaga-caverns-display-v3.png");
const BINDING_OUT = path.join(CONTENT_DIR,
  "xelnaga-caverns-semantic-geometry-v3.mjs");
const LEDGER_OUT = path.join(CONTENT_DIR,
  "xelnaga-caverns-se-shoreline-ledger-v1.mjs");
const requireExpo = createRequire(path.join(ROOT,
  "apps/starcraft-tmg-expo/package.json"));
const { PNG } = requireExpo("pngjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Skirmish CHAR PLAINS mission markers (official, fixed; board 36x36,
// bottom-left): numbers 1/2/5 at (6,6), (6,30), (24,18).
const MARKERS_NORM = [[6, 6], [6, 30], [24, 18]]
  .map(([x, y]) => [x / 36 * 1000, y / 36 * 1000]);

// Shoreline cuts (normalized). water_west_south east shore recedes west;
// water_east_north west shore recedes east; both only along the bottom
// ~125 norm (milli 0-4500) so the red entry channel opens to >= 4.75in.
const WEST_CUT_A = [517.5, 82.5];
const WEST_CUT_B = [557.5, 2.5];
const WEST_DETOUR = [[520, 72], [532, 60], [536, 44], [544, 20], [538, 6]];
const EAST_CUT_A = [647.5, 2.5];
const EAST_CUT_B = [662.5, 22.5];
const EAST_DETOUR = [[672, 10], [678, 15], [675, 20]];

function ringDistance(point, ring) {
  let min = Infinity;
  for (let i = 0; i < ring.length; i += 1) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[(i + 1) % ring.length];
    const dx = bx - ax; const dy = by - ay;
    const t = dx || dy ? Math.max(0, Math.min(1,
      ((point[0] - ax) * dx + (point[1] - ay) * dy) / (dx * dx + dy * dy))) : 0;
    min = Math.min(min, Math.hypot(point[0] - (ax + t * dx),
      point[1] - (ay + t * dy)));
  }
  return min;
}

// Replace the ring chain from the vertex nearest cutA to the vertex nearest
// cutB (walking in ring order) with detour. Validates: simple ring,
// shrink-only (every detour vertex inside the old water ring), holes intact.
function carveShore(rings, cutA, cutB, detour, label) {
  const outer = rings[0];
  const indexNearest = (target) => outer.reduce((best, vertex, index) => (
    Math.hypot(vertex[0] - target[0], vertex[1] - target[1])
    < Math.hypot(outer[best][0] - target[0], outer[best][1] - target[1])
      ? index : best), 0);
  const iA = indexNearest(cutA);
  const iB = indexNearest(cutB);
  const chain = [];
  for (let i = iA; ; i = (i + 1) % outer.length) {
    chain.push(i); if (i === iB) break;
    if (chain.length > outer.length) throw new Error("chain walk failed");
  }
  const newOuter = [];
  const chainSet = new Set(chain.slice(1, -1));
  for (let i = 0; i < outer.length; i += 1) {
    if (!chainSet.has(i)) newOuter.push(outer[i]);
    if (i === iA) newOuter.push(...detour);
  }
  for (const vertex of detour) {
    if (!pip(vertex[0], vertex[1], outer)) {
      throw new Error(`${label}: detour vertex ${vertex} outside old ring`);
    }
  }
  if (ringSelfIntersects(newOuter)) {
    throw new Error(`${label}: new outer ring self-intersects`);
  }
  const keptHoles = [];
  const droppedHoles = [];
  for (const hole of rings.slice(1)) {
    const insideNew = hole.every((vertex) => pip(vertex[0], vertex[1], newOuter));
    const insideOld = hole.every((vertex) => pip(vertex[0], vertex[1], outer));
    if (insideNew) keptHoles.push(hole);
    else if (insideOld) droppedHoles.push(hole);
    else throw new Error(`${label}: hole partially intersects carve`);
  }
  return { rings: [newOuter, ...keptHoles], droppedHoles, newOuter, outer };
}

function regionById(bindingRaw, regionId) {
  const region = bindingRaw.regions.find((entry) => entry.regionId === regionId);
  if (!region) throw new Error(`region missing: ${regionId}`);
  return region;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const v2Module = await import(path.join(CONTENT_DIR,
    "xelnaga-caverns-semantic-geometry-v2.mjs"));
  const v2 = v2Module.XELNAGA_CAVERNS_SEMANTIC_GEOMETRY_V2;
  const v3 = structuredClone(v2);
  v3.version = "3.0.0";

  // ── geometry surgery (both water systems at the red entry channel) ─────
  const west = regionById(v3, "water_west_south_system");
  const westResult = carveShore(west.geometry.rings, WEST_CUT_A, WEST_CUT_B,
    WEST_DETOUR, "water_west_south_system");
  west.geometry.rings = westResult.rings;
  west.reviewNote = `${west.reviewNote} | r8-12 SE-shoreline revision `
    + "(user-authorized 2026-09-26): east shore recedes to ~norm 536 along "
    + "the bottom 125 norm so the official CHAR PLAINS red entry channel "
    + "admits every current chassis (80mm / 40x100mm included); entry "
    + "edges, markers and mission rules untouched; matching art repaint in "
    + "xelnaga-caverns-display-v3.png.";
  const east = regionById(v3, "water_east_north_system");
  const eastResult = carveShore(east.geometry.rings, EAST_CUT_A, EAST_CUT_B,
    EAST_DETOUR, "water_east_north_system");
  east.geometry.rings = eastResult.rings;
  east.reviewNote = `${east.reviewNote} | r8-12 SE-shoreline revision `
    + "(user-authorized 2026-09-26): west shore recedes to ~norm 668 along "
    + "the bottom 125 norm (paired with water_west_south_system); matching "
    + "art repaint in xelnaga-caverns-display-v3.png.";

  // ── validation: markers clear, channel width, compile ──────────────────
  const markerChecks = MARKERS_NORM.map((marker, index) => {
    const onWater = pip(marker[0], marker[1], westResult.newOuter)
      || pip(marker[0], marker[1], eastResult.newOuter);
    return { number: [1, 2, 5][index], norm: marker.map((v) => fixed(v)),
      onWater };
  });
  if (markerChecks.some((entry) => entry.onWater)) {
    throw new Error(`markers on water after carve: `
      + JSON.stringify(markerChecks));
  }
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(v3);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
    binding });
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const adapter = catalogue.adapters.find((entry) => (
    entry.seedId === binding.seedId));

  // ── official audit (room-freeze-equivalent): every base enters both ────
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
    root: ROOT });
  const draftBundle = createOfficialMissionDeploymentDraftDataBundleV1({
    dataset: source.dataset });
  const draft = completeOfficialRoomDraftV1(draftBundle,
    "faction_cards:mission_hold_position__skirmish_",
    "faction_cards:a7Ax3InF4uueg3gZ308P", "Skirmish");
  const geometryBundle = createOfficialDeploymentGeometryDataBundleV1({
    dataset: source.dataset, missionDeploymentDraftDataBundle: draftBundle });
  const geometryBinding = createOfficialDeploymentGeometryBindingV1({
    deploymentGeometryDataBundle: geometryBundle,
    missionDeploymentDraftDataBundle: draftBundle,
    missionDeploymentDraftState: draft });
  const overlay = buildOfficialSemanticRoomTerrainOverlayV1({ binding,
    geometry });
  const markers = geometryBinding.markerTargets || [];
  const elevationPortals = overlay.gateIndex.map((gate) => ({
    portalId: gate.accessPointId, regionId: gate.regionId,
    groundCoordinate: gate.groundApproachPath[0],
    highCoordinate: {
      x: (gate.gateFootprint.xMin + gate.gateFootprint.xMax) / 2,
      y: (gate.gateFootprint.yMin + gate.gateFootprint.yMax) / 2 },
    widthInches: Math.min(gate.gateFootprint.xMax - gate.gateFootprint.xMin,
      gate.gateFootprint.yMax - gate.gateFootprint.yMin) }));
  const terrainView = semanticReachabilityTerrainViewV1(geometry, markers,
    Math.max(...adapter.baseProfiles.map((profile) => {
      const widthMm = Number(profile.widthMm);
      const depthMm = Number(profile.depthMm ?? profile.widthMm);
      return (profile.shape === "round" ? Math.max(widthMm, depthMm)
        : Math.hypot(widthMm, depthMm)) / 25.4;
    })));
  const quarterProbes = [["south_west", 9, 9], ["south_east", 27, 9],
    ["north_west", 9, 27], ["north_east", 27, 27]].map(([quarter, x, y]) => ({
    targetId: `mission-quarter-${quarter}`, targetKind: "mission_quarter",
    coordinate: snapSemanticMapPreviewCoordinateV1(geometry, { x, y },
      { openRadiusInches: 0 }).coordinate, accessDistanceInches: 3 }));
  const audit = auditOfficialCompetitiveMapSpatialReachabilityV1({
    seedId: binding.seedId, auditAuthority: "official_task_geometry",
    battlefield: geometryBinding.battlefield,
    terrainPieces: terrainView.pieces, elevationPortals,
    baseProfiles: adapter.baseProfiles,
    entryEdgesBySide: geometryBinding.entryEdgesByPlayer,
    missionMarkers: markers, areaTargets: quarterProbes });
  const witnesses = Object.fromEntries(audit.baseProfileAudits.map((entry) => [
    entry.baseId, Object.fromEntries(entry.sideAudits.map((side) => [
      side.sideId, side.legalEntryWitnessCount]))]));
  if (!audit.everyEntrySegmentUsable
    || !audit.everyRequiredTargetReachableByAtLeastOneCurrentBase) {
    throw new Error(`v3 official audit still failing: `
      + JSON.stringify({ witnesses,
        targets: audit.everyRequiredTargetReachableByAtLeastOneCurrentBase }));
  }

  // ── real factory boot preflight (marker placement + policy trio) ───────
  const factory = createOfficialSkirmish500RoomInitialStateAuthorityV1({
    dataset: source.dataset, snapshot: source.snapshot,
    mapConfiguration: { seedId: binding.seedId,
      semanticTerrain: { binding: v3, bindingHash: binding.bindingHash } },
    roomId: "ticket24-r8-12-xelnaga-v3-preflight" });
  const freeze = factory.state.officialCompetitiveMapRoomFreeze;
  const policy = freeze.semanticTerrainCertificate.previewCertificationPolicy;
  const placedMarkers = factory.state.officialMissionMarkerPlacement
    .missionMarkers;
  if (!placedMarkers.every((marker) => marker.placementStatus === "placed"
    && marker.impassableOverlap === false)) {
    throw new Error("v3 factory marker placement failed");
  }
  if (!policy.everyBaseEntersBothSides
    || !policy.everyRequiredTargetReachableByAtLeastOneCurrentBase
    || !policy.opposingSidesConnectedByAtLeastOneCurrentBase) {
    throw new Error(`v3 factory policy trio failed: ${JSON.stringify(policy)}`);
  }

  // ── art repaint (vacated water -> shore ground), both systems ──────────
  const art = PNG.sync.read(readFileSync(ART_V1));
  const toPxX = (nx) => nx / 1000 * art.width;
  const toPxY = (ny) => (1000 - ny) / 1000 * art.height;
  const ringPx = (ring) => ring.map(([nx, ny]) => [toPxX(nx), toPxY(ny)]);
  // Shore ground on Xel'naga Caverns art: dark rock — anything that is not
  // the brighter blue water streaks and not near-black shadow.
  const isGround = (r, g, b) => {
    const v = Math.max(r, g, b) / 255;
    return v >= 0.12 && !(b >= 95 && b - r >= 28);
  };
  const artReport = [];
  for (const [regionId, result] of [
    ["water_west_south_system", westResult],
    ["water_east_north_system", eastResult]]) {
    repaintVacated(art, regionId, ringPx(result.outer),
      ringPx(result.newOuter), { isGround, donorRadius: 280,
        fallback: [64, 70, 68], speckle: 0.04,
        minShare: 0.9, hardEdgePenalty: 1.2, hardEdgeThreshold: 160,
        textureSign: -1, donorSampleStride: 3, featherRadius: 14 },
      artReport);
  }
  const pngV3 = new PNG({ width: art.width, height: art.height });
  art.data.copy(pngV3.data);
  writeFileSync(ART_V3, PNG.sync.write(pngV3));
  const artV3Hash = sha256(readFileSync(ART_V3));

  v3.art = { ...v3.art,
    assetPath: "/assets/client/battlefield/maps/starcraft-2/xelnaga-caverns-display-v3.png",
    sha256: artV3Hash };
  v3.review = { ...v3.review,
    method: "art_reviewed_v3_se_shoreline_recession_v1",
    ambiguities: [...v3.review.ambiguities,
      "r8-12 revision (user-authorized 2026-09-26): both water systems "
      + "recede around the official CHAR PLAINS red entry channel so every "
      + "current chassis can enter; entry edges, mission markers and "
      + "mission rules untouched; art and rules geometry edited in sync; "
      + "v1 art / v2 binding stay immutable history."] };

  writeFileSync(BINDING_OUT,
    "// Ticket 24 / Slice 254-R8-12 — Xel'naga Caverns semantic geometry v3\n"
    + "// (SE-shoreline recession revision, art + rules in sync). GENERATED by\n"
    + "// scripts/support/ticket-24-slice-254r8-12-xelnaga-se-shoreline-v1.mjs\n"
    + "// from the v2 binding. Do not edit by hand; regenerate.\n"
    + "// v1 art and v2 binding stay on disk as immutable history.\n\n"
    + "export const XELNAGA_CAVERNS_SEMANTIC_GEOMETRY_V3 = Object.freeze("
    + JSON.stringify(v3, null, 2) + ");\n\n"
    + "export default XELNAGA_CAVERNS_SEMANTIC_GEOMETRY_V3;\n");

  writeFileSync(LEDGER_OUT,
    `// Ticket 24 / Slice 254-R8-12 — Xel'naga Caverns SE-shoreline ledger.
// Records edits applied to BOTH the art (xelnaga-caverns-display-v3.png) and
// the rules geometry (v3 binding), user-authorized 2026-09-26. Entry edges,
// mission marker coordinates and mission rules are untouched.

export const XELNAGA_CAVERNS_SE_SHORELINE_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_se_shoreline_ledger_v1",
  version: "1.0.0",
  seedId: "sc2_xelnaga_caverns_v1",
  supersedes: "xelnaga-caverns-semantic-geometry-v2 (immutable history)",
  authorization: "user 2026-09-26: art may be edited to fair only in sync "
    + "with rules contours; no implicit marker migration; no mission rule edits",
  finding: "official CHAR PLAINS red entry (bottom x 18-36in) opened onto a "
    + "~2700 milli dry channel between the two lake systems; the official "
    + "audit found zero legal entry witnesses for round_80mm and "
    + "rectangle_40x100mm (every-base-enters-both-sides policy leg)",
  edits: ${JSON.stringify({
    waterWestSouth: { cutA: WEST_CUT_A, cutB: WEST_CUT_B,
      detour: WEST_DETOUR,
      droppedHoleRings: westResult.droppedHoles.length },
    waterEastNorth: { cutA: EAST_CUT_A, cutB: EAST_CUT_B,
      detour: EAST_DETOUR },
    mirrorSite: "no mirror surgery: the point-symmetric site (top edge "
      + "x 13-15.5in) is not an entry/marker zone and the traced water "
      + "bodies are not point-symmetric — minimal edit",
    art: { assetV1: "xelnaga-caverns-display-v1.png",
      assetV3: "xelnaga-caverns-display-v3.png", sha256V3: artV3Hash,
      textureTransfer: artReport },
    markersUnchanged: MARKERS_NORM.map((entry) => entry.map((v) => fixed(v))),
  }, null, 2)},
  validation: ${JSON.stringify({
    entryWitnessesByBase: witnesses,
    auditCertified: audit.spatialReachabilityCertified,
    factoryPolicyTrio: [policy.everyBaseEntersBothSides,
      policy.everyRequiredTargetReachableByAtLeastOneCurrentBase,
      policy.opposingSidesConnectedByAtLeastOneCurrentBase],
    strictUniversalConnectivity:
      policy.strictUniversalConnectivityForEveryCurrentBase,
    bindingHashV3: binding.bindingHash,
    roomFreezeHashPreflight: freeze.roomFreezeHash,
  }, null, 2)},
  trainingTruth: false,
});
export default XELNAGA_CAVERNS_SE_SHORELINE_LEDGER_V1;
`);

  // ── evidence: v2/v3 topology comparison + renders ──────────────────────
  const report = { schema: "starcraft_tmg_ticket_24_r8_12_xelnaga_shoreline_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    markerChecks, entryWitnessesByBase: witnesses,
    auditCertified: audit.spatialReachabilityCertified,
    factoryPolicyTrio: policy, artEdits: artReport, artV3Sha256: artV3Hash,
    variants: {} };
  for (const [variantId, raw, artPath] of [
    ["v2-registered", v2, ART_V1],
    ["v3-se-shoreline", v3, ART_V3]]) {
    const variantBinding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
      raw);
    const variantGeometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
      binding: variantBinding });
    const snap = (centre, openRadiusInches = 0) =>
      snapSemanticMapPreviewCoordinateV1(variantGeometry, centre,
        { openRadiusInches }).coordinate;
    const anchors = Object.fromEntries(adapter.zones.filter((entry) => (
      entry.role === "deployment")).map((entry) => [entry.zoneId,
      snap(entry.centre, 1)]));
    const targets = adapter.zones.filter((entry) => (
      ["control", "contest"].includes(entry.role))).map((entry) => ({
      targetId: `topology-zone-${entry.zoneId}`,
      coordinate: snap(entry.centre), accessDistanceInches: 3 }));
    const topology = evaluateBaseAwareTopology(variantGeometry, { anchors,
      targets });
    const fair = topology.fairnessSignature;
    const impassableCells = variantGeometry.regions.filter((region) => (
      region.rulesClassification.terrainKind === "impassable"
    )).flatMap((region) => region.footprintCells);
    const cellMarkers = MARKERS_NORM.map((marker, index) => {
      const xMilli = marker[0] / 1000 * 36 * 1000;
      const yMilli = marker[1] / 1000 * 36 * 1000;
      return { number: [1, 2, 5][index],
        onImpassable: impassableCells.some((cell) => (
          xMilli >= cell.minXMilliInches && xMilli <= cell.maxXMilliInches
            && yMilli >= cell.minYMilliInches
            && yMilli <= cell.maxYMilliInches)) };
    });
    const artVariant = PNG.sync.read(readFileSync(artPath));
    const rulesPath = path.join(OUT_DIR, `xelnaga-${variantId}-rules.png`);
    const routesPath = path.join(OUT_DIR, `xelnaga-${variantId}-routes.png`);
    renderOverlay(artVariant, variantBinding.regions, "layerB", rulesPath);
    renderRoutesOverlay(artVariant, variantBinding, { targets, topology },
      routesPath);
    report.variants[variantId] = {
      bindingHash: variantBinding.bindingHash,
      semanticRulesGeometryHash: variantGeometry.semanticRulesGeometryHash,
      cellMarkers,
      hardFails: fair.asymmetricAccessHardFailures,
      symmetricAbsence: fair.symmetricAbsenceDiagnostics,
      advisoryEvaluation: fair.advisoryEvaluation,
      entryCapacityRatio: fair.entryCapacityRatio,
      perTargetComparison: fair.perTargetComparison,
      shots: { rules: path.basename(rulesPath),
        routes: path.basename(routesPath) },
      sha256: { rules: sha256(readFileSync(rulesPath)),
        routes: sha256(readFileSync(routesPath)) } };
  }
  const v3Evidence = report.variants["v3-se-shoreline"];
  if (v3Evidence.hardFails.length > 0) {
    throw new Error(`v3 fairness regressed: ${v3Evidence.hardFails.join(",")}`);
  }
  if (v3Evidence.cellMarkers.some((entry) => entry.onImpassable)) {
    throw new Error("v3 cell-level marker check failed");
  }
  writeFileSync(path.join(OUT_DIR, "evidence.json"),
    JSON.stringify(report, null, 2));
  console.log("marker checks", JSON.stringify(markerChecks));
  console.log("entry witnesses", JSON.stringify(witnesses));
  console.log("v3 bindingHash", binding.bindingHash);
  console.log("factory policy trio", policy.everyBaseEntersBothSides,
    policy.everyRequiredTargetReachableByAtLeastOneCurrentBase,
    policy.opposingSidesConnectedByAtLeastOneCurrentBase,
    "strict", policy.strictUniversalConnectivityForEveryCurrentBase);
  console.log("v3 hardFails", v3Evidence.hardFails.length,
    "advisoryOut", Object.entries(v3Evidence.advisoryEvaluation)
      .filter(([, ok]) => !ok).map(([key]) => key).join(",") || "none");
  console.log("art v3", path.relative(ROOT, ART_V3), artV3Hash.slice(0, 16));
  console.log("binding", path.relative(ROOT, BINDING_OUT));
  console.log("ledger", path.relative(ROOT, LEDGER_OUT));
  console.log("evidence", path.relative(ROOT, OUT_DIR));
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
