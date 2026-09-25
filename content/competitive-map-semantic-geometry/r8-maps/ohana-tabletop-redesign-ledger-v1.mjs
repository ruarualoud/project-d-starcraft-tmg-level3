// Ticket 24 / Slice 254-R8-8 — Ohana tabletop REDESIGN ledger.
// Records the edit actually applied to BOTH the art
// (ohana-display-v2.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Geometry identical to the verified r8-5 v2
// proposal (ohana-tabletop-adjustments-v1.mjs). Any widening not listed
// here is forbidden.

export const OHANA_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc2_ohana_v1",
  supersedes: "ohana-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "r8-5 v2 proposal evidence (609701e7) + r8-7 advisory evaluation (c1131e54) + this generator's report",
  edits: {
  "geometry": "plateau_br west rim (norm x 615-655, y 100-240) +25 norm; plateau_br southwest rim (norm x 615-700, y 19-99) +27 norm; plateau_west_mid east rim (norm x 330-360, y 380-475) -30 norm",
  "art": {
    "assetV1": "ohana-display-v1.png",
    "assetV2": "ohana-display-v2.png",
    "sha256V2": "b1a2c98c799ebae2cc99e17fb4659bff1b4d129e7edd2dd47435b68d73677573",
    "textureTransfer": [
      {
        "regionId": "plateau_br",
        "pixelsNeeded": 4907,
        "pixelsFilled": 4506,
        "speckled": 143,
        "components": [
          {
            "pixels": 2849,
            "filled": 2530,
            "donorOffset": [
              104,
              0
            ],
            "donorGroundShare": 0.889,
            "donorToneDistance": 2.139,
            "donorTexture": 27.517
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -196,
              96
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 27
          },
          {
            "pixels": 6,
            "filled": 6,
            "donorOffset": [
              -100,
              112
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.215,
            "donorTexture": 29
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              216,
              -164
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.312,
            "donorTexture": 28
          },
          {
            "pixels": 9,
            "filled": 9,
            "donorOffset": [
              -4,
              108
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.399,
            "donorTexture": 43.5
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -204,
              64
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.482,
            "donorTexture": 32
          },
          {
            "pixels": 4,
            "filled": 2,
            "donorOffset": [
              236,
              -120
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 41
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              200,
              184
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.335,
            "donorTexture": 44
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -24,
              56
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.744,
            "donorTexture": 37
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              212,
              172
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.335,
            "donorTexture": 44
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -4,
              -60
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.231,
            "donorTexture": 36
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -40,
              36
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.744,
            "donorTexture": 37
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              0,
              -60
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              8,
              -68
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.231,
            "donorTexture": 36
          },
          {
            "pixels": 3,
            "filled": 2,
            "donorOffset": [
              236,
              -172
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 41
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -16,
              -40
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.744,
            "donorTexture": 26
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              236,
              -176
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 41
          },
          {
            "pixels": 5,
            "filled": 5,
            "donorOffset": [
              -4,
              -84
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 44,
            "filled": 44,
            "donorOffset": [
              236,
              -68
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.996,
            "donorTexture": 26.889
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              140,
              -120
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.641,
            "donorTexture": 33
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              152,
              -124
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.641,
            "donorTexture": 33
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              24,
              28
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.045,
            "donorTexture": 37
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -216,
              -100
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 46
          },
          {
            "pixels": 5,
            "filled": 5,
            "donorOffset": [
              -16,
              -92
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.948,
            "donorTexture": 47
          },
          {
            "pixels": 8,
            "filled": 8,
            "donorOffset": [
              -216,
              -100
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.051,
            "donorTexture": 24.5
          },
          {
            "pixels": 5,
            "filled": 3,
            "donorOffset": [
              228,
              -192
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 41
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              144,
              -116
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.888,
            "donorTexture": 26
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              140,
              -116
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.888,
            "donorTexture": 26
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -16,
              -100
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -20,
              -100
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -20,
              -84
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.312,
            "donorTexture": 56
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -4,
              -88
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.312,
            "donorTexture": 56
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              4,
              -112
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.231,
            "donorTexture": 36
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -32,
              -112
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -208,
              -212
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 29
          },
          {
            "pixels": 7,
            "filled": 7,
            "donorOffset": [
              12,
              -60
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.44,
            "donorTexture": 29.5
          },
          {
            "pixels": 56,
            "filled": 53,
            "donorOffset": [
              -4,
              24
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.077,
            "donorTexture": 26.417
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              52,
              72
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.312,
            "donorTexture": 39
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -216,
              -120
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 46
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              184,
              -240
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.317,
            "donorTexture": 43
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -16,
              -100
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.312,
            "donorTexture": 56
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              144,
              -148
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.641,
            "donorTexture": 33
          },
          {
            "pixels": 5,
            "filled": 2,
            "donorOffset": [
              208,
              -212
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 41
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              -16,
              -92
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.335,
            "donorTexture": 36
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              -20,
              -92
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.335,
            "donorTexture": 36
          },
          {
            "pixels": 20,
            "filled": 20,
            "donorOffset": [
              -20,
              -104
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.085,
            "donorTexture": 30.5
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -88,
              -172
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.557,
            "donorTexture": 32
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -208,
              -224
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 29
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -20,
              -88
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.744,
            "donorTexture": 26
          },
          {
            "pixels": 8,
            "filled": 8,
            "donorOffset": [
              -228,
              -128
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.686,
            "donorTexture": 64.5
          },
          {
            "pixels": 11,
            "filled": 11,
            "donorOffset": [
              240,
              -116
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.8,
            "donorTexture": 26
          },
          {
            "pixels": 50,
            "filled": 42,
            "donorOffset": [
              -36,
              -120
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.755,
            "donorTexture": 45.4
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -20,
              -92
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.744,
            "donorTexture": 26
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              216,
              -224
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 41
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -228,
              -136
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 46
          },
          {
            "pixels": 19,
            "filled": 19,
            "donorOffset": [
              -48,
              -36
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.295,
            "donorTexture": 25
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              216,
              -228
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 41
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -40,
              -96
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.744,
            "donorTexture": 26
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -16,
              -132
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.948,
            "donorTexture": 47
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              0,
              -108
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.335,
            "donorTexture": 36
          },
          {
            "pixels": 6,
            "filled": 6,
            "donorOffset": [
              -20,
              -144
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.641,
            "donorTexture": 36.5
          },
          {
            "pixels": 19,
            "filled": 18,
            "donorOffset": [
              -88,
              44
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.178,
            "donorTexture": 34
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              124,
              -156
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.888,
            "donorTexture": 26
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -28,
              -116
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.482,
            "donorTexture": 34
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -32,
              -136
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.948,
            "donorTexture": 47
          },
          {
            "pixels": 27,
            "filled": 27,
            "donorOffset": [
              80,
              -84
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.338,
            "donorTexture": 27
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -20,
              -144
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -28,
              -144
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -96,
              -192
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.557,
            "donorTexture": 32
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -32,
              -48
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 31
          },
          {
            "pixels": 5,
            "filled": 5,
            "donorOffset": [
              -16,
              -108
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.744,
            "donorTexture": 26
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -24,
              -108
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.744,
            "donorTexture": 26
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -24,
              -8
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.948,
            "donorTexture": 37
          },
          {
            "pixels": 713,
            "filled": 685,
            "donorOffset": [
              -36,
              -60
            ],
            "donorGroundShare": 0.979,
            "donorToneDistance": 1.569,
            "donorTexture": 26.95
          },
          {
            "pixels": 19,
            "filled": 19,
            "donorOffset": [
              -12,
              -24
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.439,
            "donorTexture": 26
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -228,
              -156
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 46
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -16,
              -60
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.045,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              132,
              -172
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.888,
            "donorTexture": 26
          },
          {
            "pixels": 12,
            "filled": 12,
            "donorOffset": [
              72,
              -140
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.449,
            "donorTexture": 29.667
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -12,
              -132
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.335,
            "donorTexture": 36
          },
          {
            "pixels": 10,
            "filled": 8,
            "donorOffset": [
              228,
              -160
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.412,
            "donorTexture": 27
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -16,
              -168
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.231,
            "donorTexture": 36
          },
          {
            "pixels": 45,
            "filled": 44,
            "donorOffset": [
              -72,
              -96
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.158,
            "donorTexture": 28.778
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -32,
              -168
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -32,
              -72
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 31
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -8,
              -32
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.948,
            "donorTexture": 37
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              116,
              -200
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.641,
            "donorTexture": 33
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              -236,
              -176
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 46
          },
          {
            "pixels": 33,
            "filled": 32,
            "donorOffset": [
              -240,
              -160
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.361,
            "donorTexture": 36.143
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              116,
              -200
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.888,
            "donorTexture": 26
          },
          {
            "pixels": 9,
            "filled": 8,
            "donorOffset": [
              236,
              -96
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.167,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -36,
              -192
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 32,
            "filled": 31,
            "donorOffset": [
              -40,
              -72
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.902,
            "donorTexture": 28.714
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -32,
              -196
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.637,
            "donorTexture": 24
          },
          {
            "pixels": 5,
            "filled": 5,
            "donorOffset": [
              96,
              -224
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.888,
            "donorTexture": 26
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -60,
              -180
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.335,
            "donorTexture": 36
          },
          {
            "pixels": 16,
            "filled": 16,
            "donorOffset": [
              -44,
              -112
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.032,
            "donorTexture": 47.75
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -56,
              -188
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.482,
            "donorTexture": 34
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -52,
              -116
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 31
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -56,
              -116
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.642,
            "donorTexture": 31
          },
          {
            "pixels": 680,
            "filled": 655,
            "donorOffset": [
              -104,
              -112
            ],
            "donorGroundShare": 0.978,
            "donorToneDistance": 0.78,
            "donorTexture": 22.88
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -48,
              -184
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.335,
            "donorTexture": 36
          },
          {
            "pixels": 8,
            "filled": 8,
            "donorOffset": [
              -228,
              -232
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.773,
            "donorTexture": 25.5
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              228,
              -176
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 26
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              -32,
              -188
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.335,
            "donorTexture": 36
          },
          {
            "pixels": 14,
            "filled": 11,
            "donorOffset": [
              52,
              28
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.355,
            "donorTexture": 30.333
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -28,
              -80
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.948,
            "donorTexture": 37
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              36,
              -32
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.312,
            "donorTexture": 39
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -40,
              -196
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.482,
            "donorTexture": 34
          },
          {
            "pixels": 5,
            "filled": 5,
            "donorOffset": [
              -12,
              -96
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.557,
            "donorTexture": 44
          },
          {
            "pixels": 13,
            "filled": 13,
            "donorOffset": [
              240,
              -212
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.049,
            "donorTexture": 25
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              236,
              -184
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 26
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -48,
              -200
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.482,
            "donorTexture": 34
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -24,
              -136
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.641,
            "donorTexture": 30
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -60,
              -148
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.641,
            "donorTexture": 30
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              212,
              -200
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 26
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              132,
              -220
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.941,
            "donorTexture": 26
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -144,
              -164
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.948,
            "donorTexture": 57
          }
        ]
      },
      {
        "regionId": "plateau_west_mid",
        "pixelsNeeded": 2915,
        "pixelsFilled": 2823,
        "speckled": 88,
        "components": [
          {
            "pixels": 18,
            "filled": 18,
            "donorOffset": [
              52,
              208
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.52,
            "donorTexture": 27
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              140,
              -48
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.582,
            "donorTexture": 26
          },
          {
            "pixels": 5,
            "filled": 5,
            "donorOffset": [
              -24,
              -212
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.367,
            "donorTexture": 46
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              0,
              -24
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.77,
            "donorTexture": 60
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -184,
              -120
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.598,
            "donorTexture": 38
          },
          {
            "pixels": 2853,
            "filled": 2761,
            "donorOffset": [
              92,
              -188
            ],
            "donorGroundShare": 0.974,
            "donorToneDistance": 1.958,
            "donorTexture": 25.408
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -176,
              44
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.582,
            "donorTexture": 30
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -180,
              44
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.582,
            "donorTexture": 30
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              104,
              0
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.899,
            "donorTexture": 24
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -172,
              40
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.582,
            "donorTexture": 30
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              -180,
              40
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.582,
            "donorTexture": 30
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -64,
              -212
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.788,
            "donorTexture": 24
          },
          {
            "pixels": 18,
            "filled": 18,
            "donorOffset": [
              96,
              -28
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.202,
            "donorTexture": 29
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              120,
              -240
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.457,
            "donorTexture": 47
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -68,
              -64
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.887,
            "donorTexture": 40
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -28,
              -184
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.367,
            "donorTexture": 78
          }
        ]
      }
    ]
  }
},
  trainingTruth: false,
});
export default OHANA_TABLETOP_REDESIGN_LEDGER_V1;
