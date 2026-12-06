// Product setup resolves explicit server-owned references. Each Room owns a
// rules instance; the HTTP/RoomStore lifecycle remains the existing one.
import { createStarcraftTmgAuthoritativeEngine } from "../authoritative-engine/transition-v1.mjs";
import { createStarcraftTmgRefereeCrypto, hashStarcraftTmgContract as hash } from
  "../authoritative-engine/referee-crypto-v1.mjs";
import { restoreStarcraftTmgFrozenMatchDependenciesV1 } from
  "../authoritative-engine/restore-frozen-match-dependencies-v1.mjs";
import { createStarcraftTmgRoomRuntime } from "../room-runtime/in-memory-room-v1.mjs";
import { createOfficialCurrentProductMatchRuntimeV1 } from "./official-current-product-match-runtime-v1.mjs";
import { createOfficialStandardRoomInitialStateAuthorityV1, OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1 } from
  "./official-standard-room-factory-v1.mjs";
import { createOfficialSkirmish500RoomInitialStateAuthorityV1 } from "./official-skirmish-500-room-factory-v1.mjs";
import { STARCRAFT_TMG_FORMAL_500_ROSTER_RECIPES_V1 } from "./formal-experiment-run-manifest-v1.mjs";
import { getOfficialPremadeMapRoomSeedV1 } from "./official-premade-map-room-source-v1.mjs";

const SIDES = ["player1", "player2"];
const clone = value => structuredClone(value);
const fail = (code, detail = "") => { throw Object.assign(new Error(`${code}${detail ? `:${detail}` : ""}`), { code }); };
const object = value => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const PROFILES = [
  { setupId: "official-standard-2000-hold-gauntlet-v1", scale: "Standard", mineralBudget: 2000,
    battlefield: { widthInches: 54, heightInches: 36 }, scenarioRef: "standard-hold-gauntlet-v1",
    missionRecordKey: "faction_cards:mission_hold_position", deploymentRecordKey: "faction_cards:2NdngLtIeZAprsWr25hM",
    rosterRefs: { player1: "standard-2000-terran-v1", player2: "standard-2000-kerrigan-v1" } },
  { setupId: "official-skirmish-500-hold-char-plains-v1", scale: "Skirmish", mineralBudget: 500,
    battlefield: { widthInches: 36, heightInches: 36 }, scenarioRef: "skirmish-hold-char-plains-v1",
    missionRecordKey: "faction_cards:mission_hold_position__skirmish_", deploymentRecordKey: "faction_cards:a7Ax3InF4uueg3gZ308P",
    rosterRefs: { player1: "skirmish-500-terran-v1", player2: "skirmish-500-kerrigan-v1" } },
];

function savedInitialDependencies(state, binding, snapshot) {
  const candidates = [state.officialGameplayDataBundle, state.officialCurrentProductGameplayDataBundle];
  const dataSnapshot = candidates.find(value => value && hash(value) === binding.dataSnapshotHash);
  if (!dataSnapshot || hash(snapshot) !== binding.sourceSnapshotHash) fail("PRODUCT_ROOM_FROZEN_SOURCE_UNAVAILABLE");
  const geometry = state.engagementScale === "Standard" ? {
    geometryBinding: state.officialDeploymentGeometryBinding,
    terrainLedger: state.officialTerrainHeightTierLedger,
    markerPlacement: state.officialMissionMarkerPlacement,
    missionRuntimeDescriptor: state.officialMissionRuntimeDescriptor,
    battlefieldMapManifest: state.board.battlefieldMapManifest,
    competitiveMapRoomFreeze: state.officialCompetitiveMapRoomFreeze,
  } : {
    geometryBinding: state.officialDeploymentGeometryBinding,
    terrainCertificate: state.officialBalancedTerrainSetupCertificate,
    terrainHeightTierLedger: state.officialTerrainHeightTierLedger,
    missionMarkerPlacement: state.officialMissionMarkerPlacement,
    ...(state.officialCompetitiveMapRoomFreeze ? {
      battlefieldMapManifest: state.board.battlefieldMapManifest,
      competitiveMapRoomFreeze: state.officialCompetitiveMapRoomFreeze,
    } : {}),
  };
  return { sourceSnapshot: { content: snapshot }, dataSnapshot: { content: dataSnapshot },
    geometryArtifact: { content: geometry } };
}

export function createOfficialProductRoomSetupPortV1(options = {}) {
  const { dataset, snapshot, existingRoomRuntime, existingRoomId } = options;
  if (!object(dataset) || !object(snapshot) || !existingRoomRuntime?.roomStore || !existingRoomId) {
    fail("PRODUCT_ROOM_HOST_INPUT_REQUIRED");
  }
  const store = existingRoomRuntime.roomStore;
  const refereeCrypto = options.refereeCrypto || createStarcraftTmgRefereeCrypto();
  const now = typeof options.now === "function" ? options.now : () => new Date().toISOString();
  const runtimes = new Map();
  const restoring = new Map();
  const rosterRecipes = new Map([
    ["standard-2000-terran-v1", { scale: "Standard", recipe: OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1.player1 }],
    ["standard-2000-kerrigan-v1", { scale: "Standard", recipe: OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1.player2 }],
    ["skirmish-500-terran-v1", { scale: "Skirmish", recipe: STARCRAFT_TMG_FORMAL_500_ROSTER_RECIPES_V1.player1 }],
    ["skirmish-500-kerrigan-v1", { scale: "Skirmish", recipe: STARCRAFT_TMG_FORMAL_500_ROSTER_RECIPES_V1.player2 }],
  ]);

  function initialStateFactory(input = {}) {
    const profile = PROFILES.find(row => row.setupId === input.setupId);
    if (!profile) fail("PRODUCT_ROOM_SETUP_REF_UNKNOWN", String(input.setupId || ""));
    if (input.scenarioRef !== profile.scenarioRef) {
      fail("PRODUCT_ROOM_SCENARIO_REF_UNKNOWN", String(input.scenarioRef || ""));
    }
    if (!object(input.rosterRefs) || Object.keys(input.rosterRefs).sort().join(",") !== SIDES.join(",")) {
      fail("PRODUCT_ROOM_TWO_ROSTER_REFS_REQUIRED");
    }
    const recipes = Object.fromEntries(SIDES.map(side => {
      const row = rosterRecipes.get(input.rosterRefs[side]);
      if (!row) fail("PRODUCT_ROOM_ROSTER_REF_UNKNOWN", String(input.rosterRefs[side] || ""));
      if (row.scale !== profile.scale) fail("PRODUCT_ROOM_ROSTER_SCALE_MISMATCH", side);
      return [side, clone(row.recipe)];
    }));
    const map = getOfficialPremadeMapRoomSeedV1(input.mapConfiguration?.seedId);
    const board = input.mapConfiguration?.semanticTerrain?.binding?.battlefield;
    if ((map && map.engagementScale !== profile.scale)
      || (board && (board.widthInches !== profile.battlefield.widthInches
        || board.heightInches !== profile.battlefield.heightInches))) {
      fail("PRODUCT_ROOM_MAP_SCALE_MISMATCH", String(input.mapConfiguration?.seedId || ""));
    }
    const factory = profile.scale === "Standard"
      ? createOfficialStandardRoomInitialStateAuthorityV1 : createOfficialSkirmish500RoomInitialStateAuthorityV1;
    const base = factory({ dataset, snapshot, recipes, roomId: input.roomId,
      setupId: profile.setupId, missionRecordKey: profile.missionRecordKey,
      deploymentRecordKey: profile.deploymentRecordKey, mapConfiguration: input.mapConfiguration,
      // Only the host seat is issued. The second human joins through the
      // existing invitation/access lifecycle, not an discarded guest token.
      serverSeatPlan: [{ label: "host", seatKey: "player1", roleMode: "supervisor", principalType: "human" }] });
    const state = clone(base.state);
    state.phase = "start_of_round";
    state.stage = "mission_start_of_round";
    state.activeSideKey = state.firstPlayerSideKey;
    state.phaseFirstActorByRound = {};
    delete state.officialRoundSupplyState;
    const body = { schema: "starcraft_tmg_product_room_initial_state_authority_v1", version: "1.0.0",
      source: "server_factory", setupId: profile.setupId, parentFactoryReceiptHash: base.receiptHash,
      state, dataVersion: base.dataVersion, dependencies: clone(base.dependencies),
      serverSeatPlan: clone(base.serverSeatPlan), compositionEvidence: {
        ...clone(base.compositionEvidence),
        resolvedSetup: { setupId: profile.setupId, scenarioRef: input.scenarioRef, rosterRefs: clone(input.rosterRefs) },
      }, trainingTruth: false };
    return Object.freeze({ ...body, receiptHash: hash(body) });
  }

  function newRuntime(state, frozenBinding) {
    const dataHash = state.officialGameplayDataBundle?.normalizedDatasetHash;
    if (dataHash !== dataset.datasetHash) fail("PRODUCT_ROOM_FROZEN_DATASET_UNAVAILABLE");
    const rulesRuntime = createOfficialCurrentProductMatchRuntimeV1({ dataset, state });
    const authorityEngine = createStarcraftTmgAuthoritativeEngine({ rulesRuntime, refereeCrypto, now });
    if (frozenBinding) {
      restoreStarcraftTmgFrozenMatchDependenciesV1(authorityEngine, frozenBinding,
        { dependencies: savedInitialDependencies(state, frozenBinding, snapshot) }, rulesRuntime);
    }
    return createStarcraftTmgRoomRuntime({ authorityEngine, roomStore: store, now,
      checkpointInterval: 8, characterReleaseChannel: "development_internal" });
  }

  async function resolve(roomId) {
    if (roomId === existingRoomId) return existingRoomRuntime;
    if (runtimes.has(roomId)) return runtimes.get(roomId);
    if (!restoring.has(roomId)) {
      restoring.set(roomId, (async () => {
        const bundle = await store.loadReplayBundle(roomId);
        if (!bundle) return existingRoomRuntime; // Its normal ROOM_NOT_FOUND path.
        const initial = bundle.initialEnvelope;
        if (!initial?.matchBinding || initial.roomId !== roomId) fail("PRODUCT_ROOM_SAVED_INITIAL_STATE_REQUIRED");
        // Use the saved genesis state, never today's default army/map or the
        // mutable current unit count. The store is not written during restore.
        const runtime = newRuntime(initial.state, initial.matchBinding);
        runtimes.set(roomId, runtime);
        return runtime;
      })().finally(() => restoring.delete(roomId)));
    }
    return restoring.get(roomId);
  }

  const roomRuntime = {
    roomStore: store,
    async createRoom(input = {}) {
      if (!input.initialStateAuthority?.state) return { ok: false, reason: "INITIAL_STATE_AUTHORITY_REQUIRED" };
      if (input.roomId === existingRoomId || await store.loadRoom(input.roomId)) {
        return { ok: false, reason: "ROOM_ALREADY_EXISTS" };
      }
      try {
        const runtime = newRuntime(input.initialStateAuthority.state);
        const created = await runtime.createRoom(input);
        if (created.ok) runtimes.set(input.roomId, runtime);
        return created;
      } catch (error) {
        return { ok: false, reason: error.code || "PRODUCT_ROOM_CREATION_FAILED", message: error.message };
      }
    },
    async health() {
      return { ...await existingRoomRuntime.health(), productRoomSetup: {
        explicitProfileCount: PROFILES.length, cachedRoomRulesInstances: runtimes.size,
        allOfficialScaleBudgetsSupported: false, trainingTruth: false } };
    },
  };
  for (const [name, method] of Object.entries(existingRoomRuntime)) {
    if (typeof method !== "function" || ["createRoom", "health", "readCharacterAsset"].includes(name)) continue;
    roomRuntime[name] = async (input = {}) => {
      try { return await (await resolve(input.roomId))[name](input); }
      catch (error) { return { ok: false, reason: error.code || "PRODUCT_ROOM_RESOLUTION_FAILED", message: error.message }; }
    };
  }
  if (typeof existingRoomRuntime.readCharacterAsset === "function") {
    roomRuntime.readCharacterAsset = async input => {
      let result;
      for (const runtime of [existingRoomRuntime, ...runtimes.values()]) {
        result = await runtime.readCharacterAsset(input);
        if (result.ok) return result;
      }
      return result;
    };
  }
  return Object.freeze({ initialStateFactory, roomRuntime: Object.freeze(roomRuntime),
    readCatalogue() { return { schema: "starcraft_tmg_product_room_setup_catalogue_v1", version: "1.0.0",
      profiles: clone(PROFILES), profilesAreCurrentFactoryBudgetsNotScaleLimits: true,
      allOfficialScaleBudgetsSupported: false, clientMaySupplyInitialState: false,
      formalMapAdmissionGranted: false, trainingTruth: false }; } });
}
