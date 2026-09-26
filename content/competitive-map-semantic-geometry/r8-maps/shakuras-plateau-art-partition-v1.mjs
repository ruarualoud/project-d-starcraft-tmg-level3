// Ticket 24 / Slice 254-R8-4 — Shakuras Plateau Layer A art partition
// (human-reviewed measured partitions; visual classes only).

export const SHAKURAS_PLATEAU_ART_PARTITION_V1 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_art_partition_v1",
  "version": "2.0.0",
  "seedId": "sc2_shakuras_plateau_2_0_v1",
  "displayName": "Shakuras Plateau",
  "gameEra": "starcraft_2",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/starcraft-2/shakuras-plateau-display-v1.png",
    "pixelSize": {
      "width": 1774,
      "height": 887
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "9b2f24b301f60f79913f1f0e26cf688f15e2cb5e8bd33de120d4aa0dcdae5149"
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
  "partitions": [
    {
      "partitionId": "chasm_south_center",
      "label": "chasm south center",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              617.5,
              142.5
            ],
            [
              622.5,
              142.5
            ],
            [
              627.5,
              137.5
            ],
            [
              627.5,
              112.5
            ],
            [
              652.5,
              87.5
            ],
            [
              677.5,
              37.5
            ],
            [
              682.5,
              32.5
            ],
            [
              687.5,
              27.5
            ],
            [
              712.5,
              32.5
            ],
            [
              717.5,
              27.5
            ],
            [
              717.5,
              22.5
            ],
            [
              712.5,
              17.5
            ],
            [
              707.5,
              12.5
            ],
            [
              677.5,
              17.5
            ],
            [
              647.5,
              57.5
            ],
            [
              632.5,
              37.5
            ],
            [
              617.5,
              47.5
            ],
            [
              602.5,
              27.5
            ],
            [
              597.5,
              27.5
            ],
            [
              592.5,
              27.5
            ],
            [
              592.5,
              42.5
            ],
            [
              572.5,
              57.5
            ],
            [
              552.5,
              42.5
            ],
            [
              542.5,
              7.5
            ],
            [
              537.5,
              7.5
            ],
            [
              532.5,
              7.5
            ],
            [
              532.5,
              32.5
            ],
            [
              547.5,
              62.5
            ],
            [
              582.5,
              87.5
            ],
            [
              587.5,
              117.5
            ],
            [
              587.5,
              77.5
            ],
            [
              602.5,
              62.5
            ],
            [
              617.5,
              72.5
            ],
            [
              607.5,
              97.5
            ],
            [
              607.5,
              132.5
            ],
            [
              612.5,
              137.5
            ],
            [
              617.5,
              142.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 0,
        "componentCells": 335,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_northeast_edge",
      "label": "chasm northeast edge",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              967.5,
              827.5
            ],
            [
              972.5,
              827.5
            ],
            [
              977.5,
              822.5
            ],
            [
              977.5,
              772.5
            ],
            [
              997.5,
              757.5
            ],
            [
              997.5,
              707.5
            ],
            [
              982.5,
              692.5
            ],
            [
              982.5,
              672.5
            ],
            [
              957.5,
              712.5
            ],
            [
              957.5,
              732.5
            ],
            [
              937.5,
              747.5
            ],
            [
              932.5,
              777.5
            ],
            [
              957.5,
              802.5
            ],
            [
              967.5,
              827.5
            ]
          ],
          [
            [
              967.5,
              752.5
            ],
            [
              972.5,
              752.5
            ],
            [
              977.5,
              752.5
            ],
            [
              977.5,
              717.5
            ],
            [
              972.5,
              717.5
            ],
            [
              967.5,
              722.5
            ],
            [
              967.5,
              752.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 1,
        "componentCells": 210,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_center",
      "label": "chasm center",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              522.5,
              717.5
            ],
            [
              527.5,
              712.5
            ],
            [
              527.5,
              707.5
            ],
            [
              512.5,
              687.5
            ],
            [
              517.5,
              682.5
            ],
            [
              517.5,
              677.5
            ],
            [
              497.5,
              662.5
            ],
            [
              502.5,
              657.5
            ],
            [
              507.5,
              652.5
            ],
            [
              502.5,
              637.5
            ],
            [
              522.5,
              592.5
            ],
            [
              522.5,
              562.5
            ],
            [
              537.5,
              542.5
            ],
            [
              532.5,
              537.5
            ],
            [
              527.5,
              537.5
            ],
            [
              522.5,
              542.5
            ],
            [
              517.5,
              547.5
            ],
            [
              502.5,
              587.5
            ],
            [
              497.5,
              587.5
            ],
            [
              492.5,
              582.5
            ],
            [
              492.5,
              562.5
            ],
            [
              462.5,
              542.5
            ],
            [
              497.5,
              637.5
            ],
            [
              487.5,
              697.5
            ],
            [
              507.5,
              697.5
            ],
            [
              522.5,
              717.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 2,
        "componentCells": 201,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_east_mid",
      "label": "chasm east mid",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              977.5,
              577.5
            ],
            [
              982.5,
              577.5
            ],
            [
              987.5,
              572.5
            ],
            [
              982.5,
              557.5
            ],
            [
              997.5,
              542.5
            ],
            [
              992.5,
              437.5
            ],
            [
              982.5,
              412.5
            ],
            [
              977.5,
              412.5
            ],
            [
              972.5,
              417.5
            ],
            [
              987.5,
              442.5
            ],
            [
              982.5,
              472.5
            ],
            [
              977.5,
              477.5
            ],
            [
              972.5,
              482.5
            ],
            [
              952.5,
              472.5
            ],
            [
              942.5,
              502.5
            ],
            [
              952.5,
              527.5
            ],
            [
              972.5,
              537.5
            ],
            [
              977.5,
              577.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 3,
        "componentCells": 196,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_northeast_2",
      "label": "chasm northeast 2",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              892.5,
              997.5
            ],
            [
              912.5,
              972.5
            ],
            [
              917.5,
              977.5
            ],
            [
              922.5,
              982.5
            ],
            [
              917.5,
              987.5
            ],
            [
              937.5,
              997.5
            ],
            [
              942.5,
              997.5
            ],
            [
              947.5,
              992.5
            ],
            [
              947.5,
              917.5
            ],
            [
              967.5,
              882.5
            ],
            [
              927.5,
              922.5
            ],
            [
              912.5,
              922.5
            ],
            [
              917.5,
              937.5
            ],
            [
              902.5,
              947.5
            ],
            [
              912.5,
              967.5
            ],
            [
              887.5,
              982.5
            ],
            [
              892.5,
              997.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 4,
        "componentCells": 175,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_north_center",
      "label": "chasm north center",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              492.5,
              997.5
            ],
            [
              492.5,
              947.5
            ],
            [
              497.5,
              942.5
            ],
            [
              502.5,
              937.5
            ],
            [
              532.5,
              952.5
            ],
            [
              522.5,
              997.5
            ],
            [
              537.5,
              997.5
            ],
            [
              547.5,
              977.5
            ],
            [
              537.5,
              947.5
            ],
            [
              512.5,
              917.5
            ],
            [
              482.5,
              952.5
            ],
            [
              462.5,
              942.5
            ],
            [
              452.5,
              967.5
            ],
            [
              432.5,
              962.5
            ],
            [
              442.5,
              987.5
            ],
            [
              482.5,
              987.5
            ],
            [
              487.5,
              992.5
            ],
            [
              492.5,
              997.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 5,
        "componentCells": 172,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_northwest_edge",
      "label": "chasm northwest edge",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              92.5,
              997.5
            ],
            [
              107.5,
              987.5
            ],
            [
              102.5,
              927.5
            ],
            [
              82.5,
              902.5
            ],
            [
              72.5,
              927.5
            ],
            [
              67.5,
              922.5
            ],
            [
              62.5,
              917.5
            ],
            [
              62.5,
              877.5
            ],
            [
              57.5,
              872.5
            ],
            [
              52.5,
              872.5
            ],
            [
              37.5,
              957.5
            ],
            [
              57.5,
              932.5
            ],
            [
              77.5,
              932.5
            ],
            [
              92.5,
              997.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 6,
        "componentCells": 167,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_west_mid",
      "label": "chasm west mid",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              42.5,
              852.5
            ],
            [
              42.5,
              762.5
            ],
            [
              52.5,
              747.5
            ],
            [
              52.5,
              722.5
            ],
            [
              47.5,
              717.5
            ],
            [
              42.5,
              712.5
            ],
            [
              27.5,
              722.5
            ],
            [
              12.5,
              697.5
            ],
            [
              7.5,
              702.5
            ],
            [
              2.5,
              707.5
            ],
            [
              2.5,
              772.5
            ],
            [
              17.5,
              767.5
            ],
            [
              42.5,
              797.5
            ],
            [
              42.5,
              852.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 7,
        "componentCells": 153,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_center_east",
      "label": "chasm center east",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              672.5,
              967.5
            ],
            [
              677.5,
              937.5
            ],
            [
              662.5,
              927.5
            ],
            [
              647.5,
              937.5
            ],
            [
              627.5,
              897.5
            ],
            [
              632.5,
              877.5
            ],
            [
              652.5,
              862.5
            ],
            [
              647.5,
              857.5
            ],
            [
              642.5,
              857.5
            ],
            [
              627.5,
              867.5
            ],
            [
              597.5,
              852.5
            ],
            [
              592.5,
              857.5
            ],
            [
              597.5,
              862.5
            ],
            [
              617.5,
              867.5
            ],
            [
              617.5,
              882.5
            ],
            [
              597.5,
              897.5
            ],
            [
              632.5,
              932.5
            ],
            [
              612.5,
              947.5
            ],
            [
              627.5,
              952.5
            ],
            [
              642.5,
              942.5
            ],
            [
              672.5,
              967.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 8,
        "componentCells": 150,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_south_west",
      "label": "chasm south west",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              372.5,
              87.5
            ],
            [
              392.5,
              52.5
            ],
            [
              422.5,
              87.5
            ],
            [
              427.5,
              87.5
            ],
            [
              432.5,
              87.5
            ],
            [
              407.5,
              37.5
            ],
            [
              382.5,
              37.5
            ],
            [
              372.5,
              57.5
            ],
            [
              357.5,
              47.5
            ],
            [
              352.5,
              52.5
            ],
            [
              347.5,
              52.5
            ],
            [
              342.5,
              72.5
            ],
            [
              357.5,
              72.5
            ],
            [
              372.5,
              87.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 10,
        "componentCells": 109,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_west_north",
      "label": "chasm west north",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              27.5,
              367.5
            ],
            [
              32.5,
              267.5
            ],
            [
              17.5,
              237.5
            ],
            [
              12.5,
              192.5
            ],
            [
              7.5,
              242.5
            ],
            [
              22.5,
              267.5
            ],
            [
              22.5,
              307.5
            ],
            [
              7.5,
              322.5
            ],
            [
              27.5,
              367.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 11,
        "componentCells": 106,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_east_north",
      "label": "chasm east north",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              972.5,
              367.5
            ],
            [
              977.5,
              367.5
            ],
            [
              982.5,
              362.5
            ],
            [
              982.5,
              332.5
            ],
            [
              997.5,
              317.5
            ],
            [
              997.5,
              297.5
            ],
            [
              977.5,
              282.5
            ],
            [
              977.5,
              257.5
            ],
            [
              957.5,
              272.5
            ],
            [
              957.5,
              292.5
            ],
            [
              972.5,
              312.5
            ],
            [
              972.5,
              367.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 12,
        "componentCells": 105,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "chasm_south_east",
      "label": "chasm south east",
      "visualClass": "void_black",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              782.5,
              62.5
            ],
            [
              807.5,
              37.5
            ],
            [
              827.5,
              32.5
            ],
            [
              822.5,
              2.5
            ],
            [
              807.5,
              12.5
            ],
            [
              792.5,
              7.5
            ],
            [
              782.5,
              32.5
            ],
            [
              772.5,
              7.5
            ],
            [
              757.5,
              12.5
            ],
            [
              782.5,
              62.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v < 0.22 and s >= 0.25 (deep chasm navy)",
        "componentIndex": 13,
        "componentCells": 99,
        "gridHash": "d632c42fb3fe535857c467c371fabb1e21f8ea674efda79532c479ec155b18ab",
        "epsilonUsed": 6
      },
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。"
    },
    {
      "partitionId": "plateau_west",
      "label": "plateau west",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              262.5,
              902.5
            ],
            [
              282.5,
              902.5
            ],
            [
              332.5,
              827.5
            ],
            [
              347.5,
              827.5
            ],
            [
              377.5,
              797.5
            ],
            [
              382.5,
              797.5
            ],
            [
              387.5,
              802.5
            ],
            [
              417.5,
              772.5
            ],
            [
              422.5,
              732.5
            ],
            [
              442.5,
              707.5
            ],
            [
              447.5,
              662.5
            ],
            [
              462.5,
              652.5
            ],
            [
              452.5,
              632.5
            ],
            [
              462.5,
              617.5
            ],
            [
              452.5,
              577.5
            ],
            [
              437.5,
              572.5
            ],
            [
              402.5,
              587.5
            ],
            [
              397.5,
              582.5
            ],
            [
              392.5,
              577.5
            ],
            [
              397.5,
              572.5
            ],
            [
              397.5,
              567.5
            ],
            [
              382.5,
              567.5
            ],
            [
              357.5,
              537.5
            ],
            [
              352.5,
              512.5
            ],
            [
              367.5,
              472.5
            ],
            [
              372.5,
              467.5
            ],
            [
              377.5,
              462.5
            ],
            [
              412.5,
              462.5
            ],
            [
              442.5,
              427.5
            ],
            [
              462.5,
              457.5
            ],
            [
              472.5,
              517.5
            ],
            [
              487.5,
              512.5
            ],
            [
              497.5,
              482.5
            ],
            [
              512.5,
              492.5
            ],
            [
              512.5,
              512.5
            ],
            [
              517.5,
              517.5
            ],
            [
              522.5,
              517.5
            ],
            [
              547.5,
              447.5
            ],
            [
              547.5,
              412.5
            ],
            [
              532.5,
              377.5
            ],
            [
              497.5,
              362.5
            ],
            [
              477.5,
              382.5
            ],
            [
              472.5,
              377.5
            ],
            [
              467.5,
              377.5
            ],
            [
              452.5,
              397.5
            ],
            [
              432.5,
              382.5
            ],
            [
              427.5,
              362.5
            ],
            [
              447.5,
              357.5
            ],
            [
              437.5,
              342.5
            ],
            [
              437.5,
              317.5
            ],
            [
              457.5,
              277.5
            ],
            [
              457.5,
              272.5
            ],
            [
              457.5,
              267.5
            ],
            [
              442.5,
              257.5
            ],
            [
              447.5,
              232.5
            ],
            [
              422.5,
              222.5
            ],
            [
              412.5,
              202.5
            ],
            [
              387.5,
              197.5
            ],
            [
              352.5,
              167.5
            ],
            [
              332.5,
              162.5
            ],
            [
              297.5,
              117.5
            ],
            [
              307.5,
              97.5
            ],
            [
              302.5,
              97.5
            ],
            [
              297.5,
              97.5
            ],
            [
              242.5,
              162.5
            ],
            [
              252.5,
              177.5
            ],
            [
              247.5,
              197.5
            ],
            [
              252.5,
              202.5
            ],
            [
              257.5,
              207.5
            ],
            [
              257.5,
              227.5
            ],
            [
              292.5,
              207.5
            ],
            [
              297.5,
              232.5
            ],
            [
              317.5,
              227.5
            ],
            [
              332.5,
              242.5
            ],
            [
              342.5,
              282.5
            ],
            [
              362.5,
              297.5
            ],
            [
              357.5,
              332.5
            ],
            [
              337.5,
              352.5
            ],
            [
              317.5,
              357.5
            ],
            [
              292.5,
              397.5
            ],
            [
              272.5,
              392.5
            ],
            [
              217.5,
              462.5
            ],
            [
              202.5,
              452.5
            ],
            [
              202.5,
              432.5
            ],
            [
              197.5,
              432.5
            ],
            [
              192.5,
              427.5
            ],
            [
              177.5,
              427.5
            ],
            [
              157.5,
              452.5
            ],
            [
              162.5,
              512.5
            ],
            [
              182.5,
              532.5
            ],
            [
              192.5,
              592.5
            ],
            [
              197.5,
              597.5
            ],
            [
              202.5,
              602.5
            ],
            [
              227.5,
              577.5
            ],
            [
              272.5,
              562.5
            ],
            [
              297.5,
              607.5
            ],
            [
              357.5,
              667.5
            ],
            [
              362.5,
              697.5
            ],
            [
              327.5,
              747.5
            ],
            [
              307.5,
              757.5
            ],
            [
              292.5,
              812.5
            ],
            [
              272.5,
              822.5
            ],
            [
              297.5,
              872.5
            ],
            [
              282.5,
              882.5
            ],
            [
              262.5,
              847.5
            ],
            [
              252.5,
              857.5
            ],
            [
              262.5,
              902.5
            ]
          ],
          [
            [
              392.5,
              752.5
            ],
            [
              397.5,
              747.5
            ],
            [
              402.5,
              742.5
            ],
            [
              397.5,
              712.5
            ],
            [
              392.5,
              752.5
            ]
          ],
          [
            [
              392.5,
              692.5
            ],
            [
              387.5,
              642.5
            ],
            [
              382.5,
              637.5
            ],
            [
              377.5,
              637.5
            ],
            [
              382.5,
              682.5
            ],
            [
              387.5,
              687.5
            ],
            [
              392.5,
              692.5
            ]
          ],
          [
            [
              372.5,
              627.5
            ],
            [
              367.5,
              602.5
            ],
            [
              337.5,
              572.5
            ],
            [
              337.5,
              547.5
            ],
            [
              317.5,
              517.5
            ],
            [
              312.5,
              477.5
            ],
            [
              297.5,
              457.5
            ],
            [
              332.5,
              422.5
            ],
            [
              362.5,
              427.5
            ],
            [
              382.5,
              412.5
            ],
            [
              392.5,
              362.5
            ],
            [
              397.5,
              357.5
            ],
            [
              402.5,
              352.5
            ],
            [
              397.5,
              327.5
            ],
            [
              377.5,
              372.5
            ],
            [
              362.5,
              387.5
            ],
            [
              342.5,
              387.5
            ],
            [
              317.5,
              422.5
            ],
            [
              277.5,
              452.5
            ],
            [
              297.5,
              482.5
            ],
            [
              292.5,
              487.5
            ],
            [
              287.5,
              492.5
            ],
            [
              282.5,
              487.5
            ],
            [
              277.5,
              482.5
            ],
            [
              257.5,
              492.5
            ],
            [
              272.5,
              517.5
            ],
            [
              312.5,
              537.5
            ],
            [
              317.5,
              572.5
            ],
            [
              332.5,
              577.5
            ],
            [
              372.5,
              627.5
            ]
          ],
          [
            [
              492.5,
              457.5
            ],
            [
              517.5,
              432.5
            ],
            [
              497.5,
              397.5
            ],
            [
              477.5,
              422.5
            ],
            [
              492.5,
              457.5
            ]
          ],
          [
            [
              392.5,
              272.5
            ],
            [
              397.5,
              272.5
            ],
            [
              402.5,
              267.5
            ],
            [
              397.5,
              252.5
            ],
            [
              392.5,
              252.5
            ],
            [
              387.5,
              252.5
            ],
            [
              392.5,
              272.5
            ]
          ],
          [
            [
              302.5,
              187.5
            ],
            [
              312.5,
              172.5
            ],
            [
              302.5,
              142.5
            ],
            [
              297.5,
              137.5
            ],
            [
              292.5,
              137.5
            ],
            [
              282.5,
              157.5
            ],
            [
              302.5,
              187.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 0,
        "componentCells": 3948,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "plateau_west_cliff_1",
      "label": "plateau_west cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            497.5,
            482.5
          ],
          [
            512.5,
            492.5
          ],
          [
            512.5,
            512.5
          ],
          [
            517.5,
            517.5
          ],
          [
            522.5,
            517.5
          ],
          [
            547.5,
            447.5
          ],
          [
            547.5,
            412.5
          ],
          [
            532.5,
            377.5
          ],
          [
            497.5,
            362.5
          ],
          [
            477.5,
            382.5
          ],
          [
            472.5,
            377.5
          ],
          [
            467.5,
            377.5
          ],
          [
            452.5,
            397.5
          ],
          [
            432.5,
            382.5
          ],
          [
            427.5,
            362.5
          ],
          [
            447.5,
            357.5
          ],
          [
            437.5,
            342.5
          ],
          [
            437.5,
            317.5
          ],
          [
            457.5,
            277.5
          ],
          [
            457.5,
            272.5
          ],
          [
            457.5,
            267.5
          ],
          [
            442.5,
            257.5
          ],
          [
            447.5,
            232.5
          ],
          [
            422.5,
            222.5
          ],
          [
            412.5,
            202.5
          ],
          [
            387.5,
            197.5
          ],
          [
            352.5,
            167.5
          ],
          [
            332.5,
            162.5
          ],
          [
            297.5,
            117.5
          ],
          [
            307.5,
            97.5
          ],
          [
            302.5,
            97.5
          ],
          [
            297.5,
            97.5
          ],
          [
            242.5,
            162.5
          ],
          [
            252.5,
            177.5
          ],
          [
            247.5,
            197.5
          ],
          [
            252.5,
            202.5
          ],
          [
            257.5,
            207.5
          ],
          [
            257.5,
            227.5
          ],
          [
            292.5,
            207.5
          ],
          [
            297.5,
            232.5
          ],
          [
            317.5,
            227.5
          ],
          [
            332.5,
            242.5
          ],
          [
            342.5,
            282.5
          ],
          [
            362.5,
            297.5
          ],
          [
            357.5,
            332.5
          ],
          [
            337.5,
            352.5
          ],
          [
            317.5,
            357.5
          ],
          [
            292.5,
            397.5
          ],
          [
            272.5,
            392.5
          ],
          [
            217.5,
            462.5
          ],
          [
            202.5,
            452.5
          ],
          [
            202.5,
            432.5
          ],
          [
            197.5,
            432.5
          ],
          [
            192.5,
            427.5
          ],
          [
            177.5,
            427.5
          ],
          [
            157.5,
            452.5
          ],
          [
            162.5,
            512.5
          ],
          [
            182.5,
            532.5
          ],
          [
            192.5,
            592.5
          ],
          [
            197.5,
            597.5
          ],
          [
            202.5,
            602.5
          ],
          [
            227.5,
            577.5
          ],
          [
            272.5,
            562.5
          ],
          [
            297.5,
            607.5
          ],
          [
            357.5,
            667.5
          ],
          [
            362.5,
            697.5
          ],
          [
            327.5,
            747.5
          ],
          [
            307.5,
            757.5
          ],
          [
            292.5,
            812.5
          ],
          [
            272.5,
            822.5
          ],
          [
            297.5,
            872.5
          ],
          [
            282.5,
            882.5
          ],
          [
            262.5,
            847.5
          ],
          [
            252.5,
            857.5
          ],
          [
            262.5,
            902.5
          ],
          [
            262.5,
            902.5
          ],
          [
            282.5,
            902.5
          ],
          [
            332.5,
            827.5
          ],
          [
            347.5,
            827.5
          ],
          [
            377.5,
            797.5
          ],
          [
            382.5,
            797.5
          ],
          [
            387.5,
            802.5
          ],
          [
            417.5,
            772.5
          ],
          [
            422.5,
            732.5
          ],
          [
            442.5,
            707.5
          ],
          [
            447.5,
            662.5
          ],
          [
            462.5,
            652.5
          ],
          [
            452.5,
            632.5
          ],
          [
            462.5,
            617.5
          ],
          [
            452.5,
            577.5
          ],
          [
            437.5,
            572.5
          ],
          [
            402.5,
            587.5
          ],
          [
            397.5,
            582.5
          ],
          [
            392.5,
            577.5
          ],
          [
            397.5,
            572.5
          ],
          [
            397.5,
            567.5
          ],
          [
            382.5,
            567.5
          ],
          [
            357.5,
            537.5
          ],
          [
            352.5,
            512.5
          ],
          [
            367.5,
            472.5
          ],
          [
            372.5,
            467.5
          ],
          [
            377.5,
            462.5
          ],
          [
            412.5,
            462.5
          ],
          [
            442.5,
            427.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 0,
        "componentCells": 3948,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "plateau_east",
      "label": "plateau east",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              717.5,
              902.5
            ],
            [
              752.5,
              877.5
            ],
            [
              737.5,
              842.5
            ],
            [
              742.5,
              822.5
            ],
            [
              717.5,
              817.5
            ],
            [
              692.5,
              787.5
            ],
            [
              697.5,
              767.5
            ],
            [
              642.5,
              707.5
            ],
            [
              642.5,
              667.5
            ],
            [
              712.5,
              597.5
            ],
            [
              732.5,
              557.5
            ],
            [
              752.5,
              572.5
            ],
            [
              782.5,
              572.5
            ],
            [
              802.5,
              602.5
            ],
            [
              817.5,
              587.5
            ],
            [
              812.5,
              552.5
            ],
            [
              817.5,
              532.5
            ],
            [
              837.5,
              517.5
            ],
            [
              847.5,
              467.5
            ],
            [
              837.5,
              437.5
            ],
            [
              817.5,
              422.5
            ],
            [
              812.5,
              422.5
            ],
            [
              807.5,
              422.5
            ],
            [
              802.5,
              437.5
            ],
            [
              777.5,
              452.5
            ],
            [
              762.5,
              422.5
            ],
            [
              727.5,
              387.5
            ],
            [
              707.5,
              397.5
            ],
            [
              682.5,
              367.5
            ],
            [
              682.5,
              352.5
            ],
            [
              667.5,
              352.5
            ],
            [
              647.5,
              332.5
            ],
            [
              642.5,
              297.5
            ],
            [
              662.5,
              277.5
            ],
            [
              667.5,
              252.5
            ],
            [
              702.5,
              227.5
            ],
            [
              702.5,
              212.5
            ],
            [
              717.5,
              207.5
            ],
            [
              737.5,
              232.5
            ],
            [
              742.5,
              232.5
            ],
            [
              747.5,
              232.5
            ],
            [
              742.5,
              212.5
            ],
            [
              752.5,
              157.5
            ],
            [
              737.5,
              127.5
            ],
            [
              702.5,
              97.5
            ],
            [
              697.5,
              102.5
            ],
            [
              717.5,
              122.5
            ],
            [
              717.5,
              162.5
            ],
            [
              692.5,
              207.5
            ],
            [
              677.5,
              197.5
            ],
            [
              677.5,
              182.5
            ],
            [
              692.5,
              162.5
            ],
            [
              697.5,
              132.5
            ],
            [
              682.5,
              132.5
            ],
            [
              667.5,
              162.5
            ],
            [
              582.5,
              207.5
            ],
            [
              582.5,
              212.5
            ],
            [
              582.5,
              217.5
            ],
            [
              537.5,
              257.5
            ],
            [
              562.5,
              312.5
            ],
            [
              557.5,
              352.5
            ],
            [
              572.5,
              357.5
            ],
            [
              562.5,
              412.5
            ],
            [
              582.5,
              437.5
            ],
            [
              577.5,
              452.5
            ],
            [
              622.5,
              467.5
            ],
            [
              647.5,
              497.5
            ],
            [
              647.5,
              522.5
            ],
            [
              632.5,
              532.5
            ],
            [
              632.5,
              552.5
            ],
            [
              627.5,
              557.5
            ],
            [
              622.5,
              562.5
            ],
            [
              602.5,
              562.5
            ],
            [
              587.5,
              582.5
            ],
            [
              552.5,
              567.5
            ],
            [
              532.5,
              597.5
            ],
            [
              547.5,
              622.5
            ],
            [
              537.5,
              647.5
            ],
            [
              557.5,
              667.5
            ],
            [
              557.5,
              707.5
            ],
            [
              572.5,
              727.5
            ],
            [
              577.5,
              767.5
            ],
            [
              607.5,
              802.5
            ],
            [
              622.5,
              792.5
            ],
            [
              642.5,
              822.5
            ],
            [
              667.5,
              827.5
            ],
            [
              692.5,
              872.5
            ],
            [
              717.5,
              882.5
            ],
            [
              717.5,
              902.5
            ]
          ],
          [
            [
              717.5,
              862.5
            ],
            [
              722.5,
              852.5
            ],
            [
              717.5,
              852.5
            ],
            [
              712.5,
              857.5
            ],
            [
              717.5,
              862.5
            ]
          ],
          [
            [
              697.5,
              847.5
            ],
            [
              702.5,
              847.5
            ],
            [
              707.5,
              842.5
            ],
            [
              702.5,
              837.5
            ],
            [
              697.5,
              837.5
            ],
            [
              697.5,
              842.5
            ],
            [
              697.5,
              847.5
            ]
          ],
          [
            [
              602.5,
              752.5
            ],
            [
              607.5,
              752.5
            ],
            [
              612.5,
              747.5
            ],
            [
              607.5,
              727.5
            ],
            [
              617.5,
              662.5
            ],
            [
              602.5,
              682.5
            ],
            [
              592.5,
              732.5
            ],
            [
              602.5,
              752.5
            ]
          ],
          [
            [
              612.5,
              642.5
            ],
            [
              622.5,
              637.5
            ],
            [
              617.5,
              632.5
            ],
            [
              612.5,
              632.5
            ],
            [
              612.5,
              637.5
            ],
            [
              612.5,
              642.5
            ]
          ],
          [
            [
              632.5,
              617.5
            ],
            [
              652.5,
              607.5
            ],
            [
              657.5,
              592.5
            ],
            [
              642.5,
              592.5
            ],
            [
              632.5,
              617.5
            ]
          ],
          [
            [
              667.5,
              577.5
            ],
            [
              682.5,
              567.5
            ],
            [
              682.5,
              547.5
            ],
            [
              717.5,
              507.5
            ],
            [
              742.5,
              507.5
            ],
            [
              727.5,
              472.5
            ],
            [
              712.5,
              482.5
            ],
            [
              707.5,
              507.5
            ],
            [
              697.5,
              497.5
            ],
            [
              682.5,
              502.5
            ],
            [
              687.5,
              517.5
            ],
            [
              667.5,
              542.5
            ],
            [
              667.5,
              577.5
            ]
          ],
          [
            [
              702.5,
              457.5
            ],
            [
              722.5,
              457.5
            ],
            [
              712.5,
              437.5
            ],
            [
              697.5,
              447.5
            ],
            [
              697.5,
              452.5
            ],
            [
              702.5,
              457.5
            ]
          ],
          [
            [
              637.5,
              427.5
            ],
            [
              672.5,
              422.5
            ],
            [
              672.5,
              402.5
            ],
            [
              662.5,
              387.5
            ],
            [
              637.5,
              392.5
            ],
            [
              632.5,
              387.5
            ],
            [
              627.5,
              382.5
            ],
            [
              622.5,
              347.5
            ],
            [
              597.5,
              317.5
            ],
            [
              592.5,
              332.5
            ],
            [
              607.5,
              362.5
            ],
            [
              612.5,
              407.5
            ],
            [
              637.5,
              427.5
            ]
          ],
          [
            [
              607.5,
              277.5
            ],
            [
              612.5,
              277.5
            ],
            [
              617.5,
              272.5
            ],
            [
              607.5,
              252.5
            ],
            [
              607.5,
              277.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 1,
        "componentCells": 3658,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "plateau_east_cliff_1",
      "label": "plateau_east cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            717.5,
            902.5
          ],
          [
            752.5,
            877.5
          ],
          [
            737.5,
            842.5
          ],
          [
            742.5,
            822.5
          ],
          [
            717.5,
            817.5
          ],
          [
            692.5,
            787.5
          ],
          [
            697.5,
            767.5
          ],
          [
            642.5,
            707.5
          ],
          [
            642.5,
            667.5
          ],
          [
            712.5,
            597.5
          ],
          [
            732.5,
            557.5
          ],
          [
            752.5,
            572.5
          ],
          [
            782.5,
            572.5
          ],
          [
            802.5,
            602.5
          ],
          [
            817.5,
            587.5
          ],
          [
            812.5,
            552.5
          ],
          [
            817.5,
            532.5
          ],
          [
            837.5,
            517.5
          ],
          [
            847.5,
            467.5
          ],
          [
            837.5,
            437.5
          ],
          [
            817.5,
            422.5
          ],
          [
            812.5,
            422.5
          ],
          [
            807.5,
            422.5
          ],
          [
            802.5,
            437.5
          ],
          [
            777.5,
            452.5
          ],
          [
            762.5,
            422.5
          ],
          [
            727.5,
            387.5
          ],
          [
            707.5,
            397.5
          ],
          [
            682.5,
            367.5
          ],
          [
            682.5,
            352.5
          ],
          [
            667.5,
            352.5
          ],
          [
            647.5,
            332.5
          ],
          [
            642.5,
            297.5
          ],
          [
            662.5,
            277.5
          ],
          [
            667.5,
            252.5
          ],
          [
            702.5,
            227.5
          ],
          [
            702.5,
            212.5
          ],
          [
            717.5,
            207.5
          ],
          [
            737.5,
            232.5
          ],
          [
            742.5,
            232.5
          ],
          [
            747.5,
            232.5
          ],
          [
            742.5,
            212.5
          ],
          [
            752.5,
            157.5
          ],
          [
            737.5,
            127.5
          ],
          [
            702.5,
            97.5
          ],
          [
            697.5,
            102.5
          ],
          [
            717.5,
            122.5
          ],
          [
            717.5,
            162.5
          ],
          [
            692.5,
            207.5
          ],
          [
            677.5,
            197.5
          ],
          [
            677.5,
            182.5
          ],
          [
            692.5,
            162.5
          ],
          [
            697.5,
            132.5
          ],
          [
            682.5,
            132.5
          ],
          [
            667.5,
            162.5
          ],
          [
            582.5,
            207.5
          ],
          [
            582.5,
            212.5
          ],
          [
            582.5,
            217.5
          ],
          [
            537.5,
            257.5
          ],
          [
            562.5,
            312.5
          ],
          [
            557.5,
            352.5
          ],
          [
            572.5,
            357.5
          ],
          [
            562.5,
            412.5
          ],
          [
            582.5,
            437.5
          ],
          [
            577.5,
            452.5
          ],
          [
            622.5,
            467.5
          ],
          [
            647.5,
            497.5
          ],
          [
            647.5,
            522.5
          ],
          [
            632.5,
            532.5
          ],
          [
            632.5,
            552.5
          ],
          [
            627.5,
            557.5
          ],
          [
            622.5,
            562.5
          ],
          [
            602.5,
            562.5
          ],
          [
            587.5,
            582.5
          ],
          [
            552.5,
            567.5
          ],
          [
            532.5,
            597.5
          ],
          [
            547.5,
            622.5
          ],
          [
            537.5,
            647.5
          ],
          [
            557.5,
            667.5
          ],
          [
            557.5,
            707.5
          ],
          [
            572.5,
            727.5
          ],
          [
            577.5,
            767.5
          ],
          [
            607.5,
            802.5
          ],
          [
            622.5,
            792.5
          ],
          [
            642.5,
            822.5
          ],
          [
            667.5,
            827.5
          ],
          [
            692.5,
            872.5
          ],
          [
            717.5,
            882.5
          ],
          [
            717.5,
            902.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 1,
        "componentCells": 3658,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_southwest",
      "label": "pod southwest",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              117.5,
              747.5
            ],
            [
              132.5,
              727.5
            ],
            [
              152.5,
              722.5
            ],
            [
              147.5,
              697.5
            ],
            [
              162.5,
              667.5
            ],
            [
              142.5,
              622.5
            ],
            [
              157.5,
              592.5
            ],
            [
              157.5,
              567.5
            ],
            [
              137.5,
              542.5
            ],
            [
              137.5,
              527.5
            ],
            [
              112.5,
              512.5
            ],
            [
              112.5,
              517.5
            ],
            [
              117.5,
              522.5
            ],
            [
              102.5,
              537.5
            ],
            [
              77.5,
              542.5
            ],
            [
              62.5,
              557.5
            ],
            [
              47.5,
              587.5
            ],
            [
              52.5,
              617.5
            ],
            [
              42.5,
              632.5
            ],
            [
              62.5,
              662.5
            ],
            [
              97.5,
              652.5
            ],
            [
              137.5,
              682.5
            ],
            [
              142.5,
              697.5
            ],
            [
              122.5,
              722.5
            ],
            [
              117.5,
              747.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 2,
        "componentCells": 602,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pod_southwest_cliff_1",
      "label": "pod_southwest cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            152.5,
            722.5
          ],
          [
            147.5,
            697.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 2,
        "componentCells": 602,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_southwest_cliff_2",
      "label": "pod_southwest cliff 2",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            157.5,
            567.5
          ],
          [
            137.5,
            542.5
          ],
          [
            137.5,
            527.5
          ],
          [
            112.5,
            512.5
          ],
          [
            112.5,
            517.5
          ],
          [
            117.5,
            522.5
          ],
          [
            102.5,
            537.5
          ],
          [
            77.5,
            542.5
          ],
          [
            62.5,
            557.5
          ],
          [
            47.5,
            587.5
          ],
          [
            52.5,
            617.5
          ],
          [
            42.5,
            632.5
          ],
          [
            62.5,
            662.5
          ],
          [
            97.5,
            652.5
          ],
          [
            137.5,
            682.5
          ],
          [
            142.5,
            697.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 2,
        "componentCells": 602,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_northwest",
      "label": "pod northwest",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              192.5,
              312.5
            ],
            [
              197.5,
              312.5
            ],
            [
              202.5,
              307.5
            ],
            [
              202.5,
              282.5
            ],
            [
              172.5,
              247.5
            ],
            [
              202.5,
              212.5
            ],
            [
              172.5,
              172.5
            ],
            [
              177.5,
              127.5
            ],
            [
              157.5,
              132.5
            ],
            [
              127.5,
              177.5
            ],
            [
              122.5,
              177.5
            ],
            [
              117.5,
              172.5
            ],
            [
              117.5,
              152.5
            ],
            [
              92.5,
              132.5
            ],
            [
              87.5,
              167.5
            ],
            [
              102.5,
              202.5
            ],
            [
              127.5,
              227.5
            ],
            [
              127.5,
              247.5
            ],
            [
              97.5,
              267.5
            ],
            [
              82.5,
              242.5
            ],
            [
              87.5,
              222.5
            ],
            [
              82.5,
              222.5
            ],
            [
              77.5,
              217.5
            ],
            [
              67.5,
              232.5
            ],
            [
              82.5,
              257.5
            ],
            [
              82.5,
              282.5
            ],
            [
              87.5,
              287.5
            ],
            [
              92.5,
              282.5
            ],
            [
              97.5,
              277.5
            ],
            [
              112.5,
              292.5
            ],
            [
              127.5,
              272.5
            ],
            [
              142.5,
              277.5
            ],
            [
              147.5,
              272.5
            ],
            [
              152.5,
              267.5
            ],
            [
              172.5,
              267.5
            ],
            [
              177.5,
              297.5
            ],
            [
              192.5,
              312.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 3,
        "componentCells": 536,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pod_northwest_cliff_1",
      "label": "pod_northwest cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            172.5,
            247.5
          ],
          [
            202.5,
            212.5
          ],
          [
            172.5,
            172.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 3,
        "componentCells": 536,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_northwest_cliff_2",
      "label": "pod_northwest cliff 2",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            87.5,
            167.5
          ],
          [
            102.5,
            202.5
          ],
          [
            127.5,
            227.5
          ],
          [
            127.5,
            247.5
          ],
          [
            97.5,
            267.5
          ],
          [
            82.5,
            242.5
          ],
          [
            87.5,
            222.5
          ],
          [
            82.5,
            222.5
          ],
          [
            77.5,
            217.5
          ],
          [
            67.5,
            232.5
          ],
          [
            82.5,
            257.5
          ],
          [
            82.5,
            282.5
          ],
          [
            87.5,
            287.5
          ],
          [
            92.5,
            282.5
          ],
          [
            97.5,
            277.5
          ],
          [
            112.5,
            292.5
          ],
          [
            127.5,
            272.5
          ],
          [
            142.5,
            277.5
          ],
          [
            147.5,
            272.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 3,
        "componentCells": 536,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_southeast",
      "label": "pod southeast",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              857.5,
              707.5
            ],
            [
              862.5,
              662.5
            ],
            [
              867.5,
              657.5
            ],
            [
              872.5,
              652.5
            ],
            [
              887.5,
              662.5
            ],
            [
              907.5,
              647.5
            ],
            [
              922.5,
              662.5
            ],
            [
              942.5,
              662.5
            ],
            [
              957.5,
              637.5
            ],
            [
              957.5,
              622.5
            ],
            [
              952.5,
              622.5
            ],
            [
              947.5,
              617.5
            ],
            [
              952.5,
              567.5
            ],
            [
              932.5,
              547.5
            ],
            [
              897.5,
              537.5
            ],
            [
              882.5,
              512.5
            ],
            [
              877.5,
              512.5
            ],
            [
              872.5,
              512.5
            ],
            [
              857.5,
              532.5
            ],
            [
              862.5,
              547.5
            ],
            [
              842.5,
              577.5
            ],
            [
              842.5,
              602.5
            ],
            [
              862.5,
              612.5
            ],
            [
              862.5,
              642.5
            ],
            [
              847.5,
              652.5
            ],
            [
              837.5,
              687.5
            ],
            [
              857.5,
              707.5
            ]
          ],
          [
            [
              877.5,
              627.5
            ],
            [
              882.5,
              612.5
            ],
            [
              877.5,
              612.5
            ],
            [
              872.5,
              617.5
            ],
            [
              872.5,
              622.5
            ],
            [
              877.5,
              627.5
            ]
          ],
          [
            [
              907.5,
              587.5
            ],
            [
              917.5,
              577.5
            ],
            [
              912.5,
              577.5
            ],
            [
              907.5,
              577.5
            ],
            [
              907.5,
              582.5
            ],
            [
              907.5,
              587.5
            ]
          ],
          [
            [
              872.5,
              572.5
            ],
            [
              877.5,
              567.5
            ],
            [
              882.5,
              567.5
            ],
            [
              882.5,
              537.5
            ],
            [
              867.5,
              557.5
            ],
            [
              872.5,
              572.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 4,
        "componentCells": 523,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pod_southeast_cliff_1",
      "label": "pod_southeast cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            862.5,
            662.5
          ],
          [
            867.5,
            657.5
          ],
          [
            872.5,
            652.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 4,
        "componentCells": 523,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_southeast_cliff_2",
      "label": "pod_southeast cliff 2",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            942.5,
            662.5
          ],
          [
            957.5,
            637.5
          ],
          [
            957.5,
            622.5
          ],
          [
            952.5,
            622.5
          ],
          [
            947.5,
            617.5
          ],
          [
            952.5,
            567.5
          ],
          [
            932.5,
            547.5
          ],
          [
            897.5,
            537.5
          ],
          [
            882.5,
            512.5
          ],
          [
            877.5,
            512.5
          ],
          [
            872.5,
            512.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 4,
        "componentCells": 523,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_southeast_cliff_3",
      "label": "pod_southeast cliff 3",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            862.5,
            612.5
          ],
          [
            862.5,
            642.5
          ],
          [
            847.5,
            652.5
          ],
          [
            837.5,
            687.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 4,
        "componentCells": 523,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_west_mid",
      "label": "pod west mid",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              97.5,
              477.5
            ],
            [
              117.5,
              472.5
            ],
            [
              127.5,
              442.5
            ],
            [
              147.5,
              427.5
            ],
            [
              122.5,
              407.5
            ],
            [
              122.5,
              402.5
            ],
            [
              122.5,
              397.5
            ],
            [
              147.5,
              397.5
            ],
            [
              152.5,
              377.5
            ],
            [
              127.5,
              357.5
            ],
            [
              107.5,
              367.5
            ],
            [
              97.5,
              347.5
            ],
            [
              82.5,
              342.5
            ],
            [
              67.5,
              352.5
            ],
            [
              57.5,
              377.5
            ],
            [
              57.5,
              447.5
            ],
            [
              67.5,
              472.5
            ],
            [
              97.5,
              477.5
            ]
          ],
          [
            [
              97.5,
              417.5
            ],
            [
              107.5,
              412.5
            ],
            [
              102.5,
              407.5
            ],
            [
              97.5,
              407.5
            ],
            [
              92.5,
              412.5
            ],
            [
              97.5,
              417.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 5,
        "componentCells": 382,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pod_west_mid_cliff_1",
      "label": "pod_west_mid cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            57.5,
            377.5
          ],
          [
            57.5,
            447.5
          ],
          [
            67.5,
            472.5
          ],
          [
            97.5,
            477.5
          ],
          [
            97.5,
            477.5
          ],
          [
            117.5,
            472.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 5,
        "componentCells": 382,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_east_mid",
      "label": "pod east mid",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              917.5,
              487.5
            ],
            [
              937.5,
              462.5
            ],
            [
              937.5,
              412.5
            ],
            [
              947.5,
              387.5
            ],
            [
              927.5,
              367.5
            ],
            [
              932.5,
              352.5
            ],
            [
              927.5,
              347.5
            ],
            [
              922.5,
              342.5
            ],
            [
              897.5,
              367.5
            ],
            [
              862.5,
              372.5
            ],
            [
              852.5,
              357.5
            ],
            [
              872.5,
              332.5
            ],
            [
              857.5,
              317.5
            ],
            [
              842.5,
              347.5
            ],
            [
              847.5,
              377.5
            ],
            [
              872.5,
              377.5
            ],
            [
              912.5,
              417.5
            ],
            [
              897.5,
              432.5
            ],
            [
              852.5,
              422.5
            ],
            [
              872.5,
              442.5
            ],
            [
              872.5,
              462.5
            ],
            [
              917.5,
              487.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 6,
        "componentCells": 362,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pod_east_mid_cliff_1",
      "label": "pod_east_mid cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            872.5,
            462.5
          ],
          [
            917.5,
            487.5
          ],
          [
            917.5,
            487.5
          ],
          [
            937.5,
            462.5
          ],
          [
            937.5,
            412.5
          ],
          [
            947.5,
            387.5
          ],
          [
            927.5,
            367.5
          ],
          [
            932.5,
            352.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 6,
        "componentCells": 362,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_southwest_corner",
      "label": "pod southwest corner",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              137.5,
              902.5
            ],
            [
              152.5,
              887.5
            ],
            [
              187.5,
              892.5
            ],
            [
              192.5,
              867.5
            ],
            [
              177.5,
              857.5
            ],
            [
              182.5,
              817.5
            ],
            [
              187.5,
              812.5
            ],
            [
              192.5,
              812.5
            ],
            [
              202.5,
              827.5
            ],
            [
              202.5,
              792.5
            ],
            [
              182.5,
              767.5
            ],
            [
              152.5,
              752.5
            ],
            [
              152.5,
              772.5
            ],
            [
              137.5,
              787.5
            ],
            [
              112.5,
              792.5
            ],
            [
              137.5,
              827.5
            ],
            [
              132.5,
              832.5
            ],
            [
              127.5,
              832.5
            ],
            [
              112.5,
              817.5
            ],
            [
              107.5,
              817.5
            ],
            [
              102.5,
              822.5
            ],
            [
              102.5,
              842.5
            ],
            [
              122.5,
              847.5
            ],
            [
              137.5,
              837.5
            ],
            [
              142.5,
              842.5
            ],
            [
              147.5,
              847.5
            ],
            [
              152.5,
              872.5
            ],
            [
              132.5,
              897.5
            ],
            [
              137.5,
              902.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 7,
        "componentCells": 338,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pod_southwest_corner_cliff_1",
      "label": "pod_southwest_corner cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            152.5,
            872.5
          ],
          [
            132.5,
            897.5
          ],
          [
            137.5,
            902.5
          ],
          [
            137.5,
            902.5
          ],
          [
            152.5,
            887.5
          ],
          [
            187.5,
            892.5
          ],
          [
            192.5,
            867.5
          ],
          [
            177.5,
            857.5
          ],
          [
            182.5,
            817.5
          ],
          [
            187.5,
            812.5
          ],
          [
            192.5,
            812.5
          ],
          [
            202.5,
            827.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 7,
        "componentCells": 338,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_northeast",
      "label": "pod northeast",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              857.5,
              272.5
            ],
            [
              862.5,
              272.5
            ],
            [
              867.5,
              267.5
            ],
            [
              867.5,
              262.5
            ],
            [
              862.5,
              257.5
            ],
            [
              877.5,
              217.5
            ],
            [
              897.5,
              197.5
            ],
            [
              887.5,
              177.5
            ],
            [
              902.5,
              157.5
            ],
            [
              917.5,
              162.5
            ],
            [
              917.5,
              142.5
            ],
            [
              902.5,
              132.5
            ],
            [
              877.5,
              177.5
            ],
            [
              837.5,
              132.5
            ],
            [
              817.5,
              122.5
            ],
            [
              827.5,
              162.5
            ],
            [
              807.5,
              202.5
            ],
            [
              812.5,
              207.5
            ],
            [
              817.5,
              212.5
            ],
            [
              817.5,
              232.5
            ],
            [
              822.5,
              237.5
            ],
            [
              832.5,
              227.5
            ],
            [
              857.5,
              272.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 8,
        "componentCells": 337,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。"
    },
    {
      "partitionId": "pod_northeast_cliff_1",
      "label": "pod_northeast cliff 1",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            862.5,
            272.5
          ],
          [
            867.5,
            267.5
          ],
          [
            867.5,
            262.5
          ],
          [
            862.5,
            257.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 8,
        "componentCells": 337,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_northeast_cliff_2",
      "label": "pod_northeast cliff 2",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            917.5,
            142.5
          ],
          [
            902.5,
            132.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 8,
        "componentCells": 337,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "pod_northeast_cliff_3",
      "label": "pod_northeast cliff 3",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            837.5,
            132.5
          ],
          [
            817.5,
            122.5
          ],
          [
            827.5,
            162.5
          ],
          [
            807.5,
            202.5
          ],
          [
            812.5,
            207.5
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)",
        "componentIndex": 8,
        "componentCells": 337,
        "gridHash": "154b65869ef3155ebb67106be38355fcba86364a4b9bd6d521ba134457284cce",
        "epsilonUsed": 6
      },
      "reviewNote": ""
    },
    {
      "partitionId": "flora_center",
      "label": "flora center",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              462.5,
              367.5
            ],
            [
              467.5,
              367.5
            ],
            [
              472.5,
              367.5
            ],
            [
              502.5,
              337.5
            ],
            [
              532.5,
              367.5
            ],
            [
              547.5,
              352.5
            ],
            [
              532.5,
              352.5
            ],
            [
              507.5,
              322.5
            ],
            [
              492.5,
              317.5
            ],
            [
              462.5,
              367.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [190,215] and s >= 0.30 and v < 0.55 (teal flora)",
        "componentIndex": 0,
        "componentCells": 80,
        "gridHash": "5c074ae7e2de9c1f7c6eb91afcb9be31330f5c4940a800d7e3cf5762afdb6796",
        "epsilonUsed": 6
      },
      "reviewNote": "中心青蓝植被斑;其余小块低于覆盖栅格下限排除(见歧义)。"
    },
    {
      "partitionId": "centre_rocks",
      "label": "centre rock cluster",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              472,
              248
            ],
            [
              512,
              252
            ],
            [
              518,
              224
            ],
            [
              478,
              214
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "中央裂谷内小岩簇=结构。"
    },
    {
      "partitionId": "ramp_pce_west",
      "label": "east plateau west ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            592.5,
            454.5
          ],
          [
            538,
            447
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
      "partitionId": "ramp_pcw_east",
      "label": "west plateau east ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            458.5,
            512.5
          ],
          [
            510.5,
            530.5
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
      "partitionId": "ramp_psw_ne",
      "label": "southwest pod NE ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            127.5,
            623.5
          ],
          [
            182.5,
            620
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
      "partitionId": "ramp_pnw_se",
      "label": "northwest pod SE ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            183,
            301
          ],
          [
            218,
            343.5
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
      "partitionId": "ramp_pse_nw",
      "label": "southeast pod NW ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            868,
            561.5
          ],
          [
            847.5,
            510.5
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
      "label": "west-mid pod east ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            133,
            401.5
          ],
          [
            186,
            387.5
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
      "partitionId": "ramp_pem_west",
      "label": "east-mid pod west ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            865,
            414
          ],
          [
            819.5,
            445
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
      "partitionId": "ramp_pswc_ne",
      "label": "southwest corner pod NE ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            176,
            781
          ],
          [
            200,
            731.5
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
      "label": "northeast pod SW ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            833.5,
            227.5
          ],
          [
            793,
            264.5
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
      "partitionId": "ramp_pse_south",
      "label": "southeast pod south ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            888,
            647.5
          ],
          [
            885.5,
            702.5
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
      "partitionId": "ramp_pem_north",
      "label": "east-mid pod north ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            877.5,
            346.5
          ],
          [
            859,
            295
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
      "partitionId": "ramp_psw_south",
      "label": "southwest pod south ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            117,
            732.5
          ],
          [
            118.5,
            787.5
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
      "partitionId": "ramp_pwm_north",
      "label": "west-mid pod north ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            99.5,
            362.5
          ],
          [
            91.5,
            308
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
      "partitionId": "ramp_pnw_north",
      "label": "northwest pod north ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            120,
            167.5
          ],
          [
            111,
            113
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
      "partitionId": "ramp_pne_east",
      "label": "northeast pod east ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            882.5,
            200
          ],
          [
            937,
            190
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
      "partitionId": "ramp_pswc_west",
      "label": "southwest corner pod west ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            117,
            826
          ],
          [
            63.5,
            813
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
      "青蓝植被实测仅零星小块:仅中心斑入 grass_sight,其余 16 块低于 0.25in 覆盖栅格可靠下限,显式排除并记录。",
      "裂谷深蓝(v<0.22)与暗地面(v 0.22-0.32)边界为软渐变,容差 ±16;星点雾光为装饰。",
      "中央小岩簇手绘包络 ±16;两块中央大台的腰部连接为台面延伸(同组件)。",
      "各岩台第二破口按全图判读补设:单破口台在审计中为死端(p2 侧口袋被路径叠加证实),第二破口位置 ±16 容差 pending review;若复核认定破口为闭合岩壁,删除并恢复死端诊断。",
      "裂谷片 comp #9(norm x462-537 y267-362)与中心植被斑量化叠合,显式排除该片(植被斑为独立实测特征保留);其裂谷身份由相邻沟系承载。"
    ]
  },
  "rulesSemanticsLayer": "separate: see the paired semantic-geometry binding",
  "trainingTruth": false,
  "artPartitionHash": "8cdcd9c344be45db47107ab39ff493cd118266bfa81196b52d94ac2ddf6672f3"
});
