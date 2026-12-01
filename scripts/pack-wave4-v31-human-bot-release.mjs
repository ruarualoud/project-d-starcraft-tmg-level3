// Developer-only packer. The launcher reads the frozen inputs without rebuilding
// the historical Wave3 working artifacts required by the candidate compiler.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { hashStarcraftTmgContract } from '../packages/authoritative-engine/referee-crypto-v1.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const inputs = await compileWave4PvpDataCandidate(root, {
  includeBattlefieldAssets: true, includeReviewedBurrow: true, includePlayerRulings: true, includeAlarak: true,
});
const { context: { manifest, resources }, inventory, scope, sourceAdmission, pvpBlastTemplateGeometryAsset } = inputs;
const dataset = await inputs.read(manifest.source.datasetRef);
const snapshot = await inputs.read(manifest.source.snapshotRef);
assert.equal(hashStarcraftTmgContract(dataset), hashStarcraftTmgContract(inputs.dataset));
assert.equal(hashStarcraftTmgContract(snapshot), hashStarcraftTmgContract(inputs.snapshot));
const payload = { manifest, resources, inventory, scope, sourceAdmission, pvpBlastTemplateGeometryAsset };
await writeFile(new URL('../content/source-releases/wave4-20261127/human-bot-v31-runtime.json.gz', import.meta.url),
  gzipSync(JSON.stringify({ payload, payloadHash: hashStarcraftTmgContract(payload) })));
console.log(manifest.releaseId, manifest.manifestHash);
