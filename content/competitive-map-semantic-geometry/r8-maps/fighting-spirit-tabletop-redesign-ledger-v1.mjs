// Ticket 24 / Slice 254-R8-8 — Fighting Spirit tabletop REDESIGN ledger.
// Records the edit actually applied to BOTH the art
// (fighting-spirit-display-v3.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Geometry identical to the verified r8-5
// proposal (fighting-spirit-tabletop-adjustments-v1.mjs). Any widening not
// listed here is forbidden.

export const FIGHTING_SPIRIT_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_fighting_spirit_1_4_v1",
  supersedes: "fighting-spirit-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "r8-5 proposal evidence (final-instrument re-verification 1c1ae2cf) + this generator's report",
  edits: {
  "geometry": "river_southwest_3 whole piece +90 norm (3.24in) east; plateau_southwest SE rim bulge (norm x 190-250, y 100-170) (-20,+40) norm",
  "art": {
    "assetV2": "fighting-spirit-display-v2.png",
    "assetV3": "fighting-spirit-display-v3.png",
    "sha256V3": "6bfdd62cfdcec7adbaac7fb9ecd62a9220eab09de9f158af0bdaa2174fd18c61",
    "textureTransfer": [
      {
        "regionId": "river_southwest_3",
        "op": "translateArtPiece",
        "pixelsMoved": 1608,
        "movePx": [
          138,
          0
        ]
      },
      {
        "regionId": "river_southwest_3",
        "pixelsNeeded": 1575,
        "pixelsFilled": 44,
        "speckled": 0,
        "components": [
          {
            "pixels": 1575,
            "filled": 44,
            "donorOffset": [
              -232,
              56
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 16.324,
            "donorTexture": 20
          }
        ]
      },
      {
        "regionId": "plateau_southwest",
        "pixelsNeeded": 992,
        "pixelsFilled": 984,
        "speckled": 48,
        "components": [
          {
            "pixels": 906,
            "filled": 899,
            "donorOffset": [
              240,
              -240
            ],
            "donorGroundShare": 0.995,
            "donorToneDistance": 2.65,
            "donorTexture": 21.713
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              232,
              -88
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.777,
            "donorTexture": 31
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -184,
              -208
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.563,
            "donorTexture": 27
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -136,
              88
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.777,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -196,
              12
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.425,
            "donorTexture": 29
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -228,
              -184
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.058,
            "donorTexture": 24
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              148,
              -236
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.758,
            "donorTexture": 39
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              80,
              -212
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.435,
            "donorTexture": 27
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -196,
              68
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.928,
            "donorTexture": 35
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -104,
              20
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.331,
            "donorTexture": 25
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              80,
              -216
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.435,
            "donorTexture": 27
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -180,
              64
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.928,
            "donorTexture": 35
          },
          {
            "pixels": 7,
            "filled": 7,
            "donorOffset": [
              -144,
              -52
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.298,
            "donorTexture": 31.5
          },
          {
            "pixels": 6,
            "filled": 6,
            "donorOffset": [
              -40,
              56
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.458,
            "donorTexture": 31
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -144,
              76
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.777,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -232,
              -12
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.185,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              44,
              -236
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.758,
            "donorTexture": 37
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              40,
              -236
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.758,
            "donorTexture": 37
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -172,
              -48
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.058,
            "donorTexture": 33
          },
          {
            "pixels": 14,
            "filled": 14,
            "donorOffset": [
              -192,
              -100
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.436,
            "donorTexture": 27.667
          },
          {
            "pixels": 28,
            "filled": 27,
            "donorOffset": [
              -88,
              -84
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.916,
            "donorTexture": 26.333
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -172,
              -64
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.058,
            "donorTexture": 33
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -16,
              -36
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.563,
            "donorTexture": 31
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              0,
              -24
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.758,
            "donorTexture": 43
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              28,
              -52
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.777,
            "donorTexture": 48
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              8,
              -48
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.425,
            "donorTexture": 66
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -208,
              -48
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.185,
            "donorTexture": 24
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -148,
              -84
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.058,
            "donorTexture": 33
          }
        ]
      }
    ]
  }
},
  trainingTruth: false,
});
export default FIGHTING_SPIRIT_TABLETOP_REDESIGN_LEDGER_V1;
