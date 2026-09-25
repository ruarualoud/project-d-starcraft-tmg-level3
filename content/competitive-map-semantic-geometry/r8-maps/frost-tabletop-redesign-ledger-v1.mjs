// Ticket 24 / Slice 254-R8-7 — Frost LE tabletop REDESIGN ledger.
// Records the quadrant-level operations actually applied to BOTH the art
// (frost-display-v2.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Any widening not listed here is forbidden.

export const FROST_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc2_frost_le_v1",
  supersedes: "frost-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "build/ticket-24-slice-254r8-7-redesign-diagnosis-v1/diagnosis.json",
  mechanismNote: "a generic iterative edge-trim loop was tried first and "
    + "reverted: windowed point moves drove the thin spiky masses past the "
    + "adapter cell-coverage contract [0.6, 1.75]. These explicit spur "
    + "deletions / vertex pulls remove over-covered thin area instead.",
  converged: true,
  operations: [
  {
    "regionId": "mass_west_edge",
    "op": "deleteVertices",
    "vertices": [
      [
        7.74,
        10.17
      ],
      [
        8.1,
        9.99
      ],
      [
        8.1,
        9.27
      ],
      [
        7.38,
        9.99
      ]
    ],
    "reason": "N 出口(choke (8.25,8.5)/(9.334,7.133),实测 1.0-1.12in):删除伸向出口的东支尖刺,出口对 mass_west_centre_2 方向的走廊开到 ≥3.2in。",
    "matched": [
      [
        7.74,
        10.17
      ],
      [
        8.1,
        9.99
      ],
      [
        8.1,
        9.27
      ],
      [
        7.38,
        9.99
      ]
    ]
  },
  {
    "regionId": "mass_west_edge",
    "op": "deleteVertices",
    "vertices": [
      [
        3.78,
        6.93
      ]
    ],
    "reason": "choke (4.062,6.875) 实测 1.0in:删除伸向口袋的东支尖刺,凹口并入口袋。",
    "matched": [
      [
        3.78,
        6.93
      ]
    ]
  },
  {
    "regionId": "mass_west_centre_2",
    "op": "deleteVertices",
    "vertices": [
      [
        10.26,
        7.83
      ],
      [
        12.78,
        9.27
      ]
    ],
    "reason": "N 出口:删除下支南端尖与折返点(choke (9.334,7.133) 的北缘约束)。",
    "matched": [
      [
        10.26,
        7.83
      ],
      [
        12.78,
        9.27
      ]
    ]
  },
  {
    "regionId": "mass_west_centre_2",
    "op": "moveVertex",
    "from": [
      9.18,
      8.73
    ],
    "to": [
      10.62,
      9.36
    ],
    "reason": "N 出口:下支西端点东北移 1.55in,与 mass_west_edge 新东缘间距 ~3.3in(含栅格余量)。"
  },
  {
    "regionId": "mass_northwest",
    "op": "deleteVertices",
    "vertices": [
      [
        16.38,
        8.01
      ],
      [
        16.74,
        8.01
      ],
      [
        17.1,
        8.01
      ]
    ],
    "reason": "E 出口(choke (12.736,7.529)/(15.632,7.289),实测 1.0in):删除西北臂尖,北缘直接到臂根 (17.46,7.29),对 mass_west_centre_2 下支走廊 ~3.9in。",
    "matched": [
      [
        17.1,
        8.01
      ],
      [
        16.74,
        8.01
      ],
      [
        16.38,
        8.01
      ]
    ]
  },
  {
    "regionId": "mass_northwest",
    "op": "moveVertex",
    "from": [
      18.54,
      2.61
    ],
    "to": [
      18.54,
      3.6
    ],
    "reason": "SE 底部出口:残余南凸角上抬 1in(先于臂删除,避免中间态自交),底部走廊最低点 ≥3.3in。"
  },
  {
    "regionId": "mass_northwest",
    "op": "deleteVertices",
    "vertices": [
      [
        16.38,
        2.25
      ],
      [
        16.38,
        3.33
      ],
      [
        15.3,
        4.05
      ],
      [
        15.3,
        4.59
      ],
      [
        18.18,
        1.89
      ],
      [
        19.62,
        0.81
      ],
      [
        19.62,
        0.99
      ],
      [
        19.98,
        1.17
      ],
      [
        17.1,
        4.77
      ],
      [
        17.46,
        4.23
      ],
      [
        19.62,
        4.23
      ]
    ],
    "reason": "SE 底部出口(choke (15.947,1.632)/(14.285,3.643)/(15.05,5.35),实测 1.0-1.5in):删除南臂+西南臂及其回折段,新南缘 (21.42,4.77)-(18.54,3.33)-(18.54,3.6)-(20.7,4.59),底部走廊 ≥3.3in。",
    "matched": [
      [
        19.62,
        4.23
      ],
      [
        19.98,
        1.17
      ],
      [
        19.62,
        0.99
      ],
      [
        19.62,
        0.81
      ],
      [
        18.18,
        1.89
      ],
      [
        16.38,
        2.25
      ],
      [
        16.38,
        3.33
      ],
      [
        15.3,
        4.05
      ],
      [
        15.3,
        4.59
      ],
      [
        17.1,
        4.77
      ],
      [
        17.46,
        4.23
      ]
    ]
  }
],
  art: {
  "assetV1": "frost-display-v1.png",
  "assetV2": "frost-display-v2.png",
  "sha256V2": "7c6e449cef4a9411fd5e4cdcf057e7301755c91489abe4a422396e7bf5c8f3be",
  "textureTransfer": [
    {
      "regionId": "mass_northwest",
      "pixelsNeeded": 5330,
      "pixelsFilled": 5051,
      "speckled": 242,
      "components": [
        {
          "pixels": 736,
          "filled": 730,
          "donorOffset": [
            148,
            96
          ],
          "donorSnowShare": 1,
          "donorToneDistance": 3.538,
          "donorTexture": 21.73
        },
        {
          "pixels": 2,
          "filled": 2,
          "donorOffset": [
            152,
            -180
          ],
          "donorSnowShare": 1,
          "donorToneDistance": 1.968,
          "donorTexture": 39
        },
        {
          "pixels": 4592,
          "filled": 4319,
          "donorOffset": [
            -4,
            -228
          ],
          "donorSnowShare": 0.949,
          "donorToneDistance": 2.438,
          "donorTexture": 19.65
        }
      ]
    },
    {
      "regionId": "mass_west_edge",
      "pixelsNeeded": 511,
      "pixelsFilled": 488,
      "speckled": 23,
      "components": [
        {
          "pixels": 404,
          "filled": 393,
          "donorOffset": [
            -44,
            24
          ],
          "donorSnowShare": 0.988,
          "donorToneDistance": 5.152,
          "donorTexture": 23.038
        },
        {
          "pixels": 1,
          "filled": 1,
          "donorOffset": [
            160,
            124
          ],
          "donorSnowShare": 1,
          "donorToneDistance": 0.492,
          "donorTexture": 37
        },
        {
          "pixels": 105,
          "filled": 93,
          "donorOffset": [
            20,
            -132
          ],
          "donorSnowShare": 1,
          "donorToneDistance": 3.837,
          "donorTexture": 27.095
        },
        {
          "pixels": 1,
          "filled": 1,
          "donorOffset": [
            196,
            -8
          ],
          "donorSnowShare": 1,
          "donorToneDistance": 2.955,
          "donorTexture": 48
        }
      ]
    },
    {
      "regionId": "mass_west_centre_2",
      "pixelsNeeded": 1553,
      "pixelsFilled": 1545,
      "speckled": 70,
      "components": [
        {
          "pixels": 1519,
          "filled": 1512,
          "donorOffset": [
            68,
            8
          ],
          "donorSnowShare": 0.997,
          "donorToneDistance": 5.779,
          "donorTexture": 18.508
        },
        {
          "pixels": 32,
          "filled": 31,
          "donorOffset": [
            8,
            -212
          ],
          "donorSnowShare": 1,
          "donorToneDistance": 2.472,
          "donorTexture": 24.286
        },
        {
          "pixels": 1,
          "filled": 1,
          "donorOffset": [
            24,
            -216
          ],
          "donorSnowShare": 1,
          "donorToneDistance": 0.997,
          "donorTexture": 53
        },
        {
          "pixels": 1,
          "filled": 1,
          "donorOffset": [
            100,
            -220
          ],
          "donorSnowShare": 1,
          "donorToneDistance": 0.997,
          "donorTexture": 53
        }
      ]
    }
  ]
},
  trainingTruth: false,
});
export default FROST_TABLETOP_REDESIGN_LEDGER_V1;
