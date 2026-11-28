import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from './lib/development-context.mjs';
import {OFFICIAL_TERRAN_CHARGE_ID as definitionId} from '../packages/source-data/official-terran-charge-source-v1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidence = 'docs/development/wave4/evidence/';
const read = async ref => JSON.parse(await fs.readFile(path.join(root, ref), 'utf8'));
const names = [
  'native', 'boundaries', 'web', 'form', 'staged-preview', 'web-build', 'typecheck',
  'native-cold', 'legacy-cold', 'web-cold',
];
const evidenceRefs = names.map(name => evidence + 'terran-charge-' + name + '.public.json');
const [native, boundaries, web, form, preview, build, typecheck, nativeCold, legacyCold, webCold] =
  await Promise.all(evidenceRefs.map(read));

assert.equal(native.status, 'passed_scoped');
assert.equal(native.results.length, 4);
assert.ok(native.results.every(row => row.definitionId === definitionId &&
  row.fullNativeRound && row.idempotencyVerified && row.coldReplay));
const cases = Object.fromEntries(native.results.map(row => [row.kind, row]));
assert.equal(cases.use.impactProof.dice, 6);
assert.equal(cases.decline.used, false);
assert.ok(cases.armour.armourUsed && cases.armour.trace.some(row => row.actionType === 'choose_melee_tough_armour'));
assert.equal(cases.nova.ownImpactProof.dice, 4);
assert.equal(cases.nova.impactProof.dice, 1);
const nativeSignedActions = native.results.reduce((count, row) => count + row.signedActions, 0);
assert.equal(nativeSignedActions, 139);
assert.equal(boundaries.checks.length, 18);
assert.ok(boundaries.checks.every(row => row.passed));
assert.equal(form.checks.length, 4);
assert.equal(preview.checks.length, 32);
assert.equal(build.status, 'passed_local_build');
assert.equal(build.roomHtmlReferencesEntry, true);
assert.equal(typecheck.newDiagnosticsByFileAndCode.length, 0);

assert.equal(web.status, 'passed_scoped');
assert.deepEqual(web.results.map(row => row.kind).sort(), ['terran-nova', 'terran-use']);
assert.ok(web.results.every(row => row.definitionId === definitionId &&
  row.explicitHumanConfirmation && row.previewReadOnly && row.fullWeaponSequenceAndActivationVerified &&
  row.twoSeatsVerified && row.seatRecoveryReentryVerified && row.replayMatchesCurrent && !row.pageErrors.length));
const marineWeb = web.results.find(row => row.kind === 'terran-use');
assert.ok(marineWeb.trace.slice(0, 2).every(row => row.restoredFromSignedJournal));
const allocationForms = web.producerFormChecks.filter(row => row.actionType === 'resolve_impact');
assert.equal(allocationForms.length, 3);
assert.ok(allocationForms.every(row => row.nativeIntentOnly && row.scrollWidth <= row.clientWidth + 1));
assert.ok(allocationForms.some(row => row.kind === 'terran-use' && row.viewportWidth === 390 && row.allocatedModels === 6));
assert.equal(allocationForms.filter(row => row.kind === 'terran-nova' && row.allocatedModels === 1).length, 2);

const cold = [...nativeCold.results, ...legacyCold.results, ...webCold.results];
assert.equal(nativeCold.results.length, 4);
assert.equal(legacyCold.results.length, 3);
assert.equal(webCold.results.length, 2);
assert.ok(cold.every(row => row.coldReplay && row.sourceOpenedReadOnly &&
  row.descriptorUnchanged && row.newActions === 0));
assert.equal(legacyCold.results.reduce((count, row) => count + row.originalSignedActions, 0), 21);
const inventory = await read('content/source-releases/wave4-20261127/abilities/ability-diff.json');
const definition = inventory.definitions.find(row => row.definitionId === definitionId);
assert.equal(definition.classification, 'existing_atoms_new_combination');
assert.equal(definition.newAtomIds.length, 0);
assert.equal(definition.sourceHolds.length, 0);

const consumers = [
  ['source-data/official-terran-charge-source-v1.mjs', 'OFFICIAL_TERRAN_CHARGE_COMPONENTS_V1', 'exact frozen card binding'],
  ['product-composition/official-reaction-family-adapter-v1.mjs', 'createOfficialReactionFamilyAdapterV1', 'Charge-trigger eligibility, card readiness, priority and exhaustion'],
  ['rule-atoms/official-terran-charge-impact-grant-v1.mjs', 'readOfficialTerranChargeImpactGrantV1', 'sealed Charge and spent card grant'],
  ['product-composition/official-terran-charge-impact-runtime-v1.mjs', 'createOfficialTerranChargeImpactRuntimeV1', 'reaction, suspend and restore own IMPACT, card IMPACT, original activation'],
  ['product-composition/official-selected-roster-melee-action-runtime-v1.mjs', 'openOfficialSelectedRosterReactionImpactV1', 'shared IMPACT target/dice eligibility, armour, damage and casualties'],
  ['product-composition/official-melee-pool-choice-runtime-v1.mjs', 'createOfficialMeleePoolChoiceRuntimeV1', 'staged hit and defence with TOUGH choice'],
  ['product-composition/official-release-roster-state-v2.mjs', 'createOfficialReleaseRosterStateV2', 'roster-bound conditional catalogue policy'],
  ['product-composition/official-characteristic-status-component-runtime-v2.mjs', 'createOfficialCharacteristicStatusComponentRuntimeV2', 'Native dispatch and catalogue registration'],
  ['product-composition/official-current-product-match-runtime-v1.mjs', 'createOfficialEngineeringScopedRoundRuntimeV1', 'round, scoring and cleanup successor'],
  ['product-composition/official-human-confirmed-runtime-v1.mjs', 'createOfficialHumanConfirmedRuntimeV2', 'explicit two-seat Web confirmation'],
  ['client-domain/native-action-form-v1.mjs', 'describeNativeActionFormV1', 'enumerated original model and target allocation inputs'],
  ['client-domain/staged-melee-preview-v1.mjs', 'matchesStarcraftTmgStagedMeleePreviewActionV1', 'bind signed first hit-pool stage to player selection'],
].map(([file, exportName, role]) => ({file: 'packages/' + file, exportName, role}));
for (const consumer of consumers) {
  const module = await import(path.join(root, consumer.file));
  assert.ok(Object.hasOwn(module, consumer.exportName));
}
const result = {
  schema: 'starcraft_tmg_wave4_terran_charge_consumers_v1', status: 'passed_scoped',
  definitionId, sourceFeatureHash: definition.sourceRef.sourceFeatureHash,
  classification: definition.classification, newAtomIds: [],
  rootRuntimeVersions: ['3.249.0', '3.250.0'], impactCataloguePolicyVersion: '1.0.0',
  nativeFullRounds: native.results.length, nativeSignedActions,
  webRooms: web.results.length, webSignedActions: web.signedActions,
  webScope: 'human reaction and IMPACT through original activation from signed successful-Charge prefixes',
  originalWebConfirmationsRetained: 2, verifiedAllocationForms: allocationForms.length,
  boundaryCases: boundaries.checks.length, stagedPreviewChecks: preview.checks.length,
  independentColdCases: cold.length,
  independentColdOriginalActions: cold.reduce((count, row) => count + row.originalSignedActions, 0),
  newColdActions: 0, oldCatalogueControlActions: 9,
  consumerRefs: consumers, evidenceRefs, newCompleteAtoms: 0, implementedCumulativeAtoms: 7,
  mainBuilderRecordCount: 102, mainBuilderDenominator: 119, privateCandidateRecordCount: 108,
  sourceHeldDefinitions: 39, wholeRecordAdmissionChanged: false, fullMatchAdmission: false,
  fullAppTypecheckPassed: false, modelCalls: 0, trainingTruth: false,
};
await atomicWrite(path.join(root, evidence + 'terran-charge-consumers.public.json'), JSON.stringify(result, null, 2) + '\n');
await atomicWrite(path.join(root, evidence + 'terran-charge-harness.public.json'), JSON.stringify({
  ...result,
  schema: 'starcraft_tmg_wave4_terran_charge_harness_v1',
  scope: 'source-bound card and actual consumers; replayed original signed actions in fresh runtime',
}, null, 2) + '\n');
console.log(JSON.stringify({
  status: result.status, nativeSignedActions, webSignedActions: result.webSignedActions,
  independentColdCases: result.independentColdCases, independentColdOriginalActions: result.independentColdOriginalActions,
}));
