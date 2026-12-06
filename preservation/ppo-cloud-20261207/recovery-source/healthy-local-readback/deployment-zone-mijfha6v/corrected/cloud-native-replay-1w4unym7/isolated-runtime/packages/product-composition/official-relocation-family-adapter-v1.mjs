import { assertOfficialSelectedRosterRunReadyV1 } from './official-selected-roster-spatial-action-runtime-v1.mjs';
import { isNativeParameterQuerySnapshot } from './native-parameter-query-snapshot.mjs';
import { WRATH } from '../source-data/official-alarak-source-v1.mjs';
import { alarakPaymentChoices, payAlarakDamage, highlordLostSupply } from './official-alarak-payment-v1.mjs';
import { grantOfficialBloodshardBlinkV1, listOfficialBloodshardBlinkTargetsV1, prepareOfficialBloodshardBlinkV1,
  hasOfficialSlayerDirectedActionsV1 }
  from './official-slayer-bloodshard-v1.mjs';
import { assertOfficialInfestationPlacementV1 } from '../rule-atoms/official-infestation-restrictions-v1.mjs';
import { officialSpatialRuleErrorV1 } from '../rule-atoms/official-spatial-proposal-error-v1.mjs';
import { quoteOfficialUnitAbilityModifiersV1, consumeOfficialUnitAbilityModifiersV1 } from './official-unit-ability-payment-modifiers-v1.mjs';
import {projectOfficialDeploymentSupplyV1} from '../rule-atoms/official-deployment-supply-projection-v1.mjs';
import {usesWave3FaqClarifications} from '../rule-atoms/official-wave3-faq-clarifications-v1.mjs';
import {unitEntryPerimeters,unitEntryReceipt,assertUnitEntryElevation} from './official-unit-entry-perimeters-v1.mjs';
import { deriveOfficialFinalPlacementSurfaceSupportV13 } from '../rule-atoms/official-semantic-surface-support-v1.mjs';
import { isDeepStrictEqual } from "node:util";
import { enumerateOfficialAbilityResourcePaymentsV1, resolveOfficialAbilityResourcePaymentFromCardsV1 }
  from '../rule-atoms/official-card-build-payment-rules-kernel-v1.mjs';
import { resolveOfficialMatchLifecycleAbilityResourceCostV1 } from './official-match-lifecycle-family-adapter-v1.mjs';
import { assertOfficialSelectedRosterSpecialAbilityWindowV1, openOfficialSelectedRosterSpecialAbilityWindowV1 }
  from './official-selected-roster-ability-runtime-v1.mjs';
import { deriveOfficialEngagementGraphV2 } from '../rule-atoms/official-engagement-graph-v2.mjs';
import { OFFICIAL_REAVER_SUMMON_IDS } from '../source-data/official-reaver-summon-source-v1.mjs';
import {inspectOfficialRelocationPlacementIdsV1} from './official-relocation-parameter-contract-v1.mjs';
import { hasOfficialAbilityReferencePolicyV13, isOfficialAbilityModelPresenceV13,
  officialAbilityReferenceConstraintsV13 } from '../rule-atoms/official-ability-reference-policy-v13.mjs';
import { hasOfficialRelocationGeometryPolicyV13, isOfficialRelocationPlacementOriginV13 }
  from '../rule-atoms/official-relocation-geometry-policy-v13.mjs';

import { hashStarcraftTmgContract } from
  "../authoritative-engine/referee-crypto-v1.mjs";
import {
  createOfficialModelBaseFootprintV1,
  createOfficialTerrainCellFootprintsV1,
  doOfficialPhysicalFootprintsOverlapV1,
  isOfficialPhysicalFootprintWhollyWithinRangeV1,
  evaluateOfficialBaseMeasurementV1,
  evaluateOfficialCoherencyPlacementV1,
  evaluateOfficialAssaultPlaceCoherencyV1,
} from "../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs";
import { projectOfficialContextualSupplyValueV1 } from
  "../rule-atoms/official-contextual-supply-projection-v1.mjs";
import { alternateOfficialPhaseActivationV1 } from
  "../rule-atoms/official-phase-activation-availability-v1.mjs";
import { verifyOfficialAbilityEffectIrCatalogueV1 } from
  "../source-data/official-ability-effect-ir-v1.mjs";
import { verifyOfficialModelBaseGeometryDataBundleV1 } from
  "../source-data/official-model-base-geometry-data-bundle-v1.mjs";
import { verifyOfficialCurrentProductAbilityDenominatorV1 } from
  "./official-current-product-ability-denominator-v1.mjs";
import { projectOfficialHorizontalCoherencyV1 } from
  "./official-characteristic-status-family-adapter-v1.mjs";

export const OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID =
  "official-relocation-family-adapter-v1";
export const OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION = "1.2.0";
export const OFFICIAL_LEAPING_STRIKE_DEFINITION_ID = 'unit:kerrigan/leaping-strike-assault-phase@1';
export const OFFICIAL_REAVER_SIEGE_TRIANGULATION_DEFINITION_ID = 'unit:reaver/siege-triangulation-assault-phase@1';
export const OFFICIAL_REAVER_CHILD_CONTINUATION_ATOM = 'rule-atom:wave4/summoned-child-action-continuation@1';
export const OFFICIAL_RELOCATION_FAMILY_BUNDLE_SCHEMA =
  "starcraft_tmg_official_relocation_family_source_bundle_v1";
export const OFFICIAL_RELOCATION_FAMILY_PARAMETER_KIND =
  "official_relocation_family_plan_v1";

const SIDE_KEYS = new Set(["player1", "player2"]);
const EDGE_SIDES = new Set(["top", "bottom", "left", "right"]);
const QUERY_EFFECTS = new Set([
  "burrow_movement_permission",
  "deployment_stimpack_discount",
  "displacement_permission",
  "raptor_terrain_permission",
]);
const PLACEMENT_EFFECTS = new Set([
  "direct_place",
  "entry_edge_place",
  "friendly_anchor_place",
  "non_entry_edge_deploy",
]);
const TOLERANCE = 1;
const MAX_PATH_POINTS = 64;
const EXPECTED_ARCHETYPE_COUNTS = Object.freeze({
  burrow_movement_permission: 3,
  deployment_edge_lock: 1,
  deployment_stimpack_discount: 1,
  direct_place: 3,
  displacement_permission: 1,
  entry_edge_place: 7,
  extra_move: 5,
  friendly_anchor_place: 1,
  non_entry_edge_deploy: 2,
  raptor_terrain_permission: 1,
});

function fail(code, detail = "") {
  throw officialSpatialRuleErrorV1(code, detail);
}
function object(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function clone(value) { return structuredClone(value); }
function freezeDeep(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) freezeDeep(child);
  return Object.freeze(value);
}
function without(value, keys) {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
}
function seal(body, field) {
  return freezeDeep({ ...body, [field]: hashStarcraftTmgContract(body) });
}
function milli(value, code = "RELOCATION_GEOMETRY_INVALID", detail = "") {
  const result = Math.round(Number(value) * 1000);
  if (!Number.isSafeInteger(result)) fail(code, detail);
  return result;
}
function inches(value) { return Number((Number(value) / 1000).toFixed(3)); }
function point(value, code = "RELOCATION_POINT_INVALID", detail = "") {
  const xMilliInches = Number(value?.xMilliInches);
  const yMilliInches = Number(value?.yMilliInches);
  if (!Number.isSafeInteger(xMilliInches) || !Number.isSafeInteger(yMilliInches)) {
    fail(code, detail);
  }
  return { xMilliInches, yMilliInches };
}
function distance(left, right) {
  return Math.hypot(right.xMilliInches - left.xMilliInches,
    right.yMilliInches - left.yMilliInches);
}
function normalized(value) { return String(value || "").trim().toLowerCase(); }
function statusName(value) {
  return normalized(typeof value === "string" ? value
    : value?.statusName || value?.name || value?.statusKind);
}
function activePiece(piece) {
  return piece?.isOnField === true && piece?.isDestroyed !== true
    && piece?.isStructure !== true && Number(piece?.currentModels || 0) > 0;
}
function referencePiece(state, piece) {
  return hasOfficialAbilityReferencePolicyV13(state)
    ? isOfficialAbilityModelPresenceV13(piece) : activePiece(piece);
}
function placementOrigin(state, route, piece) {
  return hasOfficialRelocationGeometryPolicyV13(state)
    ? isOfficialRelocationPlacementOriginV13(route, piece) : referencePiece(state, piece);
}
function referenceRoles(route) {
  return [
    ...(route.minimumEnemyGapMilliInchesExclusive ? ['enemy_proximity_restriction'] : []),
    ...(['friendly_anchor_place', 'entry_edge_place'].includes(route.effectKind) ? ['placement_origin'] : []),
  ];
}
function livePiece(piece) {
  return piece?.isDestroyed !== true && Number(piece?.currentModels || 0) > 0;
}
function liveModels(piece) {
  return (piece?.models || []).filter((model) => model?.isDestroyed !== true
    && (piece.isOnField !== true || model?.isOnField !== false));
}
function modelPoint(model) {
  return { xMilliInches: milli(model?.xInches,
    "RELOCATION_MODEL_POSITION_INVALID", String(model?.id || "")),
  yMilliInches: milli(model?.yInches,
    "RELOCATION_MODEL_POSITION_INVALID", String(model?.id || "")) };
}
function canonicalRotation(value) {
  const parsed = Number(value || 0);
  if (!Number.isFinite(parsed)) fail("RELOCATION_ROTATION_INVALID");
  return Number((((parsed % 360) + 360) % 360).toFixed(6));
}
function elevation(value) {
  const result = normalized(value || "ground").replace("ground_level", "ground");
  if (!new Set(["ground", "mid", "high"]).has(result)) {
    fail("RELOCATION_ELEVATION_INVALID", result);
  }
  return result;
}
function fieldedFeature(piece, route) {
  const selected = new Set((piece.selectedUpgradeNames || []).map(normalized));
  const equipment = new Set((piece.equipment || []).map((entry) => normalized(
    entry.equipmentName || entry.name)).filter(Boolean));
  const cost = piece.compositionKind === "large"
    ? Number(route.costByComposition?.large || 0)
    : Number(route.costByComposition?.small || 0);
  return cost === 0 || selected.has(normalized(route.abilityName))
    || equipment.has(normalized(route.abilityName));
}

function compileRoute(definition) {
  const name = definition.definitionName;
  const text = definition.sourceText;
  let spec = null;
  if (name === "Burrow Ambush"
    && /PLACE \(18\).+Entry Edge.+Within 10/iu.test(text)) {
    spec = { effectKind: "entry_edge_place", actionKind: "deploy_from_reserves",
      maxDistanceMilliInches: 18000, minimumEnemyGapMilliInchesExclusive: 10000,
      activationEnds: true, reserveExplicit: true };
  } else if (name === "Tunneling Claws"
    && /Burrowed Status.+Move and Run.+without losing.+move through other Units/iu.test(text)) {
    spec = { effectKind: "burrow_movement_permission", actionKind: "query_modifier",
      reserveExplicit: false };
  } else if (name === "Raptor Strain"
    && /IMPASSABLE TERRAIN of Size 4 or less.+without using ACCESS POINTS/iu.test(text)) {
    spec = { effectKind: "raptor_terrain_permission", actionKind: "query_modifier",
      maximumImpassableTerrainSize: 4, reserveExplicit: false };
  } else if (name === "Gliding" && /has DISPLACEMENT/iu.test(text)) {
    spec = { effectKind: "displacement_permission", actionKind: "query_modifier",
      reserveExplicit: false };
  } else if (name === "Raiders Roll!" && /nominated to deploy.+Stimpack.+reduced by 1/iu.test(text)) {
    spec = { effectKind: "deployment_stimpack_discount", actionKind: "query_modifier",
      resourceCostReduction: 1, minimumResourceCost: 0, reserveExplicit: true };
  } else if (name === "Rapid Reinforcements"
    && /PLACE \(10\).+another Friendly Unit.+Within 8/iu.test(text)) {
    spec = { effectKind: "friendly_anchor_place", actionKind: "deploy_from_reserves",
      maxDistanceMilliInches: 10000, minimumEnemyGapMilliInchesExclusive: 8000,
      activationEnds: true, reserveExplicit: true };
  } else if (definition.definitionId === OFFICIAL_REAVER_SIEGE_TRIANGULATION_DEFINITION_ID) {
    spec = {effectKind:'extra_move',actionKind:'active_ability',maxDistanceMilliInches:5000,
      minimumEnemyGapMilliInchesExclusive:1000,actionLimitConsumed:false,opensAfterActionWindow:false,
      reserveExplicit:false,movesOwnScarab:true};
  } else if (definition.definitionId===WRATH) {
    spec = { effectKind: 'grant_run', actionKind: 'active_ability', reserveExplicit: false,
      actionLimitConsumed: true, replacesStandardAction: true };
  } else if (name === "Leg Enhancements"
    && /performs a 2.+Move action.+does not count towards its action limit/iu.test(text)) {
    spec = { effectKind: "extra_move", actionKind: "active_ability",
      maxDistanceMilliInches: 2000, actionLimitConsumed: false,
      opensAfterActionWindow: true, reserveExplicit: false };
  } else if (name === "Go! Go! Go!"
    && /active Biological Unit performs a 2.+Move action.+does not count/iu.test(text)) {
    spec = { effectKind: "extra_move", actionKind: "active_ability",
      maxDistanceMilliInches: 2000, actionLimitConsumed: false,
      requiredActorTag: "biological", opensAfterActionWindow: true,
      reserveExplicit: false };
  } else if(definition.definitionId==='card:infested_barracks/for-the-swarm-any@1'
    &&definition.recordKey==='tactical_cards:infested_barracks'&&name==='For the Swarm!'
    &&definition.sourceKind==='card_feature'&&definition.activationKind==='active'&&definition.phase==='movement'
    &&text==='For the Swarm! <Active> <Movement Phase>: The active Biological Ground Unit performs a 2" Move action. This does not count towards its action limit.') {
    spec={effectKind:'extra_move',actionKind:'active_ability',maxDistanceMilliInches:2000,actionLimitConsumed:false,
      requiredActorTag:'biological',requiredActorGround:true,opensAfterActionWindow:false,reserveExplicit:false};
  } else if (definition.definitionId === 'unit:twilight_templar__high_templar_/warp-in-movement-phase@1'
    && definition.recordKey === 'army_units:twilight_templar__high_templar_'
    && name === 'Warp-In' && text === 'Resolve the PLACE (6) effect.') {
    spec = { effectKind: 'direct_place', actionKind: 'active_ability',
      maxDistanceMilliInches: 6000, minimumEnemyGapMilliInchesExclusive: 1000, reserveExplicit: false };
  } else if (name === "Blink" && /PLACE \(6\)/iu.test(text)) {
    spec = { effectKind: "direct_place", actionKind: "active_ability",
      maxDistanceMilliInches: 6000, minimumEnemyGapMilliInchesExclusive: 1000,
      reserveExplicit: false };
  } else if ((name === 'Void Blink' || name === 'Phase Reactor Suit'
    && definition.recordKey === 'army_units:nova_assault_mode'
    || definition.definitionId === OFFICIAL_LEAPING_STRIKE_DEFINITION_ID)
    && text === 'If Unengaged, resolve the PLACE (6) effect.') {
    spec = { effectKind: 'direct_place', actionKind: 'active_ability', maxDistanceMilliInches: 6000,
      requiresUnengaged: true, reserveExplicit: false };
  } else if (name === "Phase" && /PLACE \(3\)/iu.test(text)) {
    spec = { effectKind: "direct_place", actionKind: "active_ability",
      maxDistanceMilliInches: 3000, minimumEnemyGapMilliInchesExclusive: 1000,
      reserveExplicit: false };
  } else if (name === "Ready for Pickup?" && /Once per Game.+PLACE \(12\)/iu.test(text)) {
    spec = { effectKind: "direct_place", actionKind: "active_ability",
      maxDistanceMilliInches: 12000, minimumEnemyGapMilliInchesExclusive: 1000,
      oncePerGame: true, replacesStandardAction: true,
      opensAfterActionWindow: true, reserveExplicit: false };
  } else if (name === "Armed and Ready"
    && /active Biological Unit Deploys from any table edge.+not a player.s Entry Edge/iu.test(text)) {
    spec = { effectKind: "non_entry_edge_deploy", actionKind: "special_deploy",
      minimumEnemyGapMilliInchesExclusive: 10000, requiredActorTag: "biological",
      oneFriendlyBiologicalDeployPerRound: true, opensAfterActionWindow: true,
      reserveExplicit: true };
  } else if (name === "Timing Push"
    && /active Zergling Unit Deploys from any table edge.+not a Player.s Entry Edge/iu.test(text)) {
    spec = { effectKind: "non_entry_edge_deploy", actionKind: "special_deploy",
      minimumEnemyGapMilliInchesExclusive: 10000, requiredActorRecordKey: "army_units:zergling",
      opensAfterActionWindow: true, reserveExplicit: true };
  } else if (name === "ComSat Station"
    && /Select one table edge.+not a player.s Entry Edge.+cannot Deploy/iu.test(text)) {
    spec = { effectKind: "deployment_edge_lock", actionKind: "active_ability",
      expiresAt: "round_end", reserveExplicit: false };
  }
  if (!spec) fail("RELOCATION_DEFINITION_COMPILER_UNRECOGNIZED",
    `${definition.recordKey}:${name}`);
  const body = {
    schema: "starcraft_tmg_official_relocation_definition_route_v1",
    semanticVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
    definitionId: definition.definitionId,
    sourceFeatureHash: definition.sourceFeatureHash,
    recordKey: definition.recordKey,
    sourceKind: definition.sourceKind,
    sourceProductKind: definition.sourceProductKind,
    sourceName: definition.sourceName,
    abilityName: name,
    activationKind: definition.activationKind,
    runtimeRole: definition.runtimeRole,
    phase: definition.phase,
    timingHooks: [...definition.timingHooks],
    costByComposition: definition.costByComposition
      ? { ...definition.costByComposition } : null,
    sourceText: text,
    ...spec,
    exactSourcePatternCompiled: true,
    arbitraryProseExecutionClaimed: false,
    trainingTruth: false,
  };
  return seal(body, "routeHash");
}

export function createOfficialRelocationFamilySourceBundleV1(input = {}) {
  const { catalogue, denominator } = input;
  verifyOfficialAbilityEffectIrCatalogueV1(catalogue);
  verifyOfficialCurrentProductAbilityDenominatorV1(denominator);
  if (denominator.sourceCatalogueHash !== catalogue.catalogueHash) {
    fail("RELOCATION_SOURCE_CATALOGUE_DENOMINATOR_DRIFT");
  }
  const pendingIds = new Set(denominator.gapDefinitionIds);
  const owned = denominator.definitions.filter((entry) => (
    entry.plannedOwnerSlice === 232 && pendingIds.has(entry.definitionId)));
  const definitions = owned.map((entry) => catalogue.definitions.find((candidate) => (
    candidate.definitionId === entry.definitionId)));
  if (definitions.length !== 25 || definitions.some((entry) => !entry)) {
    fail("RELOCATION_SOURCE_DENOMINATOR_INVALID", String(definitions.length));
  }
  const routes = definitions.map(compileRoute).sort((left, right) => (
    left.definitionId.localeCompare(right.definitionId)));
  const archetypeCounts = Object.fromEntries([...new Set(routes.map((entry) => (
    entry.effectKind)))].sort().map((kind) => [kind, routes.filter((entry) => (
    entry.effectKind === kind)).length]));
  const body = {
    schema: OFFICIAL_RELOCATION_FAMILY_BUNDLE_SCHEMA,
    semanticVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
    sourceCatalogueHash: catalogue.catalogueHash,
    sourceDenominatorHash: denominator.denominatorHash,
    sourceSnapshotHash: catalogue.sourceSnapshotHash,
    normalizedDatasetHash: catalogue.normalizedDatasetHash,
    dataVersions: { ...catalogue.dataVersions },
    routeCount: routes.length,
    archetypeCounts,
    routes,
    definitionIds: routes.map((entry) => entry.definitionId),
    coveredSourceFeatureHashes: routes.map((entry) => entry.sourceFeatureHash).sort(),
    compilerDenominatorComplete: true,
    exactSourcePatternsRequired: true,
    arbitraryProseExecutionClaimed: false,
    sourceRefreshPerformed: false,
    rulesTruth: "official_current_product_relocation_source_compiler",
    trainingTruth: false,
  };
  const bundle = seal(body, "bundleHash");
  verifyOfficialRelocationFamilySourceBundleV1(bundle);
  return bundle;
}

const currentBundleSchema = 'starcraft_tmg_official_relocation_family_source_bundle_v2';
export const OFFICIAL_RAYNOR_PICKUP_DEFINITION_ID = 'card:raynor_s_raiders/ready-for-pickup-any@1';
const legEnhancementsProfile = Object.freeze({
    "abilityName": "Leg Enhancements",
    "phase": "movement",
    "sourceText": "This Unit performs a 2\" Move action. This does not count towards its action limit.",
    "activationKind": "active",
    "activationText": "<Active>\n(1 Psionic Energy)",
    "resourceType": "PE",
    "resourceCost": 1,
    "effectKind": "extra_move",
    "actionKind": "active_ability",
    "reserveExplicit": false,
    "maxDistanceMilliInches": 2000,
    "actionLimitConsumed": false,
    "opensAfterActionWindow": true
});
const reviewedPlacements = Object.freeze({
  [WRATH]: {recordKey:'army_units:alarak',abilityName:'Wrath of the Highlord',phase:'assault',
    sourceText:`Target another Friendly Biological Unit Within 8". The targeted Unit suffers 2 Damage, and this Unit performs a 4" Run Action (when Empowered, perform a 6" Run Action).`,
    activationKind:'active',activationText:'<Active>\n(0 Psionic Energy)',resourceType:'PE',resourceCost:0,
    sourceFeatureHash:'09ee4f0fbd50b250dff3bc08d8bb34685813efdc9cf7507d42312d9b98e77346',effectKind:'grant_run',replacesStandardAction:true,actionLimitConsumed:true},
  [OFFICIAL_REAVER_SIEGE_TRIANGULATION_DEFINITION_ID]: {
    recordKey:'army_units:reaver',abilityName:'Siege Triangulation',phase:'assault',activationKind:'active',
    activationText:'<Active>\n(1 Psionic Energy)',resourceType:'PE',resourceCost:1,
    sourceText:'Move a Scarab, Solarite Scarab or Phasing Scarab created by this Unit up to 5".',
    sourceFeatureHash:'e4e736ca21f65fb51588fc039394f2273e25eefcaa6c9fcc9ee06db66f7975ff',
    effectKind:'extra_move',actionKind:'active_ability',maxDistanceMilliInches:5000,
    minimumEnemyGapMilliInchesExclusive:1000,actionLimitConsumed:false,opensAfterActionWindow:false,
    reserveExplicit:false,movesOwnScarab:true,
  },
  'unit:point_defense_drone/gliding-any-phase@1': {
    recordKey: 'army_units:point_defense_drone', abilityName: 'Gliding', phase: 'any',
    sourceText: 'This model has DISPLACEMENT.', activationKind: 'passive', activationText: '<Passive>',
    resourceType: null, resourceCost: 0, effectKind: 'displacement_permission', actionKind: 'query_modifier',
    reserveExplicit: false,
  },
  'unit:raynor_s_raider__marine_/raiders-roll-movement-phase@1': {
    "recordKey": "army_units:raynor_s_raider__marine_",
    "abilityName": "Raiders Roll!",
    "phase": "movement",
    "sourceText": "When this Unit is nominated to deploy from Reserves, it may resolve its Stimpack ability with the CP cost reduced by 1 (to a minimum of 0).",
    "activationKind": "passive",
    "activationText": "<Passive>",
    "resourceType": null,
    "resourceCost": 0,
    "effectKind": "deployment_stimpack_discount",
    "actionKind": "query_modifier",
    "reserveExplicit": true,
    "resourceCostReduction": 1,
    "minimumResourceCost": 0
  },
  'unit:raynor_s_raider__marine_/rapid-reinforcements-movement-phase@1': {
    "recordKey": "army_units:raynor_s_raider__marine_",
    "abilityName": "Rapid Reinforcements",
    "phase": "movement",
    "sourceText": "When this Unit is nominated to deploy from Reserves, it may resolve the PLACE (10) effect from another Friendly Unit. No model may be set Within 8\" of any Enemy model. This Unit's Activation ends.",
    "activationKind": "passive",
    "activationText": "<Passive>",
    "resourceType": null,
    "resourceCost": 0,
    "effectKind": "friendly_anchor_place",
    "actionKind": "deploy_from_reserves",
    "reserveExplicit": true,
    "activationEnds": true,
    "maxDistanceMilliInches": 10000,
    "minimumEnemyGapMilliInchesExclusive": 8000
  },
  'unit:praetor_guard__zealot_/leg-enhancements-movement-phase@1': { ...legEnhancementsProfile, recordKey: 'army_units:praetor_guard__zealot_' },
  'unit:zealot/leg-enhancements-movement-phase@1': { ...legEnhancementsProfile, recordKey: 'army_units:zealot' },
  [OFFICIAL_RAYNOR_PICKUP_DEFINITION_ID]: {
    recordKey: 'tactical_cards:raynor_s_raiders', abilityName: 'Ready for Pickup?', phase: 'movement', sourceKind: 'card_feature',
    sourceText: "Ready for Pickup? <Active> <Movement Phase>: Once per Game. The active Unit resolves the PLACE (12) effect. Models set by this effect cannot be set up Within the Engagement Range of any Enemy Unit. This resolves instead of performing a standard action.",
    activationKind: 'active', activationText: '', resourceType: null, resourceCost: 0,
    effectKind: 'direct_place', actionKind: 'active_ability', maxDistanceMilliInches: 12000,
    minimumEnemyGapMilliInchesExclusive: 1000, opensAfterActionWindow: true, reserveExplicit: false,
    oncePerGame: true, replacesStandardAction: true, useScope: 'source_card',
  },
  'card:warp_prism/phase-any@1': {
    recordKey: 'tactical_cards:warp_prism', abilityName: 'Phase', phase: 'movement', sourceKind: 'card_feature',
    sourceText: 'Phase <Active> <Movement Phase>: The active Unit resolves the PLACE (3) effect.',
    activationKind: 'active', activationText: '', resourceType: null, resourceCost: 0,
    effectKind: 'direct_place', actionKind: 'active_ability', maxDistanceMilliInches: 3000,
    minimumEnemyGapMilliInchesExclusive: 1000, reserveExplicit: false,
  },
  'card:barracks__proxy_/armed-and-ready-any@1': {
    recordKey: 'tactical_cards:barracks__proxy_', abilityName: "Armed and Ready", phase: 'movement', sourceKind: 'card_feature',
    sourceText: "Armed and Ready <Active> <Movement Phase>: The active Biological Unit Deploys from any table edge that is not a player's Entry Edge. No model may be set up Within 10\" of any Enemy model. This ability cannot be used if another Friendly Biological Unit has already been Deployed this Round.",
    activationKind: 'active', activationText: '', resourceType: null, resourceCost: 0, effectKind: 'non_entry_edge_deploy', actionKind: 'special_deploy', minimumEnemyGapMilliInchesExclusive: 10000,
    requiredActorTag: 'biological', oneFriendlyBiologicalDeployPerRound: true, opensAfterActionWindow: true, reserveExplicit: true,
  },
  ...Object.fromEntries(['barracks','barracks__tech_lab_','barracks__proxy_','barracks__reactor_'].map(key => [
    'card:'+key+'/go-go-go-any@1', {
    recordKey: 'tactical_cards:'+key, abilityName: "Go! Go! Go!", phase: 'movement', sourceKind: 'card_feature',
    sourceText: "Go! Go! Go! <Active> <Movement Phase>: The active Biological Unit performs a 2\" Move action. This does not count towards its action limit.",
    activationKind: 'active', activationText: '', resourceType: null, resourceCost: 0, effectKind: 'extra_move', actionKind: 'active_ability', maxDistanceMilliInches: 2000,
    requiredActorTag: 'biological', opensAfterActionWindow: false, actionLimitConsumed: false, reserveExplicit: false,
  }])),
  'card:infested_barracks/for-the-swarm-any@1':{
    recordKey:'tactical_cards:infested_barracks',abilityName:'For the Swarm!',phase:'movement',sourceKind:'card_feature',
    sourceText:'For the Swarm! <Active> <Movement Phase>: The active Biological Ground Unit performs a 2" Move action. This does not count towards its action limit.',
    activationKind:'active',activationText:'',resourceType:null,resourceCost:0,effectKind:'extra_move',actionKind:'active_ability',
    maxDistanceMilliInches:2000,requiredActorTag:'biological',requiredActorGround:true,opensAfterActionWindow:false,actionLimitConsumed:false,reserveExplicit:false,
  },
  'card:orbital_command/comsat-station-any@1': {
    recordKey: 'tactical_cards:orbital_command', abilityName: 'ComSat Station', phase: 'movement', sourceKind: 'card_feature',
    sourceText: "ComSat Station <Active> <Movement Phase>: Select one table edge that is not a player’s Entry Edge. Until the End of the Round, Enemy Units cannot Deploy from that edge.",
    activationKind: 'active', activationText: '', resourceType: null, resourceCost: 0, effectKind: 'deployment_edge_lock',
    actionKind: 'active_ability', expiresAt: 'round_end', reserveExplicit: false,
  },
  'card:spawning_pool__six_pool_/timing-push-any@1': {
    recordKey: 'tactical_cards:spawning_pool__six_pool_', abilityName: "Timing Push", phase: 'movement', sourceKind: 'card_feature',
    sourceText: "Timing Push <Active> <Movement Phase>: The active Zergling Unit Deploys from any table edge that is not a Player’s Entry Edge. This action must end more than 10\" away from any Enemy model.",
    activationKind: 'active', activationText: '', resourceType: null, resourceCost: 0, effectKind: 'non_entry_edge_deploy', actionKind: 'special_deploy', minimumEnemyGapMilliInchesExclusive: 10000,
    requiredActorRecordKey: 'army_units:zergling', opensAfterActionWindow: true, reserveExplicit: true,
  },
  ...Object.fromEntries(['corpser__roach_', 'roach', 'vile__roach_'].map(unit => [
    `unit:${unit}/tunneling-claws-any-phase@1`, {
      recordKey: `army_units:${unit}`, abilityName: "Tunneling Claws", phase: "any",
      sourceText: "While this Unit has the Burrowed Status, it may perform the Move and Run actions without losing that Status. It may also move through other Units’ bases.",
      activationKind: "passive", activationText: "<Passive>", resourceType: null, resourceCost: 0,
      effectKind: "burrow_movement_permission",
    },
  ])),
  ...Object.fromEntries(['corpser__roach_', 'roach', 'vile__roach_', 'swarmling__zergling_',
    'hydralisk', 'raptor__zergling_', 'zergling', 'infested_marine', 'infested_trooper'].map(unit => [
    `unit:${unit}/burrow-ambush-movement-phase@1`, {
      recordKey: `army_units:${unit}`, abilityName: "Burrow Ambush", phase: "movement",
      sourceText: `When this Unit is nominated to deploy from the Reserves, it may resolve the PLACE (18) effect from the controlling player's Entry Edge. No model may be set Within 10" of any Enemy model. This Unit's Activation ends.`,
      activationKind: "passive", activationText: "<Passive>", resourceType: null, resourceCost: 0,
      effectKind: "entry_edge_place", maxDistanceMilliInches: 18000,
    },
  ])),
  'unit:twilight_templar__high_templar_/warp-in-movement-phase@1': {
    recordKey: 'army_units:twilight_templar__high_templar_', abilityName: 'Warp-In', phase: 'movement',
    sourceText: 'Resolve the PLACE (6) effect.', activationKind: 'active',
    activationText: '<Active>\n(1 Psionic Energy)', resourceType: 'PE', resourceCost: 1,
    effectKind: 'direct_place', maxDistanceMilliInches: 6000, minimumEnemyGapMilliInchesExclusive: 1000,
  },
  'unit:stalker/blink-movement-phase@1': {
    recordKey: 'army_units:stalker', abilityName: 'Blink', phase: 'movement',
    sourceText: 'Resolve the PLACE (6) effect. Models set by this effect cannot be set up Within the Engagement Range of any Enemy Unit.',
    activationKind: 'active', activationText: '<Active>\n(1 Psionic Energy)',
    resourceType: 'PE', resourceCost: 1, effectKind: 'direct_place', maxDistanceMilliInches: 6000,
  },
  'unit:slayer__stalker_/blink-movement-phase@1': {
    recordKey:'army_units:slayer__stalker_',abilityName:'Blink',phase:'movement',
    sourceFeatureHash:'c69dcd5b5055384484ec017fce8246d61d72ed62faca4f2ee36c1e9032c3c40b',
    sourceText:'Resolve the PLACE (6) effect. Models set by this effect cannot be set up Within the Engagement Range of any Enemy Unit.',
    activationKind:'active',activationText:'<Active>\n(1 Psionic Energy)',
    resourceType:'PE',resourceCost:1,effectKind:'direct_place',maxDistanceMilliInches:6000,
    minimumEnemyGapMilliInchesExclusive:1000,
  },
  [OFFICIAL_LEAPING_STRIKE_DEFINITION_ID]: {
    recordKey: 'army_units:kerrigan', abilityName: 'Leaping Strike', phase: 'assault',
    sourceText: 'If Unengaged, resolve the PLACE (6) effect.',
    activationKind: 'active', activationText: '<Active>\n(1 Biomass)',
    resourceType: 'BM', resourceCost: 1, effectKind: 'direct_place', maxDistanceMilliInches: 6000,
    requiresUnengaged: true,
  },
  'unit:zeratul/void-blink-assault-phase@1': {
    recordKey: 'army_units:zeratul', abilityName: 'Void Blink', phase: 'assault',
    sourceText: 'If Unengaged, resolve the PLACE (6) effect.',
    activationKind: 'active', activationText: '<Active>\n(1 Psionic Energy)',
    resourceType: 'PE', resourceCost: 1, effectKind: 'direct_place', maxDistanceMilliInches: 6000,
    requiresUnengaged: true,
  },
  'unit:nova_assault_mode/phase-reactor-suit-assault-phase@1': {
    recordKey: 'army_units:nova_assault_mode', abilityName: 'Phase Reactor Suit', phase: 'assault',
    sourceText: 'If Unengaged, resolve the PLACE (6) effect.',
    activationKind: 'active', activationText: '<Active>\n(1 Command Point)',
    resourceType: 'CP', resourceCost: 1, effectKind: 'direct_place', maxDistanceMilliInches: 6000,
    requiresUnengaged: true,
  },
  'unit:ravager/burrow-ambush-movement-phase@1': {
    recordKey: 'army_units:ravager', abilityName: 'Burrow Ambush', phase: 'movement',
    sourceText: "When this Unit is nominated to deploy from the Reserves, it may resolve the PLACE (18) effect from the controlling player's Entry Edge. No model may be set Within 10\" of any Enemy model. This Unit's Activation ends.",
    activationKind: 'passive', activationText: '<Passive>', resourceType: null, resourceCost: 0,
    effectKind: 'entry_edge_place', maxDistanceMilliInches: 18000,
  },
  'unit:vileling__zergling_/burrow-ambush-movement-phase@1': {
    recordKey: 'army_units:vileling__zergling_', abilityName: 'Burrow Ambush', phase: 'movement',
    sourceText: "When this Unit is nominated to deploy from the Reserves, it may resolve the PLACE (18) effect from the controlling player's Entry Edge. No model may be set Within 10\" of any Enemy model. This Unit's Activation ends.",
    activationKind: 'passive', activationText: '<Passive>', resourceType: null, resourceCost: 0,
    effectKind: 'entry_edge_place', maxDistanceMilliInches: 18000,
  },
  'unit:bile_launcher/burrow-ambush-movement-phase@1': {
    recordKey: 'army_units:bile_launcher', abilityName: 'Burrow Ambush', phase: 'movement',
    sourceText: "When this Unit is nominated to deploy from the Reserves, it may resolve the PLACE (18) effect from the controlling player's Entry Edge. No model may be set Within 10\" of any Enemy model. This Unit's Activation ends.",
    activationKind: 'passive', activationText: '<Passive>', resourceType: null, resourceCost: 0,
    effectKind: 'entry_edge_place', maxDistanceMilliInches: 18000,
  },
  'unit:defiler/burrow-ambush-movement-phase@1': {
    recordKey: 'army_units:defiler', abilityName: 'Burrow Ambush', phase: 'movement',
    sourceText: `When this Unit is nominated to deploy from Reserves, it may resolve the PLACE (18) effect from the controlling player's Entry Edge. No model may be placed Within 10" of any Enemy model. This Unit's Activation ends.`,
    activationKind: 'passive', activationText: '<Passive>', resourceType: null, resourceCost: 0,
    effectKind: 'entry_edge_place', maxDistanceMilliInches: 18000,
  },
});
export function isOfficialReviewedReserveAmbushV2(definitionId) {
  return reviewedPlacements[definitionId]?.effectKind === 'entry_edge_place';
}

export function createOfficialRelocationFamilySourceBundleV2({ catalogue, definitionIds }) {
  verifyOfficialAbilityEffectIrCatalogueV1(catalogue);
  if (!Array.isArray(definitionIds) || !definitionIds.length || new Set(definitionIds).size !== definitionIds.length) {
    fail('RELOCATION_COMPONENT_SELECTION_INVALID');
  }
  const routes = definitionIds.map(id => {
    const reviewed = reviewedPlacements[id];
    const definition = catalogue.definitions.find(row => row.definitionId === id);
    if (!reviewed || !definition || definition.recordKey !== reviewed.recordKey
      || definition.definitionName !== reviewed.abilityName || definition.phase !== reviewed.phase
      || (reviewed.sourceFeatureHash && definition.sourceFeatureHash !== reviewed.sourceFeatureHash)
      || definition.sourceText !== reviewed.sourceText || definition.sourceKind !== (reviewed.sourceKind ?? 'unit_feature')
      || definition.activationKind !== reviewed.activationKind || definition.activationText !== reviewed.activationText) {
      fail('RELOCATION_COMPONENT_SOURCE_UNSUPPORTED', id);
    }
    return seal({ ...without(compileRoute(definition), ['routeHash']),
      resourceType: reviewed.resourceType, resourceCost: reviewed.resourceCost,
      ...(reviewed.useScope ? { useScope: reviewed.useScope } : {}),
      ...(reviewed.opensAfterActionWindow === false ? { opensAfterActionWindow: false } : {}) }, 'routeHash');
  }).sort((left, right) => left.definitionId.localeCompare(right.definitionId));
  const bundle = seal({ schema: currentBundleSchema, semanticVersion: '2.0.0',
    sourceCatalogueHash: catalogue.catalogueHash, sourceSnapshotHash: catalogue.sourceSnapshotHash,
    normalizedDatasetHash: catalogue.normalizedDatasetHash, dataVersions: clone(catalogue.dataVersions),
    routeCount: routes.length, routes, definitionIds: routes.map(route => route.definitionId),
    coveredSourceFeatureHashes: routes.map(route => route.sourceFeatureHash).sort(),
    archetypeCounts: Object.fromEntries([...new Set(routes.map(route => route.effectKind))].sort()
      .map(kind => [kind, routes.filter(route => route.effectKind === kind).length])), compilerDenominatorComplete: false,
    compilerScope: 'reviewed_current_release_place_subset', sourceRefreshPerformed: false, trainingTruth: false }, 'bundleHash');
  verifyOfficialRelocationFamilySourceBundleV1(bundle);
  return bundle;
}

export function verifyOfficialRelocationFamilySourceBundleV1(bundle) {
  if (bundle?.schema === currentBundleSchema) {
    const routes = bundle.routes;
    if (bundle.semanticVersion !== '2.0.0' || !Array.isArray(routes) || !routes.length || routes.length > Object.keys(reviewedPlacements).length
      || bundle.routeCount !== routes.length || !isDeepStrictEqual(bundle.definitionIds, routes.map(row => row.definitionId))
      || new Set(bundle.definitionIds).size !== routes.length
      || !isDeepStrictEqual(bundle.coveredSourceFeatureHashes, routes.map(row => row.sourceFeatureHash).sort())
      || !isDeepStrictEqual(bundle.archetypeCounts, Object.fromEntries([...new Set(routes.map(route => route.effectKind))].sort()
        .map(kind => [kind, routes.filter(route => route.effectKind === kind).length])))
      || routes.some(route => { const reviewed = reviewedPlacements[route.definitionId];
        return !reviewed || route.recordKey !== reviewed.recordKey || route.abilityName !== reviewed.abilityName
          || (reviewed.sourceFeatureHash && route.sourceFeatureHash !== reviewed.sourceFeatureHash)
          || route.phase !== reviewed.phase || route.sourceText !== reviewed.sourceText || route.resourceType !== reviewed.resourceType
          || route.activationKind !== reviewed.activationKind
          || route.resourceCost !== reviewed.resourceCost || route.effectKind !== reviewed.effectKind
          || ['activationEnds', 'reserveExplicit', 'resourceCostReduction', 'minimumResourceCost', 'actionLimitConsumed'].some(
            field => Object.hasOwn(reviewed, field) && reviewed[field] !== route[field])
          || route.useScope !== reviewed.useScope || route.oncePerGame !== reviewed.oncePerGame
          || route.movesOwnScarab !== reviewed.movesOwnScarab
          || route.replacesStandardAction !== reviewed.replacesStandardAction
          || route.maxDistanceMilliInches !== reviewed.maxDistanceMilliInches
          || route.requiresUnengaged !== reviewed.requiresUnengaged
          || (reviewed.sourceKind === 'card_feature' && ['sourceKind', 'actionKind', 'requiredActorRecordKey',
            'requiredActorTag', 'requiredActorGround', 'oneFriendlyBiologicalDeployPerRound', 'opensAfterActionWindow', 'actionLimitConsumed', 'reserveExplicit']
            .some(field => route[field] !== reviewed[field]))
          || (reviewed.minimumEnemyGapMilliInchesExclusive !== undefined
            && route.minimumEnemyGapMilliInchesExclusive !== reviewed.minimumEnemyGapMilliInchesExclusive)
          || route.effectKind === 'entry_edge_place' && (route.minimumEnemyGapMilliInchesExclusive !== 10000
            || route.activationEnds !== true || route.reserveExplicit !== true)
          || route.routeHash !== hashStarcraftTmgContract(without(route, ['routeHash'])); })
      || bundle.compilerDenominatorComplete !== false || bundle.compilerScope !== 'reviewed_current_release_place_subset'
      || bundle.sourceRefreshPerformed !== false || bundle.trainingTruth !== false
      || bundle.bundleHash !== hashStarcraftTmgContract(without(bundle, ['bundleHash']))) fail('RELOCATION_COMPONENT_SOURCE_BUNDLE_INVALID');
    return true;
  }
  if (!object(bundle) || bundle.schema !== OFFICIAL_RELOCATION_FAMILY_BUNDLE_SCHEMA
    || bundle.semanticVersion !== OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION
    || bundle.routeCount !== 25 || bundle.routes?.length !== 25
    || new Set(bundle.definitionIds || []).size !== 25
    || new Set(bundle.coveredSourceFeatureHashes || []).size !== 25
    || new Set(bundle.routes.map((entry) => entry.routeHash)).size !== 25
    || bundle.routes.some((entry) => entry.exactSourcePatternCompiled !== true
      || entry.arbitraryProseExecutionClaimed !== false
      || entry.routeHash !== hashStarcraftTmgContract(without(entry, ["routeHash"])))
    || bundle.compilerDenominatorComplete !== true
    || !isDeepStrictEqual(bundle.archetypeCounts, EXPECTED_ARCHETYPE_COUNTS)
    || bundle.exactSourcePatternsRequired !== true
    || bundle.arbitraryProseExecutionClaimed !== false
    || bundle.sourceRefreshPerformed !== false || bundle.trainingTruth !== false
    || bundle.bundleHash !== hashStarcraftTmgContract(without(bundle, ["bundleHash"]))) {
    fail("RELOCATION_SOURCE_BUNDLE_INVALID");
  }
  return true;
}

export function createOfficialRelocationFamilyDefinitionBindingsV1(bundle) {
  verifyOfficialRelocationFamilySourceBundleV1(bundle);
  return freezeDeep(bundle.routes.map((route) => ({
    sourceFeatureHash: route.sourceFeatureHash,
    adapterId: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
    adapterVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
    capability: QUERY_EFFECTS.has(route.effectKind)
      ? "automatic_consumer" : "authoritative_action",
  })).sort((left, right) => left.sourceFeatureHash.localeCompare(right.sourceFeatureHash)));
}

function routeInstances(state, route) {
  if (route.sourceKind === "unit_feature") {
    return (state.pieces || []).filter((piece) => piece.officialUnitRecordKey === route.recordKey
      && livePiece(piece) && fieldedFeature(piece, route)).map((piece) => ({
      sourceInstanceId: piece.id, sideKey: piece.sideKey, actor: piece,
    }));
  }
  return Object.entries(state.cardResources || {}).flatMap(([sideKey, cards]) => (
    (cards || []).filter((card) => card.officialCardRecordKey === route.recordKey)
      .map((card) => ({ sourceInstanceId: card.cardInstanceId, sideKey, card }))
  ));
}
function usedThisRound(state, route, pieceId) {
  return (state.activeAbilityUseHistory || []).some((entry) => (
    Number(entry.round) === Number(state.round) && entry.pieceId === pieceId
      && entry.abilityName === route.abilityName));
}
function usedThisGame(state, route, pieceId) {
  return (state.activeAbilityUseHistory || []).some((entry) => (
    entry.pieceId === pieceId && entry.abilityName === route.abilityName));
}
function cardReady(instance) {
  if (instance.card && instance.card.readiness !== "ready") {
    fail("RELOCATION_SOURCE_CARD_NOT_READY", instance.card.cardInstanceId);
  }
}
function actorMatches(route, piece) {
  if (!livePiece(piece)) return false;
  if (route.requiredActorTag && !(piece.combatTags || []).map(normalized)
    .includes(route.requiredActorTag)) return false;
  if(route.requiredActorGround&&!(piece.combatTags||[]).map(normalized).includes('ground'))return false;
  if (route.requiredActorRecordKey
    && piece.officialUnitRecordKey !== route.requiredActorRecordKey) return false;
  return true;
}
function activeTimingAvailable(state, route, sideKey, actor, sourceInstanceId) {
  if (!SIDE_KEYS.has(sideKey) || state.activeSideKey !== sideKey
    || (route.phase !== "any" && state.phase !== route.phase)
    || state.players?.[sideKey]?.passedPhases?.[state.phase] === true
    || !activePiece(actor) || actor.sideKey !== sideKey
    || (actor.activatedPhases?.[state.phase] === true
      && state.selectedRosterActivationWindow?.stage !== "after_action")) return false;
  const window = state.selectedRosterActivationWindow;
  if (window && (window.sideKey !== sideKey || window.pieceId !== actor.id
    || window.phase !== state.phase)) return false;
  if (route.useScope === 'source_card') {
    if (actor.isStructure || actor.activatedPhases?.[state.phase] || window?.stage === 'after_action') return false;
    if ((state.activeAbilityUseHistory || []).some(use => use.sideKey === sideKey
      && use.routeId === route.definitionId && use.sourceInstanceId === sourceInstanceId)) return false;
  }
  if (usedThisRound(state, route, actor.id)) return false;
  if (route.oncePerGame === true && route.useScope !== 'source_card' && usedThisGame(state, route, actor.id)) return false;
  return true;
}
function deployTimingAvailable(state, route, sideKey, actor) {
  const window = state.selectedRosterActivationWindow;
  const windowAllowsActor = !window || (window.sideKey === sideKey
    && window.pieceId === actor?.id && window.phase === "movement"
    && window.stage === "before_action");
  return windowAllowsActor && SIDE_KEYS.has(sideKey)
    && state.activeSideKey === sideKey
    && state.phase === "movement"
    && state.players?.[sideKey]?.passedPhases?.movement !== true
    && livePiece(actor) && actor.sideKey === sideKey && actor.isInReserves === true
    && actor.isOnField !== true && actor.activatedPhases?.movement !== true
    && actorMatches(route, actor);
}
function priorBiologicalDeploy(state, sideKey, actorId) {
  const standard = (state.spatialActionHistory || []).some((entry) => {
    if (Number(entry.round) !== Number(state.round) || entry.actionType !== "deploy") return false;
    const piece = state.pieces.find((candidate) => candidate.id === entry.pieceId);
    return piece?.sideKey === sideKey && piece.id !== actorId
      && (piece.combatTags || []).map(normalized).includes("biological");
  });
  const special = (state.relocationAbilityHistory || []).some((entry) => (
    Number(entry.round) === Number(state.round) && entry.sideKey === sideKey
      && entry.pieceId !== actorId && entry.deploymentResolved === true
      && entry.actorBiological === true));
  return standard || special;
}
function entrySegments(state, actor, route) {
  const sideKey=actor.sideKey;
  const rows = state.officialDeploymentGeometryBinding?.entryEdgesByPlayer?.[sideKey]
    ?.segments;
  if (!Array.isArray(rows) || rows.length < 1) {
    fail("RELOCATION_ENTRY_EDGE_UNAVAILABLE", sideKey);
  }
  if(!usesWave3FaqClarifications(state)||route.abilityName!=='Burrow Ambush')return rows;
  const supply=projectOfficialDeploymentSupplyV1(state,sideKey,actor.id);
  return rows.concat(unitEntryPerimeters(state,sideKey,actor,supply)
    .filter(s=>s.segmentId.startsWith('omega-worm:')||s.segmentId.startsWith('infested-drop:')));
}
function nonEntrySides(state) {
  const entry = new Set(Object.values(state.officialDeploymentGeometryBinding
    ?.entryEdgesByPlayer || {}).flatMap((value) => (
    (value?.segments || []).map((segment) => segment.side))));
  return [...EDGE_SIDES].filter((side) => !entry.has(side)).sort();
}
function lockedEdges(state, sideKey) {
  return new Set((state.board?.deploymentEdgeLocks || []).filter((entry) => (
    entry.targetSideKey === sideKey && entry.expiresAt === "round_end"
      && Number(entry.roundApplied) === Number(state.round))).map((entry) => entry.edgeSide));
}
function movementProfile(state, piece) {
  const profile = state.officialActionRouteCatalogue?.units?.find((entry) => (
    entry.pieceId === piece.id && entry.recordKey === piece.officialUnitRecordKey));
  if (!profile) fail("RELOCATION_MOVEMENT_PROFILE_UNAVAILABLE", piece.id);
  return profile.movementProfile;
}
function horizontalCoherency(state, actor, assumeDeployed) {
  if (state.officialCharacteristicStatusFamilySourceBundle) {
    return projectOfficialHorizontalCoherencyV1(state.officialCharacteristicStatusFamilySourceBundle, state,
      { pieceId: actor.id, assumeDeployed }).horizontalCoherencyMilliInches;
  }
  const profile = movementProfile(state, actor);
  if (!profile || !Number.isFinite(profile.horizontalCoherencyInches)) {
    fail('RELOCATION_COHERENCY_PROFILE_UNAVAILABLE', actor.id);
  }
  return milli(profile.horizontalCoherencyInches);
}
function actionActors(state, route, instance) {
  if (route.sourceKind === "unit_feature") return [instance.actor];
  const pieces = (state.pieces || []).filter((piece) => piece.sideKey === instance.sideKey);
  if (route.actionKind === "special_deploy") return pieces.filter((piece) => (
    deployTimingAvailable(state, route, instance.sideKey, piece)));
  return pieces.filter((piece) => actorMatches(route, piece)
    && activeTimingAvailable(state, route, instance.sideKey, piece, instance.sourceInstanceId));
}
function routeAvailable(state, route, instance, actor) {
  cardReady(instance);
  if (route.definitionId === WRATH) {
    assertOfficialSelectedRosterRunReadyV1(state, actor);
    if (!alarakPaymentChoices(state, actor).length) return false;
  }
  if (['direct_place', 'entry_edge_place', 'friendly_anchor_place'].includes(route.effectKind)) {
    assertOfficialInfestationPlacementV1(state, actor.id, 'place');
  }
  if (route.actionKind === "deploy_from_reserves"
    || route.actionKind === "special_deploy") {
    if (!deployTimingAvailable(state, route, instance.sideKey, actor)) return false;
    if (!projectOfficialDeploymentSupplyV1(state, instance.sideKey, actor.id).poolRequirementSatisfied) {
      return false;
    }
    if (route.oneFriendlyBiologicalDeployPerRound === true
      && priorBiologicalDeploy(state, instance.sideKey, actor.id)) return false;
    return true;
  }
  return activeTimingAvailable(state, route, instance.sideKey, actor, instance.sourceInstanceId);
}
function parameterSchema(state, route, actor) {
  if (route.effectKind === "deployment_edge_lock") return {
    type: "object", required: ["edgeSide"],
    edgeSide: { enum: nonEntrySides(state) },
  };
  if (route.definitionId === WRATH) return { type: 'object', required: ['friendlyDamagePayment'],
    friendlyDamagePayment: { enum: alarakPaymentChoices(state, actor).map(row => row.id) } };
  const modelIds = liveModels(actor).map((entry) => entry.id).sort();
  const required = ["leadingModelId", "placements"];
  const schema = { type: "object", required,
    leadingModelId: { enum: modelIds }, placements: { exactModelIds: modelIds,
      coordinateUnit: "milli-inch", supportsRectangularBases: true } };
  if (route.effectKind === "extra_move") {
    required.push("path");
    schema.path = { coordinateUnit: "milli-inch", minPoints: 1,
      maxPoints: MAX_PATH_POINTS, maxDistanceMilliInches: route.maxDistanceMilliInches };
    schema.optional = ["elevationTransitions"];
  }
  if (route.effectKind === "entry_edge_place") {
    required.push("entrySegmentId");
    schema.entrySegmentId = { enum: entrySegments(state, actor, route)
      .map((entry) => entry.segmentId).sort() };
  }
  if (route.effectKind === "friendly_anchor_place") {
    required.push("anchorPieceId", "anchorModelId");
    schema.anchorPieceId = { enum: (state.pieces || []).filter((piece) => (
      piece.sideKey === actor.sideKey && piece.id !== actor.id && placementOrigin(state, route, piece)))
      .map((piece) => piece.id).sort() };
  }
  if (route.effectKind === "non_entry_edge_deploy") {
    required.push("edgeSide");
    const locks = lockedEdges(state, actor.sideKey);
    schema.edgeSide = { enum: nonEntrySides(state).filter((side) => !locks.has(side)) };
  }
  return schema;
}
function currentResourceCost(state, route, actor, options = {}) {
  const base = state.officialMatchLifecycleFamilySourceBundle
    ? resolveOfficialMatchLifecycleAbilityResourceCostV1(state.officialMatchLifecycleFamilySourceBundle, state,
      { sideKey: actor.sideKey, pieceId: actor.id, resourceType: route.resourceType,
        printedResourceCost: route.resourceCost, planHash: options.planHash || null }, { consume: options.consume === true })
    : { resourceType: route.resourceType, printedResourceCost: route.resourceCost,
      resourceCostReduction: 0, effectiveResourceCost: route.resourceCost, discountSourcePieceId: null, trainingTruth: false };
  return quoteOfficialUnitAbilityModifiersV1(state, actor.id, route.sourceKind, base);
}
function currentPaymentChoices(state, route, actor) {
  return enumerateOfficialAbilityResourcePaymentsV1({ cardDataBundle: state.officialCardBuildPaymentDataBundle,
    resourceType: route.resourceType, resourceCost: currentResourceCost(state, route, actor).effectiveResourceCost,
    cardInstances: state.cardResources?.[actor.sideKey] || [] });
}
function currentPaidRoute(bundle, route) {
  return bundle.schema === currentBundleSchema && Number(route.resourceCost) > 0;
}
function domainFor(bundle, state, route, instance, actor, movingPiece = actor, committedPlan) {
  const profile = route.effectKind === "non_entry_edge_deploy"
    ? movementProfile(state, actor) : null;
  const maxDistanceMilliInches = route.effectKind === "non_entry_edge_deploy"
    ? milli(profile.currentDeploySpeedInches) : route.maxDistanceMilliInches || null;
  const paid = !committedPlan && currentPaidRoute(bundle, route);
  const schema = parameterSchema(state, route, movingPiece);
  if (committedPlan?.canonicalParameters.bloodshardTargetUnitId) {
    schema.required.push('bloodshardTargetUnitId');
    schema.bloodshardTargetUnitId = { enum: [committedPlan.canonicalParameters.bloodshardTargetUnitId] };
  } else if (!committedPlan && route.effectKind === 'direct_place') {
    const targets = listOfficialBloodshardBlinkTargetsV1(state, movingPiece);
    if (targets.length) {
      schema.optional = [...(schema.optional || []), 'bloodshardTargetUnitId'];
      schema.bloodshardTargetUnitId = { enum: targets };
    }
  }
  const coherencyRangeMilliInches = horizontalCoherency(state, movingPiece, movingPiece.isOnField !== true);
  if (paid) {
    schema.required.push('paymentCardInstanceIds');
    schema.paymentCardInstanceIds = { enum: currentPaymentChoices(state, route, actor) };
  }
  const body = {
    schemaVersion: "starcraft_tmg_official_parameter_domain_v1",
    semanticVersion: "1.0.0",
    parameterKind: OFFICIAL_RELOCATION_FAMILY_PARAMETER_KIND,
    executorId: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
    executorVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
    actionType: "resolve_relocation_ability",
    definitionId: route.definitionId,
    sourceFeatureHash: route.sourceFeatureHash,
    sourceInstanceId: instance.sourceInstanceId,
    sourceKind: route.sourceKind,
    sideKey: actor.sideKey,
    phase: state.phase,
    pieceId: actor.id,
    abilityName: route.abilityName,
    effectKind: route.effectKind,
    parameterSchema: schema,
    constraints: {
      ...officialAbilityReferenceConstraintsV13(state, route, referenceRoles(route)),
      ...(hasOfficialRelocationGeometryPolicyV13(state) ? {
        physicalPathIncludesStructures: route.effectKind === 'extra_move',
        placementOriginExcludesStructures: route.effectKind === 'friendly_anchor_place'
          && route.recordKey === 'army_units:raynor_s_raider__marine_',
      } : {}),
      maxDistanceMilliInches,
      coherencyRangeMilliInches,
      minimumEnemyGapMilliInchesExclusive:
        route.minimumEnemyGapMilliInchesExclusive || null,
      reserveExplicit: route.reserveExplicit === true,
      actionLimitConsumed: route.actionLimitConsumed ?? null,
      oncePerGame: route.oncePerGame === true,
      replacesStandardAction: route.replacesStandardAction === true,
      fullBaseBoundaryRequired: true,
      completeFormationCoherencyRequired: true,
      sourceRouteHash: route.routeHash,
      ...(committedPlan ? { placementCostCommitted: true } : {}),
      ...(route.movesOwnScarab ? { movingChildPieceId: movingPiece.id, parentScopedChildMove:true } : {}),
      ...(paid ? { resourceCost: currentResourceCost(state, route, actor),
        coherencySource: state.officialCharacteristicStatusFamilySourceBundle
          ? 'characteristic_projection' : 'source_bound_standard_action_catalogue' } : {}),
    },
    confirmationClass: "rules_owned_direct_action",
    rulesTruth: "official_current_product_relocation_parameter_domain",
    trainingTruth: false,
  };
  return seal(body, "domainId");
}

function moveSubjects(state, route, actor) {
  if (!route.movesOwnScarab) return [actor];
  const engaged = new Set(deriveOfficialEngagementGraphV2(state).engagedUnitIds);
  const definitions = state.officialSummonDataBundle?.currentDeploymentDefinitions || [];
  return state.pieces.filter(piece => activePiece(piece) && piece.isSummoned === true && piece.sideKey === actor.sideKey
    && piece.summonParentPieceId === actor.id && !engaged.has(piece.id)
    && OFFICIAL_REAVER_SUMMON_IDS.includes(piece.summonSourceDefinitionId)
    && definitions.some(row=>row.sourceDefinitionId===piece.summonSourceDefinitionId
      &&row.summonedUnitRecordKey===piece.officialUnitRecordKey&&row.parentScopedCapacity===1));
}

function enumerate(bundle, state, options = {}) {
  verifyOfficialModelBaseGeometryDataBundleV1(state.officialModelBaseGeometryDataBundle);
  const sideKey = String(options.sideKey || state.activeSideKey || "");
  if (!SIDE_KEYS.has(sideKey)) fail("RELOCATION_SIDE_INVALID", sideKey);
  const parameterDomains = [];
  const candidates = [];
  const catalogueScope = options.scope === "catalogue";
  for (const route of bundle.routes) {
    if (QUERY_EFFECTS.has(route.effectKind)) continue;
    for (const instance of routeInstances(state, route).filter((entry) => (
      catalogueScope || entry.sideKey === sideKey))) {
      const actors = actionActors(state, route, instance);
      for (const actor of actors) {
        try {
          if (bundle.schema === currentBundleSchema) {
            if (!route.reserveExplicit) {
              assertOfficialSelectedRosterSpecialAbilityWindowV1(state, instance.sideKey, actor.id, state.phase);
            }
            const initiative = state.phaseFirstActorByRound?.[`${state.round}:${state.phase}`];
            if (initiative?.round !== Number(state.round) || initiative.phase !== state.phase
              || !SIDE_KEYS.has(initiative.chosenFirstActorSideKey)) fail('RELOCATION_PHASE_INITIATIVE_UNRESOLVED');
            if (route.requiresUnengaged && deriveOfficialEngagementGraphV2(state).engagedUnitIds.includes(actor.id)) {
              fail('RELOCATION_UNENGAGED_ACTOR_REQUIRED');
            }
            if (currentPaidRoute(bundle, route) && !currentPaymentChoices(state, route, actor).length) fail('RELOCATION_PAYMENT_UNAVAILABLE');
          }
          if (!routeAvailable(state, route, instance, actor)) {
            fail("RELOCATION_ROUTE_UNAVAILABLE");
          }
          const subjects = moveSubjects(state,route,actor);
          if (!subjects.length) fail('RELOCATION_SCARAB_CHILD_UNAVAILABLE');
          for (const subject of subjects) {
            const domain = domainFor(bundle,state,route,instance,actor,subject);
            if (Object.values(domain.parameterSchema).some((entry) => (
              object(entry) && Array.isArray(entry.enum) && entry.enum.length === 0))) {
              fail("RELOCATION_PARAMETER_CHOICE_EMPTY");
            }
            parameterDomains.push(domain);
          }
        } catch (error) {
          if (options.includeDisabled === true) candidates.push({
            actionType: "resolve_relocation_ability",
            definitionId: route.definitionId,
            sourceInstanceId: instance.sourceInstanceId,
            pieceId: actor.id,
            sideKey: actor.sideKey,
            effectKind: route.effectKind,
            executorId: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
            executorVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
            isEnabled: false,
            disabledReason: String(error?.message || error).split(":")[0],
            score: 0,
            details: { trainingTruth: false },
          });
        }
      }
    }
  }
  return freezeDeep({
    schemaVersion: "starcraft_tmg_official_relocation_legal_space_v1",
    runtimeId: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
    runtimeVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
    candidates: candidates.sort((left, right) => (
      `${left.definitionId}:${left.sourceInstanceId}:${left.pieceId}`.localeCompare(
        `${right.definitionId}:${right.sourceInstanceId}:${right.pieceId}`))),
    parameterDomains: parameterDomains.sort((left, right) => (
      left.domainId.localeCompare(right.domainId))),
    queryOnlyDefinitionIds: bundle.routes.filter((entry) => QUERY_EFFECTS.has(
      entry.effectKind)).map((entry) => entry.definitionId).sort(),
    currentProductRelocationDenominatorComplete: bundle.schema !== currentBundleSchema,
    searchAndStrategyExcludedFromAuthority: true,
    trainingTruth: false,
  });
}

function canonicalPlacements(actor, parameters) {
  const models = liveModels(actor);
  const identity=inspectOfficialRelocationPlacementIdsV1(models.map(entry=>entry.id),parameters.placements);
  if (!Array.isArray(parameters.placements)
    || parameters.placements.length !== models.length) {
    fail("RELOCATION_PLACEMENT_DENOMINATOR_INVALID", actor.id);
  }
  if(identity.duplicateOrUnexpectedModelIds.length)fail("RELOCATION_PLACEMENT_MODEL_INVALID",identity.duplicateOrUnexpectedModelIds[0]);
  if(!identity.valid)fail("RELOCATION_PLACEMENT_DENOMINATOR_INVALID",actor.id);
  const placements = parameters.placements.map((entry) => {
    const modelId = String(entry?.modelId || "");
    return { modelId, ...point(entry, "RELOCATION_PLACEMENT_POINT_INVALID", modelId),
      rotationDegrees: canonicalRotation(entry.rotationDegrees),
      elevation: elevation(entry.elevation),
      supportTerrainIds: [...new Set((entry.supportTerrainIds || []).map(String))].sort() };
  }).sort((left, right) => left.modelId.localeCompare(right.modelId));
  const leadingModelId = String(parameters.leadingModelId || "");
  if (!placements.some((entry) => entry.modelId === leadingModelId)) {
    fail("RELOCATION_LEADING_MODEL_INVALID", leadingModelId);
  }
  return { leadingModelId, placements };
}
function footprintAt(state, piece, model, placement) {
  return createOfficialModelBaseFootprintV1({ piece, model,
    dataBundle: state.officialModelBaseGeometryDataBundle,
    position: { ...placement, rotationDegrees: placement.rotationDegrees || 0 } });
}
function rectangleVertices(raw) {
  if (Array.isArray(raw.vertices) && raw.vertices.length >= 3) return raw.vertices;
  const minX = Number(raw.minX ?? raw.minXMilliInches);
  const maxX = Number(raw.maxX ?? raw.maxXMilliInches);
  const minY = Number(raw.minY ?? raw.minYMilliInches);
  const maxY = Number(raw.maxY ?? raw.maxYMilliInches);
  return [
    { xMilliInches: minX, yMilliInches: minY },
    { xMilliInches: maxX, yMilliInches: minY },
    { xMilliInches: maxX, yMilliInches: maxY },
    { xMilliInches: minX, yMilliInches: maxY },
  ];
}
function pointSegmentDistance(value, start, end) {
  const dx = end.xMilliInches - start.xMilliInches;
  const dy = end.yMilliInches - start.yMilliInches;
  if (dx === 0 && dy === 0) return distance(value, start);
  const ratio = Math.max(0, Math.min(1,
    (((value.xMilliInches - start.xMilliInches) * dx)
      + ((value.yMilliInches - start.yMilliInches) * dy)) / ((dx * dx) + (dy * dy))));
  return Math.hypot(value.xMilliInches - (start.xMilliInches + (ratio * dx)),
    value.yMilliInches - (start.yMilliInches + (ratio * dy)));
}
function orientation(a, b, c) {
  return ((b.xMilliInches - a.xMilliInches) * (c.yMilliInches - a.yMilliInches))
    - ((b.yMilliInches - a.yMilliInches) * (c.xMilliInches - a.xMilliInches));
}
function segmentsIntersect(a, b, c, d) {
  const o1 = orientation(a, b, c); const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a); const o4 = orientation(c, d, b);
  const toleranceSign = (value) => Math.abs(value) <= TOLERANCE ? 0 : Math.sign(value);
  return toleranceSign(o1) * toleranceSign(o2) <= 0
    && toleranceSign(o3) * toleranceSign(o4) <= 0
    && Math.max(Math.min(a.xMilliInches, b.xMilliInches), Math.min(c.xMilliInches,
      d.xMilliInches)) <= Math.min(Math.max(a.xMilliInches, b.xMilliInches),
      Math.max(c.xMilliInches, d.xMilliInches)) + TOLERANCE
    && Math.max(Math.min(a.yMilliInches, b.yMilliInches), Math.min(c.yMilliInches,
      d.yMilliInches)) <= Math.min(Math.max(a.yMilliInches, b.yMilliInches),
      Math.max(c.yMilliInches, d.yMilliInches)) + TOLERANCE;
}
function pointInPolygon(value, vertices) {
  let inside = false;
  for (let index = 0, previous = vertices.length - 1;
    index < vertices.length; previous = index, index += 1) {
    const a = vertices[index]; const b = vertices[previous];
    if (((a.yMilliInches > value.yMilliInches) !== (b.yMilliInches > value.yMilliInches))
      && value.xMilliInches < ((b.xMilliInches - a.xMilliInches)
        * (value.yMilliInches - a.yMilliInches)
        / (b.yMilliInches - a.yMilliInches)) + a.xMilliInches) inside = !inside;
  }
  return inside;
}
function segmentPolygonDistance(start, end, vertices) {
  if (pointInPolygon(start, vertices) || pointInPolygon(end, vertices)) return 0;
  let value = Number.POSITIVE_INFINITY;
  for (let index = 0; index < vertices.length; index += 1) {
    const a = vertices[index]; const b = vertices[(index + 1) % vertices.length];
    if (segmentsIntersect(start, end, a, b)) return 0;
    value = Math.min(value, pointSegmentDistance(start, a, b),
      pointSegmentDistance(end, a, b), pointSegmentDistance(a, start, end),
      pointSegmentDistance(b, start, end));
  }
  return value;
}
function terrainFootprint(terrain) {
  const raw = terrain.footprint || terrain;
  if (raw.shape !== "axis_aligned_rectangle") {
    fail("RELOCATION_TERRAIN_GEOMETRY_INVALID", String(terrain.id || ""));
  }
  const minX = Number(raw.minXMilliInches); const maxX = Number(raw.maxXMilliInches);
  const minY = Number(raw.minYMilliInches); const maxY = Number(raw.maxYMilliInches);
  if (![minX, maxX, minY, maxY].every(Number.isSafeInteger)) {
    fail("RELOCATION_TERRAIN_GEOMETRY_INVALID", String(terrain.id || ""));
  }
  return { shape: "axis_aligned_rectangle", minX, maxX, minY, maxY };
}
function footprintOverlap(left, right) {
  if (left.shape === "round" && right.shape === "round") {
    return distance(left.center, right.center)
      < left.radiusMilliInches + right.radiusMilliInches - TOLERANCE;
  }
  if (left.shape === "round") {
    return pointInPolygon(left.center, rectangleVertices(right))
      || segmentPolygonDistance(left.center, left.center, rectangleVertices(right))
        < left.radiusMilliInches - TOLERANCE;
  }
  if (right.shape === "round") return footprintOverlap(right, left);
  const a = rectangleVertices(left); const b = rectangleVertices(right);
  return pointInPolygon(a[0], b) || pointInPolygon(b[0], a)
    || a.some((entry, index) => b.some((other, otherIndex) => segmentsIntersect(
      entry, a[(index + 1) % a.length], other, b[(otherIndex + 1) % b.length])));
}
function footprintBounds(footprint) {
  if (footprint.shape === "round") return {
    minX: footprint.center.xMilliInches - footprint.radiusMilliInches,
    maxX: footprint.center.xMilliInches + footprint.radiusMilliInches,
    minY: footprint.center.yMilliInches - footprint.radiusMilliInches,
    maxY: footprint.center.yMilliInches + footprint.radiusMilliInches,
  };
  const vertices = rectangleVertices(footprint);
  return { minX: Math.min(...vertices.map((entry) => entry.xMilliInches)),
    maxX: Math.max(...vertices.map((entry) => entry.xMilliInches)),
    minY: Math.min(...vertices.map((entry) => entry.yMilliInches)),
    maxY: Math.max(...vertices.map((entry) => entry.yMilliInches)) };
}
function canonicalPath(state, actor, leadingModel, placement, raw, maxDistance,
  elevationTransitions = []) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > MAX_PATH_POINTS) {
    fail("RELOCATION_PATH_DENOMINATOR_INVALID");
  }
  const points = [{ ...modelPoint(leadingModel),
    elevation: elevation(leadingModel.elevation),
    supportTerrainIds: [...new Set((leadingModel.supportTerrainIds || []).map(String))]
      .sort() }];
  for (const [index, entry] of raw.entries()) {
    const next = { ...point(entry, "RELOCATION_PATH_POINT_INVALID", String(index)),
      elevation: elevation(entry.elevation),
      supportTerrainIds: [...new Set((entry.supportTerrainIds || []).map(String))].sort() };
    if (distance(points.at(-1), next) > TOLERANCE
      || points.at(-1).elevation !== next.elevation) points.push(next);
  }
  if (points.length < 2 || distance(points.at(-1), placement) > TOLERANCE) {
    fail("RELOCATION_PATH_ENDPOINT_INVALID");
  }
  const distanceMilliInches = Math.round(points.slice(1).reduce((sum, entry, index) => (
    sum + distance(points[index], entry)), 0));
  if (distanceMilliInches > maxDistance + TOLERANCE) {
    fail("RELOCATION_PATH_EXCEEDS_DISTANCE");
  }
  const leadingFootprint = footprintAt(state, actor, leadingModel, {
    ...modelPoint(leadingModel),
    rotationDegrees: leadingModel.baseRotationDegrees || 0,
  });
  // The existing relocation path contract does not declare rotation at every
  // waypoint. A rectangular base therefore uses its circumscribed radius for
  // the continuous sweep: conservative near tight gaps, never false-legal.
  const radius = leadingFootprint.shape === "round"
    ? leadingFootprint.radiusMilliInches
    : Math.ceil(Math.hypot(
      leadingFootprint.widthMilliInches,
      leadingFootprint.depthMilliInches,
    ) / 2);
  const width = milli(state.board.widthInches); const height = milli(state.board.heightInches);
  if (points.some((entry) => entry.xMilliInches < radius - TOLERANCE
    || entry.xMilliInches > width - radius + TOLERANCE
    || entry.yMilliInches < radius - TOLERANCE
    || entry.yMilliInches > height - radius + TOLERANCE)) {
    fail("RELOCATION_FULL_BASE_OUTSIDE_BATTLEFIELD");
  }
  const blockers = (state.pieces || []).filter((piece) => piece.id !== actor.id
    && (hasOfficialRelocationGeometryPolicyV13(state)
      ? isOfficialAbilityModelPresenceV13(piece) : activePiece(piece)))
    .flatMap((piece) => liveModels(piece).map((model) => ({
    id: model.id, footprint: footprintAt(state, piece, model, {
      ...modelPoint(model), rotationDegrees: model.baseRotationDegrees || 0,
    }) })));
  const grassRemovedTerrainIds = new Set();
  const transitions = new Map();
  for (const entry of elevationTransitions || []) {
    const segmentIndex = Number(entry?.segmentIndex);
    const accessPointId = String(entry?.accessPointId || "");
    if (!Number.isSafeInteger(segmentIndex) || segmentIndex < 0
      || segmentIndex >= points.length - 1 || !accessPointId
      || transitions.has(segmentIndex)) {
      fail("RELOCATION_ELEVATION_TRANSITION_INVALID", String(segmentIndex));
    }
    transitions.set(segmentIndex, accessPointId);
  }
  const usedTransitions = new Set();
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1]; const end = points[index];
    for (const blocker of blockers) {
      const blocked = blocker.footprint.shape === "round"
        ? pointSegmentDistance(blocker.footprint.center, start, end)
          < radius + blocker.footprint.radiusMilliInches - TOLERANCE
        : segmentPolygonDistance(start, end, blocker.footprint.vertices)
          < radius - TOLERANCE;
      if (blocked) fail("RELOCATION_PATH_MODEL_COLLISION", blocker.id);
    }
    for (const terrain of (state.board.terrain || []).filter((entry) => (
      entry.isRemoved !== true && entry.isDestroyed !== true))) {
      const footprint = terrainFootprint(terrain);
      const crossed = segmentPolygonDistance(start, end, rectangleVertices(footprint))
        < radius - TOLERANCE;
      const kind = normalized(terrain.terrainKind || "ordinary");
      if (kind === "grass" && crossed) grassRemovedTerrainIds.add(terrain.id);
      const declaredAccessPointId = transitions.get(index - 1);
      const access = state.board.specialTerrainAgreement?.terrainEntries
        ?.find((entry) => entry.terrainId === terrain.id)?.accessPoints
        ?.find((entry) => entry.accessPointId === declaredAccessPointId);
      const accessCrossed = access && segmentPolygonDistance(start, end,
        rectangleVertices(terrainFootprint({ id: access.accessPointId,
          footprint: access.footprint }))) <= TOLERANCE
        && new Set(access.connects || []).has(start.elevation)
        && new Set(access.connects || []).has(end.elevation);
      if (accessCrossed) usedTransitions.add(index - 1);
      const blocked = crossed && (kind === "impassable"
        || (kind === "ordinary" && Number(terrain.size) >= 2 && !accessCrossed));
      if (blocked) {
        fail("RELOCATION_TERRAIN_PATH_BLOCKED", terrain.id);
      }
    }
    if (start.elevation !== end.elevation && !usedTransitions.has(index - 1)) {
      fail("RELOCATION_ACCESS_POINT_REQUIRED", String(index - 1));
    }
  }
  if (usedTransitions.size !== transitions.size) {
    fail("RELOCATION_ELEVATION_TRANSITION_UNUSED");
  }
  return { points, distanceMilliInches,
    grassRemovedTerrainIds: [...grassRemovedTerrainIds].sort(),
    fullRoundBaseSweptPathChecked: leadingFootprint.shape === "round",
    fullRectangularBaseConservativeSweepChecked:
      leadingFootprint.shape === "rectangle" };
}
function supportAndGrass(state, actor, placements) {
  const grass = new Set();
  const supported = new Set();
  const sharedSurface = usesWave3FaqClarifications(state);
  for (const placement of placements) {
    const model = liveModels(actor).find((entry) => entry.id === placement.modelId);
    const footprint = footprintAt(state, actor, model, placement);
    const surface = sharedSurface ? deriveOfficialFinalPlacementSurfaceSupportV13(state, footprint) : null;
    const actualSupports = surface ? [...surface.supportTerrainIds] : [];
    for (const terrain of (state.board.terrain || []).filter((entry) => (
      entry.isRemoved !== true && entry.isDestroyed !== true))) {
      if (surface) {
        const isGrass = normalized(terrain.terrainKind) === "grass";
        if (!isGrass && (!terrain.standableHorizontalSurface || actualSupports.includes(terrain.id))) continue;
        if (!createOfficialTerrainCellFootprintsV1(terrain).some(cell => doOfficialPhysicalFootprintsOverlapV1(footprint, cell))) continue;
        if (!isGrass) fail("RELOCATION_TERRAIN_ENDPOINT_UNSUPPORTED", terrain.id);
        grass.add(terrain.id);
        continue;
      }
      const terrainGeometry = terrainFootprint(terrain);
      const terrainShape = { shape: "rectangle", vertices: rectangleVertices(terrainGeometry) };
      if (!footprintOverlap(footprint, terrainShape)) continue;
      if (normalized(terrain.terrainKind) === "grass") grass.add(terrain.id);
      else if (terrain.standableHorizontalSurface === true) {
        const bounds = footprintBounds(footprint);
        if (bounds.minX >= terrainGeometry.minX - TOLERANCE
          && bounds.maxX <= terrainGeometry.maxX + TOLERANCE
          && bounds.minY >= terrainGeometry.minY - TOLERANCE
          && bounds.maxY <= terrainGeometry.maxY + TOLERANCE) actualSupports.push(terrain.id);
      }
    }
    actualSupports.sort();
    if (!isDeepStrictEqual(actualSupports, placement.supportTerrainIds)) {
      fail("RELOCATION_TERRAIN_SUPPORT_MISMATCH", placement.modelId);
    }
    const highest = actualSupports.reduce((value, id) => Math.max(value,
      Number(state.board.terrain.find((entry) => entry.id === id)?.size || 0)), 0);
    const expectedElevation = surface?.elevation ?? (highest >= 3 ? "high" : highest >= 1 ? "mid" : "ground");
    if (placement.elevation !== expectedElevation) {
      fail("RELOCATION_TERRAIN_ELEVATION_MISMATCH", placement.modelId);
    }
    for (const id of actualSupports) supported.add(id);
  }
  return { supportedTerrainIds: [...supported].sort(),
    grassRemovedTerrainIds: [...grass].sort() };
}
function projectGeometry(state, actor, placements, ignoredTerrainIds) {
  // Candidate probes only edit the moving piece and replace the terrain list.
  // Untouched branches can be shared when the query owns a deep-frozen snapshot.
  const snapshot = isNativeParameterQuerySnapshot(state);
  const projected = snapshot
    ? { ...state, board: { ...state.board }, pieces: [...state.pieces] }
    : clone(state);
  const index = projected.pieces.findIndex((entry) => entry.id === actor.id);
  if (snapshot) projected.pieces[index] = clone(projected.pieces[index]);
  const piece = projected.pieces[index];
  piece.isOnField = true; piece.isInReserves = false;
  for (const model of piece.models) {
    const placement = placements.find((entry) => entry.modelId === model.id);
    if (!placement) continue;
    model.xInches = inches(placement.xMilliInches);
    model.yInches = inches(placement.yMilliInches);
    model.baseRotationDegrees = placement.rotationDegrees;
    model.elevation = placement.elevation;
    model.supportTerrainIds = [...placement.supportTerrainIds];
    model.isOnField = true;
  }
  const ignored = new Set(ignoredTerrainIds);
  projected.board.terrain = projected.board.terrain.filter((entry) => !ignored.has(entry.id));
  return { state: projected, actor: piece };
}
function enemyGapCheck(projected, actor, minimumExclusive) {
  if (!minimumExclusive) return;
  for (const model of liveModels(actor)) {
    for (const enemy of projected.pieces.filter((piece) => (
      piece.sideKey !== actor.sideKey && referencePiece(projected, piece)))) {
      for (const enemyModel of liveModels(enemy)) {
        const measurement = evaluateOfficialBaseMeasurementV1({
          state: projected,
          source: { kind: "model", unitId: actor.id, modelId: model.id },
          target: { kind: "model", unitId: enemy.id, modelId: enemyModel.id },
          dataBundle: projected.officialModelBaseGeometryDataBundle,
        });
        if (measurement.distanceMilliInches <= minimumExclusive + TOLERANCE) {
          fail("RELOCATION_ENEMY_GAP_REQUIRED", `${model.id}:${enemyModel.id}`);
        }
      }
    }
  }
}
function edgeConstraint(state, actor, leadingPlacement, leadingModel, side,
  maximumDistance, segment = null) {
  if (!EDGE_SIDES.has(side)) fail("RELOCATION_EDGE_INVALID", side);
  const footprint = footprintAt(state, actor, leadingModel, leadingPlacement);
  const bounds = footprintBounds(footprint);
  const width = milli(state.board.widthInches); const height = milli(state.board.heightInches);
  const extent = side === "top" ? height - bounds.minY
    : side === "bottom" ? bounds.maxY
      : side === "left" ? bounds.maxX : width - bounds.minX;
  if (extent > maximumDistance + TOLERANCE) fail("RELOCATION_EDGE_DISTANCE_EXCEEDED");
  if (segment) {
    const minimum = milli(segment.startInches); const maximum = milli(segment.endInches);
    const alongMin = new Set(["top", "bottom"]).has(side) ? bounds.minX : bounds.minY;
    const alongMax = new Set(["top", "bottom"]).has(side) ? bounds.maxX : bounds.maxY;
    if (alongMin < minimum - TOLERANCE || alongMax > maximum + TOLERANCE) {
      fail("RELOCATION_ENTRY_SEGMENT_EXCEEDED", segment.segmentId);
    }
  }
}
function pointToRectangleDistance(value, footprint) {
  const radians = -(footprint.rotationDegrees || 0) * Math.PI / 180;
  const dx = value.xMilliInches - footprint.center.xMilliInches;
  const dy = value.yMilliInches - footprint.center.yMilliInches;
  const x = (dx * Math.cos(radians)) - (dy * Math.sin(radians));
  const y = (dx * Math.sin(radians)) + (dy * Math.cos(radians));
  const outsideX = Math.max(Math.abs(x) - footprint.widthMilliInches / 2, 0);
  const outsideY = Math.max(Math.abs(y) - footprint.depthMilliInches / 2, 0);
  return Math.hypot(outsideX, outsideY);
}
function maximumTargetDistanceFromSource(source, target) {
  if (source.shape === "round" && target.shape === "round") {
    return Math.max(0, distance(source.center, target.center)
      + target.radiusMilliInches - source.radiusMilliInches);
  }
  if (target.shape === "rectangle") {
    return Math.max(...target.vertices.map((entry) => source.shape === "round"
      ? Math.max(0, distance(source.center, entry) - source.radiusMilliInches)
      : pointToRectangleDistance(entry, source)));
  }
  if (source.shape === "rectangle") {
    const centerDistance = pointToRectangleDistance(target.center, source);
    if (centerDistance > TOLERANCE) return centerDistance + target.radiusMilliInches;
    const radians = -(source.rotationDegrees || 0) * Math.PI / 180;
    const dx = target.center.xMilliInches - source.center.xMilliInches;
    const dy = target.center.yMilliInches - source.center.yMilliInches;
    const x = Math.abs((dx * Math.cos(radians)) - (dy * Math.sin(radians)));
    const y = Math.abs((dx * Math.sin(radians)) + (dy * Math.cos(radians)));
    const margin = Math.min(source.widthMilliInches / 2 - x,
      source.depthMilliInches / 2 - y);
    return Math.max(0, target.radiusMilliInches - margin);
  }
  fail("RELOCATION_FOOTPRINT_RELATION_UNSUPPORTED");
}
function anchorConstraint(state, route, actor, leadingPlacement, leadingModel, parameters,
  maximumDistance) {
  const anchorPiece = state.pieces.find((entry) => entry.id === parameters.anchorPieceId
    && entry.sideKey === actor.sideKey && entry.id !== actor.id && placementOrigin(state, route, entry));
  const anchorModel = liveModels(anchorPiece).find((entry) => (
    entry.id === parameters.anchorModelId));
  if (!anchorModel) fail("RELOCATION_FRIENDLY_ANCHOR_INVALID");
  const source = footprintAt(state, anchorPiece, anchorModel, {
    ...modelPoint(anchorModel), rotationDegrees: anchorModel.baseRotationDegrees || 0,
  });
  const target = footprintAt(state, actor, leadingModel, leadingPlacement);
  // Preserve the established round/rectangle predicate for signed legacy rooms.
  const simpleBase = (base) => base.shape === "round" || base.shape === "rectangle";
  const within = simpleBase(source) && simpleBase(target)
    ? maximumTargetDistanceFromSource(source, target) <= maximumDistance + TOLERANCE
    : isOfficialPhysicalFootprintWhollyWithinRangeV1({ source, target, rangeMilliInches: maximumDistance });
  if (!within) {
    fail("RELOCATION_FRIENDLY_ANCHOR_DISTANCE_EXCEEDED");
  }
}
function enemyZoneCheck(state, actor, placements) {
  const zones = Object.entries(state.officialDeploymentGeometryBinding
    ?.entryEdgesByPlayer || {}).filter(([sideKey]) => sideKey !== actor.sideKey)
    .flatMap(([, value]) => (value?.segments || []).map((segment) => segment.zoneRectangle));
  for (const placement of placements) {
    const model = liveModels(actor).find((entry) => entry.id === placement.modelId);
    const footprint = footprintAt(state, actor, model, placement);
    if (zones.some((zone) => footprintOverlap(footprint, {
      shape: "rectangle", vertices: rectangleVertices({
        minX: milli(zone.xMin), maxX: milli(zone.xMax),
        minY: milli(zone.yMin), maxY: milli(zone.yMax),
      }),
    }))) fail("RELOCATION_ENEMY_ZONE_OF_INFLUENCE_PROHIBITED", model.id);
  }
}

export function describeOfficialNonEntryEdgeDeployV1(input = {}) {
  const { state } = input;
  verifyOfficialModelBaseGeometryDataBundleV1(state?.officialModelBaseGeometryDataBundle);
  const actor = state.pieces?.find((entry) => entry.id === input.pieceId);
  if (!livePiece(actor) || actor.isOnField === true || actor.isInReserves !== true) {
    fail("NON_ENTRY_EDGE_DEPLOY_RESERVE_UNIT_REQUIRED", String(input.pieceId || ""));
  }
  const profile = movementProfile(state, actor);
  const modelIds = liveModels(actor).map((entry) => entry.id).sort();
  const edges = nonEntrySides(state).filter((side) => !lockedEdges(
    state, actor.sideKey).has(side));
  if (modelIds.length === 0 || edges.length === 0) {
    fail("NON_ENTRY_EDGE_DEPLOY_DOMAIN_EMPTY", actor.id);
  }
  const body = {
    schema: "starcraft_tmg_official_non_entry_edge_deploy_description_v1",
    semanticVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
    pieceId: actor.id, sideKey: actor.sideKey,
    modelIds, edgeSides: edges,
    modelFootprints: liveModels(actor).map((model) => ({
      modelId: model.id, baseShape: model.baseShape,
      baseWidthMilliInches: milli(model.baseWidthInches),
      baseDepthMilliInches: milli(model.baseDepthInches),
    })).sort((left, right) => left.modelId.localeCompare(right.modelId)),
    maxDistanceMilliInches: milli(profile.currentDeploySpeedInches),
    coherencyRangeMilliInches: horizontalCoherency(state, actor, true),
    minimumEnemyGapMilliInchesExclusive:
      Number(input.minimumEnemyGapMilliInchesExclusive || 10000),
    fullBaseBoundaryRequired: true,
    completeFormationCoherencyRequired: true,
    enemyZoneOfInfluenceStillApplies: true,
    rulesTruth: "official_relocation_non_entry_edge_deploy_description",
    trainingTruth: false,
  };
  return freezeDeep({ ...body, descriptionHash: hashStarcraftTmgContract(body) });
}

export function planOfficialNonEntryEdgeDeployV1(input = {}) {
  const { state, parameters } = input;
  const description = describeOfficialNonEntryEdgeDeployV1(input);
  const actor = state.pieces.find((entry) => entry.id === description.pieceId);
  if (!object(parameters) || Object.keys(parameters).some((key) => ![
    "leadingModelId", "placements", "edgeSide",
  ].includes(key))) fail("NON_ENTRY_EDGE_DEPLOY_PARAMETERS_INVALID");
  const { leadingModelId, placements } = canonicalPlacements(actor, parameters);
  const leadingPlacement = placements.find((entry) => entry.modelId === leadingModelId);
  const leadingModel = liveModels(actor).find((entry) => entry.id === leadingModelId);
  const edgeSide = String(parameters.edgeSide || "");
  if (!description.edgeSides.includes(edgeSide)) {
    fail("NON_ENTRY_EDGE_DEPLOY_EDGE_INVALID", edgeSide);
  }
  const terrain = supportAndGrass(state, actor, placements);
  const ignoredTerrainIds = [...new Set([
    ...terrain.supportedTerrainIds, ...terrain.grassRemovedTerrainIds,
  ])].sort();
  edgeConstraint(state, actor, leadingPlacement, leadingModel, edgeSide,
    description.maxDistanceMilliInches);
  enemyZoneCheck(state, actor, placements);
  const projected = projectGeometry(state, actor, placements, ignoredTerrainIds);
  const coherency = evaluateOfficialCoherencyPlacementV1({
    state: projected.state, actor: projected.actor,
    dataBundle: state.officialModelBaseGeometryDataBundle,
    coherencyRangeMilliInches: description.coherencyRangeMilliInches,
    plan: { planId: `non-entry-${description.descriptionHash.slice(0, 24)}`,
      leadingModelId, placements: placements.map((entry) => ({
        ...entry, outcome: "placed",
      })), currentlyEngagedEnemyUnitIds: [],
    closestLegalPlacementDenominatorComplete: false },
  });
  enemyGapCheck(projected.state, projected.actor,
    description.minimumEnemyGapMilliInchesExclusive);
  const canonicalParameters = { leadingModelId, placements, edgeSide };
  const body = {
    schema: "starcraft_tmg_official_non_entry_edge_deploy_geometry_plan_v1",
    semanticVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
    sourceDefinitionId: String(input.sourceDefinitionId || ""),
    pieceId: actor.id, descriptionHash: description.descriptionHash,
    leadingModelId, finalModelPositions: placements,
    edgeSide, maxDistanceMilliInches: description.maxDistanceMilliInches,
    coherencyRangeMilliInches: description.coherencyRangeMilliInches,
    minimumEnemyGapMilliInchesExclusive:
      description.minimumEnemyGapMilliInchesExclusive,
    coherencyResultHash: coherency.resultHash,
    grassRemovedTerrainIds: terrain.grassRemovedTerrainIds,
    fullBaseBoundaryChecked: true, rectangularEndpointBasesChecked: true,
    completeFormationCoherencyChecked: true,
    enemyZoneOfInfluenceChecked: true,
    rulesTruth: "official_relocation_non_entry_edge_deploy_geometry",
    trainingTruth: false,
  };
  return freezeDeep({ canonicalParameters,
    geometryPlan: { ...body, geometryPlanHash: hashStarcraftTmgContract(body) },
    description });
}

export function applyOfficialNonEntryEdgeDeployPlanV1(input = {}) {
  const plan = input.geometryPlan;
  if (!object(plan)
    || plan.schema !== "starcraft_tmg_official_non_entry_edge_deploy_geometry_plan_v1"
    || plan.geometryPlanHash !== hashStarcraftTmgContract(without(plan,
      ["geometryPlanHash"]))) fail("NON_ENTRY_EDGE_DEPLOY_GEOMETRY_PLAN_INVALID");
  const state = clone(input.state);
  const actor = state.pieces?.find((entry) => entry.id === plan.pieceId);
  if (!livePiece(actor) || actor.isOnField === true || actor.isInReserves !== true) {
    fail("NON_ENTRY_EDGE_DEPLOY_RESERVE_UNIT_REQUIRED", plan.pieceId);
  }
  placeActor(state, actor, { planHash: plan.geometryPlanHash,
    geometryPlan: { ...plan,
      finalModelPositions: plan.finalModelPositions,
      leadingModelId: plan.leadingModelId,
      grassRemovedTerrainIds: plan.grassRemovedTerrainIds } });
  actor.deploymentStatus = "deployed";
  const manifest = state.reserveManifestBySide?.[actor.sideKey]?.find((entry) => (
    entry.pieceId === actor.id));
  if (manifest) manifest.deploymentStatus = "deployed";
  return freezeDeep(state);
}

function instantiate(bundle, state, domain, parameters = {}, committedSet = false) {
  const current = committedSet ? domain : enumerate(bundle, state, { sideKey: domain?.sideKey,
    includeDisabled: true }).parameterDomains.find((entry) => (
    entry.domainId === domain?.domainId));
  if (!current || !isDeepStrictEqual(current, domain)) {
    fail("RELOCATION_PARAMETER_DOMAIN_STALE");
  }
  const route = bundle.routes.find((entry) => entry.definitionId === domain.definitionId);
  const sourceActor = state.pieces.find((entry) => entry.id === domain.pieceId);
  const actor = route?.movesOwnScarab ? state.pieces.find(piece=>piece.id===domain.constraints.movingChildPieceId) : sourceActor;
  if (!route || !sourceActor || !actor || !object(parameters)) fail("RELOCATION_ACTION_INPUT_INVALID");
  let paymentCardInstanceIds;
  if (bundle.schema === currentBundleSchema) {
    const allowed = [...domain.parameterSchema.required, ...(domain.parameterSchema.optional || [])];
    if (Object.keys(parameters).some(key => !allowed.includes(key))) {
      fail('RELOCATION_SEMANTIC_PARAMETERS_REQUIRED');
    }
  }
  if (!committedSet && currentPaidRoute(bundle, route)) {
    paymentCardInstanceIds = parameters.paymentCardInstanceIds;
    if (!Array.isArray(paymentCardInstanceIds) || new Set(paymentCardInstanceIds).size !== paymentCardInstanceIds.length) {
      fail('RELOCATION_PAYMENT_SELECTION_INVALID');
    }
    paymentCardInstanceIds = [...paymentCardInstanceIds].sort();
    if (!domain.parameterSchema.paymentCardInstanceIds.enum.some(ids => isDeepStrictEqual(ids, paymentCardInstanceIds))) {
      fail('RELOCATION_PAYMENT_SELECTION_INVALID');
    }
  }
  let canonicalParameters;
  let geometryPlan = null;
  let bloodshardBlink;
  if (route.definitionId === WRATH) {
    if (!domain.parameterSchema.friendlyDamagePayment.enum.includes(parameters.friendlyDamagePayment)) {
      fail('ALARAK_FRIENDLY_DAMAGE_PAYMENT_STALE');
    }
    canonicalParameters = { friendlyDamagePayment: parameters.friendlyDamagePayment };
  } else if (route.effectKind === "deployment_edge_lock") {
    const edgeSide = String(parameters.edgeSide || "");
    if (!domain.parameterSchema.edgeSide.enum.includes(edgeSide)
      || Object.keys(parameters).some((key) => key !== "edgeSide")) {
      fail("RELOCATION_EDGE_LOCK_PARAMETERS_INVALID");
    }
    canonicalParameters = { edgeSide };
  } else {
    const { leadingModelId, placements } = canonicalPlacements(actor, parameters);
    const leadingPlacement = placements.find((entry) => entry.modelId === leadingModelId);
    const leadingModel = liveModels(actor).find((entry) => entry.id === leadingModelId);
    const terrain = supportAndGrass(state, actor, placements);
    const ignoredTerrainIds = [...new Set([
      ...terrain.supportedTerrainIds, ...terrain.grassRemovedTerrainIds,
    ])].sort();
    let pathResult = null, entrySource;
    if (route.effectKind === "extra_move") {
      pathResult = canonicalPath(state, actor, leadingModel, leadingPlacement,
        parameters.path, domain.constraints.maxDistanceMilliInches,
        parameters.elevationTransitions || []);
    } else if (route.effectKind === "direct_place") {
      const start = modelPoint(leadingModel);
      if (distance(start, leadingPlacement)
        > domain.constraints.maxDistanceMilliInches + TOLERANCE) {
        fail("RELOCATION_PLACE_DISTANCE_EXCEEDED");
      }
      if (parameters.bloodshardTargetUnitId !== undefined) {
        const formation = hasOfficialSlayerDirectedActionsV1(state)
          ? { placements, coherencyRangeMilliInches: domain.constraints.coherencyRangeMilliInches,
            minimumEnemyGapMilliInches: domain.constraints.minimumEnemyGapMilliInchesExclusive
              ? domain.constraints.minimumEnemyGapMilliInchesExclusive + TOLERANCE + 1 : 0 }
          : undefined;
        bloodshardBlink = prepareOfficialBloodshardBlinkV1(state, actor, leadingModel, leadingPlacement,
          parameters.bloodshardTargetUnitId, formation);
      }
    } else if (route.effectKind === "entry_edge_place") {
      const segmentId = String(parameters.entrySegmentId || "");
      const segment = entrySegments(state, actor, route).find((entry) => (
        entry.segmentId === segmentId));
      if (!segment) fail("RELOCATION_ENTRY_SEGMENT_INVALID", segmentId);
      if(segment.kind==='unit_base_perimeter'){
        const leader=footprintAt(state,actor,leadingModel,leadingPlacement);
        if(maximumTargetDistanceFromSource({shape:'round',center:segment.center,radiusMilliInches:segment.radiusMilliInches},leader)
          > domain.constraints.maxDistanceMilliInches+TOLERANCE)fail('RELOCATION_EDGE_DISTANCE_EXCEEDED');
        assertUnitEntryElevation(state,segment,placements);
        enemyZoneCheck(state,actor,placements);
        entrySource=unitEntryReceipt(segment,projectOfficialDeploymentSupplyV1(state,actor.sideKey,actor.id).requestedSupply);
      }else edgeConstraint(state, actor, leadingPlacement, leadingModel, segment.side,
        domain.constraints.maxDistanceMilliInches, segment);
    } else if (route.effectKind === "friendly_anchor_place") {
      anchorConstraint(state, route, actor, leadingPlacement, leadingModel, parameters,
        domain.constraints.maxDistanceMilliInches);
    } else if (route.effectKind === "non_entry_edge_deploy") {
      const edgeSide = String(parameters.edgeSide || "");
      if (!domain.parameterSchema.edgeSide.enum.includes(edgeSide)) {
        fail("RELOCATION_NON_ENTRY_EDGE_INVALID", edgeSide);
      }
      edgeConstraint(state, actor, leadingPlacement, leadingModel, edgeSide,
        domain.constraints.maxDistanceMilliInches);
      enemyZoneCheck(state, actor, placements);
    }
    const projected = projectGeometry(state, actor, placements, ignoredTerrainIds);
    const assaultPlace = bundle.schema === currentBundleSchema && state.phase === 'assault'
      && route.effectKind === 'direct_place' && !route.minimumEnemyGapMilliInchesExclusive;
    const evaluateCoherency = assaultPlace ? evaluateOfficialAssaultPlaceCoherencyV1 : evaluateOfficialCoherencyPlacementV1;
    const coherency = evaluateCoherency({
      state: projected.state, actor: projected.actor,
      ...(assaultPlace ? { assaultPlaceSourceDefinitionId: route.definitionId } : {}),
      dataBundle: state.officialModelBaseGeometryDataBundle,
      coherencyRangeMilliInches: domain.constraints.coherencyRangeMilliInches,
      plan: { planId: `relocation-${domain.domainId.slice(-24)}`,
        leadingModelId, placements: placements.map((entry) => ({
          ...entry, outcome: "placed",
        })), currentlyEngagedEnemyUnitIds: [],
      closestLegalPlacementDenominatorComplete: false },
    });
    enemyGapCheck(projected.state, projected.actor,
      domain.constraints.minimumEnemyGapMilliInchesExclusive);
    canonicalParameters = { leadingModelId, placements,
      ...(bloodshardBlink ? { bloodshardTargetUnitId: bloodshardBlink.targetUnitId } : {}),
      ...(paymentCardInstanceIds ? { paymentCardInstanceIds } : {}),
      ...(pathResult ? { path: pathResult.points,
        elevationTransitions: clone(parameters.elevationTransitions || []) } : {}),
      ...(parameters.entrySegmentId
        ? { entrySegmentId: String(parameters.entrySegmentId) } : {}),
      ...(parameters.edgeSide ? { edgeSide: String(parameters.edgeSide) } : {}),
      ...(parameters.anchorPieceId ? { anchorPieceId: String(parameters.anchorPieceId),
        anchorModelId: String(parameters.anchorModelId) } : {}) };
    geometryPlan = seal({
      schema: "starcraft_tmg_official_relocation_geometry_plan_v1",
      semanticVersion: "1.0.0",
      definitionId: route.definitionId,
      effectKind: route.effectKind,
      pieceId: actor.id,
      leadingModelId,
      finalModelPositions: placements,
      ...(entrySource ? {entrySource} : {}),
      distanceTravelledMilliInches: pathResult?.distanceMilliInches || null,
      maxDistanceMilliInches: domain.constraints.maxDistanceMilliInches,
      coherencyRangeMilliInches: domain.constraints.coherencyRangeMilliInches,
      coherencyResultHash: coherency.resultHash,
      grassRemovedTerrainIds: [...new Set([
        ...terrain.grassRemovedTerrainIds,
        ...(pathResult?.grassRemovedTerrainIds || []),
      ])].sort(),
      fullBaseBoundaryChecked: true,
      fullRoundBaseSweptPathChecked:
        route.effectKind === "extra_move" ? true : null,
      rectangularEndpointBasesChecked: true,
      completeFormationCoherencyChecked: true,
      pathIgnoredForPlaceEffects: PLACEMENT_EFFECTS.has(route.effectKind),
      rulesTruth: "official_current_product_relocation_geometry",
      trainingTruth: false,
    }, "geometryPlanHash");
  }
  const plan = seal({
    schema: "starcraft_tmg_official_relocation_ability_plan_v1",
    semanticVersion: "1.0.0",
    domainId: domain.domainId,
    definitionId: route.definitionId,
    sourceFeatureHash: route.sourceFeatureHash,
    sourceInstanceId: domain.sourceInstanceId,
    sourceKind: route.sourceKind,
    sideKey: domain.sideKey,
    phase: domain.phase,
    pieceId: sourceActor.id,
    abilityName: route.abilityName,
    effectKind: route.effectKind,
    canonicalParameters,
    geometryPlan,
    ...(bloodshardBlink ? { bloodshardBlink } : {}),
    sourceRouteHash: route.routeHash,
    rulesTruth: "official_current_product_relocation_ability_plan",
    trainingTruth: false,
  }, "planHash");
  const action = freezeDeep({
    actionType: "resolve_relocation_ability",
    sideKey: domain.sideKey,
    phase: domain.phase,
    pieceId: sourceActor.id,
    definitionId: route.definitionId,
    abilityName: route.abilityName,
    relocationPlan: plan,
    executorId: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
    executorVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
  });
  return freezeDeep({
    schemaVersion: "starcraft_tmg_official_parameter_instantiation_v1",
    canonicalParameters,
    action,
    rulesTruth: "official_current_product_relocation_instantiation",
    trainingTruth: false,
  });
}

function preview(bundle, state, request = {}) {
  const instantiated = instantiate(bundle, state, request.domain,
    request.parameters || {});
  return seal({
    schema: "starcraft_tmg_official_relocation_preview_v1",
    semanticVersion: "1.0.0",
    action: instantiated.action,
    actionHash: hashStarcraftTmgContract(instantiated.action),
    geometryPlanHash:
      instantiated.action.relocationPlan.geometryPlan?.geometryPlanHash || null,
    confirmationClass: request.domain.confirmationClass,
    mutationApplied: false,
    rulesAuthority: true,
    rulesTruth: "official_current_product_relocation_preview",
    trainingTruth: false,
  }, "previewHash");
}
function placeActor(state, actor, plan) {
  const positions = new Map(plan.geometryPlan.finalModelPositions.map((entry) => (
    [entry.modelId, entry])));
  for (const model of actor.models) {
    const placement = positions.get(model.id);
    if (!placement) continue;
    model.xInches = inches(placement.xMilliInches);
    model.yInches = inches(placement.yMilliInches);
    model.baseRotationDegrees = placement.rotationDegrees;
    model.elevation = placement.elevation;
    model.supportTerrainIds = [...placement.supportTerrainIds];
    model.isOnField = true;
  }
  const leading = positions.get(plan.geometryPlan.leadingModelId);
  actor.xInches = inches(leading.xMilliInches);
  actor.yInches = inches(leading.yMilliInches);
  actor.isOnField = true; actor.isInReserves = false;
  actor.statuses = (actor.statuses || []).filter((entry) => statusName(entry) !== "stationary");
  actor.inCoherency = true;
  actor.coherencyStatus = { schemaVersion: "starcraft_tmg_unit_coherency_status_v1",
    status: "in_coherency", isOutOfCoherency: false,
    coherencyRangeMilliInches: plan.geometryPlan.coherencyRangeMilliInches };
  actor.lastLeadingModelId = plan.geometryPlan.leadingModelId;
  actor.lastRelocationAbilityPlanHash = plan.planHash;
  for (const terrainId of plan.geometryPlan.grassRemovedTerrainIds) {
    const terrain = state.board.terrain.find((entry) => entry.id === terrainId);
    if (terrain) terrain.isRemoved = true;
  }
}
function openAfterActionWindow(state, actor) {
  state.selectedRosterActivationWindow = {
    schema: "starcraft_tmg_selected_roster_activation_window_v1",
    round: Number(state.round), phase: state.phase, sideKey: actor.sideKey,
    pieceId: actor.id, stage: "after_action", trainingTruth: false,
  };
}
function alternateAfterEndedActivation(state, sideKey) {
  alternateOfficialPhaseActivationV1(state, sideKey, state.phase);
}
function verifyAction(bundle, stateInput, action) {
  if (!object(action) || action.executorId !== OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID
    || action.executorVersion !== OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION
    || action.actionType !== "resolve_relocation_ability") {
    fail("RELOCATION_ACTION_INVALID");
  }
  const domain = enumerate(bundle, stateInput, { sideKey: action.sideKey,
    includeDisabled: true }).parameterDomains.find((entry) => (
    entry.domainId === action.relocationPlan?.domainId));
  if (!domain) fail("RELOCATION_ACTION_DOMAIN_STALE");
  const expected = instantiate(bundle, stateInput, domain,
    action.relocationPlan.canonicalParameters);
  if (!isDeepStrictEqual(expected.action, action)) fail("RELOCATION_ACTION_STALE");
  return bundle.routes.find((entry) => entry.definitionId === action.definitionId);
}
function commitPayment(bundle, state, action, route) {
  const actor = state.pieces.find((entry) => entry.id === action.pieceId);
  const events = [];
  if (route.definitionId===WRATH) events.push(payAlarakDamage(state,actor,action.relocationPlan.canonicalParameters.friendlyDamagePayment,route.definitionId));
  if (currentPaidRoute(bundle, route)) {
    const ids = action.relocationPlan.canonicalParameters.paymentCardInstanceIds;
    const cost = currentResourceCost(state, route, actor, { planHash: action.relocationPlan.planHash, consume: true });
    const payment = resolveOfficialAbilityResourcePaymentFromCardsV1({ cardDataBundle: state.officialCardBuildPaymentDataBundle,
      resourceType: route.resourceType, resourceCost: cost.effectiveResourceCost,
      cardInstances: ids.map(id => state.cardResources[action.sideKey].find(card => card.cardInstanceId === id)) });
    for (const card of state.cardResources[action.sideKey]) {
      if (payment.selectedCardsExhaustOnCommit.includes(card.cardInstanceId)) card.readiness = 'exhausted';
    }
    events.push({ type: 'relocation_resource_paid', resourceType: route.resourceType,
      resourceCost: cost.effectiveResourceCost, paymentResultHash: payment.resultHash,
      exhaustedCardInstanceIds: payment.selectedCardsExhaustOnCommit, trainingTruth: false });
    consumeOfficialUnitAbilityModifiersV1(state, cost, { definitionId: route.definitionId, planHash: action.relocationPlan.planHash }, events);
  }
  if (route.sourceKind === "card_feature") {
    const card = (state.cardResources?.[action.sideKey] || []).find((entry) => (
      entry.cardInstanceId === action.relocationPlan.sourceInstanceId));
    if (!card || card.readiness !== "ready") fail("RELOCATION_SOURCE_CARD_NOT_READY");
    card.readiness = "exhausted";
    events.push({ type: "ability_source_card_exhausted",
      cardInstanceId: card.cardInstanceId, trainingTruth: false });
  }
  return events;
}
function recordActiveUse(state, action, route) {
  if (route.activationKind !== "active") return;
  state.activeAbilityUseHistory = state.activeAbilityUseHistory || [];
  state.activeAbilityUseHistory.push({
    useKey: `${state.round}:${route.abilityName}:${action.pieceId}`,
    round: Number(state.round), phase: state.phase, sideKey: action.sideKey,
    pieceId: action.pieceId, routeId: route.definitionId,
    ...(route.useScope === 'source_card' ? { sourceInstanceId: action.relocationPlan.sourceInstanceId } : {}),
    abilityName: route.abilityName, planHash: action.relocationPlan.planHash,
    trainingTruth: false,
  });
}
function settleRelocation(bundle, state, action, route, events, options, committedSet = false) {
  const actor = state.pieces.find((entry) => entry.id === action.pieceId);
  if (route.definitionId === WRATH) {
    state.pendingOfficialHighlordRun = { pieceId: actor.id, round: state.round, phase: state.phase,
      distanceInches: highlordLostSupply(state, actor) >= 6 ? 6 : 4, sourcePlanHash: action.relocationPlan.planHash };
    events.push({ type: 'alarak_run_granted', ...state.pendingOfficialHighlordRun });
  } else if (route.effectKind === "deployment_edge_lock") {
    state.board.deploymentEdgeLocks = state.board.deploymentEdgeLocks || [];
    const edgeSide = action.relocationPlan.canonicalParameters.edgeSide;
    state.board.deploymentEdgeLocks.push({
      lockId: `edge-lock-${hashStarcraftTmgContract({ round: state.round,
        definitionId: route.definitionId, edgeSide }).slice(0, 20)}`,
      edgeSide, sourceSideKey: action.sideKey,
      targetSideKey: action.sideKey === "player1" ? "player2" : "player1",
      sourceDefinitionId: route.definitionId,
      sourceFeatureHash: route.sourceFeatureHash,
      roundApplied: Number(state.round), expiresAt: "round_end",
      trainingTruth: false,
    });
    events.push({ type: "enemy_deployment_edge_locked", edgeSide,
      expiresAt: "round_end", trainingTruth: false });
  } else {
    const movedPiece = route.movesOwnScarab
      ? state.pieces.find(piece=>piece.id===action.relocationPlan.geometryPlan.pieceId) : actor;
    placeActor(state, movedPiece, action.relocationPlan);
    if (action.relocationPlan.bloodshardBlink) {
      events.push(grantOfficialBloodshardBlinkV1(state, movedPiece, action.relocationPlan.bloodshardBlink));
    }
    const deploymentResolved = ["deploy_from_reserves", "special_deploy"]
      .includes(route.actionKind);
    if (deploymentResolved) {
      actor.deploymentStatus = "deployed";
      const manifest = state.reserveManifestBySide?.[actor.sideKey]?.find((entry) => (
        entry.pieceId === actor.id));
      if (manifest) manifest.deploymentStatus = "deployed";
    }
    if (route.activationEnds === true) {
      actor.activatedPhases = { movement: false, assault: false, combat: false,
        ...(actor.activatedPhases || {}), movement: true };
      delete state.selectedRosterActivationWindow;
      alternateAfterEndedActivation(state, actor.sideKey);
    } else if (route.opensAfterActionWindow === true) {
      if (route.replacesStandardAction === true || route.actionKind === "special_deploy") {
        actor.activatedPhases = { movement: false, assault: false, combat: false,
          ...(actor.activatedPhases || {}), movement: true };
      }
      openAfterActionWindow(state, actor);
    }
    events.push({ type: "relocation_ability_resolved",
      definitionId: route.definitionId, abilityName: route.abilityName,
      effectKind: route.effectKind, pieceId: movedPiece.id,
      ...(route.movesOwnScarab ? {parentPieceId:actor.id,ruleAtomId:OFFICIAL_REAVER_CHILD_CONTINUATION_ATOM} : {}),
      leadingModelId: action.relocationPlan.geometryPlan.leadingModelId,
      geometryPlanHash: action.relocationPlan.geometryPlan.geometryPlanHash,
      deploymentResolved, actionLimitConsumed: route.actionLimitConsumed ?? null,
      trainingTruth: false });
  }
  if (!committedSet) recordActiveUse(state, action, route);
  if (bundle.schema === currentBundleSchema && route.activationKind === 'active') {
    openOfficialSelectedRosterSpecialAbilityWindowV1(state, action.sideKey, actor.id, state.phase);
  }
  state.relocationAbilityHistory = state.relocationAbilityHistory || [];
  state.relocationAbilityHistory.push({
    round: Number(state.round), phase: state.phase, sideKey: action.sideKey,
    pieceId: actor.id, definitionId: route.definitionId,
    effectKind: route.effectKind,
    deploymentResolved: ["deploy_from_reserves", "special_deploy"]
      .includes(route.actionKind),
    ...(action.relocationPlan.geometryPlan?.entrySource ? {entrySource:clone(action.relocationPlan.geometryPlan.entrySource)} : {}),
    actorBiological: (actor.combatTags || []).map(normalized).includes("biological"),
    planHash: action.relocationPlan.planHash, events: clone(events), trainingTruth: false,
  });
  state.log = state.log || [];
  state.log.push({ id: `log-${state.log.length + 1}`, round: Number(state.round),
    phase: state.phase, action: clone(action), events: clone(events) });
  return freezeDeep({ ok: true,
    schema: "starcraft_tmg_official_relocation_transition_v1",
    runtimeId: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
    runtimeVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
    postRevision: Number(options?.postRevision || 0),
    state: freezeDeep(state), action: clone(action), events,
    rulesTruth: "official_current_product_relocation_transition",
    trainingTruth: false });
}
function apply(bundle, stateInput, { action, options } = {}) {
  const route = verifyAction(bundle, stateInput, action);
  const state = clone(stateInput);
  return settleRelocation(bundle, state, action, route, commitPayment(bundle, state, action, route), options);
}

function committedSetDomain(bundle, state, original) {
  const plan = original.relocationPlan;
  const route = bundle.routes.find(row => row.definitionId === original.definitionId);
  const actor = state.pieces.find(row => row.id === original.pieceId);
  if (!route || route.routeHash !== plan.sourceRouteHash || !PLACEMENT_EFFECTS.has(route.effectKind)
    || route.movesOwnScarab || plan.geometryPlan?.pieceId !== original.pieceId || !livePiece(actor)
    || state.activeSideKey !== original.sideKey || state.phase !== original.phase) {
    fail("RELOCATION_COMMITTED_SET_INVALID");
  }
  const fromReserves = ["deploy_from_reserves", "special_deploy"].includes(route.actionKind);
  if (fromReserves ? !deployTimingAvailable(state, route, original.sideKey, actor)
    || !projectOfficialDeploymentSupplyV1(state, actor.sideKey, actor.id).poolRequirementSatisfied
    : !activePiece(actor)) fail("RELOCATION_COMMITTED_SET_ACTOR_UNAVAILABLE");
  if (route.requiresUnengaged && deriveOfficialEngagementGraphV2(state).engagedUnitIds.includes(actor.id)) {
    fail("RELOCATION_COMMITTED_SET_ACTOR_UNAVAILABLE");
  }
  if (route.effectKind !== "non_entry_edge_deploy") assertOfficialInfestationPlacementV1(state, actor.id, 'place');
  if (plan.canonicalParameters.bloodshardTargetUnitId !== undefined
    && !listOfficialBloodshardBlinkTargetsV1(state, actor).includes(plan.canonicalParameters.bloodshardTargetUnitId)) {
    fail("RELOCATION_COMMITTED_SET_TARGET_LOST");
  }
  return domainFor(bundle, state, route, { sourceInstanceId: plan.sourceInstanceId }, actor, actor, plan);
}
function prepareCommittedSet(bundle, state, original, parameters) {
  const targetId = original.relocationPlan.canonicalParameters.bloodshardTargetUnitId;
  if (parameters?.bloodshardTargetUnitId !== targetId) fail("RELOCATION_COMMITTED_SET_TARGET_CHANGED");
  return instantiate(bundle, state, committedSetDomain(bundle, state, original), parameters, true);
}

function applicableRelocationModifierRoutes(bundle, piece) {
  return (bundle?.routes || []).filter(route => QUERY_EFFECTS.has(route.effectKind)
    && route.recordKey === piece.officialUnitRecordKey && fieldedFeature(piece, route)
    && (activePiece(piece) || route.reserveExplicit === true
      || (bundle.schema === currentBundleSchema && route.effectKind === 'displacement_permission'
        && piece.isStructure === true && piece.isOnField === true && livePiece(piece))));
}

function hasBurrowMovementPermission(piece, routes) {
  return (piece.statuses || []).some(entry => statusName(entry) === "burrowed")
    && routes.some(entry => entry.effectKind === "burrow_movement_permission");
}

export function hasOfficialTunnelingClawsMovementV1(state, piece, actionType) {
  return (actionType === "move" || actionType === "run")
    && hasBurrowMovementPermission(piece, applicableRelocationModifierRoutes(state.officialRelocationFamilySourceBundle, piece));
}

function query(bundle, state, request = {}) {
  const queryKind = String(request.queryKind || request.kind || "");
  if (queryKind === "instantiate_parameterized_action") {
    const domain = enumerate(bundle, state, { sideKey: request.sideKey
      || state.activeSideKey, includeDisabled: true }).parameterDomains.find((entry) => (
      entry.domainId === request.domainId));
    if (!domain) fail("RELOCATION_QUERY_DOMAIN_STALE");
    const result = preview(bundle, state, { domain, parameters: request.parameters || {} });
    return seal({ schema: "starcraft_tmg_official_relocation_query_v1",
      semanticVersion: "1.0.0", queryKind, precision: "exact",
      result: { preview: result, action: result.action },
      source: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
      rulesAuthority: true, mutationAuthority: false,
      sourceRefreshPerformed: false, trainingTruth: false }, "queryReceiptHash");
  }
  if (queryKind !== "relocation_modifier_projection"
    && queryKind !== "definition_routes") {
    fail("RELOCATION_QUERY_KIND_UNSUPPORTED", queryKind);
  }
  if (queryKind === "definition_routes") {
    return seal({ schema: "starcraft_tmg_official_relocation_query_v1",
      semanticVersion: "1.0.0", queryKind, precision: "exact",
      result: { routes: bundle.routes.map(route => ({ ...clone(route),
        ...officialAbilityReferenceConstraintsV13(state, route, referenceRoles(route)) })), routeCount: bundle.routeCount },
      source: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
      rulesAuthority: true, mutationAuthority: false,
      sourceRefreshPerformed: false, trainingTruth: false }, "queryReceiptHash");
  }
  const piece = state.pieces.find((entry) => entry.id === request.pieceId);
  if (!piece) fail("RELOCATION_QUERY_PIECE_UNKNOWN", String(request.pieceId || ""));
  const routes = applicableRelocationModifierRoutes(bundle, piece);
  const tunneling = hasBurrowMovementPermission(piece, routes);
  const result = {
    pieceId: piece.id,
    applicableDefinitionIds: routes.map((entry) => entry.definitionId).sort(),
    retainsBurrowedStatusOnMoveAndRun: tunneling,
    mayMoveThroughOtherUnitBases: tunneling,
    maximumImpassableTerrainSize: Math.max(0, ...routes.filter((entry) => (
      entry.effectKind === "raptor_terrain_permission"))
      .map((entry) => Number(entry.maximumImpassableTerrainSize || 0))),
    mayChangeElevationWithoutAccessPoints: routes.some((entry) => (
      entry.effectKind === "raptor_terrain_permission")),
    hasDisplacement: routes.some((entry) => (
      entry.effectKind === "displacement_permission")),
    deploymentStimpackCostReduction: Math.max(0, ...routes.filter((entry) => (
      entry.effectKind === "deployment_stimpack_discount"))
      .map((entry) => Number(entry.resourceCostReduction || 0))),
    minimumStimpackCost: routes.some((entry) => (
      entry.effectKind === "deployment_stimpack_discount")) ? 0 : null,
    consumerContract: "movement_and_deploy_runtimes_query_before_resolution",
    trainingTruth: false,
  };
  return seal({ schema: "starcraft_tmg_official_relocation_query_v1",
    semanticVersion: "1.0.0", queryKind, precision: "exact", result,
    source: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
    rulesAuthority: true, mutationAuthority: false,
    sourceRefreshPerformed: false, trainingTruth: false }, "queryReceiptHash");
}

function lifecycle(stateInput, request = {}) {
  const eventKind = String(request.eventKind || "");
  if (!new Set(["round_end", "cleanup_and_refresh"]).has(eventKind)) return null;
  const state = clone(stateInput);
  const before = state.board?.deploymentEdgeLocks?.length || 0;
  state.board.deploymentEdgeLocks = (state.board?.deploymentEdgeLocks || []).filter((entry) => (
    eventKind === "round_end" ? entry.expiresAt !== "round_end" : false));
  const removed = before - state.board.deploymentEdgeLocks.length;
  if (removed === 0) return state;
  state.log = state.log || [];
  state.log.push({ id: `log-${state.log.length + 1}`, round: Number(state.round || 0),
    phase: state.phase || null,
    action: { actionType: "relocation_lifecycle", eventKind },
    events: [{ type: "deployment_edge_locks_expired", eventKind, count: removed,
      trainingTruth: false }] });
  return state;
}

export function createOfficialRelocationFamilyAdapterV1(bundle) {
  verifyOfficialRelocationFamilySourceBundleV1(bundle);
  const descriptor = freezeDeep({
    adapterId: OFFICIAL_RELOCATION_FAMILY_ADAPTER_ID,
    adapterVersion: OFFICIAL_RELOCATION_FAMILY_ADAPTER_VERSION,
    adapterKind: "exact_runtime",
    coveredDefinitionCount: bundle.routeCount,
    coveredSourceFeatureHashes: [...bundle.coveredSourceFeatureHashes],
    supportedOperations: ["legal_space", "preview", "apply", "query", "lifecycle"],
    archetypeCounts: { ...bundle.archetypeCounts },
    sourceBundleHash: bundle.bundleHash,
    fullBaseBoundaryAndRectangularEndpointGeometry: true,
    fullRoundBaseSweptPathGeometry: true,
    legalSpacePreviewApplyReplaySequencePreserved: true,
    consumerQuerySeamExplicit: true,
    coherencyPolicy: "current_characteristic_projection_v1",
    rulesAuthority: true,
    trainingTruth: false,
  });
  return freezeDeep({
    descriptor,
    legalSpace: (state, options = {}) => enumerate(bundle, state, options),
    preview: (state, request = {}) => preview(bundle, state, request),
    apply: (state, request = {}) => apply(bundle, state, request),
    commitSet(stateInput, action) {
      const route = verifyAction(bundle, stateInput, action);
      if (!PLACEMENT_EFFECTS.has(route.effectKind) || route.movesOwnScarab
        || action.relocationPlan.geometryPlan?.pieceId !== action.pieceId) fail("RELOCATION_COMMITTED_SET_INVALID");
      const state = clone(stateInput);
      const events = commitPayment(bundle, state, action, route);
      recordActiveUse(state, action, route);
      return { state, events };
    },
    committedSetDomain: (state, original) => committedSetDomain(bundle, state, original),
    prepareCommittedSet: (state, original, parameters) => prepareCommittedSet(bundle, state, original, parameters),
    settleCommittedSet(stateInput, original, parameters, options) {
      const { action } = prepareCommittedSet(bundle, stateInput, original, parameters);
      const route = bundle.routes.find(row => row.definitionId === action.definitionId);
      return settleRelocation(bundle, clone(stateInput), action, route, [], options, true);
    },
    query: (state, request = {}) => query(bundle, state, request),
    lifecycle: (state, request = {}) => lifecycle(state, request),
  });
}
