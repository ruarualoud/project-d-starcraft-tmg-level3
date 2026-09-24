// Ticket 24 / Slice 254-R8-4 — Ohana Layer A art partition
// (human-reviewed measured partitions; visual classes only).

export const OHANA_ART_PARTITION_V1 = Object.freeze({
  "schema": "starcraft_tmg_competitive_map_art_partition_v1",
  "version": "2.0.0",
  "seedId": "sc2_ohana_v1",
  "displayName": "Ohana",
  "gameEra": "starcraft_2",
  "art": {
    "assetPath": "/assets/client/battlefield/maps/starcraft-2/ohana-display-v1.png",
    "pixelSize": {
      "width": 1254,
      "height": 1254
    },
    "origin": "top_left",
    "generatedOriginal": true,
    "sha256": "3a498e5842b1b9415d81edd73631e0b46f9d9858fdcb478ee0cb2c860945144e"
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
  "partitions": [
    {
      "partitionId": "sea_southwest",
      "label": "sea southwest",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              157.5,
              147.5
            ],
            [
              192.5,
              87.5
            ],
            [
              212.5,
              102.5
            ],
            [
              217.5,
              102.5
            ],
            [
              222.5,
              97.5
            ],
            [
              207.5,
              67.5
            ],
            [
              207.5,
              62.5
            ],
            [
              207.5,
              57.5
            ],
            [
              227.5,
              47.5
            ],
            [
              222.5,
              32.5
            ],
            [
              227.5,
              27.5
            ],
            [
              232.5,
              27.5
            ],
            [
              237.5,
              32.5
            ],
            [
              237.5,
              37.5
            ],
            [
              262.5,
              42.5
            ],
            [
              297.5,
              12.5
            ],
            [
              297.5,
              7.5
            ],
            [
              297.5,
              2.5
            ],
            [
              2.5,
              7.5
            ],
            [
              2.5,
              112.5
            ],
            [
              52.5,
              72.5
            ],
            [
              52.5,
              52.5
            ],
            [
              57.5,
              47.5
            ],
            [
              62.5,
              42.5
            ],
            [
              147.5,
              17.5
            ],
            [
              162.5,
              82.5
            ],
            [
              137.5,
              127.5
            ],
            [
              157.5,
              147.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 0,
        "componentCells": 765,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_west",
      "label": "sea west",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              2.5,
              677.5
            ],
            [
              32.5,
              652.5
            ],
            [
              32.5,
              607.5
            ],
            [
              17.5,
              567.5
            ],
            [
              47.5,
              527.5
            ],
            [
              37.5,
              487.5
            ],
            [
              57.5,
              457.5
            ],
            [
              52.5,
              437.5
            ],
            [
              77.5,
              417.5
            ],
            [
              77.5,
              412.5
            ],
            [
              77.5,
              407.5
            ],
            [
              42.5,
              387.5
            ],
            [
              67.5,
              372.5
            ],
            [
              97.5,
              372.5
            ],
            [
              92.5,
              357.5
            ],
            [
              77.5,
              357.5
            ],
            [
              62.5,
              342.5
            ],
            [
              47.5,
              312.5
            ],
            [
              27.5,
              312.5
            ],
            [
              27.5,
              287.5
            ],
            [
              2.5,
              287.5
            ],
            [
              2.5,
              617.5
            ],
            [
              22.5,
              632.5
            ],
            [
              2.5,
              647.5
            ],
            [
              2.5,
              677.5
            ]
          ],
          [
            [
              32.5,
              422.5
            ],
            [
              37.5,
              422.5
            ],
            [
              42.5,
              422.5
            ],
            [
              42.5,
              402.5
            ],
            [
              27.5,
              407.5
            ],
            [
              32.5,
              422.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 1,
        "componentCells": 716,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_east",
      "label": "sea east",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              992.5,
              732.5
            ],
            [
              992.5,
              427.5
            ],
            [
              967.5,
              457.5
            ],
            [
              982.5,
              477.5
            ],
            [
              982.5,
              497.5
            ],
            [
              932.5,
              532.5
            ],
            [
              942.5,
              547.5
            ],
            [
              907.5,
              577.5
            ],
            [
              937.5,
              602.5
            ],
            [
              937.5,
              622.5
            ],
            [
              942.5,
              627.5
            ],
            [
              947.5,
              632.5
            ],
            [
              932.5,
              657.5
            ],
            [
              967.5,
              662.5
            ],
            [
              972.5,
              667.5
            ],
            [
              977.5,
              672.5
            ],
            [
              972.5,
              677.5
            ],
            [
              972.5,
              682.5
            ],
            [
              992.5,
              732.5
            ]
          ],
          [
            [
              952.5,
              597.5
            ],
            [
              972.5,
              582.5
            ],
            [
              967.5,
              577.5
            ],
            [
              962.5,
              572.5
            ],
            [
              937.5,
              582.5
            ],
            [
              952.5,
              597.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 2,
        "componentCells": 520,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_northeast",
      "label": "sea northeast",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              777.5,
              997.5
            ],
            [
              812.5,
              997.5
            ],
            [
              837.5,
              972.5
            ],
            [
              842.5,
              977.5
            ],
            [
              847.5,
              982.5
            ],
            [
              842.5,
              987.5
            ],
            [
              837.5,
              992.5
            ],
            [
              842.5,
              997.5
            ],
            [
              992.5,
              997.5
            ],
            [
              997.5,
              887.5
            ],
            [
              982.5,
              912.5
            ],
            [
              957.5,
              907.5
            ],
            [
              927.5,
              927.5
            ],
            [
              952.5,
              942.5
            ],
            [
              942.5,
              962.5
            ],
            [
              907.5,
              962.5
            ],
            [
              887.5,
              947.5
            ],
            [
              862.5,
              972.5
            ],
            [
              832.5,
              967.5
            ],
            [
              777.5,
              977.5
            ],
            [
              777.5,
              997.5
            ]
          ],
          [
            [
              967.5,
              957.5
            ],
            [
              972.5,
              957.5
            ],
            [
              977.5,
              952.5
            ],
            [
              977.5,
              947.5
            ],
            [
              972.5,
              942.5
            ],
            [
              967.5,
              942.5
            ],
            [
              962.5,
              947.5
            ],
            [
              962.5,
              952.5
            ],
            [
              967.5,
              957.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 3,
        "componentCells": 443,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_east_mid",
      "label": "sea east mid",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              992.5,
              397.5
            ],
            [
              997.5,
              207.5
            ],
            [
              957.5,
              242.5
            ],
            [
              982.5,
              297.5
            ],
            [
              962.5,
              367.5
            ],
            [
              992.5,
              397.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 4,
        "componentCells": 225,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_northwest",
      "label": "sea northwest",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              7.5,
              997.5
            ],
            [
              22.5,
              992.5
            ],
            [
              7.5,
              977.5
            ],
            [
              17.5,
              962.5
            ],
            [
              47.5,
              962.5
            ],
            [
              52.5,
              967.5
            ],
            [
              57.5,
              972.5
            ],
            [
              52.5,
              997.5
            ],
            [
              87.5,
              992.5
            ],
            [
              62.5,
              967.5
            ],
            [
              57.5,
              937.5
            ],
            [
              17.5,
              897.5
            ],
            [
              12.5,
              867.5
            ],
            [
              7.5,
              867.5
            ],
            [
              2.5,
              867.5
            ],
            [
              7.5,
              997.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 5,
        "componentCells": 215,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_east_south",
      "label": "sea east south",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              892.5,
              792.5
            ],
            [
              912.5,
              787.5
            ],
            [
              912.5,
              772.5
            ],
            [
              932.5,
              747.5
            ],
            [
              937.5,
              732.5
            ],
            [
              922.5,
              717.5
            ],
            [
              877.5,
              717.5
            ],
            [
              882.5,
              742.5
            ],
            [
              902.5,
              757.5
            ],
            [
              887.5,
              777.5
            ],
            [
              892.5,
              792.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 6,
        "componentCells": 131,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_west_mid",
      "label": "sea west mid",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              57.5,
              252.5
            ],
            [
              77.5,
              247.5
            ],
            [
              77.5,
              212.5
            ],
            [
              32.5,
              182.5
            ],
            [
              12.5,
              182.5
            ],
            [
              2.5,
              157.5
            ],
            [
              2.5,
              217.5
            ],
            [
              7.5,
              222.5
            ],
            [
              32.5,
              202.5
            ],
            [
              62.5,
              212.5
            ],
            [
              72.5,
              227.5
            ],
            [
              52.5,
              247.5
            ],
            [
              57.5,
              252.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 7,
        "componentCells": 117,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_southeast_corner",
      "label": "sea southeast corner",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              967.5,
              72.5
            ],
            [
              982.5,
              52.5
            ],
            [
              997.5,
              52.5
            ],
            [
              992.5,
              2.5
            ],
            [
              962.5,
              7.5
            ],
            [
              967.5,
              32.5
            ],
            [
              957.5,
              57.5
            ],
            [
              967.5,
              72.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 8,
        "componentCells": 98,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_north_mid",
      "label": "sea north mid",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              752.5,
              962.5
            ],
            [
              762.5,
              947.5
            ],
            [
              752.5,
              932.5
            ],
            [
              752.5,
              897.5
            ],
            [
              772.5,
              887.5
            ],
            [
              757.5,
              872.5
            ],
            [
              742.5,
              877.5
            ],
            [
              742.5,
              892.5
            ],
            [
              722.5,
              912.5
            ],
            [
              747.5,
              927.5
            ],
            [
              752.5,
              962.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 9,
        "componentCells": 76,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "sea_west_south",
      "label": "sea west south",
      "visualClass": "water_blue",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              7.5,
              787.5
            ],
            [
              32.5,
              732.5
            ],
            [
              7.5,
              707.5
            ],
            [
              7.5,
              787.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "h in [155,195] and s >= 0.2 and b > r+15 and g > r (turquoise sea incl. shallows)",
        "componentIndex": 10,
        "componentCells": 76,
        "gridHash": "994deaa5d67ecc71d1f6a224f562fbecfca3fe0261738db8fcb7fb1c3442567b",
        "epsilonUsed": 6
      },
      "reviewNote": " turquoise 海域=不可通行水域;挡移动不挡视线。"
    },
    {
      "partitionId": "bush_br_plateau",
      "label": "bush br plateau",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              789,
              192
            ],
            [
              810.5,
              178
            ],
            [
              834.5,
              193
            ],
            [
              840.5,
              187.5
            ],
            [
              853.5,
              146.5
            ],
            [
              883,
              125
            ],
            [
              871.5,
              98
            ],
            [
              846.5,
              123
            ],
            [
              823,
              106.5
            ],
            [
              786.5,
              146.5
            ],
            [
              781.5,
              146.5
            ],
            [
              776.5,
              146.5
            ],
            [
              787,
              164.5
            ],
            [
              789,
              192
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 0,
        "componentCells": 178,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_south_centre_west",
      "label": "bush south centre west",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              309.5,
              243
            ],
            [
              332,
              238.5
            ],
            [
              327,
              200
            ],
            [
              367.5,
              215.5
            ],
            [
              373,
              209.5
            ],
            [
              378,
              180.5
            ],
            [
              366.5,
              158
            ],
            [
              315,
              157
            ],
            [
              314.5,
              162.5
            ],
            [
              314,
              167.5
            ],
            [
              350,
              162
            ],
            [
              362.5,
              179.5
            ],
            [
              327,
              200
            ],
            [
              312,
              185
            ],
            [
              318,
              211.5
            ],
            [
              303,
              226.5
            ],
            [
              309.5,
              243
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 2,
        "componentCells": 114,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_tl_plateau",
      "label": "bush tl plateau",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              199.5,
              908
            ],
            [
              206,
              902.5
            ],
            [
              212.5,
              896
            ],
            [
              233,
              894.5
            ],
            [
              233,
              865.5
            ],
            [
              173,
              863.5
            ],
            [
              153,
              848.5
            ],
            [
              147.5,
              854.5
            ],
            [
              147,
              860
            ],
            [
              199.5,
              908
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 3,
        "componentCells": 93,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_north_centre_west",
      "label": "bush north centre west",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              349,
              777.5
            ],
            [
              378,
              773.5
            ],
            [
              408.5,
              743.5
            ],
            [
              408.5,
              737.5
            ],
            [
              408.5,
              731.5
            ],
            [
              385.5,
              722.5
            ],
            [
              366,
              701.5
            ],
            [
              360,
              702
            ],
            [
              354,
              707.5
            ],
            [
              349,
              777.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 4,
        "componentCells": 93,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_south_centre",
      "label": "bush south centre",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              500.5,
              233
            ],
            [
              519.5,
              233
            ],
            [
              537.5,
              189
            ],
            [
              552.5,
              179
            ],
            [
              489,
              177.5
            ],
            [
              481.5,
              201.5
            ],
            [
              497.5,
              216
            ],
            [
              500.5,
              233
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 5,
        "componentCells": 87,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_sw_lane",
      "label": "bush sw lane",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              260.5,
              333
            ],
            [
              278.5,
              319
            ],
            [
              265.5,
              287.5
            ],
            [
              227.5,
              299.5
            ],
            [
              226.5,
              306
            ],
            [
              226.5,
              312.5
            ],
            [
              260.5,
              333
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 7,
        "componentCells": 47,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_ne_lane",
      "label": "bush ne lane",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              650,
              863
            ],
            [
              673,
              860
            ],
            [
              673.5,
              841.5
            ],
            [
              635.5,
              827
            ],
            [
              612,
              835.5
            ],
            [
              616.5,
              854
            ],
            [
              633,
              838.5
            ],
            [
              650,
              863
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 8,
        "componentCells": 45,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_sw_lane_2",
      "label": "bush sw lane 2",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              358.5,
              388.5
            ],
            [
              378.5,
              373.5
            ],
            [
              376,
              343
            ],
            [
              337.5,
              359.5
            ],
            [
              336.5,
              366.5
            ],
            [
              336.5,
              374
            ],
            [
              358.5,
              388.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 9,
        "componentCells": 43,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_east_lane",
      "label": "bush east lane",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              709.5,
              732.5
            ],
            [
              742.5,
              721
            ],
            [
              748,
              695
            ],
            [
              741.5,
              688
            ],
            [
              735,
              682
            ],
            [
              728.5,
              681.5
            ],
            [
              722,
              681.5
            ],
            [
              721,
              718.5
            ],
            [
              702.5,
              720.5
            ],
            [
              703,
              726.5
            ],
            [
              709.5,
              732.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 10,
        "componentCells": 42,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_south_centre_2",
      "label": "bush south centre 2",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              402,
              363.5
            ],
            [
              423.5,
              336
            ],
            [
              408.5,
              316.5
            ],
            [
              388.5,
              323
            ],
            [
              402,
              363.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 11,
        "componentCells": 32,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_south_centre_3",
      "label": "bush south centre 3",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              472,
              329.5
            ],
            [
              518,
              329
            ],
            [
              523.5,
              322.5
            ],
            [
              528.5,
              316.5
            ],
            [
              491.5,
              306.5
            ],
            [
              471.5,
              316
            ],
            [
              466.5,
              322.5
            ],
            [
              472,
              329.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 13,
        "componentCells": 30,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_north_centre_2",
      "label": "bush north centre 2",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              351,
              818.5
            ],
            [
              359.5,
              818
            ],
            [
              368,
              810
            ],
            [
              359,
              786.5
            ],
            [
              351.5,
              786.5
            ],
            [
              343,
              793.5
            ],
            [
              351,
              818.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 23,
        "componentCells": 16,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d6 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_north_centre",
      "label": "bush north centre",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              450.5,
              861
            ],
            [
              506.5,
              822
            ],
            [
              500,
              794.5
            ],
            [
              467,
              793.5
            ],
            [
              473,
              813.5
            ],
            [
              458.5,
              827.5
            ],
            [
              465,
              819.5
            ],
            [
              473.5,
              818.5
            ],
            [
              479.5,
              841
            ],
            [
              455,
              845.5
            ],
            [
              450.5,
              861
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 6,
        "componentCells": 77,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d4 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_nw_lane",
      "label": "bush nw lane",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              209.5,
              745
            ],
            [
              246.5,
              732
            ],
            [
              210,
              724.5
            ],
            [
              209.5,
              745
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 16,
        "componentCells": 21,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d4 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_east_2",
      "label": "bush east 2",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              755,
              670.5
            ],
            [
              776,
              664
            ],
            [
              776.5,
              657
            ],
            [
              775.5,
              650
            ],
            [
              769.5,
              649
            ],
            [
              762,
              648.5
            ],
            [
              753.5,
              656.5
            ],
            [
              748.5,
              663.5
            ],
            [
              755,
              670.5
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 25,
        "componentCells": 14,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;d4 按离线复刻栅格化选定。"
    },
    {
      "partitionId": "bush_centre_west_sliver",
      "label": "bush centre west sliver",
      "visualClass": "foliage",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              335,
              600
            ],
            [
              343,
              600.5
            ],
            [
              352,
              594
            ],
            [
              351,
              560.5
            ],
            [
              343,
              554.5
            ],
            [
              336,
              549.5
            ],
            [
              335,
              600
            ]
          ]
        ]
      },
      "source": {
        "kind": "r8-4-measure",
        "predicateSpec": "s >= 0.45 and h in [65,105] and v <= 0.55 (dark jungle bushes)",
        "componentIndex": 14,
        "componentCells": 23,
        "gridHash": "d606cffca6c05fa4edba2643910d5ffbc53f6783eaec0d8412a577d3a1a035ec",
        "epsilonUsed": 6
      },
      "reviewNote": "深色丛林灌木=视线植被;细团 d8。"
    },
    {
      "partitionId": "plateau_tl",
      "label": "top-left walled plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              60,
              940
            ],
            [
              96,
              978
            ],
            [
              167,
              990
            ],
            [
              231,
              986
            ],
            [
              267,
              960
            ],
            [
              279,
              920
            ],
            [
              278,
              880
            ],
            [
              270,
              829
            ],
            [
              281,
              786
            ],
            [
              323,
              761
            ],
            [
              317,
              729
            ],
            [
              239,
              737
            ],
            [
              167,
              725
            ],
            [
              96,
              733
            ],
            [
              52,
              755
            ],
            [
              36,
              825
            ],
            [
              30,
              888
            ],
            [
              52,
              928
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "手绘沿挡土墙内缘,±16 容差。"
    },
    {
      "partitionId": "plateau_tr",
      "label": "top-right plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              558,
              976
            ],
            [
              638,
              994
            ],
            [
              700,
              978
            ],
            [
              710,
              928
            ],
            [
              713,
              878
            ],
            [
              738,
              860
            ],
            [
              780,
              856
            ],
            [
              806,
              862
            ],
            [
              810,
              880
            ],
            [
              790,
              890
            ],
            [
              765,
              872
            ],
            [
              740,
              864
            ],
            [
              710,
              858
            ],
            [
              682,
              858
            ],
            [
              634,
              845
            ],
            [
              596,
              866
            ],
            [
              568,
              906
            ],
            [
              549,
              952
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "手绘,南缘为天然岩崖;北缘绕海湾内凹。"
    },
    {
      "partitionId": "plateau_east_mid",
      "label": "east-mid walled plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              558,
              801
            ],
            [
              606,
              805
            ],
            [
              678,
              801
            ],
            [
              758,
              801
            ],
            [
              821,
              797
            ],
            [
              857,
              761
            ],
            [
              861,
              697
            ],
            [
              837,
              633
            ],
            [
              806,
              577
            ],
            [
              718,
              565
            ],
            [
              638,
              561
            ],
            [
              590,
              593
            ],
            [
              640,
              650
            ],
            [
              558,
              697
            ],
            [
              554,
              761
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "手绘;西缘在内凹石阶处回收。"
    },
    {
      "partitionId": "plateau_br",
      "label": "bottom-right walled plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              638,
              282
            ],
            [
              718,
              314
            ],
            [
              797,
              318
            ],
            [
              877,
              314
            ],
            [
              941,
              290
            ],
            [
              965,
              218
            ],
            [
              949,
              107
            ],
            [
              877,
              35
            ],
            [
              758,
              19
            ],
            [
              662,
              43
            ],
            [
              630,
              123
            ],
            [
              622,
              218
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "手绘沿墙内缘。"
    },
    {
      "partitionId": "plateau_bc",
      "label": "bottom-centre plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              287,
              178
            ],
            [
              359,
              198
            ],
            [
              446,
              198
            ],
            [
              510,
              190
            ],
            [
              554,
              131
            ],
            [
              558,
              75
            ],
            [
              526,
              27
            ],
            [
              438,
              11
            ],
            [
              343,
              11
            ],
            [
              279,
              59
            ],
            [
              271,
              123
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "手绘沿墙/岩缘。"
    },
    {
      "partitionId": "plateau_west_mid",
      "label": "west-mid grass plateau",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              104,
              458
            ],
            [
              191,
              467
            ],
            [
              263,
              472
            ],
            [
              319,
              466
            ],
            [
              351,
              426
            ],
            [
              355,
              298
            ],
            [
              335,
              242
            ],
            [
              279,
              211
            ],
            [
              199,
              203
            ],
            [
              128,
              215
            ],
            [
              102,
              262
            ],
            [
              102,
              340
            ],
            [
              102,
              410
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "手绘沿墙内缘。"
    },
    {
      "partitionId": "plateau_west_paved",
      "label": "west paved platform",
      "visualClass": "high_ground_top",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              44,
              737
            ],
            [
              96,
              761
            ],
            [
              167,
              767
            ],
            [
              223,
              753
            ],
            [
              235,
              705
            ],
            [
              223,
              641
            ],
            [
              231,
              585
            ],
            [
              215,
              529
            ],
            [
              159,
              521
            ],
            [
              104,
              529
            ],
            [
              56,
              569
            ],
            [
              36,
              641
            ],
            [
              32,
              697
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "手绘;铺砖平台。"
    },
    {
      "partitionId": "grove_centre",
      "label": "centre walled jungle grove",
      "visualClass": "structure_grey",
      "geometry": {
        "kind": "polygon",
        "rings": [
          [
            [
              446,
              625
            ],
            [
              518,
              633
            ],
            [
              574,
              601
            ],
            [
              590,
              545
            ],
            [
              582,
              474
            ],
            [
              542,
              418
            ],
            [
              470,
              406
            ],
            [
              430,
              442
            ],
            [
              418,
              521
            ],
            [
              427,
              593
            ]
          ]
        ]
      },
      "source": {
        "kind": "hand-authored",
        "note": "hand-fitted against full-resolution crops"
      },
      "reviewNote": "封闭密林石苑=结构(无门不可入)。"
    },
    {
      "partitionId": "ramp_ptl_east",
      "label": "TL plateau east gate ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            315,
            885
          ],
          [
            265,
            888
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
      "partitionId": "ramp_ptr_west",
      "label": "TR plateau west ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            560,
            920
          ],
          [
            605,
            935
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
      "label": "east-mid plateau west stair ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            605,
            655
          ],
          [
            695,
            665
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
      "partitionId": "ramp_pbr_north",
      "label": "BR plateau north gate ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            781,
            310
          ],
          [
            781,
            265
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
      "partitionId": "ramp_pbr_northwest",
      "label": "BR plateau NW walled ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            660,
            195
          ],
          [
            700,
            160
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
      "partitionId": "ramp_pbc_northeast",
      "label": "BC plateau NE gate ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            530,
            175
          ],
          [
            510,
            150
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
      "partitionId": "ramp_pwm_northeast",
      "label": "west-mid plateau NE ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            330,
            475
          ],
          [
            300,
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
      "partitionId": "ramp_pwm_east",
      "label": "west-mid plateau east gate ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            360,
            350
          ],
          [
            330,
            340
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
      "partitionId": "ramp_pwp_southeast",
      "label": "west paved platform SE gate ramp",
      "visualClass": "ramp_opening",
      "geometry": {
        "kind": "connector",
        "path": [
          [
            240,
            515
          ],
          [
            205,
            535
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
      "台顶与地面草土同色不可分:两次测量尝试(墙体纹理、顶面颜色)均失败后,7 座平台全部沿挡土墙/岩崖内缘手绘,容差 ±16 norm。",
      "海域中的礁石小岛未被水谓词覆盖,成为空域包围的未标小块,不可达,记录在案。",
      "中心石苑墙体闭合无门,按结构建模;若官方裁定为可进入绿地,需补坡道并改类。",
      "台面蓝色光环标记为装饰,不设区域。",
      "棕榈树/小灌木散布极广,grass_sight 仅收录达到一定体量的灌木团(comp #12/#15/#17-#19/#22/#24/#26-#28 覆盖率超界排除,#1 石苑内灌木由结构语义覆盖);海岸礁石测量件全部位于水缘装饰位,未设结构区,记录在案。"
    ]
  },
  "rulesSemanticsLayer": "separate: see the paired semantic-geometry binding",
  "trainingTruth": false,
  "artPartitionHash": "0d05312bc6e6317818eb82635076ed481b5a73ab8922880fe8419ecb58f1e42b"
});
