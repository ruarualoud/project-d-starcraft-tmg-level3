import { hashStarcraftTmgContract as hash } from '../authoritative-engine/referee-crypto-v1.mjs';
import { evaluateOfficialWithinWhollyWithinV1 } from '../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';

export const OFFICIAL_SCARAB_DETONATION_ATOM_ID = 'rule-atom:wave4/triggered-melee-self-removal@1';
const parentKey = 'pendingOfficialScarabDetonation';
const variants = {
  scarab: ['Scarab Detonation', '00192ea6814576537e32750b407672562ddf9e9ea4f5ccc8ad74492f5cb989f0', '60507879f8d6b4d0dab31cc5bea09ee28a43ce85d510eb746716115b0215585c'],
  solarite_scarab: ['Solarite Blast', '4997cd7129b4cb5bb4391d8a4886f9eeff397cb41cf8c1445afa5f9809089c04', '0406ae129173bc9fcb0bf1210ba85ff8280c3fd372030acc4f4312d45cc6db40'],
  phasing_scarab: ['Phase Blast', 'ea5b08624ffe27af21eff0da730ad1b1868f75bf035cb1c1fe2f6447a589e316', '5355e6325a47cbd903fb0594ad712ec242453bd459f27b82e78b001725ffbab5'],
};
const specs = [
  { slug: 'proximity-detonation', name: 'Proximity Detonation', trigger: 'unit_activation_finished',
    sourceText: 'When an Enemy Ground Unit ends its Activation Within 2" of this Unit. This Unit immediately performs a Close Combat Attack against that Enemy Unit.' },
  { slug: 'explosive-charge', name: 'Explosive Charge', trigger: 'charge_succeeded',
    sourceText: 'Immediately after this Unit completes a successful Charge, it performs a Close Combat Attack against one of the targets of that Charge.' },
];
const removalText = ' Immediately after this Close Combat Attack is resolved, remove this Unit from the battlefield.';
const seal = body => ({ ...body, parentHash: hash(body) });
const live = unit => unit?.isOnField === true && !unit.isDestroyed && Number(unit.currentModels) > 0;
const ground = unit => live(unit) && unit.combatTag === 'ground' && !unit.combatTags?.includes('flying');
const piece = (state, id) => state.pieces.find(row => row.id === id);

export function compileOfficialScarabDetonationSpecV1(definition) {
  const name = definition.recordKey?.split(':')[1];
  const variant = Object.hasOwn(variants, name) && variants[name];
  if (!variant) return null;
  const index = specs.findIndex(spec => definition.definitionId === `unit:${name}/${spec.slug}-assault-phase@1`);
  if (index < 0) return null;
  const spec = specs[index];
  if (definition.recordKey !== `army_units:${name}` || definition.sourceKind !== 'unit_feature'
    || definition.activationKind !== 'passive' || definition.phase !== 'assault'
    || definition.definitionName !== spec.name || definition.sourceText !== spec.sourceText + removalText
    || definition.sourceFeatureHash !== variant[index + 1]) throw Error('SCARAB_DETONATION_SOURCE_MISMATCH');
  return { effectKind: 'scarab_triggered_melee', actionKind: 'system_lifecycle',
    trigger: spec.trigger, weaponProfileKey: `${definition.recordKey}::combat::${variant[0]}` };
}

export function readOfficialScarabDetonationV1(state) {
  const parent = state[parentKey];
  if (!parent) return null;
  const { parentHash, ...body } = parent;
  if (parentHash !== hash(body) || parent.round !== Number(state.round) || state.phase !== 'assault'
    || !['queued', 'attack'].includes(parent.stage) || !parent.opportunities?.length
    || parent.bundleHash !== state.officialCharacteristicStatusFamilySourceBundle?.bundleHash) {
    throw Error('SCARAB_DETONATION_CONTINUATION_INVALID');
  }
  return parent;
}

export function createOfficialScarabDetonationRuntimeV1({ bundle, hasUnsettledAction }) {
  const routes = bundle.routes.filter(route => route.effectKind === 'scarab_triggered_melee');
  if (!routes.length || typeof hasUnsettledAction !== 'function') throw Error('SCARAB_DETONATION_CONSUMERS_REQUIRED');
  const descriptor = { sourceBundleHash: bundle.bundleHash, sourceDefinitionIds: routes.map(route => route.definitionId),
    ruleAtomId: OFFICIAL_SCARAB_DETONATION_ATOM_ID, attackRuntime: 'official-selected-roster-melee-action-v1', trainingTruth: false };
  function opportunities(state, events) {
    if (state.phase !== 'assault') return [];
    const list = [];
    for (const event of events) {
      const actor = piece(state, event.pieceId);
      if (!ground(actor)) continue;
      for (const route of routes.filter(row => row.trigger === event.type)) {
        const sources = event.type === 'charge_succeeded' ? [actor] : state.pieces.filter(row => row.sideKey !== actor.sideKey);
        for (const source of sources) {
          if (!ground(source) || source.officialUnitRecordKey !== route.recordKey || source.currentModels !== 1) continue;
          const targets = event.type === 'charge_succeeded'
            ? event.declaredTargetUnitIds.filter(id => ground(piece(state, id)))
            : (source.models.some(model => model.isOnField !== false && !model.isDestroyed
              && evaluateOfficialWithinWhollyWithinV1({ state, dataBundle: state.officialModelBaseGeometryDataBundle,
                source: { kind: 'model', unitId: source.id, modelId: model.id }, targetUnitId: actor.id,
                rangeMilliInches: 2000 }).unitWithin) ? [actor.id] : []);
          if (!targets.length) continue;
          const body = { definitionId: route.definitionId, sourcePieceId: source.id, sideKey: source.sideKey,
            profileKey: route.weaponProfileKey, targetUnitIds: [...targets].sort(), trigger: event.type,
            triggeringUnitId: actor.id, ...(event.chargeResolutionPlanHash ? { chargeResolutionPlanHash: event.chargeResolutionPlanHash } : {}) };
          list.push({ ...body, triggerHash: hash(body) });
        }
      }
    }
    return list;
  }
  function afterTransition(result) {
    const state = result.state;
    const parent = readOfficialScarabDetonationV1(state);
    const completed = result.events.find(event => event.type === 'scarab_detonation_source_removed');
    if (parent?.stage === 'attack' && !completed) return result;
    const newOptions = parent ? [] : opportunities(state, result.events);
    if (!parent && !newOptions.length) return result;
    const queue = (parent?.opportunities || newOptions).filter(option => option.triggerHash !== completed?.triggerHash
      && ground(piece(state, option.sourcePieceId))).map(option => ({ ...option,
        targetUnitIds: option.targetUnitIds.filter(id => ground(piece(state, id))) })).filter(option => option.targetUnitIds.length);
    const next = structuredClone(state);
    const resumeSideKey = completed?.resumeSideKey ?? parent?.resumeSideKey ?? state.activeSideKey;
    if (!queue.length) {
      delete next[parentKey];
      next.activeSideKey = resumeSideKey;
      return { ...result, state: next };
    }
    const waiting = hasUnsettledAction(state);
    next[parentKey] = seal({ round: Number(state.round), bundleHash: bundle.bundleHash, stage: waiting ? 'queued' : 'attack',
      resumeSideKey: waiting ? null : parent?.stage === 'queued' ? state.activeSideKey : resumeSideKey, opportunities: queue });
    if (waiting) return { ...result, state: next };
    next.activeSideKey = queue[0].sideKey;
    const event = { type: 'scarab_detonation_attack_required', opportunities: queue, trainingTruth: false };
    next.log?.at(-1)?.events.push(event);
    return { ...result, state: next, events: [...result.events, event] };
  }
  return { descriptor, afterTransition, pending: readOfficialScarabDetonationV1 };
}
