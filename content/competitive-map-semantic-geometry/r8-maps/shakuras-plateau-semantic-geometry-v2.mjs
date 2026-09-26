// Ticket 24 / Slice 254-R8-4 — Shakuras Plateau Layer B rules-semantics
// binding (art-true), human-reviewed. Generated deterministically by
// scripts/support/ticket-24-slice-254r8-4-map-authoring-v1.mjs;
// regeneration must be byte-identical (drift guard in the slice gate).

export const SHAKURAS_PLATEAU_SEMANTIC_GEOMETRY_V2 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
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
  "regions": [
    {
      "regionId": "chasm_south_center",
      "label": "chasm south center",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #0, 335 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_northeast_edge",
      "label": "chasm northeast edge",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #1, 210 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_center",
      "label": "chasm center",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #2, 201 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_east_mid",
      "label": "chasm east mid",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #3, 196 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_northeast_2",
      "label": "chasm northeast 2",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #4, 175 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_north_center",
      "label": "chasm north center",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #5, 172 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_northwest_edge",
      "label": "chasm northwest edge",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #6, 167 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_west_mid",
      "label": "chasm west mid",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #7, 153 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_center_east",
      "label": "chasm center east",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #8, 150 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_south_west",
      "label": "chasm south west",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #10, 109 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_west_north",
      "label": "chasm west north",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #11, 106 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_east_north",
      "label": "chasm east north",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #12, 105 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "chasm_south_east",
      "label": "chasm south east",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.22 and s >= 0.25 (deep chasm navy)); component #13, 99 cells",
      "reviewNote": "深蓝裂谷沟系;挡移动不挡视线。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "plateau_west",
      "label": "plateau west",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate plateaus: v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)); component #0, 3948 cells",
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "plateau_west_cliff_1",
      "label": "plateau_west cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "plateau_west",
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
      }
    },
    {
      "regionId": "plateau_east",
      "label": "plateau east",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate plateaus: v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)); component #1, 3658 cells",
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "plateau_east_cliff_1",
      "label": "plateau_east cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "plateau_east",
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
      }
    },
    {
      "regionId": "pod_southwest",
      "label": "pod southwest",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate plateaus: v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)); component #2, 602 cells",
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pod_southwest_cliff_1",
      "label": "pod_southwest cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_southwest",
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
      }
    },
    {
      "regionId": "pod_southwest_cliff_2",
      "label": "pod_southwest cliff 2",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_southwest",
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
      }
    },
    {
      "regionId": "pod_northwest",
      "label": "pod northwest",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate plateaus: v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)); component #3, 536 cells",
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pod_northwest_cliff_1",
      "label": "pod_northwest cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_northwest",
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
      }
    },
    {
      "regionId": "pod_northwest_cliff_2",
      "label": "pod_northwest cliff 2",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_northwest",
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
      }
    },
    {
      "regionId": "pod_southeast",
      "label": "pod southeast",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate plateaus: v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)); component #4, 523 cells",
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pod_southeast_cliff_1",
      "label": "pod_southeast cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_southeast",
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
      }
    },
    {
      "regionId": "pod_southeast_cliff_2",
      "label": "pod_southeast cliff 2",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_southeast",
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
      }
    },
    {
      "regionId": "pod_southeast_cliff_3",
      "label": "pod_southeast cliff 3",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_southeast",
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
      }
    },
    {
      "regionId": "pod_west_mid",
      "label": "pod west mid",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate plateaus: v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)); component #5, 382 cells",
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pod_west_mid_cliff_1",
      "label": "pod_west_mid cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_west_mid",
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
      }
    },
    {
      "regionId": "pod_east_mid",
      "label": "pod east mid",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate plateaus: v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)); component #6, 362 cells",
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pod_east_mid_cliff_1",
      "label": "pod_east_mid cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_east_mid",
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
      }
    },
    {
      "regionId": "pod_southwest_corner",
      "label": "pod southwest corner",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate plateaus: v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)); component #7, 338 cells",
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pod_southwest_corner_cliff_1",
      "label": "pod_southwest_corner cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_southwest_corner",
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
      }
    },
    {
      "regionId": "pod_northeast",
      "label": "pod northeast",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate plateaus: v in [0.26,0.42) and s < 0.22 (plateau grey rock incl. darker corner rock)); component #8, 337 cells",
      "reviewNote": "灰岩台地=高台(角落暗岩同属台面,实测同组件/同谓词);白岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pod_northeast_cliff_1",
      "label": "pod_northeast cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_northeast",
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
      }
    },
    {
      "regionId": "pod_northeast_cliff_2",
      "label": "pod_northeast cliff 2",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_northeast",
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
      }
    },
    {
      "regionId": "pod_northeast_cliff_3",
      "label": "pod_northeast cliff 3",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pod_northeast",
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
      }
    },
    {
      "regionId": "flora_center",
      "label": "flora center",
      "semanticClass": "grass_sight",
      "rulesSemantics": "breaks_sight_does_not_block_movement",
      "artEvidence": "measured (predicate flora: h in [190,215] and s >= 0.30 and v < 0.55 (teal flora)); component #0, 80 cells",
      "reviewNote": "中心青蓝植被斑;其余小块低于覆盖栅格下限排除(见歧义)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "centre_rocks",
      "label": "centre rock cluster",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "small dark rock cluster in the centre chasm, full view",
      "reviewNote": "中央裂谷内小岩簇=结构。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "ramp_pce_west",
      "label": "east plateau west ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the west rim facing the centre chasm",
      "reviewNote": "",
      "linkedRegionId": "plateau_east",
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
      }
    },
    {
      "regionId": "ramp_pcw_east",
      "label": "west plateau east ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the east rim",
      "reviewNote": "",
      "linkedRegionId": "plateau_west",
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
      }
    },
    {
      "regionId": "ramp_psw_ne",
      "label": "southwest pod NE ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the northeast rim",
      "reviewNote": "",
      "linkedRegionId": "pod_southwest",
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
      }
    },
    {
      "regionId": "ramp_pnw_se",
      "label": "northwest pod SE ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the southeast rim",
      "reviewNote": "",
      "linkedRegionId": "pod_northwest",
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
      }
    },
    {
      "regionId": "ramp_pse_nw",
      "label": "southeast pod NW ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the northwest rim",
      "reviewNote": "",
      "linkedRegionId": "pod_southeast",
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
      }
    },
    {
      "regionId": "ramp_pwm_east",
      "label": "west-mid pod east ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the east rim",
      "reviewNote": "",
      "linkedRegionId": "pod_west_mid",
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
      }
    },
    {
      "regionId": "ramp_pem_west",
      "label": "east-mid pod west ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the west rim",
      "reviewNote": "",
      "linkedRegionId": "pod_east_mid",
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
      }
    },
    {
      "regionId": "ramp_pswc_ne",
      "label": "southwest corner pod NE ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the northeast rim",
      "reviewNote": "",
      "linkedRegionId": "pod_southwest_corner",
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
      }
    },
    {
      "regionId": "ramp_pne_sw",
      "label": "northeast pod SW ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the southwest rim",
      "reviewNote": "",
      "linkedRegionId": "pod_northeast",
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
      }
    },
    {
      "regionId": "ramp_pse_south",
      "label": "southeast pod south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "second rim break on the south face (opens the p2-side channel)",
      "reviewNote": "",
      "linkedRegionId": "pod_southeast",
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
      }
    },
    {
      "regionId": "ramp_pem_north",
      "label": "east-mid pod north ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "second rim break on the north face",
      "reviewNote": "",
      "linkedRegionId": "pod_east_mid",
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
      }
    },
    {
      "regionId": "ramp_psw_south",
      "label": "southwest pod south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "second rim break on the south face",
      "reviewNote": "",
      "linkedRegionId": "pod_southwest",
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
      }
    },
    {
      "regionId": "ramp_pwm_north",
      "label": "west-mid pod north ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "second rim break on the north face",
      "reviewNote": "",
      "linkedRegionId": "pod_west_mid",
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
      }
    },
    {
      "regionId": "ramp_pnw_north",
      "label": "northwest pod north ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "second rim break on the north face",
      "reviewNote": "",
      "linkedRegionId": "pod_northwest",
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
      }
    },
    {
      "regionId": "ramp_pne_east",
      "label": "northeast pod east ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "second rim break on the east face",
      "reviewNote": "",
      "linkedRegionId": "pod_northeast",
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
      }
    },
    {
      "regionId": "ramp_pswc_west",
      "label": "southwest corner pod west ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "second rim break on the west face",
      "reviewNote": "",
      "linkedRegionId": "pod_southwest_corner",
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
      "青蓝植被实测仅零星小块:仅中心斑入 grass_sight,其余 16 块低于 0.25in 覆盖栅格可靠下限,显式排除并记录。",
      "裂谷深蓝(v<0.22)与暗地面(v 0.22-0.32)边界为软渐变,容差 ±16;星点雾光为装饰。",
      "中央小岩簇手绘包络 ±16;两块中央大台的腰部连接为台面延伸(同组件)。",
      "各岩台第二破口按全图判读补设:单破口台在审计中为死端(p2 侧口袋被路径叠加证实),第二破口位置 ±16 容差 pending review;若复核认定破口为闭合岩壁,删除并恢复死端诊断。",
      "裂谷片 comp #9(norm x462-537 y267-362)与中心植被斑量化叠合,显式排除该片(植被斑为独立实测特征保留);其裂谷身份由相邻沟系承载。"
    ]
  }
});
