#!/usr/bin/env node

// Concrete v4 regression: a continuously clear 3.182in diagonal at the
// southeast bridge must not be disconnected by cardinal-only grid search.
import assert from "node:assert/strict";

import raw from
  "../build/ticket-24-slice-254r8-15-tau-cross-candidate-v1/tau-cross-semantic-geometry-v4.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { compileOfficialCompetitiveMapSemanticRulesGeometryV1,
  snapSemanticMapPreviewCoordinateV1 } from
  "../packages/product-composition/official-competitive-map-semantic-rules-adapter-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "../packages/product-composition/official-competitive-map-tabletop-adapter-v1.mjs";
import { buildFreeSpaceModel, evaluateBaseAwareTopology } from
  "./support/ticket-24-slice-254r8-2-base-topology-v1.mjs";

const geometry = compileOfficialCompetitiveMapSemanticRulesGeometryV1({
  binding: createOfficialCompetitiveMapSemanticGeometryBindingV1(raw) });
const model = buildFreeSpaceModel(geometry);

const adapter = createOfficialCompetitiveMapTabletopAdapterCatalogueV1()
  .adapters.find((entry) => entry.seedId === raw.seedId);
const anchors = Object.fromEntries(adapter.zones.filter((zone) => (
  zone.role === "deployment")).map((zone) => [zone.zoneId,
  snapSemanticMapPreviewCoordinateV1(geometry, zone.centre,
    { openRadiusInches: 1 }).coordinate]));
const target = adapter.zones.find((zone) => zone.zoneId === "centre");
const result = evaluateBaseAwareTopology(geometry, { anchors,
  targets: [{ targetId: "topology-zone-centre",
    coordinate: snapSemanticMapPreviewCoordinateV1(geometry,
      target.centre).coordinate, accessDistanceInches: 3 }] });
assert.deepEqual(result.fairnessSignature.asymmetricAccessHardFailures, [],
  "neither side should lose the required centre route for one Size profile");
for (const side of result.sideIds) {
  assert.equal(result.sides[side].routes["topology-zone-centre"]
    .ground_size3plus.reachable, true);
}
assert.equal(model.edgePassable(3, { x: 40.5, y: 11.5 },
  { x: 41, y: 12 }), true,
"the measured southeast diagonal has a real Size-3+ corridor");
assert.equal(model.edgePassable(3, { x: 40.5, y: 11 },
  { x: 41, y: 12 }), false,
"a nearby sub-3in straight sweep must remain blocked");
console.log(JSON.stringify({ result: "TAU_CROSS_DIAGONAL_TOPOLOGY_OK",
  centre: result.fairnessSignature.perTargetComparison[0],
  providerCalls: 0 }));
