#!/usr/bin/env node

// Concrete regression: Tau Cross v4's passable north bridge must be visible
// in the same frozen Standard Room and web/app projection as its Rules terrain.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import raw from "../build/ticket-24-slice-254r8-15-tau-cross-candidate-v1/tau-cross-semantic-geometry-v4.mjs";
import { projectStarcraftTmgBattlefieldPresentationV1 } from
  "../packages/client-domain/battlefield-presentation-v1.mjs";
import { createOfficialCompetitiveMapSemanticGeometryBindingV1 } from
  "../packages/product-composition/official-competitive-map-semantic-geometry-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1 } from
  "../packages/product-composition/official-standard-room-factory-v1.mjs";
import { loadOfficialDevelopmentTrancheSourceLockFixtureV1 } from
  "./support/official-development-tranche-source-lock-fixture-v1.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE_ROOT = process.argv[2];
assert.ok(SOURCE_ROOT, "pass the local frozen source root");
const binding = createOfficialCompetitiveMapSemanticGeometryBindingV1(raw);
const [bridge] = binding.art.overlays || [];
assert.equal(binding.art.overlays?.length, 1);
assert.deepEqual(bridge.rectangleNormalized,
  { xMin: 435, xMax: 565, yMin: 635, yMax: 700 });
for (const asset of [binding.art, bridge]) {
  const bytes = readFileSync(path.join(ROOT, asset.assetPath.slice(1)));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256,
    `${asset.assetPath}: frozen visual asset changed`);
}
const source = await loadOfficialDevelopmentTrancheSourceLockFixtureV1({
  root: SOURCE_ROOT });
const factory = createOfficialStandardRoomInitialStateAuthorityV1({
  dataset: source.dataset, snapshot: source.snapshot,
  roomId: "ticket24-r8-15-tau-cross-overlay-room",
  serverSeatPlan: ["player1", "player2"].map((sideKey) => ({
    label: `${sideKey}Supervisor`, seatKey: sideKey,
    roleMode: "supervisor", principalType: "human" })),
  mapConfiguration: { seedId: raw.seedId,
    semanticTerrain: { binding: raw, bindingHash: binding.bindingHash } },
});
const state = factory.state;
const freeze = state.officialCompetitiveMapRoomFreeze;
const manifest = state.board.battlefieldMapManifest;
assert.equal(freeze.semanticBindingHash, binding.bindingHash);
assert.equal(manifest.mapRoomFreezeHash, freeze.roomFreezeHash);
assert.equal(manifest.mapArtAssetPath, binding.art.assetPath);
assert.deepEqual(manifest.mapArtOverlays, binding.art.overlays);
const scene = projectStarcraftTmgBattlefieldPresentationV1({
  roomProjection: { room: { roomId: factory.roomId }, state },
});
assert.equal(scene.board.mapArtAssetPath, binding.art.assetPath);
assert.deepEqual(scene.board.mapArtOverlays, binding.art.overlays);
console.log(JSON.stringify({ result: "TAU_CROSS_OVERLAY_ROOM_OK",
  mapSeedId: raw.seedId, semanticBindingHash: binding.bindingHash,
  roomFreezeHash: freeze.roomFreezeHash, manifestHash: manifest.manifestHash,
  overlayId: bridge.overlayId, overlaySha256: bridge.sha256,
  markerCount: state.officialMissionMarkerPlacement.missionMarkers.length,
  providerCalls: 0 }));
