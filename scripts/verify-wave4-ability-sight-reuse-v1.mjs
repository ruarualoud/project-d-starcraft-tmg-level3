import assert from 'node:assert/strict';
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { withOfficialAbilitySightReadV1 as read, isOfficialUnitVisibleForActiveAbilityV1 } from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';

// Supply any release's verified sight bundle. The source does not depend on a room.
export function verifyAbilitySightReuse(bundle) {
  const profile = bundle.profiles.find(row => row.printedSize === 2 && !row.combatTags.includes('flying'));
  assert(profile);
  const pieces = [5, 13].map((xInches, i) => ({
    id: 'unit-' + i, sideKey: 'player' + (i + 1), officialUnitRecordKey: profile.recordKey,
    sourceRecordHash: profile.sourceRecordHash, officialPayloadHash: profile.payloadHash,
    isOnField: true, isDestroyed: false, currentModels: 1, maxModels: 1,
    combatTag: 'ground', combatTags: profile.combatTags, models: [{
      id: 'base-' + i, xInches, yInches: 5, baseShape: 'round', baseWidthInches: 1.26,
      baseDepthInches: 1.26, elevation: 'ground', supportTerrainIds: [],
      adjacentAccessPointIds: [], isOnField: true, isDestroyed: false,
    }],
  }));
  const state = { board: {}, pieces, officialTerrainLosDataBundle: bundle };
  const wall = createOfficialTerrainPieceV1({ id: 'wall', size: 3, terrainKind: 'ordinary',
    footprint: { shape: 'axis_aligned_rectangle', minXMilliInches: 8000, maxXMilliInches: 10000,
      minYMilliInches: 3000, maxYMilliInches: 7000 } });
  state.board.terrain = [wall];
  const visible = s => isOfficialUnitVisibleForActiveAbilityV1(s, ...s.pieces);
  function repeat() {
    const original = globalThis.structuredClone;
    let projections = 0;
    try {
      globalThis.structuredClone = (value, ...args) => {
        if (value === wall) projections++;
        return original(value, ...args);
      };
      const results = read(state, view => [visible(view), visible(view), visible(view)]);
      console.log({ projections, results });
      assert.deepEqual(results, [false, false, false]);
      assert.equal(projections, 1, 'project once per read operation');
    } finally { globalThis.structuredClone = original; }
  }
  repeat();
  const frozen = Object.freeze({ ...state });
  read(frozen, view => {
    assert.equal(view, frozen, 'preserve other rules caches on the same frozen state');
    assert.equal(visible(view), false);
    read(view, nested => {
      assert.notEqual(nested, view);
      assert.equal(visible(nested), false);
    });
    assert.equal(visible(view), false);
  });
  let escaped;
  read(state, view => {
    escaped = view;
    assert.equal(visible(view), false);
    const otherBoard = { ...state, board: { terrain: [] } };
    assert.equal(read(otherBoard, visible), true);
    assert.equal(visible(view), false);
  });
  assert.equal(visible(state), false);
  state.pieces[1].models[0].yInches = 14;
  assert.equal(visible(state), true);
  assert.equal(visible(escaped), true);
  assert.equal(read(state, visible), true);
  state.pieces[1].models[0].yInches = 5;
  assert.throws(() => read(state, view => { assert.equal(visible(view), false); throw Error('interrupted'); }), /interrupted/);
  state.board.terrain = [];
  assert.equal(read(state, visible), true);
  state.board.terrain = [{ ...wall, terrainHash: 'invalid' }];
  assert.throws(() => read(state, visible), /TERRAIN/);
  console.log('ability sight checks passed');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert(process.argv[2], 'Supply a released terrain LOS data bundle JSON file');
  verifyAbilitySightReuse(JSON.parse(readFileSync(process.argv[2], 'utf8')));
}
