// Ticket 24 / Slice 254-R8-4 — Circuit Breakers Layer B rules-semantics
// binding (art-true), human-reviewed. Generated deterministically by
// scripts/support/ticket-24-slice-254r8-4-map-authoring-v1.mjs;
// regeneration must be byte-identical (drift guard in the slice gate).

export const CIRCUIT_BREAKERS_SEMANTIC_GEOMETRY_V2 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
  "version": "2.0.0",
  "seedId": "sc1_circuit_breakers_v1",
  "displayName": "Circuit Breakers",
  "gameEra": "brood_war",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/brood-war/circuit-breakers-display-v2.png",
    "pixelSize": {
      "width": 1536,
      "height": 1024
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "da0724378d96c539a08ce2e66bf2f2369253cdfbffac3a2aca810b8221af2c74"
  },
  "normalizedSpace": {
    "width": 1000,
    "height": 1000,
    "origin": "bottom_left"
  },
  "battlefield": {
    "widthInches": 54,
    "heightInches": 36,
    "origin": "bottom_left"
  },
  "regions": [
    {
      "regionId": "platform_southwest",
      "label": "platform southwest",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate platforms: v >= 0.36 and s < 0.2 (light grey corner platforms)); component #0, 1365 cells",
      "reviewNote": "四角亮灰平台=主队高台,岩缘为崖,内角缺口为坡道。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              67.5,
              222.5
            ],
            [
              92.5,
              207.5
            ],
            [
              137.5,
              212.5
            ],
            [
              172.5,
              167.5
            ],
            [
              172.5,
              132.5
            ],
            [
              157.5,
              112.5
            ],
            [
              157.5,
              92.5
            ],
            [
              207.5,
              52.5
            ],
            [
              207.5,
              2.5
            ],
            [
              112.5,
              2.5
            ],
            [
              67.5,
              37.5
            ],
            [
              47.5,
              32.5
            ],
            [
              2.5,
              42.5
            ],
            [
              2.5,
              202.5
            ],
            [
              27.5,
              202.5
            ],
            [
              67.5,
              222.5
            ]
          ],
          [
            [
              42.5,
              147.5
            ],
            [
              42.5,
              97.5
            ],
            [
              52.5,
              77.5
            ],
            [
              32.5,
              102.5
            ],
            [
              42.5,
              147.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "platform_southwest_cliff_1",
      "label": "platform_southwest cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "platform_southwest",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            172.5,
            132.5
          ],
          [
            157.5,
            112.5
          ],
          [
            157.5,
            92.5
          ],
          [
            207.5,
            52.5
          ],
          [
            207.5,
            2.5
          ],
          [
            112.5,
            2.5
          ],
          [
            67.5,
            37.5
          ],
          [
            47.5,
            32.5
          ],
          [
            2.5,
            42.5
          ],
          [
            2.5,
            202.5
          ],
          [
            27.5,
            202.5
          ],
          [
            67.5,
            222.5
          ],
          [
            67.5,
            222.5
          ],
          [
            92.5,
            207.5
          ],
          [
            137.5,
            212.5
          ]
        ]
      }
    },
    {
      "regionId": "platform_southeast",
      "label": "platform southeast",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate platforms: v >= 0.36 and s < 0.2 (light grey corner platforms)); component #1, 1364 cells",
      "reviewNote": "四角亮灰平台=主队高台,岩缘为崖,内角缺口为坡道。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              942.5,
              222.5
            ],
            [
              962.5,
              207.5
            ],
            [
              997.5,
              202.5
            ],
            [
              997.5,
              42.5
            ],
            [
              927.5,
              32.5
            ],
            [
              892.5,
              2.5
            ],
            [
              797.5,
              2.5
            ],
            [
              792.5,
              52.5
            ],
            [
              842.5,
              92.5
            ],
            [
              842.5,
              112.5
            ],
            [
              827.5,
              132.5
            ],
            [
              832.5,
              172.5
            ],
            [
              852.5,
              187.5
            ],
            [
              857.5,
              207.5
            ],
            [
              902.5,
              207.5
            ],
            [
              942.5,
              222.5
            ]
          ],
          [
            [
              952.5,
              162.5
            ],
            [
              967.5,
              132.5
            ],
            [
              967.5,
              97.5
            ],
            [
              957.5,
              82.5
            ],
            [
              952.5,
              162.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "platform_southeast_cliff_1",
      "label": "platform_southeast cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "platform_southeast",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            902.5,
            207.5
          ],
          [
            942.5,
            222.5
          ],
          [
            942.5,
            222.5
          ],
          [
            962.5,
            207.5
          ],
          [
            997.5,
            202.5
          ],
          [
            997.5,
            42.5
          ],
          [
            927.5,
            32.5
          ],
          [
            892.5,
            2.5
          ],
          [
            797.5,
            2.5
          ],
          [
            792.5,
            52.5
          ],
          [
            842.5,
            92.5
          ],
          [
            842.5,
            112.5
          ],
          [
            827.5,
            132.5
          ]
        ]
      }
    },
    {
      "regionId": "platform_northwest",
      "label": "platform northwest",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate platforms: v >= 0.36 and s < 0.2 (light grey corner platforms)); component #2, 1107 cells",
      "reviewNote": "四角亮灰平台=主队高台,岩缘为崖,内角缺口为坡道。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              7.5,
              997.5
            ],
            [
              192.5,
              992.5
            ],
            [
              157.5,
              957.5
            ],
            [
              177.5,
              937.5
            ],
            [
              177.5,
              877.5
            ],
            [
              147.5,
              852.5
            ],
            [
              142.5,
              832.5
            ],
            [
              107.5,
              842.5
            ],
            [
              92.5,
              827.5
            ],
            [
              67.5,
              827.5
            ],
            [
              2.5,
              842.5
            ],
            [
              7.5,
              997.5
            ]
          ],
          [
            [
              52.5,
              957.5
            ],
            [
              72.5,
              952.5
            ],
            [
              42.5,
              937.5
            ],
            [
              47.5,
              877.5
            ],
            [
              42.5,
              882.5
            ],
            [
              37.5,
              887.5
            ],
            [
              32.5,
              932.5
            ],
            [
              52.5,
              957.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "platform_northwest_cliff_1",
      "label": "platform_northwest cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "platform_northwest",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            107.5,
            842.5
          ],
          [
            92.5,
            827.5
          ],
          [
            67.5,
            827.5
          ],
          [
            2.5,
            842.5
          ],
          [
            7.5,
            997.5
          ],
          [
            7.5,
            997.5
          ],
          [
            192.5,
            992.5
          ],
          [
            157.5,
            957.5
          ],
          [
            177.5,
            937.5
          ]
        ]
      }
    },
    {
      "regionId": "platform_northeast",
      "label": "platform northeast",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate platforms: v >= 0.36 and s < 0.2 (light grey corner platforms)); component #3, 1107 cells",
      "reviewNote": "四角亮灰平台=主队高台,岩缘为崖,内角缺口为坡道。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              812.5,
              997.5
            ],
            [
              992.5,
              997.5
            ],
            [
              997.5,
              842.5
            ],
            [
              972.5,
              842.5
            ],
            [
              952.5,
              827.5
            ],
            [
              862.5,
              832.5
            ],
            [
              827.5,
              872.5
            ],
            [
              827.5,
              937.5
            ],
            [
              842.5,
              957.5
            ],
            [
              807.5,
              987.5
            ],
            [
              807.5,
              992.5
            ],
            [
              812.5,
              997.5
            ]
          ],
          [
            [
              947.5,
              957.5
            ],
            [
              967.5,
              937.5
            ],
            [
              967.5,
              902.5
            ],
            [
              952.5,
              877.5
            ],
            [
              957.5,
              937.5
            ],
            [
              947.5,
              957.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "platform_northeast_cliff_1",
      "label": "platform_northeast cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "platform_northeast",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            827.5,
            937.5
          ],
          [
            842.5,
            957.5
          ],
          [
            807.5,
            987.5
          ],
          [
            807.5,
            992.5
          ],
          [
            812.5,
            997.5
          ],
          [
            812.5,
            997.5
          ],
          [
            992.5,
            997.5
          ],
          [
            997.5,
            842.5
          ],
          [
            972.5,
            842.5
          ],
          [
            952.5,
            827.5
          ]
        ]
      }
    },
    {
      "regionId": "dirt_north",
      "label": "dirt north",
      "semanticClass": "ordinary_cover",
      "rulesSemantics": "passable_light_cover",
      "artEvidence": "measured (predicate dirt: h in [10,30] and s >= 0.12 and v in [0.10,0.25] (brown dirt patches)); component #0, 979 cells",
      "reviewNote": "南北两处地面锈褐泥地为轻掩体;侧台上的褐顶并入平台本体(覆盖×可站叠合违约,不单列)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              467.5,
              202.5
            ],
            [
              497.5,
              182.5
            ],
            [
              537.5,
              202.5
            ],
            [
              557.5,
              182.5
            ],
            [
              542.5,
              152.5
            ],
            [
              577.5,
              122.5
            ],
            [
              577.5,
              52.5
            ],
            [
              572.5,
              47.5
            ],
            [
              567.5,
              52.5
            ],
            [
              562.5,
              57.5
            ],
            [
              557.5,
              52.5
            ],
            [
              552.5,
              47.5
            ],
            [
              552.5,
              2.5
            ],
            [
              452.5,
              2.5
            ],
            [
              447.5,
              7.5
            ],
            [
              447.5,
              12.5
            ],
            [
              457.5,
              32.5
            ],
            [
              422.5,
              52.5
            ],
            [
              422.5,
              122.5
            ],
            [
              462.5,
              152.5
            ],
            [
              447.5,
              182.5
            ],
            [
              467.5,
              202.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "dirt_south",
      "label": "dirt south",
      "semanticClass": "ordinary_cover",
      "rulesSemantics": "passable_light_cover",
      "artEvidence": "measured (predicate dirt: h in [10,30] and s >= 0.12 and v in [0.10,0.25] (brown dirt patches)); component #1, 813 cells",
      "reviewNote": "南北两处地面锈褐泥地为轻掩体;侧台上的褐顶并入平台本体(覆盖×可站叠合违约,不单列)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              467.5,
              997.5
            ],
            [
              562.5,
              997.5
            ],
            [
              567.5,
              992.5
            ],
            [
              572.5,
              987.5
            ],
            [
              572.5,
              917.5
            ],
            [
              547.5,
              897.5
            ],
            [
              562.5,
              862.5
            ],
            [
              537.5,
              837.5
            ],
            [
              502.5,
              862.5
            ],
            [
              472.5,
              842.5
            ],
            [
              442.5,
              857.5
            ],
            [
              457.5,
              897.5
            ],
            [
              427.5,
              912.5
            ],
            [
              427.5,
              987.5
            ],
            [
              467.5,
              997.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "central_deck",
      "label": "Central raised deck",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "central deck boulder rim inner edge, full view + rim crops orig(280-760,200-480); four rim bridges/gates measured",
      "reviewNote": "台体沿巨石缘内沿手绘;中央暗色电纹为视觉纹理(visual_only)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              245,
              795
            ],
            [
              740,
              795
            ],
            [
              750,
              748
            ],
            [
              750,
              252
            ],
            [
              740,
              205
            ],
            [
              260,
              205
            ],
            [
              245,
              252
            ]
          ]
        ]
      }
    },
    {
      "regionId": "west_deck",
      "label": "West side deck",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "west side platform: dark top (measured v<0.09 comp, bbox norm x2-202 y362-532) plus its brown south half (dirt comp x47-237 y442-602); rim crop orig(200-480,420-620)",
      "reviewNote": "整台为一个可站高台;褐顶不另设掩体(叠合约束)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              12,
              592
            ],
            [
              222,
              592
            ],
            [
              235,
              372
            ],
            [
              215,
              362
            ],
            [
              18,
              362
            ],
            [
              5,
              585
            ]
          ]
        ]
      }
    },
    {
      "regionId": "east_deck",
      "label": "East side deck",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "east side platform: measured dark top bbox norm x797-992 y362-522 plus brown south half x757-947 y442-602",
      "reviewNote": "同西台。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              768,
              592
            ],
            [
              988,
              592
            ],
            [
              997,
              372
            ],
            [
              977,
              362
            ],
            [
              772,
              362
            ],
            [
              762,
              585
            ]
          ]
        ]
      }
    },
    {
      "regionId": "central_deck_rim_north",
      "label": "central deck north rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "north rim band; the measured N bridge breaks it at norm (221-326,688-742)",
      "reviewNote": "",
      "linkedRegionId": "central_deck",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            245,
            795
          ],
          [
            740,
            795
          ],
          [
            750,
            748
          ]
        ]
      }
    },
    {
      "regionId": "central_deck_rim_south",
      "label": "central deck south rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "south rim band; S gap measured at norm (501-560,209-248)",
      "reviewNote": "",
      "linkedRegionId": "central_deck",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            245,
            252
          ],
          [
            260,
            205
          ],
          [
            740,
            205
          ],
          [
            750,
            252
          ]
        ]
      }
    },
    {
      "regionId": "central_deck_rim_east",
      "label": "central deck east rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "east rim band; E bridge measured at norm (703-755,707-756)",
      "reviewNote": "",
      "linkedRegionId": "central_deck",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            750,
            748
          ],
          [
            750,
            252
          ]
        ]
      }
    },
    {
      "regionId": "central_deck_rim_west",
      "label": "central deck west rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "west rim band; W gate pending overlay review (est. norm (230-260,264-311))",
      "reviewNote": "",
      "linkedRegionId": "central_deck",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            245,
            748
          ],
          [
            245,
            252
          ]
        ]
      }
    },
    {
      "regionId": "west_deck_rim",
      "label": "west deck rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "west deck rim band; gate at norm (189-228,400-444)",
      "reviewNote": "",
      "linkedRegionId": "west_deck",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            5,
            585
          ],
          [
            18,
            362
          ],
          [
            215,
            362
          ],
          [
            235,
            372
          ],
          [
            222,
            592
          ],
          [
            12,
            592
          ],
          [
            5,
            585
          ]
        ]
      }
    },
    {
      "regionId": "east_deck_rim",
      "label": "east deck rim",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "east deck rim band; gate est. mirrored from the west deck",
      "reviewNote": "",
      "linkedRegionId": "east_deck",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            762,
            585
          ],
          [
            772,
            362
          ],
          [
            977,
            362
          ],
          [
            997,
            372
          ],
          [
            988,
            592
          ],
          [
            768,
            592
          ],
          [
            762,
            585
          ]
        ]
      }
    },
    {
      "regionId": "ramp_deck_north",
      "label": "central deck north bridge",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "twin metal bridge plates with a dark gate, orig(340-500,265-320)",
      "reviewNote": "",
      "linkedRegionId": "central_deck",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            250,
            742
          ],
          [
            300,
            688
          ]
        ],
        "widthNormalized": 70,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_deck_east",
      "label": "central deck east bridge",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "twin bridge plates, orig(1080-1160,250-300)",
      "reviewNote": "",
      "linkedRegionId": "central_deck",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            755,
            730
          ],
          [
            750,
            707
          ]
        ],
        "widthNormalized": 60,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_deck_south",
      "label": "central deck south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "south rim gap, orig(770-860,770-810)",
      "reviewNote": "",
      "linkedRegionId": "central_deck",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            530,
            209
          ],
          [
            530,
            248
          ]
        ],
        "widthNormalized": 60,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_deck_west",
      "label": "central deck west gate",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "west rim gate, est. norm (230-260,264-311), pending overlay review",
      "reviewNote": "",
      "linkedRegionId": "central_deck",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            245,
            290
          ],
          [
            245,
            264
          ]
        ],
        "widthNormalized": 60,
        "connects": [
          "ground",
          "high"
        ]
      }
    },
    {
      "regionId": "ramp_west_deck_gate",
      "label": "west deck gate",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "gate in the west deck rim, orig(290-350,570-615)",
      "reviewNote": "",
      "linkedRegionId": "west_deck",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            200,
            400
          ],
          [
            208,
            444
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
      "regionId": "ramp_east_deck_gate",
      "label": "east deck gate",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "mirrored gate est. on the east deck rim, pending overlay review",
      "reviewNote": "",
      "linkedRegionId": "east_deck",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            797,
            400
          ],
          [
            790,
            444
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
      "regionId": "ramp_sw_inner",
      "label": "SW platform inner ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "inner-corner rim gap facing the centre, reviewed from the full view",
      "reviewNote": "",
      "linkedRegionId": "platform_southwest",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            160,
            159
          ],
          [
            205.5,
            190.5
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
      "regionId": "ramp_se_inner",
      "label": "SE platform inner ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "inner-corner rim gap",
      "reviewNote": "",
      "linkedRegionId": "platform_southeast",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            844.5,
            163.5
          ],
          [
            800.5,
            196.5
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
      "regionId": "ramp_nw_inner",
      "label": "NW platform inner ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "inner-corner rim gap",
      "reviewNote": "",
      "linkedRegionId": "platform_northwest",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            163,
            882
          ],
          [
            216,
            866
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
      "regionId": "ramp_ne_inner",
      "label": "NE platform inner ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "inner-corner rim gap",
      "reviewNote": "",
      "linkedRegionId": "platform_northeast",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            838,
            883.5
          ],
          [
            800,
            843.5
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
      "暗色基调压缩严重:中央台体与周边暗带同色系,台缘按巨石缘内沿手绘(±16 容差);中央暗色电纹为视觉纹理不设区域。",
      "本图无大面积纯黑裂谷:暗色 v<0.09 实测体即两侧台的暗色台面(可站)与两条暗地面带(可通行,不设区域);桥/门处微小影袋低于栅格下限,排除并记录。",
      "两侧台的南侧褐顶并入平台本体,不设掩体(覆盖×可站叠合约束);南北两处地面泥地为 ordinary_cover。",
      "中央台西门与东台门按镜像估计放置,叠加图复核标记 pending review;桥板本身不单独设区。"
    ]
  }
});
