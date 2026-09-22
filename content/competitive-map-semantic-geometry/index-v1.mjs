// Ticket 24 / Slices 254-R3–254-R5 — authored semantic-map geometry index.
//
// Each entry is a hand-authored/reviewed build asset pairing one classic map's
// art asset and coordinate transform to normalized multipolygon/ring geometry.
// Maps without an authored binding are NOT listed here; the product-composition
// catalogue derives their honest `pending_semantic_authoring` status from the
// seed catalogue. Never invent a binding for a map that has not been reviewed.

import { LOST_TEMPLE_SEMANTIC_GEOMETRY_BINDING_V1 } from
  "./lost-temple-semantic-geometry-v1.mjs";

export const COMPETITIVE_MAP_SEMANTIC_GEOMETRY_BINDINGS_V1 = Object.freeze([
  LOST_TEMPLE_SEMANTIC_GEOMETRY_BINDING_V1,
]);
