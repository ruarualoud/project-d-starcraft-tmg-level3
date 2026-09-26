// Ticket 24 / Slice 254-R8-2 — Blue Storm Layer B rules-semantics
// binding v2 (art-true): measured platforms/voids/ridge bands with
// reviewed ramps and cliffs; no water, no grass on the ice world.

export const BLUE_STORM_SEMANTIC_GEOMETRY_V2 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
  "version": "2.0.0",
  "seedId": "sc1_blue_storm_1_2_v1",
  "displayName": "Blue Storm",
  "gameEra": "brood_war",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/brood-war/blue-storm-display-v3.png",
    "pixelSize": {
      "width": 1254,
      "height": 1254
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "18735d810136c2cdbb777533f4126c6b01816e6130f396ce128339dd3a0ae9a9"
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
      "regionId": "platform_tl",
      "label": "Top-left main platform",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured dark-teal platform top (predicate bs_platform: h in [183,202] and s >= 0.75 and 0.055 <= v < 0.18); component #0, 2692 grid cells",
      "reviewNote": "暗青网格纹理台面=经典 Blue Storm 主队高地;边缘鹅卵石环带为崖壁。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              232.5,
              862.5
            ],
            [
              262.5,
              862.5
            ],
            [
              277.5,
              852.5
            ],
            [
              297.5,
              857.5
            ],
            [
              297.5,
              837.5
            ],
            [
              332.5,
              837.5
            ],
            [
              317.5,
              822.5
            ],
            [
              352.5,
              787.5
            ],
            [
              352.5,
              767.5
            ],
            [
              372.5,
              757.5
            ],
            [
              357.5,
              687.5
            ],
            [
              367.5,
              672.5
            ],
            [
              362.5,
              657.5
            ],
            [
              392.5,
              637.5
            ],
            [
              377.5,
              617.5
            ],
            [
              387.5,
              592.5
            ],
            [
              362.5,
              567.5
            ],
            [
              357.5,
              567.5
            ],
            [
              352.5,
              567.5
            ],
            [
              367.5,
              582.5
            ],
            [
              367.5,
              587.5
            ],
            [
              362.5,
              592.5
            ],
            [
              337.5,
              582.5
            ],
            [
              317.5,
              562.5
            ],
            [
              317.5,
              547.5
            ],
            [
              292.5,
              542.5
            ],
            [
              302.5,
              527.5
            ],
            [
              297.5,
              522.5
            ],
            [
              282.5,
              532.5
            ],
            [
              267.5,
              522.5
            ],
            [
              232.5,
              527.5
            ],
            [
              217.5,
              517.5
            ],
            [
              187.5,
              537.5
            ],
            [
              192.5,
              512.5
            ],
            [
              187.5,
              512.5
            ],
            [
              182.5,
              512.5
            ],
            [
              152.5,
              557.5
            ],
            [
              152.5,
              577.5
            ],
            [
              127.5,
              597.5
            ],
            [
              172.5,
              642.5
            ],
            [
              172.5,
              687.5
            ],
            [
              152.5,
              707.5
            ],
            [
              127.5,
              712.5
            ],
            [
              92.5,
              757.5
            ],
            [
              177.5,
              792.5
            ],
            [
              207.5,
              837.5
            ],
            [
              202.5,
              857.5
            ],
            [
              222.5,
              852.5
            ],
            [
              227.5,
              857.5
            ],
            [
              232.5,
              862.5
            ]
          ],
          [
            [
              292.5,
              587.5
            ],
            [
              297.5,
              587.5
            ],
            [
              302.5,
              582.5
            ],
            [
              297.5,
              577.5
            ],
            [
              292.5,
              577.5
            ],
            [
              292.5,
              582.5
            ],
            [
              292.5,
              587.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "platform_tl_cliff_1",
      "label": "Top-left main platform cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "cobble rim around the measured platform top, excluding reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "platform_tl",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            187.5,
            537.5
          ],
          [
            192.5,
            512.5
          ],
          [
            187.5,
            512.5
          ],
          [
            182.5,
            512.5
          ],
          [
            152.5,
            557.5
          ],
          [
            152.5,
            577.5
          ],
          [
            127.5,
            597.5
          ],
          [
            172.5,
            642.5
          ],
          [
            172.5,
            687.5
          ],
          [
            152.5,
            707.5
          ],
          [
            127.5,
            712.5
          ],
          [
            92.5,
            757.5
          ],
          [
            177.5,
            792.5
          ],
          [
            207.5,
            837.5
          ],
          [
            202.5,
            857.5
          ],
          [
            222.5,
            852.5
          ],
          [
            227.5,
            857.5
          ],
          [
            232.5,
            862.5
          ],
          [
            232.5,
            862.5
          ],
          [
            262.5,
            862.5
          ],
          [
            277.5,
            852.5
          ],
          [
            297.5,
            857.5
          ],
          [
            297.5,
            837.5
          ],
          [
            332.5,
            837.5
          ],
          [
            317.5,
            822.5
          ],
          [
            352.5,
            787.5
          ],
          [
            352.5,
            767.5
          ],
          [
            372.5,
            757.5
          ],
          [
            357.5,
            687.5
          ],
          [
            367.5,
            672.5
          ],
          [
            362.5,
            657.5
          ],
          [
            392.5,
            637.5
          ],
          [
            377.5,
            617.5
          ],
          [
            387.5,
            592.5
          ],
          [
            362.5,
            567.5
          ],
          [
            357.5,
            567.5
          ],
          [
            352.5,
            567.5
          ],
          [
            367.5,
            582.5
          ],
          [
            367.5,
            587.5
          ],
          [
            362.5,
            592.5
          ],
          [
            337.5,
            582.5
          ],
          [
            317.5,
            562.5
          ],
          [
            317.5,
            547.5
          ],
          [
            292.5,
            542.5
          ],
          [
            302.5,
            527.5
          ],
          [
            297.5,
            522.5
          ]
        ]
      }
    },
    {
      "regionId": "platform_br",
      "label": "Bottom-right main platform",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured dark-teal platform top (predicate bs_platform: h in [183,202] and s >= 0.75 and 0.055 <= v < 0.18); component #1, 2607 grid cells",
      "reviewNote": "暗青网格纹理台面=经典 Blue Storm 主队高地;边缘鹅卵石环带为崖壁。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              727.5,
              467.5
            ],
            [
              802.5,
              462.5
            ],
            [
              797.5,
              462.5
            ],
            [
              792.5,
              457.5
            ],
            [
              857.5,
              432.5
            ],
            [
              842.5,
              427.5
            ],
            [
              872.5,
              387.5
            ],
            [
              827.5,
              357.5
            ],
            [
              827.5,
              307.5
            ],
            [
              852.5,
              287.5
            ],
            [
              867.5,
              287.5
            ],
            [
              907.5,
              237.5
            ],
            [
              892.5,
              242.5
            ],
            [
              887.5,
              237.5
            ],
            [
              882.5,
              232.5
            ],
            [
              887.5,
              227.5
            ],
            [
              887.5,
              222.5
            ],
            [
              822.5,
              202.5
            ],
            [
              797.5,
              167.5
            ],
            [
              792.5,
              137.5
            ],
            [
              702.5,
              137.5
            ],
            [
              702.5,
              152.5
            ],
            [
              682.5,
              172.5
            ],
            [
              672.5,
              157.5
            ],
            [
              642.5,
              167.5
            ],
            [
              637.5,
              172.5
            ],
            [
              652.5,
              202.5
            ],
            [
              622.5,
              227.5
            ],
            [
              652.5,
              252.5
            ],
            [
              647.5,
              257.5
            ],
            [
              642.5,
              262.5
            ],
            [
              642.5,
              312.5
            ],
            [
              607.5,
              347.5
            ],
            [
              642.5,
              362.5
            ],
            [
              627.5,
              382.5
            ],
            [
              642.5,
              392.5
            ],
            [
              637.5,
              412.5
            ],
            [
              697.5,
              457.5
            ],
            [
              702.5,
              457.5
            ],
            [
              702.5,
              452.5
            ],
            [
              677.5,
              437.5
            ],
            [
              682.5,
              432.5
            ],
            [
              687.5,
              427.5
            ],
            [
              707.5,
              432.5
            ],
            [
              732.5,
              457.5
            ],
            [
              727.5,
              462.5
            ],
            [
              727.5,
              467.5
            ]
          ],
          [
            [
              717.5,
              432.5
            ],
            [
              722.5,
              422.5
            ],
            [
              717.5,
              422.5
            ],
            [
              712.5,
              427.5
            ],
            [
              717.5,
              432.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "platform_br_cliff_1",
      "label": "Bottom-right main platform cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "cobble rim around the measured platform top, excluding reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "platform_br",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            857.5,
            432.5
          ],
          [
            842.5,
            427.5
          ],
          [
            872.5,
            387.5
          ],
          [
            827.5,
            357.5
          ],
          [
            827.5,
            307.5
          ],
          [
            852.5,
            287.5
          ],
          [
            867.5,
            287.5
          ],
          [
            907.5,
            237.5
          ],
          [
            892.5,
            242.5
          ],
          [
            887.5,
            237.5
          ],
          [
            882.5,
            232.5
          ],
          [
            887.5,
            227.5
          ],
          [
            887.5,
            222.5
          ],
          [
            822.5,
            202.5
          ],
          [
            797.5,
            167.5
          ],
          [
            792.5,
            137.5
          ]
        ]
      }
    },
    {
      "regionId": "platform_br_cliff_2",
      "label": "Bottom-right main platform cliff 2",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "cobble rim around the measured platform top, excluding reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "platform_br",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            642.5,
            167.5
          ],
          [
            637.5,
            172.5
          ],
          [
            652.5,
            202.5
          ],
          [
            622.5,
            227.5
          ],
          [
            652.5,
            252.5
          ],
          [
            647.5,
            257.5
          ],
          [
            642.5,
            262.5
          ],
          [
            642.5,
            312.5
          ],
          [
            607.5,
            347.5
          ],
          [
            642.5,
            362.5
          ],
          [
            627.5,
            382.5
          ],
          [
            642.5,
            392.5
          ],
          [
            637.5,
            412.5
          ],
          [
            697.5,
            457.5
          ],
          [
            702.5,
            457.5
          ],
          [
            702.5,
            452.5
          ],
          [
            677.5,
            437.5
          ],
          [
            682.5,
            432.5
          ],
          [
            687.5,
            427.5
          ],
          [
            707.5,
            432.5
          ]
        ]
      }
    },
    {
      "regionId": "platform_tr",
      "label": "Top-right corner platform",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured dark-teal platform top (predicate bs_platform: h in [183,202] and s >= 0.75 and 0.055 <= v < 0.18); component #2, 526 grid cells",
      "reviewNote": "暗青网格纹理台面=经典 Blue Storm 主队高地;边缘鹅卵石环带为崖壁。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              797.5,
              997.5
            ],
            [
              842.5,
              987.5
            ],
            [
              892.5,
              992.5
            ],
            [
              897.5,
              987.5
            ],
            [
              902.5,
              982.5
            ],
            [
              892.5,
              947.5
            ],
            [
              907.5,
              922.5
            ],
            [
              927.5,
              917.5
            ],
            [
              927.5,
              912.5
            ],
            [
              927.5,
              907.5
            ],
            [
              907.5,
              892.5
            ],
            [
              912.5,
              867.5
            ],
            [
              907.5,
              867.5
            ],
            [
              902.5,
              862.5
            ],
            [
              917.5,
              847.5
            ],
            [
              917.5,
              842.5
            ],
            [
              912.5,
              837.5
            ],
            [
              907.5,
              837.5
            ],
            [
              902.5,
              837.5
            ],
            [
              907.5,
              852.5
            ],
            [
              867.5,
              877.5
            ],
            [
              867.5,
              897.5
            ],
            [
              842.5,
              917.5
            ],
            [
              812.5,
              917.5
            ],
            [
              797.5,
              932.5
            ],
            [
              772.5,
              922.5
            ],
            [
              767.5,
              927.5
            ],
            [
              762.5,
              932.5
            ],
            [
              762.5,
              937.5
            ],
            [
              762.5,
              942.5
            ],
            [
              782.5,
              947.5
            ],
            [
              782.5,
              952.5
            ],
            [
              787.5,
              957.5
            ],
            [
              777.5,
              982.5
            ],
            [
              797.5,
              997.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "platform_tr_cliff_1",
      "label": "Top-right corner platform cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "cobble rim around the measured platform top, excluding reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "platform_tr",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            797.5,
            997.5
          ],
          [
            842.5,
            987.5
          ],
          [
            892.5,
            992.5
          ],
          [
            897.5,
            987.5
          ],
          [
            902.5,
            982.5
          ],
          [
            892.5,
            947.5
          ],
          [
            907.5,
            922.5
          ],
          [
            927.5,
            917.5
          ],
          [
            927.5,
            912.5
          ],
          [
            927.5,
            907.5
          ],
          [
            907.5,
            892.5
          ],
          [
            912.5,
            867.5
          ],
          [
            907.5,
            867.5
          ],
          [
            902.5,
            862.5
          ],
          [
            917.5,
            847.5
          ],
          [
            917.5,
            842.5
          ],
          [
            912.5,
            837.5
          ],
          [
            907.5,
            837.5
          ],
          [
            902.5,
            837.5
          ],
          [
            907.5,
            852.5
          ],
          [
            867.5,
            877.5
          ],
          [
            867.5,
            897.5
          ],
          [
            842.5,
            917.5
          ],
          [
            812.5,
            917.5
          ],
          [
            797.5,
            932.5
          ],
          [
            772.5,
            922.5
          ],
          [
            767.5,
            927.5
          ],
          [
            762.5,
            932.5
          ],
          [
            762.5,
            937.5
          ],
          [
            762.5,
            942.5
          ],
          [
            782.5,
            947.5
          ],
          [
            782.5,
            952.5
          ],
          [
            787.5,
            957.5
          ],
          [
            777.5,
            982.5
          ],
          [
            797.5,
            997.5
          ]
        ]
      }
    },
    {
      "regionId": "ramp_tl_south",
      "label": "TL platform south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break with lighter slope at orig (270-350,620-680), flanked by blue crystals; verified on full-resolution crop",
      "reviewNote": "",
      "linkedRegionId": "platform_tl",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            236.5,
            542
          ],
          [
            222,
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
      "regionId": "ramp_br_north",
      "label": "BR platform north ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break at the platform's top-left approach, orig (720-820,580-630)",
      "reviewNote": "",
      "linkedRegionId": "platform_br",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            733.5,
            442.5
          ],
          [
            729.5,
            497.5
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
      "regionId": "ramp_br_south",
      "label": "BR platform south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim break at the bottom-right face with lighter slope, orig (1010-1100,990-1060)",
      "reviewNote": "",
      "linkedRegionId": "platform_br",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            706,
            167
          ],
          [
            693,
            113.5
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
      "regionId": "ramp_tr_west",
      "label": "TR platform west ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "west rim of the corner platform is broken at orig (960-1020,150-230)",
      "reviewNote": "",
      "linkedRegionId": "platform_tr",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            787.5,
            922
          ],
          [
            732.5,
            924.5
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
      "regionId": "void_east_mid",
      "label": "void east mid",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured pure-black crevasse (predicate bs_void: v < 0.05); component #0",
      "reviewNote": "纯黑裂隙判为 void(挡移动不挡视线);备择解释(深水)记录在歧义清单。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              917.5,
              732.5
            ],
            [
              932.5,
              722.5
            ],
            [
              957.5,
              732.5
            ],
            [
              972.5,
              717.5
            ],
            [
              992.5,
              717.5
            ],
            [
              997.5,
              672.5
            ],
            [
              977.5,
              672.5
            ],
            [
              957.5,
              657.5
            ],
            [
              922.5,
              672.5
            ],
            [
              917.5,
              677.5
            ],
            [
              912.5,
              682.5
            ],
            [
              932.5,
              707.5
            ],
            [
              912.5,
              722.5
            ],
            [
              912.5,
              727.5
            ],
            [
              917.5,
              732.5
            ]
          ],
          [
            [
              947.5,
              692.5
            ],
            [
              972.5,
              692.5
            ],
            [
              967.5,
              687.5
            ],
            [
              962.5,
              682.5
            ],
            [
              947.5,
              692.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "void_west_mid",
      "label": "void west mid",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured pure-black crevasse (predicate bs_void: v < 0.05); component #1",
      "reviewNote": "纯黑裂隙判为 void(挡移动不挡视线);备择解释(深水)记录在歧义清单。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              57.5,
              327.5
            ],
            [
              87.5,
              307.5
            ],
            [
              67.5,
              292.5
            ],
            [
              82.5,
              262.5
            ],
            [
              42.5,
              262.5
            ],
            [
              7.5,
              277.5
            ],
            [
              2.5,
              307.5
            ],
            [
              7.5,
              312.5
            ],
            [
              12.5,
              317.5
            ],
            [
              32.5,
              307.5
            ],
            [
              57.5,
              327.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "void_northeast_corner",
      "label": "void northeast corner",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured pure-black crevasse (predicate bs_void: v < 0.05); component #2",
      "reviewNote": "纯黑裂隙判为 void(挡移动不挡视线);备择解释(深水)记录在歧义清单。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              977.5,
              977.5
            ],
            [
              997.5,
              967.5
            ],
            [
              997.5,
              917.5
            ],
            [
              962.5,
              907.5
            ],
            [
              962.5,
              922.5
            ],
            [
              927.5,
              952.5
            ],
            [
              942.5,
              962.5
            ],
            [
              967.5,
              957.5
            ],
            [
              977.5,
              977.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "void_east_band",
      "label": "void east band",
      "semanticClass": "impassable_void",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured pure-black crevasse (predicate bs_void: v < 0.05); component #3",
      "reviewNote": "纯黑裂隙判为 void(挡移动不挡视线);备择解释(深水)记录在歧义清单。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              877.5,
              562.5
            ],
            [
              947.5,
              552.5
            ],
            [
              952.5,
              547.5
            ],
            [
              957.5,
              542.5
            ],
            [
              907.5,
              542.5
            ],
            [
              892.5,
              557.5
            ],
            [
              877.5,
              552.5
            ],
            [
              872.5,
              557.5
            ],
            [
              877.5,
              562.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "ridge_centre_west",
      "label": "ridge centre west",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured winding cobble ridge band (predicate bs_rock), component #9, dilated 6 norm to a capsule for reliable rasterization; raised ridge shading verified on crop orig (560-920,400-660)",
      "reviewNote": "中央蜿蜒岩脊=峡谷 lane 分隔墙;岩原(平台围裙)保持普通地面不入绑定。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              556,
              477.5
            ],
            [
              561,
              477
            ],
            [
              566.5,
              477
            ],
            [
              567.5,
              455.5
            ],
            [
              553.5,
              427
            ],
            [
              483.5,
              388
            ],
            [
              433,
              343.5
            ],
            [
              413,
              344
            ],
            [
              482.5,
              404.5
            ],
            [
              548,
              439.5
            ],
            [
              553,
              445.5
            ],
            [
              557.5,
              450.5
            ],
            [
              556,
              477.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "ridge_centre_east",
      "label": "ridge centre east",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured winding cobble ridge band (predicate bs_rock), component #10, dilated 6 norm to a capsule for reliable rasterization; raised ridge shading verified on crop orig (560-920,400-660)",
      "reviewNote": "中央蜿蜒岩脊=峡谷 lane 分隔墙;岩原(平台围裙)保持普通地面不入绑定。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              612,
              666.5
            ],
            [
              617,
              666
            ],
            [
              617.5,
              661
            ],
            [
              587,
              619
            ],
            [
              477.5,
              559
            ],
            [
              492.5,
              584.5
            ],
            [
              612,
              666.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "ridge_centre_mid",
      "label": "ridge centre mid",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured winding cobble ridge band (predicate bs_rock), component #11, dilated 6 norm to a capsule for reliable rasterization; raised ridge shading verified on crop orig (560-920,400-660)",
      "reviewNote": "中央蜿蜒岩脊=峡谷 lane 分隔墙;岩原(平台围裙)保持普通地面不入绑定。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              692,
              571.5
            ],
            [
              697,
              571.5
            ],
            [
              702.5,
              566
            ],
            [
              613.5,
              488
            ],
            [
              583,
              468.5
            ],
            [
              567.5,
              474
            ],
            [
              692,
              571.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "ridge_southeast_short",
      "label": "ridge southeast short",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured winding cobble ridge band (predicate bs_rock), component #15, dilated 6 norm to a capsule for reliable rasterization; raised ridge shading verified on crop orig (560-920,400-660)",
      "reviewNote": "中央蜿蜒岩脊=峡谷 lane 分隔墙;岩原(平台围裙)保持普通地面不入绑定。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              830,
              693
            ],
            [
              837.5,
              686
            ],
            [
              838.5,
              679
            ],
            [
              833,
              671
            ],
            [
              823.5,
              661.5
            ],
            [
              803.5,
              653
            ],
            [
              787,
              660
            ],
            [
              830,
              693
            ]
          ]
        ]
      }
    },
    {
      "regionId": "ridge_north_basilica",
      "label": "ridge north basilica",
      "semanticClass": "impassable_structure",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "measured winding cobble ridge band (predicate bs_rock), component #8, dilated 6 norm to a capsule for reliable rasterization; raised ridge shading verified on crop orig (560-920,400-660)",
      "reviewNote": "中央蜿蜒岩脊=峡谷 lane 分隔墙;岩原(平台围裙)保持普通地面不入绑定。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              534,
              948
            ],
            [
              540,
              948
            ],
            [
              545.5,
              942.5
            ],
            [
              509,
              912.5
            ],
            [
              548.5,
              897.5
            ],
            [
              539.5,
              842
            ],
            [
              540,
              847
            ],
            [
              534.5,
              852
            ],
            [
              494,
              862.5
            ],
            [
              476.5,
              886
            ],
            [
              472,
              880.5
            ],
            [
              476.5,
              903.5
            ],
            [
              534,
              948
            ]
          ]
        ]
      }
    }
  ],
  "runtimePixelInferenceAllowed": false,
  "rulesAuthorityBeforeIntegration": false,
  "trainingTruth": false,
  "review": {
    "authoredAt": "2026-09-23",
    "author": "kimi-project-d-ui-lead",
    "method": "cv_candidate_human_reviewed_r8-2",
    "runtimePixelInference": false,
    "contourToleranceNormalized": 16,
    "sourceTopologyAnchors": [],
    "ambiguities": [
      "深蓝近黑的不规则斑块(如 norm (100,650) 一带)与普通冰面同属一个色簇(v 0.22-0.35, h 226-236),判为冰面明暗纹理,不产生规则效果;备择解释(薄冰水面)记录在此。",
      "台面顶与鹅卵石环带的高度关系在绘画风美术中不一致(局部阴影双向);按经典 Blue Storm 布局判为主队高地+崖壁环+坡道开口。",
      "纯黑裂隙判为 impassable_void;若改判深水(impassable_water)规则效果相同(挡移动不挡视线),仅类别名不同。",
      "亮蓝晶矿点为装饰,全部排除并记录;本图无植被(ice 主题),不设 grass_sight;岩原为普通地面纹理,不设 ordinary_cover。",
      "右侧 void 碎域 comp #4(norm x932-997 y777-802,975 norm² 薄带)低于 0.25in 覆盖栅格可靠下限(覆盖率 2.65),显式排除并记录;左/右/东北三处主裂隙保留。"
    ]
  }
});
