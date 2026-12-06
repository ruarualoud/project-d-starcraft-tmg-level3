import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseResolverV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = 'build/ticket-28-wave2-capabilities-20261113-v1/tank-template-attack';
const directory = path.join(root, source, 'friendly-owner');
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(root, source, 'releases.sqlite') });
const context = await createOfficialReleaseResolverV2({ store, loadArtifact: read }).resolve({
  releaseId: 'wave3-u83-c84-r50-tank-template-attack-v1', purpose: 'ability_component' });
store.close();
const authority = await read(source + '/authority.json');
const selection = await read('build/ticket-28-wave2-capabilities-20261113-v1/tank-spatial/selection.json');
const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: selection.definitionIds,
  spatialState: authority.state, includeRanged: true, includeTemplateAttacks: true });
assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
await fs.mkdir(directory, { recursive: true });

// Fixed, bounded engineering fixtures. Every case uses the same source scene,
// rules and Native HMAC implementation, with its declared independent Room ID.
// Retain all outcomes and make no statistical or strategic claim from selection.
const cases = Array.from({ length: 24 }, (_, index) => 'wave2-template-friendly-owner-' + index);
const outcomes = [];
let proof = null;
for (const roomId of cases) {
  const native = openWave3EngineeringRoomV1({ directory, filename: ':memory:',
    rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
  try {
    const credentials = await native.create(roomId, authority);
    const receipts = [];
    receipts.push((await native.commit({ roomId, credential: credentials.player1, operationKey: 'declare',
      select: row => row.actionType === 'blast_template_attack', parameters: () => ({
        primaryTargetUnitId: 'opponent-marines', primaryTargetModelId: 'opponent-marines-model-1' }) })).result.receipt);
    let aggregate = await native.store.loadRoom(roomId);
    if (aggregate.envelope.state.pendingOfficialBlastTemplateAttack.stage === 'casualty') {
      const owner = credentials[aggregate.envelope.state.activeSideKey];
      receipts.push((await native.commit({ roomId, credential: owner, operationKey: 'main-casualty',
        select: row => row.actionType === 'choose_blast_template_casualties', parameters: row => ({
          casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) })).result.receipt);
    }
    receipts.push((await native.commit({ roomId, credential: credentials.player1, operationKey: 'spillover', kind: 'finite',
      select: row => row.action.actionType === 'resolve_blast_template_batch' })).result.receipt);
    aggregate = await native.store.loadRoom(roomId);
    const parent = aggregate.envelope.state.pendingOfficialBlastTemplateAttack;
    const outcome = { roomId, friendlyChoiceRequired: parent?.stage === 'casualty',
      currentFriendlyModels: aggregate.envelope.state.pieces.find(row => row.id === 'friendly-marines').currentModels };
    outcomes.push(outcome);
    if (parent?.stage === 'casualty') {
      assert.equal(parent.batchIndex, 1);
      assert.equal(aggregate.envelope.state.activeSideKey, 'player1');
      const resolutionHash = parent.currentChance.resolution.resolutionHash;
      const before = aggregate.envelope;
      const chosen = await native.commit({ roomId, credential: credentials.player1, operationKey: 'friendly-casualty',
        select: row => row.actionType === 'choose_blast_template_casualties', parameters: row => ({
          casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
      receipts.push(chosen.result.receipt);
      assert.equal(chosen.preview.core.chanceTicket, null);
      const after = await native.store.loadRoom(roomId);
      const friendly = after.envelope.state.pieces.find(row => row.id === 'friendly-marines');
      assert.equal(friendly.currentModels, 5);
      assert.equal(after.envelope.state.pendingOfficialBlastTemplateAttack, undefined);
      assert.ok(after.envelope.state.rangedActionHistory.some(row => row.targetId === friendly.id
        && row.resolutionHash === resolutionHash));
      proof = { roomId, before, after: after.envelope, receipts, ownerSideKey: 'player1',
        choiceDidNotRollAgain: true, sourceAuthorityRef: source + '/authority.json',
        storageMode: 'native_sqlite_in_memory', productionRoom: false };
      await atomicWrite(path.join(directory, 'native-proof.json'), JSON.stringify(proof, null, 2) + '\n');
    }
  } finally { native.close(); }
  await atomicWrite(path.join(directory, 'outcomes.json'), JSON.stringify({ declaredCases: cases,
    outcomes, proofRef: proof ? 'native-proof.json' : null }, null, 2) + '\n');
  if (proof) break;
}
const result = { status: proof ? 'passed' : 'inconclusive', attemptedCases: outcomes.length,
  sourceAuthorityRef: source + '/authority.json', sameNativeRulesAndChance: true,
  allOutcomesRetained: true, proofRef: proof ? 'native-proof.json' : null,
  coldRecoveryEvidenceRef: '../cold-recovery.json', paidCalls: 0 };
await atomicWrite(path.join(directory, 'result.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
