// Ticket 24 / Slice 254-R8-4 — Destination Layer B rules-semantics
// binding (art-true), human-reviewed. Generated deterministically by
// scripts/support/ticket-24-slice-254r8-4-map-authoring-v1.mjs;
// regeneration must be byte-identical (drift guard in the slice gate).

export const DESTINATION_SEMANTIC_GEOMETRY_V2 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
  "version": "2.0.0",
  "seedId": "sc1_destination_1_1_v1",
  "displayName": "Destination",
  "gameEra": "brood_war",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/brood-war/destination-display-v2.png",
    "pixelSize": {
      "width": 1254,
      "height": 1254
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "40636a05299d2300aa98be2b325a3ad6ec67e02d21644203eab43e9c9d067ca0"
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
      "regionId": "chasm_southeast_edge",
      "label": "chasm southeast edge",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #0, 832 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              942.5,
              217.5
            ],
            [
              947.5,
              217.5
            ],
            [
              952.5,
              212.5
            ],
            [
              957.5,
              182.5
            ],
            [
              937.5,
              162.5
            ],
            [
              997.5,
              127.5
            ],
            [
              997.5,
              7.5
            ],
            [
              857.5,
              2.5
            ],
            [
              872.5,
              17.5
            ],
            [
              877.5,
              52.5
            ],
            [
              852.5,
              72.5
            ],
            [
              837.5,
              112.5
            ],
            [
              872.5,
              112.5
            ],
            [
              892.5,
              127.5
            ],
            [
              907.5,
              142.5
            ],
            [
              897.5,
              172.5
            ],
            [
              942.5,
              217.5
            ]
          ],
          [
            [
              952.5,
              117.5
            ],
            [
              967.5,
              107.5
            ],
            [
              967.5,
              102.5
            ],
            [
              962.5,
              97.5
            ],
            [
              947.5,
              107.5
            ],
            [
              947.5,
              112.5
            ],
            [
              952.5,
              117.5
            ]
          ],
          [
            [
              882.5,
              112.5
            ],
            [
              897.5,
              97.5
            ],
            [
              912.5,
              102.5
            ],
            [
              917.5,
              87.5
            ],
            [
              882.5,
              82.5
            ],
            [
              882.5,
              112.5
            ]
          ],
          [
            [
              922.5,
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
              922.5,
              37.5
            ],
            [
              922.5,
              42.5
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
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #1, 634 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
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
              117.5,
              997.5
            ],
            [
              102.5,
              972.5
            ],
            [
              117.5,
              952.5
            ],
            [
              117.5,
              922.5
            ],
            [
              97.5,
              897.5
            ],
            [
              107.5,
              877.5
            ],
            [
              147.5,
              867.5
            ],
            [
              152.5,
              862.5
            ],
            [
              152.5,
              857.5
            ],
            [
              112.5,
              847.5
            ],
            [
              62.5,
              882.5
            ],
            [
              47.5,
              882.5
            ],
            [
              17.5,
              847.5
            ],
            [
              2.5,
              882.5
            ],
            [
              7.5,
              997.5
            ]
          ],
          [
            [
              22.5,
              932.5
            ],
            [
              27.5,
              927.5
            ],
            [
              27.5,
              922.5
            ],
            [
              22.5,
              917.5
            ],
            [
              17.5,
              912.5
            ],
            [
              12.5,
              917.5
            ],
            [
              12.5,
              922.5
            ],
            [
              17.5,
              927.5
            ],
            [
              22.5,
              932.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "chasm_north_center_edge",
      "label": "chasm north center edge",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #2, 547 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              462.5,
              997.5
            ],
            [
              522.5,
              997.5
            ],
            [
              542.5,
              987.5
            ],
            [
              552.5,
              962.5
            ],
            [
              527.5,
              947.5
            ],
            [
              507.5,
              917.5
            ],
            [
              547.5,
              887.5
            ],
            [
              577.5,
              877.5
            ],
            [
              592.5,
              857.5
            ],
            [
              612.5,
              852.5
            ],
            [
              587.5,
              812.5
            ],
            [
              547.5,
              792.5
            ],
            [
              527.5,
              797.5
            ],
            [
              492.5,
              762.5
            ],
            [
              472.5,
              767.5
            ],
            [
              452.5,
              787.5
            ],
            [
              482.5,
              777.5
            ],
            [
              507.5,
              792.5
            ],
            [
              547.5,
              827.5
            ],
            [
              552.5,
              852.5
            ],
            [
              537.5,
              872.5
            ],
            [
              522.5,
              862.5
            ],
            [
              517.5,
              887.5
            ],
            [
              457.5,
              927.5
            ],
            [
              482.5,
              947.5
            ],
            [
              477.5,
              972.5
            ],
            [
              457.5,
              992.5
            ],
            [
              462.5,
              997.5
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
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #3, 507 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              887.5,
              997.5
            ],
            [
              997.5,
              992.5
            ],
            [
              992.5,
              862.5
            ],
            [
              987.5,
              862.5
            ],
            [
              982.5,
              862.5
            ],
            [
              977.5,
              882.5
            ],
            [
              952.5,
              892.5
            ],
            [
              932.5,
              917.5
            ],
            [
              917.5,
              907.5
            ],
            [
              917.5,
              892.5
            ],
            [
              897.5,
              932.5
            ],
            [
              882.5,
              927.5
            ],
            [
              857.5,
              947.5
            ],
            [
              847.5,
              972.5
            ],
            [
              872.5,
              957.5
            ],
            [
              887.5,
              972.5
            ],
            [
              887.5,
              997.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "chasm_southwest_edge",
      "label": "chasm southwest edge",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #4, 451 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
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
              12.5,
              127.5
            ],
            [
              17.5,
              122.5
            ],
            [
              12.5,
              107.5
            ],
            [
              17.5,
              102.5
            ],
            [
              22.5,
              97.5
            ],
            [
              42.5,
              87.5
            ],
            [
              57.5,
              92.5
            ],
            [
              67.5,
              72.5
            ],
            [
              112.5,
              57.5
            ],
            [
              152.5,
              12.5
            ],
            [
              147.5,
              7.5
            ],
            [
              142.5,
              2.5
            ],
            [
              7.5,
              2.5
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
      "regionId": "chasm_south_west_2",
      "label": "chasm south west 2",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #5, 435 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              222.5,
              167.5
            ],
            [
              267.5,
              162.5
            ],
            [
              292.5,
              137.5
            ],
            [
              272.5,
              122.5
            ],
            [
              287.5,
              102.5
            ],
            [
              267.5,
              77.5
            ],
            [
              297.5,
              52.5
            ],
            [
              297.5,
              37.5
            ],
            [
              332.5,
              7.5
            ],
            [
              327.5,
              2.5
            ],
            [
              287.5,
              2.5
            ],
            [
              252.5,
              42.5
            ],
            [
              227.5,
              32.5
            ],
            [
              222.5,
              47.5
            ],
            [
              202.5,
              57.5
            ],
            [
              237.5,
              87.5
            ],
            [
              242.5,
              102.5
            ],
            [
              222.5,
              132.5
            ],
            [
              207.5,
              127.5
            ],
            [
              177.5,
              152.5
            ],
            [
              197.5,
              152.5
            ],
            [
              222.5,
              167.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "chasm_south_center_2",
      "label": "chasm south center 2",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #6, 406 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              427.5,
              147.5
            ],
            [
              477.5,
              122.5
            ],
            [
              492.5,
              132.5
            ],
            [
              497.5,
              132.5
            ],
            [
              502.5,
              127.5
            ],
            [
              477.5,
              102.5
            ],
            [
              447.5,
              107.5
            ],
            [
              412.5,
              72.5
            ],
            [
              437.5,
              37.5
            ],
            [
              457.5,
              42.5
            ],
            [
              477.5,
              27.5
            ],
            [
              447.5,
              2.5
            ],
            [
              362.5,
              2.5
            ],
            [
              347.5,
              12.5
            ],
            [
              347.5,
              17.5
            ],
            [
              347.5,
              22.5
            ],
            [
              382.5,
              42.5
            ],
            [
              412.5,
              87.5
            ],
            [
              387.5,
              122.5
            ],
            [
              427.5,
              147.5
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
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #7, 318 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              722.5,
              882.5
            ],
            [
              737.5,
              882.5
            ],
            [
              737.5,
              877.5
            ],
            [
              737.5,
              872.5
            ],
            [
              777.5,
              842.5
            ],
            [
              802.5,
              837.5
            ],
            [
              782.5,
              772.5
            ],
            [
              812.5,
              757.5
            ],
            [
              787.5,
              752.5
            ],
            [
              772.5,
              732.5
            ],
            [
              752.5,
              747.5
            ],
            [
              757.5,
              772.5
            ],
            [
              732.5,
              797.5
            ],
            [
              742.5,
              822.5
            ],
            [
              692.5,
              862.5
            ],
            [
              722.5,
              882.5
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
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #8, 233 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              822.5,
              307.5
            ],
            [
              907.5,
              252.5
            ],
            [
              972.5,
              292.5
            ],
            [
              992.5,
              292.5
            ],
            [
              997.5,
              247.5
            ],
            [
              992.5,
              242.5
            ],
            [
              987.5,
              237.5
            ],
            [
              967.5,
              257.5
            ],
            [
              952.5,
              257.5
            ],
            [
              922.5,
              237.5
            ],
            [
              907.5,
              237.5
            ],
            [
              862.5,
              267.5
            ],
            [
              827.5,
              252.5
            ],
            [
              832.5,
              282.5
            ],
            [
              822.5,
              307.5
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
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #9, 205 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              162.5,
              652.5
            ],
            [
              187.5,
              642.5
            ],
            [
              187.5,
              637.5
            ],
            [
              187.5,
              632.5
            ],
            [
              167.5,
              617.5
            ],
            [
              137.5,
              622.5
            ],
            [
              112.5,
              602.5
            ],
            [
              97.5,
              602.5
            ],
            [
              57.5,
              632.5
            ],
            [
              12.5,
              602.5
            ],
            [
              7.5,
              602.5
            ],
            [
              2.5,
              607.5
            ],
            [
              2.5,
              632.5
            ],
            [
              27.5,
              632.5
            ],
            [
              52.5,
              647.5
            ],
            [
              102.5,
              622.5
            ],
            [
              162.5,
              652.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "chasm_center_west",
      "label": "chasm center west",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #10, 176 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              262.5,
              767.5
            ],
            [
              292.5,
              742.5
            ],
            [
              322.5,
              732.5
            ],
            [
              317.5,
              702.5
            ],
            [
              332.5,
              687.5
            ],
            [
              312.5,
              672.5
            ],
            [
              267.5,
              672.5
            ],
            [
              287.5,
              702.5
            ],
            [
              267.5,
              747.5
            ],
            [
              242.5,
              757.5
            ],
            [
              262.5,
              767.5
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
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #11, 154 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              7.5,
              477.5
            ],
            [
              62.5,
              427.5
            ],
            [
              52.5,
              412.5
            ],
            [
              52.5,
              382.5
            ],
            [
              22.5,
              412.5
            ],
            [
              7.5,
              397.5
            ],
            [
              2.5,
              402.5
            ],
            [
              7.5,
              477.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "chasm_west_south",
      "label": "chasm west south",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #12, 134 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              2.5,
              757.5
            ],
            [
              87.5,
              692.5
            ],
            [
              52.5,
              682.5
            ],
            [
              12.5,
              707.5
            ],
            [
              7.5,
              712.5
            ],
            [
              2.5,
              717.5
            ],
            [
              2.5,
              757.5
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
      "artEvidence": "measured (predicate voids: v < 0.10 or (v < 0.20 and s >= 0.55) (true black chasms)); component #13, 121 cells",
      "reviewNote": "真黑裂谷(含图边外环);挡移动不挡视线(void 语义)。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              677.5,
              697.5
            ],
            [
              737.5,
              692.5
            ],
            [
              712.5,
              667.5
            ],
            [
              667.5,
              652.5
            ],
            [
              652.5,
              662.5
            ],
            [
              652.5,
              687.5
            ],
            [
              677.5,
              697.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "mesa_north_center",
      "label": "mesa north center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate mesas: v in [0.23,0.38) and s <= 0.36 and not void (mesa tops)); component #0, 1559 cells",
      "reviewNote": "灰蓝台地=高台,白岩缘(含蓝晶脉)为崖,岩缘破口为坡道;低洼暗地面为普通地面不设区。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              272.5,
              997.5
            ],
            [
              287.5,
              997.5
            ],
            [
              287.5,
              992.5
            ],
            [
              287.5,
              987.5
            ],
            [
              252.5,
              967.5
            ],
            [
              247.5,
              937.5
            ],
            [
              292.5,
              912.5
            ],
            [
              287.5,
              897.5
            ],
            [
              257.5,
              872.5
            ],
            [
              277.5,
              847.5
            ],
            [
              342.5,
              847.5
            ],
            [
              357.5,
              837.5
            ],
            [
              382.5,
              877.5
            ],
            [
              377.5,
              882.5
            ],
            [
              397.5,
              902.5
            ],
            [
              397.5,
              927.5
            ],
            [
              382.5,
              952.5
            ],
            [
              377.5,
              957.5
            ],
            [
              372.5,
              962.5
            ],
            [
              347.5,
              957.5
            ],
            [
              342.5,
              972.5
            ],
            [
              312.5,
              997.5
            ],
            [
              422.5,
              997.5
            ],
            [
              452.5,
              967.5
            ],
            [
              427.5,
              922.5
            ],
            [
              467.5,
              887.5
            ],
            [
              467.5,
              867.5
            ],
            [
              482.5,
              852.5
            ],
            [
              512.5,
              847.5
            ],
            [
              512.5,
              842.5
            ],
            [
              512.5,
              837.5
            ],
            [
              477.5,
              817.5
            ],
            [
              437.5,
              827.5
            ],
            [
              422.5,
              802.5
            ],
            [
              427.5,
              782.5
            ],
            [
              412.5,
              767.5
            ],
            [
              367.5,
              797.5
            ],
            [
              322.5,
              772.5
            ],
            [
              267.5,
              812.5
            ],
            [
              242.5,
              802.5
            ],
            [
              207.5,
              817.5
            ],
            [
              187.5,
              852.5
            ],
            [
              202.5,
              877.5
            ],
            [
              177.5,
              897.5
            ],
            [
              167.5,
              922.5
            ],
            [
              212.5,
              962.5
            ],
            [
              272.5,
              997.5
            ]
          ],
          [
            [
              412.5,
              882.5
            ],
            [
              417.5,
              877.5
            ],
            [
              412.5,
              872.5
            ],
            [
              407.5,
              867.5
            ],
            [
              412.5,
              882.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "mesa_north_center_cliff_1",
      "label": "mesa_north_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "mesa_north_center",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            272.5,
            997.5
          ],
          [
            287.5,
            997.5
          ],
          [
            287.5,
            992.5
          ],
          [
            287.5,
            987.5
          ],
          [
            252.5,
            967.5
          ],
          [
            247.5,
            937.5
          ],
          [
            292.5,
            912.5
          ],
          [
            287.5,
            897.5
          ],
          [
            257.5,
            872.5
          ],
          [
            277.5,
            847.5
          ],
          [
            342.5,
            847.5
          ],
          [
            357.5,
            837.5
          ],
          [
            382.5,
            877.5
          ],
          [
            377.5,
            882.5
          ],
          [
            397.5,
            902.5
          ],
          [
            397.5,
            927.5
          ],
          [
            382.5,
            952.5
          ],
          [
            377.5,
            957.5
          ],
          [
            372.5,
            962.5
          ],
          [
            347.5,
            957.5
          ],
          [
            342.5,
            972.5
          ],
          [
            312.5,
            997.5
          ],
          [
            422.5,
            997.5
          ],
          [
            452.5,
            967.5
          ],
          [
            427.5,
            922.5
          ],
          [
            467.5,
            887.5
          ],
          [
            467.5,
            867.5
          ],
          [
            482.5,
            852.5
          ],
          [
            512.5,
            847.5
          ],
          [
            512.5,
            842.5
          ],
          [
            512.5,
            837.5
          ],
          [
            477.5,
            817.5
          ],
          [
            437.5,
            827.5
          ],
          [
            422.5,
            802.5
          ],
          [
            427.5,
            782.5
          ],
          [
            412.5,
            767.5
          ],
          [
            367.5,
            797.5
          ],
          [
            322.5,
            772.5
          ],
          [
            267.5,
            812.5
          ],
          [
            242.5,
            802.5
          ],
          [
            207.5,
            817.5
          ],
          [
            187.5,
            852.5
          ],
          [
            202.5,
            877.5
          ],
          [
            177.5,
            897.5
          ],
          [
            167.5,
            922.5
          ],
          [
            212.5,
            962.5
          ],
          [
            272.5,
            997.5
          ]
        ]
      }
    },
    {
      "regionId": "mesa_northeast",
      "label": "mesa northeast",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate mesas: v in [0.23,0.38) and s <= 0.36 and not void (mesa tops)); component #1, 1117 cells",
      "reviewNote": "灰蓝台地=高台,白岩缘(含蓝晶脉)为崖,岩缘破口为坡道;低洼暗地面为普通地面不设区。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              837.5,
              907.5
            ],
            [
              842.5,
              902.5
            ],
            [
              847.5,
              897.5
            ],
            [
              867.5,
              902.5
            ],
            [
              892.5,
              867.5
            ],
            [
              922.5,
              877.5
            ],
            [
              947.5,
              872.5
            ],
            [
              997.5,
              827.5
            ],
            [
              997.5,
              762.5
            ],
            [
              992.5,
              757.5
            ],
            [
              987.5,
              752.5
            ],
            [
              997.5,
              732.5
            ],
            [
              997.5,
              682.5
            ],
            [
              957.5,
              652.5
            ],
            [
              957.5,
              632.5
            ],
            [
              937.5,
              612.5
            ],
            [
              842.5,
              672.5
            ],
            [
              817.5,
              677.5
            ],
            [
              797.5,
              712.5
            ],
            [
              802.5,
              732.5
            ],
            [
              837.5,
              732.5
            ],
            [
              862.5,
              752.5
            ],
            [
              862.5,
              767.5
            ],
            [
              837.5,
              792.5
            ],
            [
              857.5,
              817.5
            ],
            [
              832.5,
              832.5
            ],
            [
              862.5,
              857.5
            ],
            [
              862.5,
              877.5
            ],
            [
              832.5,
              897.5
            ],
            [
              832.5,
              902.5
            ],
            [
              837.5,
              907.5
            ]
          ],
          [
            [
              917.5,
              867.5
            ],
            [
              922.5,
              867.5
            ],
            [
              927.5,
              867.5
            ],
            [
              927.5,
              842.5
            ],
            [
              942.5,
              817.5
            ],
            [
              937.5,
              797.5
            ],
            [
              907.5,
              777.5
            ],
            [
              902.5,
              752.5
            ],
            [
              927.5,
              742.5
            ],
            [
              917.5,
              722.5
            ],
            [
              922.5,
              717.5
            ],
            [
              927.5,
              712.5
            ],
            [
              952.5,
              717.5
            ],
            [
              957.5,
              712.5
            ],
            [
              962.5,
              707.5
            ],
            [
              962.5,
              702.5
            ],
            [
              957.5,
              697.5
            ],
            [
              887.5,
              707.5
            ],
            [
              877.5,
              722.5
            ],
            [
              877.5,
              852.5
            ],
            [
              897.5,
              852.5
            ],
            [
              917.5,
              867.5
            ]
          ],
          [
            [
              847.5,
              712.5
            ],
            [
              852.5,
              712.5
            ],
            [
              857.5,
              712.5
            ],
            [
              877.5,
              682.5
            ],
            [
              857.5,
              682.5
            ],
            [
              842.5,
              697.5
            ],
            [
              847.5,
              712.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "mesa_northeast_cliff_1",
      "label": "mesa_northeast cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "mesa_northeast",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            837.5,
            907.5
          ],
          [
            842.5,
            902.5
          ],
          [
            847.5,
            897.5
          ],
          [
            867.5,
            902.5
          ],
          [
            892.5,
            867.5
          ],
          [
            922.5,
            877.5
          ],
          [
            947.5,
            872.5
          ],
          [
            997.5,
            827.5
          ],
          [
            997.5,
            762.5
          ],
          [
            992.5,
            757.5
          ],
          [
            987.5,
            752.5
          ],
          [
            997.5,
            732.5
          ],
          [
            997.5,
            682.5
          ],
          [
            957.5,
            652.5
          ],
          [
            957.5,
            632.5
          ],
          [
            937.5,
            612.5
          ],
          [
            842.5,
            672.5
          ],
          [
            817.5,
            677.5
          ],
          [
            797.5,
            712.5
          ],
          [
            802.5,
            732.5
          ],
          [
            837.5,
            732.5
          ],
          [
            862.5,
            752.5
          ],
          [
            862.5,
            767.5
          ],
          [
            837.5,
            792.5
          ],
          [
            857.5,
            817.5
          ],
          [
            832.5,
            832.5
          ],
          [
            862.5,
            857.5
          ],
          [
            862.5,
            877.5
          ],
          [
            832.5,
            897.5
          ],
          [
            832.5,
            902.5
          ],
          [
            837.5,
            907.5
          ]
        ]
      }
    },
    {
      "regionId": "mesa_south_center",
      "label": "mesa south center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate mesas: v in [0.23,0.38) and s <= 0.36 and not void (mesa tops)); component #2, 1040 cells",
      "reviewNote": "灰蓝台地=高台,白岩缘(含蓝晶脉)为崖,岩缘破口为坡道;低洼暗地面为普通地面不设区。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              572.5,
              137.5
            ],
            [
              602.5,
              122.5
            ],
            [
              647.5,
              132.5
            ],
            [
              667.5,
              112.5
            ],
            [
              717.5,
              137.5
            ],
            [
              772.5,
              102.5
            ],
            [
              797.5,
              107.5
            ],
            [
              802.5,
              72.5
            ],
            [
              842.5,
              47.5
            ],
            [
              807.5,
              32.5
            ],
            [
              792.5,
              2.5
            ],
            [
              767.5,
              2.5
            ],
            [
              732.5,
              22.5
            ],
            [
              747.5,
              47.5
            ],
            [
              737.5,
              72.5
            ],
            [
              667.5,
              87.5
            ],
            [
              647.5,
              107.5
            ],
            [
              587.5,
              87.5
            ],
            [
              567.5,
              72.5
            ],
            [
              567.5,
              67.5
            ],
            [
              567.5,
              62.5
            ],
            [
              602.5,
              62.5
            ],
            [
              632.5,
              27.5
            ],
            [
              652.5,
              27.5
            ],
            [
              657.5,
              2.5
            ],
            [
              542.5,
              2.5
            ],
            [
              532.5,
              32.5
            ],
            [
              497.5,
              72.5
            ],
            [
              482.5,
              77.5
            ],
            [
              482.5,
              82.5
            ],
            [
              482.5,
              87.5
            ],
            [
              537.5,
              102.5
            ],
            [
              572.5,
              137.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "mesa_south_center_cliff_1",
      "label": "mesa_south_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "mesa_south_center",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            572.5,
            137.5
          ],
          [
            602.5,
            122.5
          ],
          [
            647.5,
            132.5
          ],
          [
            667.5,
            112.5
          ],
          [
            717.5,
            137.5
          ],
          [
            772.5,
            102.5
          ],
          [
            797.5,
            107.5
          ],
          [
            802.5,
            72.5
          ],
          [
            842.5,
            47.5
          ],
          [
            807.5,
            32.5
          ],
          [
            792.5,
            2.5
          ],
          [
            767.5,
            2.5
          ],
          [
            732.5,
            22.5
          ],
          [
            747.5,
            47.5
          ],
          [
            737.5,
            72.5
          ],
          [
            667.5,
            87.5
          ],
          [
            647.5,
            107.5
          ],
          [
            587.5,
            87.5
          ],
          [
            567.5,
            72.5
          ],
          [
            567.5,
            67.5
          ],
          [
            567.5,
            62.5
          ],
          [
            602.5,
            62.5
          ],
          [
            632.5,
            27.5
          ],
          [
            652.5,
            27.5
          ],
          [
            657.5,
            2.5
          ],
          [
            542.5,
            2.5
          ],
          [
            532.5,
            32.5
          ],
          [
            497.5,
            72.5
          ],
          [
            482.5,
            77.5
          ],
          [
            482.5,
            82.5
          ],
          [
            482.5,
            87.5
          ],
          [
            537.5,
            102.5
          ],
          [
            572.5,
            137.5
          ]
        ]
      }
    },
    {
      "regionId": "mesa_southwest",
      "label": "mesa southwest",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate mesas: v in [0.23,0.38) and s <= 0.36 and not void (mesa tops)); component #3, 960 cells",
      "reviewNote": "灰蓝台地=高台,白岩缘(含蓝晶脉)为崖,岩缘破口为坡道;低洼暗地面为普通地面不设区。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              57.5,
              287.5
            ],
            [
              117.5,
              252.5
            ],
            [
              137.5,
              222.5
            ],
            [
              187.5,
              202.5
            ],
            [
              152.5,
              182.5
            ],
            [
              147.5,
              147.5
            ],
            [
              202.5,
              117.5
            ],
            [
              207.5,
              112.5
            ],
            [
              212.5,
              107.5
            ],
            [
              207.5,
              92.5
            ],
            [
              167.5,
              87.5
            ],
            [
              122.5,
              57.5
            ],
            [
              102.5,
              67.5
            ],
            [
              102.5,
              82.5
            ],
            [
              82.5,
              97.5
            ],
            [
              82.5,
              112.5
            ],
            [
              52.5,
              127.5
            ],
            [
              42.5,
              147.5
            ],
            [
              2.5,
              177.5
            ],
            [
              2.5,
              247.5
            ],
            [
              57.5,
              287.5
            ]
          ],
          [
            [
              47.5,
              202.5
            ],
            [
              67.5,
              192.5
            ],
            [
              52.5,
              172.5
            ],
            [
              37.5,
              182.5
            ],
            [
              47.5,
              202.5
            ]
          ],
          [
            [
              107.5,
              162.5
            ],
            [
              132.5,
              147.5
            ],
            [
              137.5,
              117.5
            ],
            [
              107.5,
              112.5
            ],
            [
              102.5,
              117.5
            ],
            [
              97.5,
              122.5
            ],
            [
              107.5,
              162.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "mesa_southwest_cliff_1",
      "label": "mesa_southwest cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "mesa_southwest",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            57.5,
            287.5
          ],
          [
            117.5,
            252.5
          ],
          [
            137.5,
            222.5
          ],
          [
            187.5,
            202.5
          ],
          [
            152.5,
            182.5
          ],
          [
            147.5,
            147.5
          ],
          [
            202.5,
            117.5
          ],
          [
            207.5,
            112.5
          ],
          [
            212.5,
            107.5
          ],
          [
            207.5,
            92.5
          ],
          [
            167.5,
            87.5
          ],
          [
            122.5,
            57.5
          ],
          [
            102.5,
            67.5
          ],
          [
            102.5,
            82.5
          ],
          [
            82.5,
            97.5
          ],
          [
            82.5,
            112.5
          ],
          [
            52.5,
            127.5
          ],
          [
            42.5,
            147.5
          ],
          [
            2.5,
            177.5
          ],
          [
            2.5,
            247.5
          ],
          [
            57.5,
            287.5
          ]
        ]
      }
    },
    {
      "regionId": "mesa_northwest",
      "label": "mesa northwest",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate mesas: v in [0.23,0.38) and s <= 0.36 and not void (mesa tops)); component #4, 894 cells",
      "reviewNote": "灰蓝台地=高台,白岩缘(含蓝晶脉)为崖,岩缘破口为坡道;低洼暗地面为普通地面不设区。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              182.5,
              617.5
            ],
            [
              197.5,
              602.5
            ],
            [
              177.5,
              572.5
            ],
            [
              197.5,
              562.5
            ],
            [
              197.5,
              532.5
            ],
            [
              212.5,
              502.5
            ],
            [
              177.5,
              472.5
            ],
            [
              147.5,
              477.5
            ],
            [
              132.5,
              462.5
            ],
            [
              132.5,
              447.5
            ],
            [
              97.5,
              427.5
            ],
            [
              92.5,
              442.5
            ],
            [
              62.5,
              467.5
            ],
            [
              62.5,
              492.5
            ],
            [
              27.5,
              527.5
            ],
            [
              2.5,
              537.5
            ],
            [
              2.5,
              572.5
            ],
            [
              57.5,
              607.5
            ],
            [
              107.5,
              582.5
            ],
            [
              142.5,
              582.5
            ],
            [
              162.5,
              567.5
            ],
            [
              182.5,
              587.5
            ],
            [
              182.5,
              617.5
            ]
          ],
          [
            [
              62.5,
              572.5
            ],
            [
              82.5,
              572.5
            ],
            [
              87.5,
              567.5
            ],
            [
              92.5,
              562.5
            ],
            [
              42.5,
              562.5
            ],
            [
              62.5,
              572.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "mesa_northwest_cliff_1",
      "label": "mesa_northwest cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "mesa_northwest",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            182.5,
            617.5
          ],
          [
            197.5,
            602.5
          ],
          [
            177.5,
            572.5
          ],
          [
            197.5,
            562.5
          ],
          [
            197.5,
            532.5
          ],
          [
            212.5,
            502.5
          ],
          [
            177.5,
            472.5
          ],
          [
            147.5,
            477.5
          ],
          [
            132.5,
            462.5
          ],
          [
            132.5,
            447.5
          ],
          [
            97.5,
            427.5
          ],
          [
            92.5,
            442.5
          ],
          [
            62.5,
            467.5
          ],
          [
            62.5,
            492.5
          ],
          [
            27.5,
            527.5
          ],
          [
            2.5,
            537.5
          ],
          [
            2.5,
            572.5
          ],
          [
            57.5,
            607.5
          ],
          [
            107.5,
            582.5
          ],
          [
            142.5,
            582.5
          ],
          [
            162.5,
            567.5
          ],
          [
            182.5,
            587.5
          ],
          [
            182.5,
            617.5
          ]
        ]
      }
    },
    {
      "regionId": "mesa_east_center",
      "label": "mesa east center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate mesas: v in [0.23,0.38) and s <= 0.36 and not void (mesa tops)); component #5, 883 cells",
      "reviewNote": "灰蓝台地=高台,白岩缘(含蓝晶脉)为崖,岩缘破口为坡道;低洼暗地面为普通地面不设区。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              952.5,
              467.5
            ],
            [
              997.5,
              442.5
            ],
            [
              997.5,
              337.5
            ],
            [
              967.5,
              337.5
            ],
            [
              922.5,
              297.5
            ],
            [
              867.5,
              327.5
            ],
            [
              847.5,
              322.5
            ],
            [
              832.5,
              332.5
            ],
            [
              792.5,
              302.5
            ],
            [
              797.5,
              322.5
            ],
            [
              772.5,
              342.5
            ],
            [
              772.5,
              347.5
            ],
            [
              772.5,
              352.5
            ],
            [
              792.5,
              352.5
            ],
            [
              842.5,
              382.5
            ],
            [
              877.5,
              427.5
            ],
            [
              912.5,
              427.5
            ],
            [
              922.5,
              447.5
            ],
            [
              952.5,
              467.5
            ]
          ],
          [
            [
              927.5,
              387.5
            ],
            [
              932.5,
              382.5
            ],
            [
              927.5,
              377.5
            ],
            [
              922.5,
              372.5
            ],
            [
              902.5,
              367.5
            ],
            [
              927.5,
              387.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "mesa_east_center_cliff_1",
      "label": "mesa_east_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "mesa_east_center",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            952.5,
            467.5
          ],
          [
            997.5,
            442.5
          ],
          [
            997.5,
            337.5
          ],
          [
            967.5,
            337.5
          ],
          [
            922.5,
            297.5
          ],
          [
            867.5,
            327.5
          ],
          [
            847.5,
            322.5
          ],
          [
            832.5,
            332.5
          ],
          [
            792.5,
            302.5
          ],
          [
            797.5,
            322.5
          ],
          [
            772.5,
            342.5
          ],
          [
            772.5,
            347.5
          ],
          [
            772.5,
            352.5
          ],
          [
            792.5,
            352.5
          ],
          [
            842.5,
            382.5
          ],
          [
            877.5,
            427.5
          ],
          [
            912.5,
            427.5
          ],
          [
            922.5,
            447.5
          ],
          [
            952.5,
            467.5
          ]
        ]
      }
    },
    {
      "regionId": "mesa_center",
      "label": "mesa center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate mesas: v in [0.23,0.38) and s <= 0.36 and not void (mesa tops)); component #6, 441 cells",
      "reviewNote": "灰蓝台地=高台,白岩缘(含蓝晶脉)为崖,岩缘破口为坡道;低洼暗地面为普通地面不设区。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              627.5,
              667.5
            ],
            [
              667.5,
              647.5
            ],
            [
              687.5,
              617.5
            ],
            [
              717.5,
              602.5
            ],
            [
              712.5,
              602.5
            ],
            [
              707.5,
              597.5
            ],
            [
              712.5,
              582.5
            ],
            [
              707.5,
              577.5
            ],
            [
              702.5,
              572.5
            ],
            [
              662.5,
              582.5
            ],
            [
              647.5,
              567.5
            ],
            [
              667.5,
              557.5
            ],
            [
              652.5,
              537.5
            ],
            [
              637.5,
              552.5
            ],
            [
              597.5,
              552.5
            ],
            [
              552.5,
              582.5
            ],
            [
              567.5,
              602.5
            ],
            [
              532.5,
              602.5
            ],
            [
              527.5,
              627.5
            ],
            [
              532.5,
              642.5
            ],
            [
              547.5,
              642.5
            ],
            [
              562.5,
              627.5
            ],
            [
              627.5,
              667.5
            ]
          ],
          [
            [
              597.5,
              637.5
            ],
            [
              622.5,
              622.5
            ],
            [
              647.5,
              632.5
            ],
            [
              632.5,
              617.5
            ],
            [
              642.5,
              602.5
            ],
            [
              637.5,
              572.5
            ],
            [
              582.5,
              597.5
            ],
            [
              602.5,
              627.5
            ],
            [
              597.5,
              632.5
            ],
            [
              597.5,
              637.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "mesa_center_cliff_1",
      "label": "mesa_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "mesa_center",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            637.5,
            552.5
          ],
          [
            597.5,
            552.5
          ],
          [
            552.5,
            582.5
          ],
          [
            567.5,
            602.5
          ],
          [
            532.5,
            602.5
          ],
          [
            527.5,
            627.5
          ],
          [
            532.5,
            642.5
          ],
          [
            547.5,
            642.5
          ],
          [
            562.5,
            627.5
          ],
          [
            627.5,
            667.5
          ],
          [
            627.5,
            667.5
          ],
          [
            667.5,
            647.5
          ],
          [
            687.5,
            617.5
          ],
          [
            717.5,
            602.5
          ],
          [
            712.5,
            602.5
          ],
          [
            707.5,
            597.5
          ],
          [
            712.5,
            582.5
          ],
          [
            707.5,
            577.5
          ],
          [
            702.5,
            572.5
          ],
          [
            662.5,
            582.5
          ],
          [
            647.5,
            567.5
          ],
          [
            667.5,
            557.5
          ]
        ]
      }
    },
    {
      "regionId": "ramp_mesa_nc",
      "label": "north-centre mesa ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break on the south face toward the measured low channel (valley_north_west)",
      "reviewNote": "",
      "linkedRegionId": "mesa_north_center",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            253.5,
            812.5
          ],
          [
            212.5,
            776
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
      "regionId": "ramp_mesa_ne",
      "label": "northeast mesa ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break on the west face",
      "reviewNote": "",
      "linkedRegionId": "mesa_northeast",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            815,
            741
          ],
          [
            769.5,
            709.5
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
      "regionId": "ramp_mesa_sc",
      "label": "south-centre mesa ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break on the north face",
      "reviewNote": "",
      "linkedRegionId": "mesa_south_center",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            497.5,
            86
          ],
          [
            442.5,
            91.5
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
      "regionId": "ramp_mesa_sw",
      "label": "southwest mesa ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break on the north face",
      "reviewNote": "",
      "linkedRegionId": "mesa_southwest",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            199,
            114
          ],
          [
            248.5,
            90.5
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
      "regionId": "ramp_mesa_nw",
      "label": "northwest mesa ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break on the south face",
      "reviewNote": "",
      "linkedRegionId": "mesa_northwest",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            198.5,
            507.5
          ],
          [
            250,
            489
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
      "regionId": "ramp_mesa_ec",
      "label": "east-centre mesa ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break on the west face",
      "reviewNote": "",
      "linkedRegionId": "mesa_east_center",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            787.5,
            355
          ],
          [
            733,
            345.5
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
      "regionId": "ramp_mesa_c",
      "label": "centre mesa ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break on the south face",
      "reviewNote": "",
      "linkedRegionId": "mesa_center",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            648,
            552
          ],
          [
            664.5,
            499.5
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
      "台地间低洼暗蓝通道实测为平地(v 0.13-0.23,可通行,不设区域);裂谷只含真黑体(v<0.1 或深蓝 s>=0.55)。",
      "白岩缘与蓝晶脉为崖线视觉,不单列区域;蓝晶点全部排除(装饰)。",
      "坡道破口位置按全图判读放置(±16 容差),叠加图复核标记 pending review;台地间岩桥若实测为台面延伸应并入对应台地多边形,当前以坡道连接器表达。"
    ]
  }
});
