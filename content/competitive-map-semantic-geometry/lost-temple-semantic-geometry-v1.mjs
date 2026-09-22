// Ticket 24 / Slice 254-R3 — Lost Temple authored semantic-map geometry.
//
// This is a hand-authored and reviewed BUILD asset. Every ring below was drawn
// against offline palette/class maps of the paired art asset
// (`lost-temple-display-v2.png`, 1536x1024, generated-original art). Runtime
// computer vision is forbidden: nothing here is derived from pixels at
// runtime, and the paired Rules projection must consume this same normalized
// coordinate system. Coordinates are normalized [0,1000] x [0,1000], origin
// bottom-left (matching the topology catalogue); the art origin is top-left.
//
// Declared authoring tolerance: +/-16 normalized units (~24.6 px ~ 0.86 in),
// because the painterly art blends class boundaries with soft gradients.
// Uncertain contours are disclosed in `review.ambiguities` rather than
// sharpened dishonestly.

export const LOST_TEMPLE_SEMANTIC_GEOMETRY_BINDING_V1 = Object.freeze({
  schema: "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
  version: "1.0.0",
  seedId: "sc1_lost_temple_v1",
  displayName: "Lost Temple",
  gameEra: "brood_war",
  art: Object.freeze({
    assetPath: "/assets/client/battlefield/maps/brood-war/lost-temple-display-v2.png",
    pixelSize: Object.freeze({ width: 1536, height: 1024 }),
    origin: "top_left",
    generatedOriginal: true,
  }),
  normalizedSpace: Object.freeze({ width: 1000, height: 1000, origin: "bottom_left" }),
  battlefield: Object.freeze({ widthInches: 54, heightInches: 36, origin: "bottom_left" }),
  review: Object.freeze({
    authoredAt: "2026-09-22",
    author: "kimi-project-d-ui-lead",
    method: "offline_palette_cluster_and_class_maps_reviewed_by_hand",
    runtimePixelInference: false,
    contourToleranceNormalized: 16,
    sourceTopologyAnchors: [
      "central_temple rectangle (500,500,180x120) sits on the art's central bare-dirt mound",
      "natural_cliffs rectangles (345,275) and (655,725) sit on visible dirt overlook shelves",
      "temple_axis ramps temple_ramp_s/temple_ramp_n become ground-high connectors on the mound",
    ],
    ambiguities: [
      "No unambiguous void region exists in the art; the near-black pixels are jungle shadow and stay inside the grass_sight jungle regions. A distinct void class can be carved later without changing this interface.",
      "The central temple plateau is rendered as a bare-dirt mound inside the central jungle ring rather than stone architecture; the standable high-ground ring follows the dirt edge and its summit extent is the least certain contour.",
      "Water/foliage/dirt boundaries are soft painterly gradients; each contour follows the dominant class boundary within the declared +/-16 normalized-unit tolerance.",
      "The small foliage patch at normalized (560-600, 80-160) in the south is isolated from the southwest jungle; it is absorbed into open ground rather than invented as its own region.",
      "The southwest water channel's west bank is overhung by jungle foliage (mixed dark pixels); the contested strip is authored as water — impassable wins over sight — within the declared tolerance.",
    ],
  }),
  regions: Object.freeze([
    // ── Impassable water (void-equivalent class for this art) ────────────
    Object.freeze({
      regionId: "north_lake",
      label: "North lake system",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[229, 1000], [354, 1000], [365, 969], [358, 922],
          [350, 875], [302, 859], [296, 836], [333, 820], [371, 805],
          [385, 789], [360, 773], [333, 766], [365, 742], [385, 719],
          [373, 703], [354, 692], [313, 672], [292, 664], [281, 676],
          [271, 688], [208, 692], [219, 711], [229, 726], [260, 734],
          [250, 750], [219, 766], [229, 781], [198, 797], [167, 812],
          [188, 828], [198, 852], [198, 883], [202, 914], [196, 945],
          [204, 977]]),
      ]) }),
      artEvidence: "water class cells rows 0-22 cols 16-37 of the 96x64 authoring grid: one connected northern water system",
      reviewNote: "The art's northern water is one connected system (a narrow waist near normalized (300, 840), not two pools); it touches the top board edge and is divided from the west lake at the channel neck near (157, 805).",
    }),
    Object.freeze({
      regionId: "west_lake",
      label: "West lake",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[0, 797], [42, 805], [94, 812], [135, 805],
          [146, 789], [156, 766], [135, 750], [115, 742], [94, 727],
          [63, 719], [31, 703], [10, 688], [0, 680]]),
      ]) }),
      artEvidence: "water class cells rows 12-21 cols 0-14",
      reviewNote: "Reaches the west board edge; separated from the north lake at the channel neck near normalized (157, 805) within the declared tolerance.",
    }),
    Object.freeze({
      regionId: "east_channel",
      label: "East water channel",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[698, 852], [740, 864], [781, 852], [812, 836],
          [844, 824], [875, 809], [906, 785], [937, 770], [969, 758],
          [990, 746], [990, 715], [965, 707], [937, 715], [917, 730],
          [896, 742], [879, 758], [865, 773], [854, 785], [823, 793],
          [781, 801], [740, 797], [719, 781], [708, 800], [700, 828]]),
      ]) }),
      artEvidence: "water class cells rows 8-20 cols 67-95 including the northeast arm to the right edge",
      reviewNote: "L-shaped: a west basin plus a northeast arm reaching the east board edge.",
    }),
    Object.freeze({
      regionId: "south_lake",
      label: "South lake",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[729, 469], [760, 453], [781, 430], [812, 406],
          [844, 391], [875, 375], [906, 359], [937, 344], [965, 328],
          [990, 305], [990, 289], [965, 277], [933, 273], [906, 281],
          [875, 289], [844, 285], [823, 270], [806, 246], [796, 211],
          [788, 164], [785, 117], [781, 70], [767, 31], [744, 14],
          [715, 24], [706, 66], [706, 117], [706, 164], [702, 211],
          [690, 238], [665, 250], [640, 262], [617, 277], [604, 305],
          [612, 332], [631, 355], [652, 379], [671, 402], [688, 434],
          [706, 457]]),
      ]) }),
      artEvidence: "water class cells rows 34-63 cols 56-95: neck, bulge, east lobe and a south tail nearing the bottom edge",
      reviewNote: "Largest water body; the east lobe touches the east board edge and the tail nearly reaches the south edge.",
    }),
    Object.freeze({
      regionId: "southwest_pool",
      label: "Southwest pools",
      semanticClass: "impassable_water",
      rulesSemantics: "blocks_movement_and_placement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[0, 328], [31, 326], [63, 314], [73, 297],
          [60, 281], [42, 270], [60, 262], [90, 258], [115, 254],
          [146, 252], [188, 246], [219, 234], [240, 215], [219, 199],
          [188, 191], [167, 168], [156, 141], [135, 137], [133, 172],
          [133, 203], [133, 219], [115, 226], [94, 234], [83, 248],
          [63, 258], [42, 262], [21, 254], [0, 254]]),
      ]) }),
      artEvidence: "water class cells rows 43-57 cols 0-23 (west pool plus southeast channel joined at a neck near (60, 262))",
      reviewNote: "A west pool and a southeast channel joined by a narrow neck; boundary follows the water class within tolerance.",
    }),

    // ── Standable high ground ────────────────────────────────────────────
    Object.freeze({
      regionId: "central_temple_plateau",
      label: "Central temple plateau",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[440, 553], [479, 561], [519, 553], [548, 529],
          [556, 506], [540, 483], [508, 471], [471, 471], [440, 485],
          [429, 508], [431, 531]]),
      ]) }),
      artEvidence: "bare-dirt mound cells rows 28-34 cols 41-54, ringed by jungle",
      reviewNote: "Follows the dirt edge of the mound; the topology's 180x120 rectangle over-claimed into jungle. Summit extent is the least certain contour (see ambiguities).",
    }),
    Object.freeze({
      regionId: "south_overlook",
      label: "South natural overlook",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[323, 303], [365, 311], [404, 297], [415, 273],
          [396, 250], [356, 240], [325, 248], [314, 273]]),
      ]) }),
      artEvidence: "dirt shelf cells rows 44-49 cols 30-40, matching topology anchor (345,275)",
      reviewNote: "Dirt shelf above the south natural; cliff rim faces south.",
    }),
    Object.freeze({
      regionId: "north_overlook",
      label: "North natural overlook",
      semanticClass: "standable_high_ground",
      rulesSemantics: "standable_high_ground_surface",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[617, 772], [656, 780], [696, 766], [717, 742],
          [706, 715], [675, 697], [637, 697], [617, 717], [608, 742]]),
      ]) }),
      artEvidence: "dirt shelf cells rows 14-20 cols 58-70, matching topology anchor (655,725)",
      reviewNote: "Dirt shelf above the north natural; cliff rim faces north.",
    }),

    // ── Cliff edges (linear elevation boundaries) ────────────────────────
    Object.freeze({
      regionId: "temple_rim_south",
      label: "Temple south cliff",
      semanticClass: "cliff_edge",
      rulesSemantics: "elevation_boundary_not_independently_blocking",
      geometry: Object.freeze({ kind: "polyline", path: Object.freeze([
        [440, 485], [471, 471], [508, 471], [540, 483],
      ]) }),
      linkedRegionId: "central_temple_plateau",
      artEvidence: "dark rim along the mound's southern dirt edge",
      reviewNote: "Elevation boundary of the plateau; crosses no ramp.",
    }),
    Object.freeze({
      regionId: "temple_rim_north",
      label: "Temple north cliff",
      semanticClass: "cliff_edge",
      rulesSemantics: "elevation_boundary_not_independently_blocking",
      geometry: Object.freeze({ kind: "polyline", path: Object.freeze([
        [440, 553], [479, 561], [519, 553], [548, 529],
      ]) }),
      linkedRegionId: "central_temple_plateau",
      artEvidence: "dark rim along the mound's northern dirt edge",
      reviewNote: "Elevation boundary of the plateau; crosses no ramp.",
    }),
    Object.freeze({
      regionId: "south_overlook_rim",
      label: "South overlook cliff",
      semanticClass: "cliff_edge",
      rulesSemantics: "elevation_boundary_not_independently_blocking",
      geometry: Object.freeze({ kind: "polyline", path: Object.freeze([
        [325, 248], [356, 240], [396, 250],
      ]) }),
      linkedRegionId: "south_overlook",
      artEvidence: "shadowed rim on the shelf's south face",
      reviewNote: "Faces the south natural approach.",
    }),
    Object.freeze({
      regionId: "north_overlook_rim",
      label: "North overlook cliff",
      semanticClass: "cliff_edge",
      rulesSemantics: "elevation_boundary_not_independently_blocking",
      geometry: Object.freeze({ kind: "polyline", path: Object.freeze([
        [617, 717], [637, 697], [675, 697], [706, 715],
      ]) }),
      linkedRegionId: "north_overlook",
      artEvidence: "shadowed rim on the shelf's north face",
      reviewNote: "Faces the north natural approach.",
    }),

    // ── Ramp / access connectors ─────────────────────────────────────────
    Object.freeze({
      regionId: "temple_ramp_south",
      label: "Temple south ramp",
      semanticClass: "ramp_access",
      rulesSemantics: "ground_to_high_connector",
      geometry: Object.freeze({ kind: "connector", path: Object.freeze([
        [492, 447], [494, 473],
      ]), widthNormalized: 34, connects: Object.freeze(["ground", "high"]) }),
      linkedRegionId: "central_temple_plateau",
      artEvidence: "dirt ramp texture on the mound's south face; matches topology portal temple_ramp_s",
      reviewNote: "Southern ground-to-plateau connector on the temple axis.",
    }),
    Object.freeze({
      regionId: "temple_ramp_north",
      label: "Temple north ramp",
      semanticClass: "ramp_access",
      rulesSemantics: "ground_to_high_connector",
      geometry: Object.freeze({ kind: "connector", path: Object.freeze([
        [498, 559], [502, 589],
      ]), widthNormalized: 34, connects: Object.freeze(["ground", "high"]) }),
      linkedRegionId: "central_temple_plateau",
      artEvidence: "dirt ramp texture on the mound's north face; matches topology portal temple_ramp_n",
      reviewNote: "Northern ground-to-plateau connector on the temple axis.",
    }),
    Object.freeze({
      regionId: "south_overlook_ramp",
      label: "South overlook ramp",
      semanticClass: "ramp_access",
      rulesSemantics: "ground_to_high_connector",
      geometry: Object.freeze({ kind: "connector", path: Object.freeze([
        [362, 222], [360, 242],
      ]), widthNormalized: 26, connects: Object.freeze(["ground", "high"]) }),
      linkedRegionId: "south_overlook",
      artEvidence: "dirt break in the shelf's south rim",
      reviewNote: "Access from the south natural side.",
    }),
    Object.freeze({
      regionId: "north_overlook_ramp",
      label: "North overlook ramp",
      semanticClass: "ramp_access",
      rulesSemantics: "ground_to_high_connector",
      geometry: Object.freeze({ kind: "connector", path: Object.freeze([
        [600, 730], [614, 728],
      ]), widthNormalized: 26, connects: Object.freeze(["ground", "high"]) }),
      linkedRegionId: "north_overlook",
      artEvidence: "dirt break in the shelf's west rim",
      reviewNote: "Access from the west, toward the north natural approach lane.",
    }),

    // ── Grass / sight foliage ────────────────────────────────────────────
    Object.freeze({
      regionId: "northwest_jungle",
      label: "Northwest jungle",
      semanticClass: "grass_sight",
      rulesSemantics: "breaks_sight_does_not_block_movement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[0, 1000], [185, 1000], [186, 955], [180, 918],
          [180, 891], [167, 859], [135, 846], [94, 844], [52, 855],
          [21, 871], [0, 883]]),
      ]) }),
      artEvidence: "foliage class cells rows 0-11 cols 0-21",
      reviewNote: "Corner jungle mass; southeast edge fades softly toward the west lake.",
    }),
    Object.freeze({
      regionId: "northeast_jungle",
      label: "Northeast jungle",
      semanticClass: "grass_sight",
      rulesSemantics: "breaks_sight_does_not_block_movement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[740, 1000], [990, 1000], [990, 891], [975, 859],
          [948, 840], [906, 836], [865, 848], [823, 855], [781, 852],
          [750, 863], [733, 895], [729, 945]]),
      ]) }),
      artEvidence: "foliage class cells rows 0-12 cols 70-95",
      reviewNote: "Corner jungle mass above the east channel.",
    }),
    Object.freeze({
      regionId: "central_west_foliage",
      label: "Temple approach foliage (west)",
      semanticClass: "grass_sight",
      rulesSemantics: "breaks_sight_does_not_block_movement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[292, 652], [333, 660], [375, 645], [412, 617],
          [438, 582], [448, 543], [438, 504], [417, 473], [385, 449],
          [344, 434], [312, 430], [287, 449], [277, 488], [285, 527],
          [281, 566], [285, 609]]),
      ]) }),
      artEvidence: "foliage class cells rows 22-42 cols 27-45",
      reviewNote: "West half of the central jungle ring around the plateau.",
    }),
    Object.freeze({
      regionId: "central_east_foliage",
      label: "Temple approach foliage (east)",
      semanticClass: "grass_sight",
      rulesSemantics: "breaks_sight_does_not_block_movement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[573, 664], [615, 652], [646, 621], [667, 582],
          [675, 543], [665, 504], [644, 473], [612, 449], [581, 441],
          [562, 473], [554, 512], [562, 551], [554, 590], [560, 629]]),
      ]) }),
      artEvidence: "foliage class cells rows 21-40 cols 54-66",
      reviewNote: "East half of the central jungle ring around the plateau.",
    }),
    Object.freeze({
      regionId: "southwest_jungle",
      label: "Southwest jungle",
      semanticClass: "grass_sight",
      rulesSemantics: "breaks_sight_does_not_block_movement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[31, 234], [60, 238], [92, 230], [108, 205],
          [122, 168], [122, 129], [118, 90], [112, 59], [90, 40],
          [60, 26], [44, 33], [24, 64], [13, 111], [21, 158],
          [24, 205]]),
      ]) }),
      artEvidence: "foliage class cells rows 48-63 cols 2-18; the contested east bank strip is assigned to the water channel",
      reviewNote: "Corner jungle mass above the southwest pools; its east edge stops at the channel bank (see ambiguities).",
    }),
    Object.freeze({
      regionId: "southeast_jungle",
      label: "Southeast jungle",
      semanticClass: "grass_sight",
      rulesSemantics: "breaks_sight_does_not_block_movement",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[815, 230], [854, 240], [906, 232], [948, 211],
          [977, 180], [988, 141], [988, 94], [967, 55], [925, 31],
          [875, 26], [833, 41], [814, 80], [804, 127], [804, 174]]),
      ]) }),
      artEvidence: "foliage class cells rows 49-63 cols 77-95",
      reviewNote: "Corner jungle mass west of the south lake's east lobe.",
    }),

    // ── Ordinary cover ───────────────────────────────────────────────────
    Object.freeze({
      regionId: "west_island_shelf",
      label: "West shelf cover",
      semanticClass: "ordinary_cover",
      rulesSemantics: "passable_light_cover",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[0, 619], [42, 623], [83, 600], [102, 555],
          [92, 508], [81, 461], [52, 432], [21, 416], [0, 410]]),
      ]) }),
      artEvidence: "dirt shelf cells rows 24-39 cols 0-10 between the west lake and southwest pools",
      reviewNote: "The topology treated this pocket as visual-only island art; the art reads as open dirt shelf, so it is authored as passable light cover hemmed by water.",
    }),
    Object.freeze({
      regionId: "east_island_shelf",
      label: "East shelf cover",
      semanticClass: "ordinary_cover",
      rulesSemantics: "passable_light_cover",
      geometry: Object.freeze({ kind: "polygon", rings: Object.freeze([
        Object.freeze([[908, 541], [948, 545], [977, 521], [988, 482],
          [977, 443], [948, 414], [919, 400], [906, 432], [898, 471],
          [900, 510]]),
      ]) }),
      artEvidence: "dirt shelf cells rows 29-42 cols 86-95 between the east channel and the south lake lobe",
      reviewNote: "Eastern mirror of the west shelf; passable light cover.",
    }),
  ]),
  runtimePixelInferenceAllowed: false,
  rulesAuthorityBeforeIntegration: false,
  trainingTruth: false,
});
