#!/usr/bin/env node

// Concrete Daybreak regression: a ramp whose supposed ground end snaps back
// onto its own high surface cannot certify a ground-to-high connection.

import assert from "node:assert/strict";
import { auditOfficialCompetitiveMapSpatialReachabilityV1 } from
  "../packages/product-composition/official-competitive-map-spatial-reachability-v1.mjs";

const audit = auditOfficialCompetitiveMapSpatialReachabilityV1({
  seedId: "daybreak-self-loop-repro",
  auditAuthority: "official_task_geometry",
  battlefield: { widthInches: 10, heightInches: 10 },
  baseProfiles: [{ baseId: "round_32mm", shape: "round",
    widthMm: 32, depthMm: 32 }],
  terrainPieces: [{ terrainPieceId: "isolated-pad:surface", size: 2,
    terrainKind: "high_ground", standableHorizontalSurface: true,
    footprint: { xMin: 4, xMax: 6, yMin: 4, yMax: 6 },
    accessPoints: [] }],
  elevationPortals: [{ portalId: "ramp-to-own-high-pad",
    regionId: "isolated-pad", widthInches: 1,
    groundCoordinate: { x: 5, y: 5 },
    highCoordinate: { x: 5, y: 5 } }],
  entryEdgesBySide: {
    player1: { segments: [{ segmentId: "left", side: "left",
      startInches: 0, endInches: 10 }] },
    player2: { segments: [{ segmentId: "right", side: "right",
      startInches: 0, endInches: 10 }] },
  },
  missionMarkers: [{ number: 1, targetId: "mission-marker-1",
    coordinate: { x: 5, y: 5 }, diameterInches: 32 / 25.4 }],
});

const portal = audit.baseProfileAudits[0].elevationPortalAudits[0];
assert.equal(portal.usable, false,
  "same-region high ground cannot serve as the ground end of its own ramp");
assert.equal(portal.groundKey, null);
assert.equal(audit.everyRequiredTargetReachableByAtLeastOneCurrentBase, false);
console.log("ELEVATION_SELF_LOOP_REJECTED");
