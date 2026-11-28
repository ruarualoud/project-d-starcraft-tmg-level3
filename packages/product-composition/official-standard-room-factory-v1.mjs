import { assertOfficialReleaseSourceV2 } from '../source-data/official-release-context-v2.mjs';
import { bindOfficialFactionUnitConversionV1 } from '../rule-atoms/official-faction-unit-conversion-v1.mjs';
import { requireOfficialReleaseRoomAbilityRuntimeV2 } from './official-release-room-ability-admission-v2.mjs';
import { inspectOfficialReleaseRoomRosterCoverageV2, prepareOfficialReleaseRoomNativeActionsV2,
  officialReleaseRosterIncrementOptionsV2 } from './official-release-room-native-actions-v2.mjs';
import { isDeepStrictEqual } from "node:util";
import { createOfficialArmyBuilderQueryPortV1 } from
  "../roster-strategist/army-builder-query-port-v1.mjs";
import { projectCompetitiveMapRoomFreezeSummaryV1 } from
  "../client-domain/competitive-map-admission-contract-v1.mjs";

import { hashStarcraftTmgContract } from
  "../authoritative-engine/referee-crypto-v1.mjs";
import { resolveOfficialEngagementScaleAgreementV1 } from
  "../rule-atoms/official-faction-army-eligibility-rules-kernel-v1.mjs";
import {
  certifyOfficialBalancedTerrainSetupV1,
  OFFICIAL_BALANCED_TERRAIN_SETUP_PLAN_SCHEMA,
  verifyOfficialBalancedTerrainArtifactsV1,
} from "../rule-atoms/official-balanced-terrain-rules-kernel-v1.mjs";
import {
  createOfficialBattlefieldTokenMarkerRegistryV1,
  verifyOfficialBattlefieldTokenMarkerRegistryV1,
} from "../rule-atoms/official-battlefield-token-marker-rules-kernel-v1.mjs";
import { createOfficialDeploymentGeometryBindingV1 } from
  "../rule-atoms/official-deployment-geometry-rules-kernel-v1.mjs";
import {
  applyOfficialMissionDeploymentDraftChoiceV1,
  createOfficialMissionDeploymentDraftStateV1,
  enumerateOfficialMissionDeploymentDraftChoicesV1,
} from "../rule-atoms/official-mission-deployment-draft-rules-kernel-v1.mjs";
import { createOfficialMissionRuntimeV2 } from
  "../rule-atoms/official-mission-runtime-v2.mjs";
import { createOfficialTerrainElevationAgreementV1 } from
  "../rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs";
import { resolveOfficialArmyInitialReservesV1 } from
  "../rule-atoms/official-reserve-lifecycle-rules-kernel-v1.mjs";
import {
  deriveOfficialUnitExpectedEquipmentV1,
  resolveOfficialClosedListAgreementSubmissionV1,
  resolveOfficialRosterRegistryAuditV1,
  resolveOfficialRosterVisibilityV1,
} from "../rule-atoms/official-roster-disclosure-rules-kernel-v1.mjs";
import { resolveOfficialCompleteArmyCompositionUpgradeAuditV1 } from
  "../rule-atoms/official-unit-composition-upgrade-rules-kernel-v1.mjs";
import { createOfficialSupplyLossLedgerV1 } from
  "../rule-atoms/official-supply-loss-ledger-v1.mjs";
import { createOfficialAttackProfileCatalogueV1, createOfficialAttackProfileCatalogueV3 } from
  "../source-data/official-attack-profile-catalogue-v1.mjs";
import { createOfficialAttackProfileCatalogueV2 } from
  "../source-data/official-attack-profile-catalogue-v2.mjs";
import { createOfficialBalancedTerrainRulesDataBundleV1 } from
  "../source-data/official-balanced-terrain-rules-data-bundle-v1.mjs";
import {
  createOfficialBattlefieldAssetComponentProfileV1,
  verifyOfficialBattlefieldAssetComponentProfileV1,
} from "../source-data/official-battlefield-asset-component-profile-v1.mjs";
import { createOfficialBattlefieldTokenMarkerRulesDataBundleV1 } from
  "../source-data/official-battlefield-token-marker-rules-data-bundle-v1.mjs";
import { createOfficialCardBuildPaymentDataBundleV1 } from
  "../source-data/official-card-build-payment-data-bundle-v1.mjs";
import { getOfficialCurrentProductRecord } from
  "../source-data/official-command-center-adapter-v1.mjs";
import { createOfficialDeploymentGeometryDataBundleV1 } from
  "../source-data/official-deployment-geometry-data-bundle-v1.mjs";
import { createOfficialGameplayDataBundleV1 } from
  "../source-data/official-gameplay-data-bundle-v1.mjs";
import { bindOfficialWave3FireDraftProfilesV1, bindOfficialWave3ArtefactDraftProfilesV1 }
  from "../source-data/official-wave3-mission-source-v1.mjs";
import { selectOfficialWave3RoomMissionSourceContextV1, verifyOfficialWave3RoomMissionBindingV1 }
  from "./official-wave3-room-mission-binding-v1.mjs";
import { prepareOfficialCurrentProductFirstRoundV1 } from "./official-first-round-setup-v1.mjs";
import { createOfficialMatchGameplayDataBundleV2 } from
  "../source-data/official-match-gameplay-data-bundle-v2.mjs";
import { createOfficialMissionDeploymentDraftDataBundleV1 } from
  "../source-data/official-mission-deployment-draft-data-bundle-v1.mjs";
import { createOfficialMissionSetupBindingV1, createOfficialMissionSetupBindingV2 } from
  "../source-data/official-mission-setup-binding-v1.mjs";
import { validateOfficialFactionRequiredTacticalCardGroupsV1 } from
  "./official-faction-army-building-card-requirements-v1.mjs";
import { createOfficialModelBaseGeometryDataBundleV1,
  getOfficialModelBaseGeometryProfileV1, getOfficialReleaseModelBaseGeometryBundleV2 } from
  "../source-data/official-model-base-geometry-data-bundle-v1.mjs";
import { createOfficialReserveLifecycleDataBundleV1, createOfficialReserveLifecycleDataBundleV2 } from
  "../source-data/official-reserve-lifecycle-data-bundle-v1.mjs";
import { createOfficialRespawnMorphDataBundleV1,
  verifyOfficialRespawnMorphDataBundleV1 } from
  "../source-data/official-respawn-morph-data-bundle-v1.mjs";
import { createOfficialRoomRosterDisclosureDataBundleV1 } from
  "../source-data/official-roster-disclosure-data-bundle-v1.mjs";
import { createOfficialUnitCardSupplyDataBundleV1, getOfficialReleaseUnitCardSupplyDataBundleV2 } from
  "../source-data/official-unit-card-supply-data-bundle-v1.mjs";
import { createOfficialSummonDataBundleV1, verifyOfficialSummonDataBundleV1 } from
  "../source-data/official-summon-data-bundle-v1.mjs";
import { createOfficialTerrainLosDataBundleV1, createOfficialTerrainLosDataBundleV2 } from
  "../source-data/official-terrain-los-data-bundle-v1.mjs";
import {
  composeOfficialCurrentProductActionRuntimeV1,
  verifyOfficialCurrentProductActionRuntimeCompositionV1,
} from "./official-current-product-action-runtime-composition-v1.mjs";
import { createOfficialBattlefieldMapManifestV1,
  verifyOfficialBattlefieldMapManifestV1 } from
  "./official-battlefield-map-manifest-v1.mjs";
import { resolveOfficialBroodWarMapGalleryArtAssetV1 } from
  "./official-brood-war-map-gallery-v1.mjs";
import {
  certifyAndFreezeOfficialCompetitiveMapForRoomV1,
  compileOfficialCompetitiveMapTwoLayerV1,
  verifyOfficialCompetitiveMapRoomFreezeV1,
} from "./official-competitive-map-two-layer-compiler-v1.mjs";
import {
  certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1,
  OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_SCHEMA,
  verifyOfficialCompetitiveMapSemanticRoomFreezeV1,
} from "./official-competitive-map-semantic-room-freeze-v1.mjs";
import { createOfficialCompetitiveMapTabletopAdapterCatalogueV1 } from
  "./official-competitive-map-tabletop-adapter-v1.mjs";
import { createOfficialCompetitiveMapSeedCatalogueV1 } from
  "./official-competitive-map-seed-catalogue-v1.mjs";
import { compileOfficialPremadeMapRoomSourceV1, getOfficialPremadeMapRoomSeedV1 } from
  "./official-premade-map-room-source-v1.mjs";
import { createOfficialPremadeMapConfiguratorV1 } from
  "./official-premade-map-configurator-v1.mjs";
import { resolveOfficialStarcraft2MapGalleryArtAssetV1 } from
  "./official-starcraft-2-map-gallery-v1.mjs";
import { createOfficialStandardActionRouteCatalogueV1 } from
  "./official-standard-action-route-catalogue-v1.mjs";
import { projectOfficialMissionRoundStartStateV13 } from '../rule-atoms/official-mission-round-start-policy-v13.mjs';

export const OFFICIAL_STANDARD_ROOM_FACTORY_SCHEMA =
  "starcraft_tmg_official_standard_room_initial_state_authority_v1";
export const OFFICIAL_STANDARD_ROOM_FACTORY_VERSION = "2.2.0";
export const OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_VERSION = "2.3.0";
export const OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY = "rules_legal_unspent_lost";

const HOLD_POSITION = "faction_cards:mission_hold_position";
const GAUNTLET = "faction_cards:2NdngLtIeZAprsWr25hM";
const SIDE_KEYS = Object.freeze(["player1", "player2"]);
const HASH_PATTERN = /^[a-f0-9]{64}$/u;
const TERRAN_UPGRADES = Object.freeze([
  "AGG-12", "Bayonet", "Combat Shield", "Grenades - Frag",
  "Rocket Launcher", "Slugthrower",
]);

function fail(code, detail = "") {
  throw new Error(detail ? `${code}:${detail}` : code);
}
function object(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function deepFreeze(value) {
  if (!value || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const child of Object.values(value)) deepFreeze(child);
  return Object.freeze(value);
}
function clone(value) { return structuredClone(value); }
function without(value, keys) {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));
}
function terrain(terrainPieceId, size, terrainKind, xMin, xMax, yMin, yMax,
  options = {}) {
  const footprint = { xMin, xMax, yMin, yMax };
  return { terrainPieceId, size, terrainKind,
    originalFootprint: clone(options.originalFootprint || footprint),
    footprint, heightTier: options.heightTier || "ground_level",
    standableHorizontalSurface: options.standableHorizontalSurface === true,
    openings: clone(options.openings || []),
    adjacentElevationPairs: clone(options.adjacentElevationPairs || []),
    accessPoints: clone(options.accessPoints || []) };
}
function access(accessPointId, xMin, xMax, yMin, yMax, groundApproachPath) {
  return { accessPointId, role: "ladder", footprint: { xMin, xMax, yMin, yMax },
    connects: ["ground", "high"], groundApproachPath };
}
function placementHistory(pieces) {
  return pieces.map((entry, index) => ({ ordinal: index + 1,
    terrainPieceId: entry.terrainPieceId,
    placedByPlayerId: index % 2 === 0 ? "player1" : "player2" }));
}

export function createOfficialStandard2000BalancedTerrainPlanV1({ minimumManoeuvreWidthInches = 0 } = {}) {
  const manoeuvreWidthInches = Math.max(100 / 25.4, minimumManoeuvreWidthInches);
  const pieces = [
    terrain("std-grass-sw", 2, "grass", 3, 5, 3, 5),
    terrain("std-grass-se", 2, "grass", 49, 51, 3, 5),
    terrain("std-grass-nw", 2, "grass", 3, 5, 31, 33),
    terrain("std-grass-ne", 2, "grass", 49, 51, 31, 33),
    terrain("std-ordinary-west", 2, "ordinary", 14, 16, 16, 18),
    terrain("std-ordinary-east", 2, "ordinary", 38, 40, 18, 20),
    terrain("std-centre-large", 3, "ordinary", 26, 28, 17, 19, {
      heightTier: "high_ground", standableHorizontalSurface: true,
      adjacentElevationPairs: [["ground", "high"]],
      accessPoints: [access("access-std-centre", 26, 26.5, 17, 17.5,
        [{ x: 23, y: 18 }, { x: 26.25, y: 17.25 }])],
    }),
    terrain("std-size-one-south", 1, "ordinary", 25, 26, 4, 5),
    terrain("std-size-one-north", 1, "ordinary", 28, 29, 31, 32),
  ];
  return {
    schema: OFFICIAL_BALANCED_TERRAIN_SETUP_PLAN_SCHEMA,
    planId: "ticket23-standard-2000-balanced-terrain-v1",
    placementMethod: "alternating", premadeMapId: null,
    physicalLayoutConfirmedByPlayerIds: [...SIDE_KEYS],
    placementHistory: placementHistory(pieces), terrainPieces: pieces,
    size3PlusAvailable: true,
    quadrantManoeuvreLanes: [
      { quadrant: "south_west", laneId: "std-manoeuvre-sw",
        start: { x: 8, y: 10 }, end: { x: 20, y: 10 }, widthInches: manoeuvreWidthInches },
      { quadrant: "south_east", laneId: "std-manoeuvre-se",
        start: { x: 34, y: 10 }, end: { x: 46, y: 10 }, widthInches: manoeuvreWidthInches },
      { quadrant: "north_west", laneId: "std-manoeuvre-nw",
        start: { x: 8, y: 26 }, end: { x: 20, y: 26 }, widthInches: manoeuvreWidthInches },
      { quadrant: "north_east", laneId: "std-manoeuvre-ne",
        start: { x: 34, y: 26 }, end: { x: 46, y: 26 }, widthInches: manoeuvreWidthInches },
    ],
    fireLanes: [
      { laneId: "std-fire-west", start: { x: 21, y: 0 },
        end: { x: 21, y: 36 }, widthInches: 6 },
      { laneId: "std-fire-east", start: { x: 33, y: 0 },
        end: { x: 33, y: 36 }, widthInches: 6 },
    ],
    rulesTruth: "official_balanced_terrain_setup_plan",
    trainingTruth: false,
  };
}

function terrainBoardRows(artifacts, plan) {
  const planById = new Map(plan.terrainPieces.map((entry) => (
    [entry.terrainPieceId, entry])));
  return artifacts.certificate.terrainPieces.map((entry) => {
    const source = planById.get(entry.terrainPieceId);
    const runtime = artifacts.terrainPieces.find((value) => value.id
      === entry.terrainPieceId);
    return {
      ...clone(runtime),
      id: entry.terrainPieceId, terrainId: entry.terrainPieceId,
      terrainKind: entry.terrainKind, size: entry.size,
      footprint: clone(entry.footprint), originalFootprint: clone(entry.originalFootprint),
      elevation: entry.heightTier, heightTier: entry.heightTier,
      standableHorizontalSurface: entry.standableHorizontalSurface,
      elevationSurface: entry.standableHorizontalSurface,
      impassable: entry.terrainKind === "impassable",
      blocksPlacement: runtime?.blocksPlacement ?? source?.blocksPlacement
        ?? entry.terrainKind === "impassable",
      openings: clone(source?.openings || []),
      accessPoints: clone(source?.accessPoints || []),
      terrainHash: runtime?.terrainHash, isRemoved: false,
      rulesTruth: runtime?.rulesTruth,
      trainingTruth: false,
    };
  });
}

export const OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1 = deepFreeze({
  player1: {
    factionRecordKey: "tactical_cards:terran_armed_forces",
    tacticalCardRecordKeys: [
      "tactical_cards:barracks__proxy_", "tactical_cards:factory",
      "tactical_cards:supply_depot",
    ],
    units: [
      ...[1, 2, 3].map((ordinal) => ({
        unitInstanceId: `player1-marine-${ordinal}`,
        recordKey: "army_units:marine", compositionKind: "large",
        upgradeNames: [...TERRAN_UPGRADES],
      })),
      ...[1, 2].map((ordinal) => ({
        unitInstanceId: `player1-goliath-${ordinal}`,
        recordKey: "army_units:goliath", compositionKind: "small",
        upgradeNames: [
          "Ares-Class Targeting System", "Haywire Missiles", "Scatter Missiles",
        ],
      })),
      { unitInstanceId: "player1-jim-raynor", recordKey: "army_units:jim_raynor",
        compositionKind: "small", upgradeNames: [] },
      { unitInstanceId: "player1-medic", recordKey: "army_units:medic",
        compositionKind: "small", upgradeNames: ["Stabilizer Medpacks"] },
    ],
  },
  player2: {
    factionRecordKey: "tactical_cards:kerrigan_s_swarm",
    tacticalCardRecordKeys: [
      "tactical_cards:accelerating_creep", "tactical_cards:hatchery",
      "tactical_cards:hydralisk_den", "tactical_cards:overlord",
      "tactical_cards:spawning_pool__six_pool_",
    ],
    units: [
      { unitInstanceId: "player2-kerrigan", recordKey: "army_units:kerrigan",
        compositionKind: "small", upgradeNames: [] },
      { unitInstanceId: "player2-kerrigan-raptor",
        recordKey: "army_units:kerrigan_swarm_raptor__zergling_",
        compositionKind: "small", upgradeNames: [] },
      { unitInstanceId: "player2-corpser", recordKey: "army_units:corpser__roach_",
        compositionKind: "small", upgradeNames: [
          "Burrow Ambush", "Glial Reconstitution", "Hydriodic Bile", "Tunneling Claws",
        ] },
      { unitInstanceId: "player2-vile", recordKey: "army_units:vile__roach_",
        compositionKind: "small", upgradeNames: [
          "Burrow Ambush", "Glial Reconstitution", "Hydriodic Bile", "Tunneling Claws",
        ] },
      { unitInstanceId: "player2-swarmling",
        recordKey: "army_units:swarmling__zergling_", compositionKind: "small",
        upgradeNames: ["Burrow Ambush"] },
      { unitInstanceId: "player2-queen", recordKey: "army_units:queen",
        compositionKind: "small", upgradeNames: ["Creep Speed", "Domineering Presence"] },
      { unitInstanceId: "player2-hydralisk", recordKey: "army_units:hydralisk",
        compositionKind: "small",
        upgradeNames: ["Ancillary Carapace", "Grooved Spines", "Lurking"] },
      { unitInstanceId: "player2-raptor", recordKey: "army_units:raptor__zergling_",
        compositionKind: "large", upgradeNames: [] },
    ],
  },
});

function exactChoice(bundle, state, playerId, kind, predicate = () => true,
  chanceReveals) {
  const choices = enumerateOfficialMissionDeploymentDraftChoicesV1({
    missionDeploymentDraftDataBundle: bundle, draftState: state, playerId,
  });
  const selected = choices.find((entry) => entry.choiceKind === kind && predicate(entry));
  if (!selected) fail("STANDARD_ROOM_DRAFT_CHOICE_UNAVAILABLE", `${playerId}:${kind}`);
  return applyOfficialMissionDeploymentDraftChoiceV1({
    missionDeploymentDraftDataBundle: bundle, draftState: state, playerId,
    choiceId: selected.choiceId, chanceReveals,
  }).draftState;
}

function pairIncluding(rows, targetRecordKey) {
  const target = rows.find((entry) => entry.recordKey === targetRecordKey);
  const alternate = rows.find((entry) => entry.recordKey !== targetRecordKey);
  if (!target || !alternate) fail("STANDARD_ROOM_DRAFT_TARGET_INVALID", targetRecordKey);
  return [target.recordKey, alternate.recordKey].sort();
}

function sameStringSet(left, right) {
  return Array.isArray(left) && Array.isArray(right)
    && isDeepStrictEqual([...left].sort(), [...right].sort());
}

export function completeOfficialRoomDraftV1(bundle, missionRecordKey,
  deploymentRecordKey, engagementScale = "Standard") {
  const missionKeys = pairIncluding(bundle.missionProfiles.filter((entry) => (
    entry.engagementScale === engagementScale)), missionRecordKey);
  const deploymentKeys = pairIncluding(bundle.deploymentProfiles.filter((entry) => (
    entry.engagementScale === engagementScale)), deploymentRecordKey);
  let state = createOfficialMissionDeploymentDraftStateV1({
    missionDeploymentDraftDataBundle: bundle,
    participantIds: SIDE_KEYS, engagementScale,
  });
  const submittedPair = (entry) => (
    sameStringSet(entry.value.missionRecordKeys, missionKeys)
      && sameStringSet(entry.value.deploymentRecordKeys, deploymentKeys)
  );
  state = exactChoice(bundle, state, "player1", "submit_draft_set", submittedPair);
  state = exactChoice(bundle, state, "player2", "submit_draft_set", submittedPair);
  state = exactChoice(bundle, state, "player1", "resolve_opening_roll_off", () => true,
    [6, 5, 1, 1].map((outcome, counter) => ({ counter, faces: 6, outcome })));
  state = exactChoice(bundle, state, "player1", "choose_player_colour",
    (entry) => entry.value.colour === "red");
  state = exactChoice(bundle, state, "player1", "choose_draft_control",
    (entry) => entry.value.controlledDraft === "deployment");
  state = exactChoice(bundle, state, "player1", "eliminate_mission_cards",
    (entry) => state.missionDraft.remainingOccurrenceIds
      .filter((id) => !entry.value.occurrenceIds.includes(id))
      .some((id) => state.faceUpRows.mission.find((row) => (
        row.occurrenceId === id))?.recordKey === missionRecordKey));
  state = exactChoice(bundle, state, "player2", "select_mission_card",
    (entry) => state.faceUpRows.mission.find((row) => (
      row.occurrenceId === entry.value.occurrenceId))?.recordKey === missionRecordKey);
  state = exactChoice(bundle, state, "player2", "eliminate_deployment_cards",
    (entry) => state.deploymentDraft.remainingOccurrenceIds
      .filter((id) => !entry.value.occurrenceIds.includes(id))
      .some((id) => state.faceUpRows.deployment.find((row) => (
        row.occurrenceId === id))?.recordKey === deploymentRecordKey));
  state = exactChoice(bundle, state, "player1", "select_deployment_card",
    (entry) => state.faceUpRows.deployment.find((row) => (
      row.occurrenceId === entry.value.occurrenceId))?.recordKey === deploymentRecordKey);
  return state;
}

function factionReference(profile, sideKey) {
  return { cardInstanceId: `${sideKey}-faction`, recordKey: profile.recordKey,
    sourceRecordHash: profile.sourceRecordHash, payloadHash: profile.payloadHash,
    profileHash: profile.profileHash };
}
function tacticalReference(profile, sideKey, ordinal) {
  return { cardInstanceId: `${sideKey}-tactical-${ordinal}`,
    recordKey: profile.recordKey, sourceRecordHash: profile.sourceRecordHash,
    payloadHash: profile.payloadHash, budgetProfileHash: profile.budgetProfileHash };
}

export function buildOfficialRoomArmyAuditV1(bundle, sideKey, recipe,
  configuration = {}) {
  const scaleId = String(configuration.scaleId || "Standard");
  const mineralBudget = Number(configuration.mineralBudget ?? 2000);
  const armySpendPolicy = configuration.armySpendPolicy || "exact_budget";
  if (armySpendPolicy !== "exact_budget"
    && armySpendPolicy !== OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY) {
    fail("STANDARD_ROOM_ARMY_SPEND_POLICY_UNKNOWN", armySpendPolicy);
  }
  const armyBundle = bundle.armyResourceBudgetDataBundle;
  const factionBundle = armyBundle.factionArmyEligibilityDataBundle;
  const faction = factionBundle.factionProfiles.find((entry) => (
    entry.recordKey === recipe.factionRecordKey));
  if (!faction) fail("STANDARD_ROOM_FACTION_UNKNOWN", recipe.factionRecordKey);
  validateOfficialFactionRequiredTacticalCardGroupsV1({
    dataset: configuration.dataset,
    foreignArmyPolicy: factionBundle.foreignArmyPolicy,
    factionRecordKey: recipe.factionRecordKey,
    selectedTacticalCardRecordKeys: recipe.tacticalCardRecordKeys,
  });
  if(recipe.nativeCandidateInput){
    const candidate=recipe.nativeCandidateInput;
    if(candidate.sideKey!==sideKey||candidate.scaleId!==scaleId||candidate.mineralBudget!==mineralBudget
      ||candidate.factionRecordKey!==recipe.factionRecordKey
      ||!isDeepStrictEqual(candidate.tacticalCardRecordKeys,recipe.tacticalCardRecordKeys)
      ||!isDeepStrictEqual(candidate.units,recipe.units))
      fail("STANDARD_ROOM_NATIVE_CANDIDATE_SCOPE_MISMATCH",sideKey);
    const verdict=createOfficialArmyBuilderQueryPortV1({
      unitCompositionUpgradeDataBundle: bundle,
      releaseContext: configuration.releaseContext,
    }).evaluateRosterCandidate(candidate);
    if(verdict.status!=="legal")throw Object.assign(
      new Error("STANDARD_ROOM_NATIVE_CANDIDATE_REJECTED"),
      {code:"STANDARD_ROOM_NATIVE_CANDIDATE_REJECTED",detail:verdict});
    return requireRoomAuditSpend(verdict.audit,sideKey,mineralBudget,armySpendPolicy);
  }
  const tacticalCardInstances = recipe.tacticalCardRecordKeys.map((recordKey, index) => {
    const profile = armyBundle.tacticalBudgetProfiles.find((entry) => (
      entry.recordKey === recordKey));
    if (!profile) fail("STANDARD_ROOM_TACTICAL_CARD_UNKNOWN", recordKey);
    return tacticalReference(profile, sideKey, index + 1);
  });
  const unitSelections = recipe.units.map((unitRecipe) => {
    const unit = bundle.unitCompositionProfiles.find((entry) => (
      entry.recordKey === unitRecipe.recordKey));
    const composition = unit?.compositionOptions.find((entry) => (
      entry.compositionKind === unitRecipe.compositionKind));
    if (!unit || !composition) {
      fail("STANDARD_ROOM_UNIT_COMPOSITION_UNKNOWN", unitRecipe.unitInstanceId);
    }
    const startingModelIds = Array.from({ length: composition.startingModels },
      (_unused, index) => `${unitRecipe.unitInstanceId}-model-${index + 1}`);
    const specialistIds = [...startingModelIds];
    const selectedUpgrades = unitRecipe.upgradeNames.map((upgradeName, index) => {
      const profile = bundle.purchasableUpgradeProfiles.find((entry) => (
        entry.recordKey === unitRecipe.recordKey && entry.upgradeName === upgradeName));
      if (!profile) fail("STANDARD_ROOM_UPGRADE_UNKNOWN",
        `${unitRecipe.unitInstanceId}:${upgradeName}`);
      const nominatedModelId = profile.specialistAssignmentRequired
        ? specialistIds.shift() : null;
      if (profile.specialistAssignmentRequired && !nominatedModelId) {
        fail("STANDARD_ROOM_SPECIALIST_MODEL_UNAVAILABLE", unitRecipe.unitInstanceId);
      }
      return { upgradeInstanceId: `${unitRecipe.unitInstanceId}-upgrade-${index + 1}`,
        purchasableUpgradeProfileId: profile.purchasableUpgradeProfileId,
        profileHash: profile.profileHash,
        sourceDefinitionHash: profile.sourceDefinitionHash,
        sourceBudgetProfileHash: profile.sourceBudgetProfileHash,
        ...(nominatedModelId ? { nominatedModelId } : {}) };
    });
    return { unitCompositionInput: {
      unitInstanceId: unitRecipe.unitInstanceId, recordKey: unitRecipe.recordKey,
      compositionProfileId: composition.compositionProfileId, startingModelIds,
      sourceRecordHash: unit.sourceRecordHash, payloadHash: unit.payloadHash,
      sourceUnitProfileHash: unit.sourceUnitProfileHash,
      unitCompositionReferenceProfileHash: unit.profileHash,
      compositionProfileHash: composition.profileHash,
      rulesOwnedCompositionRequested: true, exactlyOneCompositionSelected: true,
    }, selectedUpgrades, upgradeSelectionSetComplete: true };
  });
  const audit = resolveOfficialCompleteArmyCompositionUpgradeAuditV1({
    procedureKind: "complete_army_composition_upgrade_audit",
    unitCompositionUpgradeDataBundle: bundle,
    compositionUpgradeUnitSetComplete: true,
    rulesOwnedCompleteArmyAuditRequested: true, unitSelections,
    armyResourceBudgetInput: {
      sideKey, scaleId, mineralBudget,
      factionCard: factionReference(faction, sideKey), tacticalCardInstances,
      armyPurchaseSetComplete: true, rulesOwnedResourceArithmeticRequested: true,
      unspentResourceDisposition: "lost", resourceConversionRequested: false,
    },
  });
  return requireRoomAuditSpend(audit,sideKey,mineralBudget,armySpendPolicy);
}

function requireRoomAuditSpend(audit,sideKey,mineralBudget,armySpendPolicy) {
  const budgetResult = audit.armyResourceBudgetResult;
  if (armySpendPolicy === OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY) {
    if (!(budgetResult.mineralSpent > 0)
      || budgetResult.mineralSpent > mineralBudget
      || budgetResult.mineralUnspent !== mineralBudget - budgetResult.mineralSpent
      || budgetResult.mineralUnspentDisposition !== "lost") {
      fail("STANDARD_ROOM_UNSPENT_LOST_AUDIT_INVALID", sideKey);
    }
  } else if (budgetResult.mineralSpent !== mineralBudget) {
    fail("STANDARD_ROOM_EXACT_MINERAL_SPEND_REQUIRED",
      `${sideKey}:${budgetResult.mineralSpent}`);
  }
  return audit;
}

export function createOfficialRoomCardResourcesV1(dataset, registry, sideKey) {
  const roster = registry.rostersByPlayer[sideKey];
  const raceTag = roster.factionCard.raceTag;
  const resourceType = raceTag === "Zerg" ? "Biomass"
    : raceTag === "Protoss" ? "Energy" : "CP";
  return roster.publicCards.map((card) => {
    const record = getOfficialCurrentProductRecord(dataset, card.recordKey);
    return { id: card.cardInstanceId, cardInstanceId: card.cardInstanceId,
      sideKey, officialCardRecordKey: card.recordKey,
      sourceRecordHash: record.sourceRecordHash, officialPayloadHash: record.payloadHash,
      cardKind: card.cardKind, cardName: card.cardName,
      resource: Number(record.payload.resource || 0), resourceType,
      readiness: "ready", face: "up", activeEffects: [], trainingTruth: false };
  });
}

export function createOfficialRoomPieceFromRosterUnitV1(dataset,
  modelGeometryBundle, registryContext,
  sideKey, unit) {
  const composition = unit.unitCompositionResult;
  const record = getOfficialCurrentProductRecord(dataset, unit.recordKey);
  const geometry = getOfficialModelBaseGeometryProfileV1(
    modelGeometryBundle, unit.recordKey);
  const isStructure = (record.payload.upgrades || []).some((entry) => (
    String(entry.name || "").normalize("NFC").trim().toLowerCase() === "structure"));
  const printedSize = Number(record.payload.stats?.size);
  const sizeCharacteristic = Number.isFinite(printedSize) ? printedSize : 0;
  const largeIndex = record.payload.upgrades.findIndex(entry => entry.name === "Large");
  if (largeIndex >= 0 && !/physical gaps smaller than 3" wide, regardless of its size\./u
    .test(record.payload.upgrades[largeIndex].description)) {
    fail("STANDARD_ROOM_LARGE_SOURCE_UNSUPPORTED", record.recordKey);
  }
  const largeMovementTrait = largeIndex < 0 ? null : {
    minimumGapMilliInches: 3000, sourceRecordHash: record.sourceRecordHash, payloadHash: record.payloadHash,
    sourceFeatureHash: hashStarcraftTmgContract({ recordKey: record.recordKey,
      sourceRecordHash: record.sourceRecordHash, payloadHash: record.payloadHash,
      index: largeIndex, feature: record.payload.upgrades[largeIndex] }),
  };
  const expectedEquipment = deriveOfficialUnitExpectedEquipmentV1({
    rosterDisclosureDataBundle: registryContext.bundle,
    rosterRegistryResult: registryContext.result,
    playerId: sideKey, unitInstanceId: unit.unitInstanceId,
  });
  const equipmentByModel = new Map();
  for (const entry of expectedEquipment.equipmentRows) {
    const rows = equipmentByModel.get(entry.modelId) || [];
    rows.push(entry);
    equipmentByModel.set(entry.modelId, rows);
  }
  const piece = {
    id: unit.unitInstanceId, unitInstanceId: unit.unitInstanceId,
    name: unit.unitName, unitName: unit.unitName, unitId: unit.unitId,
    sideKey, officialUnitRecordKey: unit.recordKey,
    sourceRecordHash: composition.sourceRecordHash,
    officialPayloadHash: composition.payloadHash,
    formationSize: composition.compositionKind,
    compositionKind: composition.compositionKind,
    armySlotType: composition.armySlotType,
    currentModels: composition.startingModelCount,
    maxModels: composition.startingModelCount,
    currentSupply: composition.startingSupply,
    sizeCharacteristic,
    ...(largeMovementTrait ? { officialLargeMovementTrait: largeMovementTrait } : {}),
    destroyedModelIds: [], isOnField: false, isInReserves: true,
    isDestroyed: false, isStructure,
    combatTag: String(record.payload.tags || "").toLowerCase().includes("flying")
      ? "flying" : "ground",
    combatTags: String(record.payload.tags || "").split(",")
      .map((entry) => entry.trim().toLowerCase()).filter(Boolean).sort(),
    coherencyStatus: { schemaVersion: "starcraft_tmg_unit_coherency_status_v1",
      status: "reserve", isOutOfCoherency: false },
    statuses: Number(record.payload.stats?.shield || 0) > 0 ? ["Shielded"] : [],
    firstModelShieldCapacityApplied: Number(record.payload.stats?.shield || 0) > 0,
    selectedUpgradeNames: unit.selectedUpgrades.map((entry) => entry.upgradeName).sort(),
    selectedUpgrades: clone(unit.selectedUpgrades),
    equipment: clone(expectedEquipment.equipmentRows), weaponChoices: [],
    assignedUpgradeByModelId: Object.fromEntries(composition.startingModelIds.map(
      (modelId) => [modelId, (equipmentByModel.get(modelId) || [])
        .filter((entry) => entry.equipmentSourceKind === "selected_upgrade_or_weapon_swap")
        .map((entry) => entry.equipmentName).sort()])),
    combatEffects: [], assaultEffects: [], damageMarker: 0,
    activatedPhases: { movement: false, assault: false, combat: false },
    officialRosterUnitResultHash: unit.resultHash,
    expectedEquipmentResultHash: expectedEquipment.resultHash,
    deploymentStatus: "in_reserves_awaiting_legal_deploy",
    models: composition.startingModelIds.map((modelId) => ({
      id: modelId, baseShape: geometry.baseShape,
      baseWidthInches: geometry.baseWidthMilliInches / 1000,
      baseDepthInches: geometry.baseDepthMilliInches / 1000,
      ...(geometry.baseShape === 'orthogonal_cross' ? {
        baseHorizontalArmDepthInches: geometry.horizontalArmDepthMilliInches / 1000,
        baseVerticalArmWidthInches: geometry.verticalArmWidthMilliInches / 1000,
      } : {}),
      ...(geometry.baseShape === 'measured_contour' ? {
        baseLocalVerticesMilliInches: clone(geometry.localVerticesMilliInches),
      } : {}),
      baseRotationDegrees: 0, elevation: "ground_level",
      supportTerrainIds: [], adjacentAccessPointIds: [],
      damage: 0, remainingWounds: Number(record.payload.stats?.hp || 0),
      isOnField: false, isDestroyed: false,
    })),
    trainingTruth: false,
  };
  const factionBundle = registryContext.bundle.unitCompositionUpgradeDataBundle
    .armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle;
  return bindOfficialFactionUnitConversionV1(piece, factionBundle.foreignArmyPolicy,
    registryContext.result.rostersByPlayer[sideKey].factionCard.recordKey);
}

function applyReserveMutation(state, resolution) {
  for (const patch of resolution.mutation.piecePatches) {
    const piece = state.pieces.find((entry) => entry.id === patch.pieceId);
    if (!piece || hashStarcraftTmgContract(piece) !== patch.expectedBeforePieceHash) {
      fail("STANDARD_ROOM_RESERVE_MUTATION_PRECONDITION_FAILED", patch.pieceId);
    }
    Object.assign(piece, clone(patch.set));
    for (const field of patch.deleteFields) delete piece[field];
    for (const modelPatch of patch.modelPatches) {
      const model = piece.models.find((entry) => entry.id === modelPatch.modelId);
      if (!model) fail("STANDARD_ROOM_RESERVE_MODEL_UNKNOWN", modelPatch.modelId);
      Object.assign(model, clone(modelPatch.set));
      for (const field of modelPatch.deleteFields) delete model[field];
    }
  }
}

function versionFor(dataset) {
  const versions = dataset.dataVersions || {};
  return [versions.unitsVersion, versions.cardsVersion, versions.rulesVersion]
    .map((entry) => String(entry || "unbound")).join("/");
}

const WAVE3_FIRE_STANDARD = "faction_cards:mission_fire_in_the_sky";
const WAVE3_ARTEFACT_STANDARD = "faction_cards:mission_artefact_hunt";

export function createOfficialStandardRoomInitialStateAuthorityV1(input = {}) {
  return buildOfficialStandardRoom(input);
}

export function prepareOfficialStandardReleaseOpeningV2(input = {}) {
  if (!input.releaseContext) fail("STANDARD_ROOM_RELEASE_OPENING_SOURCE_REQUIRED");
  return buildOfficialStandardRoom(input, opening => prepareOfficialReleaseRoomNativeActionsV2({
    ...opening, ...officialReleaseRosterIncrementOptionsV2(input.releaseMatchVersion),
  }));
}

export function inspectOfficialStandardReleaseOpeningCoverageV2(input = {}) {
  if (!input.releaseContext) fail("STANDARD_ROOM_RELEASE_OPENING_SOURCE_REQUIRED");
  return buildOfficialStandardRoom(input, opening => inspectOfficialReleaseRoomRosterCoverageV2({
    ...opening, releaseMatchVersion: input.releaseMatchVersion,
  }));
}

export function prepareOfficialStandardEngineeringOpeningV1(input = {}) {
  const context = input.releaseContext;
  if (context?.manifest?.status !== 'candidate' || context.allowEngineeringEstimatedGeometry !== true
    || context.resources?.armyBuilder?.catalogueSelection?.scope !== 'explicit_record_subset') {
    fail('STANDARD_ROOM_ENGINEERING_CANDIDATE_REQUIRED');
  }
  return buildOfficialStandardRoom(input, opening => opening.state, true);
}

function buildOfficialStandardRoom(input, prepareReleaseOpening, engineeringOpening = false) {
  if (!engineeringOpening && input.releaseContext?.allowEngineeringEstimatedGeometry === true) fail('STANDARD_ROOM_ESTIMATED_GEOMETRY_FORBIDDEN');
  if (input.prepareFirstRound !== undefined && typeof input.prepareFirstRound !== "boolean") {
    fail("STANDARD_ROOM_FIRST_ROUND_PREPARATION_INVALID");
  }
  const dataset = input.dataset;
  const snapshot = input.snapshot;
  const releaseManifest = input.releaseContext
    ? assertOfficialReleaseSourceV2(input.releaseContext, { dataset, snapshot }) : null;
  if (!object(dataset) || !object(snapshot)) fail("STANDARD_ROOM_SOURCE_INPUT_REQUIRED");
  const armySpendPolicy = input.armySpendPolicy || "exact_budget";
  if (armySpendPolicy !== "exact_budget"
    && armySpendPolicy !== OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY) {
    fail("STANDARD_ROOM_ARMY_SPEND_POLICY_UNKNOWN", armySpendPolicy);
  }
  const recipes = clone(input.recipes || OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1);
  if (!isDeepStrictEqual(Object.keys(recipes).sort(), [...SIDE_KEYS])) {
    fail("STANDARD_ROOM_TWO_SIDE_RECIPES_REQUIRED");
  }
  const missionRecordKey = String(input.missionRecordKey || HOLD_POSITION);
  const deploymentRecordKey = String(input.deploymentRecordKey || GAUNTLET);
  const missionPolicy = input.missionRoundStartPolicy
    ? projectOfficialMissionRoundStartStateV13({}, input.missionRoundStartPolicy).officialMissionRoundStartPolicy : null;
  const fireInTheSky = missionRecordKey === WAVE3_FIRE_STANDARD;
  const artefactHunt = missionRecordKey === WAVE3_ARTEFACT_STANDARD;
  const wave3MissionSourceContext = selectOfficialWave3RoomMissionSourceContextV1(input, fireInTheSky || artefactHunt);
  const wave3Mission = Boolean(wave3MissionSourceContext && (fireInTheSky || artefactHunt));
  const missionUsesCurrentGameplay = wave3Mission
    || Boolean(missionPolicy && missionRecordKey === 'faction_cards:mission_supply_drop');
  if ((wave3MissionSourceContext && !wave3Mission) || (missionRecordKey !== HOLD_POSITION && !missionUsesCurrentGameplay)) {
    fail("STANDARD_ROOM_GAMEPLAY_BUNDLE_MISSION_UNSUPPORTED", missionRecordKey);
  }
  const rosterBundle = createOfficialRoomRosterDisclosureDataBundleV1({
    dataset, snapshot, releaseContext: input.releaseContext,
  });
  const releaseGameplay = Boolean(rosterBundle.sourceBinding);
  const currentMissionData = missionUsesCurrentGameplay || releaseGameplay;
  const compositionBundle = rosterBundle.unitCompositionUpgradeDataBundle;
  const audits = Object.fromEntries(SIDE_KEYS.map((sideKey) => [
    sideKey, buildOfficialRoomArmyAuditV1(compositionBundle, sideKey, recipes[sideKey], {
      dataset, armySpendPolicy,
      ...(rosterBundle.sourceBinding ? { releaseContext: input.releaseContext } : {}),
    }),
  ]));
  const players = Object.fromEntries(SIDE_KEYS.map((sideKey) => [sideKey, {
    sideKey, playerId: sideKey,
    label: sideKey === "player1" ? "Terran Commander" : "Kerrigan's Swarm Commander",
    faction: audits[sideKey].armyResourceBudgetResult.factionCard.raceTag,
    factionName: audits[sideKey].armyResourceBudgetResult.factionCard.factionName,
    factionTags: clone(audits[sideKey].armyResourceBudgetResult.factionCard.factionTags),
    passedPhases: {}, trainingTruth: false,
  }]));
  const scaleAgreement = resolveOfficialEngagementScaleAgreementV1({
    procedureKind: "engagement_scale_agreement",
    factionArmyEligibilityDataBundle:
      compositionBundle.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle,
    state: { players }, rulesOwnedPlayerDenominatorRequested: true,
    playerAgreementSetComplete: true,
    playerAgreements: SIDE_KEYS.map((playerId) => ({
      playerId, scaleId: "Standard", agreed: true,
    })),
  });
  const registry = resolveOfficialRosterRegistryAuditV1({
    procedureKind: "roster_registry_audit", rosterDisclosureDataBundle: rosterBundle,
    state: { players }, teamGame: false,
    armyCompositionUpgradeAuditsBySide: audits,
    rosterSetComplete: true, rulesOwnedRosterProjectionRequested: true,
  });
  const closedLists = input.rosterVisibility === "closed";
  const agreements = SIDE_KEYS.map((playerId) => (
    resolveOfficialClosedListAgreementSubmissionV1({
      procedureKind: "closed_list_agreement_submission",
      rosterDisclosureDataBundle: rosterBundle, rosterRegistryResult: registry,
      playerId, closedListsAgreed: closedLists, personalDecisionConfirmed: true,
      rulesOwnedAgreementIdentityRequested: true,
    })
  ));
  const visibility = resolveOfficialRosterVisibilityV1({
    procedureKind: "roster_visibility_resolution",
    rosterDisclosureDataBundle: rosterBundle, rosterRegistryResult: registry,
    rulesOwnedVisibilityRequested: true, playerAgreementSetComplete: true,
    playerClosedListAgreements: agreements.map((entry) => ({
      playerId: entry.playerId, closedListsAgreed: entry.closedListsAgreed,
    })),
  });
  const baseDraftBundle = createOfficialMissionDeploymentDraftDataBundleV1({
    dataset, snapshot, releaseContext: input.releaseContext,
  });
  const bindWave3Draft = artefactHunt ? bindOfficialWave3ArtefactDraftProfilesV1 : bindOfficialWave3FireDraftProfilesV1;
  const draftBundle = wave3Mission ? bindWave3Draft(baseDraftBundle, wave3MissionSourceContext) : baseDraftBundle;
  const draft = completeOfficialRoomDraftV1(
    draftBundle, missionRecordKey, deploymentRecordKey);
  const geometryBundle = createOfficialDeploymentGeometryDataBundleV1({
    dataset, snapshot, releaseContext: input.releaseContext, missionDeploymentDraftDataBundle: draftBundle,
  });
  const geometryBinding = createOfficialDeploymentGeometryBindingV1({
    deploymentGeometryDataBundle: geometryBundle,
    missionDeploymentDraftDataBundle: draftBundle,
    missionDeploymentDraftState: draft,
  });
  const balancedTerrainRulesDataBundle =
    createOfficialBalancedTerrainRulesDataBundleV1({
      dataset, snapshot, releaseContext: input.releaseContext, deploymentGeometryDataBundle: geometryBundle,
      unitRecordKeys: SIDE_KEYS.flatMap(sideKey => recipes[sideKey].units.map(unit => unit.recordKey)),
    });
  const modelGeometryBundle = rosterBundle.sourceBinding
    ? getOfficialReleaseModelBaseGeometryBundleV2(input.releaseContext)
    : createOfficialModelBaseGeometryDataBundleV1({ dataset });
  const terrainLosDataBundle = rosterBundle.sourceBinding
    ? createOfficialTerrainLosDataBundleV2({ context: input.releaseContext })
    : createOfficialTerrainLosDataBundleV1({ dataset });
  const requestedMapConfiguration = object(input.mapConfiguration)
    ? clone(input.mapConfiguration) : null;
  // Public native setup and internal frozen setup converge before the same
  // Rules/task factory. Neither host nor roster workspace infers attributes.
  const mapConfiguration = requestedMapConfiguration
    && getOfficialPremadeMapRoomSeedV1(requestedMapConfiguration.seedId)
    && !object(requestedMapConfiguration.semanticTerrain)
    ? createOfficialPremadeMapConfiguratorV1().prepareRoomConfiguration(
      requestedMapConfiguration, { roomId: input.roomId })
    : requestedMapConfiguration;
  let competitiveMapCompilation = null;
  let competitiveMapRoomFreeze = null;
  let competitiveMapMetadata = null;
  let semanticRoomFreezeResult = null;
  if (mapConfiguration) {
    const roomId = String(input.roomId || "").trim();
    if (!roomId) fail("STANDARD_ROOM_COMPETITIVE_MAP_ROOM_ID_REQUIRED");
    const semanticTerrain = object(mapConfiguration.semanticTerrain)
      ? mapConfiguration.semanticTerrain : null;
    let adapterCatalogue;
    if (getOfficialPremadeMapRoomSeedV1(mapConfiguration.seedId)) {
      const source = compileOfficialPremadeMapRoomSourceV1({
        seedId: mapConfiguration.seedId, semanticTerrain,
      });
      adapterCatalogue = source.adapterCatalogue;
      competitiveMapCompilation = source.compilation;
      competitiveMapMetadata = source.metadata;
    } else {
      adapterCatalogue = createOfficialCompetitiveMapTabletopAdapterCatalogueV1();
      competitiveMapCompilation = compileOfficialCompetitiveMapTwoLayerV1({
        adapterCatalogue,
        seedId: mapConfiguration.seedId,
        elementSelections: mapConfiguration.elementSelections || [],
        passageSelections: mapConfiguration.passageSelections || [],
      });
      const seedEntry = createOfficialCompetitiveMapSeedCatalogueV1().seeds
        .find((entry) => entry.seedId === competitiveMapCompilation.seedId);
      if (!seedEntry) {
        fail("STANDARD_ROOM_COMPETITIVE_MAP_GALLERY_ENTRY_MISSING",
          competitiveMapCompilation.seedId);
      }
      const classicRestrictedVariant = competitiveMapCompilation.artLayer
        .routeTreatments.some((entry) => (
          entry.restrictionDisclosureRequired === true));
      const artAsset = seedEntry.gameEra === "brood_war"
        ? resolveOfficialBroodWarMapGalleryArtAssetV1(seedEntry.seedId, {
          classicRestrictedVariant,
        })
        : resolveOfficialStarcraft2MapGalleryArtAssetV1(seedEntry.seedId);
      competitiveMapMetadata = {
        displayName: seedEntry.displayName,
        gameEra: seedEntry.gameEra,
        artAssetPath: artAsset.path,
      };
    }
    // Ticket 24 / Slice 254-R8-11: opt-in semantic-map terrain route. When
    // the caller pins a registered semantic binding, the room freeze
    // certifies the SAME-version semantic map terrain (authored art-true
    // geometry) instead of the generic premade balanced-terrain layout,
    // whose quadrant/centre/fire-lane invariants are category-specific to
    // rectangular premade arrangements. The default path is byte-identical
    // when `semanticTerrain` is absent.
    if (semanticTerrain) {
      semanticRoomFreezeResult =
        certifyAndFreezeOfficialCompetitiveMapSemanticRoomV1({
          adapterCatalogue,
          compilation: competitiveMapCompilation,
          roomId,
          semanticTerrain,
          dataset, modelGeometryBundle, terrainLosDataBundle,
          participantIds: [...SIDE_KEYS],
          deploymentGeometryBinding: geometryBinding,
          deploymentGeometryDataBundle: geometryBundle,
          supersededTwoLayerFreezeCode: mapConfiguration
            .supersededTwoLayerFreezeCode,
        });
      competitiveMapRoomFreeze = semanticRoomFreezeResult.freeze;
      // The semantic Rules geometry is authored against this exact art
      // revision, which may be newer than the seed gallery preview.
      competitiveMapMetadata.artAssetPath = semanticTerrain.binding.art.assetPath;
    } else {
      competitiveMapRoomFreeze =
        certifyAndFreezeOfficialCompetitiveMapForRoomV1({
          adapterCatalogue,
          compilation: competitiveMapCompilation,
          roomId,
          deploymentGeometryBinding: geometryBinding,
          deploymentGeometryDataBundle: geometryBundle,
          balancedTerrainRulesDataBundle,
        });
    }
  }
  const terrainPlan = clone(competitiveMapRoomFreeze?.setupPlan
    || input.terrainPlan || createOfficialStandard2000BalancedTerrainPlanV1({
      minimumManoeuvreWidthInches: balancedTerrainRulesDataBundle.distributionContract.manoeuvreWitnessMinimumWidthInches,
    }));
  const terrainArtifacts = semanticRoomFreezeResult?.terrainArtifacts
    || certifyOfficialBalancedTerrainSetupV1({
      deploymentGeometryBinding: geometryBinding,
      deploymentGeometryDataBundle: geometryBundle,
      balancedTerrainRulesDataBundle,
      setupPlan: terrainPlan,
    });
  if (semanticRoomFreezeResult) {
    verifyOfficialCompetitiveMapSemanticRoomFreezeV1(
      semanticRoomFreezeResult.freeze, {
        deploymentGeometryBinding: geometryBinding,
        deploymentGeometryDataBundle: geometryBundle,
      });
  } else {
    verifyOfficialBalancedTerrainArtifactsV1({ ...terrainArtifacts,
      deploymentGeometryBinding: geometryBinding,
      balancedTerrainRulesDataBundle,
    });
    if (competitiveMapRoomFreeze) {
      verifyOfficialCompetitiveMapRoomFreezeV1(competitiveMapRoomFreeze, {
        deploymentGeometryBinding: geometryBinding,
        balancedTerrainRulesDataBundle,
      });
    }
  }
  const battlefieldMapManifest = createOfficialBattlefieldMapManifestV1({
    mapSeedId: competitiveMapCompilation?.seedId,
    mapDisplayName: competitiveMapMetadata?.displayName,
    mapGameEra: competitiveMapMetadata?.gameEra,
    mapSourceFamily: competitiveMapMetadata?.mapSourceFamily,
    mapArtAssetPath: competitiveMapMetadata?.artAssetPath,
    mapArtOverlays: mapConfiguration?.semanticTerrain?.binding?.art?.overlays,
    engagementScale: competitiveMapCompilation?.engagementScale,
    visualPresetId: competitiveMapCompilation?.artLayer.visualPresetId
      || input.visualPresetId,
    terrainPresetId: input.terrainPresetId,
    terrainSeed: input.terrainSeed,
    terrainGenerationMode: input.terrainGenerationMode,
    terrainPlan,
    mapCompilationHash: competitiveMapCompilation?.compilationHash,
    mapRoomFreezeHash: competitiveMapRoomFreeze?.roomFreezeHash,
    missionSpatialReachabilityAuditHash:
      competitiveMapRoomFreeze?.missionSpatialReachabilityAuditHash,
    elementSelectionCount:
      competitiveMapCompilation?.selectionReceipt.length,
    passageSelectionCount:
      competitiveMapCompilation?.passageSelectionReceipt.length,
    formalTaskRoomEligible:
      competitiveMapCompilation?.roomCertificationEligible,
  });
  verifyOfficialBattlefieldMapManifestV1(battlefieldMapManifest, terrainPlan);
  const terrainLedger = terrainArtifacts.terrainHeightTierLedger;
  const markerPlacement = terrainArtifacts.missionMarkerPlacement;
  const engineeringRecords = engineeringOpening ? new Set(compositionBundle.catalogueSelection.selectedRecordKeys) : null;
  const currentProductUnitRecordKeys = dataset.recordIndex.filter((entry) => (
    entry.recordType === "unit"
      && entry.authorityDisposition === "official_current_product_candidate"
      && (!engineeringRecords || engineeringRecords.has(entry.recordKey))
  )).map((entry) => entry.recordKey).sort((left, right) => left.localeCompare(right));
  const currentProductGameplayBundle = createOfficialMatchGameplayDataBundleV2({
    snapshot, dataset, missionDeploymentDraftDataBundle: draftBundle,
    missionRecordKey, unitRecordKeys: currentProductUnitRecordKeys, wave3MissionSourceContext,
    includeWave3FireInSky: fireInTheSky, includeWave3ArtefactHunt: artefactHunt,
  });
  const gameplayBundle = currentMissionData ? currentProductGameplayBundle : createOfficialGameplayDataBundleV1({
    snapshot, dataset,
    unitRecordKeys: [...new Set(SIDE_KEYS.flatMap((sideKey) => (
      recipes[sideKey].units.map((entry) => entry.recordKey))))],
    missionRecordKey, reserveDeployData: true,
  });
  const bindMission = currentMissionData ? createOfficialMissionSetupBindingV2 : createOfficialMissionSetupBindingV1;
  const legacyMissionBinding = bindMission({
    gameplayDataBundle: gameplayBundle,
    missionDraftReceiptHash: draft.draftBinding.missionDraftReceiptHash,
    deploymentDraftReceiptHash: draft.draftBinding.deploymentDraftReceiptHash,
    seatColorAssignment: draft.colourByPlayer,
  });
  const attackProfileCatalogue = rosterBundle.sourceBinding
    ? createOfficialAttackProfileCatalogueV3({ context: input.releaseContext, recordKeys: currentProductUnitRecordKeys })
    : createOfficialAttackProfileCatalogueV1({ snapshot, dataset, recordKeys: currentProductUnitRecordKeys });
  const attackProfileCatalogueV2 = createOfficialAttackProfileCatalogueV2({
    previousCatalogue: attackProfileCatalogue,
  });
  const terrainElevationAgreement = createOfficialTerrainElevationAgreementV1({
    supportRelations: [],
  });
  const unitSupplyBundle = rosterBundle.sourceBinding
    ? getOfficialReleaseUnitCardSupplyDataBundleV2(input.releaseContext)
    : createOfficialUnitCardSupplyDataBundleV1({ dataset });
  const cardBuildPaymentDataBundle = rosterBundle.sourceBinding
    ? compositionBundle.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle.cardDataBundle
    : createOfficialCardBuildPaymentDataBundleV1({ dataset });
  const summonDataBundle = createOfficialSummonDataBundleV1({ dataset, snapshot, releaseContext: input.releaseContext });
  const respawnMorphDataBundle = createOfficialRespawnMorphDataBundleV1({ dataset, snapshot, releaseContext: input.releaseContext });
  const battlefieldTokenMarkerRulesDataBundle =
    createOfficialBattlefieldTokenMarkerRulesDataBundleV1({
      dataset, snapshot, releaseContext: input.releaseContext, deploymentGeometryDataBundle: geometryBundle,
    });
  const battlefieldTokenMarkerRegistry = createOfficialBattlefieldTokenMarkerRegistryV1({
    battlefieldTokenMarkerRulesDataBundle,
    deploymentGeometryBinding: geometryBinding,
  });
  const battlefieldAssetComponentProfile =
    createOfficialBattlefieldAssetComponentProfileV1();
  const createReserveBundle = currentMissionData ? createOfficialReserveLifecycleDataBundleV2 : createOfficialReserveLifecycleDataBundleV1;
  const reserveLifecycleBundle = createReserveBundle({
    dataset, gameplayDataBundle: gameplayBundle,
  });
  const registryContext = { bundle: rosterBundle, result: registry };
  let state = {
    schemaVersion: "starcraft_tmg_state_v0", gameId: "starcraft-tmg",
    dataVersion: versionFor(dataset), dataBundleHash: gameplayBundle.gameplayDataBundleHash,
    sourceRefreshPerformed: false, repositoryFallbackUsed: false,
    rulesTruth: "official_standard_2000_room_server_composition",
    round: 1, phase: "setup", stage: "army_in_reserves",
    ...(missionPolicy ? { officialMissionRoundStartPolicy: clone(missionPolicy) } : {}),
    activeSideKey: "player1", firstPlayerSideKey: "player1",
    firstPassSideByPhase: {}, phaseFirstActorByRound: {},
    players, participantIds: [...SIDE_KEYS], teamGame: false,
    colourByPlayer: clone(draft.colourByPlayer),
    controllerByDraft: clone(draft.controllerByDraft),
    scores: { player1: 0, player2: 0 },
    selectedMission: clone(draft.selectedMission),
    selectedDeployment: clone(draft.selectedDeployment),
    mission: { id: draft.selectedMission.profile.missionId,
      name: draft.selectedMission.profile.name,
      recordKey: draft.selectedMission.profile.recordKey },
    officialMissionDeploymentDraft: clone(draft),
    officialMissionDeploymentDraftBinding: clone(draft.draftBinding),
    officialMissionDeploymentDraftDataBundle: draftBundle,
    officialDeploymentGeometryDataBundle: geometryBundle,
    officialDeploymentGeometryBinding: geometryBinding,
    officialBalancedTerrainRulesDataBundle: balancedTerrainRulesDataBundle,
    officialBalancedTerrainSetupCertificate: terrainArtifacts.certificate,
    officialCompetitiveMapRoomFreeze: competitiveMapRoomFreeze,
    officialTerrainHeightTierLedger: terrainLedger,
    officialMissionMarkerPlacement: markerPlacement,
    officialMissionSetupBinding: legacyMissionBinding,
    officialGameplayDataBundle: gameplayBundle,
    officialCurrentProductGameplayDataBundle: currentProductGameplayBundle,
    officialCombatProfileBundle: currentProductGameplayBundle.combatProfileBundle,
    officialAttackProfileCatalogue: attackProfileCatalogue,
    officialAttackProfileCatalogueV2: attackProfileCatalogueV2,
    officialModelBaseGeometryDataBundle: modelGeometryBundle,
    officialTerrainLosDataBundle: terrainLosDataBundle,
    officialRosterDisclosureDataBundle: rosterBundle,
    officialUnitCompositionUpgradeDataBundle: compositionBundle,
    officialArmyResourceBudgetDataBundle: compositionBundle.armyResourceBudgetDataBundle,
    officialFactionArmyEligibilityDataBundle:
      compositionBundle.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle,
    officialUnitCardSupplyDataBundle: unitSupplyBundle,
    officialReserveLifecycleDataBundle: reserveLifecycleBundle,
    officialCardBuildPaymentDataBundle: cardBuildPaymentDataBundle,
    officialSummonDataBundle: summonDataBundle,
    officialRespawnMorphDataBundle: respawnMorphDataBundle,
    officialBattlefieldTokenMarkerRulesDataBundle:
      battlefieldTokenMarkerRulesDataBundle,
    officialBattlefieldTokenMarkerRegistry: battlefieldTokenMarkerRegistry,
    officialBattlefieldAssetComponentProfile: battlefieldAssetComponentProfile,
    armyBuildingEngagementScale: scaleAgreement, engagementScale: "Standard",
    armyBuildingConfigurationBySide: recipes,
    armyResourceBudgetsBySide: Object.fromEntries(SIDE_KEYS.map((sideKey) => [
      sideKey, audits[sideKey].armyResourceBudgetResult,
    ])),
    unitCompositionSelectionsBySide: Object.fromEntries(SIDE_KEYS.map((sideKey) => [
      sideKey, audits[sideKey].units.map((entry) => entry.unitCompositionResult),
    ])),
    unitUpgradeSelectionsBySide: Object.fromEntries(SIDE_KEYS.map((sideKey) => [
      sideKey, audits[sideKey].units.map((entry) => entry),
    ])),
    armyCompositionUpgradeAuditsBySide: audits,
    authoritativeRosterRegistry: registry,
    authoritativeArmyRostersBySide: registry.rostersByPlayer,
    rosterRegistryResolution: registry,
    rosterVisibilityAgreementsByPlayer: Object.fromEntries(
      agreements.map((entry) => [entry.playerId, entry])),
    rosterVisibilityResolution: visibility,
    publicRosterDisclosureBySide: visibility.publicDisclosureBySide,
    equipmentDisclosureByUnit: {}, equipmentReminderPermitsByActionHash: {},
    privateRosterDisclosureConductIncidents: [], onTableUnitInspectionsBySide: {},
    board: {
      widthInches: geometryBinding.battlefield.widthInches,
      heightInches: geometryBinding.battlefield.heightInches,
      scenarioMapId: geometryBinding.deploymentRecordKey,
      scenarioMapName: draft.selectedDeployment.profile.name,
      deploymentId: geometryBinding.deploymentRecordKey,
      deploymentName: draft.selectedDeployment.profile.name,
      deploymentImageUrl: draft.selectedDeployment.profile.frontUrl,
      mapSourceType: "official_current_deployment_card",
      battlefieldMapManifest,
      competitiveMapRoomFreezeSummary:
        projectCompetitiveMapRoomFreezeSummaryV1(competitiveMapRoomFreeze),
      terrain: terrainBoardRows(terrainArtifacts, terrainPlan),
      specialTerrainAgreement: terrainArtifacts.specialTerrainAgreement,
      terrainElevationAgreement,
      accessPoints: terrainArtifacts.specialTerrainAgreement.terrainEntries
        .flatMap((terrainEntry) => terrainEntry.accessPoints.map((entry) => ({
          id: entry.accessPointId, accessPointId: entry.accessPointId,
          role: entry.role, footprint: clone(entry.footprint),
          connects: clone(entry.connects), connectsElevations: clone(entry.connects),
          terrainId: terrainEntry.terrainId, trainingTruth: false,
        }))),
      tokens: [], markers: [], effectMarkers: [],
      missionMarkers: markerPlacement.missionMarkers.map((entry) => ({
        id: `mission-marker-${entry.number}`, number: entry.number,
        xInches: entry.coordinate.x, yInches: entry.coordinate.y,
        diameterMillimeters: entry.diameterMm, diameterInches: entry.diameterInches,
        elevation: entry.elevation, supportTerrainPieceId: entry.supportTerrainPieceId,
        physicalPresence: false, blocksLineOfSight: false, blocksMovement: false,
        isActivated: true, isRemoved: false, activationRound: 0,
        controlSideKey: null, factionIndicatorSideKey: null,
        affinityColour: entry.affinityColour, trainingTruth: false,
      })),
      missionMarkerControlGeometry: {
        schemaVersion: "starcraft_tmg_mission_marker_control_geometry_v1",
        markerCoordinatesComplete: true, markerFootprintsComplete: true,
        markerElevationsComplete: true, lineOfSightTerrainComplete: true,
      },
      engagementGeometry: {
        schemaVersion: "starcraft_tmg_engagement_geometry_input_v2",
        modelCoordinatesComplete: true, baseFootprintsComplete: true,
        terrainFootprintsComplete: true, elevationSupportsComplete: true,
        accessPointAdjacencyComplete: true,
      }, trainingTruth: false,
    },
    cardResources: Object.fromEntries(SIDE_KEYS.map((sideKey) => [
      sideKey, createOfficialRoomCardResourcesV1(dataset, registry, sideKey),
    ])),
    pieces: SIDE_KEYS.flatMap((sideKey) => registry.rostersByPlayer[sideKey].units
      .map((unit) => createOfficialRoomPieceFromRosterUnitV1(dataset, modelGeometryBundle,
        registryContext, sideKey, unit))),
    activeAbilityUseHistory: [], reserveLifecycleHistory: [],
    rosterDisclosureRulesHistory: [], missionDeploymentDraftHistory: [],
    deploymentGeometryHistory: [], unitCompositionUpgradeRulesHistory: [],
    armyResourceBudgetRulesHistory: [], factionArmyEligibilityRulesHistory: [],
    gameOver: false, terminal: false, winner: "", terminalReason: "", log: [],
    eligibleForTraining: false, trainingTruth: false,
  };
  const missionRuntime = createOfficialMissionRuntimeV2({
    missionEffectCatalogue: currentProductGameplayBundle.missionEffectCatalogue, wave3MissionSourceContext,
    artefactHuntMissionRecordKey: artefactHunt ? missionRecordKey : null,
  });
  state.officialMissionRuntimeDescriptor = missionRuntime.descriptor;
  state.supplyLossLedger = createOfficialSupplyLossLedgerV1({
    round: 1, rulesRuntimeHash: missionRuntime.descriptor.runtimeHash,
  });
  state = clone(missionRuntime.initialize({
    state, missionRecordKey,
    markerAffinityByNumber: draft.draftBinding.markerAffinityByNumber,
  }).state);
  const reserveResolution = resolveOfficialArmyInitialReservesV1({
    procedureKind: "army_initial_reserves", state,
    reserveLifecycleDataBundle: reserveLifecycleBundle,
    unitCardSupplyDataBundle: unitSupplyBundle,
    rulesOwnedStateRequested: true, armyListUnitDenominatorComplete: true,
  });
  applyReserveMutation(state, reserveResolution);
  state.reserveLifecycleHistory = [clone(reserveResolution)];
  state.lastReserveLifecycleResolution = clone(reserveResolution);
  state.reserveManifestBySide = Object.fromEntries(SIDE_KEYS.map((sideKey) => [
    sideKey, state.pieces.filter((piece) => piece.sideKey === sideKey)
      .map((piece) => ({ pieceId: piece.id, currentSupply: piece.currentSupply,
        deploymentStatus: piece.deploymentStatus,
        selectedUpgradeNames: [...piece.selectedUpgradeNames] })),
  ]));
  state.officialActionRouteCatalogue = createOfficialStandardActionRouteCatalogueV1({
    dataset, state,
  });
  if (rosterBundle.sourceBinding) {
    if (prepareReleaseOpening) {
      return prepareReleaseOpening({ context: input.releaseContext,
        state: { ...state, officialMissionEffectCatalogue: currentProductGameplayBundle.missionEffectCatalogue } });
    }
    requireOfficialReleaseRoomAbilityRuntimeV2({ context: input.releaseContext, state });
  }
  if (prepareReleaseOpening) fail("STANDARD_ROOM_RELEASE_OPENING_SOURCE_REQUIRED");
  const actionRuntimeComposition = composeOfficialCurrentProductActionRuntimeV1({
    dataset, state,
  });
  state = actionRuntimeComposition.state;
  state.officialMissionEffectCatalogue = currentProductGameplayBundle.missionEffectCatalogue;
  state.officialMissionRuntimeDescriptor = missionRuntime.descriptor;
  const dependencies = {
    sourceSnapshot: { artifactId: "official-development-tranche-command-center-snapshot",
      content: snapshot },
    dataSnapshot: { artifactId: "official-standard-2000-gameplay-data-v2",
      content: currentProductGameplayBundle },
    geometryArtifact: { artifactId: "official-standard-selected-deployment-geometry-v1",
      content: { geometryBinding, terrainLedger, markerPlacement,
        missionRuntimeDescriptor: missionRuntime.descriptor,
        battlefieldMapManifest,
        competitiveMapRoomFreeze } },
  };
  if (input.prepareFirstRound === true) state = prepareOfficialCurrentProductFirstRoundV1(state);
  const authorityBody = {
    ...(releaseManifest ? { releaseId: releaseManifest.releaseId, releaseManifestHash: releaseManifest.manifestHash } : {}),
    schema: OFFICIAL_STANDARD_ROOM_FACTORY_SCHEMA,
    version: currentMissionData ? '3.0.0' : armySpendPolicy === OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY
      ? OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_VERSION
      : OFFICIAL_STANDARD_ROOM_FACTORY_VERSION,
    source: "server_factory",
    setupId: String(input.setupId || (wave3Mission ? 'official-standard-2000-'
      + (artefactHunt ? 'artefact-hunt' : 'fire-in-the-sky') + '-v1'
      : releaseGameplay && missionRecordKey === HOLD_POSITION
        ? 'official-standard-2000-hold-gauntlet-release-v2'
        : currentMissionData ? 'official-standard-2000-supply-drop-gauntlet-v2'
          : "official-standard-2000-hold-gauntlet-v1")),
    state, dataVersion: versionFor(dataset), dependencies,
    serverSeatPlan: clone(input.serverSeatPlan || [
      { label: "host", seatKey: "player1", roleMode: "supervisor",
        principalType: "human" },
      { label: "guest", seatKey: "player2", roleMode: "supervisor",
        principalType: "human" },
    ]),
    compositionEvidence: {
      ...(armySpendPolicy === OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY
        ? { armySpendPolicy } : {}),
      scale: "Standard", mineralBudgetBySide: { player1: 2000, player2: 2000 },
      mineralSpentBySide: Object.fromEntries(SIDE_KEYS.map((sideKey) => [
        sideKey, audits[sideKey].armyResourceBudgetResult.mineralSpent,
      ])),
      maximumVespenePerSide: 200,
      vespeneSpentBySide: Object.fromEntries(SIDE_KEYS.map((sideKey) => [
        sideKey, audits[sideKey].armyResourceBudgetResult.vespeneSpent,
      ])),
      rosterHashBySide: Object.fromEntries(SIDE_KEYS.map((sideKey) => [
        sideKey, registry.rostersByPlayer[sideKey].rosterHash,
      ])),
      allArmyListUnitsBeginInReserves: true,
      missionRuntimeHash: missionRuntime.descriptor.runtimeHash,
      missionEffectCatalogueHash:
        currentProductGameplayBundle.missionEffectCatalogue.catalogueHash,
      rosterVisibility: visibility.rosterVisibility,
      selectedMissionRecordKey: missionRecordKey,
      ...(draftBundle.wave3FireInSky ? { wave3FireInSky: draftBundle.wave3FireInSky } : {}),
      ...(draftBundle.wave3ArtefactHunt ? { wave3ArtefactHunt: draftBundle.wave3ArtefactHunt } : {}),
      ...(input.prepareFirstRound === true ? { firstRoundPrepared: true } : {}),
      selectedDeploymentRecordKey: deploymentRecordKey,
      sourceSnapshotHash: dataset.sourceSnapshotHash,
      normalizedDatasetHash: dataset.datasetHash,
      rulesOwnedTotalsAndProjection: true,
      clientSuppliedCostsTotalsOrProjectionAccepted: false,
      actionRouteCatalogueHash: state.officialActionRouteCatalogue.catalogueHash,
      fieldedActionRouteDenominatorComplete: true,
      genericDeploymentExecutorReady: true,
      genericDeploymentExecutorOwner:
        state.officialSelectedRosterSpatialRuntimeDescriptor.runtimeId,
      genericDeploymentExecutorProductionReady: true,
      balancedTerrainCertificateHash: terrainArtifacts.certificate.certificateHash,
      balancedTerrainPieceCount: terrainArtifacts.terrainPieces.length,
      battlefieldMapManifestHash: battlefieldMapManifest.manifestHash,
      competitiveMapSeedId: competitiveMapCompilation?.seedId || null,
      competitiveMapCompilationHash:
        competitiveMapCompilation?.compilationHash || null,
      competitiveMapRoomFreezeHash:
        competitiveMapRoomFreeze?.roomFreezeHash || null,
      currentProductActionRuntimeComposition: actionRuntimeComposition.evidence,
      currentProductAbilityExactCount:
        state.officialCurrentProductAbilityDenominator.summary.executableExact,
      currentProductAbilityPendingCount:
        state.officialCurrentProductAbilityDenominator.summary.pendingFamilyAdapter,
      currentProductUnitRecordCount: currentProductUnitRecordKeys.length,
      currentProductAttackProfileCount: attackProfileCatalogue.profiles.length,
      completeMatchDryRunPassed: false,
      trainingTruth: false,
    }, trainingTruth: false,
  };
  const authority = deepFreeze({ ...authorityBody,
    receiptHash: hashStarcraftTmgContract(authorityBody) });
  verifyOfficialStandardRoomInitialStateAuthorityV1(authority);
  return authority;
}

export function verifyOfficialStandardRoomInitialStateAuthorityV1(authority) {
  const state = authority?.state;
  const evidence = authority?.compositionEvidence;
  const wave3MissionKey = evidence?.wave3ArtefactHunt ? WAVE3_ARTEFACT_STANDARD
    : evidence?.wave3FireInSky ? WAVE3_FIRE_STANDARD : null;
  const draftRelease = state?.officialMissionDeploymentDraftDataBundle?.releaseBinding;
  const disclosureRelease = state?.officialRosterDisclosureDataBundle?.sourceBinding;
  const releasedHoldPosition = Boolean(draftRelease && disclosureRelease
    && draftRelease.releaseId === authority?.releaseId
    && draftRelease.manifestHash === authority?.releaseManifestHash
    && disclosureRelease.releaseId === draftRelease.releaseId
    && disclosureRelease.normalizedDatasetHash === draftRelease.normalizedDatasetHash
    && disclosureRelease.sourceSnapshotHash === draftRelease.sourceSnapshotHash
    && state?.mission?.recordKey === HOLD_POSITION);
  const currentMissionData = authority?.version === '3.0.0'
    && (wave3MissionKey ? state?.mission?.recordKey === wave3MissionKey
      : releasedHoldPosition || (state?.officialMissionRoundStartPolicy !== undefined
        && state?.mission?.recordKey === 'faction_cards:mission_supply_drop'));
  if (currentMissionData) {
    if (state.officialMissionRoundStartPolicy) projectOfficialMissionRoundStartStateV13({}, state.officialMissionRoundStartPolicy);
    if (wave3MissionKey) verifyOfficialWave3RoomMissionBindingV1(state, evidence, wave3MissionKey);
    const gameplay = state.officialGameplayDataBundle;
    const expectedSetup = createOfficialMissionSetupBindingV2({ gameplayDataBundle: gameplay,
      missionDraftReceiptHash: state.officialMissionSetupBinding?.missionDraftReceiptHash,
      deploymentDraftReceiptHash: state.officialMissionSetupBinding?.deploymentDraftReceiptHash,
      seatColorAssignment: state.officialMissionSetupBinding?.seatColorAssignment });
    const expectedReserve = createOfficialReserveLifecycleDataBundleV2({ gameplayDataBundle: gameplay });
    if (gameplay.missionScoringProfile.recordKey !== state.mission.recordKey
      || state.officialCurrentProductGameplayDataBundle?.gameplayDataBundleHash !== gameplay.gameplayDataBundleHash
      || state.officialMissionSetupBinding?.missionSetupBindingHash !== expectedSetup.missionSetupBindingHash
      || state.officialReserveLifecycleDataBundle?.bundleHash !== expectedReserve.bundleHash
      || state.officialMissionRuntimeState?.missionRecordKey !== state.mission.recordKey
      || evidence?.selectedMissionRecordKey !== state.mission.recordKey) {
      fail('STANDARD_ROOM_CURRENT_MISSION_BINDING_INVALID');
    }
  }
  const unspentLost = authority?.version === OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_VERSION
    || (currentMissionData && evidence?.armySpendPolicy === OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY);
  const audits = state?.armyCompositionUpgradeAuditsBySide;
  const auditedUnits = SIDE_KEYS.flatMap((sideKey) => audits?.[sideKey]?.units || []);
  const auditedUnitIds = auditedUnits.map((unit) => unit.unitInstanceId);
  const pieceIds = state?.pieces?.map((piece) => piece.id);
  // Ticket 24 / Slice 254-R8-11: semantic-map rooms carry authored map
  // terrain (hundreds of cells) instead of the generic nine-piece balanced
  // layout; the fixed nine-piece expectations apply only to the default
  // route. The branch is keyed on the freeze schema; the default route is
  // byte-identical.
  const semanticRoomFreeze = state?.officialCompetitiveMapRoomFreeze?.schema
    === OFFICIAL_COMPETITIVE_MAP_SEMANTIC_ROOM_FREEZE_V1_SCHEMA;
  const expectedTerrainPieceCount = semanticRoomFreeze
    ? state?.board?.terrain?.length : 9;
  const terrainCertificateOk = semanticRoomFreeze
    ? state?.officialBalancedTerrainSetupCertificate?.semanticTerrainCertified
      === true
    : state?.officialBalancedTerrainSetupCertificate?.balancedTerrainCertified
      === true;
  if (!object(authority)
    || authority.schema !== OFFICIAL_STANDARD_ROOM_FACTORY_SCHEMA
    || (!currentMissionData && !unspentLost && authority.version !== OFFICIAL_STANDARD_ROOM_FACTORY_VERSION)
    || authority.source !== "server_factory"
    || authority.receiptHash !== hashStarcraftTmgContract(
      without(authority, ["receiptHash"]))
    || (evidence?.firstRoundPrepared === true && (state?.phase !== "start_of_round"
      || state.stage !== "mission_start_of_round" || state.round !== 1
      || state.activeSideKey !== state.firstPlayerSideKey))
    || state?.engagementScale !== "Standard"
    || state?.board?.widthInches !== 54 || state?.board?.heightInches !== 36
    || (unspentLost
      ? evidence?.armySpendPolicy !== OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY
      : evidence?.armySpendPolicy !== undefined)
    // Exact 2000 minerals does not imply the historical fixture's 15 units.
    // Both policies bind every actual piece to the complete Rules-audited lists.
    || !Array.isArray(pieceIds) || !auditedUnitIds.length
    || !auditedUnitIds.every((id) => typeof id === "string" && id.length > 0)
    || new Set(auditedUnitIds).size !== auditedUnitIds.length
    || !isDeepStrictEqual([...pieceIds].sort(), [...auditedUnitIds].sort())
    || state.pieces.some((piece) => (
      piece.isOnField !== false || piece.isInReserves !== true))
    || !terrainCertificateOk
    || state?.board?.terrain?.length !== expectedTerrainPieceCount
    || SIDE_KEYS.some((sideKey) => {
      const budget = state?.armyResourceBudgetsBySide?.[sideKey];
      const spent = evidence?.mineralSpentBySide?.[sideKey];
      return !budget || !Number.isFinite(spent)
        || spent !== budget.mineralSpent
        || (unspentLost
          ? spent <= 0 || spent > 2000
            || budget.mineralUnspent !== 2000 - spent
            || budget.mineralUnspentDisposition !== "lost"
          : spent !== 2000);
    })
    || evidence?.maximumVespenePerSide !== 200
    || SIDE_KEYS.some((sideKey) => !Number.isFinite(
      evidence?.vespeneSpentBySide?.[sideKey])
      || evidence.vespeneSpentBySide[sideKey] < 0
      || evidence.vespeneSpentBySide[sideKey] > 200)
    || evidence?.allArmyListUnitsBeginInReserves !== true
    || evidence?.genericDeploymentExecutorReady !== true
    || evidence?.genericDeploymentExecutorProductionReady !== true
    || evidence?.actionRouteCatalogueHash
      !== state?.officialActionRouteCatalogue?.catalogueHash
    || evidence?.balancedTerrainCertificateHash
      !== state?.officialBalancedTerrainSetupCertificate?.certificateHash
    || evidence?.battlefieldMapManifestHash
      !== state?.board?.battlefieldMapManifest?.manifestHash
    || evidence?.balancedTerrainPieceCount !== expectedTerrainPieceCount
    || evidence?.currentProductAbilityExactCount !== 252
    || evidence?.currentProductAbilityPendingCount !== 0
    || evidence?.currentProductUnitRecordCount !== 26
    || evidence?.currentProductAttackProfileCount !== 51
    || evidence?.completeMatchDryRunPassed !== false
    || !HASH_PATTERN.test(String(evidence?.missionRuntimeHash || ""))
    || authority.trainingTruth !== false) {
    fail("STANDARD_ROOM_INITIAL_STATE_AUTHORITY_INVALID");
  }
  if (evidence.competitiveMapSeedId) {
    if (state.officialCompetitiveMapRoomFreeze?.seedId
        !== evidence.competitiveMapSeedId
      || state.officialCompetitiveMapRoomFreeze?.compilationHash
        !== evidence.competitiveMapCompilationHash
      || state.officialCompetitiveMapRoomFreeze?.roomFreezeHash
        !== evidence.competitiveMapRoomFreezeHash
      || state.board.competitiveMapRoomFreezeSummary?.roomFreezeHash
        !== evidence.competitiveMapRoomFreezeHash) {
      fail("STANDARD_ROOM_COMPETITIVE_MAP_BINDING_INVALID");
    }
    verifyOfficialBattlefieldMapManifestV1(
      state.board.battlefieldMapManifest,
      state.officialCompetitiveMapRoomFreeze.setupPlan,
    );
    if (semanticRoomFreeze) {
      verifyOfficialCompetitiveMapSemanticRoomFreezeV1(
        state.officialCompetitiveMapRoomFreeze,
        { deploymentGeometryBinding: state.officialDeploymentGeometryBinding,
          deploymentGeometryDataBundle:
            state.officialDeploymentGeometryDataBundle },
      );
    } else {
      verifyOfficialCompetitiveMapRoomFreezeV1(
        state.officialCompetitiveMapRoomFreeze,
        { deploymentGeometryBinding: state.officialDeploymentGeometryBinding,
          balancedTerrainRulesDataBundle:
            state.officialBalancedTerrainRulesDataBundle },
      );
    }
  }
  verifyOfficialCurrentProductActionRuntimeCompositionV1(
    state, evidence.currentProductActionRuntimeComposition,
  );
  verifyOfficialSummonDataBundleV1(state.officialSummonDataBundle);
  verifyOfficialRespawnMorphDataBundleV1(state.officialRespawnMorphDataBundle);
  verifyOfficialBattlefieldAssetComponentProfileV1(
    state.officialBattlefieldAssetComponentProfile,
  );
  verifyOfficialBattlefieldTokenMarkerRegistryV1(
    state.officialBattlefieldTokenMarkerRegistry,
    state.officialBattlefieldTokenMarkerRulesDataBundle,
    state.officialDeploymentGeometryBinding,
  );
  return true;
}
