// Classify only a conclusive current Native point rejection. This lives in
// the read-only query adapter; the frozen ability executor is unchanged.
export const DARK_SWARM_MODEL_OVERLAP = 'DARK_SWARM_TOKEN_OVERLAPS_MODEL';

export function isDarkSwarmPointDomain(domain) {
  return domain?.actionType === 'set_dark_swarm'
    && domain.parameterKind === 'official_dark_swarm_coordinate_v1'
    && domain.parameterSchema?.coordinate?.coordinateUnit === 'milli-inch';
}

export function exactNativeShadePointRejectionV1(domain,error){
  let native=domain;while(native?.sourceDomain&&native.sourceDomain!==native)native=native.sourceDomain;
  if (isDarkSwarmPointDomain(native) && error?.name === 'Error'
    && error.message === DARK_SWARM_MODEL_OVERLAP) return DARK_SWARM_MODEL_OVERLAP;
  if(native?.actionType!=='set_psionic_transfer_shade'
    ||native.parameterKind!=='official_psionic_transfer_token_placement_v1'
    ||error?.name!=='Error'||!/^BATTLEFIELD_ASSET_TOKEN_OVERLAPS_MODEL:[A-Za-z0-9._:/-]{1,240}$/.test(String(error.message||'')))return null;
  return 'BATTLEFIELD_ASSET_TOKEN_OVERLAPS_MODEL';
}
