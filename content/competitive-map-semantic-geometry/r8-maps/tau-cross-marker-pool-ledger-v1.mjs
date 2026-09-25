// Ticket 24 / Slice 254-R8-11 — Tau Cross marker-5 centre-pool ledger.
// Records edits applied to BOTH the art (tau-cross-display-v3.png) and the
// rules geometry (v3 binding), user-authorized 2026-09-26. The official Hold
// Position marker coordinates and mission rules are untouched.

export const TAU_CROSS_MARKER_POOL_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_marker_pool_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_tau_cross_1_1_v1",
  supersedes: "tau-cross-semantic-geometry-v2 (art-true, immutable history)",
  authorization: "user 2026-09-26: art may be edited to fair only in sync "
    + "with rules contours; no implicit marker migration; no mission rule edits",
  edits: {
  "split": {
    "stripYNorm": [
      482,
      518
    ],
    "northRing": [
      [
        488,
        545
      ],
      [
        536,
        545
      ],
      [
        544,
        518
      ],
      [
        481,
        518
      ]
    ],
    "southRing": [
      [
        539,
        482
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
        480
      ],
      [
        474,
        482
      ]
    ],
    "marker5ClearanceNorm": 18,
    "note": "strip doubles as the point-symmetric centre crossing; west/east wooden bridges outside the water bodies are unchanged"
  },
  "art": {
    "assetV2": "tau-cross-display-v2.png",
    "assetV3": "tau-cross-display-v3.png",
    "sha256V3": "8f0a8fa4cd1e75e157ac4157eb098fa3b2417df88056b48d6272d74fd71e1330",
    "textureTransfer": [
      {
        "regionId": "river_center_pool_strip",
        "pixelsNeeded": 3476,
        "pixelsFilled": 3049,
        "speckled": 140,
        "donorOffset": [
          100,
          16
        ],
        "donorGroundShare": 0.885,
        "donorToneDistance": 1.579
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
export default TAU_CROSS_MARKER_POOL_LEDGER_V1;
