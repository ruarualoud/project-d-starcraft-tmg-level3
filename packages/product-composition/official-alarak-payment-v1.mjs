import { hashStarcraftTmgContract as hash } from '../authoritative-engine/referee-crypto-v1.mjs';
import { ALARAK, HIGHLORD, ALARAK_PAYMENT_ATOM } from '../source-data/official-alarak-source-v1.mjs';
import { projectOfficialFriendlyLostSupplyV1 } from '../rule-atoms/official-friendly-lost-supply-threshold-v1.mjs';
import { evaluateOfficialWithinWhollyWithinV1 } from '../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import { deriveOfficialEngagementGraphV2 } from '../rule-atoms/official-engagement-graph-v2.mjs';
import { allowsOfficialAbilityUnitRecipientV13 } from '../rule-atoms/official-structure-targeting-policy-v13.mjs';
import { canOfficialUnitBeAbilityTargetV1 } from '../rule-atoms/official-decoy-rules-v1.mjs';
import { projectOfficialDestroyedUnitConsequencesV1 } from '../rule-atoms/official-unit-destruction-lifecycle-rules-kernel-v1.mjs';
import { applyOfficialUnitDestructionMutationV1 } from '../rule-atoms/official-unit-destruction-lifecycle-rules-executor-v1.mjs';
import { isOfficialUnitVisibleForActiveAbilityV1, resolveOfficialEffectiveCombatProfileV1 } from './official-characteristic-status-family-adapter-v1.mjs';
import { createOfficialCurrentProductCasualtyDomainV1, resolveOfficialCurrentProductCasualtyDomainV1,
  applyOfficialSelectedRosterResolvedDamageV1 } from './official-selected-roster-ranged-action-runtime-v1.mjs';

const fieldedModels = piece => piece.models.filter(model => !model.isDestroyed && model.isOnField !== false);

export function highlordLostSupply(state, actor) {
  if (actor?.officialUnitRecordKey !== ALARAK
    || !state.officialCharacteristicStatusFamilySourceBundle?.routes.some(route => route.definitionId === HIGHLORD)) return 0;
  return projectOfficialFriendlyLostSupplyV1({ state, sideKey: actor.sideKey }).totalLostSupply;
}

export function alarakSacrificeReduction(state, actor, incomingDamage) {
  return Math.min(incomingDamage, highlordLostSupply(state, actor) >= 6 ? 3 : 2);
}

// If two damage would kill a model, its owner selects the casualty with the donor.
export function alarakPaymentChoices(state, actor, { reaction = false } = {}) {
  if (actor?.officialUnitRecordKey !== ALARAK || !actor.isOnField || actor.isDestroyed) return [];
  const choices = [];
  const engagementGraph = deriveOfficialEngagementGraphV2(state);
  for (const donor of state.pieces) {
    if (donor.sideKey !== actor.sideKey || donor.id === actor.id || !donor.isOnField || donor.isDestroyed
      || !donor.combatTags?.some(tag => tag.toLowerCase() === 'biological')
      || !canOfficialUnitBeAbilityTargetV1(state, donor) || !allowsOfficialAbilityUnitRecipientV13(state, donor)) continue;
    const withinRange = fieldedModels(actor).some(model => evaluateOfficialWithinWhollyWithinV1({
      state, dataBundle: state.officialModelBaseGeometryDataBundle,
      source: { kind: 'model', unitId: actor.id, modelId: model.id }, targetUnitId: donor.id, rangeMilliInches: 8000,
    }).unitWithin);
    if (!withinRange || (!reaction && !isOfficialUnitVisibleForActiveAbilityV1(state, actor, donor))) continue;
    const domain = createOfficialCurrentProductCasualtyDomainV1({
      state, targetPiece: donor, targetProfile: resolveOfficialEffectiveCombatProfileV1(state, donor), incomingDamage: 2,
      nonLethalStandardDamagePolicy: state.officialNonLethalStandardDamagePolicy,
      visibleModelIds: fieldedModels(donor).map(model => model.id), engagementGraph,
      rulesRuntimeHash: state.officialMissionRuntimeDescriptor.runtimeHash,
      attackResolutionHash: hash([ALARAK_PAYMENT_ATOM, actor.id, donor.id, state.round, state.phase]),
    });
    for (const selection of domain.legalSelections) {
      choices.push({ id: [donor.id, ...selection.casualtyModelIds].join(' / '), donorId: donor.id,
        domain, selectionHash: selection.selectionHash });
    }
  }
  return choices;
}

export function payAlarakDamage(state, actor, choiceId, definitionId, reaction = false) {
  const choice = alarakPaymentChoices(state, actor, { reaction }).find(row => row.id === choiceId);
  if (!choice) throw Error('ALARAK_FRIENDLY_DAMAGE_PAYMENT_STALE');
  const donor = state.pieces.find(piece => piece.id === choice.donorId);
  const casualty = resolveOfficialCurrentProductCasualtyDomainV1(choice.domain, choice.selectionHash);
  applyOfficialSelectedRosterResolvedDamageV1(state, donor, resolveOfficialEffectiveCombatProfileV1(state, donor), casualty);
  if (donor.isDestroyed) {
    const result = projectOfficialDestroyedUnitConsequencesV1({ state, pieceId: donor.id, tokenIdentityField: 'tokenId',
      includeCurrentProductEffects: true, dispatchCreatedTokensAfterTransition: state.officialCreatorTokenLifecycle === true });
    applyOfficialUnitDestructionMutationV1(state, result.mutation, { tokenIdentityField: 'tokenId' });
  }
  return { type: 'alarak_friendly_damage_paid', definitionId, pieceId: actor.id, targetId: donor.id, damage: 2,
    casualtyModelIds: casualty.casualtyModelIds, postDamageMarker: donor.damageMarker, resolutionHash: casualty.resolutionHash,
    ruleAtomId: ALARAK_PAYMENT_ATOM, trainingTruth: false };
}
