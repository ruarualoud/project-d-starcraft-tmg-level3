// Ticket 24 / Slice 254-R8-2 — PoC three-map human-reviewed authoring run.
//
// Offline authoring tool (never shipped to the runtime): applies the recorded
// human review decisions on top of deterministic measurements (R8-1 candidate
// contours + this slice's measure kit) and produces, per PoC map:
//
//   - Layer A art-partition record (visual classes only, no rules semantics);
//   - Layer B rules-semantics binding (raw binding_v1 input, validated through
//     the official contract factory);
//   - for Lost Temple, the separate tabletop-adjusted variant binding plus a
//     machine-readable adjustment ledger (plan §6 first instance);
//   - overlay PNGs (Layer A outlines, Layer B class colouring, LT diff);
//   - self-contained review viewer HTML per map for the screenshot gate;
//   - machine-readable report with hashes, query evidence and the five-base
//     reachability matrix.
//
// Run: node scripts/support/ticket-24-slice-254r8-2-poc-authoring-v1.mjs
//   [--write-content]   (writes content/competitive-map-semantic-geometry/r8-poc/)
//   [--out <dir>]       (default build/ticket-24-slice-254r8-2-poc-v1)
//
// No Provider calls, no credential reads, no Room mutation, no runtime pixel
// inference. All decisions carry a human rationale (zh) in the review log.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  cleanGridMajority, loadPng, maskGrid, measureComponents, repoRoot,
  splitComponentCellsRaw, textureMap,
} from "./ticket-24-slice-254r8-2-measure-kit-v1.mjs";
import {
  createOfficialCompetitiveMapSemanticGeometryBindingV1,
} from "../../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { LOST_TEMPLE_SEMANTIC_GEOMETRY_BINDING_V1 } from
  "../../content/competitive-map-semantic-geometry/lost-temple-semantic-geometry-v1.mjs";

const ROOT = repoRoot();
const DEFAULT_OUT = path.join(ROOT, "build/ticket-24-slice-254r8-2-poc-v1");
const CONTENT_DIR = path.join(ROOT, "content/competitive-map-semantic-geometry/r8-poc");

export const R8_2_AUTHORING_VERSION = "ticket-24-slice-254r8-2-poc-authoring-v1.0.0";
export const REVIEW_AUTHOR = "kimi-project-d-ui-lead";
export const REVIEW_DATE = "2026-09-23";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sha256Json = (value) => sha256(Buffer.from(JSON.stringify(value)));

// ── Review predicates (human-specified, deterministic) ────────────────────

const PREDICATES = {
  // Blue Storm: dark-teal mains/platform tops (grid-textured, teal, mid-dark).
  bs_platform: {
    text: "h in [183,202] and s >= 0.75 and 0.055 <= v < 0.18",
    fn: ({ h, s, v }) => h >= 183 && h <= 202 && s >= 0.75 && v >= 0.055 && v < 0.18 },
  // Blue Storm: pure-black crevasse patches (deep void in the ice).
  bs_void: { text: "v < 0.05",
    fn: ({ v }) => v < 0.05 },
  // Blue Storm: grey cobble (platform rims, ridge bands, rock fields).
  bs_rock: { text: "s < 0.32 and v >= 0.22 and not platform-teal",
    fn: ({ h, s, v }) => s < 0.32 && v >= 0.22
      && !(h >= 183 && h <= 202 && v < 0.18) },
  // Abyssal Reef: saturated cyan open water (ocean + internal channels).
  // Tightened after review round 1: b > r+40 && b >= g*0.95 keeps the dark
  // mossy reef flats (walkable) out of water — the looser predicate flooded
  // the west-tongue land bridge (crop orig (180-440,620-780)).
  ar_water: { text: "s >= 0.45 and b > r+40 and b >= g*0.95",
    fn: ({ s }, r, g, b) => s >= 0.45 && b > r + 40 && b >= g * 0.95 },
  // Abyssal Reef: purple coral rock.
  ar_coral: { text: "h in [220,300] and s >= 0.18 and v < 0.55 and b > g",
    fn: ({ h, s, v }, r, g, b) => h >= 220 && h <= 300 && s >= 0.18 && v < 0.55 && b > g },
  // Abyssal Reef: dark fissure cracks with rock rows.
  ar_fissure: { text: "v < 0.3 and b <= g*1.1 and s < 0.55",
    fn: ({ s, v }, r, g, b) => v < 0.3 && b <= g * 1.1 && s < 0.55 },
};

// ── Geometry helpers ──────────────────────────────────────────────────────

function ringFromPoints(points) {
  return points.map(([x, y]) => [x, y]);
}
function ringAreaAbs(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i += 1) {
    const [x1, y1] = ring[i]; const [x2, y2] = ring[(i + 1) % ring.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum / 2);
}
// Outer ring plus holes, dropping degenerate DP artifacts (< 1 grid cell).
function ringsOf(component) {
  return [component.outer,
    ...component.holes.filter((ring) => ringAreaAbs(ring) >= 25)];
}
function polygonRegion(regionId, label, semanticClass, rings, extra = {}) {
  return { regionId, label, semanticClass,
    rulesSemantics: extra.rulesSemantics || "",
    artEvidence: extra.artEvidence || "",
    reviewNote: extra.reviewNote || "",
    linkedRegionId: extra.linkedRegionId || null,
    geometry: { kind: "polygon", rings } };
}
function polylineRegion(regionId, label, pathPoints, linkedRegionId, extra = {}) {
  return { regionId, label, semanticClass: "cliff_edge",
    rulesSemantics: "blocks_elevation_crossing_except_at_linked_ramps",
    artEvidence: extra.artEvidence || "",
    reviewNote: extra.reviewNote || "",
    linkedRegionId,
    geometry: { kind: "polyline", path: pathPoints } };
}
function rampRegion(regionId, label, pathPoints, widthNormalized, linkedRegionId,
  extra = {}) {
  return { regionId, label, semanticClass: "ramp_access",
    rulesSemantics: "ground_to_high_connector",
    artEvidence: extra.artEvidence || "",
    reviewNote: extra.reviewNote || "",
    linkedRegionId,
    geometry: { kind: "connector", path: pathPoints, widthNormalized,
      connects: ["ground", "high"] } };
}

// Cliff runs derived from a measured platform ring: consecutive ring-vertex
// runs farther than clearanceNorm from every ramp centre. Deterministic.
function cliffRunsFromRing(ring, rampCentres, clearanceNorm) {
  const excluded = ring.map(([x, y]) => rampCentres.some(([rx, ry]) => (
    Math.hypot(x - rx, y - ry) <= clearanceNorm)));
  const runs = [];
  let current = null;
  const n = ring.length;
  for (let i = 0; i < n; i += 1) {
    if (!excluded[i]) {
      if (!current) current = [];
      current.push(ring[i]);
    } else if (current) {
      runs.push(current);
      current = null;
    }
  }
  if (current && runs.length > 0 && !excluded[0] && !excluded[n - 1]) {
    // wrap-around: merge last run with first
    runs[0] = [...current, ...runs[0]];
  } else if (current) {
    runs.push(current);
  }
  return runs.filter((run) => run.length >= 2);
}

// Deterministic ramp connector from a measured platform ring: the high end
// sits just inside the ring vertex nearest the reviewed ramp centre; the
// ground end points outward along the centroid-to-vertex ray.
function autoRampPath(component, centreNorm, inwardNorm = 15, outwardNorm = 40) {
  const ring = component.outer;
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const cy = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  let nearest = ring[0];
  let best = Infinity;
  for (const point of ring) {
    const d = Math.hypot(point[0] - centreNorm[0], point[1] - centreNorm[1]);
    if (d < best) { best = d; nearest = point; }
  }
  const dx = nearest[0] - cx; const dy = nearest[1] - cy;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len; const uy = dy / len;
  const round = (v) => Math.round(v * 2) / 2;
  return [[round(nearest[0] - ux * inwardNorm), round(nearest[1] - uy * inwardNorm)],
    [round(nearest[0] + ux * outwardNorm), round(nearest[1] + uy * outwardNorm)]];
}

// Dilate a ring outward from its centroid by amountNorm (capsule conversion
// for thin measured bands; stays within the declared contour tolerance).
function dilateRing(ring, amountNorm) {
  const cx = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const cy = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  return ring.map(([x, y]) => {
    const dx = x - cx; const dy = y - cy;
    const len = Math.hypot(dx, dy) || 1;
    return [Math.round((x + (dx / len) * amountNorm) * 2) / 2,
      Math.round((y + (dy / len) * amountNorm) * 2) / 2];
  });
}

// ── Review decision data ──────────────────────────────────────────────────
//
// Every entry is a recorded human review action over measured evidence.
// `measure` partitions reference a predicate + picked component indices from
// the deterministic survey; `hand` partitions carry explicit coordinates
// reviewed against full-resolution crops.

const LT_V1 = LOST_TEMPLE_SEMANTIC_GEOMETRY_BINDING_V1;
const R8_1_LOST_TEMPLE_CONTOURS = JSON.parse(readFileSync(path.join(ROOT,
  "build/ticket-24-slice-254r8-art-aligned-segmentation-v1/lost-temple/proposed-contours.json"),
  "utf8"));

function ltRegionsArtTrue() {
  // Layer B v2 for Lost Temple: the R6 mask-traced v1.1.0 geometry, confirmed
  // region-by-region against the R8-1 toolchain-v2 candidates, with two
  // recorded corrections:
  //   C1: southwest_pools splits into two measured bodies (v2 found no water
  //       connection across the bank at norm x133-158 y218-243; confirmed on
  //       the full-resolution crop orig (150-410,680-840));
  //   C2: northwest water east arm pulled back to the transect-measured
  //       waterline (v1.1.0 over-extended ~12 norm units east at y873-988,
  //       inside the declared tolerance but on the corridor-critical side).
  const regions = [];
  for (const region of LT_V1.regions) {
    if (region.regionId === "southwest_pools") continue; // C1 split below
    const clone = structuredClone(region);
    if (region.regionId === "northwest_water_system") {
      // C2: east edge of the arm, transect-verified (water ends norm x~296-306
      // at y 880-950; the white rock bank x300-332 stays passable ground).
      const ring = clone.geometry.rings[0].map(([x, y]) => {
        if (x === 323 && y === 988) return [311, 988];
        if (x === 318 && y === 953) return [306, 953];
        if (x === 303 && y === 938) return [293, 938];
        if (x === 308 && y === 908) return [296, 908];
        return [x, y];
      });
      clone.geometry = { kind: "polygon", rings: [ring, ...clone.geometry.rings.slice(1)] };
      clone.reviewNote = `${clone.reviewNote} R8-2 C2: east arm edge pulled back to the transect-measured waterline (transects at norm y880/920/950); the white rock bank between water and plateau stays passable ground (consistent with the west_shelf rubble precedent).`;
    }
    if (region.regionId === "south_lake_system") {
      // C3: remove the phantom north bump of the west arm at norm x693-703
      // y258-273 — column scans measure open ground there (water starts at
      // y~286-306); v1.1.0 flooded it within tolerance.
      const ring = [];
      for (const point of clone.geometry.rings[0]) {
        if (point[0] === 693 && point[1] === 258) { ring.push([695, 288]); continue; }
        if (point[0] === 703 && point[1] === 273) continue;
        ring.push(point);
      }
      clone.geometry = { kind: "polygon", rings: [ring, ...clone.geometry.rings.slice(1)] };
      clone.reviewNote = `${clone.reviewNote} R8-2 C3: west arm phantom north bump removed (column scans: ground at norm x690-703 y258-280); two measured islands stay holes.`;
    }
    regions.push(clone);
  }
  return regions;
}

export const LOST_TEMPLE_REVIEW = {
  seedId: "sc1_lost_temple_v1",
  displayName: "Lost Temple",
  gameEra: "brood_war",
  art: {
    assetPath: "/assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png",
    pixelSize: { width: 1536, height: 1024 },
    origin: "top_left", generatedOriginal: true,
    sha256: "0e446eef900ac64f0e685157102c35479ddf6ca62703374b9b54f9fe132b5a6c",
  },
  battlefield: { widthInches: 54, heightInches: 36, origin: "bottom_left" },
  // C1 split contours adopted verbatim from the R8-1 toolchain-v2 water_like
  // candidates (components 3 and 4 of the lost-temple run; cell-center
  // normalized convention), reviewed against the crop orig(150-410,680-840).
  poolSplit: {
    west: {
      regionId: "southwest_pool_west",
      label: "Southwest pool (west)",
      candidateRef: "r8-1:lost-temple:water_like:comp4",
      componentIndex: 4,
    },
    eastArm: {
      regionId: "southwest_pool_east_arm",
      label: "Southwest pool (east arm)",
      candidateRef: "r8-1:lost-temple:water_like:comp3",
      componentIndex: 3,
    },
  },
};

function ltPoolContours(componentIndex) {
  const component = R8_1_LOST_TEMPLE_CONTOURS
    .candidates.water_like.components[componentIndex];
  return [component.outer, ...(component.holes || [])];
}

// ── Blue Storm review decisions ───────────────────────────────────────────

export const BLUE_STORM_REVIEW = {
  seedId: "sc1_blue_storm_1_2_v1",
  displayName: "Blue Storm",
  gameEra: "brood_war",
  art: {
    assetPath: "/assets/client/battlefield/maps/brood-war/blue-storm-display-v3.png",
    pixelSize: { width: 1254, height: 1254 },
    origin: "top_left", generatedOriginal: true,
    sha256: "18735d810136c2cdbb777533f4126c6b01816e6130f396ce128339dd3a0ae9a9",
  },
  battlefield: { widthInches: 36, heightInches: 36, origin: "bottom_left" },
  measures: {
    platforms: { predicate: "bs_platform", pick: [0, 1, 2],
      names: ["platform_tl", "platform_br", "platform_tr"] },
    voids: { predicate: "bs_void", pick: [0, 1, 2, 3],
      names: ["void_east_mid", "void_west_mid", "void_northeast_corner",
        "void_east_band"] },
    rocks: { predicate: "bs_rock", pick: [9, 10, 11, 15, 8],
      names: ["ridge_centre_west", "ridge_centre_east", "ridge_centre_mid",
        "ridge_southeast_short", "ridge_north_basilica"] },
  },
  ramps: [
    { regionId: "ramp_tl_south", label: "TL platform south ramp",
      linked: "platform_tl", centre: [247, 505], widthNormalized: 55,
      artEvidence: "rim break with lighter slope at orig (270-350,620-680), flanked by blue crystals; verified on full-resolution crop" },
    { regionId: "ramp_br_north", label: "BR platform north ramp",
      linked: "platform_br", centre: [757, 475], widthNormalized: 55,
      artEvidence: "rim break at the platform's top-left approach, orig (720-820,580-630)" },
    { regionId: "ramp_br_south", label: "BR platform south ramp",
      linked: "platform_br", centre: [700, 160], widthNormalized: 50,
      artEvidence: "rim break at the bottom-right face with lighter slope, orig (1010-1100,990-1060)" },
    { regionId: "ramp_tr_west", label: "TR platform west ramp",
      linked: "platform_tr", centre: [775, 860], widthNormalized: 50,
      artEvidence: "west rim of the corner platform is broken at orig (960-1020,150-230)" },
  ],
  rampClearanceNorm: 45,
};

// ── Abyssal Reef review decisions ─────────────────────────────────────────

export const ABYSSAL_REEF_REVIEW = {
  seedId: "sc2_abyssal_reef_le_v1",
  displayName: "Abyssal Reef",
  gameEra: "starcraft_2",
  art: {
    assetPath: "/assets/client/battlefield/maps/starcraft-2/abyssal-reef-display-v1.png",
    pixelSize: { width: 1774, height: 887 },
    origin: "top_left", generatedOriginal: true,
    sha256: "78266dd663dd494f9c6d7a959cf2e7eb3c4cadabe7d06fd0d84629b267ea9048",
  },
  battlefield: { widthInches: 72, heightInches: 36, origin: "bottom_left" },
  measures: {
    water: { predicate: "ar_water", pick: [0, 1, 2, 3, 4, 5, 6, 8, 9],
      names: ["ocean_east", "ocean_west", "south_channel_system",
        "west_channel_system", "east_channel_system", "centre_ring_channel",
        "southeast_water", "centre_west_channel", "east_pool"] },
    corals: { predicate: "ar_coral", pick: [] },
    fissures: { predicate: "ar_fissure", pick: [0],
      names: ["barricade_southeast"] },
  },
};

// ── Measurement runner ────────────────────────────────────────────────────

function runMeasures(spec) {
  const png = loadPng(spec.art.assetPath.replace(/^\//, ""));
  const texture = textureMap(png);
  const out = {};
  for (const [key, measure] of Object.entries(spec.measures || {})) {
    const predicate = PREDICATES[measure.predicate];
    const grid = cleanGridMajority(maskGrid(png, predicate.fn, texture), 2);
    const components = measureComponents(grid, { minCells: 12 });
    out[key] = { predicateText: predicate.text, grid, components,
      picked: measure.pick.map((index, order) => ({
        name: measure.names[order], component: components[index] })),
      gridHash: sha256(Buffer.from(grid)) };
  }
  return out;
}

// ── Lost Temple binding builders ──────────────────────────────────────────

function buildLostTempleArtTrueRaw() {
  const regions = ltRegionsArtTrue();
  const { poolSplit } = LOST_TEMPLE_REVIEW;
  for (const pool of [poolSplit.west, poolSplit.eastArm]) {
    regions.push(polygonRegion(pool.regionId, pool.label, "impassable_water",
      ltPoolContours(pool.componentIndex), {
        rulesSemantics: "blocks_movement_and_placement",
        artEvidence: `R8-2 adopted the toolchain-v2 candidate contour ${pool.candidateRef} verbatim; v1.1.0 joined the two bodies across a bank the v2 measurement shows as dry (crop-verified)`,
        reviewNote: "C1 split: two measured bodies, no water neck at norm x133-158 y218-243",
      }));
  }
  return {
    schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
    version: "2.0.0",
    seedId: LOST_TEMPLE_REVIEW.seedId,
    displayName: LOST_TEMPLE_REVIEW.displayName,
    gameEra: LOST_TEMPLE_REVIEW.gameEra,
    art: { ...LOST_TEMPLE_REVIEW.art },
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    battlefield: { ...LOST_TEMPLE_REVIEW.battlefield },
    regions,
    runtimePixelInferenceAllowed: false,
    rulesAuthorityBeforeIntegration: false,
    trainingTruth: false,
    review: {
      authoredAt: REVIEW_DATE,
      author: REVIEW_AUTHOR,
      method: "art_mask_traced_v2_candidates_human_reviewed",
      runtimePixelInference: false,
      contourToleranceNormalized: 16,
      sourceTopologyAnchors: [],
      ambiguities: [
        "South-lake island keeps its reviewed hole; the narrow dirt neck from the island to the northeast bank (~1.0in at norm x768-807 y327-373) is inside the declared contour tolerance and stays water — it changes no connectivity (island remains water-locked).",
        "The white rock bank along the northwest water's east arm (norm x300-332, y880-950) is judged passable rubble ground (west_shelf precedent), not water edge; the alternative (bank = waterline) would close the northwest corridor entirely.",
        "Bright-blue mineral-crystal specks remain excluded from water (v1.1.0 precedent, transect re-confirmed at norm (514-543,30)).",
        "No unambiguous void region; near-black pixels are jungle shadow inside grass_sight regions (v1.1.0 precedent, re-confirmed).",
      ],
    },
  };
}

// Tabletop-adjusted variant (plan §6): explicit recorded adjustments only.
// Each adjustment names the region, the edge, the move and the reason. The
// art-true binding stays the display default; this variant exists so the
// strict five-base audit can run on geometry that fits current bases.
const LT_TABLETOP_ADJUSTMENTS = [
  { adjustmentId: "adj-nw-corridor-water",
    regionId: "northwest_water_system",
    edge: "east arm east edge, norm y873-988",
    moveNormalized: -25,
    moveInches: -1.35,
    reason: "西北走廊实测可用宽度约 1.1-1.5in(编译后更窄),小于 round_40mm(需 1.57in)与 round_50mm(需 1.97in)的通行圆;将该段水域东缘西移 25 归一化单位,使走廊编译后 ≥2.1in。依据:底盘通过性表 + 254-R7 收口披露。",
    signature: REVIEW_AUTHOR },
  { adjustmentId: "adj-nw-corridor-plateau",
    regionId: "north_plateau",
    edge: "west face, norm y873-988",
    moveNormalized: 12,
    moveInches: 0.65,
    reason: "与 adj-nw-corridor-water 配对:高地西缘东移 12 单位(台面顶部收缩,坡道保持不变),使 80mm(需 3.15in)在西北走廊的编译宽度达标。",
    signature: REVIEW_AUTHOR },
  { adjustmentId: "adj-south-lake-bulge",
    regionId: "south_lake_system",
    edge: "north bulge west edge, norm y380-440",
    moveNormalized: 35,
    moveInches: 1.89,
    reason: "神庙东南墙(保持美术实位)与南湖北凸之间的收口编译后约 2.1in;南湖凸出部西缘东移 35 单位,收口编译后 ≥3.4in,50mm/80mm 通过。墙体不动:其包络即 R6 实测弧核。",
    signature: REVIEW_AUTHOR },
  { adjustmentId: "adj-spur-lake-arm",
    regionId: "south_lake_system",
    edge: "west arm north edge, norm y238-280 x528-713",
    moveNormalized: -20,
    moveInches: -0.72,
    reason: "南中走廊(西南高台马刺与南湖西臂之间,美术实测约 1.35in)西臂北缘南移 20 单位,与凸出部东移配套使 40/50mm 的中路-东南路走廊编译后达标。80mm 与 rectangle_40x100mm 仍受阻:南湖'西臂+岛屿+主体'在 norm y238-458 形成连续水障,唯一 80mm 级通道(神庙东南收口)美术实测仅约 2.4in;把该水障拓宽到转弯直径 3.15/4.24in 需要改写南湖岛屿系统、超出'保持地图身份'的底线——如实记录为调整范围内的精确阻塞,移交 R8-3 认证策略 v2(走廊直行通过性语义)裁决。",
    signature: REVIEW_AUTHOR },
];

function applyLtAdjustments(raw) {
  const adjusted = structuredClone(raw);
  adjusted.version = "2.0.0-tabletop-adjusted.1";
  const movePoints = (ring, predicate, dx, dy) => ring.map(([x, y]) => (
    predicate(x, y) ? [x + dx, y + dy] : [x, y]));
  for (const region of adjusted.regions) {
    if (region.regionId === "northwest_water_system") {
      region.geometry.rings[0] = movePoints(region.geometry.rings[0],
        (x, y) => x >= 280 && x <= 330 && y >= 870, -25, 0);
    }
    if (region.regionId === "north_plateau") {
      region.geometry.rings[0] = movePoints(region.geometry.rings[0],
        (x, y) => x >= 330 && x <= 380 && y >= 860 && y <= 1000, 12, 0);
      for (const cliff of adjusted.regions.filter((entry) => (
        entry.regionId === "north_plateau_rim_west"))) {
        cliff.geometry.path = movePoints(cliff.geometry.path,
          (x, y) => x <= 380 && y >= 860, 12, 0);
      }
    }
    if (region.regionId === "south_lake_system") {
      region.geometry.rings[0] = movePoints(region.geometry.rings[0],
        (x, y) => x <= 680 && y >= 380 && y <= 460, 35, 0);
      region.geometry.rings[0] = movePoints(region.geometry.rings[0],
        (x, y) => x >= 520 && x <= 720 && y >= 230 && y <= 290, 0, -20);
    }
  }
  adjusted.review = { ...adjusted.review,
    method: "art_mask_traced_v2_tabletop_adjusted_v1",
    ambiguities: [...adjusted.review.ambiguities,
      "tabletop-adjusted 变体:仅含调整台账逐条记录的几何移动;美术真实绑定(v2.0.0)保持为显示默认。"] };
  return { raw: adjusted, adjustments: LT_TABLETOP_ADJUSTMENTS };
}

// ── Blue Storm / Abyssal Reef builders ────────────────────────────────────

function buildBlueStormRaw(measures) {
  const spec = BLUE_STORM_REVIEW;
  const regions = [];
  const rampCentresByPlatform = {};
  for (const ramp of spec.ramps) {
    if (!rampCentresByPlatform[ramp.linked]) rampCentresByPlatform[ramp.linked] = [];
    rampCentresByPlatform[ramp.linked].push(ramp.centre);
  }
  // Standable platforms (measured) + cliffs derived from the ring minus ramp
  // gaps + ramps.
  measures.platforms.picked.forEach(({ name, component }) => {
    const label = { platform_tl: "Top-left main platform",
      platform_br: "Bottom-right main platform",
      platform_tr: "Top-right corner platform" }[name];
    regions.push(polygonRegion(name, label, "standable_high_ground",
      ringsOf(component), {
        rulesSemantics: "standable_high_ground_surface",
        artEvidence: `measured dark-teal platform top (predicate bs_platform: ${measures.platforms.predicateText}); component #${component.index}, ${component.size} grid cells`,
        reviewNote: "暗青网格纹理台面=经典 Blue Storm 主队高地;边缘鹅卵石环带为崖壁。",
      }));
    const runs = cliffRunsFromRing(component.outer,
      rampCentresByPlatform[name] || [], spec.rampClearanceNorm);
    runs.forEach((run, index) => {
      regions.push(polylineRegion(`${name}_cliff_${index + 1}`,
        `${label} cliff ${index + 1}`, run, name, {
          artEvidence: "cobble rim around the measured platform top, excluding reviewed ramp gaps",
        }));
    });
  });
  for (const ramp of spec.ramps) {
    const component = measures.platforms.picked.find((entry) => (
      entry.name === ramp.linked))?.component;
    if (!component) throw new Error(`R8-2 ramp target missing: ${ramp.regionId}`);
    regions.push(rampRegion(ramp.regionId, ramp.label,
      autoRampPath(component, ramp.centre),
      ramp.widthNormalized, ramp.linked, { artEvidence: ramp.artEvidence }));
  }
  // Voids (measured).
  measures.voids.picked.forEach(({ name, component }) => {
    regions.push(polygonRegion(name, name.replace(/_/g, " "), "impassable_void",
      ringsOf(component), {
        rulesSemantics: "blocks_movement_and_placement",
        artEvidence: `measured pure-black crevasse (predicate bs_void: ${measures.voids.predicateText}); component #${component.index}`,
        reviewNote: "纯黑裂隙判为 void(挡移动不挡视线);备择解释(深水)记录在歧义清单。",
      }));
  });
  // Ridge bands (measured rock comps, band-shaped picks). Thin bands
  // overshoot the 0.25in covering rasterization, so each ridge follows a
  // capsule: the measured ring dilated 6 norm units from its centroid (inside
  // the declared ±16 tolerance; R6 wall-capsule precedent).
  measures.rocks.picked.forEach(({ name, component }) => {
    regions.push(polygonRegion(name, name.replace(/_/g, " "), "impassable_structure",
      [dilateRing(component.outer, 6), ...component.holes], {
        rulesSemantics: "blocks_movement_and_placement",
        artEvidence: `measured winding cobble ridge band (predicate bs_rock), component #${component.index}, dilated 6 norm to a capsule for reliable rasterization; raised ridge shading verified on crop orig (560-920,400-660)`,
        reviewNote: "中央蜿蜒岩脊=峡谷 lane 分隔墙;岩原(平台围裙)保持普通地面不入绑定。",
      }));
  });
  return {
    schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
    version: "2.0.0",
    seedId: spec.seedId, displayName: spec.displayName, gameEra: spec.gameEra,
    art: { ...spec.art },
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    battlefield: { ...spec.battlefield },
    regions,
    runtimePixelInferenceAllowed: false,
    rulesAuthorityBeforeIntegration: false,
    trainingTruth: false,
    review: {
      authoredAt: REVIEW_DATE, author: REVIEW_AUTHOR,
      method: "cv_candidate_human_reviewed_r8-2",
      runtimePixelInference: false,
      contourToleranceNormalized: 16,
      sourceTopologyAnchors: [],
      ambiguities: [
        "深蓝近黑的不规则斑块(如 norm (100,650) 一带)与普通冰面同属一个色簇(v 0.22-0.35, h 226-236),判为冰面明暗纹理,不产生规则效果;备择解释(薄冰水面)记录在此。",
        "台面顶与鹅卵石环带的高度关系在绘画风美术中不一致(局部阴影双向);按经典 Blue Storm 布局判为主队高地+崖壁环+坡道开口。",
        "纯黑裂隙判为 impassable_void;若改判深水(impassable_water)规则效果相同(挡移动不挡视线),仅类别名不同。",
        "亮蓝晶矿点为装饰,全部排除并记录;本图无植被(ice 主题),不设 grass_sight;岩原为普通地面纹理,不设 ordinary_cover。",
        "右侧 void 碎域 comp #4(norm x932-997 y777-802,975 norm² 薄带)低于 0.25in 覆盖栅格可靠下限(覆盖率 2.65),显式排除并记录;左/右/东北三处主裂隙保留。",
      ],
    },
  };
}

function buildAbyssalReefRaw(measures) {
  const spec = ABYSSAL_REEF_REVIEW;
  const regions = [];
  measures.water.picked.forEach(({ name, component }) => {
    if (name === "ocean_east") {
      // The eastern ocean's bbox (norm x387-997, full height) exceeds the
      // adapter raster bound (4*4000 cells); recorded split along the open-ocean
      // cut line norm y=500 (no land touched), each piece re-traced with its
      // own enclosed holes.
      for (const piece of splitComponentCellsRaw(component, [
        { name: "ocean_east_north", contains: (x, y) => y >= 500 },
        { name: "ocean_east_south", contains: (x, y) => y < 500 },
      ])) {
        regions.push(polygonRegion(piece.name, piece.name.replace(/_/g, " "),
          "impassable_water", piece.rings, {
            rulesSemantics: "blocks_movement_and_placement",
            artEvidence: `measured saturated-cyan eastern ocean (predicate ar_water: ${measures.water.predicateText}), split at the norm y=500 cut line for the adapter raster bound`,
            reviewNote: "东洋按记录切线(y=500,开阔洋面)二分;切口不触碰陆岸。",
          }));
      }
      return;
    }
    regions.push(polygonRegion(name, name.replace(/_/g, " "), "impassable_water",
      ringsOf(component), {
        rulesSemantics: "blocks_movement_and_placement",
        artEvidence: `measured saturated-cyan water (predicate ar_water: ${measures.water.predicateText}); component #${component.index}, ${component.size} grid cells`,
        reviewNote: "饱和青色=开阔水域(内水道/水潭);浅滩暗青在谓词下界外的部分按陆岸处理并记录容差。",
      }));
  });
  // The decorative coral island inside the centre ring channel is coral rock:
  // unwalkable, enclosed by water. Authoring it as a structure contained in
  // the channel's reviewed hole (legal containment) also keeps preview
  // target snapping honest (the topology centre zone lands on this island).
  const ringChannel = measures.water.picked.find((entry) => (
    entry.name === "centre_ring_channel"))?.component;
  if (ringChannel && ringChannel.holes.length > 0) {
    const islandRing = ringChannel.holes.map((hole) => hole.map(([x, y]) => [x, y]))
      .sort((a, b) => ringAreaAbs(b) - ringAreaAbs(a))[0];
    // Inset 2.5 norm toward the centroid so the structure ring sits strictly
    // inside the water region's reviewed hole (class separation audit treats
    // boundary contact as overlap).
    const icx = islandRing.reduce((sum, p) => sum + p[0], 0) / islandRing.length;
    const icy = islandRing.reduce((sum, p) => sum + p[1], 0) / islandRing.length;
    const insetRing = islandRing.map(([x, y]) => {
      const dx = icx - x; const dy = icy - y;
      const len = Math.hypot(dx, dy) || 1;
      return [Math.round((x + (dx / len) * 2.5) * 2) / 2,
        Math.round((y + (dy / len) * 2.5) * 2) / 2];
    });
    regions.push(polygonRegion("coral_island_centre", "coral island (centre)",
      "impassable_structure",
      [insetRing],
      {
        rulesSemantics: "blocks_movement_and_placement",
        artEvidence: "the measured hole of centre_ring_channel: a coral-covered island enclosed by the glowing ring channel (crops orig (850-960,400-460))",
        reviewNote: "环形水道包围的珊瑚岛=珊瑚礁岩,不可站立;作为水道已审孔洞内的包含结构,不违约。",
      }));
  }
  measures.fissures.picked.forEach(({ name, component }) => {
    regions.push(polygonRegion(name, name.replace(/_/g, " "), "impassable_structure",
      ringsOf(component), {
        rulesSemantics: "blocks_movement_and_placement",
        artEvidence: `measured dark fissure with rock rows (predicate ar_fissure); component #${component.index}; reads as a rock barricade closing a lane (rock_secured_territory identity)`,
        reviewNote: "裂缝岩列=岩石路障,挡移动与视线。",
      }));
  });
  // Hand capsule around the centre fissure rock row (R6 wall precedent): the
  // measured sliver (norm x695-740 y360-440, 45 cells) is below the reliable
  // 0.25in covering-rasterization floor (coverage ratio 1.816), so the barricade
  // follows a capsule around the measured rock-row spine instead.
  regions.push(polygonRegion("barricade_centre", "barricade centre",
    "impassable_structure",
    [[[694, 390], [720, 382], [744, 392], [750, 410], [738, 440], [712, 452],
      [696, 430], [690, 405]]],
    {
      rulesSemantics: "blocks_movement_and_placement",
      artEvidence: "hand capsule around the measured centre fissure rock row (ar_fissure component #7 spine, norm x695-740 y360-440); crop orig (1233-1313,497-568)",
      reviewNote: "中央裂缝岩列:测量碎域过薄无法可靠栅格化,按 R6 墙体先例取岩列脊线包络。",
    }));
  return {
    schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
    version: "2.0.0",
    seedId: spec.seedId, displayName: spec.displayName, gameEra: spec.gameEra,
    art: { ...spec.art },
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    battlefield: { ...spec.battlefield },
    regions,
    runtimePixelInferenceAllowed: false,
    rulesAuthorityBeforeIntegration: false,
    trainingTruth: false,
    review: {
      authoredAt: REVIEW_DATE, author: REVIEW_AUTHOR,
      method: "cv_candidate_human_reviewed_r8-2",
      runtimePixelInference: false,
      contourToleranceNormalized: 16,
      sourceTopologyAnchors: [],
      ambiguities: [
        "美术为单层礁坪:陆/水边界有苔影描边,但全图无可度量的两级陆地高差;拓扑记录的 north_shelf/south_shelf 高台锚点在美术上没有可界定的台面轮廓——如实不设 standable_high_ground(同 R6 锚点不支持即不造的先例)。",
        "大型紫珊瑚礁岩多数贴在陆缘水线或孤立于水道;为避免与水域多边形叠合违约,本片只把明确位于陆上的裂缝岩列入结构;珊瑚丛在 Layer A 记录为 visual_only,待 R8-4 全量审校时逐个裁决。",
        "亮青水晶簇与浅水同色(s>=0.7, v>=0.6),按纹理人工区分:晶簇留 visual_only,不进规则层。",
        "苔藓暗带(b<=g*1.06, v<0.55)测量后碎域过小且沿水线分布,判为视觉纹理,不设 grass_sight( Reef 苔藓不遮视线)。",
        "'西南水潭系'(候选 comp #7, norm x127-217 y127-337)对照原图复审:该区域主体为苔礁坪(可通行),亮水斑点小于 0.25in 栅格可靠下限——整域从水域排除,舌部陆桥由此恢复通行(叠加图 overlay-layer-b-rules.png 复核)。",
        "右缘大珊瑚礁岩(norm x850-1000 y650-800 一带)是东洋水域内的孔洞孤岛,四面环水不可达,不单独设结构区域;记录以免复审误判为遗漏。",
        "'东北水道'(候选 comp #10, norm x602-692 y712-832)对照原图复审:实为带岩点的苔脊(陆上),仅南缘一线亮水低于栅格下限——从水域排除,东北叶瓣经此苔脊与主礁连通。",
      ],
    },
  };
}

// ── Layer A builder ───────────────────────────────────────────────────────

const VISUAL_CLASS_BY_SEMANTIC = {
  impassable_water: "water_blue",
  impassable_void: "void_black",
  impassable_structure: "structure_grey",
  standable_high_ground: "high_ground_top",
  cliff_edge: "cliff_rim",
  ramp_access: "ramp_opening",
  grass_sight: "foliage",
  ordinary_cover: "cover_rubble",
};

function buildLayerA(spec, rawBinding, measuredByRegion) {
  const partitions = rawBinding.regions.map((region) => ({
    partitionId: region.regionId,
    label: region.label,
    visualClass: VISUAL_CLASS_BY_SEMANTIC[region.semanticClass] || "unassigned",
    geometry: structuredClone(region.geometry),
    source: measuredByRegion[region.regionId]
      || { kind: "hand-authored", note: "hand-fitted against full-resolution crops (walls/cliffs/ramps follow the R6 precedent)" },
    reviewNote: region.reviewNote,
  }));
  const body = {
    schema: "starcraft_tmg_competitive_map_art_partition_v1",
    version: rawBinding.version,
    seedId: rawBinding.seedId,
    displayName: rawBinding.displayName,
    gameEra: rawBinding.gameEra,
    art: structuredClone(rawBinding.art),
    normalizedSpace: { width: 1000, height: 1000, origin: "bottom_left" },
    battlefield: structuredClone(rawBinding.battlefield),
    partitions,
    review: {
      authoredAt: REVIEW_DATE, author: REVIEW_AUTHOR,
      method: rawBinding.review.method,
      toolchain: "ticket-24-art-segmentation-v2.1.0 + ticket-24-slice-254r8-2-measure-kit-v1",
      candidateContoursOnly: "visual classes carry no rules semantics",
      ambiguities: [...rawBinding.review.ambiguities],
    },
    rulesSemanticsLayer: "separate: see the paired semantic-geometry binding",
    trainingTruth: false,
  };
  return { ...body, artPartitionHash: sha256Json(body) };
}

// ── Content emission ──────────────────────────────────────────────────────

function emitModule(constName, headerLines, data) {
  return `${headerLines.map((line) => `// ${line}`).join("\n")}

export const ${constName} = Object.freeze(${JSON.stringify(data, null, 2)});
`;
}

// ── Main ──────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const writeContent = args.includes("--write-content");
  const outIndex = args.indexOf("--out");
  const outRoot = outIndex >= 0 ? path.resolve(ROOT, args[outIndex + 1]) : DEFAULT_OUT;
  mkdirSync(outRoot, { recursive: true });

  const results = {};

  // Lost Temple (art-true + tabletop-adjusted)
  const ltRaw = buildLostTempleArtTrueRaw();
  const ltBinding = createOfficialCompetitiveMapSemanticGeometryBindingV1(ltRaw);
  const ltAdjusted = applyLtAdjustments(ltRaw);
  const ltAdjustedBinding = createOfficialCompetitiveMapSemanticGeometryBindingV1(
    ltAdjusted.raw);
  results["lost-temple"] = { raw: ltRaw, binding: ltBinding,
    adjustedRaw: ltAdjusted.raw, adjustedBinding: ltAdjustedBinding,
    adjustments: ltAdjusted.adjustments, measures: null };

  // Blue Storm + Abyssal Reef (measured)
  for (const [slug, spec, builder] of [
    ["blue-storm", BLUE_STORM_REVIEW, buildBlueStormRaw],
    ["abyssal-reef", ABYSSAL_REEF_REVIEW, buildAbyssalReefRaw],
  ]) {
    const measures = runMeasures(spec);
    const raw = builder(measures);
    const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
    results[slug] = { raw, binding, measures };
  }

  // Layer A records
  const layerA = {};
  for (const [slug, spec] of [["lost-temple", LOST_TEMPLE_REVIEW],
    ["blue-storm", BLUE_STORM_REVIEW], ["abyssal-reef", ABYSSAL_REEF_REVIEW]]) {
    const measuredByRegion = {};
    const measured = results[slug].measures;
    if (measured) {
      for (const measure of Object.values(measured)) {
        for (const { name, component } of measure.picked) {
          measuredByRegion[name] = {
            kind: "r8-2-measure",
            predicateSpec: measure.predicateText,
            componentIndex: component.index,
            componentCells: component.size,
            gridHash: measure.gridHash,
            epsilonUsed: component.epsilonUsed,
          };
        }
      }
    }
    layerA[slug] = buildLayerA(spec, results[slug].raw, measuredByRegion);
  }

  // Persist JSON sidecars for the report/gate.
  for (const slug of Object.keys(results)) {
    const dir = path.join(outRoot, slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "layer-a-art-partition.json"),
      JSON.stringify(layerA[slug], null, 2));
    writeFileSync(path.join(dir, "layer-b-binding.json"),
      JSON.stringify(results[slug].binding, null, 2));
  }
  mkdirSync(path.join(outRoot, "lost-temple"), { recursive: true });
  writeFileSync(path.join(outRoot, "lost-temple/tabletop-adjusted-binding.json"),
    JSON.stringify(results["lost-temple"].adjustedBinding, null, 2));
  writeFileSync(path.join(outRoot, "lost-temple/tabletop-adjustments.json"),
    JSON.stringify({
      schema: "starcraft_tmg_tabletop_adjustment_ledger_v1",
      version: "1.0.0",
      seedId: "sc1_lost_temple_v1",
      artTrueBindingHash: results["lost-temple"].binding.bindingHash,
      adjustedBindingHash: results["lost-temple"].adjustedBinding.bindingHash,
      policy: "display default stays art-true; rules certification runs on the adjusted variant (plan section 6)",
      adjustments: results["lost-temple"].adjustments,
      trainingTruth: false,
    }, null, 2));

  if (writeContent) {
    mkdirSync(CONTENT_DIR, { recursive: true });
    const files = {
      "lost-temple-art-partition-v2.mjs": emitModule(
        "LOST_TEMPLE_ART_PARTITION_V2",
        ["Ticket 24 / Slice 254-R8-2 — Lost Temple Layer A art partition",
          "(human-reviewed, art-true; visual classes only, no rules semantics).",
          "Generated deterministically by",
          "scripts/support/ticket-24-slice-254r8-2-poc-authoring-v1.mjs;",
          "regeneration must be byte-identical (drift guard in the slice gate)."],
        layerA["lost-temple"]),
      "lost-temple-semantic-geometry-v2.mjs": emitModule(
        "LOST_TEMPLE_SEMANTIC_GEOMETRY_V2",
        ["Ticket 24 / Slice 254-R8-2 — Lost Temple Layer B rules-semantics",
          "binding v2 (art-true): v1.1.0 mask-traced geometry confirmed against",
          "toolchain-v2 candidates, with recorded corrections C1 (southwest",
          "pools split into two measured bodies) and C2 (northwest water east",
          "arm pulled back to the transect-measured waterline).",
          "rulesAuthorityBeforeIntegration=false: Codex owns integration."],
        results["lost-temple"].raw),
      "lost-temple-semantic-geometry-v2-tabletop-adjusted.mjs": emitModule(
        "LOST_TEMPLE_SEMANTIC_GEOMETRY_V2_TABLETOP_ADJUSTED",
        ["Ticket 24 / Slice 254-R8-2 — Lost Temple tabletop-adjusted variant",
          "(plan section 6 first instance). Only the recorded adjustment edges",
          "move; art-true v2.0.0 stays the display default. The machine-readable",
          "adjustment ledger is lost-temple-tabletop-adjustments-v1.mjs."],
        results["lost-temple"].adjustedRaw),
      "lost-temple-tabletop-adjustments-v1.mjs": emitModule(
        "LOST_TEMPLE_TABLETOP_ADJUSTMENTS_V1",
        ["Ticket 24 / Slice 254-R8-2 — Lost Temple tabletop adjustment ledger.",
          "Each entry records region, edge, move and reason, signed by the",
          "reviewer. Any geometric widening not listed here is forbidden",
          "(no silent lane-widening)."],
        {
          schema: "starcraft_tmg_tabletop_adjustment_ledger_v1",
          version: "1.0.0",
          seedId: "sc1_lost_temple_v1",
          artTrueBindingHash: results["lost-temple"].binding.bindingHash,
          adjustedBindingHash: results["lost-temple"].adjustedBinding.bindingHash,
          policy: "display default stays art-true; rules certification runs on the adjusted variant (plan section 6)",
          adjustments: results["lost-temple"].adjustments,
          trainingTruth: false,
        }),
      "blue-storm-art-partition-v1.mjs": emitModule(
        "BLUE_STORM_ART_PARTITION_V1",
        ["Ticket 24 / Slice 254-R8-2 — Blue Storm Layer A art partition",
          "(human-reviewed measured partitions; visual classes only)."],
        layerA["blue-storm"]),
      "blue-storm-semantic-geometry-v2.mjs": emitModule(
        "BLUE_STORM_SEMANTIC_GEOMETRY_V2",
        ["Ticket 24 / Slice 254-R8-2 — Blue Storm Layer B rules-semantics",
          "binding v2 (art-true): measured platforms/voids/ridge bands with",
          "reviewed ramps and cliffs; no water, no grass on the ice world."],
        results["blue-storm"].raw),
      "abyssal-reef-art-partition-v1.mjs": emitModule(
        "ABYSSAL_REEF_ART_PARTITION_V1",
        ["Ticket 24 / Slice 254-R8-2 — Abyssal Reef Layer A art partition",
          "(human-reviewed measured partitions; visual classes only)."],
        layerA["abyssal-reef"]),
      "abyssal-reef-semantic-geometry-v2.mjs": emitModule(
        "ABYSSAL_REEF_SEMANTIC_GEOMETRY_V2",
        ["Ticket 24 / Slice 254-R8-2 — Abyssal Reef Layer B rules-semantics",
          "binding v2 (art-true): measured cyan water systems and rock",
          "barricade fissures; the art shows a single-level reef flat, so no",
          "standable high ground is authored (recorded ambiguity)."],
        results["abyssal-reef"].raw),
      "index-v1.mjs": emitModule(
        "R8_POC_SEMANTIC_GEOMETRY_BINDINGS",
        ["Ticket 24 / Slice 254-R8-2 — PoC index: the three human-reviewed",
          "art-true bindings plus the Lost Temple tabletop-adjusted variant.",
          "Kept apart from the 254-R7 index (the deprecated topology-anchor",
          "bindings remain registered there until R8-6 migration)."],
        {
          schema: "starcraft_tmg_r8_poc_semantic_geometry_index_v1",
          version: "1.0.0",
          bindings: [
            "lost-temple-semantic-geometry-v2.mjs",
            "lost-temple-semantic-geometry-v2-tabletop-adjusted.mjs",
            "blue-storm-semantic-geometry-v2.mjs",
            "abyssal-reef-semantic-geometry-v2.mjs",
          ],
          artPartitions: [
            "lost-temple-art-partition-v2.mjs",
            "blue-storm-art-partition-v1.mjs",
            "abyssal-reef-art-partition-v1.mjs",
          ],
          adjustmentLedgers: ["lost-temple-tabletop-adjustments-v1.mjs"],
          notes: "Layer A and Layer B are versioned separately; rulesAuthorityBeforeIntegration=false throughout; trainingTruth=false.",
          trainingTruth: false,
        }),
    };
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(path.join(CONTENT_DIR, name), content);
    }
  }

  console.log(JSON.stringify({ ok: true, outRoot: path.relative(ROOT, outRoot),
    maps: Object.keys(results),
    bindingHashes: Object.fromEntries(Object.entries(results)
      .map(([slug, entry]) => [slug, entry.binding.bindingHash])),
    adjustedBindingHash: results["lost-temple"].adjustedBinding.bindingHash,
    artPartitionHashes: Object.fromEntries(Object.entries(layerA)
      .map(([slug, entry]) => [slug, entry.artPartitionHash])),
    contentWritten: writeContent }, null, 2));
}

if (process.argv[1]
  && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((error) => {
    console.error(String(error?.stack || error));
    process.exitCode = 1;
  });
}
