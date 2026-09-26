// Ticket 24 / Slice 254-R8-4 — Whirlwind Layer B rules-semantics
// binding (art-true), human-reviewed. Generated deterministically by
// scripts/support/ticket-24-slice-254r8-4-map-authoring-v1.mjs;
// regeneration must be byte-identical (drift guard in the slice gate).

export const WHIRLWIND_SEMANTIC_GEOMETRY_V2 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
  "version": "2.0.0",
  "seedId": "sc2_whirlwind_v1",
  "displayName": "Whirlwind",
  "gameEra": "starcraft_2",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/starcraft-2/whirlwind-display-v1.png",
    "pixelSize": {
      "width": 1774,
      "height": 887
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "43fb4aa47d2ed08804a92bf7713cad8134df508d509e99605db18f740f579f2e"
  },
  "normalizedSpace": {
    "width": 1000,
    "height": 1000,
    "origin": "bottom_left"
  },
  "battlefield": {
    "widthInches": 72,
    "heightInches": 36,
    "origin": "bottom_left"
  },
  "regions": [
    {
      "regionId": "trees_southeast_band",
      "label": "trees southeast band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #0, 363 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              787.5,
              142.5
            ],
            [
              792.5,
              127.5
            ],
            [
              782.5,
              102.5
            ],
            [
              802.5,
              87.5
            ],
            [
              802.5,
              52.5
            ],
            [
              837.5,
              22.5
            ],
            [
              862.5,
              52.5
            ],
            [
              867.5,
              52.5
            ],
            [
              872.5,
              52.5
            ],
            [
              887.5,
              27.5
            ],
            [
              907.5,
              17.5
            ],
            [
              957.5,
              97.5
            ],
            [
              987.5,
              127.5
            ],
            [
              992.5,
              127.5
            ],
            [
              997.5,
              127.5
            ],
            [
              997.5,
              107.5
            ],
            [
              962.5,
              82.5
            ],
            [
              932.5,
              17.5
            ],
            [
              927.5,
              22.5
            ],
            [
              892.5,
              7.5
            ],
            [
              867.5,
              27.5
            ],
            [
              862.5,
              2.5
            ],
            [
              812.5,
              2.5
            ],
            [
              812.5,
              22.5
            ],
            [
              782.5,
              62.5
            ],
            [
              792.5,
              77.5
            ],
            [
              792.5,
              82.5
            ],
            [
              787.5,
              87.5
            ],
            [
              767.5,
              77.5
            ],
            [
              752.5,
              32.5
            ],
            [
              732.5,
              27.5
            ],
            [
              752.5,
              72.5
            ],
            [
              782.5,
              102.5
            ],
            [
              777.5,
              132.5
            ],
            [
              782.5,
              137.5
            ],
            [
              787.5,
              142.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_southwest_band",
      "label": "trees southwest band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #1, 354 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              197.5,
              827.5
            ],
            [
              202.5,
              822.5
            ],
            [
              202.5,
              817.5
            ],
            [
              192.5,
              792.5
            ],
            [
              197.5,
              787.5
            ],
            [
              202.5,
              787.5
            ],
            [
              227.5,
              797.5
            ],
            [
              237.5,
              782.5
            ],
            [
              217.5,
              777.5
            ],
            [
              212.5,
              772.5
            ],
            [
              207.5,
              767.5
            ],
            [
              207.5,
              742.5
            ],
            [
              187.5,
              737.5
            ],
            [
              152.5,
              697.5
            ],
            [
              157.5,
              642.5
            ],
            [
              167.5,
              627.5
            ],
            [
              142.5,
              627.5
            ],
            [
              147.5,
              577.5
            ],
            [
              132.5,
              597.5
            ],
            [
              127.5,
              652.5
            ],
            [
              112.5,
              677.5
            ],
            [
              117.5,
              702.5
            ],
            [
              137.5,
              712.5
            ],
            [
              137.5,
              727.5
            ],
            [
              182.5,
              762.5
            ],
            [
              182.5,
              797.5
            ],
            [
              172.5,
              817.5
            ],
            [
              197.5,
              827.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_south_edge",
      "label": "trees south edge",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #2, 315 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              7.5,
              127.5
            ],
            [
              47.5,
              117.5
            ],
            [
              62.5,
              37.5
            ],
            [
              97.5,
              7.5
            ],
            [
              127.5,
              52.5
            ],
            [
              142.5,
              52.5
            ],
            [
              177.5,
              7.5
            ],
            [
              152.5,
              2.5
            ],
            [
              147.5,
              7.5
            ],
            [
              142.5,
              12.5
            ],
            [
              147.5,
              27.5
            ],
            [
              132.5,
              32.5
            ],
            [
              107.5,
              2.5
            ],
            [
              77.5,
              2.5
            ],
            [
              72.5,
              22.5
            ],
            [
              67.5,
              22.5
            ],
            [
              62.5,
              22.5
            ],
            [
              52.5,
              2.5
            ],
            [
              27.5,
              12.5
            ],
            [
              7.5,
              2.5
            ],
            [
              2.5,
              27.5
            ],
            [
              17.5,
              52.5
            ],
            [
              7.5,
              67.5
            ],
            [
              47.5,
              27.5
            ],
            [
              52.5,
              27.5
            ],
            [
              57.5,
              32.5
            ],
            [
              47.5,
              77.5
            ],
            [
              2.5,
              107.5
            ],
            [
              7.5,
              127.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_west_south_band",
      "label": "trees west south band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #3, 248 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              37.5,
              732.5
            ],
            [
              52.5,
              732.5
            ],
            [
              67.5,
              717.5
            ],
            [
              52.5,
              697.5
            ],
            [
              77.5,
              687.5
            ],
            [
              47.5,
              637.5
            ],
            [
              17.5,
              617.5
            ],
            [
              27.5,
              592.5
            ],
            [
              7.5,
              582.5
            ],
            [
              7.5,
              607.5
            ],
            [
              12.5,
              612.5
            ],
            [
              17.5,
              617.5
            ],
            [
              7.5,
              632.5
            ],
            [
              7.5,
              712.5
            ],
            [
              27.5,
              717.5
            ],
            [
              37.5,
              732.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_centre_band",
      "label": "trees centre band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #4, 211 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              507.5,
              592.5
            ],
            [
              537.5,
              542.5
            ],
            [
              537.5,
              507.5
            ],
            [
              512.5,
              467.5
            ],
            [
              487.5,
              467.5
            ],
            [
              482.5,
              472.5
            ],
            [
              482.5,
              477.5
            ],
            [
              487.5,
              482.5
            ],
            [
              492.5,
              487.5
            ],
            [
              472.5,
              502.5
            ],
            [
              472.5,
              542.5
            ],
            [
              507.5,
              592.5
            ]
          ],
          [
            [
              502.5,
              557.5
            ],
            [
              507.5,
              552.5
            ],
            [
              512.5,
              547.5
            ],
            [
              517.5,
              507.5
            ],
            [
              492.5,
              537.5
            ],
            [
              502.5,
              557.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_west_band",
      "label": "trees west band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #5, 209 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              32.5,
              442.5
            ],
            [
              57.5,
              402.5
            ],
            [
              72.5,
              412.5
            ],
            [
              72.5,
              367.5
            ],
            [
              27.5,
              312.5
            ],
            [
              2.5,
              332.5
            ],
            [
              17.5,
              362.5
            ],
            [
              2.5,
              377.5
            ],
            [
              2.5,
              392.5
            ],
            [
              37.5,
              352.5
            ],
            [
              42.5,
              372.5
            ],
            [
              27.5,
              387.5
            ],
            [
              32.5,
              417.5
            ],
            [
              22.5,
              432.5
            ],
            [
              32.5,
              442.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_south_centre_west",
      "label": "trees south centre west",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #6, 200 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              312.5,
              637.5
            ],
            [
              332.5,
              637.5
            ],
            [
              357.5,
              622.5
            ],
            [
              372.5,
              597.5
            ],
            [
              372.5,
              572.5
            ],
            [
              322.5,
              537.5
            ],
            [
              277.5,
              542.5
            ],
            [
              272.5,
              547.5
            ],
            [
              277.5,
              552.5
            ],
            [
              312.5,
              562.5
            ],
            [
              337.5,
              597.5
            ],
            [
              312.5,
              622.5
            ],
            [
              312.5,
              637.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_north_centre_band",
      "label": "trees north centre band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #8, 178 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              522.5,
              262.5
            ],
            [
              542.5,
              237.5
            ],
            [
              517.5,
              202.5
            ],
            [
              552.5,
              152.5
            ],
            [
              557.5,
              117.5
            ],
            [
              537.5,
              92.5
            ],
            [
              532.5,
              92.5
            ],
            [
              527.5,
              92.5
            ],
            [
              517.5,
              112.5
            ],
            [
              522.5,
              192.5
            ],
            [
              512.5,
              217.5
            ],
            [
              522.5,
              262.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_northwest_edge",
      "label": "trees northwest edge",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #9, 171 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              202.5,
              997.5
            ],
            [
              272.5,
              992.5
            ],
            [
              247.5,
              962.5
            ],
            [
              262.5,
              937.5
            ],
            [
              252.5,
              922.5
            ],
            [
              232.5,
              922.5
            ],
            [
              217.5,
              952.5
            ],
            [
              197.5,
              967.5
            ],
            [
              202.5,
              997.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_south_midwest",
      "label": "trees south midwest",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #10, 151 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              212.5,
              142.5
            ],
            [
              242.5,
              82.5
            ],
            [
              227.5,
              77.5
            ],
            [
              202.5,
              42.5
            ],
            [
              212.5,
              7.5
            ],
            [
              192.5,
              2.5
            ],
            [
              202.5,
              17.5
            ],
            [
              187.5,
              27.5
            ],
            [
              187.5,
              52.5
            ],
            [
              207.5,
              97.5
            ],
            [
              212.5,
              142.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_south_midwest_2",
      "label": "trees south midwest 2",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #11, 148 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              367.5,
              147.5
            ],
            [
              367.5,
              87.5
            ],
            [
              382.5,
              52.5
            ],
            [
              362.5,
              37.5
            ],
            [
              387.5,
              22.5
            ],
            [
              392.5,
              17.5
            ],
            [
              397.5,
              12.5
            ],
            [
              392.5,
              7.5
            ],
            [
              342.5,
              47.5
            ],
            [
              357.5,
              67.5
            ],
            [
              327.5,
              82.5
            ],
            [
              347.5,
              102.5
            ],
            [
              367.5,
              147.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_south_centre_band",
      "label": "trees south centre band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #13, 130 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              407.5,
              817.5
            ],
            [
              412.5,
              792.5
            ],
            [
              427.5,
              777.5
            ],
            [
              422.5,
              717.5
            ],
            [
              407.5,
              742.5
            ],
            [
              402.5,
              737.5
            ],
            [
              402.5,
              732.5
            ],
            [
              382.5,
              732.5
            ],
            [
              357.5,
              752.5
            ],
            [
              362.5,
              772.5
            ],
            [
              372.5,
              752.5
            ],
            [
              387.5,
              757.5
            ],
            [
              397.5,
              742.5
            ],
            [
              402.5,
              742.5
            ],
            [
              407.5,
              747.5
            ],
            [
              397.5,
              767.5
            ],
            [
              407.5,
              817.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_west_mid_band",
      "label": "trees west mid band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #14, 126 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              197.5,
              932.5
            ],
            [
              212.5,
              932.5
            ],
            [
              222.5,
              912.5
            ],
            [
              222.5,
              837.5
            ],
            [
              182.5,
              852.5
            ],
            [
              182.5,
              867.5
            ],
            [
              207.5,
              892.5
            ],
            [
              187.5,
              912.5
            ],
            [
              197.5,
              932.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_northeast_band",
      "label": "trees northeast band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #15, 125 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              807.5,
              757.5
            ],
            [
              817.5,
              742.5
            ],
            [
              832.5,
              752.5
            ],
            [
              852.5,
              742.5
            ],
            [
              877.5,
              697.5
            ],
            [
              892.5,
              687.5
            ],
            [
              892.5,
              667.5
            ],
            [
              872.5,
              657.5
            ],
            [
              877.5,
              627.5
            ],
            [
              862.5,
              647.5
            ],
            [
              872.5,
              677.5
            ],
            [
              857.5,
              707.5
            ],
            [
              827.5,
              737.5
            ],
            [
              812.5,
              737.5
            ],
            [
              807.5,
              742.5
            ],
            [
              802.5,
              747.5
            ],
            [
              802.5,
              752.5
            ],
            [
              807.5,
              757.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_southwest_corner",
      "label": "trees southwest corner",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #16, 122 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              12.5,
              997.5
            ],
            [
              37.5,
              997.5
            ],
            [
              42.5,
              977.5
            ],
            [
              62.5,
              997.5
            ],
            [
              77.5,
              987.5
            ],
            [
              62.5,
              972.5
            ],
            [
              62.5,
              957.5
            ],
            [
              42.5,
              972.5
            ],
            [
              37.5,
              967.5
            ],
            [
              32.5,
              962.5
            ],
            [
              37.5,
              942.5
            ],
            [
              12.5,
              942.5
            ],
            [
              2.5,
              967.5
            ],
            [
              2.5,
              987.5
            ],
            [
              7.5,
              992.5
            ],
            [
              12.5,
              997.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_centre_west_band",
      "label": "trees centre west band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #17, 122 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              382.5,
              347.5
            ],
            [
              402.5,
              327.5
            ],
            [
              392.5,
              297.5
            ],
            [
              397.5,
              267.5
            ],
            [
              377.5,
              262.5
            ],
            [
              372.5,
              267.5
            ],
            [
              367.5,
              272.5
            ],
            [
              352.5,
              262.5
            ],
            [
              352.5,
              267.5
            ],
            [
              352.5,
              272.5
            ],
            [
              377.5,
              292.5
            ],
            [
              357.5,
              312.5
            ],
            [
              382.5,
              347.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_north_mid_band",
      "label": "trees north mid band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #18, 112 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              787.5,
              912.5
            ],
            [
              787.5,
              877.5
            ],
            [
              807.5,
              862.5
            ],
            [
              807.5,
              887.5
            ],
            [
              827.5,
              852.5
            ],
            [
              802.5,
              857.5
            ],
            [
              767.5,
              817.5
            ],
            [
              767.5,
              892.5
            ],
            [
              787.5,
              912.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_west_centre_band",
      "label": "trees west centre band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #19, 112 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              127.5,
              422.5
            ],
            [
              147.5,
              392.5
            ],
            [
              137.5,
              347.5
            ],
            [
              97.5,
              357.5
            ],
            [
              97.5,
              362.5
            ],
            [
              97.5,
              367.5
            ],
            [
              117.5,
              367.5
            ],
            [
              122.5,
              372.5
            ],
            [
              127.5,
              377.5
            ],
            [
              127.5,
              382.5
            ],
            [
              122.5,
              387.5
            ],
            [
              97.5,
              392.5
            ],
            [
              102.5,
              417.5
            ],
            [
              117.5,
              412.5
            ],
            [
              122.5,
              417.5
            ],
            [
              127.5,
              422.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_southwest_edge",
      "label": "trees southwest edge",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #20, 109 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              227.5,
              47.5
            ],
            [
              242.5,
              37.5
            ],
            [
              262.5,
              47.5
            ],
            [
              322.5,
              47.5
            ],
            [
              327.5,
              42.5
            ],
            [
              332.5,
              37.5
            ],
            [
              317.5,
              22.5
            ],
            [
              302.5,
              37.5
            ],
            [
              277.5,
              32.5
            ],
            [
              242.5,
              2.5
            ],
            [
              222.5,
              27.5
            ],
            [
              227.5,
              47.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_east_centre_band",
      "label": "trees east centre band",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #21, 105 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              812.5,
              522.5
            ],
            [
              827.5,
              497.5
            ],
            [
              827.5,
              467.5
            ],
            [
              822.5,
              472.5
            ],
            [
              817.5,
              477.5
            ],
            [
              797.5,
              467.5
            ],
            [
              772.5,
              487.5
            ],
            [
              777.5,
              512.5
            ],
            [
              802.5,
              512.5
            ],
            [
              807.5,
              517.5
            ],
            [
              812.5,
              522.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_south_centre_2",
      "label": "trees south centre 2",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #22, 104 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              497.5,
              787.5
            ],
            [
              522.5,
              772.5
            ],
            [
              522.5,
              707.5
            ],
            [
              517.5,
              702.5
            ],
            [
              512.5,
              697.5
            ],
            [
              487.5,
              737.5
            ],
            [
              497.5,
              787.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "trees_south_centre_3",
      "label": "trees south centre 3",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate trees: v <= 0.28 and h in [60,110] and s >= 0.3 (dense dark jungle bands)); component #23, 102 cells",
      "reviewNote": "深色密林带=视线植被,不挡移动;东塘缘 comp#7 与水塘重叠排除,comp#12 排除。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              377.5,
              917.5
            ],
            [
              402.5,
              907.5
            ],
            [
              417.5,
              867.5
            ],
            [
              412.5,
              852.5
            ],
            [
              357.5,
              862.5
            ],
            [
              357.5,
              867.5
            ],
            [
              357.5,
              872.5
            ],
            [
              382.5,
              867.5
            ],
            [
              387.5,
              872.5
            ],
            [
              392.5,
              877.5
            ],
            [
              372.5,
              907.5
            ],
            [
              372.5,
              912.5
            ],
            [
              377.5,
              917.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "pond_west",
      "label": "west rock-rimmed pond",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "dark pond with rock rim in the west-centre grass, left-half crop orig (0-620,0-887)",
      "reviewNote": "岩缘暗水塘=不可通行水域。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              212,
              590
            ],
            [
              235,
              608
            ],
            [
              258,
              582
            ],
            [
              262,
              545
            ],
            [
              245,
              518
            ],
            [
              218,
              522
            ],
            [
              205,
              555
            ]
          ]
        ]
      }
    },
    {
      "regionId": "pond_east",
      "label": "east rock-rimmed pond",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "dark pond with rock rim in the east-centre grass, right-half crop orig (1154-1774,0-887)",
      "reviewNote": "岩缘暗水塘=不可通行水域。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              672,
              600
            ],
            [
              700,
              618
            ],
            [
              730,
              596
            ],
            [
              736,
              560
            ],
            [
              715,
              532
            ],
            [
              685,
              538
            ],
            [
              668,
              570
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_tl",
      "label": "top-left paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation of the paved plateau, left-half crop",
      "reviewNote": "手绘八边形近似,±16 容差。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              195,
              856
            ],
            [
              167,
              768
            ],
            [
              100,
              732
            ],
            [
              33,
              768
            ],
            [
              5,
              856
            ],
            [
              33,
              944
            ],
            [
              100,
              980
            ],
            [
              167,
              944
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_tml",
      "label": "top-mid-left paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation, left-half crop",
      "reviewNote": "手绘八边形近似。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              388,
              850
            ],
            [
              364,
              765
            ],
            [
              305,
              730
            ],
            [
              246,
              765
            ],
            [
              222,
              850
            ],
            [
              246,
              935
            ],
            [
              305,
              970
            ],
            [
              364,
              935
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_tmr",
      "label": "top-mid-right paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation, full view",
      "reviewNote": "手绘八边形近似。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              778,
              856
            ],
            [
              752,
              768
            ],
            [
              688,
              732
            ],
            [
              624,
              768
            ],
            [
              598,
              856
            ],
            [
              624,
              944
            ],
            [
              688,
              980
            ],
            [
              752,
              944
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_tr",
      "label": "top-right paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation, right-half crop",
      "reviewNote": "手绘八边形近似。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              990,
              850
            ],
            [
              963,
              758
            ],
            [
              897,
              720
            ],
            [
              831,
              758
            ],
            [
              804,
              850
            ],
            [
              831,
              942
            ],
            [
              897,
              980
            ],
            [
              963,
              942
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_ml",
      "label": "mid-left paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation, left-half crop",
      "reviewNote": "手绘八边形近似。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              188,
              550
            ],
            [
              162,
              458
            ],
            [
              100,
              420
            ],
            [
              38,
              458
            ],
            [
              12,
              550
            ],
            [
              38,
              642
            ],
            [
              100,
              680
            ],
            [
              162,
              642
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_mr",
      "label": "mid-right paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation, right-half crop",
      "reviewNote": "手绘八边形近似。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              991,
              530
            ],
            [
              965,
              434
            ],
            [
              903,
              394
            ],
            [
              841,
              434
            ],
            [
              815,
              530
            ],
            [
              841,
              626
            ],
            [
              903,
              666
            ],
            [
              965,
              626
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_bl",
      "label": "bottom-left paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation, left-half crop; p1 deployment sits on this platform",
      "reviewNote": "手绘八边形近似。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              203,
              190
            ],
            [
              174,
              94
            ],
            [
              105,
              54
            ],
            [
              36,
              94
            ],
            [
              7,
              190
            ],
            [
              36,
              286
            ],
            [
              105,
              326
            ],
            [
              174,
              286
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_bml",
      "label": "bottom-mid-left paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation, left-half crop",
      "reviewNote": "手绘八边形近似。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              383,
              184
            ],
            [
              359,
              95
            ],
            [
              300,
              58
            ],
            [
              241,
              95
            ],
            [
              217,
              184
            ],
            [
              241,
              273
            ],
            [
              300,
              310
            ],
            [
              359,
              273
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_bmr",
      "label": "bottom-mid-right paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation, right-half crop",
      "reviewNote": "手绘八边形近似。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              786,
              190
            ],
            [
              760,
              101
            ],
            [
              698,
              64
            ],
            [
              636,
              101
            ],
            [
              610,
              190
            ],
            [
              636,
              279
            ],
            [
              698,
              316
            ],
            [
              760,
              279
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_br",
      "label": "bottom-right paved plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon approximation, right-half crop",
      "reviewNote": "手绘八边形近似。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              991,
              190
            ],
            [
              964,
              94
            ],
            [
              898,
              54
            ],
            [
              832,
              94
            ],
            [
              805,
              190
            ],
            [
              832,
              286
            ],
            [
              898,
              326
            ],
            [
              964,
              286
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_tc",
      "label": "top-centre partial plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon clipped by the image top edge, full view",
      "reviewNote": "图缘截断平台,钳位。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              557,
              940
            ],
            [
              539,
              862
            ],
            [
              495,
              830
            ],
            [
              451,
              862
            ],
            [
              433,
              940
            ],
            [
              451,
              1000
            ],
            [
              495,
              1000
            ],
            [
              539,
              1000
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plat_bc",
      "label": "bottom-centre partial plateau",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "octagon clipped by the image bottom edge, full view",
      "reviewNote": "图缘截断平台,钳位。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              557,
              60
            ],
            [
              539,
              0
            ],
            [
              495,
              0
            ],
            [
              451,
              0
            ],
            [
              433,
              60
            ],
            [
              451,
              138
            ],
            [
              495,
              170
            ],
            [
              539,
              138
            ]
          ]
        ]
      }
    },
    {
      "regionId": "ramp_ptl_se",
      "label": "TL plateau SE gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "dirt strip through the rocky rim on the southeast face, left-half crop",
      "reviewNote": "",
      "linkedRegionId": "plat_tl",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            190,
            735
          ],
          [
            160,
            758
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_ptml_south",
      "label": "TML plateau south gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the southwest face",
      "reviewNote": "",
      "linkedRegionId": "plat_tml",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            225,
            750
          ],
          [
            255,
            775
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_ptmr_south",
      "label": "TMR plateau south gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the south face",
      "reviewNote": "",
      "linkedRegionId": "plat_tmr",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            688,
            715
          ],
          [
            688,
            745
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_ptr_west",
      "label": "TR plateau west gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the west face, right-half crop",
      "reviewNote": "",
      "linkedRegionId": "plat_tr",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            785,
            800
          ],
          [
            815,
            800
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_ptr_south",
      "label": "TR plateau south gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the south face",
      "reviewNote": "",
      "linkedRegionId": "plat_tr",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            860,
            700
          ],
          [
            870,
            735
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pml_northeast",
      "label": "ML plateau NE gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap toward the ruin spur on the northeast face",
      "reviewNote": "",
      "linkedRegionId": "plat_ml",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            185,
            595
          ],
          [
            160,
            570
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pml_south",
      "label": "ML plateau south gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "dirt strip on the south face",
      "reviewNote": "",
      "linkedRegionId": "plat_ml",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            100,
            395
          ],
          [
            100,
            425
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pmr_west",
      "label": "MR plateau west gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the west face, right-half crop",
      "reviewNote": "",
      "linkedRegionId": "plat_mr",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            810,
            526
          ],
          [
            845,
            526
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pbl_north",
      "label": "BL plateau north gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "dirt strip on the north face, left-half crop",
      "reviewNote": "",
      "linkedRegionId": "plat_bl",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            96,
            350
          ],
          [
            96,
            320
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pbl_east",
      "label": "BL plateau east gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the east face",
      "reviewNote": "",
      "linkedRegionId": "plat_bl",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            215,
            205
          ],
          [
            180,
            210
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pbml_north",
      "label": "BML plateau north gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the north face",
      "reviewNote": "",
      "linkedRegionId": "plat_bml",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            270,
            335
          ],
          [
            270,
            310
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pbmr_north",
      "label": "BMR plateau north gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the north face",
      "reviewNote": "",
      "linkedRegionId": "plat_bmr",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            733,
            375
          ],
          [
            733,
            340
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pbr_northwest",
      "label": "BR plateau NW gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the northwest face, right-half crop",
      "reviewNote": "",
      "linkedRegionId": "plat_br",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            805,
            365
          ],
          [
            835,
            345
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_ptc_south",
      "label": "TC plateau south gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the south face (platform clipped by image edge)",
      "reviewNote": "",
      "linkedRegionId": "plat_tc",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            495,
            815
          ],
          [
            495,
            845
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pbc_north",
      "label": "BC plateau north gate ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the north face (platform clipped by image edge)",
      "reviewNote": "",
      "linkedRegionId": "plat_bc",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            495,
            195
          ],
          [
            495,
            165
          ]
        ],
        "widthNormalized": 55,
        "connects": [
          "ground",
          "high"
        ]
      }
    }
  ],
  "runtimePixelInferenceAllowed": false,
  "rulesAuthorityBeforeIntegration": false,
  "trainingTruth": false,
  "review": {
    "authoredAt": "2026-09-24",
    "author": "kimi-project-d-ui-lead",
    "method": "cv_candidate_human_reviewed_r8-4",
    "runtimePixelInference": false,
    "contourToleranceNormalized": 16,
    "sourceTopologyAnchors": [],
    "ambiguities": [
      "平台铺装与草地同色系(h 60-95,s 0.23-0.55 双边重叠),测量不可分,12 座平台全部手绘八边形近似,±16 容差;图缘两座为截断平台。",
      "坡道位置按半图全分辨率裁片上缘墙破口/土条判读;未确认破口未声明,门禁探针验证每条声明坡道的合法性。",
      "平台上的废墟附舌/蓝色晶矿斑点按装饰处理,未设区域;马蹄形小石墙与中心小岩簇测量未达组件下限(rocks 谓词 0 组件),记录为装饰。",
      "密林带谓词与水塘暗色像素相近,水塘手绘优先,重叠风险由 pick 审查。"
    ]
  }
});
