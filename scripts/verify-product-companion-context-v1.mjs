import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createStarcraftTmgCompanionProductModuleV1, companionProductPackageInputFromCatalogueEntryV1,
  companionPortraitPresentationAssetsV1, companionPortraitAssetCatalogV1 } from '../packages/product-composition/index.mjs';
import { createInMemoryPersistenceAdapter } from '../packages/companion-backend-module-v1/index.mjs';
import { createLiveCompanionProviderAdapter } from '../packages/secure-provider-runtime/companion-worker-adapter-v1.mjs';
import { COMPANION_CATALOGUE_V1 } from '../content/characters/companion-catalogue-v1.mjs';

// Specific regression: a real 1804-cell product room overflowed the companion
// adapter before dispatch. Reuse its read-only inputs; no real Provider call.
const dir = 'build/starcraft-product-integration-20261109';
const roomId = 'product-028817c7-463d-4210-8f89-2c3ca11b53dc';
const record = JSON.parse(await readFile(`${dir}/offline/rooms/${roomId}/room.private.json`));
const token = record.credentials.human.seatToken;
const get = async suffix => (await (await fetch(`http://127.0.0.1:4174/starcraft-tmg-level3/api/v1/rooms/${roomId}${suffix}`, {
  headers: { authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(20000),
})).json()).result;
const [room, workbench, presentation] = await Promise.all([get(''), get('/workbench'), get('/character-presentation')]);
const captures = [];
const provider = createLiveCompanionProviderAdapter({
  getAttachedWorkerRef: () => 'engineering-capture-only', claimDispatch: async () => {},
  containsCredentialMaterial: () => false, priceUsage: () => 0,
  workerPort: { async complete({ providerRequest }) {
    captures.push(providerRequest);
    throw Object.assign(new Error('ENGINEERING_CAPTURE_NO_EGRESS'), { code: 'ENGINEERING_CAPTURE_NO_EGRESS' });
  } },
});
const packages = COMPANION_CATALOGUE_V1.entries.map(entry => companionProductPackageInputFromCatalogueEntryV1(entry, {
  presentationAssets: companionPortraitPresentationAssetsV1(entry.characterId),
}));
const product = createStarcraftTmgCompanionProductModuleV1({
  roomRuntime: { async readRoom() { return room; }, async readBattleWorkbench() { return workbench; },
    async readCharacterPresentation() { return presentation; } },
  persistence: createInMemoryPersistenceAdapter(), packages, assetCatalog: companionPortraitAssetCatalogV1(), provider,
});
const request = (route, body) => product.handle({ method: 'POST',
  pathname: '/starcraft-tmg-level3/companion/api/v1/' + route,
  headers: { authorization: 'Bearer ' + token }, body: { roomId, ...body }, query: {},
});
const opened = await request('conversations', { packageIds: [packages[0].packageId] });
assert.equal(opened.response.result.ok, true, opened.response.result.reason);
const turn = await request(`conversations/${opened.response.result.conversationId}/turns`, { content: '检查当前局面，未知不要猜。' });
assert.equal(captures.length, 1, turn.response.result.reason);
const result = { ok: true, productEntry: 'HTTP conversation→turn→context→real adapter preflight→intercepted Worker boundary',
  requestBytes: Buffer.byteLength(JSON.stringify(captures[0])), terrainCells: room.projection.state.board.terrain.length,
  externalModelCalls: 0, geometryProof: 'prior exact 1804-cell round-trip passed; not repeated' };
await writeFile(dir + '/companion-context-engineering-result.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
