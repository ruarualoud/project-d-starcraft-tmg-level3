// Ticket 24 / Slice 254-R8-4 — Daybreak Layer B rules-semantics
// binding (art-true), human-reviewed. Generated deterministically by
// scripts/support/ticket-24-slice-254r8-4-map-authoring-v1.mjs;
// regeneration must be byte-identical (drift guard in the slice gate).

export const DAYBREAK_SEMANTIC_GEOMETRY_V2 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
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
  "regions": [
    {
      "regionId": "lava_southwest_edge",
      "label": "lava southwest edge",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate lava: (h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)); component #0, 219 cells",
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "lava_west_edge",
      "label": "lava west edge",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate lava: (h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)); component #1, 212 cells",
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "lava_northeast_edge",
      "label": "lava northeast edge",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate lava: (h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)); component #2, 143 cells",
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "lava_southwest_2",
      "label": "lava southwest 2",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate lava: (h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)); component #3, 122 cells",
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "lava_south_center",
      "label": "lava south center",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate lava: (h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)); component #4, 100 cells",
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "lava_east_mid",
      "label": "lava east mid",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate lava: (h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)); component #5, 86 cells",
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "lava_northwest_edge",
      "label": "lava northwest edge",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate lava: (h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)); component #6, 86 cells",
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "lava_west_mid",
      "label": "lava west mid",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate lava: (h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)); component #7, 78 cells",
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "lava_south_center_2",
      "label": "lava south center 2",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate lava: (h <= 32 or h >= 330) and s >= 0.33 and v >= 0.22 (warm lava)); component #8, 72 cells",
      "reviewNote": "岩浆通道(危害语义同水域:挡移动不挡视线)。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_northwest_center",
      "label": "pad northwest center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #0, 1895 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_northwest_center_cliff_1",
      "label": "pad_northwest_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_northwest_center",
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
      }
    },
    {
      "regionId": "pad_center_west",
      "label": "pad center west",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #1, 1786 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_center_west_cliff_1",
      "label": "pad_center_west cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_center_west",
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
      }
    },
    {
      "regionId": "pad_center_east",
      "label": "pad center east",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #2, 1604 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_center_east_cliff_1",
      "label": "pad_center_east cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_center_east",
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
      }
    },
    {
      "regionId": "pad_northeast",
      "label": "pad northeast",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #3, 1570 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_northeast_cliff_1",
      "label": "pad_northeast cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_northeast",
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
      }
    },
    {
      "regionId": "pad_west_mid",
      "label": "pad west mid",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #4, 1276 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_west_mid_cliff_1",
      "label": "pad_west_mid cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_west_mid",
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
      }
    },
    {
      "regionId": "pad_center_north",
      "label": "pad center north",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #5, 1222 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_center_north_cliff_1",
      "label": "pad_center_north cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_center_north",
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
      }
    },
    {
      "regionId": "pad_southeast",
      "label": "pad southeast",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #6, 1187 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_southeast_cliff_1",
      "label": "pad_southeast cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_southeast",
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
      }
    },
    {
      "regionId": "pad_south_center",
      "label": "pad south center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #7, 1154 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_south_center_cliff_1",
      "label": "pad_south_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_south_center",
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
      }
    },
    {
      "regionId": "pad_south_center_cliff_2",
      "label": "pad_south_center cliff 2",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_south_center",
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
      }
    },
    {
      "regionId": "pad_southeast_2",
      "label": "pad southeast 2",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #8, 1148 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_southeast_2_cliff_1",
      "label": "pad_southeast_2 cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_southeast_2",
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
      }
    },
    {
      "regionId": "pad_northwest",
      "label": "pad northwest",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #9, 998 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_northwest_cliff_1",
      "label": "pad_northwest cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_northwest",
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
      }
    },
    {
      "regionId": "pad_north_center",
      "label": "pad north center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #10, 248 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_north_center_cliff_1",
      "label": "pad_north_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_north_center",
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
      }
    },
    {
      "regionId": "pad_south_center_2",
      "label": "pad south center 2",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate pads: s < 0.22 and v >= 0.26 and texture < 17 (grey tiled pads)); component #11, 203 cells",
      "reviewNote": "灰瓦台=高台,岩缘为崖,破口为坡道。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "pad_south_center_2_cliff_1",
      "label": "pad_south_center_2 cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "pad_south_center_2",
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
      }
    },
    {
      "regionId": "rock_northeast",
      "label": "rock northeast",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate rocks: v < 0.20 and texture >= 15 (dark rock clusters)); component #0, 185 cells",
      "reviewNote": "深色岩簇=结构障碍。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "rock_center_west",
      "label": "rock center west",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate rocks: v < 0.20 and texture >= 15 (dark rock clusters)); component #1, 175 cells",
      "reviewNote": "深色岩簇=结构障碍。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "rock_southwest",
      "label": "rock southwest",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate rocks: v < 0.20 and texture >= 15 (dark rock clusters)); component #2, 157 cells",
      "reviewNote": "深色岩簇=结构障碍。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "rock_west_mid",
      "label": "rock west mid",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate rocks: v < 0.20 and texture >= 15 (dark rock clusters)); component #3, 125 cells",
      "reviewNote": "深色岩簇=结构障碍。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "rock_east_mid",
      "label": "rock east mid",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate rocks: v < 0.20 and texture >= 15 (dark rock clusters)); component #4, 103 cells",
      "reviewNote": "深色岩簇=结构障碍。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "rock_southwest_2",
      "label": "rock southwest 2",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate rocks: v < 0.20 and texture >= 15 (dark rock clusters)); component #5, 96 cells",
      "reviewNote": "深色岩簇=结构障碍。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "rock_center",
      "label": "rock center",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured (predicate rocks: v < 0.20 and texture >= 15 (dark rock clusters)); component #6, 83 cells",
      "reviewNote": "深色岩簇=结构障碍。",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "monument_west",
      "label": "west hexagon monument",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "white hexagon monument, full view",
      "reviewNote": "",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "monument_east",
      "label": "east hexagon monument",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "white hexagon monument, full view",
      "reviewNote": "",
      "linkedRegionId": null,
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
      }
    },
    {
      "regionId": "ramp_pnc_south",
      "label": "NW-center pad south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the south face facing the open dark ground (the north approach overshoots into the neighbouring pad — rejected by the gate probe)",
      "reviewNote": "",
      "linkedRegionId": "pad_northwest_center",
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
      }
    },
    {
      "regionId": "ramp_pcw_east",
      "label": "centre-west pad east ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the east rim",
      "reviewNote": "",
      "linkedRegionId": "pad_center_west",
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
      }
    },
    {
      "regionId": "ramp_pce_west",
      "label": "centre-east pad west ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the west rim",
      "reviewNote": "",
      "linkedRegionId": "pad_center_east",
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
      }
    },
    {
      "regionId": "ramp_pne_sw",
      "label": "northeast pad SW ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the southwest rim",
      "reviewNote": "",
      "linkedRegionId": "pad_northeast",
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
      }
    },
    {
      "regionId": "ramp_pwm_east",
      "label": "west-mid pad east ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the east rim",
      "reviewNote": "",
      "linkedRegionId": "pad_west_mid",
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
      }
    },
    {
      "regionId": "ramp_pcn_south",
      "label": "centre-north pad south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the south rim",
      "reviewNote": "",
      "linkedRegionId": "pad_center_north",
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
      }
    },
    {
      "regionId": "ramp_pse_west",
      "label": "southeast pad west ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the west rim",
      "reviewNote": "",
      "linkedRegionId": "pad_southeast",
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
      }
    },
    {
      "regionId": "ramp_psc_north",
      "label": "south-centre pad north ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the north rim",
      "reviewNote": "",
      "linkedRegionId": "pad_south_center",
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
      }
    },
    {
      "regionId": "ramp_pse2_north",
      "label": "southeast-2 pad north ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the north rim",
      "reviewNote": "",
      "linkedRegionId": "pad_southeast_2",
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
      }
    },
    {
      "regionId": "ramp_pnw_east",
      "label": "northwest pad east ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the east rim",
      "reviewNote": "",
      "linkedRegionId": "pad_northwest",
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
      }
    },
    {
      "regionId": "ramp_pnc2_south",
      "label": "north-centre pad south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the south rim",
      "reviewNote": "",
      "linkedRegionId": "pad_north_center",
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
      }
    },
    {
      "regionId": "ramp_psc2_north",
      "label": "south-centre-2 pad north ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the north rim",
      "reviewNote": "",
      "linkedRegionId": "pad_south_center_2",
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
      "岩浆按危害=impassable_water 语义建模(挡移动不挡视线);若官方裁定岩浆为 void/结构,仅类别名与视线语义变化。",
      "六边纪念碑判为结构(实心);若实为可站标记,应改 visual_only——叠加图复核。",
      "台面上的白色小方块标记为地面装饰,不设区域。",
      "5 片细薄岩浆碎域(comp #9-13,各 <60 格)低于覆盖栅格可靠下限,显式排除并记录。"
    ]
  }
});
