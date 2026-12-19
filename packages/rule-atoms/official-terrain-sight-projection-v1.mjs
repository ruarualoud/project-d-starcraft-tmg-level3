import { canReusePartV1 } from '../authoritative-engine/rules-state-parts-v1.mjs';
import { hashStarcraftTmgContract } from '../authoritative-engine/referee-crypto-v1.mjs';
const clone = value => structuredClone(value);

const sightMaps = new WeakMap();
function freezeProjection(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeProjection(child);
    Object.freeze(value);
  }
  return value;
}

// Only the read-only LOS path opts in. The default projection remains an
// independent mutable value. A removed or altered tile changes array identity.
export function projectOfficialTerrainForSightV1(state, unsupportedKindCode, readOnly = false) {
  const grassTerrainIds = [];
  // 2.47 first bound physical cell placement in Bombard rooms. Those saved
  // openings predate the release-wide projection flag introduced in 2.48.
  const compoundSight = state.officialReleaseRangedSightProjection === 'signed_compound_ramp_v1'
    || (typeof state.officialReleaseBombardPhysicalPlacement === 'string'
      && state.officialReleaseBombardPhysicalPlacement === state.officialBombardSourceBundle?.bundleHash);
  const tiles = state.board?.terrain || [];
  const cacheable = readOnly && canReusePartV1(tiles);
  const previous = cacheable && sightMaps.get(tiles);
  if (previous && previous.compoundSight === compoundSight) return previous.projection;
  const terrain = tiles.map((terrain) => {
    if (terrain.isRemoved === true || terrain.terrainKind === "ordinary") {
      return clone(terrain);
    }
    if (compoundSight && terrain.terrainKind === "ramp" && terrain.footprintCells) {
      // The elevation and sight readers verify the original setup and terrain
      // hashes. Support relations keep referring to this single logical ramp.
      return { ...clone(terrain), rangedSightProjection: "signed_compound_ramp_v1" };
    }
    // Movement restrictions do not change the agreed size, height or sight openings.
    if (!["grass", "impassable", "ramp"].includes(terrain.terrainKind)) {
      throw Error(unsupportedKindCode + ":" + String(terrain.id ?? ""));
    }
    if (terrain.terrainKind === "grass") grassTerrainIds.push(terrain.id);
    const body = {
      schema: terrain.schema, id: terrain.id, terrainKind: "ordinary",
      size: terrain.size, footprint: clone(terrain.footprint),
      standableHorizontalSurface: terrain.standableHorizontalSurface === true,
      setupAgreement: clone(terrain.setupAgreement),
      rulesTruth: "official_core_terrain_setup_agreement", trainingTruth: false,
    };
    return { ...body, terrainHash: hashStarcraftTmgContract(body),
      terrainId: terrain.id, elevation: terrain.elevation,
      heightTier: terrain.heightTier, elevationSurface: terrain.elevationSurface,
      impassable: terrain.impassable === true, openings: clone(terrain.openings || []),
      accessPoints: clone(terrain.accessPoints || []), isRemoved: false };
  });
  const projection = { terrain, grassTerrainIds:grassTerrainIds.sort() };
  if (cacheable) sightMaps.set(tiles, { compoundSight, projection: freezeProjection(projection) });
  return projection;
}
