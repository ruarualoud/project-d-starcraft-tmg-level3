import {createOfficialModelBaseFootprintV1,doOfficialPhysicalFootprintsOverlapV1} from '../rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {createOfficialModelDisplacementSceneV1,inspectOfficialTokenDisplacementCoordinateV1,
  resolveOfficialTokenDisplacementCoordinateV1,solveOfficialTokenDisplacementGeometryV1} from '../rule-atoms/official-token-displacement-geometry-v1.mjs';

const record='army_units:point_defense_drone';
const definition='unit:point_defense_drone/gliding-any-phase@1';

function source(state){
  return state.officialPvpDroneGliding && state.officialRelocationFamilySourceBundle?.routes.find(route=>
    route.recordKey===record && route.definitionId===definition && route.effectKind==='displacement_permission');
}
function drones(state){
  return state.pieces.filter(piece=>piece.officialUnitRecordKey===record && piece.isOnField && !piece.isDestroyed
    && piece.models.length===1 && !piece.models[0].isDestroyed && piece.models[0].isOnField!==false);
}
export function officialGlidingModelIdsV1(state){
  return source(state)?drones(state).map(piece=>piece.models[0].id):[];
}
export function applyOfficialGlidingPlacementsV1(state,placements){
  for(const {pieceId,modelId,coordinate} of placements){
    const piece=state.pieces.find(row=>row.id===pieceId),model=piece.models.find(row=>row.id===modelId);
    const location={xInches:coordinate.xMilliInches/1000,yInches:coordinate.yMilliInches/1000};
    Object.assign(model,location);Object.assign(piece,location);
  }
}
export function prepareOfficialGlidingPlacementsV1(state,actor,leadingModel,positions,choices=[]){
  const route=source(state);
  if(!Array.isArray(choices)||choices.some(c=>!c || typeof c.modelId!=='string'
    || Object.keys(c).sort().join(',')!=='coordinate,modelId' || !c.coordinate
    || Object.keys(c.coordinate).sort().join(',')!=='xMilliInches,yMilliInches'
    || !Number.isSafeInteger(c.coordinate.xMilliInches) || !Number.isSafeInteger(c.coordinate.yMilliInches))
    ||new Set(choices.map(c=>c.modelId)).size!==choices.length)throw Error('GLIDING_INVALID_CHOICES');
  const available=route?drones(state):[];
  if(!available.length&&!choices.length)return {state,placements:[]};
  const geometry={leadingModelId:leadingModel.id,finalModelPositions:positions};
  const dataBundle=state.officialModelBaseGeometryDataBundle;
  const leading=createOfficialModelBaseFootprintV1({piece:actor,model:leadingModel,
    position:positions.find(row=>row.modelId===leadingModel.id),dataBundle});
  let projected=state;
  const placements=[];
  for(const drone of available){
    if(drone.id===actor.id)continue;
    const model=drone.models[0],base=createOfficialModelBaseFootprintV1({piece:drone,model,dataBundle});
    if(!doOfficialPhysicalFootprintsOverlapV1(leading,base))continue;
    const scene=createOfficialModelDisplacementSceneV1({state:projected,pieceId:actor.id,movementGeometry:geometry,
      drone,model,policyHash:route.routeHash});
    const choice=choices.find(row=>row.modelId===model.id);
    let witness=choice && inspectOfficialTokenDisplacementCoordinateV1({scene,coordinate:choice.coordinate});
    if(!witness?.baseContact||!witness.legal){
      const solution=solveOfficialTokenDisplacementGeometryV1({scene});
      const coordinate=choice?.coordinate ?? solution.bestWitness?.coordinate;
      if(!coordinate || !resolveOfficialTokenDisplacementCoordinateV1({scene,coordinate,solution}).displacementConditionSatisfied)
        throw Error('GLIDING_CONTACT_OR_CLOSEST_PLACEMENT_REQUIRED');
      witness={coordinate};
    }
    const placement={pieceId:drone.id,modelId:model.id,coordinate:witness.coordinate};
    if(projected===state)projected=structuredClone(state);
    applyOfficialGlidingPlacementsV1(projected,[placement]);placements.push(placement);
  }
  if(choices.some(c=>!placements.some(p=>p.modelId===c.modelId)))throw Error('GLIDING_LEADING_OVERLAP_REQUIRED');
  return {state:projected,placements};
}
