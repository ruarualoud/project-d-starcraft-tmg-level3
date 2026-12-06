import { projectOfficialSelectedRosterArmourReactionContextV1 } from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import { createOfficialDodgeResolutionKernelV1, resolveOfficialDodgeTransferCountsV1,
  OFFICIAL_GUARDIAN_SHELL_DODGE_SOURCE, OFFICIAL_POWER_FIELD_SOURCE_RECORD_HASH }
  from '../packages/rule-atoms/official-dodge-resolution-kernel-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import { OFFICIAL_FAQ_REACTION_POLICY_V13 } from '../packages/rule-atoms/official-faq-reaction-policy-v13.mjs';
import { OFFICIAL_IMPACT_ALLOCATION_POLICY_V13 } from '../packages/rule-atoms/official-impact-allocation-policy-v13.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createOfficialReleaseResolverV2, createOfficialReleaseManifestV2, bindOfficialReleaseRulesRuntimeV2 }
  from '../packages/source-data/official-release-context-v2.mjs';
import { createSqliteOfficialReleaseStoreV1 } from '../packages/source-data/sqlite-official-release-store-v1.mjs';
import { createOfficialReleaseRosterStateV2, refreshOfficialReleaseRosterDerivedStateV2 }
  from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { createOfficialCharacteristicStatusComponentRuntimeV2 }
  from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import { OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13 }
  from '../packages/rule-atoms/official-template-batch-order-policy-v13.mjs';
import { createWave3ComponentEngineeringAuthorityV1, openWave3EngineeringRoomV1 }
  from './support/wave3-room-boundary-fixture-v1.mjs';
import { runProductBoundaryCheck } from './lib/product-boundary-check.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = 'build/ticket-28-wave2-capabilities-20261113-v1/';
const output = parent + 'robotics-plasma-shields/';
const directory = path.join(root, output);
const roomId = id => 'wave2-robotics-plasma-' + id;
const releaseId = id => 'wave3-robotics-plasma-' + id + '-v1';
const repairRef = process.argv.find(arg => arg.startsWith('--repair-ref='))?.slice(13);
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const plasmaId = 'card:robotics_facility/plasma-shields-any@1';
const specs = [
  { id: 'numeric-use', kind: 'numeric', actorRecord: 'goliath', actorId: 'actor', use: true },
  { id: 'numeric-pass', kind: 'numeric', actorRecord: 'goliath', actorId: 'actor', use: false },
  { id: 'template', kind: 'template', actorRecord: 'siege_tank', actorId: 'tank-1', use: true },
  { id: 'melee', kind: 'melee', actorRecord: 'immortal', actorId: 'actor', use: true },
  { id: 'hits', kind: 'hits', actorRecord: 'zeratul', actorId: 'actor', use: true },
  { id: 'impact', kind: 'impact', actorRecord: 'immortal', actorId: 'actor', use: true },
];
async function save(name, value) { await atomicWrite(path.join(directory, name), JSON.stringify(value, null, 2) + '\n'); return output + name; }
function registry(folder = directory) {
  const store = createSqliteOfficialReleaseStoreV1({ filename: path.join(folder, 'releases.sqlite') });
  return { resolver: createOfficialReleaseResolverV2({ store, loadArtifact: read }), close: () => store.close() };
}
async function sourceProduct() {
  const product = registry(path.join(root, parent, 'tank-coordinated-strike'));
  try { return await product.resolver.resolve({ releaseId: 'wave3-tank-coordinated-strike-source-projection-v1', purpose: 'area_ability_component' }); }
  finally { product.close(); }
}
function runtimeFor(context, state) {
  const template = state.pieces.some(row => row.sideKey === 'player1' && row.officialUnitRecordKey === 'army_units:siege_tank');
  const combat = state.phase === 'combat';
  const impact = Boolean(state.officialMeleeFamilySourceBundle);
  return createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: state,
    definitionIds: state.officialCharacteristicStatusFamilySourceBundle?.definitionIds || [],
    includeRanged: !combat && !impact, includeTemplateAttacks: template, includeTemplateBatchOrder: template,
    includePrecisionChoices: !combat && !impact, includeArmourChoices: !combat && !impact,
    includeMelee: combat || impact, includeHits: state.officialCharacteristicStatusFamilySourceBundle?.routes.some(row => row.effectKind === 'automatic_hits_engaged') === true,
    includeArmourReactions: true });
}
async function sceneFor(context, spec) {
  const base = (await read(parent + 'tank-coordinated-strike/source-projection/authority.json')).state;
  const protossActor = ['immortal', 'zeratul'].includes(spec.actorRecord);
  const candidatesBySide = {
    player1: { sideKey: 'player1', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:' + (spec.actorRecord === 'zeratul' ? 'nerazim' : protossActor ? 'khalai' : 'terran_armed_forces'),
      tacticalCardRecordKeys: spec.actorRecord === 'zeratul' ? [] : [protossActor ? 'tactical_cards:robotics_facility' : 'tactical_cards:factory__tech_lab_'],
      units: [{ unitInstanceId: spec.actorId, recordKey: 'army_units:' + spec.actorRecord, compositionKind: 'small',
        upgrades: spec.kind === 'template' ? [{ upgradeName: 'Mode Transformation' }] : [] }] },
    player2: { sideKey: 'player2', scaleId: 'Standard', mineralBudget: 2000,
      factionRecordKey: 'tactical_cards:khalai', tacticalCardRecordKeys: ['tactical_cards:robotics_facility'], units: [
        { unitInstanceId: 'target', recordKey: 'army_units:immortal', compositionKind: 'small', upgrades: [] },
        { unitInstanceId: 'rear-enemy', recordKey: 'army_units:zealot', compositionKind: 'small', upgrades: [] }] },
  };
  const definitions = spec.kind === 'template' ? ['unit:siege_tank/mode-transformation-movement-phase@1']
    : spec.kind === 'hits' ? ['unit:zeratul/shadow-strike-combat-phase@1'] : [];
  const setup = createOfficialReleaseRosterStateV2({ context, candidatesBySide,
    legacyDisclosurePolicy: (await read('build/ticket-28-wave3-release-context-20261112-v1/native-authority.json')).state.officialRosterDisclosureDataBundle,
    ...(definitions.length ? { characteristicDefinitionIds: definitions } : {}), canonicalResourceTypes: true,
    includeMelee: ['melee', 'hits', 'impact'].includes(spec.kind),
    ...(['melee', 'hits'].includes(spec.kind) ? { meleeWeaponDefinitionIds: [spec.kind === 'hits'
      ? 'unit:zeratul/master-warp-blade-combat-phase@1' : 'unit:immortal/stomp-combat-phase@1'] } : {}),
    ...(spec.kind === 'impact' ? { meleeModifierDefinitionIds: ['unit:immortal/devastating-charge-assault-phase@1'] } : {}),
    reactionDefinitionIds: [plasmaId], includeShieldedLifecycle: true,
    ...(spec.kind === 'template' ? { blastTemplateGeometryAsset: base.officialBlastTemplateGeometryAsset,
      includeTemplateBatchOrder: true, templateBatchOrderPolicy: OFFICIAL_TEMPLATE_ADAPTIVE_BATCH_ORDER_POLICY_V13 } : {}) });
  const fields = ['board', 'officialDeploymentGeometryBinding', 'officialDeploymentGeometryDataBundle', 'engagementScale',
    'armyBuildingEngagementScale', 'officialMissionRuntimeDescriptor', 'supplyLossLedger', 'officialModelGapTransitPolicy',
    'officialBattlefieldTokenMarkerRulesDataBundle', 'officialBattlefieldTokenMarkerRegistry', 'officialStatusStayInPlayDataBundle'];
  const phase = ['melee', 'hits'].includes(spec.kind) ? 'combat' : 'assault';
  let state = { ...Object.fromEntries(fields.filter(key => base[key] !== undefined).map(key => [key, structuredClone(base[key])])),
    ...setup.state, round: 1, phase, activeSideKey: 'player1', firstPlayerSideKey: 'player1', log: [],
    phaseFirstActorByRound: { ['1:' + phase]: { round: 1, phase, chosenFirstActorSideKey: 'player1' } },
    officialFaqReactionPolicy: structuredClone(OFFICIAL_FAQ_REACTION_POLICY_V13),
    ...(spec.kind === 'impact' ? { officialImpactAllocationPolicy: structuredClone(OFFICIAL_IMPACT_ALLOCATION_POLICY_V13) } : {}) };
  state.board.tokens = []; state.board.markers = []; state.board.effectMarkers = [];
  const actor = state.pieces.find(row => row.id === spec.actorId); const target = state.pieces.find(row => row.id === 'target');
  const radiusSum = (actor.models[0].baseWidthInches + target.models[0].baseWidthInches) / 2;
  const targetX = ['melee', 'hits', 'impact'].includes(spec.kind) ? 10 + radiusSum + (spec.kind === 'impact' ? 1.5 : 0.5) : 18.5;
  for (const piece of state.pieces) {
    piece.isOnField = true; piece.isInReserves = false;
    piece.models.forEach((model, index) => Object.assign(model, { isOnField: true,
      xInches: (piece.id === spec.actorId ? 10 : piece.id === 'target' ? targetX : 44) + index % 3 * 1.3,
      yInches: (piece.id === 'rear-enemy' ? 26 : 10) + Math.floor(index / 3) * 1.3 }));
  }
  if (spec.kind === 'template') actor.statuses.push(...structuredClone((await read(parent + 'tank-coordinated-strike/source/checkpoint-r1.json')).envelope.state.pieces.find(row => row.id === 'tank-1').statuses));
  state = refreshOfficialReleaseRosterDerivedStateV2({ context, state });
  return { state, candidatesBySide, phaseAndPositionsDeclared: true, fullRosterSpend: false, fullMatch: false,
    budget: 2000, modelCalls: 0, modeSourceRef: spec.kind === 'template' ? parent + 'tank-coordinated-strike/source/checkpoint-r1.json' : null };
}
async function registerScene(context, spec, scene) {
  const runtime = runtimeFor(context, scene.state); const descriptorRef = await save(spec.id + '/runtime.json', runtime.descriptor);
  const product = registry();
  try {
    const manifest = context.manifest;
    product.resolver.register(createOfficialReleaseManifestV2({ releaseId: releaseId(spec.id), dataset: context.dataset, snapshot: context.snapshot,
      sourceRevision: await read(manifest.source.sourceRevisionRef), datasetRef: manifest.source.datasetRef, snapshotRef: manifest.source.snapshotRef,
      sourceRevisionRef: manifest.source.sourceRevisionRef, referenceSources: manifest.source.references, sourcePolicy: manifest.source.policy,
      components: { ...manifest.components, rulesRuntime: { ref: descriptorRef, version: runtime.descriptor.runtimeVersion,
        integrity: { field: 'runtimeHash', value: runtime.descriptor.runtimeHash } } } }));
    const resolved = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const { state, ...scenario } = scene;
    await save(spec.id + '/authority.json', createWave3ComponentEngineeringAuthorityV1({ context: resolved, state, scenario }));
  } finally { product.close(); }
}
async function openProduct() {
  const product = registry();
  return { ...product, async branch(spec) {
    const authority = await read(output + spec.id + '/authority.json');
    const context = await product.resolver.resolve({ releaseId: releaseId(spec.id), purpose: 'area_ability_component' });
    const runtime = runtimeFor(context, authority.state);
    assert.deepEqual(runtime.descriptor, await read(output + spec.id + '/runtime.json'));
    const native = openWave3EngineeringRoomV1({ directory: path.join(directory, spec.id), filename: 'room.sqlite',
      rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
    return { spec, authority, context, runtime, native, close: () => native.close() };
  } };
}
async function checkpoint(branch) {
  const current = await branch.native.store.loadRoom(roomId(branch.spec.id));
  await save(branch.spec.id + '/checkpoint-r' + current.stateRevision + '.json', { envelope: current.envelope }); return current;
}
async function invoke(branch, credentials, key, select, parameters, kind = 'parameterized', actorSide = null) {
  const current = await checkpoint(branch);
  const result = await branch.native.commit({ roomId: roomId(branch.spec.id), credential: credentials[actorSide || current.envelope.state.activeSideKey],
    operationKey: key, select, parameters, kind }); await checkpoint(branch); return result;
}
function hasPending(state) {
  return Boolean(state.pendingOfficialReactionWindow || state.pendingOfficialRangedPrecisionChoice
    || state.pendingOfficialBlastTemplateAttack || state.pendingCurrentProductRangedCasualtyChoice
    || state.pendingOfficialMeleePoolChoice || state.pendingOfficialAutomaticHits || state.pendingAction);
}
async function settle(branch, credentials) {
  for (let index = 0; index < 40; index++) {
    const current = await checkpoint(branch); const state = current.envelope.state;
    if (!hasPending(state)) return current;
    const menu = branch.runtime.enumerate(state);
    if (state.pendingOfficialReactionWindow) {
      const use = branch.spec.use && state.activeSideKey === 'player2';
      const chosen = menu.parameterDomains.find(row => use ? row.definitionId === plasmaId : row.actionType === 'pass_reaction_family_window');
      assert.ok(chosen);
      if (use) {
        await save(branch.spec.id + '/reaction-checkpoint.json', { envelope: current.envelope });
        await invoke(branch, credentials, 'reaction-r' + current.stateRevision, row => row.domainId === chosen.domainId,
          () => ({ paymentCardInstanceIds: chosen.sourceDomain.parameterSchema.paymentCardInstanceIds.const }));
      } else await invoke(branch, credentials, 'pass-r' + current.stateRevision, row => row.domainId === chosen.domainId, () => ({}));
      continue;
    }
    if (menu.parameterDomains.length) {
      const domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
      const field = schema.required[0]; const parameter = schema[field] || schema.properties?.[field];
      const value = parameter.items ? (parameter.items.enum || []).slice(0, parameter.maxItems ?? parameter.minItems ?? 0) : parameter.enum[0];
      if (field === 'convertedFailedArmourDieIndices') {
        assert.ok(parameter.maxItems <= 1);
        await save(branch.spec.id + '/tough-r' + current.stateRevision + '.json', { envelope: current.envelope });
      }
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, row => row.domainId === domain.domainId, () => ({ [field]: value }));
    } else {
      assert.equal(menu.candidates.length, 1);
      await invoke(branch, credentials, 'settle-r' + current.stateRevision, () => true, null, 'finite');
    }
  }
  assert.fail('bounded Plasma continuation did not settle');
}
function chargeParameters(state) {
  return { leadingModelId: state.pieces.find(row => row.id === 'actor').models[0].id,
    targets: [{ unitId: 'target', modelId: state.pieces.find(row => row.id === 'target').models[0].id }] };
}
function resolveChargeParameters(state) {
  const actor = state.pieces.find(row => row.id === 'actor'); const target = state.pieces.find(row => row.id === 'target');
  const contactX = Math.round(target.models[0].xInches * 1000) - Math.round(target.models[0].baseWidthInches * 500) - Math.round(actor.models[0].baseWidthInches * 500);
  return { outcome: 'success', path: [{ xMilliInches: contactX, yMilliInches: 10000, elevation: 'ground', supportTerrainIds: [] }], placements: [] };
}
async function start(branch, credentials) {
  const spec = branch.spec;
  if (spec.kind === 'impact') {
    for (const [type, parameters] of [['charge', chargeParameters], ['resolve_charge', resolveChargeParameters]]) {
      const current = await checkpoint(branch);
      await invoke(branch, credentials, type, row => row.actionType === type, () => parameters(current.envelope.state));
    }
    await invoke(branch, credentials, 'impact', row => row.actionType === 'resolve_impact', domain => ({
      allocations: domain.sourceDomain.parameterSchema.eligibleModels.map(model => ({ modelId: model.modelId, targetUnitId: 'target', dice: model.impactDice })) }));
  } else if (spec.kind === 'hits') {
    await invoke(branch, credentials, 'shadow', row => row.abilityName === 'Shadow Strike',
      domain => ({ activeUnitId: spec.actorId, paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.enum[0] }));
    const current = await checkpoint(branch);
    const menu = branch.runtime.enumerate(current.envelope.state);
    if (!hasPending(current.envelope.state)) assert.fail('Shadow Strike did not create HITS parent');
  } else {
    const parameters = spec.kind === 'template' ? { primaryTargetUnitId: 'target', primaryTargetModelId: 'target-model-1' }
      : spec.kind === 'melee' ? { closeRanksMode: 'decline', allocations: [{ targetUnitId: 'target', dice: 3 }] } : { targetUnitId: 'target' };
    await invoke(branch, credentials, 'attack', row => row.pieceId === spec.actorId
      && row.actionType === (spec.kind === 'template' ? 'blast_template_attack' : spec.kind === 'melee' ? 'fight' : 'ranged_attack')
      && (spec.kind !== 'numeric' || row.weaponName === 'Autocannon'), () => parameters);
  }
}
if (process.argv.includes('--math-only')) {
  let comparedCases = 0;
  for (let hits = 0; hits <= 18; hits++) {
    for (let surge = 0; surge <= 6; surge++) {
      for (let critical = 0; critical <= 4; critical++) {
        for (let reduction = 0; reduction <= 3; reduction++) {
          const actual = resolveOfficialDodgeTransferCountsV1({ armourPoolDice: hits, reduction, transferRequests: [
            { effectAtomId: 'attack-effect:surge-armour-bypass-v1', requestedDice: surge },
            { effectAtomId: 'attack-effect:critical-hit-v1', requestedDice: critical },
          ] });
          const before = Math.min(hits, surge + critical);
          assert.equal(actual.transferDiceBeforeDodge, before);
          assert.equal(actual.dodgeReductionApplied, Math.min(before, reduction));
          assert.equal(actual.transferredDamagePoolDice, Math.max(0, before - reduction));
          assert.equal(actual.remainingArmourPoolDice, hits - actual.transferredDamagePoolDice);
          comparedCases++;
        }
      }
    }
  }
  const kernel = createOfficialDodgeResolutionKernelV1();
  const input = { armourPoolDice: 7, targetDodge: { present: true, reduction: 2,
    source: OFFICIAL_GUARDIAN_SHELL_DODGE_SOURCE, sourceRecordHash: OFFICIAL_POWER_FIELD_SOURCE_RECORD_HASH,
    abilityName: 'Guardian Shell', duration: 'this_armour_roll' }, transferRequests: [
      { effectAtomId: 'attack-effect:surge-armour-bypass-v1', requestedDice: 3 },
      { effectAtomId: 'attack-effect:critical-hit-v1', requestedDice: 2 },
    ] };
  const receipt = kernel.resolve(kernel.plan(input));
  assert.equal(kernel.verifyReceipt(receipt), true);
  assert.equal(receipt.transferredDamagePoolDice, 3);
  assert.equal(receipt.remainingArmourPoolDice, 4);
  assert.throws(() => kernel.plan({ ...input, targetDodge: { ...input.targetDodge, source: 'Plasma Shields' } }), /DODGE_SOURCE/);
  await fs.mkdir(directory, { recursive: true });
  await save('dodge-math-control.json', { comparedCases, receipt, legacySourceValidationPreserved: true,
    sharedSurgeCriticalReductionBudget: true, modelCalls: 0 });
  console.log(JSON.stringify({ gate: 'plasma-dodge-shared-math', comparedCases, status: 'passed' }));
  process.exit(0);
}

function verifyReactionSourceBinding(proof) {
  const validProjection = projectOfficialSelectedRosterArmourReactionContextV1(proof.state, proof.action,
    { abilityModifiers: {} }, { beforeArmourReactionTriggerHash: proof.triggerHash });
  assert.equal(validProjection.abilityModifiers.tough, 1); assert.equal(validProjection.abilityModifiers.dodge, 1);
  for (const field of ['sourceInstanceId', 'sourceFeatureHash']) {
    const forged = structuredClone(proof.state);
    const resolution = forged.officialReactionResolutionHistory.find(row => row.triggerHash === proof.triggerHash);
    const effect = resolution.effects.find(row => row.definitionId === plasmaId);
    effect[field] = 'invented';
    effect.effectHash = hash(Object.fromEntries(Object.entries(effect).filter(([key]) => key !== 'effectHash')));
    resolution.resolutionHash = hash(Object.fromEntries(Object.entries(resolution).filter(([key]) => key !== 'resolutionHash')));
    assert.throws(() => projectOfficialSelectedRosterArmourReactionContextV1(forged, proof.action,
      { abilityModifiers: {} }, { beforeArmourReactionTriggerHash: proof.triggerHash }), /ARMOUR_REACTION_BINDING_INVALID/);
  }
}

if (process.argv.includes('--binding-only')) {
  const product = await openProduct();
  try {
    const spec = specs[0]; const branch = await product.branch(spec);
    try {
      const before = await branch.native.store.loadRoom(roomId(spec.id));
      const initial = (await read(output + spec.id + '/checkpoint-r0.json')).envelope.state;
      const { proof } = fixedAttack(branch.runtime, initial, spec, true, 6);
      verifyReactionSourceBinding(proof);
      assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
      await save('source-binding-control.json', { validCardProjection: { tough: 1, dodge: 1 },
        forgedFieldsRejected: ['sourceInstanceId', 'sourceFeatureHash'], rehashedForgeryRejected: true,
        sourceRef: output + spec.id + '/checkpoint-r0.json', noRoomMutation: true,
        scope: 'fixed_dice_readonly_product_attack_and_actual_resolution_binding', modelCalls: 0 });
    } finally { branch.close(); }
  } finally { product.close(); }
  console.log(JSON.stringify({ gate: 'plasma-source-binding', status: 'passed' }));
  process.exit(0);
}

await fs.mkdir(directory, { recursive: true });
const result = await runProductBoundaryCheck({ directory: path.join(directory, 'verification'), identity: {
  factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
  factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: parent + 'tank-coordinated-strike/source/checkpoint-r1.json',
  contractVersion: 'T28-W3-07-Plasma-Shields-multi-channel-v1',
}, steps: [
  { name: 'compile', repairRef, openProduct: sourceProduct, check: async context => {
    const cases = [];
    for (const spec of specs) {
      const scene = await sceneFor(context, spec); const runtime = runtimeFor(context, scene.state);
      assert.equal(runtime.descriptor.runtimeVersion, '3.58.0');
      const route = runtime.reactionBundle.routes.find(row => row.definitionId === plasmaId);
      assert.deepEqual(route.requiredTargetTags, ['mechanical', 'ground']);
      assert.equal(route.tough, 1); assert.equal(route.dodge, 1); assert.equal(route.requiresShielded, true);
      const before = structuredClone(scene.state); runtime.enumerate(scene.state); assert.deepEqual(scene.state, before);
      await registerScene(context, spec, scene); cases.push({ id: spec.id, route });
    }
    const ref = await save('compile.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'consume', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      try { cases.push(await read(output + spec.id + '/consumed.json')); continue; } catch (error) { if (error.code !== 'ENOENT') throw error; }
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        const current = await checkpoint(branch);
        if (current.stateRevision === 0) await start(branch, credentials);
        const after = await settle(branch, credentials);
        const uses = (after.envelope.state.officialReactionHistory || []).filter(row => row.abilityName === 'Plasma Shields');
        assert.ok(uses.length <= 1); if (!spec.use) assert.equal(uses.length, 0);
        const effects = (after.envelope.state.officialReactionResolutionHistory || []).flatMap(row => row.effects).filter(row => row.definitionId === plasmaId);
        assert.equal(effects.length, uses.length);
        for (const effect of effects) { assert.equal(effect.tough, 1); assert.equal(effect.dodge, 1); assert.equal(effect.sourcePieceId, null); }
        const value = { id: spec.id, revision: after.stateRevision, observedReactionUses: uses.length, effects,
          zeroArmourMaySkipReaction: true, attackSettled: true, modelCalls: 0 };
        await save(spec.id + '/consumed.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    assert.equal(cases.find(row => row.id === 'hits').observedReactionUses, 1);
    const ref = await save('consume.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'successor', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      try { cases.push(await read(output + spec.id + '/successor.json')); continue; } catch (error) { if (error.code !== 'ENOENT') throw error; }
      const branch = await product.branch(spec);
      try {
        const credentials = await branch.native.create(roomId(spec.id), branch.authority);
        if (spec.kind === 'hits') {
          const current = await checkpoint(branch);
          assert.equal(current.envelope.state.activeSideKey, 'player1');
          assert.equal(current.envelope.state.selectedRosterActivationWindow.stage, 'before_action');
          await invoke(branch, credentials, 'ordinary-fight', row => row.actionType === 'fight' && row.pieceId === spec.actorId,
            domain => ({ closeRanksMode: 'decline', allocations: [{ targetUnitId: 'target', dice: 4 }],
              ...(domain.sourceDomain.parameterSchema.required.includes('surgeTargetUnitId') ? { surgeTargetUnitId: 'target' } : {}) }));
          await settle(branch, credentials);
        }
        const current = await checkpoint(branch);
        if (current.envelope.state.pendingCurrentProductRangedSequence) await invoke(branch, credentials, 'finish-sequence', row => row.action.actionType === 'finish_ranged_attack_sequence', null, 'finite');
        await invoke(branch, credentials, 'finish', row => row.actionType === 'finish_activation' && row.pieceId === spec.actorId, () => ({}));
        const after = await checkpoint(branch); assert.equal(after.envelope.state.activeSideKey, 'player2');
        const value = { id: spec.id, revision: after.stateRevision, events: after.envelope.state.log.flatMap(row => row.events || []),
          originalActivationCompleted: true, nextPlayer: 'player2', modelCalls: 0 };
        await save(spec.id + '/successor.json', value); cases.push(value);
      } finally { branch.close(); }
    }
    const ref = await save('successor.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
  { name: 'coldRecovery', repairRef, openProduct, check: async product => {
    const cases = [];
    for (const spec of specs) {
      const branch = await product.branch(spec);
      try {
        const before = await branch.native.store.loadRoom(roomId(spec.id)); await branch.native.restoreDependencies(roomId(spec.id), branch.authority);
        const bundle = await branch.native.store.loadReplayBundle(roomId(spec.id));
        const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
        for (let revision = 0; revision <= before.stateRevision; revision++) {
          const replay = branch.native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
          assert.equal(replay.ok, true, JSON.stringify(replay));
          assert.deepEqual(replay.envelope, (await read(output + spec.id + '/checkpoint-r' + revision + '.json')).envelope);
        }
        assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
        cases.push({ id: spec.id, receipts: receipts.length, checkpoints: before.stateRevision + 1, allEnvelopesExact: true });
      } finally { branch.close(); }
    }
    const ref = await save('cold-recovery.json', cases); return { evidenceRef: ref, checkpointRef: ref };
  } },
] });
console.log(JSON.stringify({ gate: 'robotics-plasma-shields', status: result.status, failures: result.failures.length }));

function fixedChoice(runtime, state, use) {
  const menu = runtime.enumerate(state);
  let domain;
  if (state.pendingOfficialReactionWindow) {
    domain = menu.parameterDomains.find(row => use && state.activeSideKey === 'player2'
      ? row.definitionId === plasmaId : row.actionType === 'pass_reaction_family_window');
    assert.ok(domain);
    return runtime.instantiate(state, domain, domain.definitionId === plasmaId
      ? { paymentCardInstanceIds: domain.sourceDomain.parameterSchema.paymentCardInstanceIds.const } : {}).action;
  }
  if (!menu.parameterDomains.length) {
    assert.equal(menu.candidates.length, 1);
    return Object.fromEntries(Object.entries(menu.candidates[0]).filter(([key]) => !['isEnabled', 'disabledReason', 'score', 'details'].includes(key)));
  }
  domain = menu.parameterDomains[0]; const schema = domain.sourceDomain?.parameterSchema || domain.parameterSchema;
  const field = schema.required[0]; const parameter = schema[field];
  const value = parameter.items ? parameter.items.enum.slice(0, parameter.maxItems ?? parameter.minItems ?? 0) : parameter.enum[0];
  return runtime.instantiate(state, domain, { [field]: value }).action;
}
function fixedAttack(runtime, initial, spec, use, armourOutcome) {
  let state = structuredClone(initial);
  const menu = runtime.enumerate(state);
  const domain = menu.parameterDomains.find(row => row.pieceId === spec.actorId
    && row.actionType === (spec.kind === 'template' ? 'blast_template_attack' : 'ranged_attack')
    && (spec.kind !== 'numeric' || row.weaponName === 'Autocannon'));
  const parameters = spec.kind === 'template' ? { primaryTargetUnitId: 'target', primaryTargetModelId: 'target-model-1' } : { targetUnitId: 'target' };
  let action = runtime.instantiate(state, domain, parameters).action;
  const trace = [];
  let proof = null;
  for (let index = 0; index < 30; index++) {
    const reveals = [];
    if (action.chance) for (const kind of action.chance.revealOrder) reveals.push(...Array(action.chance.layout[kind]).fill(kind === 'armour' ? armourOutcome : 6));
    const result = runtime.apply(state, action, { chanceReveals: reveals }); state = result.state;
    if (!proof && state.pendingOfficialRangedPrecisionChoice?.stage === 'defence'
      && state.officialReactionResolutionHistory?.some(row => !row.consumedByHost && row.effects.some(effect => effect.definitionId === plasmaId))) {
      proof = { state: structuredClone(state), action: state.pendingOfficialRangedPrecisionChoice.attackAction,
        triggerHash: state.pendingOfficialRangedPrecisionChoice.armourReactionTriggerHash };
    }
    trace.push({ actionType: action.actionType, sideKey: action.sideKey, reveals, events: result.events });
    const attack = state.log.flatMap(row => row.events || []).find(row => row.type === 'ranged_attack');
    if (attack) return { attack, trace, proof, scope: 'fixed_dice_same_product_counterfactual_no_Native_receipt',
      uses: (state.officialReactionHistory || []).filter(row => row.abilityName === 'Plasma Shields').length };
    action = fixedChoice(runtime, state, use);
  }
  assert.fail('fixed attack did not settle');
}
if (process.argv.includes('--controls')) {
  const controlled = await runProductBoundaryCheck({ directory: path.join(directory, 'controls'), identity: {
    factoryModule: 'packages/product-composition/official-characteristic-status-component-runtime-v2.mjs',
    factoryExport: 'createOfficialCharacteristicStatusComponentRuntimeV2', sourceRef: output + 'consume.json',
    contractVersion: 'T28-W3-07-Plasma-Shields-controls-v1',
  }, steps: [
    { name: 'consume', repairRef, openProduct, check: async product => {
      const cases = [];
      for (const spec of specs.filter(row => ['numeric-use', 'template'].includes(row.id))) {
        const branch = await product.branch(spec);
        try {
          const before = await branch.native.store.loadRoom(roomId(spec.id));
          const initial = (await read(output + spec.id + '/checkpoint-r0.json')).envelope.state;
          const original = structuredClone(initial);
          const { proof, ...use } = fixedAttack(branch.runtime, initial, spec, true, 6);
          const { proof: passProof, ...pass } = fixedAttack(branch.runtime, initial, spec, false, 6);
          assert.ok(proof);
          verifyReactionSourceBinding(proof);
          assert.equal(use.uses, 1); assert.equal(pass.uses, 0);
          assert.equal(use.attack.stages.effects.dodge, 1);
          if (spec.kind === 'template') {
            assert.equal(use.attack.stages.effects.bypassedArmourHits, 0);
            assert.equal(pass.attack.stages.effects.bypassedArmourHits, 1);
            assert.equal(use.attack.stages.armour.dice, pass.attack.stages.armour.dice + 1);
            assert.equal(use.attack.stages.damage.totalDamage, 0);
            assert.equal(pass.attack.stages.damage.totalDamage, 1);
          }
          const { proof: failedProof, ...failed } = fixedAttack(branch.runtime, initial, spec, true, 1);
          assert.equal(failed.attack.stages.armour.toughValue, 1);
          assert.equal(failed.attack.stages.armour.convertedFailedDieIndices.length, 1);
          const sourceWindowState = (await read(output + spec.id + '/reaction-checkpoint.json')).envelope.state;
          assert.ok(branch.runtime.reactionAdapter.legalSpace(sourceWindowState).parameterDomains.some(row => row.definitionId === plasmaId));
          const rejections = [];
          for (const reason of ['unshielded', 'not_mechanical', 'not_ground', 'off_field', 'structure', 'card_exhausted']) {
            const wrong = structuredClone(sourceWindowState); const target = wrong.pieces.find(row => row.id === 'target');
            if (reason === 'unshielded') target.statuses = [];
            if (reason === 'not_mechanical' || reason === 'not_ground') {
              const tag = reason === 'not_ground' ? 'ground' : 'mechanical';
              target.combatTags = target.combatTags.filter(value => value.toLowerCase() !== tag);
              if (target.combatTag?.toLowerCase() === tag) delete target.combatTag;
            }
            if (reason === 'off_field') target.isOnField = false;
            if (reason === 'structure') target.isStructure = true;
            if (reason === 'card_exhausted') wrong.cardResources.player2.find(row => row.officialCardRecordKey === 'tactical_cards:robotics_facility').readiness = 'exhausted';
            assert.ok(!branch.runtime.reactionAdapter.legalSpace(wrong).parameterDomains.some(row => row.definitionId === plasmaId));
            rejections.push(reason);
          }
          const reset = branch.runtime.lifecycle(before.envelope.state, { eventKind: 'cleanup_and_refresh' });
          assert.equal(reset.state.cardResources.player2.find(row => row.officialCardRecordKey === 'tactical_cards:robotics_facility').readiness, 'ready');
          assert.deepEqual(initial, original);
          assert.deepEqual(await branch.native.store.loadRoom(roomId(spec.id)), before);
          cases.push({ id: spec.id, use, pass, failed, rejections, currentCardCleanupCallback: true,
            forgedCardInstanceAndSourceHashRejected: true, noRoomMutation: true });
        } finally { branch.close(); }
      }
      const ref = await save('controls.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
    { name: 'coldRecovery', repairRef, openProduct: sourceProduct, check: async () => {
      const cases = [];
      for (const spec of [
        { folder: 'tech-lab-first-ranged/current-factory', id: 'numeric', release: 'wave3-tech-lab-first-ranged-numeric-v2', room: 'wave2-tech-lab-first-ranged-numeric', mode: 'tech_lab' },
        { folder: 'immortal-armour-reaction', id: 'use', release: 'wave3-u83-c84-r50-immortal-armour-reaction-use-v1', room: 'wave2-immortal-armour-reaction-use', mode: 'unit_tough' },
        { folder: 'melee-armour-reaction', id: 'single', release: 'wave3-u83-c84-r50-melee-armour-reaction-single-v1', room: 'wave3-melee-armour-reaction-single', mode: 'melee_tough' },
      ]) {
        const resultRef = output + 'legacy-control-' + spec.mode + '.json';
        try { cases.push(await read(resultRef)); continue; } catch (error) { if (error.code !== 'ENOENT') throw error; }
        const prefix = parent + spec.folder + '/' + spec.id + '/';
        const product = registry(path.join(root, parent, spec.folder)); let native;
        try {
          const authority = await read(prefix + 'authority.json');
          const context = await product.resolver.resolve({ releaseId: spec.release, purpose: spec.mode === 'tech_lab' ? 'area_ability_component' : 'ability_component' });
          const options = spec.mode === 'tech_lab' ? { includeRanged: true, includeTemplateAttacks: true, includeTemplateBatchOrder: true,
            includePrecisionChoices: true, includeArmourChoices: true }
            : spec.mode === 'unit_tough' ? { includeRanged: true, includePrecisionChoices: true, includeArmourChoices: true, includeArmourReactions: true }
            : { includeMelee: true, includeArmourReactions: true };
          const runtime = createOfficialCharacteristicStatusComponentRuntimeV2({ context, spatialState: authority.state,
            definitionIds: authority.state.officialCharacteristicStatusFamilySourceBundle?.definitionIds || [], ...options });
          assert.deepEqual(runtime.descriptor, await read(prefix + 'runtime.json'));
          native = openWave3EngineeringRoomV1({ directory: path.join(root, prefix), filename: 'room.sqlite', rulesRuntime: bindOfficialReleaseRulesRuntimeV2({ context, runtime }) });
          const before = await native.store.loadRoom(spec.room); await native.restoreDependencies(spec.room, authority);
          const bundle = await native.store.loadReplayBundle(spec.room);
          const receipts = bundle.privateJournal.filter(row => row.payload.type === 'accepted_transition').map(row => row.payload.payload.receipt);
          let comparedStoredCheckpoints = 0;
          for (let revision = 0; revision <= before.stateRevision; revision++) {
            const replay = native.engine.replay({ initialEnvelope: bundle.initialEnvelope, journal: receipts.slice(0, revision) });
            assert.equal(replay.ok, true, JSON.stringify(replay));
            const file = prefix + 'checkpoint-r' + revision + '.json';
            try { assert.deepEqual(replay.envelope, (await read(file)).envelope); comparedStoredCheckpoints++; }
            catch (error) { if (error.code !== 'ENOENT') throw error; }
            if (revision === before.stateRevision) assert.deepEqual(replay.envelope, before.envelope);
          }
          assert.deepEqual(await native.store.loadRoom(spec.room), before);
          const value = { room: spec.room, version: runtime.descriptor.runtimeVersion, receipts: receipts.length,
            replayCheckpoints: before.stateRevision + 1, comparedStoredCheckpoints, finalEnvelopeExact: true };
          await save('legacy-control-' + spec.mode + '.json', value); cases.push(value);
        } finally { native?.close(); product.close(); }
      }
      const ref = await save('legacy-control.json', cases); return { evidenceRef: ref, checkpointRef: ref };
    } },
  ] });
  console.log(JSON.stringify({ gate: 'robotics-plasma-controls', status: controlled.status, failures: controlled.failures.length }));
}
