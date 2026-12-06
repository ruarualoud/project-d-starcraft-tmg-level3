import {createStarcraftTmgOrdinaryMovementRouterV1} from '../../packages/online-agent-session/legal-formation-search-v1.mjs';

// These samples use the moving player's unit and its native public movement domain.
// Geometry, path length, terrain, coherency and casualty rules stay in the native query.
const directions = [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];

function translate(point, dx, dy) {
  return {...point, xMilliInches: Math.round(point.xMilliInches + dx),
    yMilliInches: Math.round(point.yMilliInches + dy)};
}

export function sampleOrdinaryMovement(domain, state, offer, rejection) {
  const {modelProfiles, maxDistanceMilliInches: maximum, flyingPointToPoint} = domain.constraints;
  const actor = state.pieces.find(unit => unit.id === domain.pieceId && unit.sideKey === domain.sideKey);
  const models = modelProfiles.map(profile => {
    const model = actor.models.find(m => m.id === profile.modelId);
    return {id: model.id, pose: {...profile.startPoint, elevation: profile.startElevation,
      supportTerrainIds: profile.supportTerrainIds ?? [], rotationDegrees: model.baseRotationDegrees ?? 0}};
  });
  const leader = models.find(model => model.id === actor.leadingModelId) ?? models[0];
  const seen = new Set();
  const sampled = [];
  const blockedPaths = [];
  function propose(parameters, family) {
    const key = JSON.stringify(parameters);
    if (seen.has(key)) return false;
    seen.add(key);
    if (!offer(parameters)) {
      if (!flyingPointToPoint && parameters.path.length===1 && parameters.leadingModelId===leader.id
        && parameters.path[0].elevation==='ground' && leader.pose.elevation==='ground'
        && ['SELECTED_SPATIAL_TERRAIN_PATH_BLOCKED','SELECTED_SPATIAL_PATH_MODEL_COLLISION'].includes(rejection()))
        blockedPaths.push(parameters);
      return false;
    }
    sampled.push(family);
    return true;
  }
  function straight(from, distance, direction) {
    const [x,y] = direction;
    const scale = distance / Math.hypot(x,y);
    const dx = Math.round(x*scale), dy = Math.round(y*scale);
    return {leadingModelId: from.id, path: [translate(from.pose,dx,dy)],
      placements: models.filter(m => m.id !== from.id).map(m => ({modelId:m.id,...translate(m.pose,dx,dy)}))};
  }
  function sampleDistance(from, distance, heading, family, limit) {
    let first, count = 0;
    for (let i=0; i<directions.length; i++) {
      const p = straight(from,distance,directions[(i+heading)%directions.length]);
      if (!propose(p,family)) continue;
      first ??= p;
      if (++count === limit) break;
    }
    return first;
  }
  // Test different travel budgets independently; a valid short move cannot hide a full-speed move.
  const near = sampleDistance(leader, Math.max(1,Math.round(maximum/4)), 0, 'quarter', 2);
  const half = sampleDistance(leader, Math.max(1,Math.round(maximum/2)), 4, 'half', 2);
  const far = sampleDistance(leader, maximum, 2, 'full', 2);
  let basis = near ?? half ?? far;
  if (blockedPaths.length) {
    const profile=modelProfiles.find(p=>p.modelId===leader.id);
    const router=createStarcraftTmgOrdinaryMovementRouterV1({state,pieceId:actor.id,profile,rotationDegrees:leader.pose.rotationDegrees});
    for(const direct of blockedPaths.slice(0,3)) {
      const route=router.routeTo({endpoint:direct.path[0],maxDistanceMilliInches:maximum});
      if(route.status!=='candidate_found' || route.path.length<2)continue;
      const routed={...direct,path:route.path};
      if(propose(routed,'obstacle_detour')){basis??=routed;break;}
    }
  }
  if (!basis) {
    for(const model of models)if(model.id!==leader.id)sampleAlternateLeader(model);
    return sampled;
  }
  const end = basis.path.at(-1);
  if (!flyingPointToPoint && basis.path.length===1) {
    const dx = end.xMilliInches-leader.pose.xMilliInches, dy = end.yMilliInches-leader.pose.yMilliInches;
    for (const bend of [0.35,-0.35,0.15,-0.15]) {
      const waypoint = translate(leader.pose, dx/2-dy*bend, dy/2+dx*bend);
      if (propose({...basis,path:[waypoint,end]},'different_path_same_end')) break;
    }
  }
  // Change exactly one follower at a time, keeping the same signed-shape leader path
  // and all other model poses. A stationary follower is a placement when Native permits it.
  for (const [index, row] of basis.placements.entries()) {
    const model = models.find(m => m.id === row.modelId);
    const alternatives = [{modelId:model.id,...model.pose}];
    for (const shift of [1000, 350]) {
      for (const [x,y] of directions.slice(0,4)) alternatives.push(translate(row,x*shift,y*shift));
    }
    if (modelProfiles.find(p => p.modelId===row.modelId).baseShape !== 'round')
      alternatives.push({...row,rotationDegrees:(row.rotationDegrees+90)%360});
    for (const changed of alternatives) {
      const placements = basis.placements.map((other,j) => j===index ? changed : other);
      if (propose({...basis,placements},'independent_follower')) break;
    }
  }
  if(basis.placements.length>1) {
    for(const sign of [1,-1]) {
      const placements=basis.placements.map(row=>({...row,
        xMilliInches:end.xMilliInches-sign*(row.yMilliInches-end.yMilliInches),
        yMilliInches:end.yMilliInches+sign*(row.xMilliInches-end.xMilliInches)}));
      if(propose({...basis,placements},'reformed_squad'))break;
    }
  }
  for(const model of models)if(model.id!==leader.id)sampleAlternateLeader(model,basis);
  return sampled;

  function sampleAlternateLeader(other,formation) {
    // An outside model may lead from the centre of an already legal final formation.
    // Its own path starts at its own base. Native checks the exchanged endpoints and footprints.
    if(formation) {
      const exchanged=formation.placements.map(row=>row.modelId===other.id?{...row,modelId:leader.id}:row);
      if(propose({leadingModelId:other.id,path:[formation.path.at(-1)],placements:exchanged},'alternate_leader'))return;
    }
    if(sampleDistance(other,Math.max(1,Math.round(maximum/3)),0,'alternate_leader',1))return;
    // A different leader can advance while its followers keep their original positions.
    for(const travel of [Math.round(maximum/4),Math.max(1,Math.round(maximum/12))]) {
      for(const direction of directions) {
        const p=straight(other,travel,direction);
        p.placements=models.filter(m=>m.id!==other.id).map(m=>({modelId:m.id,...m.pose}));
        if(propose(p,'alternate_leader'))return;
      }
    }
  }
}
