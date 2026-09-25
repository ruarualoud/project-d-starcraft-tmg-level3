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
    "sha256V4": "fd2ee2b513cf3b2be8c07d330281c7da52c68113c4742471f9a8a7ce94d42d40",
    "textureTransfer": [
      {
        "regionId": "south_lake_system",
        "pixelsNeeded": 9727,
        "pixelsFilled": 9470,
        "speckled": 424,
        "components": [
          {
            "pixels": 9611,
            "filled": 9359,
            "donorOffset": [
              -96,
              -276
            ],
            "donorGroundShare": 0.976,
            "donorToneDistance": 3.236,
            "donorTexture": 23.495
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -32,
              -236
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.302,
            "donorTexture": 27
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -268,
              -260
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.577,
            "donorTexture": 159
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -256,
              -204
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.98,
            "donorTexture": 36
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -100,
              276
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.64,
            "donorTexture": 34
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -108,
              276
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.992,
            "donorTexture": 33
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              72,
              -32
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.577,
            "donorTexture": 35
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              152,
              -80
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.681,
            "donorTexture": 50
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -68,
              -4
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.992,
            "donorTexture": 55
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              16,
              -64
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.647,
            "donorTexture": 41
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              140,
              -4
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.681,
            "donorTexture": 34
          },
          {
            "pixels": 5,
            "filled": 5,
            "donorOffset": [
              68,
              -8
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.992,
            "donorTexture": 59
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -172,
              -184
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 2,
            "donorTexture": 33
          },
          {
            "pixels": 8,
            "filled": 8,
            "donorOffset": [
              164,
              -108
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.562,
            "donorTexture": 30.5
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              0,
              -48
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.577,
            "donorTexture": 35
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              140,
              -16
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.681,
            "donorTexture": 34
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              60,
              -16
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.992,
            "donorTexture": 59
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              56,
              -52
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.302,
            "donorTexture": 27
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              56,
              -52
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.577,
            "donorTexture": 35
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              152,
              -20
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.681,
            "donorTexture": 34
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -248,
              -200
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 2,
            "donorTexture": 33
          },
          {
            "pixels": 12,
            "filled": 12,
            "donorOffset": [
              140,
              -88
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.681,
            "donorTexture": 39.333
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              188,
              -272
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.681,
            "donorTexture": 28
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              88,
              -116
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.463,
            "donorTexture": 49
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              128,
              -120
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.463,
            "donorTexture": 49
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              252,
              -132
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.681,
            "donorTexture": 50
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              240,
              -132
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.681,
            "donorTexture": 50
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -188,
              -228
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 2,
            "donorTexture": 33
          },
          {
            "pixels": 11,
            "filled": 11,
            "donorOffset": [
              -136,
              168
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.306,
            "donorTexture": 26.667
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -224,
              272
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.463,
            "donorTexture": 25
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -212,
              -232
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 2,
            "donorTexture": 33
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              64,
              -116
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 2.123,
            "donorTexture": 41
          },
          {
            "pixels": 10,
            "filled": 10,
            "donorOffset": [
              -180,
              172
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.461,
            "donorTexture": 37.5
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -116,
              -48
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 2,
            "donorTexture": 33
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -92,
              232
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.41,
            "donorTexture": 30
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              212,
              -168
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.1,
            "donorTexture": 47
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              104,
              -136
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.463,
            "donorTexture": 49
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              236,
              -256
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.1,
            "donorTexture": 46
          },
          {
            "pixels": 22,
            "filled": 17,
            "donorOffset": [
              -188,
              268
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.428,
            "donorTexture": 33.2
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              32,
              -104
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.577,
            "donorTexture": 35
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              56,
              -128
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 2.123,
            "donorTexture": 41
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              260,
              -156
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.681,
            "donorTexture": 50
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              204,
              -188
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.1,
            "donorTexture": 47
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              36,
              -28
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.463,
            "donorTexture": 66
          }
        ]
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
