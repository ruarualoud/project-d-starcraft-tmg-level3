// Ticket 24 / Slice 254-R8-2 — PoC index: the three human-reviewed
// art-true bindings plus the Lost Temple tabletop-adjusted variant.
// Kept apart from the 254-R7 index (the deprecated topology-anchor
// bindings remain registered there until R8-6 migration).

export const R8_POC_SEMANTIC_GEOMETRY_BINDINGS = Object.freeze({
  "schema": "starcraft_tmg_r8_poc_semantic_geometry_index_v1",
  "version": "1.1.0",
  "bindings": [
    "lost-temple-semantic-geometry-v3.mjs",
    "lost-temple-semantic-geometry-v2.mjs",
    "lost-temple-semantic-geometry-v2-tabletop-adjusted.mjs",
    "blue-storm-semantic-geometry-v2.mjs",
    "abyssal-reef-semantic-geometry-v2.mjs"
  ],
  "artPartitions": [
    "lost-temple-art-partition-v2.mjs",
    "blue-storm-art-partition-v1.mjs",
    "abyssal-reef-art-partition-v1.mjs"
  ],
  "adjustmentLedgers": [
    "lost-temple-tabletop-adjustments-v1.mjs",
    "lost-temple-tabletop-redesign-ledger-v1.mjs"
  ],
  "notes": "Layer A and Layer B are versioned separately; rulesAuthorityBeforeIntegration=false throughout; trainingTruth=false. r8-7 (2026-09-25): lost-temple v3 (tabletop redesign, art+rules in sync, user-authorized) is the display/evaluation default; the v2 binding and the R8-2-era tabletop-adjusted proposal remain immutable history.",
  "trainingTruth": false
});
