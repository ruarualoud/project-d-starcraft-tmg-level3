// Ticket 24 / Slice 254-R8-8 — Destination tabletop REDESIGN ledger.
// Records the edit actually applied to BOTH the art
// (destination-display-v3.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Geometry identical to the verified r8-5
// proposal (destination-tabletop-adjustments-v1.mjs). Any widening not
// listed here is forbidden.

export const DESTINATION_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_destination_1_1_v1",
  supersedes: "destination-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "r8-5 proposal evidence (final-instrument re-verification 22b8bdd5) + this generator's report",
  edits: {
  "geometry": "channel A paired rims: chasm_north_center_edge east rim (norm x 570-620, y 840-890) -12 norm; chasm_center_east west rim (norm x 685-745, y 815-890) +12 norm; channel ~2.9in -> ~3.7in",
  "art": {
    "assetV2": "destination-display-v2.png",
    "assetV3": "destination-display-v3.png",
    "sha256V3": "11db83308b6d53242965952ee928cfe5c418035c8eb38b4ab7e21c8e47bd39fd",
    "textureTransfer": [
      {
        "regionId": "chasm_north_center_edge",
        "pixelsNeeded": 864,
        "pixelsFilled": 371,
        "speckled": 0,
        "components": [
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              144,
              -100
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.165,
            "donorTexture": 28
          },
          {
            "pixels": 494,
            "filled": 30,
            "donorOffset": [
              236,
              -180
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 9.105,
            "donorTexture": 37
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              148,
              104
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.61,
            "donorTexture": 33
          },
          {
            "pixels": 301,
            "filled": 279,
            "donorOffset": [
              -44,
              220
            ],
            "donorGroundShare": 0.984,
            "donorToneDistance": 4.718,
            "donorTexture": 23.3
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -148,
              -28
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.646,
            "donorTexture": 60
          },
          {
            "pixels": 3,
            "filled": 2,
            "donorOffset": [
              -52,
              -196
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.83,
            "donorTexture": 121
          },
          {
            "pixels": 5,
            "filled": 3,
            "donorOffset": [
              -4,
              -128
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.305,
            "donorTexture": 63
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              72,
              228
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.61,
            "donorTexture": 42
          },
          {
            "pixels": 7,
            "filled": 7,
            "donorOffset": [
              -116,
              88
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.834,
            "donorTexture": 32.5
          },
          {
            "pixels": 46,
            "filled": 42,
            "donorOffset": [
              -20,
              200
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.67,
            "donorTexture": 29.4
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -108,
              140
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.61,
            "donorTexture": 28
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              8,
              -152
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 1.305,
            "donorTexture": 63
          }
        ]
      },
      {
        "regionId": "chasm_center_east",
        "pixelsNeeded": 1280,
        "pixelsFilled": 87,
        "speckled": 0,
        "components": [
          {
            "pixels": 1218,
            "filled": 25,
            "donorOffset": [
              0,
              -232
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 6.813,
            "donorTexture": 34.2
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -176,
              -72
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.818,
            "donorTexture": 96
          },
          {
            "pixels": 2,
            "filled": 2,
            "donorOffset": [
              -132,
              -52
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.693,
            "donorTexture": 30
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -240,
              204
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.693,
            "donorTexture": 32
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -192,
              -96
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.818,
            "donorTexture": 96
          },
          {
            "pixels": 4,
            "filled": 4,
            "donorOffset": [
              -52,
              64
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.747,
            "donorTexture": 25
          },
          {
            "pixels": 49,
            "filled": 49,
            "donorOffset": [
              -16,
              80
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.414,
            "donorTexture": 25.7
          },
          {
            "pixels": 3,
            "filled": 3,
            "donorOffset": [
              -224,
              52
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.747,
            "donorTexture": 27
          },
          {
            "pixels": 1,
            "filled": 1,
            "donorOffset": [
              -4,
              -44
            ],
            "donorGroundShare": 1,
            "donorToneDistance": 0.693,
            "donorTexture": 43
          }
        ]
      }
    ]
  }
},
  trainingTruth: false,
});
export default DESTINATION_TABLETOP_REDESIGN_LEDGER_V1;
