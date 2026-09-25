// Ticket 24 / Slice 254-R8-11 — Lost Temple marker-2 shoreline ledger.
// Records edits applied to BOTH the art (lost-temple-display-v4.png) and the
// rules geometry (v4 binding), user-authorized 2026-09-26. The official Hold
// Position marker coordinates and mission rules are untouched.

export const LOST_TEMPLE_MARKER_SHORELINE_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_marker_shoreline_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_lost_temple_v1",
  supersedes: "lost-temple-semantic-geometry-v3 (immutable history)",
  authorization: "user 2026-09-26: art may be edited to fair only in sync "
    + "with rules contours; no implicit marker migration; no mission rule edits",
  edits: {
  "southLake": {
    "cutA": [
      763,
      368
    ],
    "cutB": [
      818,
      328
    ],
    "detour": [
      [
        752,
        352
      ],
      [
        718,
        350
      ],
      [
        706,
        326
      ],
      [
        706,
        298
      ],
      [
        720,
        266
      ],
      [
        738,
        250
      ],
      [
        762,
        246
      ],
      [
        792,
        248
      ],
      [
        808,
        260
      ],
      [
        814,
        285
      ],
      [
        812,
        306
      ],
      [
        816,
        320
      ]
    ],
    "droppedHoleRings": 2,
    "marker2ClearanceNorm": 31.827
  },
  "northwestLakeUntouched": {
    "note": "marker 1 (point-symmetric mirror site) is already land, 30.5 norm units from the NW shore; the south-only revision improves point symmetry; NW lake deliberately untouched (minimal edit)",
    "mirrorSiteClearanceNorm": 30.517
  },
  "art": {
    "assetV3": "lost-temple-display-v3.png",
    "assetV4": "lost-temple-display-v4.png",
    "sha256V4": "b75cee3c6834f1c13fa39996f8b0eb82410e3659bf0649fee5c440113f19f865",
    "textureTransfer": [
      {
        "regionId": "south_lake_system",
        "pixelsNeeded": 9727,
        "pixelsFilled": 9569,
        "speckled": 425,
        "components": [
          {
            "pixels": 9611,
            "filled": 9483,
            "donorOffset": [
              -272,
              160
            ],
            "donorGroundShare": 0.988,
            "donorToneDistance": 5.007,
            "donorTexture": 18.298,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -232,
              -24
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 3.929,
            "donorTexture": 3,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -156,
              256
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.787,
            "donorTexture": 2,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -244,
              -64
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 6.386,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              256,
              -132
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.603,
            "donorTexture": 1,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -212,
              88
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.067,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -240,
              68
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 3.418,
            "donorTexture": 3,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -232,
              244
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.006,
            "donorTexture": 2,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -280,
              84
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.067,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              268,
              -48
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 2.116,
            "donorTexture": 2,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -156,
              92
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.069,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 5,
            "filled": 5,
            "donorOffset": [
              224,
              -32
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 7.03,
            "donorTexture": 2,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -228,
              220
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.055,
            "donorTexture": 2,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 8,
            "filled": 8,
            "donorOffset": [
              -232,
              -72
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.653,
            "donorTexture": 3,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -156,
              208
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.787,
            "donorTexture": 2,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -156,
              80
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.069,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -220,
              68
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.067,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -248,
              -264
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 6.437,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -256,
              48
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 3.418,
            "donorTexture": 3,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -144,
              76
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.069,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -76,
              -16
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.055,
            "donorTexture": 2,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 12,
            "filled": 12,
            "donorOffset": [
              176,
              -152
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.358,
            "donorTexture": 6.5,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -224,
              16
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.1,
            "donorTexture": 3,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              16,
              -248
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 6.551,
            "donorTexture": 1,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              56,
              -252
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.467,
            "donorTexture": 4.5,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -196,
              44
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.069,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -208,
              44
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.069,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -16,
              -44
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.055,
            "donorTexture": 2,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 11,
            "filled": 3,
            "donorOffset": [
              188,
              280
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 10.517,
            "donorTexture": 3,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -208,
              -136
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 3.191,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              192,
              280
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.613,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              148,
              280
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 3.93,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 10,
            "filled": 5,
            "donorOffset": [
              128,
              280
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 4.957,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              116,
              280
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.613,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -180,
              140
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.647,
            "donorTexture": 2,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              12,
              -164
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 7.363,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              32,
              -268
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 6.551,
            "donorTexture": 1,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              180,
              276
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.491,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 22,
            "filled": 5,
            "donorOffset": [
              136,
              276
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 5.057,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -280,
              -4
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 3.418,
            "donorTexture": 3,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              140,
              268
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 3.93,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -152,
              264
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 3.926,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              4,
              -184
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 7.363,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -172,
              -164
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 3.191,
            "donorTexture": 0,
            "donorHardEdgeShare": 0
          }
        ],
        "featherRadius": 14,
        "pixelsFeathered": 8990
      }
    ]
  },
  "markersUnchanged": [
    [
      222.222,
      666.667
    ],
    [
      777.778,
      333.333
    ],
    [
      666.667,
      666.667
    ],
    [
      333.333,
      333.333
    ],
    [
      500,
      500
    ]
  ]
},
  trainingTruth: false,
});
export default LOST_TEMPLE_MARKER_SHORELINE_LEDGER_V1;
