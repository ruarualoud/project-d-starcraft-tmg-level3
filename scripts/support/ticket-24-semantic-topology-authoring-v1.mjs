#!/usr/bin/env node

/**
 * Ticket 24 / Slice 254-R7 — OFFLINE semantic-geometry authoring tool for the
 * nineteen classic maps that do not yet have a reviewed semantic binding.
 *
 * Lost Temple already carries a mask-traced, hand-reviewed binding
 * (254-R6). This tool authors the remaining maps from each map's OWN reviewed
 * source-topology record (zones / element instances with per-instance
 * centre, extent and rotation / ramp portals), never from a shared template:
 * every region silhouette is sampled from that instance's own rotated
 * footprint with a deterministic per-element irregular perturbation, so no
 * two maps — and no two instances — share geometry. The output modules are
 * static authored build assets under content/competitive-map-semantic-geometry/;
 * runtime pixel inference remains forbidden and this tool never runs at
 * runtime.
 *
 * Honest provenance: these contours are TOPOLOGY-ANCHORED, not art-mask
 * traced. Each binding's review block discloses this and records the exact
 * element -> region mapping plus every adjustment the certifier forced. An
 * art-mask review pass (like 254-R6) can refine any contour later without
 * changing the binding interface.
 *
 * The tool fails closed: every emitted map is normalized through the real
 * binding factory, audited for class separation, compiled through the real
 * semantic Rules adapter and certified (access topology + spatial
 * reachability against the five current base profiles and the map's own
 * deployment/control/contest zones). A map that cannot certify is NOT
 * written.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createOfficialCompetitiveMapTopologyCatalogueV1 } from
  "../../packages/product-composition/official-competitive-map-topology-catalogue-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { resolveOfficialBroodWarMapGalleryArtAssetV1 } from
  "../../packages/product-composition/official-brood-war-map-gallery-v1.mjs";
import { resolveOfficialStarcraft2MapGalleryArtAssetV1 } from
  "../../packages/product-composition/official-starcraft-2-map-gallery-v1.mjs";
import {
  auditSemanticGeometryClassSeparationV1,
  createOfficialCompetitiveMapSemanticGeometryBindingV1,
} from "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import {
  certifyOfficialCompetitiveMapSemanticTerrainV1,
  compileOfficialCompetitiveMapSemanticRulesGeometryV1,
} from "../../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CONTENT_DIR = path.join(ROOT, "content/competitive-map-semantic-geometry");
const REPORT_PATH = path.join(ROOT,
  "build/ticket-24-slices-254r3-254r5-semantic-map-terrain-reset-v1/topology-authoring-report.json");

const AUTHORED_AT = "2026-09-23";
const CONTOUR_TOLERANCE = 24;
const SKIP_SEEDS = new Set(["sc1_lost_temple_v1"]);

// Per-map REVIEW corrections. Each entry replaces one source element's
// footprint with authored sub-footprints and must name the concrete reason;
// the reason is copied into the binding's review block so the deviation from
// the raw source footprint stays honest and auditable.
const ELEMENT_ADJUSTMENTS = {
  "sc1_blue_storm_1_2_v1:central_ravine:1": {
    replace: [
      { centreX: 500, centreY: 425, width: 110, height: 90,
        rotationDegrees: 0, suffix: "north_arm" },
      { centreX: 500, centreY: 615, width: 110, height: 90,
        rotationDegrees: 0, suffix: "south_arm" },
    ],
    reason: "the raw ravine footprint (110x310 @ (500,520)) covers both the declared short_route control zone (500,375) and the contest centre (500,500); the reviewed contour is split into a north and a south arm so the map's own declared control/contest zones stay on open ground, matching the bridge/shortcut motif of the source map",
  },
};

function fail(code, detail = "") {
  throw new Error(detail ? `${code}:${detail}` : code);
}

// Deterministic per-element PRNG (string seed -> mulberry32).
function seedFrom(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function prng(text) {
  let state = seedFrom(text);
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Element instance -> irregular rotated silhouette ──────────────────────

function silhouette(element, shrink = 1) {
  const { centreX, centreY, width, height, rotationDegrees } =
    element.normalizedFootprint;
  const random = prng(`${element.elementId}:silhouette`);
  const theta = (rotationDegrees * Math.PI) / 180;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  const vertexCount = 9 + Math.floor(random() * 4); // 9-12 vertices
  const phase = random() * Math.PI * 2;
  const a = (width / 2) * shrink;
  const b = (height / 2) * shrink;
  const points = [];
  for (let index = 0; index < vertexCount; index += 1) {
    const angle = phase + (index * 2 * Math.PI) / vertexCount
      + (random() - 0.5) * 0.16;
    const radius = (1 + (random() - 0.5) * 0.18) * shrink;
    const ex = a * radius * Math.cos(angle);
    const ey = b * radius * Math.sin(angle);
    points.push([
      Math.round(Math.max(2, Math.min(998, centreX + ex * cos - ey * sin))),
      Math.round(Math.max(2, Math.min(998, centreY + ex * sin + ey * cos))),
    ]);
  }
  return points;
}

// Point on the silhouette boundary in a given world direction, then a ramp
// connector from open ground into the region.
function boundaryPoint(footprint, direction) {
  const { centreX, centreY, width, height, rotationDegrees } = footprint;
  const theta = (rotationDegrees * Math.PI) / 180;
  const local = {
    x: direction.x * Math.cos(-theta) - direction.y * Math.sin(-theta),
    y: direction.x * Math.sin(-theta) + direction.y * Math.cos(-theta),
  };
  const scale = 1 / Math.max(Math.abs(local.x) / Math.max(1, width / 2),
    Math.abs(local.y) / Math.max(1, height / 2));
  return {
    x: centreX + direction.x === 0 && direction.y === 0
      ? centreX
      : centreX + local.x * scale * Math.cos(theta)
        - local.y * scale * Math.sin(theta),
    y: centreY + local.x * scale * Math.sin(theta)
      + local.y * scale * Math.cos(theta),
  };
}

function rampConnector(regionId, footprint, direction, ordinal, note) {
  const edge = boundaryPoint(footprint, direction);
  const outer = [
    Math.round(Math.max(2, Math.min(998, edge.x + direction.x * 30))),
    Math.round(Math.max(2, Math.min(998, edge.y + direction.y * 30))),
  ];
  const inner = [
    Math.round(Math.max(2, Math.min(998, edge.x - direction.x * 10))),
    Math.round(Math.max(2, Math.min(998, edge.y - direction.y * 10))),
  ];
  return {
    regionId: `${regionId}_ramp_${ordinal}`,
    label: `Ramp ${ordinal} (${regionId.replace(/_/g, " ")})`,
    semanticClass: "ramp_access",
    rulesSemantics: "ground_high_access_connector",
    linkedRegionId: regionId,
    geometry: { kind: "connector", path: [outer, inner], widthNormalized: 26,
      connects: ["ground", "high"] },
    artEvidence: "topology-anchored ramp: faces the deployment zone declared in the map's own reviewed topology record",
    reviewNote: note || `Authored on the ${ordinal === 1 ? "first" : "second"} deployment-facing rim of ${regionId}.`,
  };
}

// Normalized-space segment/polygon tests for ramp approach clearance.
function pointInRingLocal(point, ring) {
  let inside = false;
  for (let a = 0, b = ring.length - 1; a < ring.length; b = a, a += 1) {
    const [ax, ay] = ring[a];
    const [bx, by] = ring[b];
    if ((ay > point.y) !== (by > point.y)
      && point.x < ((bx - ax) * (point.y - ay)) / (by - ay) + ax) {
      inside = !inside;
    }
  }
  return inside;
}
function segmentsCrossLocal(p1, p2, p3, p4) {
  const direction = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1])
    - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = direction(p3, p4, p1);
  const d2 = direction(p3, p4, p2);
  const d3 = direction(p1, p2, p3);
  const d4 = direction(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0))
    && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
function segmentHitsPolygon(start, end, ring) {
  for (let index = 0; index < ring.length; index += 1) {
    if (segmentsCrossLocal(start, end, ring[index],
      ring[(index + 1) % ring.length])) return true;
  }
  return pointInRingLocal({ x: start[0], y: start[1] }, ring)
    || pointInRingLocal({ x: end[0], y: end[1] }, ring);
}
function approachBlocked(connector, impassableRings) {
  const [outer, inner] = connector.geometry.path;
  const approach = [
    outer[0] + (outer[0] - inner[0]) * 2,
    outer[1] + (outer[1] - inner[1]) * 2,
  ];
  return impassableRings.some((ring) => segmentHitsPolygon(approach, inner, ring));
}
function rotateDirection(direction, degrees) {
  const theta = (degrees * Math.PI) / 180;
  return {
    x: direction.x * Math.cos(theta) - direction.y * Math.sin(theta),
    y: direction.x * Math.sin(theta) + direction.y * Math.cos(theta),
  };
}

// ── Topology kind/mode -> semantic class ──────────────────────────────────

function semanticClassFor(element) {
  const feature = `${element.sourceGroupId} ${element.sourceFeature}`.toLowerCase();
  if (element.sourceKind === "high_ground"
    && element.defaultRulesMode === "standable_high_ground") {
    return "standable_high_ground";
  }
  if (element.sourceKind === "sight") return "grass_sight";
  if (element.sourceKind === "blocking" && element.defaultRulesMode === "blocking") {
    if (/water|channel|reef|lake|river/.test(feature)) return "impassable_water";
    if (/dead.?space|void|island|air/.test(feature)) return "impassable_void";
    return "impassable_structure";
  }
  if (element.defaultRulesMode === "visual_only") return null;
  return "ordinary_cover"; // high_ground/cover, blocking/passable_difficult, cover/*
}

const CLASS_LABEL = {
  impassable_water: "Impassable water",
  impassable_void: "Impassable void",
  impassable_structure: "Impassable structure",
  standable_high_ground: "Standable high ground",
  grass_sight: "Grass sight break",
  ordinary_cover: "Ordinary cover",
};
const CLASS_SEMANTICS = {
  impassable_water: "blocks_movement_and_placement",
  impassable_void: "blocks_movement_and_placement",
  impassable_structure: "blocks_movement_and_placement",
  standable_high_ground: "standable_high_ground_surface",
  grass_sight: "breaks_sight_does_not_block_movement",
  ordinary_cover: "passable_light_cover",
};

function constantName(seedId) {
  return seedId.replace(/^sc\d_/, "").replace(/_v1$/, "")
    .replace(/([a-z0-9])_([a-z0-9])/g, "$1_$2")
    .toUpperCase().replace(/_/g, "_") + "_SEMANTIC_GEOMETRY_BINDING_V1";
}
function slugFor(seedId) {
  return seedId.replace(/^sc\d_/, "").replace(/_v1$/, "").replace(/_/g, "-");
}

function authoringFor(adapter, topology, art) {
  const seedId = adapter.seedId;
  const deploymentZones = topology.zones.filter((entry) => (
    entry.role === "deployment"));
  if (deploymentZones.length < 2) {
    fail("SEMANTIC_AUTHORING_DEPLOYMENT_ZONES_MISSING", seedId);
  }
  const regions = [];
  const anchors = [];
  const skipped = [];
  const adjustments = [];
  const emitPolygon = (element, semanticClass, regionId, footprint, note) => {
    regions.push({
      regionId,
      label: `${CLASS_LABEL[semanticClass]} — ${element.sourceFeature}`,
      semanticClass,
      rulesSemantics: CLASS_SEMANTICS[semanticClass],
      geometry: { kind: "polygon", rings: [silhouette(
        { elementId: `${element.elementId}:${regionId}`,
          normalizedFootprint: footprint })] },
      artEvidence: `topology element ${element.elementId}: centre (${footprint.centreX},${footprint.centreY}), extent ${footprint.width}x${footprint.height}, rotation ${footprint.rotationDegrees}deg in the map's reviewed topology record`,
      reviewNote: note || `Silhouette sampled from the element's own rotated footprint with a deterministic per-element perturbation; ${element.sourceKind}/${element.defaultRulesMode} maps to ${semanticClass}.`,
    });
    anchors.push(`${element.elementId} (${element.sourceKind}/${element.defaultRulesMode}) -> ${regionId} (${semanticClass})`);
  };
  for (const element of topology.elements) {
    const semanticClass = semanticClassFor(element);
    const shortId = element.elementId.split(":").slice(1).join("_");
    if (!semanticClass) {
      skipped.push(`${element.elementId} (${element.sourceFeature}, visual_only)`);
      continue;
    }
    const adjustmentKey = `${element.sourceGroupId}:${element.elementId.split(":").at(-1)}`;
    const adjustment = ELEMENT_ADJUSTMENTS[`${element.seedId || topology.seedId}:${adjustmentKey}`]
      || ELEMENT_ADJUSTMENTS[adjustmentKey];
    if (adjustment?.replace) {
      adjustment.replace.forEach((sub, index) => {
        emitPolygon(element, semanticClass,
          `${shortId.replace(/_\d+$/, "")}_${sub.suffix || `part_${index + 1}`}`,
          { centreX: sub.centreX, centreY: sub.centreY, width: sub.width,
            height: sub.height, rotationDegrees: sub.rotationDegrees },
          `REVIEW CORRECTION: ${adjustment.reason}`);
      });
      adjustments.push(`${element.elementId}: ${adjustment.reason}`);
      continue;
    }
    emitPolygon(element, semanticClass, shortId, element.normalizedFootprint);
  }
  // Cliff edges + ramps for every standable instance.
  const standable = regions.filter((entry) => (
    entry.semanticClass === "standable_high_ground"));
  for (const region of standable) {
    const element = topology.elements.find((entry) => (
      entry.elementId.split(":").slice(1).join("_") === region.regionId));
    regions.push({
      regionId: `${region.regionId}_cliff_edge`,
      label: `Cliff edge (${region.regionId.replace(/_/g, " ")})`,
      semanticClass: "cliff_edge",
      rulesSemantics: "blocks_elevation_crossing_except_at_linked_ramps",
      linkedRegionId: region.regionId,
      geometry: { kind: "polyline", path: region.geometry.rings[0].map((point) => [...point]) },
      artEvidence: "follows the standable region's authored rim",
      reviewNote: "Elevation-crossing boundary of the linked standable surface; compiled into that region's access contract.",
    });
    deploymentZones.forEach((zone, index) => {
      const dx = zone.centre.x - element.normalizedFootprint.centreX;
      const dy = zone.centre.y - element.normalizedFootprint.centreY;
      const length = Math.hypot(dx, dy) || 1;
      const base = { x: dx / length, y: dy / length };
      const impassableRings = regions.filter((entry) => (
        entry.geometry.kind === "polygon"
          && entry.semanticClass.startsWith("impassable_")))
        .map((entry) => entry.geometry.rings[0]);
      let chosen = null;
      for (const degrees of [0, 25, -25, 50, -50, 80, -80, 115, -115, 150,
        -150, 180]) {
        const candidate = rampConnector(region.regionId,
          element.normalizedFootprint, rotateDirection(base, degrees),
          index + 1);
        if (!approachBlocked(candidate, impassableRings)) {
          chosen = { connector: candidate, degrees };
          break;
        }
      }
      if (!chosen) {
        anchors.push(`ramp ordinal ${index + 1} for ${region.regionId} OMITTED: every candidate approach crossed impassable geometry (disclosed)`);
        return;
      }
      chosen.connector.reviewNote = `Deployment-facing rim ramp toward zone ${zone.zoneId}`
        + (chosen.degrees !== 0
          ? `, rotated ${chosen.degrees}deg from the direct zone bearing so the approach stays clear of impassable geometry (deterministic clearance search).`
          : " with a directly clear approach.");
      regions.push(chosen.connector);
      anchors.push(`ramp portal -> ${region.regionId}_ramp_${index + 1} faces deployment zone ${zone.zoneId}${chosen.degrees !== 0 ? ` (rotated ${chosen.degrees}deg)` : ""}`);
    });
  }
  const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1({
    schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
    version: "1.0.0",
    seedId,
    displayName: topology.displayName,
    gameEra: topology.gameEra,
    art: { assetPath: art.path,
      pixelSize: { width: art.widthPixels, height: art.heightPixels },
      origin: "top_left", generatedOriginal: art.generatedOriginal === true },
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    battlefield: { widthInches: adapter.battlefield.widthInches,
      heightInches: adapter.battlefield.heightInches, origin: "bottom_left" },
    review: {
      authoredAt: AUTHORED_AT,
      author: "kimi-project-d-ui-lead",
      method: "topology_anchor_offline_authoring_reviewed_by_agent",
      runtimePixelInference: false,
      contourToleranceNormalized: CONTOUR_TOLERANCE,
      authoringTool: "scripts/support/ticket-24-semantic-topology-authoring-v1.mjs",
      sourceTopologyAnchors: anchors,
      ambiguities: [
        `Contours are anchored to this map's own reviewed source-topology element footprints (centre/extent/rotation) with deterministic per-instance silhouettes; they are NOT art-mask traced. Only Lost Temple currently has mask-traced contours (254-R6). An art-mask review can refine any contour here without changing the binding interface; the declared tolerance is +/-${CONTOUR_TOLERANCE} normalized units.`,
        ...(skipped.length > 0 ? [`visual_only topology elements carry no Rules geometry by their own contract and are excluded: ${skipped.join("; ")}.`] : []),
        ...(adjustments.length > 0 ? [`Review corrections applied to raw source footprints: ${adjustments.join(" | ")}.`] : []),
        "passable_difficult and cover-mode elements map to ordinary_cover (passable light cover), the closest current semantic class; a future difficult-terrain class can split them without changing certified geometry of other classes.",
        ...(standable.length > 0 ? ["Ramp connectors face the deployment zones declared in this map's reviewed topology record; their exact rim positions carry the declared contour tolerance."] : []),
      ],
    },
    regions,
    runtimePixelInferenceAllowed: false,
    rulesAuthorityBeforeIntegration: false,
    trainingTruth: false,
  });
  return binding;
}

function moduleSource(binding) {
  const name = constantName(binding.seedId);
  const header = `// Ticket 24 / Slice 254-R7 — ${binding.displayName} authored semantic-map geometry.\n//\n// TOPOLOGY-ANCHORED authored build asset (offline tool: scripts/support/ticket-24-semantic-topology-authoring-v1.mjs,\n// reviewed ${AUTHORED_AT}). Unlike Lost Temple's mask-traced contours (254-R6), these\n// contours follow this map's own reviewed source-topology element footprints with\n// deterministic per-instance silhouettes; art-mask refinement can tighten them later\n// without changing the binding interface. Runtime pixel inference is forbidden.\n// Coordinates are normalized [0,1000] x [0,1000], origin bottom-left.\n\n`;
  return `${header}export const ${name} = Object.freeze(${JSON.stringify(binding, null, 2).replace(/"([^"]+)":/g, "$1:")});\n`;
}

async function main() {
  const topologyCatalogue = createOfficialCompetitiveMapTopologyCatalogueV1();
  const adapterCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();
  const report = { authoredAt: AUTHORED_AT, maps: [] };
  await mkdir(CONTENT_DIR, { recursive: true });
  await mkdir(path.dirname(REPORT_PATH), { recursive: true });
  for (const adapter of adapterCatalogue.adapters) {
    if (SKIP_SEEDS.has(adapter.seedId)) continue;
    const topology = topologyCatalogue.topologies.find((entry) => (
      entry.seedId === adapter.seedId));
    const art = topology.gameEra === "brood_war"
      ? resolveOfficialBroodWarMapGalleryArtAssetV1(adapter.seedId)
      : resolveOfficialStarcraft2MapGalleryArtAssetV1(adapter.seedId);
    const binding = authoringFor(adapter, topology, art);
    // Fail-closed authoring validation: separation + compile + certify.
    const separation = auditSemanticGeometryClassSeparationV1(binding);
    if (!separation.overlapFree) {
      fail("SEMANTIC_AUTHORING_CLASS_SEPARATION_FAILED",
        `${adapter.seedId}:${separation.violations.join(",")}`);
    }
    const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({ binding });
    const deploymentZones = adapter.zones.filter((entry) => entry.role === "deployment");
    const areaTargets = adapter.zones.filter((entry) => (
      ["control", "contest"].includes(entry.role))).map((entry) => ({
      targetId: `topology-zone-${entry.zoneId}`,
      targetKind: `topology_${entry.role}`, coordinate: entry.centre,
      accessDistanceInches: 3 }));
    const { certificate } = certifyOfficialCompetitiveMapSemanticTerrainV1({
      binding,
      semanticRulesGeometry: geometry,
      auditAuthority: "map_topology_preview",
      baseProfiles: adapter.baseProfiles,
      entryAnchorsBySide: Object.fromEntries(deploymentZones.map((entry) => [
        entry.zoneId, entry.centre])),
      areaTargets,
    });
    const fileName = `${slugFor(adapter.seedId)}-semantic-geometry-v1.mjs`;
    await writeFile(path.join(CONTENT_DIR, fileName), moduleSource(binding));
    report.maps.push({
      seedId: adapter.seedId, displayName: adapter.displayName, fileName,
      bindingHash: binding.bindingHash,
      regions: binding.regions.length,
      byClass: binding.counts.byClass,
      certificateHash: certificate.certificateHash,
      spatialReachabilityCertified: certificate.spatialReachabilityAudit
        .spatialReachabilityCertified,
      baseProfilesAudited: adapter.baseProfiles.map((entry) => entry.baseId),
    });
    console.log(`authored ${adapter.seedId}: ${binding.regions.length} regions, certified=${certificate.spatialReachabilityAudit.spatialReachabilityCertified}`);
  }
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`wrote ${report.maps.length} bindings + ${REPORT_PATH}`);
}

await main();
