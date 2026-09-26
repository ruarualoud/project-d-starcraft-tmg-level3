#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R8-12 — Destination ramp_mesa_sw relocation revision
 * generator (rules geometry aligned to the art-visible rim break; no art
 * pixel change; user-authorized 2026-09-26: art and rules contours must
 * agree, classic-map recognisability preserved).
 *
 * Finding (R8-12, pixel-verified on destination-display-v3.png): the v2/v3
 * measured ramp_mesa_sw connector (norm [199,114]->[248.5,90.5]) crosses the
 * SW mesa's EAST rim and descends into the traced chasm_south_west_2 void.
 * Full-resolution art review shows continuous rim rocks at the drawn
 * location — no physical ramp — and every straight approach from open ground
 * crosses impassable cells, so the certified compiler fails closed
 * (SEMANTIC_RULES_RAMP_APPROACH_BLOCKED). The region's own art evidence says
 * "rim break on the north face": at the mesa's north-east rim corner the art
 * shows the metal walkway arm descending from the north platform onto open
 * ground (verified: no blocking cells north of the mesa at milli
 * x 4000-13000, y 9500-15000).
 *
 * Minimal recognisable revision (v4): the ramp connector is redrawn onto the
 * mesa's north-east corner — high end inside the mesa's NE-most cell at norm
 * (163,201) = milli (5868,7236), ground end at norm (205,250) = milli
 * (7380,9000) on the open low ground beside the art-visible metal walkway
 * arm (milli ~(7750-8900, 9000-11900)). The whole corridor is verified free
 * of blocking cells (milli x 5800-9800, y 6800-12800). Art pixels are
 * UNCHANGED: the low ground and walkway arm are already art-visible; the old
 * connector was a rules-only measurement artefact. v2 (art-true) and v3 stay
 * on disk as immutable history.
 *
 * Validation in this generator (fail-loud): connector endpoints inside
 * mesa / on open ground, compiled ramp approach clear of impassable cells
 * (the certified adapter's own segment check), real Skirmish-500 factory
 * boot through the semantic route (official marker placement + policy trio),
 * base-aware topology fairness not regressed (0 asymmetric hard fails),
 * bindingHash recorded. No Provider, no credentials.
 */

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  snapSemanticMapPreviewCoordinateV1 } from
  "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { createOfficialSkirmish500RoomInitialStateAuthorityV1 } from
  "../../packages/product-composition/official-skirmish-500-room-factory-v1.mjs";
import { evaluateBaseAwareTopology } from
  "./ticket-24-slice-254r8-2-base-topology-v1.mjs";
import { repoRoot } from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = repoRoot();
const OUT_DIR = path.join(ROOT,
  "build/ticket-24-slice-254r8-12-destination-ramp-relocation-v1");
const CONTENT_DIR = path.join(ROOT,
  "content/competitive-map-semantic-geometry/r8-maps");
const BINDING_OUT = path.join(CONTENT_DIR,
  "destination-semantic-geometry-v4.mjs");
const LEDGER_OUT = path.join(CONTENT_DIR,
  "destination-ramp-relocation-ledger-v1.mjs");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

const OLD_PATH = [[199, 114], [248.5, 90.5]];
const NEW_PATH = [[163, 201], [205, 250]];
const NORM_TO_MILLI = 36; // 36in board, normalized 0-1000 -> 0-36000 milli

function regionById(bindingRaw, regionId) {
  const region = bindingRaw.regions.find((entry) => entry.regionId === regionId);
  if (!region) throw new Error(`region missing: ${regionId}`);
  return region;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const v3Module = await import(path.join(CONTENT_DIR,
    "destination-semantic-geometry-v3.mjs"));
  const v3 = v3Module.DESTINATION_SEMANTIC_GEOMETRY_V3;
  const v4 = structuredClone(v3);
  v4.version = "4.0.0";

  const ramp = regionById(v4, "ramp_mesa_sw");
  if (JSON.stringify(ramp.geometry.path) !== JSON.stringify(OLD_PATH)) {
    throw new Error(`v3 ramp path drifted: ${JSON.stringify(ramp.geometry.path)}`);
  }
  ramp.geometry = { ...ramp.geometry, path: NEW_PATH.map((entry) => [...entry]) };
  ramp.artEvidence = "rim break at the north-east corner: the mesa descends "
    + "to open low ground beside the art-visible metal walkway arm "
    + "(milli ~(7750-8900, 9000-11900)); v2/v3 drew the connector across "
    + "the east rim into chasm_south_west_2 where the art shows continuous "
    + "rim rocks — a measurement placement error";
  ramp.reviewNote = `${ramp.reviewNote} | r8-12 relocation revision `
    + "(user-authorized 2026-09-26): connector redrawn to the north-east "
    + "corner (high end milli (5868,7236) inside the mesa's NE-most cell, "
    + "ground end milli (7380,9000) on open low ground beside the "
    + "art-visible walkway arm); the v2/v3 east-rim drawing descended into "
    + "the traced void and failed the certified ramp-approach audit; art "
    + "pixels unchanged (low ground and walkway arm already art-visible).";

  v4.review = { ...v4.review,
    method: "art_reviewed_v4_ramp_mesa_sw_relocation_v1",
    ambiguities: [...v4.review.ambiguities,
      "r8-12 revision (user-authorized 2026-09-26): ramp_mesa_sw connector "
      + "relocated from the art-false east-rim drawing (descending into the "
      + "traced void) to the mesa's north-east corner, descending to open "
      + "low ground beside the art-visible metal walkway arm; art pixels "
      + "unchanged; v2/v3 stay immutable history."] };

  // Endpoint assertions against the compiled geometry (fail-loud). The
  // binding is computed AFTER the review-block update so the recorded
  // bindingHash binds the exact written artifact.
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(v4);
  const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
    binding });
  const mesa = geometry.regions.find((entry) => (
    entry.regionId === "mesa_southwest"));
  const inCell = (xMilli, yMilli, cells) => cells.some((cell) => (
    xMilli >= cell.minXMilliInches && xMilli <= cell.maxXMilliInches
      && yMilli >= cell.minYMilliInches && yMilli <= cell.maxYMilliInches));
  const [highNorm, groundNorm] = NEW_PATH;
  const highMilli = [highNorm[0] * NORM_TO_MILLI, highNorm[1] * NORM_TO_MILLI];
  const groundMilli = [groundNorm[0] * NORM_TO_MILLI,
    groundNorm[1] * NORM_TO_MILLI];
  if (!inCell(highMilli[0], highMilli[1], mesa.footprintCells)) {
    throw new Error(`ramp high end not inside mesa: ${highMilli}`);
  }
  const blockingCells = geometry.regions.filter((entry) => (
    entry.rulesClassification.terrainKind === "impassable"
      || entry.rulesClassification.standableHorizontalSurface))
    .flatMap((entry) => entry.footprintCells);
  if (inCell(groundMilli[0], groundMilli[1], blockingCells)) {
    throw new Error(`ramp ground end not on open ground: ${groundMilli}`);
  }

  // Ramp-approach certification (same segment check the certified adapter
  // applies in certifyOfficialCompetitiveMapSemanticTerrainV1): the compiled
  // access point's straight approach must cross no impassable cell.
  const catalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1({});
  const adapter = catalogue.adapters.find((entry) => (
    entry.seedId === binding.seedId));
  const impassableCells = geometry.regions.filter((entry) => (
    entry.rulesClassification.terrainKind === "impassable"))
    .flatMap((entry) => entry.footprintCells);
  const segRect = (a, b, cell) => {
    const inside = (x, y) => x >= cell.minXMilliInches
      && x <= cell.maxXMilliInches && y >= cell.minYMilliInches
      && y <= cell.maxYMilliInches;
    if (inside(a.xMilliInches, a.yMilliInches)
      || inside(b.xMilliInches, b.yMilliInches)) return true;
    const p = { x: a.xMilliInches, y: a.yMilliInches };
    const q = { x: b.xMilliInches, y: b.yMilliInches };
    const cross = (o, u, v) => (u.x - o.x) * (v.y - o.y)
      - (u.y - o.y) * (v.x - o.x);
    return [[{ x: cell.minXMilliInches, y: cell.minYMilliInches },
      { x: cell.maxXMilliInches, y: cell.minYMilliInches }],
      [{ x: cell.maxXMilliInches, y: cell.minYMilliInches },
        { x: cell.maxXMilliInches, y: cell.maxYMilliInches }],
      [{ x: cell.maxXMilliInches, y: cell.maxYMilliInches },
        { x: cell.minXMilliInches, y: cell.maxYMilliInches }],
      [{ x: cell.minXMilliInches, y: cell.maxYMilliInches },
        { x: cell.minXMilliInches, y: cell.minYMilliInches }]]
      .some(([e1, e2]) => {
        const d1 = cross(e1, e2, p); const d2 = cross(e1, e2, q);
        const d3 = cross(p, q, e1); const d4 = cross(p, q, e2);
        return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0))
          && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
      });
  };
  const swAccessPoint = (mesa.accessPoints || []).find((entry) => (
    entry.accessPointId === "semantic:ramp_mesa_sw"));
  if (!swAccessPoint) {
    throw new Error("mesa_southwest access point missing after relocation");
  }
  const [approachOutside, approachInside] = swAccessPoint.groundApproachPathMilli;
  const approachCrossed = impassableCells.filter((cell) => segRect(
    approachOutside, approachInside, cell));
  if (approachCrossed.length > 0) {
    throw new Error(`relocated ramp approach still crosses impassable cells: `
      + `${approachCrossed.length}`);
  }

  // Acceptance-path validation: the real Skirmish-500 factory boot through
  // the semantic route (official_task_geometry audit with ramp portals,
  // seam-packed ledger, fail-closed marker placement). The preview-mode
  // certify trio is NOT the acceptance bar: destination's derived preview
  // anchor sits in an art-true isolated SW pocket (pre-existing on v2/v3,
  // unchanged by this revision); the official CHAR PLAINS entry edges audit
  // the real deployment geometry.
  const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
    root: ROOT });
  const factory = createOfficialSkirmish500RoomInitialStateAuthorityV1({
    dataset: source.dataset, snapshot: source.snapshot,
    mapConfiguration: { seedId: binding.seedId,
      semanticTerrain: { binding: v4, bindingHash: binding.bindingHash } },
    roomId: "ticket24-r8-12-destination-v4-preflight" });
  const freeze = factory.state.officialCompetitiveMapRoomFreeze;
  const policy = freeze.semanticTerrainCertificate.previewCertificationPolicy;
  const markers = factory.state.officialMissionMarkerPlacement.missionMarkers;
  if (!markers.every((marker) => marker.placementStatus === "placed"
    && marker.impassableOverlap === false)) {
    throw new Error(`v4 marker placement failed: `
      + JSON.stringify(markers.map((marker) => [marker.number,
        marker.placementStatus, marker.impassableOverlap])));
  }
  if (!policy.everyBaseEntersBothSides
    || !policy.everyRequiredTargetReachableByAtLeastOneCurrentBase
    || !policy.opposingSidesConnectedByAtLeastOneCurrentBase) {
    throw new Error(`v4 official audit policy trio failed: `
      + JSON.stringify(policy));
  }

  // Fairness must not regress (0 asymmetric hard fails, same as v3).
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
  const fair = topology.fairnessSignature;
  if (fair.asymmetricAccessHardFailures.length > 0) {
    throw new Error(`v4 fairness regressed: `
      + fair.asymmetricAccessHardFailures.join(","));
  }

  writeFileSync(BINDING_OUT,
    "// Ticket 24 / Slice 254-R8-12 — Destination semantic geometry v4\n"
    + "// (ramp_mesa_sw relocation revision: rules aligned to the art-visible\n"
    + "// north-face rim break; art pixels unchanged). GENERATED by\n"
    + "// scripts/support/ticket-24-slice-254r8-12-destination-ramp-relocation-v1.mjs\n"
    + "// from the v3 tabletop redesign. Do not edit by hand; regenerate.\n"
    + "// v2 (art-true) and v3 stay on disk as immutable history.\n\n"
    + "export const DESTINATION_SEMANTIC_GEOMETRY_V4 = Object.freeze("
    + JSON.stringify(v4, null, 2) + ");\n\n"
    + "export default DESTINATION_SEMANTIC_GEOMETRY_V4;\n");

  writeFileSync(LEDGER_OUT,
    `// Ticket 24 / Slice 254-R8-12 — Destination ramp_mesa_sw relocation
// ledger. Records the rules-geometry edit (v4 binding); art pixels are
// unchanged (the metal walkway arm is already art-visible). User-authorized
// 2026-09-26: art and rules contours must agree.

export const DESTINATION_RAMP_RELOCATION_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_ramp_relocation_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_destination_1_1_v1",
  supersedes: "destination-semantic-geometry-v3 (immutable history)",
  authorization: "user 2026-09-26: art and rules contours must agree; "
    + "classic-map recognisability preserved; no official data edits",
  finding: "v2/v3 ramp_mesa_sw connector crossed the east rim into "
    + "chasm_south_west_2 (art shows continuous rim rocks there); every "
    + "straight approach crossed impassable cells — certified compile "
    + "failed closed SEMANTIC_RULES_RAMP_APPROACH_BLOCKED",
  edit: ${JSON.stringify({
    regionId: "ramp_mesa_sw",
    oldPathNorm: OLD_PATH,
    newPathNorm: NEW_PATH,
    highEndMilliInches: highMilli,
    groundEndMilliInches: groundMilli,
    widthNormalized: 55,
    artPixelsChanged: false,
    rationale: "mesa north-east corner descends to open low ground beside "
      + "the art-visible metal walkway arm; corridor verified free of "
      + "blocking cells (milli x 5800-9800, y 6800-12800)",
  }, null, 2)},
  validation: ${JSON.stringify({
    highEndInsideMesa: true,
    groundEndOnOpenGround: true,
    rampApproachClearOfImpassableCells: true,
    officialRouteFactoryBoot: {
      markersPlacedLegally: markers.length,
      policyTrio: [policy.everyBaseEntersBothSides,
        policy.everyRequiredTargetReachableByAtLeastOneCurrentBase,
        policy.opposingSidesConnectedByAtLeastOneCurrentBase],
      strictUniversalConnectivity:
        policy.strictUniversalConnectivityForEveryCurrentBase,
      roomFreezeHash: freeze.roomFreezeHash,
    },
    fairnessHardFails: fair.asymmetricAccessHardFailures.length,
    advisoryOut: Object.entries(fair.advisoryEvaluation)
      .filter(([, ok]) => !ok).map(([key]) => key),
    bindingHashV4: binding.bindingHash,
    semanticRulesGeometryHashV4: geometry.semanticRulesGeometryHash,
  }, null, 2)},
  trainingTruth: false,
});
export default DESTINATION_RAMP_RELOCATION_LEDGER_V1;
`);

  const report = { schema: "starcraft_tmg_ticket_24_r8_12_destination_ramp_evidence_v1",
    version: "1.0.0", trainingTruth: false, providerCalls: 0,
    oldPathNorm: OLD_PATH, newPathNorm: NEW_PATH,
    highEndMilliInches: highMilli, groundEndMilliInches: groundMilli,
    bindingHashV4: binding.bindingHash,
    semanticRulesGeometryHashV4: geometry.semanticRulesGeometryHash,
    rampApproachClearOfImpassableCells: true,
    officialRouteFactoryBoot: {
      roomFreezeHash: freeze.roomFreezeHash,
      markers: markers.map((marker) => ({ number: marker.number,
        placementStatus: marker.placementStatus,
        impassableOverlap: marker.impassableOverlap,
        elevation: marker.elevation })),
      previewCertificationPolicy: policy },
    fairness: { hardFails: fair.asymmetricAccessHardFailures,
      advisoryOut: Object.entries(fair.advisoryEvaluation)
        .filter(([, ok]) => !ok).map(([key]) => key),
      entryCapacityRatio: fair.entryCapacityRatio } };
  writeFileSync(path.join(OUT_DIR, "evidence.json"),
    JSON.stringify(report, null, 2));
  console.log("v4 bindingHash", binding.bindingHash);
  console.log("ramp approach clear of impassable cells: true");
  console.log("official-route policy trio",
    policy.everyBaseEntersBothSides,
    policy.everyRequiredTargetReachableByAtLeastOneCurrentBase,
    policy.opposingSidesConnectedByAtLeastOneCurrentBase,
    "strict", policy.strictUniversalConnectivityForEveryCurrentBase);
  console.log("markers", markers.map((marker) => (
    `${marker.number}:${marker.placementStatus}@${marker.elevation}`))
    .join(" "));
  console.log("v4 hardFails", fair.asymmetricAccessHardFailures.length);
  console.log("binding", path.relative(ROOT, BINDING_OUT));
  console.log("ledger", path.relative(ROOT, LEDGER_OUT));
  console.log("evidence", path.relative(ROOT, OUT_DIR));
}

main().catch((error) => {
  console.error(String(error?.stack || error));
  process.exitCode = 1;
});
