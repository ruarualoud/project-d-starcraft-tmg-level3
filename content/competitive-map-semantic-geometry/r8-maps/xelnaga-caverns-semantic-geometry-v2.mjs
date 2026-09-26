// Ticket 24 / Slice 254-R8-4 — Xel'Naga Caverns Layer B rules-semantics
// binding (art-true), human-reviewed. Generated deterministically by
// scripts/support/ticket-24-slice-254r8-4-map-authoring-v1.mjs;
// regeneration must be byte-identical (drift guard in the slice gate).

export const XELNAGA_CAVERNS_SEMANTIC_GEOMETRY_V2 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
  "version": "2.0.0",
  "seedId": "sc2_xelnaga_caverns_v1",
  "displayName": "Xel'Naga Caverns",
  "gameEra": "starcraft_2",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/starcraft-2/xelnaga-caverns-display-v1.png",
    "pixelSize": {
      "width": 1254,
      "height": 1254
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "5345d0a9ca604ca2b3f224050c6fc1719359b4a492c353c1a04478ef8ae8f158"
  },
  "normalizedSpace": {
    "width": 1000,
    "height": 1000,
    "origin": "bottom_left"
  },
  "battlefield": {
    "widthInches": 36,
    "heightInches": 36,
    "origin": "bottom_left"
  },
  "regions": [
    {
      "regionId": "water_west_south_system",
      "label": "water west south system",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate water: h in [195,215] and s >= 0.55 (vibrant blue water)); component #0, 3771 cells",
      "reviewNote": "亮蓝水体:两侧边缘系统+中央菱形池+小圆池;池内石笋为已测孔洞。",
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
              277.5,
              997.5
            ],
            [
              272.5,
              982.5
            ],
            [
              237.5,
              962.5
            ],
            [
              207.5,
              957.5
            ],
            [
              177.5,
              977.5
            ],
            [
              157.5,
              977.5
            ],
            [
              122.5,
              942.5
            ],
            [
              97.5,
              942.5
            ],
            [
              92.5,
              937.5
            ],
            [
              87.5,
              932.5
            ],
            [
              92.5,
              877.5
            ],
            [
              62.5,
              847.5
            ],
            [
              42.5,
              847.5
            ],
            [
              47.5,
              822.5
            ],
            [
              37.5,
              802.5
            ],
            [
              82.5,
              767.5
            ],
            [
              92.5,
              742.5
            ],
            [
              67.5,
              717.5
            ],
            [
              72.5,
              687.5
            ],
            [
              32.5,
              642.5
            ],
            [
              32.5,
              627.5
            ],
            [
              52.5,
              607.5
            ],
            [
              52.5,
              582.5
            ],
            [
              32.5,
              562.5
            ],
            [
              32.5,
              547.5
            ],
            [
              62.5,
              517.5
            ],
            [
              97.5,
              527.5
            ],
            [
              107.5,
              497.5
            ],
            [
              92.5,
              482.5
            ],
            [
              92.5,
              467.5
            ],
            [
              117.5,
              422.5
            ],
            [
              157.5,
              387.5
            ],
            [
              157.5,
              372.5
            ],
            [
              142.5,
              362.5
            ],
            [
              117.5,
              372.5
            ],
            [
              97.5,
              352.5
            ],
            [
              92.5,
              352.5
            ],
            [
              87.5,
              357.5
            ],
            [
              82.5,
              352.5
            ],
            [
              77.5,
              347.5
            ],
            [
              82.5,
              322.5
            ],
            [
              42.5,
              292.5
            ],
            [
              42.5,
              272.5
            ],
            [
              62.5,
              252.5
            ],
            [
              47.5,
              217.5
            ],
            [
              67.5,
              197.5
            ],
            [
              67.5,
              172.5
            ],
            [
              47.5,
              152.5
            ],
            [
              52.5,
              127.5
            ],
            [
              77.5,
              117.5
            ],
            [
              102.5,
              87.5
            ],
            [
              102.5,
              72.5
            ],
            [
              152.5,
              32.5
            ],
            [
              232.5,
              72.5
            ],
            [
              262.5,
              107.5
            ],
            [
              267.5,
              87.5
            ],
            [
              357.5,
              7.5
            ],
            [
              402.5,
              22.5
            ],
            [
              437.5,
              22.5
            ],
            [
              517.5,
              82.5
            ],
            [
              527.5,
              67.5
            ],
            [
              542.5,
              67.5
            ],
            [
              542.5,
              47.5
            ],
            [
              567.5,
              22.5
            ],
            [
              557.5,
              2.5
            ],
            [
              317.5,
              2.5
            ],
            [
              292.5,
              27.5
            ],
            [
              277.5,
              27.5
            ],
            [
              257.5,
              2.5
            ],
            [
              242.5,
              2.5
            ],
            [
              207.5,
              32.5
            ],
            [
              172.5,
              7.5
            ],
            [
              152.5,
              7.5
            ],
            [
              132.5,
              22.5
            ],
            [
              107.5,
              2.5
            ],
            [
              37.5,
              7.5
            ],
            [
              32.5,
              57.5
            ],
            [
              2.5,
              72.5
            ],
            [
              37.5,
              107.5
            ],
            [
              12.5,
              132.5
            ],
            [
              2.5,
              162.5
            ],
            [
              12.5,
              222.5
            ],
            [
              17.5,
              227.5
            ],
            [
              22.5,
              232.5
            ],
            [
              2.5,
              257.5
            ],
            [
              17.5,
              282.5
            ],
            [
              2.5,
              332.5
            ],
            [
              37.5,
              357.5
            ],
            [
              27.5,
              392.5
            ],
            [
              12.5,
              407.5
            ],
            [
              12.5,
              447.5
            ],
            [
              42.5,
              472.5
            ],
            [
              2.5,
              527.5
            ],
            [
              2.5,
              587.5
            ],
            [
              12.5,
              602.5
            ],
            [
              2.5,
              662.5
            ],
            [
              12.5,
              692.5
            ],
            [
              37.5,
              702.5
            ],
            [
              2.5,
              732.5
            ],
            [
              2.5,
              762.5
            ],
            [
              22.5,
              782.5
            ],
            [
              22.5,
              802.5
            ],
            [
              2.5,
              817.5
            ],
            [
              17.5,
              907.5
            ],
            [
              22.5,
              912.5
            ],
            [
              27.5,
              917.5
            ],
            [
              27.5,
              922.5
            ],
            [
              27.5,
              927.5
            ],
            [
              2.5,
              942.5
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
          ],
          [
            [
              52.5,
              977.5
            ],
            [
              57.5,
              977.5
            ],
            [
              62.5,
              972.5
            ],
            [
              57.5,
              967.5
            ],
            [
              52.5,
              972.5
            ],
            [
              52.5,
              977.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "water_east_north_system",
      "label": "water east north system",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate water: h in [195,215] and s >= 0.55 (vibrant blue water)); component #1, 2667 cells",
      "reviewNote": "亮蓝水体:两侧边缘系统+中央菱形池+小圆池;池内石笋为已测孔洞。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              857.5,
              997.5
            ],
            [
              962.5,
              997.5
            ],
            [
              957.5,
              937.5
            ],
            [
              977.5,
              932.5
            ],
            [
              997.5,
              942.5
            ],
            [
              997.5,
              917.5
            ],
            [
              977.5,
              902.5
            ],
            [
              982.5,
              872.5
            ],
            [
              967.5,
              842.5
            ],
            [
              992.5,
              807.5
            ],
            [
              972.5,
              752.5
            ],
            [
              992.5,
              697.5
            ],
            [
              972.5,
              677.5
            ],
            [
              967.5,
              652.5
            ],
            [
              977.5,
              627.5
            ],
            [
              997.5,
              617.5
            ],
            [
              987.5,
              582.5
            ],
            [
              972.5,
              567.5
            ],
            [
              997.5,
              532.5
            ],
            [
              997.5,
              487.5
            ],
            [
              987.5,
              467.5
            ],
            [
              997.5,
              417.5
            ],
            [
              982.5,
              392.5
            ],
            [
              987.5,
              332.5
            ],
            [
              962.5,
              322.5
            ],
            [
              992.5,
              302.5
            ],
            [
              992.5,
              232.5
            ],
            [
              967.5,
              202.5
            ],
            [
              977.5,
              182.5
            ],
            [
              997.5,
              177.5
            ],
            [
              997.5,
              142.5
            ],
            [
              977.5,
              117.5
            ],
            [
              987.5,
              72.5
            ],
            [
              967.5,
              37.5
            ],
            [
              937.5,
              42.5
            ],
            [
              932.5,
              37.5
            ],
            [
              927.5,
              32.5
            ],
            [
              957.5,
              7.5
            ],
            [
              952.5,
              2.5
            ],
            [
              897.5,
              2.5
            ],
            [
              877.5,
              27.5
            ],
            [
              842.5,
              2.5
            ],
            [
              812.5,
              2.5
            ],
            [
              782.5,
              22.5
            ],
            [
              757.5,
              2.5
            ],
            [
              692.5,
              2.5
            ],
            [
              687.5,
              7.5
            ],
            [
              682.5,
              12.5
            ],
            [
              647.5,
              2.5
            ],
            [
              642.5,
              7.5
            ],
            [
              642.5,
              12.5
            ],
            [
              662.5,
              22.5
            ],
            [
              697.5,
              27.5
            ],
            [
              702.5,
              22.5
            ],
            [
              707.5,
              17.5
            ],
            [
              737.5,
              17.5
            ],
            [
              742.5,
              37.5
            ],
            [
              767.5,
              47.5
            ],
            [
              782.5,
              72.5
            ],
            [
              832.5,
              77.5
            ],
            [
              857.5,
              52.5
            ],
            [
              897.5,
              87.5
            ],
            [
              917.5,
              92.5
            ],
            [
              922.5,
              97.5
            ],
            [
              927.5,
              102.5
            ],
            [
              927.5,
              152.5
            ],
            [
              922.5,
              157.5
            ],
            [
              917.5,
              162.5
            ],
            [
              977.5,
              237.5
            ],
            [
              967.5,
              267.5
            ],
            [
              922.5,
              307.5
            ],
            [
              922.5,
              312.5
            ],
            [
              922.5,
              317.5
            ],
            [
              962.5,
              357.5
            ],
            [
              952.5,
              397.5
            ],
            [
              977.5,
              422.5
            ],
            [
              962.5,
              447.5
            ],
            [
              962.5,
              472.5
            ],
            [
              982.5,
              492.5
            ],
            [
              982.5,
              517.5
            ],
            [
              947.5,
              547.5
            ],
            [
              912.5,
              537.5
            ],
            [
              892.5,
              562.5
            ],
            [
              907.5,
              582.5
            ],
            [
              907.5,
              602.5
            ],
            [
              847.5,
              677.5
            ],
            [
              867.5,
              697.5
            ],
            [
              892.5,
              682.5
            ],
            [
              942.5,
              732.5
            ],
            [
              932.5,
              757.5
            ],
            [
              967.5,
              792.5
            ],
            [
              942.5,
              822.5
            ],
            [
              957.5,
              847.5
            ],
            [
              942.5,
              872.5
            ],
            [
              962.5,
              902.5
            ],
            [
              907.5,
              942.5
            ],
            [
              877.5,
              982.5
            ],
            [
              862.5,
              982.5
            ],
            [
              857.5,
              987.5
            ],
            [
              852.5,
              992.5
            ],
            [
              857.5,
              997.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "water_center_diamond",
      "label": "water center diamond",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate water: h in [195,215] and s >= 0.55 (vibrant blue water)); component #2, 530 cells",
      "reviewNote": "亮蓝水体:两侧边缘系统+中央菱形池+小圆池;池内石笋为已测孔洞。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              497.5,
              587.5
            ],
            [
              512.5,
              587.5
            ],
            [
              547.5,
              557.5
            ],
            [
              562.5,
              557.5
            ],
            [
              582.5,
              532.5
            ],
            [
              577.5,
              512.5
            ],
            [
              507.5,
              457.5
            ],
            [
              487.5,
              457.5
            ],
            [
              472.5,
              492.5
            ],
            [
              462.5,
              477.5
            ],
            [
              457.5,
              477.5
            ],
            [
              452.5,
              477.5
            ],
            [
              422.5,
              522.5
            ],
            [
              462.5,
              577.5
            ],
            [
              487.5,
              577.5
            ],
            [
              492.5,
              582.5
            ],
            [
              497.5,
              587.5
            ]
          ],
          [
            [
              507.5,
              582.5
            ],
            [
              512.5,
              562.5
            ],
            [
              507.5,
              562.5
            ],
            [
              502.5,
              562.5
            ],
            [
              507.5,
              582.5
            ]
          ],
          [
            [
              467.5,
              552.5
            ],
            [
              482.5,
              537.5
            ],
            [
              482.5,
              532.5
            ],
            [
              477.5,
              527.5
            ],
            [
              467.5,
              552.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "water_north_pool_east",
      "label": "water north pool east",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate water: h in [195,215] and s >= 0.55 (vibrant blue water)); component #3, 222 cells",
      "reviewNote": "亮蓝水体:两侧边缘系统+中央菱形池+小圆池;池内石笋为已测孔洞。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              657.5,
              997.5
            ],
            [
              707.5,
              997.5
            ],
            [
              717.5,
              977.5
            ],
            [
              732.5,
              997.5
            ],
            [
              822.5,
              992.5
            ],
            [
              782.5,
              967.5
            ],
            [
              757.5,
              972.5
            ],
            [
              732.5,
              937.5
            ],
            [
              712.5,
              957.5
            ],
            [
              692.5,
              957.5
            ],
            [
              657.5,
              997.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "water_north_pool_west",
      "label": "water north pool west",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate water: h in [195,215] and s >= 0.55 (vibrant blue water)); component #4, 113 cells",
      "reviewNote": "亮蓝水体:两侧边缘系统+中央菱形池+小圆池;池内石笋为已测孔洞。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              442.5,
              997.5
            ],
            [
              552.5,
              992.5
            ],
            [
              492.5,
              952.5
            ],
            [
              477.5,
              987.5
            ],
            [
              442.5,
              997.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "water_center_small_north",
      "label": "water center small north",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate water: h in [195,215] and s >= 0.55 (vibrant blue water)); component #6, 80 cells",
      "reviewNote": "亮蓝水体:两侧边缘系统+中央菱形池+小圆池;池内石笋为已测孔洞。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              402.5,
              312.5
            ],
            [
              427.5,
              287.5
            ],
            [
              417.5,
              262.5
            ],
            [
              377.5,
              277.5
            ],
            [
              402.5,
              312.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "water_center_small_south",
      "label": "water center small south",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate water: h in [195,215] and s >= 0.55 (vibrant blue water)); component #7, 74 cells",
      "reviewNote": "亮蓝水体:两侧边缘系统+中央菱形池+小圆池;池内石笋为已测孔洞。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              592.5,
              787.5
            ],
            [
              632.5,
              772.5
            ],
            [
              607.5,
              742.5
            ],
            [
              602.5,
              742.5
            ],
            [
              597.5,
              742.5
            ],
            [
              577.5,
              767.5
            ],
            [
              592.5,
              787.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_northwest",
      "label": "NW rim platform",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "TL corner glow-rimmed platform, full view",
      "reviewNote": "",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              97,
              880
            ],
            [
              122,
              898
            ],
            [
              157,
              862
            ],
            [
              145,
              800
            ],
            [
              120,
              780
            ],
            [
              97,
              785
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_west_mid",
      "label": "west-mid rim platform",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "west-mid glow-rimmed platform, full view",
      "reviewNote": "",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              97,
              690
            ],
            [
              120,
              700
            ],
            [
              148,
              665
            ],
            [
              143,
              633
            ],
            [
              110,
              628
            ],
            [
              97,
              640
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_northeast",
      "label": "NE rim platform",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "TR corner glow-rimmed platform, full view",
      "reviewNote": "",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              601,
              962
            ],
            [
              712,
              944
            ],
            [
              758,
              927
            ],
            [
              749,
              862
            ],
            [
              719,
              831
            ],
            [
              635,
              836
            ],
            [
              607,
              882
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_east_mid",
      "label": "east-mid rim platform",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "east-mid glow-rimmed platform, full view",
      "reviewNote": "",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              621,
              620
            ],
            [
              727,
              620
            ],
            [
              758,
              587
            ],
            [
              749,
              543
            ],
            [
              714,
              512
            ],
            [
              643,
              518
            ],
            [
              625,
              562
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_southeast",
      "label": "SE rim platform",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "BR corner glow-rimmed platform, full view",
      "reviewNote": "",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              605,
              420
            ],
            [
              727,
              420
            ],
            [
              758,
              387
            ],
            [
              749,
              333
            ],
            [
              714,
              304
            ],
            [
              633,
              311
            ],
            [
              612,
              352
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_northwest_rim",
      "label": "NW platform rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "glow rim; break at the south face (ramp)",
      "reviewNote": "",
      "linkedRegionId": "plateau_northwest",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            97,
            880
          ],
          [
            122,
            898
          ],
          [
            157,
            862
          ],
          [
            145,
            800
          ],
          [
            120,
            780
          ],
          [
            97,
            785
          ],
          [
            97,
            880
          ]
        ]
      }
    },
    {
      "regionId": "plateau_west_mid_rim",
      "label": "west-mid platform rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "glow rim; break at the east face",
      "reviewNote": "",
      "linkedRegionId": "plateau_west_mid",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            97,
            690
          ],
          [
            120,
            700
          ],
          [
            148,
            665
          ],
          [
            143,
            633
          ],
          [
            110,
            628
          ],
          [
            97,
            640
          ],
          [
            97,
            690
          ]
        ]
      }
    },
    {
      "regionId": "plateau_northeast_rim",
      "label": "NE platform rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "glow rim; break at the southwest face",
      "reviewNote": "",
      "linkedRegionId": "plateau_northeast",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            601,
            962
          ],
          [
            712,
            944
          ],
          [
            758,
            927
          ],
          [
            749,
            862
          ],
          [
            719,
            831
          ],
          [
            635,
            836
          ],
          [
            607,
            882
          ],
          [
            601,
            962
          ]
        ]
      }
    },
    {
      "regionId": "plateau_east_mid_rim",
      "label": "east-mid platform rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "glow rim; break at the southwest face",
      "reviewNote": "",
      "linkedRegionId": "plateau_east_mid",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            621,
            620
          ],
          [
            727,
            620
          ],
          [
            758,
            587
          ],
          [
            749,
            543
          ],
          [
            714,
            512
          ],
          [
            643,
            518
          ],
          [
            625,
            562
          ],
          [
            621,
            620
          ]
        ]
      }
    },
    {
      "regionId": "plateau_southeast_rim",
      "label": "SE platform rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "glow rim; break at the northwest face",
      "reviewNote": "",
      "linkedRegionId": "plateau_southeast",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            605,
            420
          ],
          [
            727,
            420
          ],
          [
            758,
            387
          ],
          [
            749,
            333
          ],
          [
            714,
            304
          ],
          [
            633,
            311
          ],
          [
            612,
            352
          ],
          [
            605,
            420
          ]
        ]
      }
    },
    {
      "regionId": "ramp_pnw_south",
      "label": "NW platform south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "glow-rim break on the east face (the south face opens onto the water bay — rejected by the gate probe)",
      "reviewNote": "",
      "linkedRegionId": "plateau_northwest",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            150,
            830
          ],
          [
            185,
            830
          ]
        ],
        "widthNormalized": 45,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pwm_east",
      "label": "west-mid platform east ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "glow-rim break on the east face",
      "reviewNote": "",
      "linkedRegionId": "plateau_west_mid",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            150,
            662
          ],
          [
            185,
            662
          ]
        ],
        "widthNormalized": 45,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pne_sw",
      "label": "NE platform SW ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "glow-rim break on the southwest face",
      "reviewNote": "",
      "linkedRegionId": "plateau_northeast",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            630,
            830
          ],
          [
            600,
            800
          ]
        ],
        "widthNormalized": 45,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pem_sw",
      "label": "east-mid platform SW ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "glow-rim break on the southwest face",
      "reviewNote": "",
      "linkedRegionId": "plateau_east_mid",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            640,
            512
          ],
          [
            615,
            490
          ]
        ],
        "widthNormalized": 45,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_pse_nw",
      "label": "SE platform NW ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "glow-rim break on the northwest face",
      "reviewNote": "",
      "linkedRegionId": "plateau_southeast",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            630,
            305
          ],
          [
            605,
            280
          ]
        ],
        "widthNormalized": 45,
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
      "外围六座暗青台与地面同色,轮廓按光缘手绘(±16 容差);若光缘仅为装饰描边而非高台缘,六台应整体降级——按缘影判为高台并记录备择。",
      "中央'亮灰台'复审判定为亮岩纹理/池缘结构而非可站高台(叠加图复核),全部删除;中央区保持开放洞底地面。",
      "棕褐岩丘与洞底同色簇,无法像素分离,按可见位置手配包络(±16 容差)。",
      "中央菱形池内石笋为实测孔洞;边缘水系在图边截断处贴边。",
      "西侧小池(comp #5, norm x272-377 y782-922,覆盖率 2.17 细薄)低于 0.25in 覆盖栅格可靠下限,显式排除并记录。",
      "中心微池(comp #8, norm x507-537 y222-287,覆盖率 2.13)同因排除。"
    ]
  }
});
