// Ticket 24 / Slice 254-R8-4 — Frost LE Layer A art partition
// (human-reviewed measured partitions; visual classes only).

export const FROST_ART_PARTITION_V1 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_art_partition_v1",
  "version": "2.0.0",
  "seedId": "sc2_frost_le_v1",
  "displayName": "Frost LE",
  "gameEra": "starcraft_2",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/starcraft-2/frost-display-v1.png",
    "pixelSize": {
      "width": 1774,
      "height": 887
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "1014c392ae1ee6196bcf987b593918af594f61ca232dd829a93513aed79817e2"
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
      "partitionId": "mass_west_centre",
      "label": "mass west centre",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              62.5,
              822.5
            ],
            [
              82.5,
              762.5
            ],
            [
              112.5,
              762.5
            ],
            [
              137.5,
              742.5
            ],
            [
              167.5,
              742.5
            ],
            [
              147.5,
              727.5
            ],
            [
              147.5,
              697.5
            ],
            [
              157.5,
              682.5
            ],
            [
              197.5,
              677.5
            ],
            [
              202.5,
              672.5
            ],
            [
              207.5,
              667.5
            ],
            [
              207.5,
              612.5
            ],
            [
              167.5,
              617.5
            ],
            [
              147.5,
              597.5
            ],
            [
              142.5,
              602.5
            ],
            [
              152.5,
              617.5
            ],
            [
              177.5,
              622.5
            ],
            [
              177.5,
              657.5
            ],
            [
              162.5,
              662.5
            ],
            [
              152.5,
              682.5
            ],
            [
              127.5,
              682.5
            ],
            [
              107.5,
              652.5
            ],
            [
              52.5,
              657.5
            ],
            [
              17.5,
              792.5
            ],
            [
              62.5,
              822.5
            ]
          ],
          [
            [
              52.5,
              752.5
            ],
            [
              112.5,
              747.5
            ],
            [
              127.5,
              727.5
            ],
            [
              132.5,
              727.5
            ],
            [
              137.5,
              727.5
            ],
            [
              132.5,
              687.5
            ],
            [
              107.5,
              677.5
            ],
            [
              57.5,
              682.5
            ],
            [
              42.5,
              727.5
            ],
            [
              42.5,
              747.5
            ],
            [
              47.5,
              747.5
            ],
            [
              52.5,
              752.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 0,
        "componentCells": 439,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_centre_west_2",
      "label": "mass centre west 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              232.5,
              452.5
            ],
            [
              232.5,
              447.5
            ],
            [
              232.5,
              442.5
            ],
            [
              247.5,
              432.5
            ],
            [
              277.5,
              437.5
            ],
            [
              302.5,
              382.5
            ],
            [
              327.5,
              382.5
            ],
            [
              357.5,
              402.5
            ],
            [
              357.5,
              377.5
            ],
            [
              352.5,
              377.5
            ],
            [
              347.5,
              377.5
            ],
            [
              342.5,
              357.5
            ],
            [
              327.5,
              347.5
            ],
            [
              337.5,
              302.5
            ],
            [
              352.5,
              292.5
            ],
            [
              342.5,
              282.5
            ],
            [
              342.5,
              262.5
            ],
            [
              322.5,
              257.5
            ],
            [
              307.5,
              277.5
            ],
            [
              302.5,
              292.5
            ],
            [
              312.5,
              327.5
            ],
            [
              302.5,
              357.5
            ],
            [
              277.5,
              362.5
            ],
            [
              267.5,
              347.5
            ],
            [
              267.5,
              367.5
            ],
            [
              272.5,
              367.5
            ],
            [
              277.5,
              372.5
            ],
            [
              267.5,
              432.5
            ],
            [
              247.5,
              432.5
            ],
            [
              207.5,
              402.5
            ],
            [
              187.5,
              422.5
            ],
            [
              147.5,
              422.5
            ],
            [
              142.5,
              407.5
            ],
            [
              137.5,
              407.5
            ],
            [
              132.5,
              407.5
            ],
            [
              152.5,
              432.5
            ],
            [
              217.5,
              437.5
            ],
            [
              232.5,
              452.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 1,
        "componentCells": 399,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_northwest",
      "label": "mass northwest",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              252.5,
              267.5
            ],
            [
              282.5,
              247.5
            ],
            [
              292.5,
              217.5
            ],
            [
              307.5,
              207.5
            ],
            [
              312.5,
              177.5
            ],
            [
              302.5,
              167.5
            ],
            [
              297.5,
              132.5
            ],
            [
              272.5,
              117.5
            ],
            [
              257.5,
              92.5
            ],
            [
              257.5,
              72.5
            ],
            [
              277.5,
              32.5
            ],
            [
              272.5,
              27.5
            ],
            [
              272.5,
              22.5
            ],
            [
              252.5,
              52.5
            ],
            [
              227.5,
              62.5
            ],
            [
              227.5,
              92.5
            ],
            [
              212.5,
              112.5
            ],
            [
              212.5,
              127.5
            ],
            [
              237.5,
              132.5
            ],
            [
              242.5,
              117.5
            ],
            [
              287.5,
              127.5
            ],
            [
              287.5,
              172.5
            ],
            [
              272.5,
              177.5
            ],
            [
              257.5,
              202.5
            ],
            [
              242.5,
              202.5
            ],
            [
              237.5,
              222.5
            ],
            [
              232.5,
              222.5
            ],
            [
              227.5,
              222.5
            ],
            [
              252.5,
              267.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 2,
        "componentCells": 370,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_north_mid_east",
      "label": "mass north mid east",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              747.5,
              257.5
            ],
            [
              747.5,
              242.5
            ],
            [
              767.5,
              237.5
            ],
            [
              772.5,
              222.5
            ],
            [
              767.5,
              222.5
            ],
            [
              762.5,
              217.5
            ],
            [
              762.5,
              202.5
            ],
            [
              732.5,
              202.5
            ],
            [
              727.5,
              177.5
            ],
            [
              702.5,
              172.5
            ],
            [
              702.5,
              142.5
            ],
            [
              732.5,
              127.5
            ],
            [
              762.5,
              132.5
            ],
            [
              782.5,
              122.5
            ],
            [
              787.5,
              102.5
            ],
            [
              772.5,
              87.5
            ],
            [
              767.5,
              42.5
            ],
            [
              762.5,
              37.5
            ],
            [
              757.5,
              32.5
            ],
            [
              732.5,
              37.5
            ],
            [
              727.5,
              57.5
            ],
            [
              702.5,
              57.5
            ],
            [
              697.5,
              42.5
            ],
            [
              692.5,
              67.5
            ],
            [
              702.5,
              72.5
            ],
            [
              712.5,
              57.5
            ],
            [
              732.5,
              57.5
            ],
            [
              752.5,
              77.5
            ],
            [
              752.5,
              97.5
            ],
            [
              732.5,
              102.5
            ],
            [
              727.5,
              117.5
            ],
            [
              697.5,
              137.5
            ],
            [
              692.5,
              157.5
            ],
            [
              697.5,
              182.5
            ],
            [
              722.5,
              192.5
            ],
            [
              722.5,
              222.5
            ],
            [
              702.5,
              227.5
            ],
            [
              737.5,
              227.5
            ],
            [
              747.5,
              257.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 3,
        "componentCells": 323,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_west_south",
      "label": "mass west south",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              337.5,
              677.5
            ],
            [
              347.5,
              657.5
            ],
            [
              327.5,
              632.5
            ],
            [
              332.5,
              592.5
            ],
            [
              287.5,
              587.5
            ],
            [
              292.5,
              522.5
            ],
            [
              287.5,
              517.5
            ],
            [
              282.5,
              512.5
            ],
            [
              267.5,
              522.5
            ],
            [
              237.5,
              522.5
            ],
            [
              232.5,
              507.5
            ],
            [
              222.5,
              522.5
            ],
            [
              197.5,
              522.5
            ],
            [
              192.5,
              507.5
            ],
            [
              172.5,
              512.5
            ],
            [
              172.5,
              517.5
            ],
            [
              172.5,
              522.5
            ],
            [
              192.5,
              522.5
            ],
            [
              197.5,
              527.5
            ],
            [
              197.5,
              532.5
            ],
            [
              217.5,
              537.5
            ],
            [
              222.5,
              532.5
            ],
            [
              227.5,
              527.5
            ],
            [
              252.5,
              527.5
            ],
            [
              267.5,
              537.5
            ],
            [
              277.5,
              552.5
            ],
            [
              277.5,
              577.5
            ],
            [
              272.5,
              582.5
            ],
            [
              267.5,
              582.5
            ],
            [
              272.5,
              602.5
            ],
            [
              302.5,
              602.5
            ],
            [
              317.5,
              612.5
            ],
            [
              312.5,
              667.5
            ],
            [
              337.5,
              677.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 4,
        "componentCells": 238,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_west_edge",
      "label": "mass west edge",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              42.5,
              322.5
            ],
            [
              52.5,
              302.5
            ],
            [
              77.5,
              302.5
            ],
            [
              82.5,
              287.5
            ],
            [
              102.5,
              287.5
            ],
            [
              107.5,
              282.5
            ],
            [
              112.5,
              277.5
            ],
            [
              112.5,
              257.5
            ],
            [
              102.5,
              277.5
            ],
            [
              77.5,
              277.5
            ],
            [
              72.5,
              272.5
            ],
            [
              67.5,
              267.5
            ],
            [
              62.5,
              282.5
            ],
            [
              32.5,
              277.5
            ],
            [
              32.5,
              202.5
            ],
            [
              52.5,
              192.5
            ],
            [
              22.5,
              182.5
            ],
            [
              17.5,
              142.5
            ],
            [
              22.5,
              137.5
            ],
            [
              27.5,
              132.5
            ],
            [
              22.5,
              117.5
            ],
            [
              17.5,
              117.5
            ],
            [
              12.5,
              117.5
            ],
            [
              12.5,
              197.5
            ],
            [
              17.5,
              197.5
            ],
            [
              22.5,
              202.5
            ],
            [
              27.5,
              237.5
            ],
            [
              22.5,
              277.5
            ],
            [
              42.5,
              302.5
            ],
            [
              42.5,
              322.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 5,
        "componentCells": 187,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_east_centre",
      "label": "mass east centre",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              902.5,
              457.5
            ],
            [
              902.5,
              422.5
            ],
            [
              837.5,
              427.5
            ],
            [
              832.5,
              422.5
            ],
            [
              827.5,
              417.5
            ],
            [
              822.5,
              422.5
            ],
            [
              817.5,
              427.5
            ],
            [
              797.5,
              427.5
            ],
            [
              792.5,
              402.5
            ],
            [
              757.5,
              447.5
            ],
            [
              792.5,
              442.5
            ],
            [
              797.5,
              447.5
            ],
            [
              797.5,
              452.5
            ],
            [
              807.5,
              437.5
            ],
            [
              832.5,
              437.5
            ],
            [
              837.5,
              442.5
            ],
            [
              837.5,
              447.5
            ],
            [
              842.5,
              432.5
            ],
            [
              877.5,
              432.5
            ],
            [
              882.5,
              452.5
            ],
            [
              902.5,
              457.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 6,
        "componentCells": 137,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_southeast_mid",
      "label": "mass southeast mid",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              807.5,
              682.5
            ],
            [
              832.5,
              677.5
            ],
            [
              827.5,
              632.5
            ],
            [
              852.5,
              627.5
            ],
            [
              862.5,
              602.5
            ],
            [
              802.5,
              612.5
            ],
            [
              792.5,
              622.5
            ],
            [
              797.5,
              672.5
            ],
            [
              802.5,
              677.5
            ],
            [
              807.5,
              682.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 7,
        "componentCells": 135,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_west_centre_2",
      "label": "mass west centre 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              147.5,
              317.5
            ],
            [
              152.5,
              317.5
            ],
            [
              157.5,
              317.5
            ],
            [
              162.5,
              297.5
            ],
            [
              182.5,
              297.5
            ],
            [
              202.5,
              317.5
            ],
            [
              207.5,
              302.5
            ],
            [
              197.5,
              262.5
            ],
            [
              142.5,
              217.5
            ],
            [
              127.5,
              242.5
            ],
            [
              177.5,
              257.5
            ],
            [
              177.5,
              282.5
            ],
            [
              152.5,
              297.5
            ],
            [
              147.5,
              317.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 8,
        "componentCells": 129,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_road_west_mid",
      "label": "mass road west mid",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              447.5,
              337.5
            ],
            [
              462.5,
              327.5
            ],
            [
              462.5,
              207.5
            ],
            [
              447.5,
              212.5
            ],
            [
              452.5,
              247.5
            ],
            [
              432.5,
              292.5
            ],
            [
              432.5,
              297.5
            ],
            [
              432.5,
              302.5
            ],
            [
              452.5,
              307.5
            ],
            [
              447.5,
              337.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 9,
        "componentCells": 103,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_northwest_2",
      "label": "mass northwest 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              277.5,
              977.5
            ],
            [
              297.5,
              967.5
            ],
            [
              297.5,
              962.5
            ],
            [
              297.5,
              957.5
            ],
            [
              232.5,
              907.5
            ],
            [
              232.5,
              932.5
            ],
            [
              247.5,
              962.5
            ],
            [
              277.5,
              977.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 10,
        "componentCells": 101,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_east_edge_south",
      "label": "mass east edge south",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              937.5,
              817.5
            ],
            [
              952.5,
              817.5
            ],
            [
              957.5,
              802.5
            ],
            [
              987.5,
              782.5
            ],
            [
              957.5,
              752.5
            ],
            [
              947.5,
              767.5
            ],
            [
              932.5,
              767.5
            ],
            [
              937.5,
              817.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 11,
        "componentCells": 96,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_northeast_mid",
      "label": "mass northeast mid",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              757.5,
              882.5
            ],
            [
              782.5,
              877.5
            ],
            [
              782.5,
              857.5
            ],
            [
              807.5,
              847.5
            ],
            [
              812.5,
              812.5
            ],
            [
              787.5,
              837.5
            ],
            [
              747.5,
              827.5
            ],
            [
              757.5,
              842.5
            ],
            [
              757.5,
              882.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 12,
        "componentCells": 93,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_road_west_south",
      "label": "mass road west south",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              462.5,
              677.5
            ],
            [
              457.5,
              612.5
            ],
            [
              452.5,
              612.5
            ],
            [
              447.5,
              612.5
            ],
            [
              437.5,
              632.5
            ],
            [
              412.5,
              637.5
            ],
            [
              427.5,
              647.5
            ],
            [
              432.5,
              667.5
            ],
            [
              452.5,
              667.5
            ],
            [
              457.5,
              672.5
            ],
            [
              462.5,
              677.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 13,
        "componentCells": 81,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_east_north",
      "label": "mass east north",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              957.5,
              322.5
            ],
            [
              967.5,
              282.5
            ],
            [
              937.5,
              287.5
            ],
            [
              932.5,
              272.5
            ],
            [
              892.5,
              277.5
            ],
            [
              892.5,
              282.5
            ],
            [
              892.5,
              287.5
            ],
            [
              922.5,
              287.5
            ],
            [
              927.5,
              307.5
            ],
            [
              952.5,
              312.5
            ],
            [
              957.5,
              317.5
            ],
            [
              957.5,
              322.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 14,
        "componentCells": 81,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_east_centre_2",
      "label": "mass east centre 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              722.5,
              437.5
            ],
            [
              737.5,
              402.5
            ],
            [
              717.5,
              402.5
            ],
            [
              712.5,
              377.5
            ],
            [
              737.5,
              372.5
            ],
            [
              737.5,
              367.5
            ],
            [
              742.5,
              362.5
            ],
            [
              732.5,
              342.5
            ],
            [
              722.5,
              372.5
            ],
            [
              687.5,
              367.5
            ],
            [
              702.5,
              377.5
            ],
            [
              712.5,
              432.5
            ],
            [
              717.5,
              432.5
            ],
            [
              722.5,
              437.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 15,
        "componentCells": 78,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_southwest_2",
      "label": "mass southwest 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              372.5,
              127.5
            ],
            [
              382.5,
              97.5
            ],
            [
              387.5,
              92.5
            ],
            [
              392.5,
              92.5
            ],
            [
              382.5,
              42.5
            ],
            [
              442.5,
              42.5
            ],
            [
              442.5,
              37.5
            ],
            [
              437.5,
              32.5
            ],
            [
              422.5,
              27.5
            ],
            [
              377.5,
              37.5
            ],
            [
              367.5,
              22.5
            ],
            [
              377.5,
              52.5
            ],
            [
              372.5,
              127.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 16,
        "componentCells": 76,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_west_south_2",
      "label": "mass west south 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              247.5,
              877.5
            ],
            [
              262.5,
              872.5
            ],
            [
              242.5,
              862.5
            ],
            [
              242.5,
              842.5
            ],
            [
              257.5,
              827.5
            ],
            [
              212.5,
              837.5
            ],
            [
              202.5,
              822.5
            ],
            [
              202.5,
              842.5
            ],
            [
              187.5,
              852.5
            ],
            [
              237.5,
              857.5
            ],
            [
              247.5,
              877.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 17,
        "componentCells": 72,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_road_east_north",
      "label": "mass road east north",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              547.5,
              212.5
            ],
            [
              547.5,
              177.5
            ],
            [
              582.5,
              162.5
            ],
            [
              542.5,
              107.5
            ],
            [
              542.5,
              122.5
            ],
            [
              557.5,
              132.5
            ],
            [
              557.5,
              157.5
            ],
            [
              542.5,
              172.5
            ],
            [
              547.5,
              212.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 18,
        "componentCells": 70,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_road_east_mid",
      "label": "mass road east mid",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              542.5,
              367.5
            ],
            [
              542.5,
              302.5
            ],
            [
              562.5,
              297.5
            ],
            [
              562.5,
              237.5
            ],
            [
              542.5,
              242.5
            ],
            [
              542.5,
              367.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 19,
        "componentCells": 66,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_west_edge_mid",
      "label": "mass west edge mid",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              52.5,
              562.5
            ],
            [
              62.5,
              512.5
            ],
            [
              42.5,
              507.5
            ],
            [
              27.5,
              477.5
            ],
            [
              22.5,
              512.5
            ],
            [
              47.5,
              517.5
            ],
            [
              42.5,
              552.5
            ],
            [
              47.5,
              557.5
            ],
            [
              52.5,
              562.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 20,
        "componentCells": 65,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_northeast_2",
      "label": "mass northeast 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              722.5,
              982.5
            ],
            [
              737.5,
              972.5
            ],
            [
              742.5,
              952.5
            ],
            [
              767.5,
              947.5
            ],
            [
              757.5,
              922.5
            ],
            [
              722.5,
              947.5
            ],
            [
              722.5,
              982.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 21,
        "componentCells": 64,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_east_centre_3",
      "label": "mass east centre 3",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              887.5,
              522.5
            ],
            [
              897.5,
              507.5
            ],
            [
              897.5,
              482.5
            ],
            [
              872.5,
              487.5
            ],
            [
              842.5,
              477.5
            ],
            [
              837.5,
              492.5
            ],
            [
              877.5,
              502.5
            ],
            [
              887.5,
              522.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 22,
        "componentCells": 64,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_east_north_2",
      "label": "mass east north 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              797.5,
              312.5
            ],
            [
              847.5,
              312.5
            ],
            [
              817.5,
              302.5
            ],
            [
              822.5,
              262.5
            ],
            [
              797.5,
              272.5
            ],
            [
              797.5,
              312.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 23,
        "componentCells": 62,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_road_east_south",
      "label": "mass road east south",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              542.5,
              667.5
            ],
            [
              577.5,
              667.5
            ],
            [
              592.5,
              642.5
            ],
            [
              557.5,
              637.5
            ],
            [
              557.5,
              642.5
            ],
            [
              557.5,
              647.5
            ],
            [
              542.5,
              652.5
            ],
            [
              542.5,
              667.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 24,
        "componentCells": 59,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_west_south_3",
      "label": "mass west south 3",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              247.5,
              752.5
            ],
            [
              252.5,
              752.5
            ],
            [
              257.5,
              752.5
            ],
            [
              277.5,
              727.5
            ],
            [
              297.5,
              727.5
            ],
            [
              287.5,
              702.5
            ],
            [
              282.5,
              702.5
            ],
            [
              277.5,
              697.5
            ],
            [
              272.5,
              727.5
            ],
            [
              232.5,
              737.5
            ],
            [
              247.5,
              752.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 25,
        "componentCells": 58,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_centre_west_3",
      "label": "mass centre west 3",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              337.5,
              507.5
            ],
            [
              357.5,
              507.5
            ],
            [
              352.5,
              467.5
            ],
            [
              367.5,
              442.5
            ],
            [
              327.5,
              472.5
            ],
            [
              337.5,
              482.5
            ],
            [
              337.5,
              507.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 26,
        "componentCells": 58,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_southeast_2",
      "label": "mass southeast 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              962.5,
              712.5
            ],
            [
              952.5,
              662.5
            ],
            [
              917.5,
              662.5
            ],
            [
              897.5,
              647.5
            ],
            [
              892.5,
              652.5
            ],
            [
              887.5,
              652.5
            ],
            [
              902.5,
              667.5
            ],
            [
              947.5,
              677.5
            ],
            [
              952.5,
              707.5
            ],
            [
              957.5,
              707.5
            ],
            [
              962.5,
              712.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 27,
        "componentCells": 57,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_east_north_3",
      "label": "mass east north 3",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              667.5,
              312.5
            ],
            [
              682.5,
              307.5
            ],
            [
              687.5,
              287.5
            ],
            [
              687.5,
              267.5
            ],
            [
              682.5,
              262.5
            ],
            [
              677.5,
              257.5
            ],
            [
              672.5,
              257.5
            ],
            [
              667.5,
              262.5
            ],
            [
              667.5,
              277.5
            ],
            [
              652.5,
              282.5
            ],
            [
              667.5,
              297.5
            ],
            [
              667.5,
              312.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 28,
        "componentCells": 56,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "mass_road_east_south_2",
      "label": "mass road east south 2",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              622.5,
              92.5
            ],
            [
              627.5,
              92.5
            ],
            [
              632.5,
              92.5
            ],
            [
              632.5,
              57.5
            ],
            [
              617.5,
              12.5
            ],
            [
              612.5,
              47.5
            ],
            [
              627.5,
              62.5
            ],
            [
              622.5,
              92.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "(h in [60,120] or [180,240]) and v <= 0.5 and s <= 0.45 and tex >= 15 (dark rock+shrub ridges only; snowbank mound tops are walkable ground); road corridor cut x 468-540; closing 2",
        "componentIndex": 31,
        "componentCells": 45,
        "gridHash": "dc7f5e697e8c776603733c4fe78aabf74712d24299fb4e669955a84c523d6d1c",
        "epsilonUsed": 6
      },
      "reviewNote": "深色岩脊+灌木带=不可通行岩体(挡移动与视线);雪丘顶为可走地面,不入此区域。"
    },
    {
      "partitionId": "ice_road_north",
      "label": "centre road north cracked ice",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              478,
              685
            ],
            [
              530,
              685
            ],
            [
              530,
              875
            ],
            [
              478,
              875
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "裂纹冰带=危害(同水域:挡移动不挡视线)。"
    },
    {
      "partitionId": "ice_road_mid_north",
      "label": "centre road mid-north cracked ice",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              472,
              435
            ],
            [
              528,
              435
            ],
            [
              528,
              565
            ],
            [
              472,
              565
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "裂纹冰带=危害。"
    },
    {
      "partitionId": "ice_road_mid_south",
      "label": "centre road mid-south cracked ice",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              472,
              155
            ],
            [
              528,
              155
            ],
            [
              528,
              265
            ],
            [
              472,
              265
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "裂纹冰带=危害。"
    },
    {
      "partitionId": "ice_road_south",
      "label": "centre road south cracked ice",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              478,
              60
            ],
            [
              530,
              60
            ],
            [
              530,
              120
            ],
            [
              478,
              120
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "裂纹冰带=危害。"
    }
  ],
  "review": {
    "authoredAt": "2026-09-24",
    "author": "kimi-project-d-ui-lead",
    "method": "cv_candidate_human_reviewed_r8-4",
    "toolchain": "ticket-24-slice-254r8-2-measure-kit-v1",
    "candidateContoursOnly": "visual classes carry no rules semantics",
    "ambiguities": [
      "全图按单层地面建模:连通性复核发现雪丘顶并入岩体会封死西南部署口袋(前沿=0、去冰带仍封死),逐段复核后判定**丘顶为可走缓坡地面、仅深色岩脊+灌木带不可通行**(rim 有缺口);该读法同时消解 p2 部署锚点落丘顶的绑定冲突。",
      "中央路 4 条裂纹冰带按危害(挡移动不挡视线)手绘;若为可通行冰面,中央路连通会显著变化——叠加图复核点。",
      "蓝色晶矿簇/桔色警示灯为装饰,不设区域;小岩件(comp#29/#30/#31/#33,覆盖率 1.79-2.14 超界)显式排除并记录。"
    ]
  },
  "rulesSemanticsLayer": "separate: see the paired semantic-geometry binding",
  "trainingTruth": false,
  "artPartitionHash": "9568ff947a2e9a5ac1ca0af0ef0ca4dcd988a91689af16f9a09df6e8f5c9357f"
});
