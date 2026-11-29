import {createOfficialRelocationFamilyAdapterV1} from '../../packages/product-composition/official-relocation-family-adapter-v1.mjs';
import {createOfficialSpecialUnitPieceV1,createOfficialUnitLifecycleFamilyAdapterV1}
  from '../../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import {createOfficialCreepCardComponentAdapterV2} from '../../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';
import {instantiateOfficialSelectedRosterMeleeActionV1} from '../../packages/product-composition/official-selected-roster-melee-action-runtime-v1.mjs';
import {getOfficialModelBaseGeometryProfileV1} from '../../packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {createOfficialModelBaseFootprintV1,evaluateOfficialPhysicalFootprintRelationV1,
  createOfficialTerrainCellFootprintsV1,isOfficialPhysicalFootprintInsideBoardV1,
  isOfficialPhysicalFootprintWhollyWithinRangeV1,officialTerrainBlocksModelPlacementV1}
  from '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {OFFICIAL_REAVER_SUMMON_IDS} from '../../packages/source-data/official-reaver-summon-source-v1.mjs';
import {OFFICIAL_SEEK_BLOODSHED_ID} from '../../packages/product-composition/official-slayer-bloodshard-v1.mjs';
import {WAVE4_PVP_REAVER_DEFINITIONS} from './wave4-pvp-scoped-table-v1.mjs';
import {timingParameters} from './wave4-timing-room-v1.mjs';

const blinkId='unit:slayer__stalker_/blink-movement-phase@1';
const alive=piece=>piece?.isOnField&&!piece.isDestroyed;
const models=piece=>piece.models.filter(model=>model.isOnField!==false&&!model.isDestroyed);
const live=(state,id)=>state.pieces.find(piece=>piece.id===id&&alive(piece));
const milli=value=>Math.round(value*1000);
const coords=(x,y)=>({xMilliInches:Math.round(x),yMilliInches:Math.round(y),elevation:'ground',supportTerrainIds:[]});
const position=model=>coords(milli(model.xInches),milli(model.yInches));

export function wave4SourceDomain(domain){
  while(domain.sourceDomain)domain=domain.sourceDomain;
  return domain;
}
function footprint(state,piece,model,position){
  return createOfficialModelBaseFootprintV1({piece,model,position,dataBundle:state.officialModelBaseGeometryDataBundle});
}
function closest(state,actor,opponent){
  return models(actor).flatMap(model=>models(opponent).map(target=>({
    model,target,gap:evaluateOfficialPhysicalFootprintRelationV1({
      left:footprint(state,actor,model),right:footprint(state,opponent,target),
    }).minimumSeparationMilliInches,
  }))).sort((a,b)=>a.gap-b.gap);
}
function accepts(check,parameters){
  try{check(parameters);return true;}
  catch(error){
    if(!/^(RELOCATION_|BLOODSHARD_|UNIT_LIFECYCLE_|SUMMON_|SELECTED_MELEE_|MODEL_BASE_GEOMETRY_|SPECIAL_TERRAIN_|FORCE_WALL_|OFFICIAL_|PLACEMENT_|BATTLEFIELD_ASSET_|RESERVE_BEACON_)/u.test(error.message))throw error;
    return false;
  }
}

function bloodshardPlacement(state,domain){
  const raw=wave4SourceDomain(domain), actor=live(state,domain.pieceId), schema=raw.parameterSchema;
  if(!actor||!schema.bloodshardTargetUnitId?.enum.length)return null;
  const adapter=createOfficialRelocationFamilyAdapterV1(state.officialRelocationFamilySourceBundle);
  const payments=schema.paymentCardInstanceIds?.enum;
  const payment=payments&&[...payments].sort((a,b)=>a.length-b.length)[0];
  const minimum=(raw.constraints.minimumEnemyGapMilliInchesExclusive||0)+2;
  const range=raw.constraints.coherencyRangeMilliInches;
  for(const targetId of schema.bloodshardTargetUnitId.enum){
    const enemy=live(state,targetId);
    if(!enemy)continue;
    const targetBases=models(enemy).map(model=>footprint(state,enemy,model));
    const targetGap=base=>Math.min(...targetBases.map(right=>
      evaluateOfficialPhysicalFootprintRelationV1({left:base,right}).minimumSeparationMilliInches));
    const pairs=closest(state,actor,enemy);
    for(const {model,target,gap} of pairs.filter(pair=>pair.gap<=pairs[0].gap+1)){
      const from=position(model),to=position(target);
      const direction=Math.atan2(to.yMilliInches-from.yMilliInches,to.xMilliInches-from.xMilliInches);
      const follower=models(actor).find(row=>row.id!==model.id);
      const maxDistance=Math.min(raw.constraints.maxDistanceMilliInches,gap-minimum-2);
      for(const fraction of [1,0.75,0.5,0.25]){
        const distance=maxDistance*fraction;
        if(distance<=0)continue;
        const leading={modelId:model.id,rotationDegrees:model.baseRotationDegrees||0,
          ...coords(from.xMilliInches+distance*Math.cos(direction),from.yMilliInches+distance*Math.sin(direction))};
        const leadingBase=footprint(state,actor,model,leading);
        const closestGap=Math.max(minimum,targetGap(leadingBase)-range);
        const parametersFor=placements=>({leadingModelId:model.id,placements,bloodshardTargetUnitId:targetId,
          ...(payment?{paymentCardInstanceIds:payment}:{})});
        const check=params=>adapter.preview(state,{domain:raw,parameters:params});
        if(!follower){
          const parameters=parametersFor([leading]);
          if(accepts(check,parameters))return parameters;
          continue;
        }
        for(const enemyBase of targetBases.filter(base=>base.shape==='round')){
          const {xMilliInches:x,yMilliInches:y}=enemyBase.center;
          const facing=Math.atan2(leading.yMilliInches-y,leading.xMilliInches-x);
          const radius=enemyBase.radiusMilliInches+follower.baseWidthInches*500+closestGap;
          for(let index=0;index<72;index++){
            const angle=facing+(index%2?-1:1)*Math.ceil(index/2)*Math.PI/36;
            const trailing={modelId:follower.id,rotationDegrees:follower.baseRotationDegrees||0,
              ...coords(x+radius*Math.cos(angle),y+radius*Math.sin(angle))};
            const base=footprint(state,actor,follower,trailing);
            const separation=targetGap(base);
            if(separation<minimum||separation>closestGap+1
              ||evaluateOfficialPhysicalFootprintRelationV1({left:leadingBase,right:base}).overlappingInteriors
              ||!isOfficialPhysicalFootprintWhollyWithinRangeV1({source:leadingBase,target:base,rangeMilliInches:range})
              ||!isOfficialPhysicalFootprintInsideBoardV1({footprint:base,widthMilliInches:milli(state.board.widthInches),
                heightMilliInches:milli(state.board.heightInches)}))continue;
            const parameters=parametersFor([leading,trailing]);
            if(accepts(check,parameters))return parameters;
          }
        }
      }
    }
  }
  return null;
}

function summonPlacement(state,domain,opponent){
  const raw=wave4SourceDomain(domain), actor=live(state,domain.pieceId);
  const placement=raw.constraints.summonPlacement;
  if(!actor||!placement||!opponent)return null;
  const profile=getOfficialModelBaseGeometryProfileV1(state.officialModelBaseGeometryDataBundle,raw.constraints.createdUnitRecordKey);
  const {model,target}=closest(state,actor,opponent)[0];
  const origin=position(model), toward=position(target);
  const baseRadius=(milli(model.baseWidthInches)+profile.baseWidthMilliInches)/2;
  const heading=Math.atan2(toward.yMilliInches-origin.yMilliInches,toward.xMilliInches-origin.xMilliInches);
  const modelId=placement.modelIds[0];
  const adapter=createOfficialUnitLifecycleFamilyAdapterV1(state.officialUnitLifecycleFamilySourceBundle);
  for(let index=0;index<72;index++){
    const angle=heading+(index%2?1:-1)*Math.ceil(index/2)*Math.PI/36;
    for(const correction of [0,1,-1]){
      const radius=baseRadius+correction;
      const location={modelId,rotationDegrees:0,...coords(origin.xMilliInches+radius*Math.cos(angle),origin.yMilliInches+radius*Math.sin(angle))};
      const parameters={activeUnitId:actor.id,paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.enum[0],
        parentContactModelId:model.id,placementPlan:{leadingModelId:modelId,placements:[location]}};
      if(accepts(params=>adapter.preview(state,{domain:raw,parameters:params}),parameters))return parameters;
    }
  }
  return null;
}

export function wave4RoachlingPlacementIntent(state,domain){
  const raw=wave4SourceDomain(domain);
  const actor=live(state,domain.pieceId);
  const {createdPieceId,modelIds,parentContactModelIds}=raw.constraints.summonPlacement;
  if(!actor||modelIds.length!==3)return null;
  const child=createOfficialSpecialUnitPieceV1(state,actor.sideKey,raw.constraints.createdUnitRecordKey,createdPieceId);
  const childModels=modelIds.map(id=>child.models.find(model=>model.id===id));
  const widthMilliInches=milli(state.board.widthInches),heightMilliInches=milli(state.board.heightInches);
  const blockers=state.pieces.filter(alive).flatMap(piece=>models(piece).map(model=>footprint(state,piece,model)))
    .concat((state.board.terrain||[]).filter(terrain=>!terrain.isRemoved&&!terrain.isDestroyed
      &&officialTerrainBlocksModelPlacementV1(terrain)).flatMap(createOfficialTerrainCellFootprintsV1));
  const fits=base=>isOfficialPhysicalFootprintInsideBoardV1({footprint:base,widthMilliInches,heightMilliInches})
    &&!blockers.some(right=>evaluateOfficialPhysicalFootprintRelationV1({left:base,right}).overlappingInteriors);
  const cards=state.cardResources[actor.sideKey];
  const payments=raw.parameterSchema.paymentCardInstanceIds.enum;
  const paymentCardInstanceIds=payments.find(ids=>ids.every(id=>
    cards.find(card=>card.cardInstanceId===id)?.officialCardRecordKey!=='tactical_cards:cocoon'))??payments[0];
  const adapter=createOfficialUnitLifecycleFamilyAdapterV1(state.officialUnitLifecycleFamilySourceBundle);
  const check=parameters=>adapter.preview(state,{domain:raw,parameters});
  for(const model of models(actor).filter(row=>parentContactModelIds.includes(row.id))){
    const start=position(model);
    const heading=Math.atan2(state.board.heightInches*500-start.yMilliInches,state.board.widthInches*500-start.xMilliInches);
    const headings=[0,Math.PI/2,Math.PI,3*Math.PI/2].sort((a,b)=>Math.cos(b-heading)-Math.cos(a-heading));
    for(let index=0;index<24;index++)headings.push(heading+(index%2?1:-1)*Math.ceil(index/2)*Math.PI/12);
    const contact=(milli(model.baseWidthInches)+milli(childModels[0].baseWidthInches))/2;
    const spacing=milli(childModels[0].baseWidthInches)+24;
    const point=(modelId,origin,distance,angle)=>({modelId,rotationDegrees:0,
      xMilliInches:Math.round(origin.xMilliInches+distance*Math.cos(angle)),
      yMilliInches:Math.round(origin.yMilliInches+distance*Math.sin(angle))});
    for(const angle of headings){
      for(const correction of [0,1,-1]){
        const leading=point(modelIds[0],start,contact+correction,angle);
        if(!fits(footprint(state,child,childModels[0],leading)))continue;
        for(const [left,right] of [[60,-60],[90,-90],[0,75],[0,-75]]){
          const trailing=[left,right].map((offset,index)=>point(modelIds[index+1],leading,spacing,angle+offset*Math.PI/180));
          if(!trailing.every((position,index)=>fits(footprint(state,child,childModels[index+1],position))))continue;
          const parameters={activeUnitId:actor.id,paymentCardInstanceIds,parentContactModelId:model.id,
            placementPlan:{leadingModelId:leading.modelId,placements:[leading,...trailing]}};
          if(accepts(check,parameters))return parameters;
        }
      }
    }
  }
  return null;
}

function resolveScarabCharge(state,domain){
  const raw=wave4SourceDomain(domain),pending=state.pendingAction;
  const actor=live(state,domain.pieceId), target=live(state,pending.chargePlan.targets[0]?.unitId);
  const lead=actor&&models(actor).find(model=>model.id===pending.chargePlan.leadingModelId);
  if(!lead||!target)return null;
  const model=models(target).find(row=>row.id===pending.chargePlan.targets[0].modelId);
  if(!model)return null;
  const direction=Math.atan2(lead.yInches-model.yInches,lead.xInches-model.xInches);
  const radius=(milli(model.baseWidthInches)+milli(lead.baseWidthInches))/2;
  const test=params=>instantiateOfficialSelectedRosterMeleeActionV1(state,raw,params);
  for(const extra of [0,1,-1]){
    const point=coords(milli(model.xInches)+(radius+extra)*Math.cos(direction),milli(model.yInches)+(radius+extra)*Math.sin(direction));
    const parameters={outcome:'success',path:[point],placements:[]};
    if(accepts(test,parameters))return parameters;
  }
  const parameters={outcome:'failure',failureProof:{kind:raw.parameterSchema.failureProofKind||'distance_shortfall'}};
  return accepts(test,parameters)?parameters:null;
}

export function wave4ReaverMatchIntent(state,domains,opponent){
  const ids=WAVE4_PVP_REAVER_DEFINITIONS;
  const shuttle=domains.find(domain=>domain.definitionId===ids.shuttle);
  if(shuttle){
    const raw=wave4SourceDomain(shuttle);
    const reaver=state.pieces.find(piece=>piece.id===shuttle.pieceId);
    const adapter=createOfficialCreepCardComponentAdapterV2(state.officialBattlefieldAssetFamilySourceBundle);
    const check=parameters=>adapter.preview(state,{domain:raw,parameters});
    if(shuttle.actionType==='resolve_battlefield_asset_ability'){
      for(const x of [0.50,0.35,0.65,0.22,0.78]){
        for(const y of [0.50,0.29,0.71,0.16,0.84]){
          const parameters={activeUnitId:reaver.id,paymentCardInstanceIds:[],
            coordinate:{xMilliInches:milli(state.board.widthInches*x),yMilliInches:milli(state.board.heightInches*y)}};
          if(accepts(check,parameters))return {domain:shuttle,parameters};
        }
      }
    }else{
      const {x,y}=raw.constraints.markerCoordinate;
      const model=reaver.models[0];
      const radius=milli(model.baseWidthInches)/2;
      for(let index=0;index<24;index++){
        const angle=index*Math.PI/12;
        const placement={modelId:model.id,xMilliInches:Math.round(x*1000+radius*Math.cos(angle)),
          yMilliInches:Math.round(y*1000+radius*Math.sin(angle)),rotationDegrees:0};
        const parameters={placementPlan:{leadingModelId:model.id,placements:[placement]}};
        if(accepts(check,parameters))return {domain:shuttle,parameters};
      }
    }
  }
  const microfactory=domains.find(domain=>domain.definitionId===ids.microfactory);
  if(microfactory){
    const uses=(state.unitLifecycleUseHistory||[]).filter(row=>row.pieceId===microfactory.pieceId);
    if(uses.some(row=>row.definitionId===OFFICIAL_REAVER_SUMMON_IDS[0]&&row.round<state.round)
      &&!uses.some(row=>row.definitionId===ids.microfactory)){
      return {domain:microfactory,parameters:timingParameters(wave4SourceDomain(microfactory))};
    }
  }
  const triangulation=domains.find(domain=>domain.definitionId===ids.triangulation);
  if(triangulation&&opponent){
    const raw=wave4SourceDomain(triangulation);
    const child=live(state,raw.constraints.movingChildPieceId);
    if(!child)return null;
    const {model,target}=closest(state,child,opponent)[0];
    const heading=Math.atan2(target.yInches-model.yInches,target.xInches-model.xInches);
    const adapter=createOfficialRelocationFamilyAdapterV1(state.officialRelocationFamilySourceBundle);
    const check=parameters=>adapter.preview(state,{domain:raw,parameters});
    for(const distance of [raw.constraints.maxDistanceMilliInches-1,2500,1000]){
      for(const offset of [0,0.52,-0.52,1.05,-1.05,1.57,-1.57,Math.PI]){
        const angle=heading+offset;
        const end=coords(milli(model.xInches)+distance*Math.cos(angle),milli(model.yInches)+distance*Math.sin(angle));
        const parameters={leadingModelId:model.id,path:[end],placements:[{modelId:model.id,...end,rotationDegrees:0}],
          paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.enum[0]};
        if(accepts(check,parameters))return {domain:triangulation,parameters};
      }
    }
  }
  return null;
}

export function wave4AbilityIntent(state,domains,opponent,{preferBasicScarab=false}={}){
  const events=(state.log||[]).flatMap(row=>row.events||[]);
  const seen=type=>events.some(event=>event.type===type);
  const seek=domains.find(domain=>domain.definitionId===OFFICIAL_SEEK_BLOODSHED_ID);
  if(seek){
    const raw=wave4SourceDomain(seek);
    const loss=raw.constraints.friendlySupplyLosses[0];
    const move=loss.seekMoves?.[0];
    return {domain:seek,parameters:{targetUnitId:loss.unitId,paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.const,
      ...(move?{seekBloodshedMoveHash:move.spatialPlanHash}:{})}};
  }
  const blink=domains.find(domain=>domain.definitionId===blinkId);
  if(blink&&!seen('bloodshard_blink_target_marked')){
    const parameters=bloodshardPlacement(state,blink);
    if(parameters)return {domain:blink,parameters};
  }
  const attackMode=events.some(event=>event.type==='scarab_detonation_source_removed'
    &&event.definitionId.includes('/explosive-charge-'))?'proximity':'charge';
  const prefer=preferBasicScarab||attackMode==='proximity'?[0,1,2]:[1,2,0];
  const summon=prefer.map(index=>domains.find(domain=>domain.definitionId===OFFICIAL_REAVER_SUMMON_IDS[index])).find(Boolean);
  if(summon&&opponent&&closest(state,live(state,summon.pieceId),opponent)[0].gap<11000){
    const parameters=summonPlacement(state,summon,opponent);
    if(parameters)return {domain:summon,parameters};
  }
  const resolution=domains.find(domain=>domain.actionType==='resolve_charge'&&live(state,domain.pieceId)?.summonParentPieceId);
  if(resolution){
    const parameters=resolveScarabCharge(state,resolution);
    if(parameters)return {domain:resolution,parameters};
  }
  if(attackMode==='charge'&&opponent&&!events.some(event=>event.type==='scarab_detonation_source_removed'
    &&event.definitionId.includes('/explosive-charge-'))){
    const charge=domains.find(domain=>domain.actionType==='charge'&&live(state,domain.pieceId)?.summonParentPieceId);
    const actor=charge&&live(state,charge.pieceId);
    const pair=actor&&closest(state,actor,opponent)[0];
    if(pair&&pair.gap<5000){
      const parameters={leadingModelId:pair.model.id,targets:[{unitId:opponent.id,modelId:pair.target.id}]};
      const raw=wave4SourceDomain(charge);
      if(accepts(params=>instantiateOfficialSelectedRosterMeleeActionV1(state,raw,params),parameters))return {domain:charge,parameters};
    }
  }
  return null;
}
