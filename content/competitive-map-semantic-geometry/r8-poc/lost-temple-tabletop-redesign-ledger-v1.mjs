// Ticket 24 / Slice 254-R8-7 — Lost Temple tabletop REDESIGN ledger.
// Unlike the R8-2-era adjustment ledger (proposal, art untouched), this
// ledger records edits actually applied to BOTH the art
// (lost-temple-display-v3.png) and the rules geometry (v3 binding),
// user-authorized 2026-09-25. Any widening not listed here is forbidden.

export const LOST_TEMPLE_TABLETOP_REDESIGN_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_tabletop_redesign_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_lost_temple_v1",
  supersedes: "lost-temple-semantic-geometry-v2 (art-true, immutable history)",
  policy: "v3 is the display/evaluation default; no official standard lowered",
  quantitativeBasis: "build/ticket-24-slice-254r8-7-redesign-diagnosis-v1/diagnosis.json",
  edits: {
  "ramps": [
    {
      "regionId": "temple_ramp_north",
      "declaredWidthBeforeNorm": 26,
      "declaredWidthAfterNorm": 60,
      "declaredWidthBeforeInches": 1.404,
      "declaredWidthAfterInches": 3.24
    },
    {
      "regionId": "temple_ramp_south",
      "declaredWidthBeforeNorm": 26,
      "declaredWidthAfterNorm": 60,
      "declaredWidthBeforeInches": 1.404,
      "declaredWidthAfterInches": 3.24
    },
    {
      "regionId": "temple_ramp_east",
      "declaredWidthBeforeNorm": 26,
      "declaredWidthAfterNorm": 60,
      "declaredWidthBeforeInches": 1.404,
      "declaredWidthAfterInches": 3.24
    },
    {
      "regionId": "temple_ramp_west",
      "declaredWidthBeforeNorm": 26,
      "declaredWidthAfterNorm": 60,
      "declaredWidthBeforeInches": 1.404,
      "declaredWidthAfterInches": 3.24
    }
  ],
  "grassPolicy": "grass_sight geometry unchanged by design: the art-true v2 lanes were already grass-covered dirt paths (sight-only, no movement effect); the wider dirt lane keeps the same sight semantics, so no LOS/tactical change is smuggled in.",
  "laneStripsInches": [
    {
      "laneId": "north",
      "axis": "x",
      "rampRegionId": "temple_ramp_north",
      "x": [
        25.35,
        28.65
      ],
      "y": [
        20.5,
        23.6
      ]
    },
    {
      "laneId": "south",
      "axis": "x",
      "rampRegionId": "temple_ramp_south",
      "x": [
        25.13,
        28.43
      ],
      "y": [
        14.6,
        17.5
      ]
    },
    {
      "laneId": "east",
      "axis": "y",
      "rampRegionId": "temple_ramp_east",
      "x": [
        29.05,
        34.2
      ],
      "y": [
        17.34,
        20.64
      ]
    },
    {
      "laneId": "west",
      "axis": "y",
      "rampRegionId": "temple_ramp_west",
      "x": [
        20,
        24.9
      ],
      "y": [
        17.45,
        20.75
      ]
    }
  ],
  "art": {
    "assetV2": "lost-temple-display-v2.png",
    "assetV3": "lost-temple-display-v3.png",
    "sha256V3": "dbd773be4251b750c5b56be8ceb7488e81ed6646e427dbe0d72f045f5e3a73e2",
    "textureTransfer": [
      {
        "laneId": "north",
        "pixelsNeeded": 3380,
        "pixelsFilled": 3378,
        "donorOffset": [
          -320,
          360
        ],
        "donorDirtShare": 1,
        "donorToneDistance": 8.874
      },
      {
        "laneId": "south",
        "pixelsNeeded": 3385,
        "pixelsFilled": 3384,
        "donorOffset": [
          -288,
          164
        ],
        "donorDirtShare": 1,
        "donorToneDistance": 8.905
      },
      {
        "laneId": "east",
        "pixelsNeeded": 5491,
        "pixelsFilled": 5479,
        "donorOffset": [
          124,
          -324
        ],
        "donorDirtShare": 1,
        "donorToneDistance": 9.104
      },
      {
        "laneId": "west",
        "pixelsNeeded": 4916,
        "pixelsFilled": 4907,
        "donorOffset": [
          -168,
          276
        ],
        "donorDirtShare": 1,
        "donorToneDistance": 8.935
      }
    ]
  }
},
  trainingTruth: false,
});
export default LOST_TEMPLE_TABLETOP_REDESIGN_LEDGER_V1;
