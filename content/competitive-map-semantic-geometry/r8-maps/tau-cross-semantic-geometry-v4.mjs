// Ticket 24 / Slice 254-R8-15 — Tau Cross art-aligned water geometry v4.
// Generated offline by scripts/support/ticket-24-slice-254r8-15-tau-cross-water-contours-v1.mjs.
// The v3 art and geometry remain immutable history.

export const TAU_CROSS_SEMANTIC_GEOMETRY_V4 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_semantic_geometry_binding_v1",
  "version": "4.0.0",
  "seedId": "sc1_tau_cross_1_1_v1",
  "displayName": "Tau Cross",
  "gameEra": "brood_war",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/brood-war/tau-cross-display-v3.png",
    "pixelSize": {
      "width": 1536,
      "height": 1024
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "8f0a8fa4cd1e75e157ac4157eb098fa3b2417df88056b48d6272d74fd71e1330",
    "overlays": [
      {
        "overlayId": "tau_cross_proving_grounds_north_bridge_v1",
        "assetPath": "/assets/client/battlefield/maps/brood-war/tau-cross-north-bridge-overlay-v1.png",
        "sha256": "3611f740398f59a08f5076392241b9636d9470aaff20bef6f70478920555ec48",
        "rectangleNormalized": {
          "xMin": 435,
          "xMax": 565,
          "yMin": 635,
          "yMax": 700
        }
      }
    ]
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
      "regionId": "river_southeast_basin",
      "label": "river southeast basin",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "tau-cross-display-v3.png: 200-cell mean saturation >= 0.7; reviewed component #0, 899 cells",
      "reviewNote": "Art-aligned blue river; wooden bridges and dry centre strip remain walkable. Unselected blue decorations are not promoted to water.",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              807.5,
              327.5
            ],
            [
              842.5,
              297.5
            ],
            [
              862.5,
              297.5
            ],
            [
              867.5,
              272.5
            ],
            [
              912.5,
              227.5
            ],
            [
              932.5,
              282.5
            ],
            [
              967.5,
              242.5
            ],
            [
              997.5,
              247.5
            ],
            [
              997.5,
              12.5
            ],
            [
              952.5,
              57.5
            ],
            [
              897.5,
              2.5
            ],
            [
              877.5,
              7.5
            ],
            [
              942.5,
              57.5
            ],
            [
              952.5,
              142.5
            ],
            [
              892.5,
              212.5
            ],
            [
              857.5,
              237.5
            ],
            [
              827.5,
              237.5
            ],
            [
              827.5,
              252.5
            ],
            [
              777.5,
              287.5
            ],
            [
              807.5,
              327.5
            ]
          ],
          [
            [
              802.5,
              302.5
            ],
            [
              807.5,
              292.5
            ],
            [
              802.5,
              292.5
            ],
            [
              797.5,
              292.5
            ],
            [
              797.5,
              297.5
            ],
            [
              802.5,
              302.5
            ]
          ],
          [
            [
              827.5,
              282.5
            ],
            [
              842.5,
              252.5
            ],
            [
              822.5,
              267.5
            ],
            [
              827.5,
              282.5
            ]
          ],
          [
            [
              962.5,
              177.5
            ],
            [
              967.5,
              177.5
            ],
            [
              972.5,
              172.5
            ],
            [
              967.5,
              152.5
            ],
            [
              952.5,
              157.5
            ],
            [
              962.5,
              177.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "river_southwest_basin",
      "label": "river southwest basin",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "tau-cross-display-v3.png: 200-cell mean saturation >= 0.7; reviewed component #1, 837 cells",
      "reviewNote": "Art-aligned blue river; wooden bridges and dry centre strip remain walkable. Unselected blue decorations are not promoted to water.",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              192.5,
              317.5
            ],
            [
              217.5,
              307.5
            ],
            [
              227.5,
              287.5
            ],
            [
              192.5,
              262.5
            ],
            [
              142.5,
              252.5
            ],
            [
              52.5,
              142.5
            ],
            [
              62.5,
              57.5
            ],
            [
              117.5,
              7.5
            ],
            [
              132.5,
              7.5
            ],
            [
              102.5,
              2.5
            ],
            [
              47.5,
              57.5
            ],
            [
              2.5,
              12.5
            ],
            [
              2.5,
              242.5
            ],
            [
              27.5,
              237.5
            ],
            [
              72.5,
              272.5
            ],
            [
              72.5,
              252.5
            ],
            [
              92.5,
              232.5
            ],
            [
              112.5,
              262.5
            ],
            [
              127.5,
              257.5
            ],
            [
              162.5,
              302.5
            ],
            [
              167.5,
              297.5
            ],
            [
              172.5,
              297.5
            ],
            [
              192.5,
              317.5
            ]
          ],
          [
            [
              52.5,
              232.5
            ],
            [
              57.5,
              232.5
            ],
            [
              62.5,
              227.5
            ],
            [
              57.5,
              197.5
            ],
            [
              52.5,
              232.5
            ]
          ],
          [
            [
              42.5,
              187.5
            ],
            [
              47.5,
              162.5
            ],
            [
              27.5,
              172.5
            ],
            [
              42.5,
              187.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "river_north_center_lower",
      "label": "river north center lower",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "tau-cross-display-v3.png: 200-cell mean saturation >= 0.7; reviewed component #9, 149 cells",
      "reviewNote": "Art-aligned blue river; wooden bridges and dry centre strip remain walkable. Unselected blue decorations are not promoted to water.",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              482.5,
              632.5
            ],
            [
              497.5,
              627.5
            ],
            [
              472.5,
              607.5
            ],
            [
              477.5,
              602.5
            ],
            [
              482.5,
              597.5
            ],
            [
              497.5,
              607.5
            ],
            [
              517.5,
              527.5
            ],
            [
              512.5,
              532.5
            ],
            [
              507.5,
              537.5
            ],
            [
              472.5,
              527.5
            ],
            [
              452.5,
              497.5
            ],
            [
              452.5,
              517.5
            ],
            [
              487.5,
              547.5
            ],
            [
              482.5,
              582.5
            ],
            [
              462.5,
              602.5
            ],
            [
              482.5,
              632.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "river_north_center_upper",
      "label": "river north center upper",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "tau-cross-display-v3.png: 200-cell mean saturation >= 0.7; reviewed component #10, 141 cells",
      "reviewNote": "Art-aligned blue river; wooden bridges and dry centre strip remain walkable. Unselected blue decorations are not promoted to water.",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              452.5,
              837.5
            ],
            [
              487.5,
              802.5
            ],
            [
              482.5,
              777.5
            ],
            [
              502.5,
              757.5
            ],
            [
              502.5,
              752.5
            ],
            [
              497.5,
              747.5
            ],
            [
              522.5,
              702.5
            ],
            [
              492.5,
              707.5
            ],
            [
              492.5,
              747.5
            ],
            [
              467.5,
              767.5
            ],
            [
              467.5,
              792.5
            ],
            [
              442.5,
              817.5
            ],
            [
              452.5,
              837.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "river_north_tip",
      "label": "river north tip",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "tau-cross-display-v3.png: 200-cell mean saturation >= 0.7; reviewed component #4, 190 cells",
      "reviewNote": "Art-aligned blue river; wooden bridges and dry centre strip remain walkable. Unselected blue decorations are not promoted to water.",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              557.5,
              997.5
            ],
            [
              597.5,
              992.5
            ],
            [
              572.5,
              962.5
            ],
            [
              577.5,
              937.5
            ],
            [
              517.5,
              877.5
            ],
            [
              502.5,
              902.5
            ],
            [
              532.5,
              927.5
            ],
            [
              527.5,
              947.5
            ],
            [
              557.5,
              997.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "river_east_branch",
      "label": "river east branch",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "tau-cross-display-v3.png: 200-cell mean saturation >= 0.7; reviewed component #5, 180 cells",
      "reviewNote": "Art-aligned blue river; wooden bridges and dry centre strip remain walkable. Unselected blue decorations are not promoted to water.",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              597.5,
              447.5
            ],
            [
              627.5,
              422.5
            ],
            [
              642.5,
              432.5
            ],
            [
              667.5,
              397.5
            ],
            [
              687.5,
              392.5
            ],
            [
              687.5,
              412.5
            ],
            [
              702.5,
              392.5
            ],
            [
              692.5,
              377.5
            ],
            [
              732.5,
              362.5
            ],
            [
              717.5,
              347.5
            ],
            [
              692.5,
              352.5
            ],
            [
              652.5,
              387.5
            ],
            [
              652.5,
              407.5
            ],
            [
              592.5,
              412.5
            ],
            [
              577.5,
              427.5
            ],
            [
              597.5,
              447.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "river_west_branch",
      "label": "river west branch",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "tau-cross-display-v3.png: 200-cell mean saturation >= 0.7; reviewed component #7, 168 cells",
      "reviewNote": "Art-aligned blue river; wooden bridges and dry centre strip remain walkable. Unselected blue decorations are not promoted to water.",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              377.5,
              447.5
            ],
            [
              407.5,
              422.5
            ],
            [
              292.5,
              347.5
            ],
            [
              277.5,
              382.5
            ],
            [
              282.5,
              387.5
            ],
            [
              287.5,
              387.5
            ],
            [
              297.5,
              372.5
            ],
            [
              297.5,
              397.5
            ],
            [
              322.5,
              377.5
            ],
            [
              327.5,
              382.5
            ],
            [
              332.5,
              382.5
            ],
            [
              377.5,
              447.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_northeast",
      "label": "plateau northeast",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate platforms: h in [195,240] and s >= 0.2 and v < 0.33 and texture < 14 (smooth dark platforms)); component #0, 1260 cells",
      "reviewNote": "平滑暗色台地=高台(白岩缘为崖),缺口为坡道。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              937.5,
              937.5
            ],
            [
              952.5,
              932.5
            ],
            [
              947.5,
              912.5
            ],
            [
              967.5,
              892.5
            ],
            [
              967.5,
              872.5
            ],
            [
              982.5,
              852.5
            ],
            [
              957.5,
              767.5
            ],
            [
              912.5,
              737.5
            ],
            [
              907.5,
              702.5
            ],
            [
              872.5,
              727.5
            ],
            [
              857.5,
              727.5
            ],
            [
              842.5,
              747.5
            ],
            [
              807.5,
              732.5
            ],
            [
              787.5,
              712.5
            ],
            [
              772.5,
              712.5
            ],
            [
              757.5,
              732.5
            ],
            [
              777.5,
              762.5
            ],
            [
              777.5,
              792.5
            ],
            [
              807.5,
              827.5
            ],
            [
              807.5,
              852.5
            ],
            [
              832.5,
              877.5
            ],
            [
              832.5,
              907.5
            ],
            [
              877.5,
              932.5
            ],
            [
              907.5,
              907.5
            ],
            [
              937.5,
              937.5
            ]
          ],
          [
            [
              917.5,
              882.5
            ],
            [
              922.5,
              882.5
            ],
            [
              927.5,
              882.5
            ],
            [
              932.5,
              867.5
            ],
            [
              927.5,
              867.5
            ],
            [
              922.5,
              867.5
            ],
            [
              917.5,
              882.5
            ]
          ],
          [
            [
              947.5,
              862.5
            ],
            [
              962.5,
              847.5
            ],
            [
              952.5,
              797.5
            ],
            [
              947.5,
              797.5
            ],
            [
              942.5,
              802.5
            ],
            [
              952.5,
              822.5
            ],
            [
              942.5,
              842.5
            ],
            [
              947.5,
              862.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_northeast_cliff_1",
      "label": "plateau_northeast cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "plateau_northeast",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            807.5,
            732.5
          ],
          [
            787.5,
            712.5
          ],
          [
            772.5,
            712.5
          ],
          [
            757.5,
            732.5
          ],
          [
            777.5,
            762.5
          ],
          [
            777.5,
            792.5
          ],
          [
            807.5,
            827.5
          ],
          [
            807.5,
            852.5
          ],
          [
            832.5,
            877.5
          ],
          [
            832.5,
            907.5
          ],
          [
            877.5,
            932.5
          ],
          [
            907.5,
            907.5
          ],
          [
            937.5,
            937.5
          ],
          [
            937.5,
            937.5
          ],
          [
            952.5,
            932.5
          ],
          [
            947.5,
            912.5
          ],
          [
            967.5,
            892.5
          ],
          [
            967.5,
            872.5
          ],
          [
            982.5,
            852.5
          ],
          [
            957.5,
            767.5
          ],
          [
            912.5,
            737.5
          ]
        ]
      }
    },
    {
      "regionId": "plateau_northwest",
      "label": "plateau northwest",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate platforms: h in [195,240] and s >= 0.2 and v < 0.33 and texture < 14 (smooth dark platforms)); component #1, 1234 cells",
      "reviewNote": "平滑暗色台地=高台(白岩缘为崖),缺口为坡道。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              57.5,
              937.5
            ],
            [
              97.5,
              902.5
            ],
            [
              112.5,
              902.5
            ],
            [
              117.5,
              882.5
            ],
            [
              137.5,
              907.5
            ],
            [
              117.5,
              912.5
            ],
            [
              117.5,
              932.5
            ],
            [
              172.5,
              902.5
            ],
            [
              172.5,
              872.5
            ],
            [
              187.5,
              857.5
            ],
            [
              192.5,
              832.5
            ],
            [
              222.5,
              787.5
            ],
            [
              222.5,
              762.5
            ],
            [
              242.5,
              737.5
            ],
            [
              222.5,
              707.5
            ],
            [
              167.5,
              747.5
            ],
            [
              132.5,
              732.5
            ],
            [
              112.5,
              707.5
            ],
            [
              92.5,
              707.5
            ],
            [
              87.5,
              737.5
            ],
            [
              42.5,
              767.5
            ],
            [
              17.5,
              852.5
            ],
            [
              37.5,
              877.5
            ],
            [
              32.5,
              892.5
            ],
            [
              52.5,
              912.5
            ],
            [
              57.5,
              937.5
            ]
          ],
          [
            [
              72.5,
              882.5
            ],
            [
              77.5,
              882.5
            ],
            [
              82.5,
              882.5
            ],
            [
              77.5,
              862.5
            ],
            [
              72.5,
              862.5
            ],
            [
              67.5,
              867.5
            ],
            [
              72.5,
              882.5
            ]
          ],
          [
            [
              47.5,
              857.5
            ],
            [
              52.5,
              857.5
            ],
            [
              57.5,
              857.5
            ],
            [
              47.5,
              832.5
            ],
            [
              57.5,
              802.5
            ],
            [
              42.5,
              807.5
            ],
            [
              32.5,
              837.5
            ],
            [
              47.5,
              857.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_northwest_cliff_1",
      "label": "plateau_northwest cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "plateau_northwest",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            42.5,
            767.5
          ],
          [
            17.5,
            852.5
          ],
          [
            37.5,
            877.5
          ],
          [
            32.5,
            892.5
          ],
          [
            52.5,
            912.5
          ],
          [
            57.5,
            937.5
          ],
          [
            57.5,
            937.5
          ],
          [
            97.5,
            902.5
          ],
          [
            112.5,
            902.5
          ],
          [
            117.5,
            882.5
          ],
          [
            137.5,
            907.5
          ],
          [
            117.5,
            912.5
          ],
          [
            117.5,
            932.5
          ],
          [
            172.5,
            902.5
          ],
          [
            172.5,
            872.5
          ],
          [
            187.5,
            857.5
          ],
          [
            192.5,
            832.5
          ],
          [
            222.5,
            787.5
          ],
          [
            222.5,
            762.5
          ],
          [
            242.5,
            737.5
          ],
          [
            222.5,
            707.5
          ]
        ]
      }
    },
    {
      "regionId": "plateau_south_center",
      "label": "plateau south center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate platforms: h in [195,240] and s >= 0.2 and v < 0.33 and texture < 14 (smooth dark platforms)); component #2, 982 cells",
      "reviewNote": "平滑暗色台地=高台(白岩缘为崖),缺口为坡道。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              522.5,
              462.5
            ],
            [
              542.5,
              452.5
            ],
            [
              562.5,
              417.5
            ],
            [
              592.5,
              392.5
            ],
            [
              577.5,
              372.5
            ],
            [
              612.5,
              347.5
            ],
            [
              622.5,
              317.5
            ],
            [
              617.5,
              312.5
            ],
            [
              612.5,
              312.5
            ],
            [
              607.5,
              327.5
            ],
            [
              527.5,
              397.5
            ],
            [
              507.5,
              392.5
            ],
            [
              472.5,
              357.5
            ],
            [
              447.5,
              282.5
            ],
            [
              417.5,
              262.5
            ],
            [
              432.5,
              232.5
            ],
            [
              397.5,
              202.5
            ],
            [
              392.5,
              177.5
            ],
            [
              387.5,
              172.5
            ],
            [
              382.5,
              167.5
            ],
            [
              357.5,
              182.5
            ],
            [
              337.5,
              172.5
            ],
            [
              317.5,
              177.5
            ],
            [
              312.5,
              182.5
            ],
            [
              312.5,
              187.5
            ],
            [
              327.5,
              217.5
            ],
            [
              317.5,
              232.5
            ],
            [
              322.5,
              237.5
            ],
            [
              367.5,
              197.5
            ],
            [
              417.5,
              237.5
            ],
            [
              407.5,
              252.5
            ],
            [
              387.5,
              247.5
            ],
            [
              392.5,
              302.5
            ],
            [
              357.5,
              332.5
            ],
            [
              322.5,
              332.5
            ],
            [
              317.5,
              337.5
            ],
            [
              317.5,
              342.5
            ],
            [
              342.5,
              347.5
            ],
            [
              372.5,
              377.5
            ],
            [
              407.5,
              392.5
            ],
            [
              427.5,
              412.5
            ],
            [
              432.5,
              437.5
            ],
            [
              457.5,
              457.5
            ],
            [
              507.5,
              447.5
            ],
            [
              522.5,
              462.5
            ]
          ],
          [
            [
              522.5,
              447.5
            ],
            [
              527.5,
              447.5
            ],
            [
              532.5,
              442.5
            ],
            [
              532.5,
              427.5
            ],
            [
              512.5,
              412.5
            ],
            [
              502.5,
              427.5
            ],
            [
              522.5,
              447.5
            ]
          ],
          [
            [
              432.5,
              407.5
            ],
            [
              447.5,
              407.5
            ],
            [
              472.5,
              377.5
            ],
            [
              432.5,
              392.5
            ],
            [
              432.5,
              407.5
            ]
          ],
          [
            [
              412.5,
              382.5
            ],
            [
              447.5,
              352.5
            ],
            [
              417.5,
              312.5
            ],
            [
              402.5,
              312.5
            ],
            [
              387.5,
              352.5
            ],
            [
              412.5,
              382.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_south_center_cliff_1",
      "label": "plateau_south_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "plateau_south_center",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            522.5,
            462.5
          ],
          [
            522.5,
            462.5
          ],
          [
            542.5,
            452.5
          ],
          [
            562.5,
            417.5
          ],
          [
            592.5,
            392.5
          ],
          [
            577.5,
            372.5
          ],
          [
            612.5,
            347.5
          ],
          [
            622.5,
            317.5
          ],
          [
            617.5,
            312.5
          ],
          [
            612.5,
            312.5
          ],
          [
            607.5,
            327.5
          ],
          [
            527.5,
            397.5
          ],
          [
            507.5,
            392.5
          ],
          [
            472.5,
            357.5
          ],
          [
            447.5,
            282.5
          ],
          [
            417.5,
            262.5
          ],
          [
            432.5,
            232.5
          ],
          [
            397.5,
            202.5
          ],
          [
            392.5,
            177.5
          ],
          [
            387.5,
            172.5
          ],
          [
            382.5,
            167.5
          ],
          [
            357.5,
            182.5
          ],
          [
            337.5,
            172.5
          ],
          [
            317.5,
            177.5
          ],
          [
            312.5,
            182.5
          ],
          [
            312.5,
            187.5
          ],
          [
            327.5,
            217.5
          ],
          [
            317.5,
            232.5
          ],
          [
            322.5,
            237.5
          ],
          [
            367.5,
            197.5
          ],
          [
            417.5,
            237.5
          ],
          [
            407.5,
            252.5
          ],
          [
            387.5,
            247.5
          ],
          [
            392.5,
            302.5
          ],
          [
            357.5,
            332.5
          ],
          [
            322.5,
            332.5
          ],
          [
            317.5,
            337.5
          ],
          [
            317.5,
            342.5
          ],
          [
            342.5,
            347.5
          ],
          [
            372.5,
            377.5
          ],
          [
            407.5,
            392.5
          ],
          [
            427.5,
            412.5
          ]
        ]
      }
    },
    {
      "regionId": "plateau_east_center",
      "label": "plateau east center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate platforms: h in [195,240] and s >= 0.2 and v < 0.33 and texture < 14 (smooth dark platforms)); component #3, 581 cells",
      "reviewNote": "平滑暗色台地=高台(白岩缘为崖),缺口为坡道。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              972.5,
              707.5
            ],
            [
              977.5,
              702.5
            ],
            [
              977.5,
              697.5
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
              642.5
            ],
            [
              967.5,
              637.5
            ],
            [
              972.5,
              632.5
            ],
            [
              972.5,
              572.5
            ],
            [
              992.5,
              537.5
            ],
            [
              972.5,
              537.5
            ],
            [
              947.5,
              497.5
            ],
            [
              937.5,
              512.5
            ],
            [
              967.5,
              542.5
            ],
            [
              967.5,
              557.5
            ],
            [
              912.5,
              582.5
            ],
            [
              892.5,
              562.5
            ],
            [
              907.5,
              537.5
            ],
            [
              857.5,
              507.5
            ],
            [
              857.5,
              487.5
            ],
            [
              892.5,
              452.5
            ],
            [
              857.5,
              447.5
            ],
            [
              852.5,
              442.5
            ],
            [
              847.5,
              437.5
            ],
            [
              852.5,
              417.5
            ],
            [
              837.5,
              412.5
            ],
            [
              837.5,
              507.5
            ],
            [
              822.5,
              537.5
            ],
            [
              837.5,
              542.5
            ],
            [
              862.5,
              517.5
            ],
            [
              867.5,
              522.5
            ],
            [
              872.5,
              527.5
            ],
            [
              862.5,
              552.5
            ],
            [
              867.5,
              572.5
            ],
            [
              927.5,
              612.5
            ],
            [
              912.5,
              632.5
            ],
            [
              892.5,
              617.5
            ],
            [
              877.5,
              632.5
            ],
            [
              902.5,
              647.5
            ],
            [
              937.5,
              637.5
            ],
            [
              962.5,
              667.5
            ],
            [
              962.5,
              697.5
            ],
            [
              967.5,
              702.5
            ],
            [
              972.5,
              707.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_east_center_cliff_1",
      "label": "plateau_east_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "plateau_east_center",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            927.5,
            612.5
          ],
          [
            912.5,
            632.5
          ],
          [
            892.5,
            617.5
          ],
          [
            877.5,
            632.5
          ],
          [
            902.5,
            647.5
          ],
          [
            937.5,
            637.5
          ],
          [
            962.5,
            667.5
          ],
          [
            962.5,
            697.5
          ],
          [
            967.5,
            702.5
          ],
          [
            972.5,
            707.5
          ],
          [
            972.5,
            707.5
          ],
          [
            977.5,
            702.5
          ],
          [
            977.5,
            697.5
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
            642.5
          ],
          [
            967.5,
            637.5
          ],
          [
            972.5,
            632.5
          ],
          [
            972.5,
            572.5
          ],
          [
            992.5,
            537.5
          ],
          [
            972.5,
            537.5
          ],
          [
            947.5,
            497.5
          ],
          [
            937.5,
            512.5
          ],
          [
            967.5,
            542.5
          ],
          [
            967.5,
            557.5
          ],
          [
            912.5,
            582.5
          ],
          [
            892.5,
            562.5
          ],
          [
            907.5,
            537.5
          ],
          [
            857.5,
            507.5
          ],
          [
            857.5,
            487.5
          ],
          [
            892.5,
            452.5
          ],
          [
            857.5,
            447.5
          ],
          [
            852.5,
            442.5
          ],
          [
            847.5,
            437.5
          ],
          [
            852.5,
            417.5
          ],
          [
            837.5,
            412.5
          ],
          [
            837.5,
            507.5
          ]
        ]
      }
    },
    {
      "regionId": "plateau_east_center_cliff_2",
      "label": "plateau_east_center cliff 2",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "plateau_east_center",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            862.5,
            517.5
          ],
          [
            867.5,
            522.5
          ],
          [
            872.5,
            527.5
          ]
        ]
      }
    },
    {
      "regionId": "plateau_west_center",
      "label": "plateau west center",
      "semanticClass": "standable_high_ground",
      "rulesSemantics": "standable_high_ground_surface",
      "artEvidence": "measured (predicate platforms: h in [195,240] and s >= 0.2 and v < 0.33 and texture < 14 (smooth dark platforms)); component #4, 524 cells",
      "reviewNote": "平滑暗色台地=高台(白岩缘为崖),缺口为坡道。",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              192.5,
              982.5
            ],
            [
              222.5,
              932.5
            ],
            [
              242.5,
              942.5
            ],
            [
              267.5,
              932.5
            ],
            [
              292.5,
              872.5
            ],
            [
              322.5,
              837.5
            ],
            [
              347.5,
              837.5
            ],
            [
              347.5,
              832.5
            ],
            [
              347.5,
              827.5
            ],
            [
              307.5,
              787.5
            ],
            [
              317.5,
              772.5
            ],
            [
              322.5,
              772.5
            ],
            [
              327.5,
              777.5
            ],
            [
              332.5,
              772.5
            ],
            [
              337.5,
              767.5
            ],
            [
              342.5,
              742.5
            ],
            [
              337.5,
              737.5
            ],
            [
              332.5,
              737.5
            ],
            [
              312.5,
              747.5
            ],
            [
              307.5,
              742.5
            ],
            [
              302.5,
              737.5
            ],
            [
              307.5,
              722.5
            ],
            [
              342.5,
              692.5
            ],
            [
              322.5,
              687.5
            ],
            [
              302.5,
              702.5
            ],
            [
              297.5,
              697.5
            ],
            [
              292.5,
              692.5
            ],
            [
              302.5,
              662.5
            ],
            [
              282.5,
              642.5
            ],
            [
              272.5,
              687.5
            ],
            [
              252.5,
              672.5
            ],
            [
              252.5,
              652.5
            ],
            [
              237.5,
              657.5
            ],
            [
              237.5,
              677.5
            ],
            [
              282.5,
              702.5
            ],
            [
              282.5,
              717.5
            ],
            [
              307.5,
              757.5
            ],
            [
              292.5,
              797.5
            ],
            [
              267.5,
              822.5
            ],
            [
              292.5,
              862.5
            ],
            [
              237.5,
              922.5
            ],
            [
              217.5,
              922.5
            ],
            [
              212.5,
              917.5
            ],
            [
              207.5,
              912.5
            ],
            [
              202.5,
              917.5
            ],
            [
              197.5,
              922.5
            ],
            [
              192.5,
              982.5
            ]
          ]
        ]
      }
    },
    {
      "regionId": "plateau_west_center_cliff_1",
      "label": "plateau_west_center cliff 1",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "plateau_west_center",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            267.5,
            822.5
          ],
          [
            292.5,
            862.5
          ],
          [
            237.5,
            922.5
          ],
          [
            217.5,
            922.5
          ],
          [
            212.5,
            917.5
          ],
          [
            207.5,
            912.5
          ],
          [
            202.5,
            917.5
          ],
          [
            197.5,
            922.5
          ],
          [
            192.5,
            982.5
          ],
          [
            192.5,
            982.5
          ],
          [
            222.5,
            932.5
          ],
          [
            242.5,
            942.5
          ],
          [
            267.5,
            932.5
          ],
          [
            292.5,
            872.5
          ]
        ]
      }
    },
    {
      "regionId": "plateau_west_center_cliff_2",
      "label": "plateau_west_center cliff 2",
      "semanticClass": "cliff_edge",
      "rulesSemantics": "blocks_elevation_crossing_except_at_linked_ramps",
      "artEvidence": "measured rim minus reviewed ramp gaps",
      "reviewNote": "",
      "linkedRegionId": "plateau_west_center",
      "geometry": {
        "kind": "polyline",
        "path": [
          [
            342.5,
            742.5
          ],
          [
            337.5,
            737.5
          ],
          [
            332.5,
            737.5
          ],
          [
            312.5,
            747.5
          ],
          [
            307.5,
            742.5
          ],
          [
            302.5,
            737.5
          ],
          [
            307.5,
            722.5
          ],
          [
            342.5,
            692.5
          ],
          [
            322.5,
            687.5
          ],
          [
            302.5,
            702.5
          ],
          [
            297.5,
            697.5
          ],
          [
            292.5,
            692.5
          ],
          [
            302.5,
            662.5
          ],
          [
            282.5,
            642.5
          ],
          [
            272.5,
            687.5
          ],
          [
            252.5,
            672.5
          ],
          [
            252.5,
            652.5
          ],
          [
            237.5,
            657.5
          ],
          [
            237.5,
            677.5
          ],
          [
            282.5,
            702.5
          ],
          [
            282.5,
            717.5
          ],
          [
            307.5,
            757.5
          ]
        ]
      }
    },
    {
      "regionId": "river_center_pool_south",
      "label": "X-junction centre pool (south)",
      "semanticClass": "impassable_water",
      "rulesSemantics": "blocks_movement_and_placement",
      "artEvidence": "X-centre junction pool with two wooden bridges, crop orig(600-960,430-630); bridges carved as walkable holes",
      "reviewNote": "池体西/东缘即两座木桥的中心线——桥体在池外(可通行,无需孔洞);南缘内收至暗台北界外;中央浮冰为水饰(visual,不单独设区)。 | r8-11 marker-5 revision: south lobe of the split centre pool (see river_center_pool_north). | v4: shoreline moved at most 3 normalized units (~3 art px), within the contour tolerance, so the official 32 mm centre marker clears the conservative 0.25in Rules cells.",
      "linkedRegionId": null,
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              539,
              479
            ],
            [
              534,
              470
            ],
            [
              497,
              466
            ],
            [
              474,
              479
            ],
            [
              474,
              479
            ]
          ]
        ]
      }
    },
    {
      "regionId": "ramp_ne_south",
      "label": "NE plateau south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the southwest face, reviewed from the full view",
      "reviewNote": "",
      "linkedRegionId": "plateau_northeast",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            859.5,
            742.5
          ],
          [
            851.5,
            688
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
      "regionId": "ramp_nw_south",
      "label": "NW plateau south ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the south face",
      "reviewNote": "",
      "linkedRegionId": "plateau_northwest",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            131.5,
            747.5
          ],
          [
            136,
            692.5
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
      "regionId": "ramp_sc_north",
      "label": "south-centre plateau north ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the north face",
      "reviewNote": "",
      "linkedRegionId": "plateau_south_center",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            455.5,
            442.5
          ],
          [
            463.5,
            497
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
      "regionId": "ramp_ec_west",
      "label": "east-centre plateau west ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the west face",
      "reviewNote": "",
      "linkedRegionId": "plateau_east_center",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            851.5,
            548.5
          ],
          [
            800.5,
            527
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
      "regionId": "ramp_wc_east",
      "label": "west-centre plateau east ramp",
      "semanticClass": "ramp_access",
      "rulesSemantics": "ground_to_high_connector",
      "artEvidence": "rim gap on the east face",
      "reviewNote": "",
      "linkedRegionId": "plateau_west_center",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            334.5,
            820
          ],
          [
            381.5,
            848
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
    "authoredAt": "2026-09-27",
    "author": "project-d-map-repair",
    "method": "frozen_art_cell_mean_saturation_reviewed_water_v1",
    "runtimePixelInference": false,
    "contourToleranceNormalized": 8,
    "sourceTopologyAnchors": [],
    "ambiguities": [
      "The seven reviewed river components follow the Tau Cross X topology; the dry corridor at x435..565,y635..700 is paired with the SHA-pinned transparent Proving Grounds bridge overlay. The v3 centre-land repaint is excluded from saturation classification; the old north-pool polygon is removed because it overlaps the newly measured north river. The south-pool shoreline moves by at most 3 art pixels within contour tolerance for the official 32 mm marker disc under 0.25in Rules cells.",
      "Five dark-blue side/pit components are visual decoration or dry cavities, not river; this classification needs full-size visual acceptance before registration.",
      "200-grid contours have roughly 5 normalized-unit resolution. The original map art and official mission/deployment coordinates are unchanged."
    ]
  }
});

export default TAU_CROSS_SEMANTIC_GEOMETRY_V4;
