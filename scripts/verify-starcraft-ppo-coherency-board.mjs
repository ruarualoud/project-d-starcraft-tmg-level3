import assert from "node:assert/strict";
import path from "node:path";
import { openWave3EngineeringStoreV1 } from "./support/wave3-room-boundary-fixture-v1.mjs";
import { deeplyImmutableSpatialRecord } from "../packages/rule-atoms/immutable-spatial-record-v1.mjs";
import { evaluateOfficialCoherencyPlacementV1 } from "../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs";

const directory = path.resolve(process.argv[2]);
const store = openWave3EngineeringStoreV1({ directory, filename: "room.sqlite", readOnly: true });
let envelope;
try {
  ({ envelope } = await store.loadOwnedRoom(path.basename(directory)));
} finally {
  store.close();
}

const source = envelope.state.pieces.find(piece => piece.isOnField && !piece.isDestroyed
  && piece.models.filter(model => model.isOnField && !model.isDestroyed).length === 1);
assert.ok(source, "fixture needs one on-field single-model unit");
const actor = structuredClone(source);
const model = actor.models.find(row => row.isOnField && !row.isDestroyed);
const state = { ...envelope.state, pieces: [actor] };
const plan = { planId: "coherency-board-reuse", leadingModelId: model.id,
  placements: [{ modelId: model.id, xMilliInches: 10000, yMilliInches: 10000 }] };
const evaluate = board => evaluateOfficialCoherencyPlacementV1({ actor,
  state: { ...state, board }, dataBundle: state.officialModelBaseGeometryDataBundle, plan });

const platform = { id: "plateau-测试", terrainKind: "ordinary", blocksPlacement: true,
  footprint: { shape: "axis_aligned_rectangle", minXMilliInches: 18500, maxXMilliInches: 21500,
    minYMilliInches: 8000, maxYMilliInches: 12000 } };
const mutable = { widthInches: 70, heightInches: 45, terrain: [platform] };
const frozen = structuredClone(mutable);
Object.freeze(frozen.terrain[0].footprint);
Object.freeze(frozen.terrain[0]);
Object.freeze(frozen.terrain);
Object.freeze(frozen);
const original = evaluate(mutable);
assert.deepEqual(evaluate(frozen), original);
model.xInches += 0.001;
const moved = evaluate(frozen);
assert.notEqual(moved.stateGeometryHash, original.stateGeometryHash);
assert.deepEqual(moved, evaluate(mutable));

Object.freeze(mutable);
assert.equal(deeplyImmutableSpatialRecord(mutable), false);
platform.footprint.minXMilliInches -= 1;
assert.notEqual(evaluate(mutable).stateGeometryHash, moved.stateGeometryHash);
platform.footprint.minXMilliInches = 8000;
assert.throws(() => evaluate(mutable), /MODEL_BASE_GEOMETRY_PLACEMENT_OVERLAP/);
assert.deepEqual(evaluate(frozen), moved);

let width = 70;
const accessor = Object.freeze({ ...frozen, get widthInches() { return width; } });
assert.equal(deeplyImmutableSpatialRecord(accessor), false);
assert.deepEqual(evaluate(accessor), moved);
width = 71;
assert.notEqual(evaluate(accessor).stateGeometryHash, moved.stateGeometryHash);
assert.equal(deeplyImmutableSpatialRecord(new Proxy(frozen, {})), false);
actor.combatTags = [Infinity];
assert.throws(() => evaluate(frozen), /\$\.pieces\[0\]\.combatTags\[0\] contains a non-finite number/);

console.log(JSON.stringify({ room: envelope.roomId, revision: envelope.stateRevision,
  stateHash: envelope.stateHash, immutableBoardMatchesScalar: true, movedModelMatchesScalar: true,
  nestedMutationChangesHashAndCollision: true, accessorReread: true, proxyExcluded: true,
  invalidFieldPathPreserved: true, trainingTruth: false }));
