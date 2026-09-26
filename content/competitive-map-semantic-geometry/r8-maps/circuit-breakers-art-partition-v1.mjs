// Ticket 24 / Slice 254-R8-4 — Circuit Breakers Layer A art partition
// (human-reviewed measured partitions; visual classes only).

export const CIRCUIT_BREAKERS_ART_PARTITION_V1 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_art_partition_v1",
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
  "partitions": [
    {
      "partitionId": "platform_southwest",
      "label": "platform southwest",
      "visualClass": "high_ground_top",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.36 and s < 0.2 (light grey corner platforms)",
        "componentIndex": 0,
        "componentCells": 1365,
        "gridHash": "f9def94a8a51fb075eed0310a4eeb22c95b34091c1fe63ec670df508acbe573e",
        "epsilonUsed": 6
      },
      "reviewNote": "四角亮灰平台=主队高台,岩缘为崖,内角缺口为坡道。"
    },
    {
      "partitionId": "platform_southwest_cliff_1",
      "label": "platform_southwest cliff 1",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.36 and s < 0.2 (light grey corner platforms)",
        "componentIndex": 0,
        "componentCells": 1365,
        "gridHash": "f9def94a8a51fb075eed0310a4eeb22c95b34091c1fe63ec670df508acbe573e",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "platform_southeast",
      "label": "platform southeast",
      "visualClass": "high_ground_top",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.36 and s < 0.2 (light grey corner platforms)",
        "componentIndex": 1,
        "componentCells": 1364,
        "gridHash": "f9def94a8a51fb075eed0310a4eeb22c95b34091c1fe63ec670df508acbe573e",
        "epsilonUsed": 6
      },
      "reviewNote": "四角亮灰平台=主队高台,岩缘为崖,内角缺口为坡道。"
    },
    {
      "partitionId": "platform_southeast_cliff_1",
      "label": "platform_southeast cliff 1",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.36 and s < 0.2 (light grey corner platforms)",
        "componentIndex": 1,
        "componentCells": 1364,
        "gridHash": "f9def94a8a51fb075eed0310a4eeb22c95b34091c1fe63ec670df508acbe573e",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "platform_northwest",
      "label": "platform northwest",
      "visualClass": "high_ground_top",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.36 and s < 0.2 (light grey corner platforms)",
        "componentIndex": 2,
        "componentCells": 1107,
        "gridHash": "f9def94a8a51fb075eed0310a4eeb22c95b34091c1fe63ec670df508acbe573e",
        "epsilonUsed": 6
      },
      "reviewNote": "四角亮灰平台=主队高台,岩缘为崖,内角缺口为坡道。"
    },
    {
      "partitionId": "platform_northwest_cliff_1",
      "label": "platform_northwest cliff 1",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.36 and s < 0.2 (light grey corner platforms)",
        "componentIndex": 2,
        "componentCells": 1107,
        "gridHash": "f9def94a8a51fb075eed0310a4eeb22c95b34091c1fe63ec670df508acbe573e",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "platform_northeast",
      "label": "platform northeast",
      "visualClass": "high_ground_top",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.36 and s < 0.2 (light grey corner platforms)",
        "componentIndex": 3,
        "componentCells": 1107,
        "gridHash": "f9def94a8a51fb075eed0310a4eeb22c95b34091c1fe63ec670df508acbe573e",
        "epsilonUsed": 6
      },
      "reviewNote": "四角亮灰平台=主队高台,岩缘为崖,内角缺口为坡道。"
    },
    {
      "partitionId": "platform_northeast_cliff_1",
      "label": "platform_northeast cliff 1",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v >= 0.36 and s < 0.2 (light grey corner platforms)",
        "componentIndex": 3,
        "componentCells": 1107,
        "gridHash": "f9def94a8a51fb075eed0310a4eeb22c95b34091c1fe63ec670df508acbe573e",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "dirt_north",
      "label": "dirt north",
      "visualClass": "cover_rubble",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [10,30] and s >= 0.12 and v in [0.10,0.25] (brown dirt patches)",
        "componentIndex": 0,
        "componentCells": 979,
        "gridHash": "100f2483d75957d14fea8ac342f0b8b3d8c9cde4114cff1d3d3908bad83b01d6",
        "epsilonUsed": 6
      },
      "reviewNote": "南北两处地面锈褐泥地为轻掩体;侧台上的褐顶并入平台本体(覆盖×可站叠合违约,不单列)。"
    },
    {
      "partitionId": "dirt_south",
      "label": "dirt south",
      "visualClass": "cover_rubble",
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
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [10,30] and s >= 0.12 and v in [0.10,0.25] (brown dirt patches)",
        "componentIndex": 1,
        "componentCells": 813,
        "gridHash": "100f2483d75957d14fea8ac342f0b8b3d8c9cde4114cff1d3d3908bad83b01d6",
        "epsilonUsed": 6
      },
      "reviewNote": "南北两处地面锈褐泥地为轻掩体;侧台上的褐顶并入平台本体(覆盖×可站叠合违约,不单列)。"
    },
    {
      "partitionId": "central_deck",
      "label": "Central raised deck",
      "visualClass": "high_ground_top",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "台体沿巨石缘内沿手绘;中央暗色电纹为视觉纹理(visual_only)。"
    },
    {
      "partitionId": "west_deck",
      "label": "West side deck",
      "visualClass": "high_ground_top",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "整台为一个可站高台;褐顶不另设掩体(叠合约束)。"
    },
    {
      "partitionId": "east_deck",
      "label": "East side deck",
      "visualClass": "high_ground_top",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "同西台。"
    },
    {
      "partitionId": "central_deck_rim_north",
      "label": "central deck north rim",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "central_deck_rim_south",
      "label": "central deck south rim",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "central_deck_rim_east",
      "label": "central deck east rim",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "central_deck_rim_west",
      "label": "central deck west rim",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "west_deck_rim",
      "label": "west deck rim",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "east_deck_rim",
      "label": "east deck rim",
      "visualClass": "cliff_rim",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_deck_north",
      "label": "central deck north bridge",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_deck_east",
      "label": "central deck east bridge",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_deck_south",
      "label": "central deck south ramp",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_deck_west",
      "label": "central deck west gate",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_west_deck_gate",
      "label": "west deck gate",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_east_deck_gate",
      "label": "east deck gate",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_sw_inner",
      "label": "SW platform inner ramp",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_se_inner",
      "label": "SE platform inner ramp",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_nw_inner",
      "label": "NW platform inner ramp",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    },
    {
      "partitionId": "ramp_ne_inner",
      "label": "NE platform inner ramp",
      "visualClass": "ramp_opening",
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
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": ""
    }
  ],
  "review": {
    "authoredAt": "2026-09-24",
    "author": "kimi-project-d-ui-lead",
    "method": "cv_candidate_human_reviewed_r8-4",
    "toolchain": "ticket-24-slice-254r8-2-measure-kit-v1",
    "candidateContoursOnly": "visual classes carry no rules semantics",
    "ambiguities": [
      "暗色基调压缩严重:中央台体与周边暗带同色系,台缘按巨石缘内沿手绘(±16 容差);中央暗色电纹为视觉纹理不设区域。",
      "本图无大面积纯黑裂谷:暗色 v<0.09 实测体即两侧台的暗色台面(可站)与两条暗地面带(可通行,不设区域);桥/门处微小影袋低于栅格下限,排除并记录。",
      "两侧台的南侧褐顶并入平台本体,不设掩体(覆盖×可站叠合约束);南北两处地面泥地为 ordinary_cover。",
      "中央台西门与东台门按镜像估计放置,叠加图复核标记 pending review;桥板本身不单独设区。"
    ]
  },
  "rulesSemanticsLayer": "separate: see the paired semantic-geometry binding",
  "trainingTruth": false,
  "artPartitionHash": "4dd398bbd842aed52ff9ec0e46eaecd0f3192d1765ed54db3f5284a6a4dfb8a6"
});
