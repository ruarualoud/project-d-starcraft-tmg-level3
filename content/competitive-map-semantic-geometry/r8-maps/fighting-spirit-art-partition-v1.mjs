// Ticket 24 / Slice 254-R8-4 — Fighting Spirit Layer A art partition
// (human-reviewed measured partitions; visual classes only).

export const FIGHTING_SPIRIT_ART_PARTITION_V1 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_art_partition_v1",
  "version": "2.0.0",
  "seedId": "sc1_fighting_spirit_1_4_v1",
  "displayName": "Fighting Spirit",
  "gameEra": "brood_war",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/brood-war/fighting-spirit-display-v2.png",
    "pixelSize": {
      "width": 1536,
      "height": 1024
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "38fd952f2e854c12780f0e065ca383d9c248c3a87854700125a550f4c94fc6b2"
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
      "partitionId": "river_north_center",
      "label": "river north center",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              542.5,
              947.5
            ],
            [
              562.5,
              947.5
            ],
            [
              562.5,
              932.5
            ],
            [
              577.5,
              922.5
            ],
            [
              552.5,
              887.5
            ],
            [
              557.5,
              867.5
            ],
            [
              547.5,
              817.5
            ],
            [
              562.5,
              792.5
            ],
            [
              532.5,
              762.5
            ],
            [
              517.5,
              772.5
            ],
            [
              502.5,
              822.5
            ],
            [
              472.5,
              852.5
            ],
            [
              497.5,
              877.5
            ],
            [
              497.5,
              837.5
            ],
            [
              517.5,
              807.5
            ],
            [
              537.5,
              802.5
            ],
            [
              542.5,
              807.5
            ],
            [
              547.5,
              812.5
            ],
            [
              532.5,
              872.5
            ],
            [
              552.5,
              897.5
            ],
            [
              527.5,
              917.5
            ],
            [
              527.5,
              932.5
            ],
            [
              542.5,
              947.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 0,
        "componentCells": 266,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_west_mid",
      "label": "river west mid",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              77.5,
              587.5
            ],
            [
              117.5,
              547.5
            ],
            [
              137.5,
              547.5
            ],
            [
              172.5,
              567.5
            ],
            [
              187.5,
              552.5
            ],
            [
              187.5,
              522.5
            ],
            [
              147.5,
              547.5
            ],
            [
              132.5,
              532.5
            ],
            [
              112.5,
              537.5
            ],
            [
              97.5,
              517.5
            ],
            [
              72.5,
              517.5
            ],
            [
              67.5,
              542.5
            ],
            [
              87.5,
              557.5
            ],
            [
              77.5,
              587.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 1,
        "componentCells": 167,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_east_mid",
      "label": "river east mid",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              802.5,
              442.5
            ],
            [
              827.5,
              427.5
            ],
            [
              877.5,
              442.5
            ],
            [
              877.5,
              437.5
            ],
            [
              877.5,
              432.5
            ],
            [
              867.5,
              417.5
            ],
            [
              847.5,
              427.5
            ],
            [
              812.5,
              417.5
            ],
            [
              737.5,
              327.5
            ],
            [
              742.5,
              352.5
            ],
            [
              732.5,
              372.5
            ],
            [
              762.5,
              372.5
            ],
            [
              752.5,
              387.5
            ],
            [
              757.5,
              402.5
            ],
            [
              772.5,
              387.5
            ],
            [
              787.5,
              392.5
            ],
            [
              792.5,
              397.5
            ],
            [
              797.5,
              402.5
            ],
            [
              787.5,
              432.5
            ],
            [
              802.5,
              442.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 2,
        "componentCells": 158,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_center_east",
      "label": "river center east",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              702.5,
              647.5
            ],
            [
              707.5,
              642.5
            ],
            [
              712.5,
              637.5
            ],
            [
              717.5,
              642.5
            ],
            [
              722.5,
              647.5
            ],
            [
              727.5,
              642.5
            ],
            [
              732.5,
              642.5
            ],
            [
              762.5,
              612.5
            ],
            [
              767.5,
              582.5
            ],
            [
              752.5,
              567.5
            ],
            [
              712.5,
              607.5
            ],
            [
              697.5,
              632.5
            ],
            [
              702.5,
              647.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 3,
        "componentCells": 137,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_west_south",
      "label": "river west south",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              172.5,
              457.5
            ],
            [
              187.5,
              452.5
            ],
            [
              177.5,
              422.5
            ],
            [
              182.5,
              417.5
            ],
            [
              187.5,
              412.5
            ],
            [
              217.5,
              417.5
            ],
            [
              232.5,
              397.5
            ],
            [
              192.5,
              382.5
            ],
            [
              157.5,
              407.5
            ],
            [
              152.5,
              412.5
            ],
            [
              152.5,
              417.5
            ],
            [
              167.5,
              432.5
            ],
            [
              172.5,
              457.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 4,
        "componentCells": 126,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_center_north",
      "label": "river center north",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              577.5,
              782.5
            ],
            [
              582.5,
              782.5
            ],
            [
              587.5,
              777.5
            ],
            [
              592.5,
              757.5
            ],
            [
              637.5,
              732.5
            ],
            [
              637.5,
              717.5
            ],
            [
              652.5,
              702.5
            ],
            [
              652.5,
              697.5
            ],
            [
              647.5,
              692.5
            ],
            [
              642.5,
              692.5
            ],
            [
              637.5,
              692.5
            ],
            [
              607.5,
              732.5
            ],
            [
              592.5,
              742.5
            ],
            [
              572.5,
              737.5
            ],
            [
              552.5,
              757.5
            ],
            [
              577.5,
              782.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 5,
        "componentCells": 121,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_south_center",
      "label": "river south center",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              497.5,
              87.5
            ],
            [
              527.5,
              57.5
            ],
            [
              562.5,
              42.5
            ],
            [
              567.5,
              7.5
            ],
            [
              532.5,
              42.5
            ],
            [
              482.5,
              72.5
            ],
            [
              497.5,
              87.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 6,
        "componentCells": 93,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_southwest",
      "label": "river southwest",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              332.5,
              287.5
            ],
            [
              347.5,
              287.5
            ],
            [
              342.5,
              282.5
            ],
            [
              347.5,
              277.5
            ],
            [
              367.5,
              272.5
            ],
            [
              392.5,
              247.5
            ],
            [
              377.5,
              232.5
            ],
            [
              362.5,
              232.5
            ],
            [
              332.5,
              267.5
            ],
            [
              327.5,
              267.5
            ],
            [
              322.5,
              267.5
            ],
            [
              332.5,
              287.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 7,
        "componentCells": 92,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_east_south",
      "label": "river east south",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              917.5,
              442.5
            ],
            [
              927.5,
              417.5
            ],
            [
              947.5,
              427.5
            ],
            [
              977.5,
              392.5
            ],
            [
              957.5,
              407.5
            ],
            [
              927.5,
              382.5
            ],
            [
              927.5,
              402.5
            ],
            [
              897.5,
              417.5
            ],
            [
              897.5,
              422.5
            ],
            [
              897.5,
              427.5
            ],
            [
              917.5,
              442.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 8,
        "componentCells": 90,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_center_south",
      "label": "river center south",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              652.5,
              282.5
            ],
            [
              677.5,
              262.5
            ],
            [
              677.5,
              257.5
            ],
            [
              677.5,
              252.5
            ],
            [
              657.5,
              262.5
            ],
            [
              647.5,
              217.5
            ],
            [
              622.5,
              202.5
            ],
            [
              622.5,
              217.5
            ],
            [
              642.5,
              247.5
            ],
            [
              637.5,
              262.5
            ],
            [
              652.5,
              282.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 9,
        "componentCells": 86,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_west_center",
      "label": "river west center",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              247.5,
              382.5
            ],
            [
              277.5,
              342.5
            ],
            [
              297.5,
              342.5
            ],
            [
              272.5,
              317.5
            ],
            [
              232.5,
              362.5
            ],
            [
              232.5,
              367.5
            ],
            [
              232.5,
              372.5
            ],
            [
              247.5,
              382.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 10,
        "componentCells": 85,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_west_north",
      "label": "river west north",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              242.5,
              637.5
            ],
            [
              247.5,
              637.5
            ],
            [
              252.5,
              632.5
            ],
            [
              247.5,
              612.5
            ],
            [
              217.5,
              572.5
            ],
            [
              197.5,
              562.5
            ],
            [
              197.5,
              587.5
            ],
            [
              232.5,
              602.5
            ],
            [
              207.5,
              612.5
            ],
            [
              242.5,
              637.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 12,
        "componentCells": 78,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_northwest_2",
      "label": "river northwest 2",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              312.5,
              797.5
            ],
            [
              332.5,
              787.5
            ],
            [
              337.5,
              767.5
            ],
            [
              322.5,
              752.5
            ],
            [
              277.5,
              737.5
            ],
            [
              277.5,
              742.5
            ],
            [
              277.5,
              747.5
            ],
            [
              312.5,
              777.5
            ],
            [
              312.5,
              797.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 13,
        "componentCells": 75,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_south_center_2",
      "label": "river south center 2",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              432.5,
              122.5
            ],
            [
              462.5,
              122.5
            ],
            [
              442.5,
              97.5
            ],
            [
              457.5,
              72.5
            ],
            [
              452.5,
              67.5
            ],
            [
              447.5,
              62.5
            ],
            [
              422.5,
              97.5
            ],
            [
              407.5,
              97.5
            ],
            [
              432.5,
              122.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 14,
        "componentCells": 67,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "river_southwest_3",
      "label": "river southwest 3",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              167.5,
              57.5
            ],
            [
              232.5,
              52.5
            ],
            [
              232.5,
              47.5
            ],
            [
              232.5,
              42.5
            ],
            [
              217.5,
              27.5
            ],
            [
              197.5,
              47.5
            ],
            [
              167.5,
              37.5
            ],
            [
              167.5,
              57.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [130,178] and s >= 0.18 and v < 0.42 (swamp teal channels)",
        "componentIndex": 15,
        "componentCells": 59,
        "gridHash": "e11b0eb730d4346436f28dd60cb9f2bb7323ed7f0b4f5c09a3cb5b1140b51c0b",
        "epsilonUsed": 6
      },
      "reviewNote": "沼泽河网按实测域逐一收录;矿物蓝点不在谓词内,无需排除。"
    },
    {
      "partitionId": "outcrop_west_center",
      "label": "outcrop west center",
      "visualClass": "cover_rubble",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              318,
              375.5
            ],
            [
              337,
              359
            ],
            [
              347.5,
              369
            ],
            [
              358.5,
              362.5
            ],
            [
              349.5,
              346.5
            ],
            [
              306.5,
              332.5
            ],
            [
              323,
              316.5
            ],
            [
              328,
              311.5
            ],
            [
              334,
              313
            ],
            [
              340.5,
              321
            ],
            [
              312,
              279.5
            ],
            [
              289.5,
              260
            ],
            [
              273,
              260.5
            ],
            [
              239.5,
              311
            ],
            [
              271,
              298
            ],
            [
              318.5,
              355.5
            ],
            [
              318,
              375.5
            ]
          ],
          [
            [
              302.5,
              312.5
            ],
            [
              307.5,
              307.5
            ],
            [
              292.5,
              282.5
            ],
            [
              287.5,
              287.5
            ],
            [
              287.5,
              292.5
            ],
            [
              302.5,
              312.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [35,55] and s in [0.2,0.5] and v >= 0.42 (rock outcrops)",
        "componentIndex": 0,
        "componentCells": 151,
        "gridHash": "3c9ba695a5ec962cf0c84d41e0562eb67da0f59b88860e8a60800f7ba2dde63a",
        "epsilonUsed": 6
      },
      "reviewNote": "高台脚下的碎石原,可通行轻掩体,按 ±16 容差外扩 8 归一化单位至覆盖栅格可靠尺寸;无整块巨石结构(中央石拱门单列)。"
    },
    {
      "partitionId": "outcrop_west_south",
      "label": "outcrop west south",
      "visualClass": "cover_rubble",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              239,
              754.5
            ],
            [
              279.5,
              730.5
            ],
            [
              274.5,
              710.5
            ],
            [
              240,
              699.5
            ],
            [
              273,
              654.5
            ],
            [
              292,
              661
            ],
            [
              305.5,
              686.5
            ],
            [
              325.5,
              687
            ],
            [
              279,
              644.5
            ],
            [
              278.5,
              624.5
            ],
            [
              273,
              644.5
            ],
            [
              229.5,
              699
            ],
            [
              254.5,
              730
            ],
            [
              239,
              754.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [35,55] and s in [0.2,0.5] and v >= 0.42 (rock outcrops)",
        "componentIndex": 1,
        "componentCells": 119,
        "gridHash": "3c9ba695a5ec962cf0c84d41e0562eb67da0f59b88860e8a60800f7ba2dde63a",
        "epsilonUsed": 6
      },
      "reviewNote": "高台脚下的碎石原,可通行轻掩体,按 ±16 容差外扩 8 归一化单位至覆盖栅格可靠尺寸;无整块巨石结构(中央石拱门单列)。"
    },
    {
      "partitionId": "outcrop_west_north",
      "label": "outcrop west north",
      "visualClass": "cover_rubble",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              292.5,
              860.5
            ],
            [
              330.5,
              839
            ],
            [
              280.5,
              790
            ],
            [
              265.5,
              819
            ],
            [
              292.5,
              860.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [35,55] and s in [0.2,0.5] and v >= 0.42 (rock outcrops)",
        "componentIndex": 2,
        "componentCells": 70,
        "gridHash": "3c9ba695a5ec962cf0c84d41e0562eb67da0f59b88860e8a60800f7ba2dde63a",
        "epsilonUsed": 6
      },
      "reviewNote": "高台脚下的碎石原,可通行轻掩体,按 ±16 容差外扩 8 归一化单位至覆盖栅格可靠尺寸;无整块巨石结构(中央石拱门单列)。"
    },
    {
      "partitionId": "outcrop_east_center",
      "label": "outcrop east center",
      "visualClass": "cover_rubble",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              843,
              660.5
            ],
            [
              860.5,
              631.5
            ],
            [
              875.5,
              632
            ],
            [
              849,
              589.5
            ],
            [
              810,
              625.5
            ],
            [
              810,
              645
            ],
            [
              843,
              660.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [35,55] and s in [0.2,0.5] and v >= 0.42 (rock outcrops)",
        "componentIndex": 3,
        "componentCells": 69,
        "gridHash": "3c9ba695a5ec962cf0c84d41e0562eb67da0f59b88860e8a60800f7ba2dde63a",
        "epsilonUsed": 6
      },
      "reviewNote": "高台脚下的碎石原,可通行轻掩体,按 ±16 容差外扩 8 归一化单位至覆盖栅格可靠尺寸;无整块巨石结构(中央石拱门单列)。"
    },
    {
      "partitionId": "plateau_northwest",
      "label": "Northwest main plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              0,
              1000
            ],
            [
              245,
              1000
            ],
            [
              272,
              960
            ],
            [
              258,
              918
            ],
            [
              272,
              858
            ],
            [
              265,
              798
            ],
            [
              262,
              758
            ],
            [
              248,
              738
            ],
            [
              198,
              726
            ],
            [
              148,
              742
            ],
            [
              98,
              738
            ],
            [
              48,
              733
            ],
            [
              0,
              728
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "台面与低地草色同簇,按岩缘内沿手绘,容差 ±16 归一化单位。"
    },
    {
      "partitionId": "plateau_northeast",
      "label": "Northeast main plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              752,
              1000
            ],
            [
              1000,
              1000
            ],
            [
              1000,
              730
            ],
            [
              955,
              742
            ],
            [
              905,
              735
            ],
            [
              858,
              748
            ],
            [
              810,
              762
            ],
            [
              758,
              745
            ],
            [
              745,
              795
            ],
            [
              762,
              855
            ],
            [
              740,
              920
            ],
            [
              762,
              965
            ],
            [
              745,
              1000
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "同 NW 台,按岩缘内沿手绘。"
    },
    {
      "partitionId": "plateau_southwest",
      "label": "Southwest main plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              0,
              272
            ],
            [
              48,
              265
            ],
            [
              98,
              262
            ],
            [
              148,
              258
            ],
            [
              198,
              272
            ],
            [
              228,
              242
            ],
            [
              258,
              210
            ],
            [
              245,
              165
            ],
            [
              215,
              130
            ],
            [
              160,
              105
            ],
            [
              95,
              92
            ],
            [
              40,
              80
            ],
            [
              0,
              68
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "同 NW 台,按岩缘内沿手绘。"
    },
    {
      "partitionId": "plateau_southeast",
      "label": "Southeast main plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              762,
              255
            ],
            [
              812,
              268
            ],
            [
              852,
              255
            ],
            [
              905,
              262
            ],
            [
              955,
              258
            ],
            [
              1000,
              268
            ],
            [
              1000,
              28
            ],
            [
              955,
              20
            ],
            [
              905,
              26
            ],
            [
              852,
              18
            ],
            [
              812,
              30
            ],
            [
              788,
              58
            ],
            [
              765,
              102
            ],
            [
              748,
              152
            ],
            [
              762,
              202
            ],
            [
              748,
              235
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "东南角主台;西/北岩缘内沿手绘,东缘贴图边。"
    },
    {
      "partitionId": "plateau_northwest_rim",
      "label": "NW plateau rim cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            0,
            728
          ],
          [
            48,
            733
          ],
          [
            98,
            738
          ],
          [
            148,
            742
          ],
          [
            198,
            726
          ],
          [
            248,
            738
          ],
          [
            262,
            758
          ],
          [
            265,
            798
          ],
          [
            272,
            858
          ],
          [
            258,
            918
          ],
          [
            272,
            960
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
      "partitionId": "plateau_northeast_rim",
      "label": "NE plateau rim cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            745,
            795
          ],
          [
            758,
            745
          ],
          [
            810,
            762
          ],
          [
            858,
            748
          ],
          [
            905,
            735
          ],
          [
            955,
            742
          ],
          [
            1000,
            730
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
      "partitionId": "plateau_southwest_rim",
      "label": "SW plateau rim cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            0,
            272
          ],
          [
            48,
            265
          ],
          [
            98,
            262
          ],
          [
            148,
            258
          ],
          [
            198,
            272
          ],
          [
            228,
            242
          ],
          [
            258,
            210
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
      "partitionId": "plateau_southeast_rim_north",
      "label": "SE plateau north rim cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            788,
            305
          ],
          [
            812,
            268
          ],
          [
            852,
            255
          ],
          [
            905,
            262
          ],
          [
            955,
            258
          ],
          [
            1000,
            268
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
      "partitionId": "plateau_southeast_rim_west",
      "label": "SE plateau west rim cliff",
      "visualClass": "cliff_rim",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            762,
            255
          ],
          [
            748,
            235
          ],
          [
            762,
            202
          ],
          [
            748,
            152
          ],
          [
            765,
            102
          ],
          [
            788,
            58
          ],
          [
            812,
            30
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
      "partitionId": "ruin_x_west",
      "label": "West X-arch ruin",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              480,
              552
            ],
            [
              494,
              538
            ],
            [
              457,
              501
            ],
            [
              494,
              464
            ],
            [
              480,
              450
            ],
            [
              443,
              487
            ],
            [
              406,
              450
            ],
            [
              392,
              464
            ],
            [
              429,
              501
            ],
            [
              392,
              538
            ],
            [
              406,
              552
            ],
            [
              443,
              515
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "按 X 形外沿生成的 16 点简单环;不遮挡中心土台。"
    },
    {
      "partitionId": "ruin_x_east",
      "label": "East X-arch ruin",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              610,
              552
            ],
            [
              624,
              538
            ],
            [
              587,
              501
            ],
            [
              624,
              464
            ],
            [
              610,
              450
            ],
            [
              573,
              487
            ],
            [
              536,
              450
            ],
            [
              522,
              464
            ],
            [
              559,
              501
            ],
            [
              522,
              538
            ],
            [
              536,
              552
            ],
            [
              573,
              515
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
      "partitionId": "central_foliage_mound",
      "label": "Central foliage mound",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              380,
              600
            ],
            [
              500,
              625
            ],
            [
              620,
              600
            ],
            [
              650,
              500
            ],
            [
              620,
              400
            ],
            [
              500,
              375
            ],
            [
              380,
              400
            ],
            [
              355,
              500
            ]
          ],
          [
            [
              481,
              559
            ],
            [
              501,
              539
            ],
            [
              463,
              501
            ],
            [
              501,
              463
            ],
            [
              481,
              443
            ],
            [
              443,
              481
            ],
            [
              405,
              443
            ],
            [
              385,
              463
            ],
            [
              423,
              501
            ],
            [
              385,
              539
            ],
            [
              405,
              559
            ],
            [
              443,
              521
            ]
          ],
          [
            [
              611,
              559
            ],
            [
              631,
              539
            ],
            [
              593,
              501
            ],
            [
              631,
              463
            ],
            [
              611,
              443
            ],
            [
              573,
              481
            ],
            [
              535,
              443
            ],
            [
              515,
              463
            ],
            [
              553,
              501
            ],
            [
              515,
              539
            ],
            [
              535,
              559
            ],
            [
              573,
              521
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "雕像为装饰点,不单列;整盘按草丛断视线处理。"
    },
    {
      "partitionId": "ramp_nw_south",
      "label": "NW plateau south ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            195,
            688
          ],
          [
            195,
            728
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
      "partitionId": "ramp_ne_west",
      "label": "NE plateau west ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            714,
            863
          ],
          [
            758,
            863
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
      "partitionId": "ramp_sw_east",
      "label": "SW plateau east ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            237,
            188
          ],
          [
            237,
            232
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
      "partitionId": "ramp_se_north",
      "label": "SE plateau north ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            866,
            232
          ],
          [
            866,
            276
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
      "四角高台台面与低地草色同簇,台缘按岩缘内沿手绘(±16 容差);若日后有更高分辨率描边证据,只修轮廓不改接口。",
      "中央 X 形石拱门为苔暗石材,与丛林阴影同像素簇,按 X 形手配包络;其精确臂宽在容差内。",
      "台缘亮蓝点为矿物装饰,不入任何区域;岩原碎石整体为 ordinary_cover,不升格结构。",
      "丛林判定:图边深色树带为边界装饰(visual_only,不入规则层);内测小树簇逐个低于 0.25in 覆盖栅格可靠下限(最大 61 格,覆盖率 >1.75),显式排除并记录——本图 Layer B 的 grass_sight 仅中央丛林土台(含 X 拱门孔洞)。",
      "河网在陆桥处被多数票清理断开的多段,按实测连通域逐段收录;两域间窄陆桥(≥2 格)如实保持可通行。",
      "细河道 comp #11(river_southwest_2, norm x322-427 y27-92,覆盖率 1.85)低于 0.25in 覆盖栅格可靠下限且外扩无效(细长蜿蜒形),显式排除并记录;其水面在美术上宽不足 0.5in,不改变两侧连通。"
    ]
  },
  "rulesSemanticsLayer": "separate: see the paired semantic-geometry binding",
  "trainingTruth": false,
  "artPartitionHash": "1f6f04f33c9d89bd3892bdc23c28c396946e666155cf255a8f56a2f50f188e11"
});
