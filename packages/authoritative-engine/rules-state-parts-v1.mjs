import { types, isDeepStrictEqual } from "node:util";

// Only these release inputs are read-only across a transition. Pieces, cards,
// scores, pending choices and the current log entry are always private.
const releaseFields = [
  "officialCompetitiveMapRoomFreeze", "officialRosterDisclosureDataBundle",
  "officialUnitCompositionUpgradeDataBundle", "officialArmyResourceBudgetDataBundle",
  "officialBalancedTerrainSetupCertificate", "officialFactionArmyEligibilityDataBundle",
  "officialCombatProfileBundle", "officialTerrainHeightTierLedger",
  "officialSummonDataBundle", "officialRespawnMorphDataBundle",
  "officialUnitCardSupplyDataBundle", "officialGameplayDataBundle",
  "officialCurrentProductGameplayDataBundle", "officialAttackProfileCatalogue",
  "officialAttackProfileCatalogueV2", "officialActionRouteCatalogue",
  "officialCardBuildPaymentDataBundle", "officialModelBaseGeometryDataBundle",
];
const consumers = new WeakSet();
const parts = new WeakSet();
const frozenJson = new WeakSet();
export function isFrozenJsonV1(value) {
  if (frozenJson.has(value)) return true;
  if (!immutableJson(value, new WeakSet())) return false;
  if (value && typeof value === "object") frozenJson.add(value);
  return true;
}
const normalizedBy = new WeakMap();

// Movement only changes top-level removal fields. Detach just the rows it
// will write, including a second removal on an already detached array.
export function prepareTerrainWriteV1(state, ids) {
  if (!ids?.length && !ids?.size) return;
  const terrain = state.board.terrain;
  const targets = new Set(ids);
  if (!terrain.some(row => targets.has(row.id) && Object.isFrozen(row))) return;
  state.board.terrain = terrain.map(row =>
    targets.has(row.id) && Object.isFrozen(row) ? { ...row } : row);
}

export function enableSharedStateV1(apply) { consumers.add(apply); }
export function supportsSharedStateV1(apply) { return consumers.has(apply); }
export function canReusePartV1(value) { return parts.has(value); }

// The digest and public snapshot retain their full JSON shape. Only index
// deeply frozen JSON trees. Neither a revision nor a shallow freeze is proof.
function immutableJson(value, path) {
  if (value === null || typeof value !== "object") return value === null
    || typeof value === "string" || typeof value === "boolean"
    || (Number.isFinite(value) && !Object.is(value, -0));
  if (parts.has(value)) return true;
  if (types.isProxy(value) || !Object.isFrozen(value) || path.has(value)) return false;
  const array = Array.isArray(value);
  if (Object.getPrototypeOf(value) !== (array ? Array.prototype : Object.prototype)) return false;
  const keys = Reflect.ownKeys(value);
  if (array && keys.length !== value.length + 1) return false;
  path.add(value);
  for (const key of keys) {
    if (array && key === "length") continue;
    if (typeof key !== "string" || key === "__proto__") return false;
    if (array && (!Number.isInteger(+key) || +key < 0 || +key >= value.length || String(+key) !== key)) return false;
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (!d.enumerable || !Object.hasOwn(d, "value") || !immutableJson(d.value, path)) return false;
  }
  path.delete(value);
  return true;
}

function remember(value) {
  if (value && typeof value === "object" && !parts.has(value)
      && immutableJson(value, new WeakSet())) parts.add(value);
}

export function indexFrozenStateV1(state) {
  if (state && !types.isProxy(state) && Object.isFrozen(state)) {
    for (const key of releaseFields) remember(state[key]);
    remember(state.board?.terrain);
    if (Array.isArray(state.log)) for (const entry of state.log) remember(entry);
  }
  return state;
}

function copyParts(state, copy, normalize) {
  if (!state || typeof state !== "object" || types.isProxy(state)
    || Object.getPrototypeOf(state) !== Object.prototype || "toJSON" in state) return copy(state);
  const shared = {};
  for (const key of releaseFields) {
    const field = Object.getOwnPropertyDescriptor(state, key);
    if (field?.enumerable && parts.has(field.value)) shared[key] = field.value;
  }
  const log = Object.getOwnPropertyDescriptor(state, "log")?.value;
  let prefix = 0;
  // A continuation may still append events to the tail. Never hide a
  // changed, reordered or unrecognized entry from normalization.
  if (Array.isArray(log) && !types.isProxy(log) && !("toJSON" in log)) {
    while (prefix < log.length - 1 && parts.has(log[prefix])
      && log[prefix].logicalSequence === prefix + 1) prefix++;
  }
  const board = Object.getOwnPropertyDescriptor(state, "board")?.value;
  const terrain = board && !types.isProxy(board)
    && Object.getOwnPropertyDescriptor(board, "terrain")?.value;
  const knownTerrain = parts.has(terrain);
  const shareTerrain = knownTerrain && (!normalize || normalizedBy.get(terrain) === copy);
  const keys = Object.keys(shared);
  if (!keys.length && !prefix && !knownTerrain) return copy(state);
  const changing = { ...state };
  for (const key of keys) changing[key] = null;
  // Preserve indices even for a normalizer that renumbers entries.
  if (prefix) changing.log = normalize
    ? Array(prefix).fill(null).concat(log.slice(prefix)) : log.slice(prefix);
  if (shareTerrain) changing.board = { ...board, terrain: null };
  const result = copy(changing);
  Object.assign(result, shared);
  if (prefix) result.log = log.slice(0, prefix).concat(normalize ? result.log.slice(prefix) : result.log);
  // The v0 terrain projection depends only on the terrain itself. Prove
  // stability once per input and normalizer before skipping it on later calls.
  if (normalize && knownTerrain && !shareTerrain && Array.isArray(terrain)
    && isDeepStrictEqual(result.board?.terrain, terrain)) {
    normalizedBy.set(terrain, copy);
    result.board.terrain = terrain;
  } else if (shareTerrain) result.board.terrain = terrain;
  return result;
}

export function copyRulesStateV1(state) {
  return copyParts(state, structuredClone, false);
}

// Dynamic fields still go through the legacy normalizer on every call.
export function normalizeRulesCopyV1(state, normalize) {
  return copyParts(state, normalize, true);
}
