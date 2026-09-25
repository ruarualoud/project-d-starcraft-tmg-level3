// Ticket 24 / Slice 254-R8-12 — Destination ramp_mesa_sw relocation
// ledger. Records the rules-geometry edit (v4 binding); art pixels are
// unchanged (the metal walkway arm is already art-visible). User-authorized
// 2026-09-26: art and rules contours must agree.

export const DESTINATION_RAMP_RELOCATION_LEDGER_V1 = Object.freeze({
  schema: "starcraft_tmg_ramp_relocation_ledger_v1",
  version: "1.0.0",
  seedId: "sc1_destination_1_1_v1",
  supersedes: "destination-semantic-geometry-v3 (immutable history)",
  authorization: "user 2026-09-26: art and rules contours must agree; "
    + "classic-map recognisability preserved; no official data edits",
  finding: "v2/v3 ramp_mesa_sw connector crossed the east rim into "
    + "chasm_south_west_2 (art shows continuous rim rocks there); every "
    + "straight approach crossed impassable cells — certified compile "
    + "failed closed SEMANTIC_RULES_RAMP_APPROACH_BLOCKED",
  edit: {
  "regionId": "ramp_mesa_sw",
  "oldPathNorm": [
    [
      199,
      114
    ],
    [
      248.5,
      90.5
    ]
  ],
  "newPathNorm": [
    [
      163,
      201
    ],
    [
      205,
      250
    ]
  ],
  "highEndMilliInches": [
    5868,
    7236
  ],
  "groundEndMilliInches": [
    7380,
    9000
  ],
  "widthNormalized": 55,
  "artPixelsChanged": false,
  "rationale": "mesa north-east corner descends to open low ground beside the art-visible metal walkway arm; corridor verified free of blocking cells (milli x 5800-9800, y 6800-12800)"
},
  validation: {
  "highEndInsideMesa": true,
  "groundEndOnOpenGround": true,
  "rampApproachClearOfImpassableCells": true,
  "officialRouteFactoryBoot": {
    "markersPlacedLegally": 3,
    "policyTrio": [
      true,
      true,
      true
    ],
    "strictUniversalConnectivity": false,
    "roomFreezeHash": "7e7b3eb2cfd05c80f97b68ccfab7c7b449a94261647135bb7a9d6442393fa03a"
  },
  "fairnessHardFails": 0,
  "advisoryOut": [
    "pathCostRatioWithinAdvisory",
    "traversalTurnDeltaWithinAdvisory",
    "exposureDeltaWithinAdvisory"
  ],
  "bindingHashV4": "e17223ecd853a5ec140c7045327e12262a297d38b6b9b0ea4d21f3685441d725",
  "semanticRulesGeometryHashV4": "8ef793817f799845fdf1921b572663007225f982fd32f971738812ad626c8058"
},
  trainingTruth: false,
});
export default DESTINATION_RAMP_RELOCATION_LEDGER_V1;
