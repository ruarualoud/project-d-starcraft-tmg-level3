import { OFFICIAL_HIGH_GROUND_FINAL_PLACEMENT_POLICY_V13 } from '../../packages/rule-atoms/official-high-ground-final-placement-policy-v13.mjs';
import fs from 'node:fs/promises';
import { createOfficialSelectedRosterSpatialActionRuntimeV1 as create,
  enumerateOfficialSeekBloodshedMovesV2 as seek } from '../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import { createOfficialTerrainPieceV1 as terrain } from '../../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 as agree } from '../../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
const authority = JSON.parse(await fs.readFile('build/wave4-web/creep-builder-v20-Or5rWb/rooms/product-wave4-pvp-c87168e6-f0ae-43e3-9290-4139e5626fe5/authority.json'));
const state = authority.state; state.officialSlayerDirectedActionsPolicy = 'official_slayer_directed_actions_v7'; state.officialHighGroundFinalPlacementPolicy = OFFICIAL_HIGH_GROUND_FINAL_PLACEMENT_POLICY_V13;
const rect = (a,b,c,d) => ({shape:'axis_aligned_rectangle',minXMilliInches:a,maxXMilliInches:b,minYMilliInches:c,maxYMilliInches:d});
const platform = terrain({id:'seek-platform',size:3,terrainKind:'ordinary',footprint:rect(13000,28000,8000,16000),standableHorizontalSurface:true});
state.board.terrain = [{ ...platform, elevationSurface:true }];
state.board.specialTerrainAgreement = agree({terrainEntries:[{terrainId:platform.id,terrainKind:'ordinary',
  adjacentElevationPairs:[['ground','high']],accessPoints:[{accessPointId:'seek-platform-access',
    footprint:rect(13000,14000,11000,13000),connects:['ground','high']}]}]});
Object.assign(state,{round:1,phase:'movement',stage:'activation_phases',gameOver:false,terminal:false,
  activeSideKey:'player1',firstPlayerSideKey:'player1',
  phaseFirstActorByRound:{'1:movement':{round:1,phase:'movement',chosenFirstActorSideKey:'player1'}}});
const actor = state.pieces.find(p=>p.officialUnitRecordKey==='army_units:slayer__stalker_');
Object.assign(actor,{deploymentStatus:'deployed',isOnField:true,isInReserves:false,isDestroyed:false,currentModels:1,
  destroyedModelIds:actor.models.slice(1).map(m=>m.id),activatedPhases:{movement:false,assault:false,combat:false}});
actor.models.forEach((m,i)=>Object.assign(m,{isOnField:i===0,isDestroyed:i>0,elevation:'ground',supportTerrainIds:[],xInches:10,yInches:12}));
const lead = actor.models[0];
actor.leadingModelId = lead.id;
const target = state.pieces.find(piece=>piece.sideKey===actor.sideKey&&piece.id!==actor.id);
Object.assign(target,{deploymentStatus:'deployed',isOnField:true,isInReserves:false,isDestroyed:false,
  leadingModelId:target.models[0].id,currentModels:1,destroyedModelIds:target.models.slice(1).map(model=>model.id)});
target.models.forEach((m,i)=>Object.assign(m,{isOnField:i===0,isDestroyed:i>0,elevation:'high',
  supportTerrainIds:[platform.id],xInches:24,yInches:12}));
state.pieces = [actor,target];
const runtime = create(state);
const menu = runtime.enumerate(state,{sideKey:'player1',includeDisabled:true});
const domain = menu.parameterDomains.find(d=>d.actionType==='move'&&d.pieceId===actor.id);
if (!domain) throw Error(JSON.stringify(menu.candidates.map(r=>[r.pieceId,r.actionType,r.disabledReason,r.reason])));
const params = {leadingModelId:lead.id,path:[{xMilliInches:18000,yMilliInches:12000,elevation:'high',supportTerrainIds:[platform.id]}],
  placements:[],elevationTransitions:[{segmentIndex:0,accessPointId:'seek-platform-access'}]};
const move = runtime.instantiate(state,domain,params);
const p = move.action.spatialPlan;
console.log(JSON.stringify({model:lead.id,baseWidth:lead.baseWidthInches,size:actor.sizeCharacteristic,
  speed:domain.constraints.maxDistanceMilliInches,distance:p.distanceTravelledInches,elevation:p.finalModelPositions[0].elevation,
  support:p.finalModelPositions[0].supportTerrainIds,transitions:p.canonicalParameters.elevationTransitions,
  seekCrossElevationOptions:seek(state,actor,target).map(entry=>entry.canonicalParameters)}));
