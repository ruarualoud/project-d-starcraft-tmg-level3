import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 } from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { createOfficialCorrosiveBileDamagePolicyV1 } from '../packages/product-composition/official-corrosive-bile-resolution-runtime-v1.mjs';
import { projectOfficialFaqReactionStateV13, OFFICIAL_FAQ_REACTION_POLICY_V13 } from '../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import { createOfficialCurrentProductCasualtyDomainV1, resolveOfficialCurrentProductCasualtyDomainV1,
  applyOfficialSelectedRosterResolvedDamageV1 } from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import { resolveOfficialEffectiveCombatProfileV1 } from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { deriveOfficialEngagementGraphV2 } from '../packages/rule-atoms/official-engagement-graph-v2.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'corrosive-bile-resolution/';
const directory = path.join(root, output);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const ids = ['large-friendly', 'destroyed-source', 'shielded-target', 'dual-controller'];
const definitionIds = ['unit:ravager/squadron-any-phase@1'];
const endStage = id => id === 'outside-reactions' ? 'end-r2' : 'end';
const roomId = (id, stage = endStage(id)) => 'wave2-bile-resolution-' + id + '-' + stage;
const releaseId = (id, stage = 'end') => 'wave3-corrosive-bile-resolution-' + id + '-' + stage + '-v1';
const isReaction = id => ['shielded-target', 'outside-reactions'].includes(id);
const producerStage = id => id === 'shielded-target' ? 'producer-r2' : 'producer';
const runtimeFor = (context, state, id) => createOfficialCharacteristicStatusComponentRuntimeV2({ context,
  spatialState: state, definitionIds, includeHits: true, includeArmourReactions: isReaction(id) });
async function save(name, value) {
  await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n');
  return output + name;
}
async function saved(name) {
  try { return await read(output + name); } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'corrosive-bile-producer'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-u83-c84-r50-corrosive-bile-producer-large-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
async function registerScene(context, id, state, stage, scenario) {
  const runtime = runtimeFor(context, state, id);
  const descriptorRef = await save(id + '/' + stage + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const m = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(id, stage), dataset: context.dataset,
      snapshot: context.snapshot, sourceRevision: await read(m.source.sourceRevisionRef), datasetRef: m.source.datasetRef,
      snapshotRef: m.source.snapshotRef, sourceRevisionRef: m.source.sourceRevisionRef,
      referenceSources: m.source.references, sourcePolicy: m.source.policy,
      components: { ...m.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(id, stage), purpose: 'area_ability_component' });
    await save(id + '/' + stage + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state,
      scenario: { budget: 2000, fullRosterSpend: false, fullMatch: false, ...scenario } }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(id, stage = endStage(id)) {
    const context = await product.resolver.resolve({ releaseId: releaseId(id,stage), purpose: 'area_ability_component' });
    const authority = await read(output + id + '/' + stage + '/authority.json');
    const runtime = runtimeFor(context, structuredClone(authority.state), id);
    assert.deepEqual(runtime.descriptor, await read(output + id + '/' + stage + '/runtime.json'));
    const folder = path.join(directory, id, stage);
    const native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { context, authority, runtime, native, folder, stage, close: () => native.close() };
  } };
}
async function checkpoint(branch,id) {
  const current = await branch.native.store.loadRoom(roomId(id,branch.stage));
  await save(id + '/' + branch.stage + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope });
  return current;
}
function candidates(id) {
  const seed = sideKey => ({ sideKey, scaleId: 'Standard', mineralBudget: 2000,
    factionRecordKey: 'tactical_cards:zerg_swarm', tacticalCardRecordKeys: ['tactical_cards:accelerating_creep'], units: [] });
  if (id === 'dual-controller') return Object.fromEntries(['player1','player2'].map(side => [side, { ...seed(side),
    tacticalCardRecordKeys: ['tactical_cards:accelerating_creep','tactical_cards:evolution_chamber'],
    units: ['a','b'].map(letter => ({ unitInstanceId: side + '-ravager-' + letter,
      recordKey: 'army_units:ravager', compositionKind: 'small', upgrades: [] })) }]));
  return { player1: { ...seed('player1'), units: [{ unitInstanceId: 'ravagers', recordKey: 'army_units:ravager',
    compositionKind: id === 'large-friendly' ? 'large' : 'small', upgrades: [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: isReaction(id) ? 'tactical_cards:khalai' : 'tactical_cards:nerazim', tacticalCardRecordKeys: [],
      units: isReaction(id) ? [
        { unitInstanceId: 'immortals', recordKey: 'army_units:immortal', compositionKind: 'small', upgrades: [{ upgradeName: 'Shield Overcharge' }] },
        { unitInstanceId: 'zealots', recordKey: 'army_units:zealot', compositionKind: 'small', upgrades: [] },
      ] : [{ unitInstanceId: 'stalkers', recordKey: 'army_units:stalker', compositionKind: 'small', upgrades: [] }] } };
}
async function initialState(context,id) {
  const seed = (await read(parent + 'corrosive-bile-producer/' + (id === 'large-friendly' ? 'large' : 'small') + '/authority.json')).state;
  const legacyPolicy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle;
  const roster = createOfficialReleaseRosterStateV2({ context, candidatesBySide: candidates(id),
    legacyDisclosurePolicy: legacyPolicy, characteristicDefinitionIds: definitionIds,
    includeCorrosiveBile: true, includeCorrosiveBileDamage: true, includeShieldedLifecycle: true,
    // Preserve the original 3.28 controls. Current default callers use FAQ1.3.
    includeCorrosiveBileOutsideActivationReactions: false,
    ...(isReaction(id) ? { reactionDefinitionIds: ['unit:immortal/shield-overcharge-any-phase@1'] } : {}) });
  if (['large-friendly','destroyed-source'].includes(id)) {
    const state = structuredClone((await read(parent + 'corrosive-bile-producer/' + (id === 'large-friendly' ? 'large' : 'small') + '/checkpoint-r3.json')).envelope.state);
    state.officialCorrosiveBileDamagePolicy = roster.state.officialCorrosiveBileDamagePolicy;
    if (id === 'destroyed-source') {
      const actor = state.pieces.find(piece => piece.id === 'ravagers');
      const profile = resolveOfficialEffectiveCombatProfileV1(state,actor);
      const domain = createOfficialCurrentProductCasualtyDomainV1({ targetPiece: actor, targetProfile: profile,
        incomingDamage: 9, visibleModelIds: actor.models.map(model => model.id), engagementGraph: deriveOfficialEngagementGraphV2(state),
        attackResolutionHash: state.officialCorrosiveBileDamagePolicy.policyHash,
        rulesRuntimeHash: state.officialMissionRuntimeDescriptor.runtimeHash });
      const resolved = resolveOfficialCurrentProductCasualtyDomainV1(domain,domain.legalSelections[0].selectionHash);
      applyOfficialSelectedRosterResolvedDamageV1(state,actor,profile,resolved);
      assert.equal(actor.isDestroyed,true);
    }
    return state;
  }
  const state = { ...structuredClone(seed), ...roster.state, log: [], firstPlayerSideKey: id === 'dual-controller' ? 'player2' : 'player1',
    round: 1, phase: 'movement', activeSideKey: 'player1',
    phaseFirstActorByRound: { '1:movement': { round: 1, phase: 'movement', chosenFirstActorSideKey: 'player1' } } };
  delete state.pendingCorrosiveBileEffects; delete state.corrosiveBileUseHistory;
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model,index) => Object.assign(model, { isOnField: true,
      xInches: id === 'dual-controller' ? piece.sideKey === 'player1' ? 10 : 44
        : piece.id === 'ravagers' ? 10 : piece.id === 'immortals' ? 15.3 : 40 + index * 2,
      yInches: id === 'dual-controller' ? piece.id.endsWith('-a') ? 8 : 18 : piece.id === 'zealots' ? 4 : 10 }));
  }
  if (isReaction(id)) {
    const target = state.pieces.find(piece => piece.id === 'immortals').models[0];
    const radius = state.officialBattlefieldAssetComponentProfile.componentEvidence.corrosive_bile.baseDiameterMm / 25.4 / 2;
    target.xInches = Number((12.8 + radius + target.baseWidthInches / 2 + 0.4).toFixed(3));
  }
  return refreshOfficialReleaseRosterDerivedStateV2({ context,state });
}
async function produce(context,id,state) {
  const prior = await saved(id + '/producer/result.json');
  if (prior) return (await read(prior.checkpointRef)).envelope.state;
  const stage = producerStage(id);
  await registerScene(context,id,state,stage,{ phase: 'movement', declaredInitialPlacements: true,
    fixtureRepairRef: isReaction(id) ? output + 'physical-spacing-fixture-repair.json' : null,
    actualBuilderAudits: state.armyCompositionUpgradeAuditsBySide });
  const product = await openProduct(); const branch = await product.branch(id,stage);
  try {
    const credentials = await branch.native.create(roomId(id,stage),branch.authority);
    await checkpoint(branch,id);
    const order = id === 'dual-controller' ? ['player1-ravager-a','player2-ravager-a','player1-ravager-b','player2-ravager-b'] : ['ravagers'];
    for (const pieceId of order) {
      const before = await branch.native.store.loadRoom(roomId(id,stage));
      const piece = before.envelope.state.pieces.find(row => row.id === pieceId);
      const domain = branch.runtime.enumerate(before.envelope.state).parameterDomains.find(row => row.actionType === 'set_corrosive_bile' && row.pieceId === pieceId);
      const payment = domain.sourceDomain.parameterSchema.paymentCardInstanceIds.choices[0];
      const params = { paymentCardInstanceIds: payment, placements: piece.models.map(model => ({ modelId: model.id,
        xMilliInches: id === 'dual-controller' ? piece.sideKey === 'player1' ? 14000 : 40000 : 12800,
        yMilliInches: Math.round(model.yInches * 1000) })) };
      await branch.native.commit({ roomId: roomId(id,stage), credential: credentials[piece.sideKey], operationKey: 'bile-' + pieceId,
        select: row => row.domainId === domain.domainId, parameters: () => params });
      await checkpoint(branch,id);
      await branch.native.commit({ roomId: roomId(id,stage), credential: credentials[piece.sideKey], operationKey: 'move-' + pieceId,
        select: row => row.actionType === 'move' && row.pieceId === pieceId, parameters: () => ({ leadingModelId: piece.models[0].id,
          path: [{ xMilliInches: Math.round((piece.models[0].xInches + (piece.sideKey === 'player1' ? -1 : 1)) * 1000),
            yMilliInches: Math.round(piece.models[0].yInches * 1000), elevation: 'ground', supportTerrainIds: [] }], placements: [] }) });
      await checkpoint(branch,id);
      await branch.native.commit({ roomId: roomId(id,stage), credential: credentials[piece.sideKey], operationKey: 'finish-' + pieceId,
        select: row => row.actionType === 'finish_activation', parameters: () => ({}) });
      await checkpoint(branch,id);
    }
    const current = await checkpoint(branch,id);
    await save(id + '/producer/result.json',{ revision: current.stateRevision,
      artifactStage: stage, checkpointRef: output + id + '/' + stage + '/checkpoint-r' + current.stateRevision + '.json', actualNativeProducer: true });
    return current.envelope.state;
  } finally { branch.close(); product.close(); }
}
function chooseParameters(domain) {
  const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
  if (schema.required.length === 0) return {};
  const field = schema.required[0];
  if (field === 'sourcePieceId') return { sourcePieceId: [...schema[field].enum].sort().at(-1) };
  const constraint = schema[field];
  if (Object.hasOwn(constraint, 'const')) return { [field]: structuredClone(constraint.const) };
  return { [field]: constraint.items ? constraint.items.enum.slice(0,constraint.maxItems) : constraint.enum[0] };
}
function semanticChoice(runtime,state) {
  const menu = runtime.enumerate(state);
  const domain = menu.parameterDomains.find(row => row.actionType === 'resolve_reaction_family_ability') || menu.parameterDomains[0];
  if (domain) return { domain, parameters: chooseParameters(domain) };
  assert.equal(menu.candidates.length,1,'expected unique automatic continuation');
  return { finite: Object.fromEntries(Object.entries(menu.candidates[0]).filter(([key]) => !['isEnabled','disabledReason','score','details'].includes(key))) };
}
function fixedResolve(runtime,initial) {
  let state = structuredClone(initial);
  const events = [];
  for (let step = 0; step < 160; step++) {
    if (state.corrosiveBilePhaseEndCompletedRound === 1) return { state, events };
    const choice = semanticChoice(runtime,state);
    const action = choice.domain ? runtime.instantiate(state,choice.domain,choice.parameters).action : choice.finite;
    const result = runtime.apply(state,action,{ chanceReveals: Array(action.chance?.count || 0).fill(1) });
    state = result.state;
    events.push(...result.events);
  }
  assert.fail('finite effect worklist did not complete');
}
await fs.mkdir(directory,{recursive:true});
const result = await runProductBoundaryCheck({ directory: path.join(directory,'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'corrosive-bile-producer/end-effect-order-source.json',
  contractVersion: 'T28-W3-07-corrosive-bile-phase-end-hits-v1',
}, steps: [
  { name: 'read', openProduct: sourceProduct, check: async context => {
    const old = await read(parent + 'corrosive-bile-producer/large/runtime.json');
    assert.equal(old.corrosiveBileDamageConsumerPending,true);
    const ref = await save('read.json',{ oldRuntimeVersion: old.runtimeVersion, sourcePayload: context.dataset.recordsByKey['army_units:ravager'].payload.upgrades[2],
      orderRef: parent + 'corrosive-bile-producer/end-effect-order-source.json', nativeFullMatchPhaseProgression: false });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'compile', repairRef: output + 'reaction-parameters-fixture-repair.json', openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const id of ids) {
      const cached = await saved(id + '/compiled.json');
      if (cached) {
        cases.push(cached);
        continue;
      }
      let state = await initialState(context,id);
      if (['shielded-target','dual-controller'].includes(id)) state = await produce(context,id,state);
      else state = structuredClone(state);
      state.phase = 'assault';
      for (const side of ['player1','player2']) state.players[side].passedPhases.assault = true;
      delete state.selectedRosterActivationWindow;
      const runtime = runtimeFor(context,state,id);
      assert.equal(runtime.descriptor.runtimeVersion, '3.28.0');
      const wrong = structuredClone(state);
      wrong.players.player1.passedPhases.assault = false;
      assert.equal(runtime.enumerate(wrong).candidates.some(row => row.actionType === 'begin_corrosive_bile_phase_end'), false);
      const control = fixedResolve(runtime,state);
      assert.equal(control.state.board.tokens.length,0);
      assert.equal(control.state.pendingCorrosiveBileEffects.length,0);
      const damage = control.events.filter(event => event.type === 'automatic_hits_damage');
      if (id === 'large-friendly') {
        assert.equal(damage.length,3);
        assert.ok(damage.every(event => event.stages.hits === 5 && event.stages.hitRolls.length === 0
          && event.stages.surgeRolls.length === 0));
        assert.equal(control.state.pieces.find(piece => piece.id === 'ravagers').currentModels,1);
        assert.equal(control.state.supplyLossLedger.entries.at(-1).causeKind,'friendly_special_ability_damage');
      }
      if (id === 'destroyed-source') assert.equal(damage.length,1);
      if (id === 'shielded-target') assert.equal(damage.find(event => event.targetId === 'immortals').stages.totalDamage,3);
      if (id === 'dual-controller') {
        assert.equal(damage.length,0);
        assert.deepEqual(control.events.filter(event => event.type === 'corrosive_bile_effect_complete').map(event => event.sourcePieceId),
          ['player2-ravager-b','player2-ravager-a','player1-ravager-b','player1-ravager-a']);
      }
      await save(id + '/fixed-control.json', {
        events: control.events,
        pieces: control.state.pieces.map(piece => ({ id: piece.id, currentModels: piece.currentModels,
          currentSupply: piece.currentSupply, damageMarker: piece.damageMarker })),
        actualNativeDice: false,
      });
      await registerScene(context,id,state,'end', {
        round: 1, phase: 'assault', atPhaseEndDeclared: true, bothPlayersPassed: true,
        historicalProducerRef: ['large-friendly','destroyed-source'].includes(id)
          ? parent + 'corrosive-bile-producer/' + (id === 'large-friendly' ? 'large' : 'small') + '/checkpoint-r3.json'
          : output + id + '/producer/result.json',
        sourceDestructionDeclared: id === 'destroyed-source', crossPhaseNative: false,
      });
      const value = { id, sourceEffectCount: state.pendingCorrosiveBileEffects.length, fixedControlPassed: true };
      await save(id + '/compiled.json',value);
      cases.push(value);
    }
    const ref = await save('compile.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef: output + 'finite-menu-fixture-repair.json', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const cached = await saved(id + '/consume.json');
      if (cached) {
        cases.push(cached);
        continue;
      }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id),branch.authority);
        await checkpoint(branch,id);
        for (let step = 0; step < 160; step++) {
          const current = await branch.native.store.loadRoom(roomId(id));
          if (current.envelope.state.pendingCorrosiveBileResolution?.stage === 'complete') break;
          const choice = semanticChoice(branch.runtime,current.envelope.state);
          const common = { roomId: roomId(id), credential: credentials[current.envelope.state.activeSideKey],
            operationKey: 'resolve-r' + current.stateRevision };
          if (choice.domain) {
            await branch.native.commit({ ...common, select: row => row.domainId === choice.domain.domainId,
              parameters: () => choice.parameters });
          } else {
            await branch.native.commit({ ...common, kind: 'finite',
              select: row => row.action.actionType === choice.finite.actionType });
          }
          await checkpoint(branch,id);
        }
        const current = await checkpoint(branch,id);
        const state = current.envelope.state;
        assert.equal(state.pendingCorrosiveBileResolution.stage,'complete');
        assert.equal(state.board.tokens.length,0);
        assert.equal(state.pendingOfficialAutomaticHits,undefined);
        assert.equal(state.pendingOfficialHitsPoolChoice,undefined);
        const events = state.log.flatMap(row => row.events || []);
        const damage = events.filter(event => event.type === 'automatic_hits_damage');
        assert.ok(damage.every(event => event.stages.hits === 5 && event.stages.hitRolls.length === 0
          && event.stages.surgeRolls.length === 0));
        const value = { id, revision: current.stateRevision, damage,
          order: events.filter(event => event.type === 'corrosive_bile_effect_complete').map(event => event.sourcePieceId),
          pieces: state.pieces.map(piece => ({ id: piece.id, currentModels: piece.currentModels,
            currentSupply: piece.currentSupply, damageMarker: piece.damageMarker })),
          sourceSurvivedRequirement: false, allTokensRemoved: true, actualNativeDice: true };
        await save(id + '/consume.json',value);
        cases.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('consume.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const cached = await saved(id + '/successor.json');
      if (cached) {
        cases.push(cached);
        continue;
      }
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id),branch.authority);
        const before = await branch.native.store.loadRoom(roomId(id));
        await branch.native.commit({ roomId: roomId(id), credential: credentials[before.envelope.state.activeSideKey],
          operationKey: 'close-phase-end', kind: 'finite',
          select: row => row.action.actionType === 'complete_corrosive_bile_phase_end' });
        const after = await checkpoint(branch,id);
        assert.equal(after.envelope.state.pendingCorrosiveBileResolution,undefined);
        assert.equal(after.envelope.state.corrosiveBilePhaseEndCompletedRound,1);
        assert.equal(branch.runtime.enumerate(after.envelope.state).candidates.some(row => row.actionType === 'begin_corrosive_bile_phase_end'),false);
        const value = { id, revision: after.stateRevision, phaseEndConsumerCompleted: true, fullMatchNextPhaseAdmission: false };
        await save(id + '/successor.json',value);
        cases.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', openProduct, check: async product => {
    const cases = [];
    for (const id of ids) {
      const stages = ['end'];
      if (['shielded-target','dual-controller'].includes(id)) stages.push(producerStage(id));
      for (const stage of stages) {
        const branch = await product.branch(id,stage);
        try {
          await branch.native.restoreDependencies(roomId(id,stage),branch.authority);
          const before = await branch.native.store.loadRoom(roomId(id,stage));
          const bundle = await branch.native.store.loadReplayBundle(roomId(id,stage));
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
          for (const file of files) {
            const expected = (await read(output + id + '/' + stage + '/' + file)).envelope;
            const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0,expected.stateRevision) });
            assert.equal(replay.ok,true,JSON.stringify(replay));
            assert.deepEqual(replay.envelope,expected);
          }
          assert.deepEqual(await branch.native.store.loadRoom(roomId(id,stage)),before);
          cases.push({ id, stage, receipts: receipts.length, checkpoints: files.length, replayExact: true });
        } finally { branch.close(); }
      }
    }
    const ref = await save('cold-recovery.json', { cases });
    return { evidenceRef: ref, checkpointRef: ref };
  } },
]});
console.log(JSON.stringify({ status: result.status, passed: Object.keys(result.passed), failures: result.failures }));
if (result.status !== 'passed') process.exitCode = 1;

if (result.status === 'passed' && process.argv.includes('--entry-default')) {
  const context = await sourceProduct();
  const legacy = (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle;
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide: candidates('shielded-target'),
    legacyDisclosurePolicy: legacy, characteristicDefinitionIds: definitionIds,
    includeCorrosiveBile: true, includeCorrosiveBileDamage: true });
  const qualified = (await read(output + 'outside-reactions/end-r2/authority.json')).state;
  assert.deepEqual(setup.state.officialCorrosiveBileDamagePolicy, qualified.officialCorrosiveBileDamagePolicy);
  assert.deepEqual(setup.state.officialFaqReactionPolicy, qualified.officialFaqReactionPolicy);
  await save('entry-default.json', { actualRosterFactoryInvoked: true, latestDamagePolicyDefault: true,
    matchesQualifiedNativeSource: output + 'outside-reactions/end-r2/authority.json' });
  console.log('current Roster default matches qualified Native policy');
}

if (result.status === 'passed' && process.argv.includes('--legacy-control')) {
  const legacy = await runProductBoundaryCheck({ directory: path.join(directory,'legacy-control'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output+'read.json',
    contractVersion: 'T28-W3-07-corrosive-bile-hits-source-legacy-v1',
  }, steps: [{ name: 'coldRecovery', repairRef: output + 'legacy-options-fixture-repair.json', openProduct: async () => ({}), check: async () => {
    const cases = [];
    for (const spec of [
      { source: 'hits-armour-reaction/last', registry: 'hits-armour-reaction', roomId: 'wave3-hits-armour-reaction-last',
        options: { definitionIds: ['unit:zeratul/shadow-strike-combat-phase@1'], includeHits: true, includeMelee: true, includeArmourReactions: true } },
      { source: 'corrosive-bile-producer/large', registry: 'corrosive-bile-producer', roomId: 'wave2-corrosive-bile-producer-large',
        purpose: 'area_ability_component', options: { definitionIds } },
    ]) {
      const folder = path.join(root,parent,spec.source);
      await fs.access(path.join(folder,'room.sqlite'));
      const product = registry(path.join(root,parent,spec.registry));
      let native;
      try {
        const authority = await read(parent+spec.source+'/authority.json');
        const context = await product.resolver.resolve({ releaseId: authority.releaseId, purpose: spec.purpose || 'ability_component' });
        const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: structuredClone(authority.state), ...spec.options });
        assert.deepEqual(runtime.descriptor,await read(parent+spec.source+'/runtime.json'));
        native = openWave3EngineeringRoomV1({ directory: folder, filename: 'room.sqlite',
          rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context,runtime }) });
        await native.restoreDependencies(spec.roomId,authority);
        const before = await native.store.loadRoom(spec.roomId);
        const bundle = await native.store.loadReplayBundle(spec.roomId);
        const receipts = bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
        const files = (await fs.readdir(folder)).filter(name=>/^checkpoint-r\d+\.json$/u.test(name));
        assert.ok(files.length>0);
        for (const file of files) {
          const expected = (await read(parent+spec.source+'/'+file)).envelope;
          const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0,expected.stateRevision) });
          assert.equal(replay.ok,true,JSON.stringify(replay));assert.deepEqual(replay.envelope,expected);
        }
        assert.deepEqual(await native.store.loadRoom(spec.roomId),before);
        cases.push({ source: spec.source, receipts: receipts.length, checkpoints: files.length, descriptorExact: true, replayExact: true });
      } finally { native?.close(); product.close(); }
    }
    const ref=await save('legacy-control.json',{cases});return{evidenceRef:ref,checkpointRef:ref};
  } }] });
  console.log(JSON.stringify({legacyStatus:legacy.status,failures:legacy.failures}));
  if(legacy.status!=='passed')process.exitCode=1;
}

if (result.status === 'passed' && process.argv.includes('--outside-reactions')) {
  const id = 'outside-reactions';
  const outside = await runProductBoundaryCheck({ directory: path.join(directory, 'outside-reactions-verification'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'shielded-target/end/authority.json',
    contractVersion: 'T28-W3-07-corrosive-bile-outside-activation-reactions-v1',
  }, steps: [
    { name: 'compile', openProduct: sourceProduct, check: async context => {
      let state = structuredClone((await read(output + 'shielded-target/end/authority.json')).state);
      state.officialCorrosiveBileDamagePolicy = createOfficialCorrosiveBileDamagePolicyV1({ context,
        source: state.officialCorrosiveBileSourceBundle, outsideActivationReactions: true });
      state = projectOfficialFaqReactionStateV13(state, OFFICIAL_FAQ_REACTION_POLICY_V13);
      state.firstPlayerSideKey = 'player2';
      const runtime = runtimeFor(context, state, id);
      assert.equal(runtime.descriptor.runtimeVersion, '3.30.0');
      const invalid = structuredClone(state); delete invalid.officialFaqReactionPolicy;
      assert.throws(() => runtimeFor(context, invalid), /CORROSIVE_BILE_OUTSIDE_REACTION_POLICY_REQUIRED/);
      await registerScene(context, id, state, endStage(id), { phase: 'assault', round: 1, atPhaseEndDeclared: true,
        sourceAuthorityRef: output + 'shielded-target/end/authority.json', firstPlayerMarkerDeclared: 'player2',
        sourceSideKey: 'player1', crossPhaseNative: false });
      const ref = await save(id + '/compiled.json', { runtimeVersion: '3.30.0', missingFaqPolicyRejected: true });
      return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'consume', repairRef: output + 'outside-priority-source-repair.json', openProduct: async () => {
      if (!await saved(id + '/end-r2/authority.json')) {
        const context = await sourceProduct();
        const original = (await read(output + id + '/end/checkpoint-r2.json')).envelope;
        await registerScene(context, id, structuredClone(original.state), 'end-r2', {
          phase: 'assault', round: 1, atPhaseEndDeclared: true,
          sourceCheckpointRef: output + id + '/end/checkpoint-r2.json', sourceStateHash: original.stateHash,
          excludedBadSuccessorRef: output + id + '/end/checkpoint-r3.json',
          alreadyPassedBeginAndSelectionReused: true, repairRef: output + 'outside-priority-source-repair.json' });
      }
      return openProduct();
    }, check: async product => {
      const branch = await product.branch(id);
      try {
        const credentials = await branch.native.create(roomId(id), branch.authority);
        await checkpoint(branch,id);
        const windows = [];
        for (let step = 0; step < 64; step++) {
          const current = await branch.native.store.loadRoom(roomId(id));
          if (current.envelope.state.corrosiveBilePhaseEndCompletedRound === 1) break;
          const window = current.envelope.state.pendingOfficialReactionWindow;
          if (window) {
            assert.equal(window.timing, 'outside_activation');
            assert.equal(window.activationId, null);
            assert.deepEqual(window.prioritySideKeys, ['player2','player1']);
            windows.push({ triggerHash: window.triggerHash, timing: window.timing, activationId: window.activationId,
              priority: window.prioritySideKeys, owner: current.envelope.state.activeSideKey });
          }
          const choice = semanticChoice(branch.runtime,current.envelope.state);
          const common = { roomId: roomId(id), credential: credentials[current.envelope.state.activeSideKey],
            operationKey: 'outside-r' + current.stateRevision };
          if (choice.domain) await branch.native.commit({ ...common, select: row => row.domainId === choice.domain.domainId,
            parameters: () => choice.parameters });
          else await branch.native.commit({ ...common, kind: 'finite', select: row => row.action.actionType === choice.finite.actionType });
          await checkpoint(branch,id);
        }
        const after = await checkpoint(branch,id);
        assert.equal(after.envelope.state.corrosiveBilePhaseEndCompletedRound,1);
        assert.ok(windows.length > 0);
        const events = after.envelope.state.log.flatMap(row => row.events || []);
        const resolved = events.filter(event => event.type === 'reaction_ability_resolved');
        assert.equal(resolved.length,1);
        const ref = await save(id + '/consume.json', { revision: after.stateRevision, windows,
          outsideActivationPhaseLimitWitness: resolved, phaseEndCompleted: true,
          damage: events.filter(event => event.type === 'automatic_hits_damage'), actualNativeDice: true });
        return { evidenceRef: ref, checkpointRef: output + id + '/' + branch.stage + '/checkpoint-r' + after.stateRevision + '.json' };
      } finally { branch.close(); }
    } },
    { name: 'coldRecovery', openProduct, check: async product => {
      const branch = await product.branch(id);
      try {
        await branch.native.restoreDependencies(roomId(id),branch.authority);
        const before = await branch.native.store.loadRoom(roomId(id));
        const bundle = await branch.native.store.loadReplayBundle(roomId(id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        const files = (await fs.readdir(branch.folder)).filter(name => /^checkpoint-r\d+\.json$/u.test(name));
        for (const file of files) {
          const expected = (await read(output + id + '/' + branch.stage + '/' + file)).envelope;
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0,expected.stateRevision) });
          assert.equal(replay.ok,true,JSON.stringify(replay)); assert.deepEqual(replay.envelope,expected);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(id)),before);
        const ref = await save(id + '/cold-recovery.json', { receipts: receipts.length, checkpoints: files.length, replayExact: true });
        return { evidenceRef: ref, checkpointRef: ref };
      } finally { branch.close(); }
    } },
  ] });
  console.log(JSON.stringify({ outsideReactionStatus: outside.status, failures: outside.failures }));
  if (outside.status !== 'passed') process.exitCode = 1;
}
