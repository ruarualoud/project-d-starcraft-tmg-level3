import fs from 'node:fs/promises';
import {createOfficialSelectedRosterSpatialActionRuntimeV1,enumerateOfficialSeekBloodshedMovesV2} from '../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {deriveOfficialFinalPlacementSurfaceSupportV13} from '../../packages/rule-atoms/official-semantic-surface-support-v1.mjs';
import {createOfficialModelBaseFootprintV1} from '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const map=await read('build/wave4-web/slayer-v23-standard6-map-probe.json');
const {state:base}=await read('build/wave4-web/reaver/slayer-seek-nycHOn/ascending/authority.json');
const scenarios=[
  {id:'east-bottom',start:[52400,19967],target:[40800,19967],end:[44400,19967],accessPointId:'ramp-east:incline:base'},
  {id:'east-top',start:[45300,19967],target:[37500,19967],end:[40650,19967],accessPointId:'ramp-east:incline:top'},
];
for(const spec of scenarios){
  const state=structuredClone({...base,...map});
  state.activeSideKey='player1';state.phase='movement';
  state.phaseFirstActorByRound={'1:movement':{round:1,phase:'movement',chosenFirstActorSideKey:'player1'}};
  const actor=state.pieces.find(p=>p.id==='slayer'),target=state.pieces.find(p=>p.id==='friendly');
  state.pieces=[actor,target];
  function surface(piece,model,[xMilliInches,yMilliInches]){
    const point={xMilliInches,yMilliInches,rotationDegrees:model.baseRotationDegrees??0};
    const geo=createOfficialModelBaseFootprintV1({piece,model,dataBundle:state.officialModelBaseGeometryDataBundle,position:point});
    const {elevation,supportTerrainIds}=deriveOfficialFinalPlacementSurfaceSupportV13(state,geo);
    return {...point,elevation,supportTerrainIds};
  }
  function place(piece,model,xy){
    const pos=surface(piece,model,xy);
    Object.assign(model,{xInches:pos.xMilliInches/1000,yInches:pos.yMilliInches/1000,
      elevation:pos.elevation,supportTerrainIds:pos.supportTerrainIds,adjacentAccessPointIds:[]});
    return pos.elevation;
  }
  const start=place(actor,actor.models[0],spec.start);
  const goal=place(target,target.models[0],spec.target);
  for(const model of target.models.slice(1))Object.assign(model,{isOnField:false,isDestroyed:true});
  target.currentModels=1;
  const finish=surface(actor,actor.models[0],spec.end);
  try{
    const runtime=createOfficialSelectedRosterSpatialActionRuntimeV1(state);
    const menu=runtime.enumerate(state,{sideKey:'player1',includeDisabled:true});
    const domain=menu.parameterDomains.find(d=>d.actionType==='move'&&d.pieceId===actor.id);
    let normal;
    if(domain){
      try {
        normal=runtime.instantiate(state,domain,{leadingModelId:actor.models[0].id,path:[finish],placements:[],
          elevationTransitions:[{segmentIndex:0,accessPointId:spec.accessPointId}]}).action.spatialPlan.distanceTravelledInches;
      }catch(e){normal=e.message}
    }else normal='normal move not enumerated';
    const moves=enumerateOfficialSeekBloodshedMovesV2(state,actor,target);
    console.log(JSON.stringify({id:spec.id,start,goal,finalElevation:finish.elevation,normal,
      seek:moves.map(m=>({distance:m.distanceMilliInches,path:m.canonicalParameters.path.map(p=>[p.xMilliInches,p.yMilliInches,p.elevation]),transitions:m.canonicalParameters.elevationTransitions}))}));
  }catch(e){console.log(JSON.stringify({id:spec.id,start,goal,finalElevation:finish.elevation,error:e.message}));}
}
