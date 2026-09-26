// Ticket 24 / Slice 254-R8-4 — Daybreak Layer A art partition
// (human-reviewed measured partitions; visual classes only).

export const DAYBREAK_ART_PARTITION_V1 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_art_partition_v1",
  "version": "2.0.0",
  "seedId": "sc2_daybreak_v1",
  "displayName": "Daybreak",
  "gameEra": "starcraft_2",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/starcraft-2/daybreak-display-v1.png",
    "pixelSize": {
      "width": 1536,
      "height": 1024
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "54fb2c23826fb774cf789bb8c07d2dce4d22621ff1d3596955c1ffe0249673f5"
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
      "partitionId": "lava_southwest_edge",
      "label": "lava southwest edge",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              22.5,
              997.5
            ],
            [
              57.5,
              997.5
            ],
            [
              67.5,
              972.5
            ],
            [
              47.5,
              972.5
            ],
            [
              22.5,
              952.5
            ],
            [
              12.5,
              882.5
            ],
            [
              12.5,
              857.5
            ],
            [
              62.5,
              817.5
            ],
            [
              62.5,
              792.5
            ],
            [
              42.5,
              812.5
            ],
            [
              27.5,
              812.5
            ],
            [
              22.5,
              832.5
            ],
            [
              2.5,
              852.5
            ],
            [
              2.5,
              947.5
            ],
            [
              22.5,
              967.5
            ],
            [
              22.5,
              997.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)",
        "componentIndex": 0,
        "componentCells": 219,
        "gridHash": "ce6f16122170c0ca408037b408e49f0415efd57152f0d15dd60766f48e3e0afe",
        "epsilonUsed": 6
      },
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "lava_west_edge",
      "label": "lava west edge",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              17.5,
              267.5
            ],
            [
              32.5,
              237.5
            ],
            [
              62.5,
              227.5
            ],
            [
              62.5,
              207.5
            ],
            [
              77.5,
              187.5
            ],
            [
              77.5,
              157.5
            ],
            [
              37.5,
              132.5
            ],
            [
              52.5,
              112.5
            ],
            [
              47.5,
              82.5
            ],
            [
              32.5,
              87.5
            ],
            [
              32.5,
              132.5
            ],
            [
              47.5,
              162.5
            ],
            [
              42.5,
              197.5
            ],
            [
              7.5,
              242.5
            ],
            [
              17.5,
              267.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)",
        "componentIndex": 1,
        "componentCells": 212,
        "gridHash": "ce6f16122170c0ca408037b408e49f0415efd57152f0d15dd60766f48e3e0afe",
        "epsilonUsed": 6
      },
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "lava_northeast_edge",
      "label": "lava northeast edge",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              972.5,
              72.5
            ],
            [
              972.5,
              2.5
            ],
            [
              952.5,
              2.5
            ],
            [
              942.5,
              22.5
            ],
            [
              917.5,
              7.5
            ],
            [
              912.5,
              22.5
            ],
            [
              922.5,
              62.5
            ],
            [
              927.5,
              67.5
            ],
            [
              932.5,
              67.5
            ],
            [
              947.5,
              57.5
            ],
            [
              972.5,
              72.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)",
        "componentIndex": 2,
        "componentCells": 143,
        "gridHash": "ce6f16122170c0ca408037b408e49f0415efd57152f0d15dd60766f48e3e0afe",
        "epsilonUsed": 6
      },
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "lava_southwest_2",
      "label": "lava southwest 2",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              87.5,
              747.5
            ],
            [
              122.5,
              722.5
            ],
            [
              107.5,
              707.5
            ],
            [
              72.5,
              702.5
            ],
            [
              57.5,
              682.5
            ],
            [
              37.5,
              682.5
            ],
            [
              32.5,
              677.5
            ],
            [
              27.5,
              672.5
            ],
            [
              2.5,
              677.5
            ],
            [
              52.5,
              697.5
            ],
            [
              72.5,
              717.5
            ],
            [
              72.5,
              737.5
            ],
            [
              87.5,
              747.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)",
        "componentIndex": 3,
        "componentCells": 122,
        "gridHash": "ce6f16122170c0ca408037b408e49f0415efd57152f0d15dd60766f48e3e0afe",
        "epsilonUsed": 6
      },
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "lava_south_center",
      "label": "lava south center",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              367.5,
              72.5
            ],
            [
              382.5,
              67.5
            ],
            [
              382.5,
              47.5
            ],
            [
              357.5,
              32.5
            ],
            [
              352.5,
              7.5
            ],
            [
              347.5,
              2.5
            ],
            [
              342.5,
              2.5
            ],
            [
              322.5,
              47.5
            ],
            [
              327.5,
              52.5
            ],
            [
              332.5,
              57.5
            ],
            [
              357.5,
              57.5
            ],
            [
              367.5,
              72.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)",
        "componentIndex": 4,
        "componentCells": 100,
        "gridHash": "ce6f16122170c0ca408037b408e49f0415efd57152f0d15dd60766f48e3e0afe",
        "epsilonUsed": 6
      },
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "lava_east_mid",
      "label": "lava east mid",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              992.5,
              372.5
            ],
            [
              997.5,
              297.5
            ],
            [
              982.5,
              297.5
            ],
            [
              957.5,
              342.5
            ],
            [
              992.5,
              372.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)",
        "componentIndex": 5,
        "componentCells": 86,
        "gridHash": "ce6f16122170c0ca408037b408e49f0415efd57152f0d15dd60766f48e3e0afe",
        "epsilonUsed": 6
      },
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "lava_northwest_edge",
      "label": "lava northwest edge",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              112.5,
              57.5
            ],
            [
              127.5,
              47.5
            ],
            [
              127.5,
              2.5
            ],
            [
              112.5,
              2.5
            ],
            [
              77.5,
              37.5
            ],
            [
              112.5,
              57.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)",
        "componentIndex": 6,
        "componentCells": 86,
        "gridHash": "ce6f16122170c0ca408037b408e49f0415efd57152f0d15dd60766f48e3e0afe",
        "epsilonUsed": 6
      },
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "lava_west_mid",
      "label": "lava west mid",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              62.5,
              502.5
            ],
            [
              77.5,
              492.5
            ],
            [
              82.5,
              467.5
            ],
            [
              37.5,
              447.5
            ],
            [
              32.5,
              472.5
            ],
            [
              52.5,
              482.5
            ],
            [
              62.5,
              502.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)",
        "componentIndex": 7,
        "componentCells": 78,
        "gridHash": "ce6f16122170c0ca408037b408e49f0415efd57152f0d15dd60766f48e3e0afe",
        "epsilonUsed": 6
      },
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "lava_south_center_2",
      "label": "lava south center 2",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              542.5,
              952.5
            ],
            [
              547.5,
              952.5
            ],
            [
              552.5,
              952.5
            ],
            [
              567.5,
              927.5
            ],
            [
              557.5,
              902.5
            ],
            [
              522.5,
              917.5
            ],
            [
              542.5,
              952.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)",
        "componentIndex": 8,
        "componentCells": 72,
        "gridHash": "ce6f16122170c0ca408037b408e49f0415efd57152f0d15dd60766f48e3e0afe",
        "epsilonUsed": 6
      },
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "pad_northwest_center",
      "label": "pad northwest center",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              202.5,
              332.5
            ],
            [
              247.5,
              292.5
            ],
            [
              267.5,
              307.5
            ],
            [
              307.5,
              292.5
            ],
            [
              312.5,
              277.5
            ],
            [
              302.5,
              252.5
            ],
            [
              322.5,
              237.5
            ],
            [
              317.5,
              202.5
            ],
            [
              347.5,
              147.5
            ],
            [
              332.5,
              127.5
            ],
            [
              332.5,
              97.5
            ],
            [
              272.5,
              52.5
            ],
            [
              242.5,
              67.5
            ],
            [
              227.5,
              47.5
            ],
            [
              222.5,
              47.5
            ],
            [
              217.5,
              47.5
            ],
            [
              177.5,
              87.5
            ],
            [
              142.5,
              72.5
            ],
            [
              122.5,
              82.5
            ],
            [
              92.5,
              122.5
            ],
            [
              92.5,
              137.5
            ],
            [
              107.5,
              152.5
            ],
            [
              97.5,
              197.5
            ],
            [
              152.5,
              247.5
            ],
            [
              157.5,
              282.5
            ],
            [
              182.5,
              317.5
            ],
            [
              202.5,
              322.5
            ],
            [
              197.5,
              327.5
            ],
            [
              202.5,
              332.5
            ]
          ],
          [
            [
              217.5,
              287.5
            ],
            [
              242.5,
              287.5
            ],
            [
              242.5,
              282.5
            ],
            [
              242.5,
              277.5
            ],
            [
              197.5,
              222.5
            ],
            [
              222.5,
              257.5
            ],
            [
              217.5,
              287.5
            ]
          ],
          [
            [
              192.5,
              212.5
            ],
            [
              207.5,
              192.5
            ],
            [
              182.5,
              187.5
            ],
            [
              157.5,
              157.5
            ],
            [
              192.5,
              212.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 0,
        "componentCells": 1895,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_northwest_center_cliff_1",
      "label": "pad_northwest_center cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            177.5,
            87.5
          ],
          [
            142.5,
            72.5
          ],
          [
            122.5,
            82.5
          ],
          [
            92.5,
            122.5
          ],
          [
            92.5,
            137.5
          ],
          [
            107.5,
            152.5
          ],
          [
            97.5,
            197.5
          ],
          [
            152.5,
            247.5
          ],
          [
            157.5,
            282.5
          ],
          [
            182.5,
            317.5
          ],
          [
            202.5,
            322.5
          ],
          [
            197.5,
            327.5
          ],
          [
            202.5,
            332.5
          ],
          [
            202.5,
            332.5
          ],
          [
            247.5,
            292.5
          ],
          [
            267.5,
            307.5
          ],
          [
            307.5,
            292.5
          ],
          [
            312.5,
            277.5
          ],
          [
            302.5,
            252.5
          ],
          [
            322.5,
            237.5
          ],
          [
            317.5,
            202.5
          ],
          [
            347.5,
            147.5
          ],
          [
            332.5,
            127.5
          ],
          [
            332.5,
            97.5
          ],
          [
            272.5,
            52.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 0,
        "componentCells": 1895,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_center_west",
      "label": "pad center west",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              337.5,
              797.5
            ],
            [
              357.5,
              782.5
            ],
            [
              332.5,
              752.5
            ],
            [
              337.5,
              712.5
            ],
            [
              352.5,
              697.5
            ],
            [
              337.5,
              687.5
            ],
            [
              357.5,
              672.5
            ],
            [
              352.5,
              657.5
            ],
            [
              357.5,
              652.5
            ],
            [
              362.5,
              647.5
            ],
            [
              377.5,
              652.5
            ],
            [
              402.5,
              627.5
            ],
            [
              407.5,
              607.5
            ],
            [
              457.5,
              577.5
            ],
            [
              487.5,
              542.5
            ],
            [
              467.5,
              532.5
            ],
            [
              452.5,
              547.5
            ],
            [
              437.5,
              547.5
            ],
            [
              367.5,
              612.5
            ],
            [
              357.5,
              597.5
            ],
            [
              352.5,
              597.5
            ],
            [
              347.5,
              602.5
            ],
            [
              342.5,
              597.5
            ],
            [
              337.5,
              592.5
            ],
            [
              327.5,
              572.5
            ],
            [
              332.5,
              567.5
            ],
            [
              337.5,
              567.5
            ],
            [
              352.5,
              577.5
            ],
            [
              357.5,
              557.5
            ],
            [
              327.5,
              532.5
            ],
            [
              327.5,
              487.5
            ],
            [
              377.5,
              427.5
            ],
            [
              397.5,
              422.5
            ],
            [
              377.5,
              387.5
            ],
            [
              357.5,
              397.5
            ],
            [
              342.5,
              392.5
            ],
            [
              332.5,
              442.5
            ],
            [
              327.5,
              447.5
            ],
            [
              322.5,
              447.5
            ],
            [
              312.5,
              437.5
            ],
            [
              267.5,
              492.5
            ],
            [
              272.5,
              507.5
            ],
            [
              292.5,
              502.5
            ],
            [
              297.5,
              507.5
            ],
            [
              302.5,
              512.5
            ],
            [
              302.5,
              517.5
            ],
            [
              302.5,
              522.5
            ],
            [
              272.5,
              547.5
            ],
            [
              297.5,
              602.5
            ],
            [
              292.5,
              622.5
            ],
            [
              302.5,
              647.5
            ],
            [
              297.5,
              652.5
            ],
            [
              292.5,
              657.5
            ],
            [
              272.5,
              652.5
            ],
            [
              247.5,
              677.5
            ],
            [
              217.5,
              662.5
            ],
            [
              187.5,
              662.5
            ],
            [
              112.5,
              592.5
            ],
            [
              112.5,
              562.5
            ],
            [
              92.5,
              537.5
            ],
            [
              87.5,
              537.5
            ],
            [
              82.5,
              537.5
            ],
            [
              72.5,
              562.5
            ],
            [
              37.5,
              587.5
            ],
            [
              37.5,
              617.5
            ],
            [
              62.5,
              647.5
            ],
            [
              82.5,
              657.5
            ],
            [
              107.5,
              642.5
            ],
            [
              112.5,
              647.5
            ],
            [
              117.5,
              652.5
            ],
            [
              137.5,
              652.5
            ],
            [
              167.5,
              687.5
            ],
            [
              192.5,
              687.5
            ],
            [
              207.5,
              707.5
            ],
            [
              237.5,
              697.5
            ],
            [
              262.5,
              732.5
            ],
            [
              287.5,
              747.5
            ],
            [
              282.5,
              752.5
            ],
            [
              277.5,
              757.5
            ],
            [
              282.5,
              777.5
            ],
            [
              337.5,
              797.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 1,
        "componentCells": 1786,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_center_west_cliff_1",
      "label": "pad_center_west cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            467.5,
            532.5
          ],
          [
            452.5,
            547.5
          ],
          [
            437.5,
            547.5
          ],
          [
            367.5,
            612.5
          ],
          [
            357.5,
            597.5
          ],
          [
            352.5,
            597.5
          ],
          [
            347.5,
            602.5
          ],
          [
            342.5,
            597.5
          ],
          [
            337.5,
            592.5
          ],
          [
            327.5,
            572.5
          ],
          [
            332.5,
            567.5
          ],
          [
            337.5,
            567.5
          ],
          [
            352.5,
            577.5
          ],
          [
            357.5,
            557.5
          ],
          [
            327.5,
            532.5
          ],
          [
            327.5,
            487.5
          ],
          [
            377.5,
            427.5
          ],
          [
            397.5,
            422.5
          ],
          [
            377.5,
            387.5
          ],
          [
            357.5,
            397.5
          ],
          [
            342.5,
            392.5
          ],
          [
            332.5,
            442.5
          ],
          [
            327.5,
            447.5
          ],
          [
            322.5,
            447.5
          ],
          [
            312.5,
            437.5
          ],
          [
            267.5,
            492.5
          ],
          [
            272.5,
            507.5
          ],
          [
            292.5,
            502.5
          ],
          [
            297.5,
            507.5
          ],
          [
            302.5,
            512.5
          ],
          [
            302.5,
            517.5
          ],
          [
            302.5,
            522.5
          ],
          [
            272.5,
            547.5
          ],
          [
            297.5,
            602.5
          ],
          [
            292.5,
            622.5
          ],
          [
            302.5,
            647.5
          ],
          [
            297.5,
            652.5
          ],
          [
            292.5,
            657.5
          ],
          [
            272.5,
            652.5
          ],
          [
            247.5,
            677.5
          ],
          [
            217.5,
            662.5
          ],
          [
            187.5,
            662.5
          ],
          [
            112.5,
            592.5
          ],
          [
            112.5,
            562.5
          ],
          [
            92.5,
            537.5
          ],
          [
            87.5,
            537.5
          ],
          [
            82.5,
            537.5
          ],
          [
            72.5,
            562.5
          ],
          [
            37.5,
            587.5
          ],
          [
            37.5,
            617.5
          ],
          [
            62.5,
            647.5
          ],
          [
            82.5,
            657.5
          ],
          [
            107.5,
            642.5
          ],
          [
            112.5,
            647.5
          ],
          [
            117.5,
            652.5
          ],
          [
            137.5,
            652.5
          ],
          [
            167.5,
            687.5
          ],
          [
            192.5,
            687.5
          ],
          [
            207.5,
            707.5
          ],
          [
            237.5,
            697.5
          ],
          [
            262.5,
            732.5
          ],
          [
            287.5,
            747.5
          ],
          [
            282.5,
            752.5
          ],
          [
            277.5,
            757.5
          ],
          [
            282.5,
            777.5
          ],
          [
            337.5,
            797.5
          ],
          [
            337.5,
            797.5
          ],
          [
            357.5,
            782.5
          ],
          [
            332.5,
            752.5
          ],
          [
            337.5,
            712.5
          ],
          [
            352.5,
            697.5
          ],
          [
            337.5,
            687.5
          ],
          [
            357.5,
            672.5
          ],
          [
            352.5,
            657.5
          ],
          [
            357.5,
            652.5
          ],
          [
            362.5,
            647.5
          ],
          [
            377.5,
            652.5
          ],
          [
            402.5,
            627.5
          ],
          [
            407.5,
            607.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 1,
        "componentCells": 1786,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_center_east",
      "label": "pad center east",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              612.5,
              652.5
            ],
            [
              627.5,
              652.5
            ],
            [
              677.5,
              597.5
            ],
            [
              697.5,
              607.5
            ],
            [
              697.5,
              582.5
            ],
            [
              737.5,
              542.5
            ],
            [
              742.5,
              542.5
            ],
            [
              747.5,
              542.5
            ],
            [
              717.5,
              537.5
            ],
            [
              697.5,
              522.5
            ],
            [
              717.5,
              492.5
            ],
            [
              702.5,
              457.5
            ],
            [
              702.5,
              402.5
            ],
            [
              667.5,
              397.5
            ],
            [
              682.5,
              382.5
            ],
            [
              712.5,
              392.5
            ],
            [
              732.5,
              357.5
            ],
            [
              747.5,
              372.5
            ],
            [
              772.5,
              367.5
            ],
            [
              777.5,
              372.5
            ],
            [
              782.5,
              377.5
            ],
            [
              822.5,
              382.5
            ],
            [
              897.5,
              452.5
            ],
            [
              897.5,
              482.5
            ],
            [
              912.5,
              502.5
            ],
            [
              922.5,
              472.5
            ],
            [
              957.5,
              437.5
            ],
            [
              947.5,
              402.5
            ],
            [
              922.5,
              382.5
            ],
            [
              892.5,
              392.5
            ],
            [
              817.5,
              342.5
            ],
            [
              747.5,
              342.5
            ],
            [
              742.5,
              337.5
            ],
            [
              737.5,
              332.5
            ],
            [
              737.5,
              287.5
            ],
            [
              732.5,
              287.5
            ],
            [
              727.5,
              287.5
            ],
            [
              692.5,
              252.5
            ],
            [
              667.5,
              247.5
            ],
            [
              662.5,
              252.5
            ],
            [
              657.5,
              257.5
            ],
            [
              672.5,
              277.5
            ],
            [
              662.5,
              367.5
            ],
            [
              622.5,
              397.5
            ],
            [
              622.5,
              412.5
            ],
            [
              577.5,
              457.5
            ],
            [
              557.5,
              452.5
            ],
            [
              512.5,
              492.5
            ],
            [
              512.5,
              497.5
            ],
            [
              512.5,
              502.5
            ],
            [
              537.5,
              502.5
            ],
            [
              632.5,
              432.5
            ],
            [
              657.5,
              462.5
            ],
            [
              652.5,
              477.5
            ],
            [
              667.5,
              487.5
            ],
            [
              662.5,
              562.5
            ],
            [
              617.5,
              602.5
            ],
            [
              612.5,
              652.5
            ]
          ],
          [
            [
              892.5,
              432.5
            ],
            [
              907.5,
              427.5
            ],
            [
              902.5,
              422.5
            ],
            [
              897.5,
              427.5
            ],
            [
              892.5,
              432.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 2,
        "componentCells": 1604,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_center_east_cliff_1",
      "label": "pad_center_east cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            512.5,
            502.5
          ],
          [
            537.5,
            502.5
          ],
          [
            632.5,
            432.5
          ],
          [
            657.5,
            462.5
          ],
          [
            652.5,
            477.5
          ],
          [
            667.5,
            487.5
          ],
          [
            662.5,
            562.5
          ],
          [
            617.5,
            602.5
          ],
          [
            612.5,
            652.5
          ],
          [
            612.5,
            652.5
          ],
          [
            627.5,
            652.5
          ],
          [
            677.5,
            597.5
          ],
          [
            697.5,
            607.5
          ],
          [
            697.5,
            582.5
          ],
          [
            737.5,
            542.5
          ],
          [
            742.5,
            542.5
          ],
          [
            747.5,
            542.5
          ],
          [
            717.5,
            537.5
          ],
          [
            697.5,
            522.5
          ],
          [
            717.5,
            492.5
          ],
          [
            702.5,
            457.5
          ],
          [
            702.5,
            402.5
          ],
          [
            667.5,
            397.5
          ],
          [
            682.5,
            382.5
          ],
          [
            712.5,
            392.5
          ],
          [
            732.5,
            357.5
          ],
          [
            747.5,
            372.5
          ],
          [
            772.5,
            367.5
          ],
          [
            777.5,
            372.5
          ],
          [
            782.5,
            377.5
          ],
          [
            822.5,
            382.5
          ],
          [
            897.5,
            452.5
          ],
          [
            897.5,
            482.5
          ],
          [
            912.5,
            502.5
          ],
          [
            922.5,
            472.5
          ],
          [
            957.5,
            437.5
          ],
          [
            947.5,
            402.5
          ],
          [
            922.5,
            382.5
          ],
          [
            892.5,
            392.5
          ],
          [
            817.5,
            342.5
          ],
          [
            747.5,
            342.5
          ],
          [
            742.5,
            337.5
          ],
          [
            737.5,
            332.5
          ],
          [
            737.5,
            287.5
          ],
          [
            732.5,
            287.5
          ],
          [
            727.5,
            287.5
          ],
          [
            692.5,
            252.5
          ],
          [
            667.5,
            247.5
          ],
          [
            662.5,
            252.5
          ],
          [
            657.5,
            257.5
          ],
          [
            672.5,
            277.5
          ],
          [
            662.5,
            367.5
          ],
          [
            622.5,
            397.5
          ],
          [
            622.5,
            412.5
          ],
          [
            577.5,
            457.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 2,
        "componentCells": 1604,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_northeast",
      "label": "pad northeast",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              757.5,
              967.5
            ],
            [
              792.5,
              957.5
            ],
            [
              817.5,
              927.5
            ],
            [
              847.5,
              947.5
            ],
            [
              852.5,
              927.5
            ],
            [
              872.5,
              937.5
            ],
            [
              887.5,
              922.5
            ],
            [
              882.5,
              892.5
            ],
            [
              852.5,
              857.5
            ],
            [
              862.5,
              842.5
            ],
            [
              872.5,
              862.5
            ],
            [
              887.5,
              862.5
            ],
            [
              882.5,
              812.5
            ],
            [
              877.5,
              807.5
            ],
            [
              872.5,
              802.5
            ],
            [
              857.5,
              807.5
            ],
            [
              827.5,
              767.5
            ],
            [
              807.5,
              782.5
            ],
            [
              802.5,
              777.5
            ],
            [
              797.5,
              772.5
            ],
            [
              812.5,
              732.5
            ],
            [
              797.5,
              712.5
            ],
            [
              757.5,
              757.5
            ],
            [
              727.5,
              742.5
            ],
            [
              687.5,
              752.5
            ],
            [
              697.5,
              792.5
            ],
            [
              672.5,
              822.5
            ],
            [
              677.5,
              862.5
            ],
            [
              657.5,
              872.5
            ],
            [
              647.5,
              897.5
            ],
            [
              677.5,
              942.5
            ],
            [
              712.5,
              932.5
            ],
            [
              727.5,
              962.5
            ],
            [
              742.5,
              952.5
            ],
            [
              757.5,
              967.5
            ]
          ],
          [
            [
              807.5,
              872.5
            ],
            [
              812.5,
              872.5
            ],
            [
              812.5,
              867.5
            ],
            [
              807.5,
              862.5
            ],
            [
              802.5,
              862.5
            ],
            [
              807.5,
              867.5
            ],
            [
              807.5,
              872.5
            ]
          ],
          [
            [
              772.5,
              822.5
            ],
            [
              782.5,
              787.5
            ],
            [
              757.5,
              772.5
            ],
            [
              767.5,
              787.5
            ],
            [
              762.5,
              812.5
            ],
            [
              767.5,
              817.5
            ],
            [
              772.5,
              822.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 3,
        "componentCells": 1570,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_northeast_cliff_1",
      "label": "pad_northeast cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            697.5,
            792.5
          ],
          [
            672.5,
            822.5
          ],
          [
            677.5,
            862.5
          ],
          [
            657.5,
            872.5
          ],
          [
            647.5,
            897.5
          ],
          [
            677.5,
            942.5
          ],
          [
            712.5,
            932.5
          ],
          [
            727.5,
            962.5
          ],
          [
            742.5,
            952.5
          ],
          [
            757.5,
            967.5
          ],
          [
            757.5,
            967.5
          ],
          [
            792.5,
            957.5
          ],
          [
            817.5,
            927.5
          ],
          [
            847.5,
            947.5
          ],
          [
            852.5,
            927.5
          ],
          [
            872.5,
            937.5
          ],
          [
            887.5,
            922.5
          ],
          [
            882.5,
            892.5
          ],
          [
            852.5,
            857.5
          ],
          [
            862.5,
            842.5
          ],
          [
            872.5,
            862.5
          ],
          [
            887.5,
            862.5
          ],
          [
            882.5,
            812.5
          ],
          [
            877.5,
            807.5
          ],
          [
            872.5,
            802.5
          ],
          [
            857.5,
            807.5
          ],
          [
            827.5,
            767.5
          ],
          [
            807.5,
            782.5
          ],
          [
            802.5,
            777.5
          ],
          [
            797.5,
            772.5
          ],
          [
            812.5,
            732.5
          ],
          [
            797.5,
            712.5
          ],
          [
            757.5,
            757.5
          ],
          [
            727.5,
            742.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 3,
        "componentCells": 1570,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_west_mid",
      "label": "pad west mid",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              137.5,
              527.5
            ],
            [
              187.5,
              462.5
            ],
            [
              212.5,
              462.5
            ],
            [
              247.5,
              432.5
            ],
            [
              267.5,
              402.5
            ],
            [
              262.5,
              382.5
            ],
            [
              242.5,
              347.5
            ],
            [
              237.5,
              347.5
            ],
            [
              232.5,
              347.5
            ],
            [
              192.5,
              392.5
            ],
            [
              167.5,
              367.5
            ],
            [
              167.5,
              342.5
            ],
            [
              127.5,
              292.5
            ],
            [
              97.5,
              272.5
            ],
            [
              77.5,
              282.5
            ],
            [
              62.5,
              277.5
            ],
            [
              52.5,
              292.5
            ],
            [
              32.5,
              282.5
            ],
            [
              32.5,
              307.5
            ],
            [
              27.5,
              312.5
            ],
            [
              22.5,
              317.5
            ],
            [
              32.5,
              357.5
            ],
            [
              17.5,
              392.5
            ],
            [
              52.5,
              422.5
            ],
            [
              82.5,
              392.5
            ],
            [
              97.5,
              402.5
            ],
            [
              112.5,
              427.5
            ],
            [
              97.5,
              457.5
            ],
            [
              107.5,
              487.5
            ],
            [
              137.5,
              527.5
            ]
          ],
          [
            [
              102.5,
              347.5
            ],
            [
              107.5,
              347.5
            ],
            [
              107.5,
              342.5
            ],
            [
              87.5,
              317.5
            ],
            [
              102.5,
              347.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 4,
        "componentCells": 1276,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_west_mid_cliff_1",
      "label": "pad_west_mid cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            242.5,
            347.5
          ],
          [
            237.5,
            347.5
          ],
          [
            232.5,
            347.5
          ],
          [
            192.5,
            392.5
          ],
          [
            167.5,
            367.5
          ],
          [
            167.5,
            342.5
          ],
          [
            127.5,
            292.5
          ],
          [
            97.5,
            272.5
          ],
          [
            77.5,
            282.5
          ],
          [
            62.5,
            277.5
          ],
          [
            52.5,
            292.5
          ],
          [
            32.5,
            282.5
          ],
          [
            32.5,
            307.5
          ],
          [
            27.5,
            312.5
          ],
          [
            22.5,
            317.5
          ],
          [
            32.5,
            357.5
          ],
          [
            17.5,
            392.5
          ],
          [
            52.5,
            422.5
          ],
          [
            82.5,
            392.5
          ],
          [
            97.5,
            402.5
          ],
          [
            112.5,
            427.5
          ],
          [
            97.5,
            457.5
          ],
          [
            107.5,
            487.5
          ],
          [
            137.5,
            527.5
          ],
          [
            137.5,
            527.5
          ],
          [
            187.5,
            462.5
          ],
          [
            212.5,
            462.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 4,
        "componentCells": 1276,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_center_north",
      "label": "pad center north",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              552.5,
              392.5
            ],
            [
              572.5,
              382.5
            ],
            [
              597.5,
              342.5
            ],
            [
              597.5,
              327.5
            ],
            [
              592.5,
              322.5
            ],
            [
              587.5,
              317.5
            ],
            [
              567.5,
              317.5
            ],
            [
              547.5,
              292.5
            ],
            [
              547.5,
              242.5
            ],
            [
              537.5,
              217.5
            ],
            [
              557.5,
              192.5
            ],
            [
              527.5,
              152.5
            ],
            [
              522.5,
              152.5
            ],
            [
              517.5,
              157.5
            ],
            [
              532.5,
              177.5
            ],
            [
              532.5,
              182.5
            ],
            [
              527.5,
              187.5
            ],
            [
              502.5,
              162.5
            ],
            [
              477.5,
              172.5
            ],
            [
              442.5,
              157.5
            ],
            [
              407.5,
              207.5
            ],
            [
              422.5,
              262.5
            ],
            [
              397.5,
              312.5
            ],
            [
              442.5,
              382.5
            ],
            [
              462.5,
              382.5
            ],
            [
              477.5,
              332.5
            ],
            [
              497.5,
              317.5
            ],
            [
              552.5,
              392.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 5,
        "componentCells": 1222,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_center_north_cliff_1",
      "label": "pad_center_north cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            477.5,
            332.5
          ],
          [
            497.5,
            317.5
          ],
          [
            552.5,
            392.5
          ],
          [
            552.5,
            392.5
          ],
          [
            572.5,
            382.5
          ],
          [
            597.5,
            342.5
          ],
          [
            597.5,
            327.5
          ],
          [
            592.5,
            322.5
          ],
          [
            587.5,
            317.5
          ],
          [
            567.5,
            317.5
          ],
          [
            547.5,
            292.5
          ],
          [
            547.5,
            242.5
          ],
          [
            537.5,
            217.5
          ],
          [
            557.5,
            192.5
          ],
          [
            527.5,
            152.5
          ],
          [
            522.5,
            152.5
          ],
          [
            517.5,
            157.5
          ],
          [
            532.5,
            177.5
          ],
          [
            532.5,
            182.5
          ],
          [
            527.5,
            187.5
          ],
          [
            502.5,
            162.5
          ],
          [
            477.5,
            172.5
          ],
          [
            442.5,
            157.5
          ],
          [
            407.5,
            207.5
          ],
          [
            422.5,
            262.5
          ],
          [
            397.5,
            312.5
          ],
          [
            442.5,
            382.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 5,
        "componentCells": 1222,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_southeast",
      "label": "pad southeast",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              937.5,
              767.5
            ],
            [
              967.5,
              747.5
            ],
            [
              977.5,
              712.5
            ],
            [
              972.5,
              672.5
            ],
            [
              982.5,
              647.5
            ],
            [
              952.5,
              642.5
            ],
            [
              967.5,
              632.5
            ],
            [
              957.5,
              617.5
            ],
            [
              942.5,
              617.5
            ],
            [
              932.5,
              637.5
            ],
            [
              917.5,
              637.5
            ],
            [
              897.5,
              612.5
            ],
            [
              902.5,
              572.5
            ],
            [
              872.5,
              537.5
            ],
            [
              857.5,
              537.5
            ],
            [
              817.5,
              587.5
            ],
            [
              782.5,
              582.5
            ],
            [
              742.5,
              627.5
            ],
            [
              732.5,
              662.5
            ],
            [
              757.5,
              697.5
            ],
            [
              772.5,
              697.5
            ],
            [
              792.5,
              667.5
            ],
            [
              812.5,
              657.5
            ],
            [
              837.5,
              682.5
            ],
            [
              877.5,
              752.5
            ],
            [
              902.5,
              752.5
            ],
            [
              937.5,
              767.5
            ]
          ],
          [
            [
              942.5,
              732.5
            ],
            [
              947.5,
              727.5
            ],
            [
              947.5,
              722.5
            ],
            [
              927.5,
              707.5
            ],
            [
              942.5,
              732.5
            ]
          ],
          [
            [
              877.5,
              662.5
            ],
            [
              887.5,
              652.5
            ],
            [
              867.5,
              637.5
            ],
            [
              877.5,
              662.5
            ]
          ],
          [
            [
              857.5,
              607.5
            ],
            [
              862.5,
              607.5
            ],
            [
              867.5,
              602.5
            ],
            [
              867.5,
              577.5
            ],
            [
              847.5,
              582.5
            ],
            [
              857.5,
              607.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 6,
        "componentCells": 1187,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_southeast_cliff_1",
      "label": "pad_southeast cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            757.5,
            697.5
          ],
          [
            772.5,
            697.5
          ],
          [
            792.5,
            667.5
          ],
          [
            812.5,
            657.5
          ],
          [
            837.5,
            682.5
          ],
          [
            877.5,
            752.5
          ],
          [
            902.5,
            752.5
          ],
          [
            937.5,
            767.5
          ],
          [
            937.5,
            767.5
          ],
          [
            967.5,
            747.5
          ],
          [
            977.5,
            712.5
          ],
          [
            972.5,
            672.5
          ],
          [
            982.5,
            647.5
          ],
          [
            952.5,
            642.5
          ],
          [
            967.5,
            632.5
          ],
          [
            957.5,
            617.5
          ],
          [
            942.5,
            617.5
          ],
          [
            932.5,
            637.5
          ],
          [
            917.5,
            637.5
          ],
          [
            897.5,
            612.5
          ],
          [
            902.5,
            572.5
          ],
          [
            872.5,
            537.5
          ],
          [
            857.5,
            537.5
          ],
          [
            817.5,
            587.5
          ],
          [
            782.5,
            582.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 6,
        "componentCells": 1187,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_south_center",
      "label": "pad south center",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              477.5,
              882.5
            ],
            [
              522.5,
              872.5
            ],
            [
              567.5,
              877.5
            ],
            [
              597.5,
              832.5
            ],
            [
              582.5,
              797.5
            ],
            [
              597.5,
              722.5
            ],
            [
              547.5,
              652.5
            ],
            [
              537.5,
              672.5
            ],
            [
              542.5,
              697.5
            ],
            [
              527.5,
              712.5
            ],
            [
              492.5,
              687.5
            ],
            [
              477.5,
              652.5
            ],
            [
              447.5,
              652.5
            ],
            [
              417.5,
              692.5
            ],
            [
              422.5,
              717.5
            ],
            [
              437.5,
              712.5
            ],
            [
              462.5,
              732.5
            ],
            [
              457.5,
              772.5
            ],
            [
              467.5,
              797.5
            ],
            [
              432.5,
              837.5
            ],
            [
              477.5,
              882.5
            ]
          ],
          [
            [
              507.5,
              842.5
            ],
            [
              522.5,
              832.5
            ],
            [
              512.5,
              812.5
            ],
            [
              497.5,
              822.5
            ],
            [
              507.5,
              842.5
            ]
          ],
          [
            [
              542.5,
              787.5
            ],
            [
              547.5,
              782.5
            ],
            [
              552.5,
              777.5
            ],
            [
              547.5,
              772.5
            ],
            [
              542.5,
              787.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 7,
        "componentCells": 1154,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_south_center_cliff_1",
      "label": "pad_south_center cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            447.5,
            652.5
          ],
          [
            417.5,
            692.5
          ],
          [
            422.5,
            717.5
          ],
          [
            437.5,
            712.5
          ],
          [
            462.5,
            732.5
          ],
          [
            457.5,
            772.5
          ],
          [
            467.5,
            797.5
          ],
          [
            432.5,
            837.5
          ],
          [
            477.5,
            882.5
          ],
          [
            477.5,
            882.5
          ],
          [
            522.5,
            872.5
          ],
          [
            567.5,
            877.5
          ],
          [
            597.5,
            832.5
          ],
          [
            582.5,
            797.5
          ],
          [
            597.5,
            722.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 7,
        "componentCells": 1154,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_south_center_cliff_2",
      "label": "pad_south_center cliff 2",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            542.5,
            697.5
          ],
          [
            527.5,
            712.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 7,
        "componentCells": 1154,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_southeast_2",
      "label": "pad southeast 2",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              772.5,
              267.5
            ],
            [
              777.5,
              267.5
            ],
            [
              782.5,
              267.5
            ],
            [
              807.5,
              237.5
            ],
            [
              827.5,
              247.5
            ],
            [
              852.5,
              232.5
            ],
            [
              877.5,
              242.5
            ],
            [
              897.5,
              222.5
            ],
            [
              917.5,
              217.5
            ],
            [
              922.5,
              192.5
            ],
            [
              892.5,
              167.5
            ],
            [
              892.5,
              162.5
            ],
            [
              897.5,
              157.5
            ],
            [
              912.5,
              157.5
            ],
            [
              907.5,
              92.5
            ],
            [
              882.5,
              57.5
            ],
            [
              842.5,
              72.5
            ],
            [
              827.5,
              52.5
            ],
            [
              822.5,
              52.5
            ],
            [
              817.5,
              52.5
            ],
            [
              777.5,
              92.5
            ],
            [
              762.5,
              92.5
            ],
            [
              727.5,
              137.5
            ],
            [
              722.5,
              157.5
            ],
            [
              737.5,
              172.5
            ],
            [
              737.5,
              192.5
            ],
            [
              757.5,
              187.5
            ],
            [
              777.5,
              212.5
            ],
            [
              777.5,
              227.5
            ],
            [
              762.5,
              242.5
            ],
            [
              772.5,
              267.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 8,
        "componentCells": 1148,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_southeast_2_cliff_1",
      "label": "pad_southeast_2 cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            877.5,
            242.5
          ],
          [
            897.5,
            222.5
          ],
          [
            917.5,
            217.5
          ],
          [
            922.5,
            192.5
          ],
          [
            892.5,
            167.5
          ],
          [
            892.5,
            162.5
          ],
          [
            897.5,
            157.5
          ],
          [
            912.5,
            157.5
          ],
          [
            907.5,
            92.5
          ],
          [
            882.5,
            57.5
          ],
          [
            842.5,
            72.5
          ],
          [
            827.5,
            52.5
          ],
          [
            822.5,
            52.5
          ],
          [
            817.5,
            52.5
          ],
          [
            777.5,
            92.5
          ],
          [
            762.5,
            92.5
          ],
          [
            727.5,
            137.5
          ],
          [
            722.5,
            157.5
          ],
          [
            737.5,
            172.5
          ],
          [
            737.5,
            192.5
          ],
          [
            757.5,
            187.5
          ],
          [
            777.5,
            212.5
          ],
          [
            777.5,
            227.5
          ],
          [
            762.5,
            242.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 8,
        "componentCells": 1148,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_northwest",
      "label": "pad northwest",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              152.5,
              967.5
            ],
            [
              172.5,
              957.5
            ],
            [
              162.5,
              942.5
            ],
            [
              182.5,
              917.5
            ],
            [
              187.5,
              917.5
            ],
            [
              192.5,
              917.5
            ],
            [
              212.5,
              947.5
            ],
            [
              237.5,
              937.5
            ],
            [
              267.5,
              902.5
            ],
            [
              272.5,
              867.5
            ],
            [
              202.5,
              772.5
            ],
            [
              197.5,
              772.5
            ],
            [
              192.5,
              772.5
            ],
            [
              162.5,
              807.5
            ],
            [
              127.5,
              797.5
            ],
            [
              102.5,
              822.5
            ],
            [
              82.5,
              827.5
            ],
            [
              77.5,
              857.5
            ],
            [
              92.5,
              872.5
            ],
            [
              92.5,
              912.5
            ],
            [
              117.5,
              952.5
            ],
            [
              152.5,
              967.5
            ]
          ],
          [
            [
              187.5,
              842.5
            ],
            [
              187.5,
              832.5
            ],
            [
              182.5,
              837.5
            ],
            [
              187.5,
              842.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 9,
        "componentCells": 998,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_northwest_cliff_1",
      "label": "pad_northwest cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            202.5,
            772.5
          ],
          [
            197.5,
            772.5
          ],
          [
            192.5,
            772.5
          ],
          [
            162.5,
            807.5
          ],
          [
            127.5,
            797.5
          ],
          [
            102.5,
            822.5
          ],
          [
            82.5,
            827.5
          ],
          [
            77.5,
            857.5
          ],
          [
            92.5,
            872.5
          ],
          [
            92.5,
            912.5
          ],
          [
            117.5,
            952.5
          ],
          [
            152.5,
            967.5
          ],
          [
            152.5,
            967.5
          ],
          [
            172.5,
            957.5
          ],
          [
            162.5,
            942.5
          ],
          [
            182.5,
            917.5
          ],
          [
            187.5,
            917.5
          ],
          [
            192.5,
            917.5
          ],
          [
            212.5,
            947.5
          ],
          [
            237.5,
            937.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 9,
        "componentCells": 998,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_north_center",
      "label": "pad north center",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              322.5,
              997.5
            ],
            [
              342.5,
              992.5
            ],
            [
              332.5,
              967.5
            ],
            [
              342.5,
              952.5
            ],
            [
              382.5,
              917.5
            ],
            [
              412.5,
              917.5
            ],
            [
              387.5,
              887.5
            ],
            [
              402.5,
              872.5
            ],
            [
              387.5,
              832.5
            ],
            [
              382.5,
              832.5
            ],
            [
              377.5,
              832.5
            ],
            [
              372.5,
              872.5
            ],
            [
              312.5,
              957.5
            ],
            [
              312.5,
              987.5
            ],
            [
              317.5,
              992.5
            ],
            [
              322.5,
              997.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 10,
        "componentCells": 248,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_north_center_cliff_1",
      "label": "pad_north_center cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            312.5,
            957.5
          ],
          [
            312.5,
            987.5
          ],
          [
            317.5,
            992.5
          ],
          [
            322.5,
            997.5
          ],
          [
            322.5,
            997.5
          ],
          [
            342.5,
            992.5
          ],
          [
            332.5,
            967.5
          ],
          [
            342.5,
            952.5
          ],
          [
            382.5,
            917.5
          ],
          [
            412.5,
            917.5
          ],
          [
            387.5,
            887.5
          ],
          [
            402.5,
            872.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 10,
        "componentCells": 248,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pad_south_center_2",
      "label": "pad south center 2",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              627.5,
              182.5
            ],
            [
              622.5,
              157.5
            ],
            [
              637.5,
              127.5
            ],
            [
              657.5,
              112.5
            ],
            [
              662.5,
              87.5
            ],
            [
              697.5,
              52.5
            ],
            [
              692.5,
              47.5
            ],
            [
              687.5,
              52.5
            ],
            [
              682.5,
              52.5
            ],
            [
              667.5,
              42.5
            ],
            [
              652.5,
              57.5
            ],
            [
              662.5,
              72.5
            ],
            [
              642.5,
              77.5
            ],
            [
              617.5,
              117.5
            ],
            [
              602.5,
              117.5
            ],
            [
              577.5,
              137.5
            ],
            [
              597.5,
              167.5
            ],
            [
              612.5,
              167.5
            ],
            [
              627.5,
              182.5
            ]
          ],
          [
            [
              597.5,
              152.5
            ],
            [
              612.5,
              142.5
            ],
            [
              607.5,
              137.5
            ],
            [
              597.5,
              152.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 11,
        "componentCells": 203,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pad_south_center_2_cliff_1",
      "label": "pad_south_center_2 cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            637.5,
            127.5
          ],
          [
            657.5,
            112.5
          ],
          [
            662.5,
            87.5
          ],
          [
            697.5,
            52.5
          ],
          [
            692.5,
            47.5
          ],
          [
            687.5,
            52.5
          ],
          [
            682.5,
            52.5
          ],
          [
            667.5,
            42.5
          ],
          [
            652.5,
            57.5
          ],
          [
            662.5,
            72.5
          ],
          [
            642.5,
            77.5
          ],
          [
            617.5,
            117.5
          ],
          [
            602.5,
            117.5
          ],
          [
            577.5,
            137.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)",
        "componentIndex": 11,
        "componentCells": 203,
        "gridHash": "20823d04c38dd6141027da7d44ab92ea8d291c90b0d1ed126542c2fc4c335918",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "rock_northeast",
      "label": "rock northeast",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              937.5,
              177.5
            ],
            [
              952.5,
              177.5
            ],
            [
              957.5,
              172.5
            ],
            [
              962.5,
              167.5
            ],
            [
              962.5,
              147.5
            ],
            [
              977.5,
              137.5
            ],
            [
              977.5,
              97.5
            ],
            [
              952.5,
              72.5
            ],
            [
              917.5,
              92.5
            ],
            [
              922.5,
              127.5
            ],
            [
              942.5,
              142.5
            ],
            [
              922.5,
              152.5
            ],
            [
              937.5,
              177.5
            ]
          ],
          [
            [
              952.5,
              107.5
            ],
            [
              957.5,
              102.5
            ],
            [
              957.5,
              97.5
            ],
            [
              952.5,
              92.5
            ],
            [
              947.5,
              92.5
            ],
            [
              952.5,
              107.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.20 and texture >= 15 (dark rock clusters)",
        "componentIndex": 0,
        "componentCells": 185,
        "gridHash": "5ba3b7180e97155d78ca06ac6f96c2b3cb5f15a87bbe3334d5a983a0a6c9e864",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩簇=结构障碍。"
    },
    {
      "partitionId": "rock_center_west",
      "label": "rock center west",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              147.5,
              592.5
            ],
            [
              182.5,
              567.5
            ],
            [
              197.5,
              542.5
            ],
            [
              172.5,
              532.5
            ],
            [
              177.5,
              507.5
            ],
            [
              192.5,
              497.5
            ],
            [
              202.5,
              512.5
            ],
            [
              202.5,
              497.5
            ],
            [
              237.5,
              477.5
            ],
            [
              232.5,
              472.5
            ],
            [
              227.5,
              467.5
            ],
            [
              212.5,
              477.5
            ],
            [
              197.5,
              472.5
            ],
            [
              142.5,
              542.5
            ],
            [
              137.5,
              567.5
            ],
            [
              147.5,
              592.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.20 and texture >= 15 (dark rock clusters)",
        "componentIndex": 1,
        "componentCells": 175,
        "gridHash": "5ba3b7180e97155d78ca06ac6f96c2b3cb5f15a87bbe3334d5a983a0a6c9e864",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩簇=结构障碍。"
    },
    {
      "partitionId": "rock_southwest",
      "label": "rock southwest",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              122.5,
              772.5
            ],
            [
              147.5,
              762.5
            ],
            [
              167.5,
              767.5
            ],
            [
              177.5,
              752.5
            ],
            [
              202.5,
              752.5
            ],
            [
              222.5,
              772.5
            ],
            [
              237.5,
              752.5
            ],
            [
              237.5,
              727.5
            ],
            [
              232.5,
              722.5
            ],
            [
              227.5,
              722.5
            ],
            [
              207.5,
              752.5
            ],
            [
              202.5,
              747.5
            ],
            [
              197.5,
              742.5
            ],
            [
              182.5,
              747.5
            ],
            [
              177.5,
              742.5
            ],
            [
              172.5,
              737.5
            ],
            [
              182.5,
              707.5
            ],
            [
              162.5,
              712.5
            ],
            [
              157.5,
              707.5
            ],
            [
              152.5,
              702.5
            ],
            [
              137.5,
              712.5
            ],
            [
              157.5,
              742.5
            ],
            [
              122.5,
              762.5
            ],
            [
              122.5,
              767.5
            ],
            [
              122.5,
              772.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.20 and texture >= 15 (dark rock clusters)",
        "componentIndex": 2,
        "componentCells": 157,
        "gridHash": "5ba3b7180e97155d78ca06ac6f96c2b3cb5f15a87bbe3334d5a983a0a6c9e864",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩簇=结构障碍。"
    },
    {
      "partitionId": "rock_west_mid",
      "label": "rock west mid",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              42.5,
              667.5
            ],
            [
              47.5,
              662.5
            ],
            [
              47.5,
              657.5
            ],
            [
              22.5,
              632.5
            ],
            [
              17.5,
              597.5
            ],
            [
              37.5,
              552.5
            ],
            [
              57.5,
              552.5
            ],
            [
              57.5,
              532.5
            ],
            [
              72.5,
              517.5
            ],
            [
              67.5,
              512.5
            ],
            [
              42.5,
              542.5
            ],
            [
              22.5,
              547.5
            ],
            [
              27.5,
              562.5
            ],
            [
              12.5,
              577.5
            ],
            [
              12.5,
              612.5
            ],
            [
              7.5,
              617.5
            ],
            [
              2.5,
              622.5
            ],
            [
              7.5,
              647.5
            ],
            [
              32.5,
              652.5
            ],
            [
              42.5,
              667.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.20 and texture >= 15 (dark rock clusters)",
        "componentIndex": 3,
        "componentCells": 125,
        "gridHash": "5ba3b7180e97155d78ca06ac6f96c2b3cb5f15a87bbe3334d5a983a0a6c9e864",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩簇=结构障碍。"
    },
    {
      "partitionId": "rock_east_mid",
      "label": "rock east mid",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              762.5,
              312.5
            ],
            [
              802.5,
              292.5
            ],
            [
              817.5,
              302.5
            ],
            [
              832.5,
              287.5
            ],
            [
              827.5,
              272.5
            ],
            [
              852.5,
              252.5
            ],
            [
              822.5,
              252.5
            ],
            [
              817.5,
              282.5
            ],
            [
              792.5,
              272.5
            ],
            [
              772.5,
              277.5
            ],
            [
              767.5,
              282.5
            ],
            [
              762.5,
              287.5
            ],
            [
              762.5,
              312.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.20 and texture >= 15 (dark rock clusters)",
        "componentIndex": 4,
        "componentCells": 103,
        "gridHash": "5ba3b7180e97155d78ca06ac6f96c2b3cb5f15a87bbe3334d5a983a0a6c9e864",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩簇=结构障碍。"
    },
    {
      "partitionId": "rock_southwest_2",
      "label": "rock southwest 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              57.5,
              957.5
            ],
            [
              72.5,
              947.5
            ],
            [
              72.5,
              907.5
            ],
            [
              27.5,
              877.5
            ],
            [
              27.5,
              897.5
            ],
            [
              47.5,
              902.5
            ],
            [
              32.5,
              937.5
            ],
            [
              37.5,
              937.5
            ],
            [
              42.5,
              937.5
            ],
            [
              57.5,
              957.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.20 and texture >= 15 (dark rock clusters)",
        "componentIndex": 5,
        "componentCells": 96,
        "gridHash": "5ba3b7180e97155d78ca06ac6f96c2b3cb5f15a87bbe3334d5a983a0a6c9e864",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩簇=结构障碍。"
    },
    {
      "partitionId": "rock_center",
      "label": "rock center",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              557.5,
              587.5
            ],
            [
              582.5,
              562.5
            ],
            [
              592.5,
              527.5
            ],
            [
              572.5,
              507.5
            ],
            [
              542.5,
              517.5
            ],
            [
              542.5,
              522.5
            ],
            [
              542.5,
              527.5
            ],
            [
              567.5,
              532.5
            ],
            [
              567.5,
              567.5
            ],
            [
              557.5,
              587.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.20 and texture >= 15 (dark rock clusters)",
        "componentIndex": 6,
        "componentCells": 83,
        "gridHash": "5ba3b7180e97155d78ca06ac6f96c2b3cb5f15a87bbe3334d5a983a0a6c9e864",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩簇=结构障碍。"
    },
    {
      "partitionId": "monument_west",
      "label": "west hexagon monument",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              352,
              700
            ],
            [
              365,
              712
            ],
            [
              388,
              712
            ],
            [
              400,
              700
            ],
            [
              388,
              688
            ],
            [
              365,
              688
            ]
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
      "partitionId": "monument_east",
      "label": "east hexagon monument",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              589,
              700
            ],
            [
              602,
              712
            ],
            [
              625,
              712
            ],
            [
              637,
              700
            ],
            [
              625,
              688
            ],
            [
              602,
              688
            ]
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
      "partitionId": "ramp_pnc_south",
      "label": "NW-center pad south ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            222.5,
            62.5
          ],
          [
            223,
            7.5
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_pcw_east",
      "label": "centre-west pad east ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            442.5,
            579.5
          ],
          [
            497,
            572
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_pce_west",
      "label": "centre-east pad west ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            572.5,
            451
          ],
          [
            517.5,
            456.5
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_pne_sw",
      "label": "northeast pad SW ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            698,
            763
          ],
          [
            659,
            724
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_pwm_east",
      "label": "west-mid pad east ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            252.5,
            400
          ],
          [
            307,
            409.5
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_pcn_south",
      "label": "centre-north pad south ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            469,
            369
          ],
          [
            445.5,
            418.5
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_pse_west",
      "label": "southeast pad west ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            747.5,
            662
          ],
          [
            692.5,
            664
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_psc_north",
      "label": "south-centre pad north ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            480.5,
            667
          ],
          [
            469,
            613.5
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_pse2_north",
      "label": "southeast-2 pad north ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            826,
            232.5
          ],
          [
            831,
            287.5
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_pnw_east",
      "label": "northwest pad east ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            257.5,
            869.5
          ],
          [
            312,
            862
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_pnc2_south",
      "label": "north-centre pad south ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            374.5,
            847
          ],
          [
            386,
            793.5
          ]
        ],
        "widthNormalized": 50,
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
      "partitionId": "ramp_psc2_north",
      "label": "south-centre-2 pad north ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            630.5,
            168
          ],
          [
            619.5,
            221.5
          ]
        ],
        "widthNormalized": 50,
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
      "岩浆按危害=impassable_water 语义建模(挡移动不挡视线);若官方裁定岩浆为 void/结构,仅类别名与视线语义变化。",
      "六边纪念碑判为结构(实心);若实为可站标记,应改 visual_only——叠加图复核。",
      "台面上的白色小方块标记为地面装饰,不设区域。",
      "5 片细薄岩浆碎域(comp #9-13,各 <60 格)低于覆盖栅格可靠下限,显式排除并记录。"
    ]
  },
  "rulesSemanticsLayer": "separate: see the paired semantic-geometry binding",
  "trainingTruth": false,
  "artPartitionHash": "1a146d36f0da67e09256b1aeae68aaaabc585ccd7c2aa7cdc492b441698e2195"
});
