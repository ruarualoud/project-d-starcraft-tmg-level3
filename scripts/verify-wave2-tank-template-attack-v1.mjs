import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2,
  bindOfficialReleaseRulesRuntimeV2 } from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createSqliteStarcraftTmgRoomStore } from '../packages/room-store/sqlite-room-store-v1.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialSelectedRosterRangedActionRuntimeV1 }
  from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const previous = parent + 'tank-template-coverage/';
const directory = path.join(root, parent, 'tank-template-attack');
const releaseId = 'wave3-u83-c84-r50-tank-template-attack-v1';
const roomId = 'wave2-tank-template-attack';
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const ref = name => path.relative(root, path.join(directory, name));
const tank = state => state.pieces.find(row => row.id === 'tank-1');
const enemy = state => state.pieces.find(row => row.id === 'opponent-marines');
const parameters = { primaryTargetUnitId: 'opponent-marines', primaryTargetModelId: 'opponent-marines-model-1' };
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return ref(name);
}
function registry(directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(directory, 'releases.sqlite') });
  return { store, resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, previous));
  try {
    return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-tank-template-coverage-v1', purpose: 'ability_component' });
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry(directory);
  try {
    const context = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
    const authority = await read(ref('authority.json'));
    const selection = await read(parent + 'tank-spatial/selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context,
      definitionIds: selection.definitionIds, spatialState: authority.state, includeRanged: true, includeTemplateAttacks: true });
    assert.equal(runtime.descriptor.runtimeHash, context.resources.rulesRuntime.runtimeHash);
    const native = openWave3EngineeringRoomV1({ directory, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { ...product, authority, runtime, native, close: () => { native.close(); product.close(); } };
  } catch (error) { product.close(); throw error; }
}
function fixedRolls(chance, hit, armour) {
  assert.equal(chance.layout.surge, 0);
  return [...Array(chance.layout.hit).fill(hit), ...Array(chance.layout.armour).fill(armour),
    ...Array(chance.layout.evade).fill(1)];
}
async function chooseCasualties(product, credentials, operationKey) {
  const current = await product.native.store.loadRoom(roomId);
  const pending = current.envelope.state.pendingOfficialBlastTemplateAttack;
  if (pending?.stage !== 'casualty') return null;
  const input = { roomId, seatToken: credentials[current.envelope.state.activeSideKey].seatToken };
  const legal = await product.native.room.legalSpace(input);
  assert.equal(legal.ok, true, JSON.stringify(legal));
  assert.equal(legal.legalSpace.parameterDomains.length, 1);
  assert.ok(legal.legalSpace.parameterDomains.every(row => row.actionType === 'choose_blast_template_casualties'));
  const resolvedHash = pending.currentChance.resolution.resolutionHash;
  const result = await product.native.commit({ roomId, credential: credentials[current.envelope.state.activeSideKey], operationKey,
    select: row => row.actionType === 'choose_blast_template_casualties',
    parameters: row => ({ casualtySelectionHash: row.parameterSchema.casualtySelectionHash.enum[0] }) });
  assert.equal(result.preview.core.chanceTicket, null);
  const after = await product.native.store.loadRoom(roomId);
  assert.ok(after.envelope.state.rangedActionHistory.some(row => row.resolutionHash === resolvedHash));
  return { ownerSideKey: current.envelope.state.activeSideKey, resolvedHash, noReroll: true };
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2',
  sourceRef: previous + 'authority.json', contractVersion: 'T28-W3-07-tank-blast-native-damage-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const source = await read(previous + 'authority.json');
    const selection = await read(parent + 'tank-spatial/selection.json');
    const prior = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: selection.definitionIds,
      spatialState: source.state, includeRanged: true });
    assert.deepEqual(prior.descriptor, await read(previous + 'runtime.json'));
    const historic = (await read(previous + 'query-checkpoint.json')).envelope.state;
    const query = { queryKind: 'blast_template_coverage', pieceId: 'tank-1', weaponName: 'Shock Cannon', ...parameters };
    assert.deepEqual(prior.query(historic, query), await read(previous + 'query.json'));
    const numericDirectory = path.join(root, parent, 'tank-weapons');
    const store = createSqliteStarcraftTmgRoomStore({ filename: path.join(numericDirectory, 'open-target-room.sqlite'),
      encryption: { key: Buffer.alloc(32, 0x33), keyId: 't28-engineering-storage', trustLevel: 'development_fixture' } });
    try {
      const original = (await store.loadReplayBundle('wave2-tank-numeric-ranged-elevation-v2-open-target')).initialEnvelope.state;
      const runtime = createOfficialSelectedRosterRangedActionRuntimeV1(original);
      const saved = await read(parent + 'tank-weapons/query-serialization-repair.json');
      const actual = runtime.query({ state: original, request: { queryKind: 'line_of_sight_and_attack_pool',
        domainId: saved.domainId, parameters: { targetUnitId: 'opponent-marines' } } });
      assert.deepEqual(actual.result.action, saved.result.action);
    } finally { store.close(); }
    const evidenceRef = await save('read.json', { priorCoverageDescriptorAndQueryUnchanged: true,
      legacyNumericQueryActionUnchanged: true, legacyRoomReadOnly: true });
    return { evidenceRef, checkpointRef: evidenceRef };
  } },
  { name: 'compile', openProduct: sourceProduct, check: async context => {
    const source = await read(previous + 'authority.json');
    const selection = await read(parent + 'tank-spatial/selection.json');
    const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, definitionIds: selection.definitionIds,
      spatialState: source.state, includeRanged: true, includeTemplateAttacks: true });
    assert.equal(runtime.descriptor.runtimeVersion, '2.5.0');
    assert.equal(runtime.descriptor.templateDamageResolutionPending, false);
    assert.equal(runtime.descriptor.pendingTemplateRoutes.length, 0);
    assert.ok(runtime.descriptor.executorManifest[0].actionTypes.includes('blast_template_attack'));
    await save('runtime.json', runtime.descriptor);
    const manifest = context.manifest;
    const next = createOfficialReleaseManifestV2({ releaseId, dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef,
      snapshotRef: manifest.source.snapshotRef, sourceRevisionRef: manifest.source.sourceRevisionRef,
      referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: ref('runtime.json'),
        version: runtime.descriptor.runtimeVersion, integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } });
    const product = registry(directory);
    try {
      product.resolver.register(next);
      const candidate = await product.resolver.resolve({ releaseId, purpose: 'ability_component' });
      await save('authority.json', createWave3ComponentEngineeringAuthorityV1({ context: candidate, state: source.state,
        scenario: { ...source.conditionalEngineeringScenario, sourceRef: previous + 'authority.json',
          templateDamageExecuted: 'pending', completeMatch: false } }));
    } finally { product.close(); }
    const evidenceRef = await save('compile.json', { runtimeHash: runtime.descriptor.runtimeHash,
      executableTemplateRoute: runtime.templateAttack.descriptor.routes,
      remainingOptionalChoiceConsumers: runtime.descriptor.templateOptionalChoiceConsumersPending });
    return { evidenceRef, checkpointRef: ref('authority.json') };
  } },
  { name: 'consume', openProduct, check: async product => {
    const { native, authority, runtime } = product;
    const credentials = await native.create(roomId, authority);
    const current = await native.store.loadRoom(roomId);
    const state = current.envelope.state;
    const legal = await native.room.legalSpace({ roomId, seatToken: credentials.player1.seatToken });
    assert.equal(legal.ok, true, JSON.stringify(legal));
    const domain = legal.legalSpace.parameterDomains.find(row => row.actionType === 'blast_template_attack');
    assert.ok(domain);
    const preview = runtime.query(state, { queryKind: 'blast_template_attack_preview', pieceId: 'tank-1', parameters });
    const action = preview.result.action;
    assert.equal(action.chance.layout.hit, 10);
    assert.equal(action.chance.layout.surge, 0);
    assert.deepEqual(action, JSON.parse(JSON.stringify(action)));
    const allHits = runtime.templateAttack.resolveChance(state, action,
      { chanceReveals: fixedRolls(action.chance, 6, 1) });
    assert.equal(allHits.resolution.stages.effects.surgeCapacity, 6);
    assert.equal(allHits.resolution.stages.armour.dice, 4);
    assert.equal(allHits.resolution.stages.damage.totalDamage, 10);
    assert.equal(allHits.casualtyDomain.casualtyCount, 5);
    const noHits = runtime.templateAttack.resolveChance(state, action,
      { chanceReveals: fixedRolls(action.chance, 1, 6) });
    assert.equal(noHits.resolution.stages.effects.bypassedArmourHits, 0);
    assert.equal(noHits.resolution.stages.damage.totalDamage, 0);
    const rejected = await native.room.previewAction({ roomId, seatToken: credentials.player1.seatToken,
      proposal: { kind: 'parameterized', domainId: domain.domainId, parameters: { ...parameters, surgeResult: 999 } },
      expectedStateRevision: current.stateRevision, expectedStateHash: current.envelope.stateHash,
      expectedMatchBindingHash: current.envelope.matchBindingHash, expectedLegalSpaceHash: legal.legalSpace.legalSpaceHash });
    assert.equal(rejected.ok, false);
    assert.match(rejected.message, /BLAST_TEMPLATE_DECLARATION_PARAMETERS_INVALID/);
    assert.equal((await native.store.loadRoom(roomId)).envelope.stateHash, current.envelope.stateHash);
    await save('query.json', preview);
    await save('main-counterfactual.json', { counterfactualOnly: true, allHits, noHits });
    const shot = await native.commit({ roomId, credential: credentials.player1, operationKey: 'shock-cannon-declaration',
      select: row => row.actionType === 'blast_template_attack', parameters: () => parameters });
    assert.deepEqual(shot.preview.core.action.sourceAction, action);
    assert.ok(shot.preview.core.chanceTicket);
    const after = await native.store.loadRoom(roomId);
    assert.ok(after.envelope.state.pendingOfficialBlastTemplateAttack);
    await save('main-checkpoint.json', { envelope: after.envelope, sourceRoomId: roomId });
    const evidenceRef = await save('consume.json', { revision: after.stateRevision,
      queryEqualsNativeAction: true, realNativeChance: true, injectedDiceCountRejected: true,
      independentArithmeticPassed: true, pendingStage: after.envelope.state.pendingOfficialBlastTemplateAttack.stage });
    return { evidenceRef, checkpointRef: ref('main-checkpoint.json') };
  } },
  { name: 'successor', openProduct, check: async product => {
    const { native, authority, runtime } = product;
    const credentials = await native.create(roomId, authority);
    assert.deepEqual((await native.store.loadRoom(roomId)).envelope, (await read(ref('main-checkpoint.json'))).envelope);
    const mainChoice = await chooseCasualties(product, credentials, 'main-defender-casualties');
    let state = (await native.store.loadRoom(roomId)).envelope.state;
    const parent = state.pendingOfficialBlastTemplateAttack;
    assert.equal(parent.stage, 'next_batch');
    assert.equal(parent.batchIndex, 1);
    const legal = await native.room.legalSpace({ roomId, seatToken: credentials.player1.seatToken });
    assert.equal(legal.ok, true, JSON.stringify(legal));
    assert.equal(legal.legalSpace.parameterDomains.length, 0);
    assert.equal(legal.legalSpace.finiteActions.length, 1);
    const sourceAction = legal.legalSpace.finiteActions[0].action.sourceAction;
    assert.equal(sourceAction.actionType, 'resolve_blast_template_batch');
    assert.equal(sourceAction.chance.layout.hit, 2);
    assert.equal(sourceAction.chance.layout.surge, 0);
    const pool = runtime.templateAttack.resolveChance(state, sourceAction,
      { chanceReveals: fixedRolls(sourceAction.chance, 6, 1) });
    assert.equal(pool.resolution.stages.effects.surgeCapacity, 0);
    assert.equal(pool.resolution.stages.damage.totalDamage, 2);
    assert.equal(pool.casualtyDomain.casualtyCount, 1);
    assert.deepEqual([...pool.casualtyDomain.baseDomain.visibleModelIds].sort(), ['friendly-marines-model-3', 'friendly-marines-model-6']);
    await save('spillover-counterfactual.json', { counterfactualOnly: true, pool });
    const spill = await native.commit({ roomId, credential: credentials.player1, operationKey: 'friendly-spillover', kind: 'finite',
      select: row => row.action.actionType === 'resolve_blast_template_batch' });
    assert.ok(spill.preview.core.chanceTicket);
    const friendlyChoice = await chooseCasualties(product, credentials, 'friendly-owned-casualties');
    if (friendlyChoice) assert.equal(friendlyChoice.ownerSideKey, 'player1');
    state = (await native.store.loadRoom(roomId)).envelope.state;
    assert.equal(state.pendingOfficialBlastTemplateAttack, undefined);
    assert.equal(tank(state).activatedPhases.assault, true);
    assert.equal(state.rangedActionHistory.filter(row => row.templateBatch).length, 2);
    await native.commit({ roomId, credential: credentials.player1, operationKey: 'finish-tank',
      select: row => row.actionType === 'finish_activation' && row.pieceId === 'tank-1', parameters: () => ({}) });
    state = (await native.store.loadRoom(roomId)).envelope.state;
    assert.equal(state.activeSideKey, 'player2');
    await native.commit({ roomId, credential: credentials.player2, operationKey: 'numeric-after-template',
      select: row => row.actionType === 'ranged_attack' && row.pieceId === 'opponent-marines',
      parameters: () => ({ targetUnitId: 'tank-1' }) });
    state = (await native.store.loadRoom(roomId)).envelope.state;
    assert.equal(tank(state).currentModels, 1);
    assert.equal(tank(state).models[0].remainingWounds, 14 - tank(state).damageMarker);
    await native.commit({ roomId, credential: credentials.player2, operationKey: 'finish-enemy',
      select: row => row.actionType === 'finish_activation' && row.pieceId === 'opponent-marines', parameters: () => ({}) });
    const after = await native.store.loadRoom(roomId);
    assert.equal(after.envelope.state.activeSideKey, 'player1');
    await save('checkpoint.json', { envelope: after.envelope, sourceRoomId: roomId });
    const events = after.envelope.state.log.flatMap(row => row.events || []).filter(row => row.type === 'ranged_attack');
    const evidenceRef = await save('successor.json', { revision: after.stateRevision, mainChoice, friendlyChoice,
      mainAndSpilloverResolved: true, forcedBatchExclusive: true, numericSuccessorAccepted: true,
      remainingModels: after.envelope.state.pieces.map(row => ({ pieceId: row.id,
        models: row.currentModels, supply: row.currentSupply, damage: row.damageMarker })),
      attackEvents: events, supplyLossLedger: after.envelope.state.supplyLossLedger });
    return { evidenceRef, checkpointRef: ref('checkpoint.json') };
  } },
  { name: 'coldRecovery', openProduct, check: async ({ native, authority }) => {
    const credentials = await native.create(roomId, authority);
    const current = await native.store.loadRoom(roomId);
    assert.deepEqual(current.envelope, (await read(ref('checkpoint.json'))).envelope);
    const legal = await native.room.legalSpace({ roomId, seatToken: credentials.player1.seatToken });
    assert.equal(legal.ok, true, JSON.stringify(legal));
    assert.ok(legal.legalSpace.parameterDomains.some(row => row.actionType === 'ranged_attack' && row.pieceId === 'friendly-marines'));
    const evidenceRef = await save('cold-recovery.json', { revision: current.stateRevision,
      stateHash: current.envelope.stateHash, restoredExactly: true, normalNextMenuAvailable: true });
    return { evidenceRef, checkpointRef: ref('checkpoint.json') };
  } },
] });
console.log(JSON.stringify({ status: result.status, steps: Object.keys(result.passed), failures: result.failures }));
