import {WRATH} from '../../packages/source-data/official-alarak-source-v1.mjs';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {MOVEMENT_CANDIDATES} from '../../packages/ppo/movement-relations-v1.mjs';
import {generateStarcraftTmgRoachlingSummonParametersV1,searchStarcraftTmgLegalFormationOptionsV1} from '../../packages/online-agent-session/legal-formation-search-v1.mjs';
import {projectStarcraftTmgStateForViewerV3} from '../../packages/room-runtime/in-memory-room-v1.mjs';
import {checkOfficialSelectedRosterDeployLeaderPathV1, OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID}
  from '../../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {isOfficialSpatialRejectionCodeV1} from '../../packages/rule-atoms/official-spatial-proposal-error-v1.mjs';
import {createOfficialModelBaseFootprintV1,isOfficialPhysicalFootprintWhollyWithinRangeV1,isOfficialPhysicalFootprintInsideBoardV1}
  from '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import {getOfficialModelBaseGeometryProfileV1} from '../../packages/source-data/official-model-base-geometry-data-bundle-v1.mjs';
import {OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID} from '../../packages/source-data/official-summon-data-bundle-v1.mjs';
import { wave3EntryPlacement } from './wave3-two-scale-entries.mjs';
import {crowdedMorphPlacements} from './starcraft-ppo-morph-contact.mjs';
import {roundSquadChargeContacts} from './starcraft-ppo-charge-contact.mjs';

export const SPATIAL_CANDIDATES = 'v31_native_spatial_candidates_v4';
export const CARD_AWARE_SPATIAL_CANDIDATES = 'v31_native_spatial_candidates_v5';
export {MOVEMENT_CANDIDATES} from '../../packages/ppo/movement-relations-v1.mjs';
export const usesCardAwareCandidates = version => [CARD_AWARE_SPATIAL_CANDIDATES,MOVEMENT_CANDIDATES].includes(version);
export const usesSpatialCandidates = version => version===SPATIAL_CANDIDATES || usesCardAwareCandidates(version);
const fractions = [0.3, 0.7, 0.5, 0.15, 0.85, 0.1, 0.9, 0.4, 0.6];

// Translating an entry formation or choosing a different cardinal edge preserves
// all center distances. For round bases the native wholly-within test is rotation invariant.
function rigidEntryOutsideCoherency(domain,state,piece,byId,leaderId,offsets) {
  const constraints=domain.constraints;
  if(constraints.coherencyConstraintMode!=='each_remaining_model_base_wholly_within_leading_model_range'
    || !Number.isSafeInteger(constraints.coherencyRangeMilliInches) || byId.get(leaderId)?.baseShape!=='round')return false;
  const footprint=(id,x,y)=>createOfficialModelBaseFootprintV1({piece,model:byId.get(id),
    dataBundle:state.officialModelBaseGeometryDataBundle,
    position:{xMilliInches:x,yMilliInches:y,rotationDegrees:0}});
  const source=footprint(leaderId,0,0);
  return offsets.some(({modelId,forward,across})=>byId.get(modelId)?.baseShape==='round'
    && !isOfficialPhysicalFootprintWhollyWithinRangeV1({source,target:footprint(modelId,forward,across),
      rangeMilliInches:constraints.coherencyRangeMilliInches}));
}

function *edgePlacements(domain, state, version) {
  const relocation = domain.actionType === 'resolve_relocation_ability';
  const piece = state.pieces.find(unit => unit.id === domain.pieceId && unit.sideKey === domain.sideKey);
  assert.ok(piece, 'PPO_SPATIAL_ACTING_UNIT_REQUIRED');
  const byId = new Map(piece.models.map(model => [model.id, model]));
  const profiles = relocation ? domain.parameterSchema.placements.exactModelIds.map(modelId => {
    const model = byId.get(modelId);
    return {modelId, baseWidthMilliInches: Math.round(model.baseWidthInches * 1000),
      baseDepthMilliInches: Math.round(model.baseDepthInches * 1000)};
  }) : domain.constraints.modelProfiles;
  const geometry = {constraints: {modelProfiles: profiles.slice(0,1),
    battlefieldWidthMilliInches: Math.round(state.board.widthInches * 1000),
    battlefieldHeightMilliInches: Math.round(state.board.heightInches * 1000)}};
  const segments = relocation
    ? state.officialDeploymentGeometryBinding.entryEdgesByPlayer[piece.sideKey].segments
        .filter(edge => domain.parameterSchema.entrySegmentId.enum.includes(edge.segmentId))
    : domain.constraints.entrySegments;
  const spacing = Math.ceil(Math.max(...profiles.flatMap(m=>[m.baseWidthMilliInches,m.baseDepthMilliInches]))) + 150;
  const offsets=profiles.slice(1).map((model,i)=>({modelId:model.modelId,
    forward:spacing*Math.floor((i+1)/3),across:spacing*[0,1,-1][(i+1)%3]}));
  if(version===MOVEMENT_CANDIDATES && domain.actionType==='deploy' && profiles.length>=10
    && state.officialModelBaseGeometryDataBundle
    && rigidEntryOutsideCoherency(domain,state,piece,byId,profiles[0].modelId,offsets))return;
  for (const desiredDepth of [2200, 3600, 1400, 5200]) {
    for (const fraction of fractions) {
      for (const edge of segments) {
        if (!['top','bottom','left','right'].includes(edge.side) || edge.kind === 'unit_base_perimeter') continue;
        const placement = wave3EntryPlacement(geometry, edge, fraction);
        // Depth moves the leader and every follower by the same signed offset.
        const origin = placement.path[0];
        const inward = {left:[1,0],right:[-1,0],bottom:[0,1],top:[0,-1]}[edge.side];
        const half = Math.ceil((inward[0] ? profiles[0].baseWidthMilliInches : profiles[0].baseDepthMilliInches) / 2);
        const depth = relocation ? desiredDepth : Math.min(desiredDepth,domain.constraints.maxDistanceMilliInches-half);
        if(depth < half) continue;
        const shift = depth - 3000;
        const translate = point => ({...point, xMilliInches:point.xMilliInches + inward[0]*shift,
          yMilliInches:point.yMilliInches + inward[1]*shift});
        const path = placement.path.map(translate);
        const destination=path.at(-1);
        // Two files beside the leader, then successive rows extending onto the board.
        const placements=offsets.map(({modelId,forward,across})=>({...destination,modelId,
          xMilliInches:destination.xMilliInches+inward[0]*forward-inward[1]*across,
          yMilliInches:destination.yMilliInches+inward[1]*forward+inward[0]*across}));
        if (!relocation) {
          yield {...placement, path, placements};
          continue;
        }
        const options = domain.parameterSchema.paymentCardInstanceIds?.enum ?? [null];
        for (const payment of options) {
          yield {leadingModelId:placement.leadingModelId, entrySegmentId:edge.segmentId,
            placements:[{modelId:placement.leadingModelId,...translate(origin)},...placements],
            ...(payment ? {paymentCardInstanceIds:payment} : {})};
        }
      }
    }
  }
}

function *translations(domain, state) {
  const movingId=domain.constraints?.movingChildPieceId??domain.pieceId;
  const piece = state.pieces.find(unit => unit.id === movingId && unit.sideKey === domain.sideKey);
  const models = piece.models.filter(model => model.isOnField !== false && !model.isDestroyed);
  const leader = models.find(model => model.id === piece.leadingModelId) ?? models[0];
  if (!leader) return;
  const distances = [...new Set([Math.min(domain.constraints.maxDistanceMilliInches ?? 3000, 3000),1000,500])];
  for (const distance of distances) {
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const point = model => ({xMilliInches:Math.round(model.xInches*1000) + dx*distance,
        yMilliInches:Math.round(model.yInches*1000) + dy*distance, rotationDegrees:model.baseRotationDegrees ?? 0,
        elevation:model.elevation === 'ground_level' ? 'ground' : model.elevation ?? 'ground',
        supportTerrainIds:model.supportTerrainIds ?? []});
      yield {leadingModelId:leader.id, path:[point(leader)],
        placements:models.filter(model => model.id !== leader.id).map(model => ({modelId:model.id,...point(model)}))};
    }
  }
}

function *relocationTranslations(domain,state) {
  const schema=domain.parameterSchema;
  const payments=schema.paymentCardInstanceIds?.enum??[null];
  for(const shift of translations(domain,state)) {
    const placements=[{modelId:shift.leadingModelId,...shift.path.at(-1)},...shift.placements];
    for(const payment of payments)yield {leadingModelId:shift.leadingModelId,placements,
      ...(domain.effectKind==='extra_move'?{path:shift.path}:{}),
      ...(payment?{paymentCardInstanceIds:payment}:{})};
  }
}

// Each returned model must touch a model that was already alive before the ability.
// Only the acting seat's visible bases guide proposals. The native action query
// checks terrain, contact, the current supply bracket and the permitted return count.
function *spawnLarvaPlacements(domain, visible) {
  const {parameterSchema:schema}=domain;
  const fields=schema.placementPlan.properties;
  const modelFields=fields.placements.items.properties;
  const own=visible.pieces.find(p=>p.id===domain.pieceId && p.sideKey===domain.sideKey);
  const returned=own.models.filter(m=>m.isDestroyed && !m.isOnField && m.baseShape==='round'
    && modelFields.modelId.enum.includes(m.id) && fields.leadingModelId.enum.includes(m.id));
  const anchors=own.models.filter(m=>!m.isDestroyed && m.isOnField && m.baseShape==='round'
    && modelFields.contactModelId.enum.includes(m.id));
  if(!returned.length || !anchors.length)return;
  const bases=visible.pieces.filter(p=>p.isOnField && !p.isDestroyed).flatMap(p=>
    (p.models??[]).filter(m=>m.isOnField && !m.isDestroyed && m.baseShape==='round'));
  const {widthInches,heightInches}=visible.board;
  function spots(model) {
    const positions=[],seen=new Set(),radius=model.baseWidthInches/2;
    for(const turn of [0,8,4,12,2,10,6,14,1,9,5,13,3,11,7,15]){
      const angle=turn*Math.PI/8;
      for(const anchor of anchors){
        const span=radius+anchor.baseWidthInches/2;
        const xMilliInches=Math.round(1000*(anchor.xInches+span*Math.cos(angle)));
        const yMilliInches=Math.round(1000*(anchor.yInches+span*Math.sin(angle)));
        const x=xMilliInches/1000,y=yMilliInches/1000;
        if(x-radius<0 || y-radius<0 || x+radius>widthInches || y+radius>heightInches)continue;
        if(bases.some(m=>m.id!==anchor.id && Math.hypot(x-m.xInches,y-m.yInches)<radius+m.baseWidthInches/2-0.0005))continue;
        const key=xMilliInches+','+yMilliInches;
        if(seen.has(key))continue;
        seen.add(key);positions.push({modelId:model.id,contactModelId:anchor.id,xMilliInches,yMilliInches,rotationDegrees:0});
      }
    }
    return positions;
  }
  const positions=returned.map(spots);
  const payment=schema.paymentCardInstanceIds.enum;
  const proposal=(model,placements,paid)=>({activeUnitId:own.id,paymentCardInstanceIds:paid,
    placementPlan:{leadingModelId:model.id,placements}});
  const maxPositions=Math.max(...positions.map(list=>list.length));
  for(let i=0;i<maxPositions;i++)for(const [index,model] of returned.entries()){
    const first=positions[index][i];
    if(!first)continue;
    for(const paid of payment) {
      yield proposal(model,[first],paid);
      if(returned.length<2 || fields.placements.maxItems<2)continue;
      const next=(index+1)%returned.length;
      const separation=500*(model.baseWidthInches+returned[next].baseWidthInches);
      const other=positions[next].find(point=>Math.hypot(point.xMilliInches-first.xMilliInches,point.yMilliInches-first.yMilliInches)>=separation);
      if(other)yield proposal(model,[first,other],paid);
    }
  }
  if(fields.placements.minItems===0)for(const paid of payment)yield proposal(returned[0],[],paid);
}

function *phasePrismPlacements(domain,state) {
  const schema=domain.parameterSchema;
  const actor=state.pieces.find(p=>p.id===domain.pieceId && p.sideKey===domain.sideKey && p.isInReserves);
  const models=actor?.models.filter(m=>!m.isDestroyed)??[];
  if(models.length!==1)return;
  const arriving=models[0];
  for(const targetUnitId of schema.targetUnitId?.enum??[]) {
    const target=state.pieces.find(p=>p.id===targetUnitId && p.sideKey===domain.sideKey && p.isOnField);
    for(const anchor of target?.models??[]) {
      if(anchor.isDestroyed || anchor.isOnField===false || !schema.targetContactModelId.enum.includes(anchor.id))continue;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const spanX=Math.round((anchor.baseWidthInches+arriving.baseWidthInches)*500);
        const spanY=Math.round((anchor.baseDepthInches+arriving.baseDepthInches)*500);
        const point={modelId:arriving.id,xMilliInches:Math.round(anchor.xInches*1000)+dx*spanX,
          yMilliInches:Math.round(anchor.yInches*1000)+dy*spanY,rotationDegrees:0};
        for(const paymentCardInstanceIds of schema.paymentCardInstanceIds.enum)
          yield {activeUnitId:actor.id,targetUnitId,targetContactModelId:anchor.id,paymentCardInstanceIds,
            placementPlan:{leadingModelId:arriving.id,placements:[point]}};
      }
    }
  }
}

// Both currently released abilities place a round base against a chosen living
// parent. Only the public table and the acting unit guide these proposals.
function *lifecycleContactPlacements(domain,state) {
  const summon=domain.effectKind==='summon_unit';
  const schema=domain.parameterSchema;
  const actor=state.pieces.find(p=>p.id===domain.pieceId && p.sideKey===domain.sideKey);
  const parentIds=(summon?schema.parentContactModelId:schema.sourceModelId)?.enum;
  const children=summon?domain.constraints.summonPlacement?.modelIds:null;
  const profile=getOfficialModelBaseGeometryProfileV1(state.officialModelBaseGeometryDataBundle,
    domain.constraints.createdUnitRecordKey);
  assert.ok(actor && Array.isArray(parentIds) && profile.baseShape==='round');
  if(summon)assert.ok(children?.length===3 && new Set(children).size===3,'unexpected Roachling formation');
  const parents=parentIds.map(id=>actor.models.find(m=>m.id===id && m.isOnField && !m.isDestroyed));
  assert.ok(parents.every(m=>m?.baseShape==='round' && Number.isFinite(m.xInches) && Number.isFinite(m.yInches)));
  const center=parents.reduce((p,m)=>({x:p.x+m.xInches/parents.length,y:p.y+m.yInches/parents.length}),{x:0,y:0});
  const diameter=profile.baseWidthMilliInches;
  const pitch=diameter+100;
  const payments=schema.paymentCardInstanceIds.enum;
  // Sample distinct flanks before fine angular changes. The parent chosen
  // for a morph is the model actually removed from the unit.
  const headings=[0,4,-4,8,2,-2,6,-6,1,-1,3,-3,5,-5,7,-7];
  for(let cycle=0;cycle<payments.length;cycle++)for(const [turn,offset] of headings.entries()) {
    for(const [index,parent] of parents.entries()) {
      const inward=Math.atan2(state.board.heightInches/2-parent.yInches,state.board.widthInches/2-parent.xInches);
      const awayX=parent.xInches-center.x,awayY=parent.yInches-center.y;
      const base=Math.hypot(awayX,awayY)>0.001?Math.atan2(awayY,awayX):inward;
      const angle=base+offset*Math.PI/8,dx=Math.cos(angle),dy=Math.sin(angle);
      const contact=(1000*parent.baseWidthInches+diameter)/2;
      const position=(forward,across)=>({
        xMilliInches:Math.round(parent.xInches*1000+(contact+forward)*dx-across*dy),
        yMilliInches:Math.round(parent.yInches*1000+(contact+forward)*dy+across*dx),
      });
      const paymentCardInstanceIds=payments[(cycle+turn+index)%payments.length];
      const common={activeUnitId:actor.id,paymentCardInstanceIds};
      if(!summon) {
        yield {...common,sourceModelId:parent.id,coordinate:position(0,0)};
      } else {
        const placements=children.map((modelId,i)=>({modelId,...(i===0?position(0,0):
          position(Math.sqrt(3)*pitch/2,(i===1?-1:1)*pitch/2)),rotationDegrees:0}));
        yield {...common,parentContactModelId:parent.id,placementPlan:{leadingModelId:children[0],placements}};
      }
    }
  }
}

function *worldPointChoices(domain,state) {
  const schema=domain.parameterSchema;
  const payments=schema.paymentCardInstanceIds?.enum ?? schema.paymentCardInstanceIds?.choices ?? schema.paymentCardInstanceIdsByChoice?.default;
  if (!Array.isArray(payments) || !payments.length) return;
  const width=state.board.widthInches,height=state.board.heightInches;
  const actor=state.pieces.find(p=>p.id===domain.pieceId && p.sideKey===domain.sideKey);
  const points=new Map();
  const add=(x,y)=>{
    if (!Number.isFinite(x)||!Number.isFinite(y)||x<=0||x>=width||y<=0||y>=height) return;
    const point={xMilliInches:Math.round(x*1000),yMilliInches:Math.round(y*1000)};
    points.set(point.xMilliInches+','+point.yMilliInches,point);
  };
  const offsets=(x,y,distance)=>{
    for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]) add(x+dx*distance,y+dy*distance);
  };
  for(const model of actor?.models??[]) {
    if (!model.isOnField || model.isDestroyed) continue;
    for(const distance of [4,2,6,8]) offsets(model.xInches,model.yInches,distance);
  }
  for(const edge of state.officialDeploymentGeometryBinding.entryEdgesByPlayer[domain.sideKey].segments) {
    for(const fraction of [0.35,0.65,0.5,0.2,0.8]) {
      const along=edge.startInches+fraction*(edge.endInches-edge.startInches);
      if(edge.side==='top')add(along,height-3);
      if(edge.side==='bottom')add(along,3);
      if(edge.side==='left')add(3,along);
      if(edge.side==='right')add(width-3,along);
    }
  }
  for(const m of state.board.missionMarkers??[]) offsets(m.xInches,m.yInches,3);
  for(const x of [0.25,0.5,0.75])for(const y of [0.25,0.5,0.75])add(x*width,y*height);
  const coordinates=[...points.values()];
  for(let rotation=0;rotation<payments.length;rotation++) {
    for(const [index,coordinate] of coordinates.entries()) {
      const paymentCardInstanceIds=payments[(index+rotation)%payments.length];
      yield {...(schema.required.includes('activeUnitId')?{activeUnitId:schema.activeUnitId.const}:{}),paymentCardInstanceIds,coordinate};
    }
  }
}

function *tokenLeadingChoices(domain,state,expandPlacement=false) {
  const {choice,placementPlan}=domain.parameterSchema;
  if(!expandPlacement && choice.enum.includes('skip'))yield {choice:'skip'};
  if(!choice.enum.includes('place'))return;
  const actor=state.pieces.find(unit=>unit.id===domain.pieceId && unit.sideKey===domain.sideKey);
  const token=state.board.tokens.find(t=>t.tokenId===domain.constraints.tokenId && t.createdByPieceId===actor.id);
  if(!token)return;
  const models=placementPlan.exactModelIds.map(id=>actor.models.find(m=>m.id===id));
  if(!models.length)return;
  const pitch=Math.ceil(1000*Math.max(...models.map(m=>Math.max(m.baseWidthInches,m.baseDepthInches))))+100;
  const fullRing=2*Math.PI/models.length;
  const angles=expandPlacement ? [...new Set([Math.min(Math.PI/3,fullRing),Math.min(Math.PI/2,fullRing)])]
    : [Math.min(Math.PI/4,fullRing)];
  const turns=expandPlacement ? 12 : 8;
  for(const step of angles) {
    const minimumRadius=Math.ceil(pitch/(2*Math.sin(step/2)));
    // On a crowded board, vary both angular spacing and distance to the
    // leading token. Endpoints and final coherency still go through Rules.
    const tokenClearance=(1000*token.baseDiameterInches+pitch)/2;
    const baseRadius=100*Math.ceil(Math.max(tokenClearance,minimumRadius)/100);
    const radii=expandPlacement ? [baseRadius,baseRadius+200,baseRadius+500,baseRadius+900]
      : [minimumRadius,minimumRadius+150,minimumRadius+300];
    for(const radius of radii)for(let turn=0;turn<turns;turn++) {
      const rotation=turn*(2*Math.PI/turns);
      const placements=models.map((model,i)=>({modelId:model.id,
        xMilliInches:Math.round(token.coordinate.x*1000+radius*Math.cos(rotation+i*step)),
        yMilliInches:Math.round(token.coordinate.y*1000+radius*Math.sin(rotation+i*step))}));
      yield {choice:'place',placementPlan:{leadingModelId:models[0].id,placements}};
    }
  }
  if(expandPlacement)yield* staggeredTokenPlacements(state,actor,models,token,pitch);
}

// At a corner a full arc can cross either edge on every rotation. The first
// two hexagonal rings let the squad use different distances from its token.
function *staggeredTokenPlacements(state,actor,models,token,pitch) {
  const board={widthMilliInches:Math.round(state.board.widthInches*1000),
    heightMilliInches:Math.round(state.board.heightInches*1000)};
  const center={x:token.coordinate.x*1000,y:token.coordinate.y*1000};
  const spacing=Math.max(pitch,Math.ceil((token.baseDiameterInches*1000+pitch)/2));
  for(let tilt=0;tilt<60;tilt+=5) {
    const points=[];
    for(const [radius,offset] of [[spacing,0],[spacing*Math.sqrt(3),30],[2*spacing,0]]) {
      for(let spoke=0;spoke<6;spoke++) {
        const angle=(tilt+offset+60*spoke)*Math.PI/180;
        points.push({xMilliInches:Math.round(center.x+radius*Math.cos(angle)),
          yMilliInches:Math.round(center.y+radius*Math.sin(angle))});
      }
    }
    const allowed=models.map(model=>points.map(position=>isOfficialPhysicalFootprintInsideBoardV1({...board,
      footprint:createOfficialModelBaseFootprintV1({piece:actor,model,dataBundle:state.officialModelBaseGeometryDataBundle,position})})));
    for(let first=0;first<points.length;first++) {
      const order=points.map((_,i)=>(i+first)%points.length);
      const used=new Set(),placements=[];
      for(const [index,model] of models.entries()) {
        const slot=order.find(i=>allowed[index][i]&&!used.has(i));
        if(slot===undefined)break;
        used.add(slot);
        placements.push({modelId:model.id,...points[slot]});
      }
      if(placements.length===models.length)yield {choice:'place',placementPlan:{leadingModelId:models[0].id,placements}};
    }
  }
}

function *chargeDeclarations(domain,state) {
  const actor=state.pieces.find(unit=>unit.id===domain.pieceId && unit.sideKey===domain.sideKey);
  const leaders=domain.constraints.leadingModelIds.map(id=>actor.models.find(model=>model.id===id));
  const targets=Object.entries(domain.constraints.eligibleTargetModelIdsByUnitId);
  const nearest=targets.map(([unitId,ids])=>{
    const unit=state.pieces.find(piece=>piece.id===unitId && piece.isOnField && piece.sideKey!==actor.sideKey);
    const pairs=[];
    for(const modelId of ids) {
      const target=unit.models.find(model=>model.id===modelId);
      for(const leader of leaders)pairs.push({leadingModelId:leader.id,target:{unitId,modelId},
        distance:Math.hypot(target.xInches-leader.xInches,target.yInches-leader.yInches)});
    }
    return pairs.sort((a,b)=>a.distance-b.distance);
  }).filter(pairs=>pairs.length).sort((a,b)=>a[0].distance-b[0].distance);
  for(const [pair] of nearest)yield {leadingModelId:pair.leadingModelId,targets:[pair.target]};
  if(nearest.length>1) {
    const leader=nearest[0][0].leadingModelId;
    yield {leadingModelId:leader,targets:nearest.slice(0,2).map(pairs=>pairs.find(pair=>pair.leadingModelId===leader).target)};
  }
  for(const pairs of nearest)for(const pair of pairs.slice(1))
    yield {leadingModelId:pair.leadingModelId,targets:[pair.target]};
}


function *fightChoices(domain,state) {
  const {parameterSchema:schema,constraints:c}=domain;
  const actor=state.pieces.find(unit=>unit.id===domain.pieceId && unit.sideKey===domain.sideKey);
  const models=actor.models.filter(m=>m.isOnField && !m.isDestroyed);
  const targets=c.targetUnitIds;
  const opposing=state.pieces.filter(u=>targets.includes(u.id) && u.sideKey!==domain.sideKey && u.isOnField)
    .flatMap(u=>u.models.filter(m=>m.isOnField && !m.isDestroyed));
  function *allocations(movement,dice) {
    if(!Number.isSafeInteger(dice) || dice<1)return;
    const focused=targets.map(targetUnitId=>[{targetUnitId,dice}]);
    const split=[];
    if(targets.length>1 && dice>=targets.length) {
      split.push(targets.map((targetUnitId,i)=>({targetUnitId,dice:Math.floor(dice/targets.length)+(i<dice%targets.length?1:0)})));
      const ranks=c.declineCloseRanksTargetRanks;
      if(movement.closeRanksMode==='decline' && ranks?.length && dice%ranks.length===0){
        const totals=new Map();
        for(const [i,r] of ranks.entries()){
          const t=r.targetUnitIds[i%r.targetUnitIds.length];
          totals.set(t,(totals.get(t)??0)+dice/ranks.length);
        }
        split.unshift([...totals].map(([targetUnitId,dice])=>({targetUnitId,dice})));
      }
    }
    const distributions=[focused[0],...split,...focused.slice(1)].filter(Boolean);
    const seen=new Set();
    for(const allocation of distributions)for(const {targetUnitId:effectTarget} of allocation){
      const params={...movement,allocations:allocation};
      for(const key of ['surgeTargetUnitId','criticalTargetUnitId'])if(schema.required.includes(key))params[key]=effectTarget;
      const signature=JSON.stringify(params);
      if(!seen.has(signature)){seen.add(signature);yield params;}
    }
  }
  const hold=allocations({closeRanksMode:'decline'},c.declineCloseRanksAttackDice);
  if(schema.closeRanksMode.includes('decline')){
    const first=hold.next();if(!first.done)yield first.value;
  }
  const moves=[];
  if(schema.closeRanksMode.includes('move') && c.optionalCloseRanksDistanceMilliInches>0){
    for(const leader of models){
      const distances=opposing.map(model=>{
        const x=model.xInches-leader.xInches,y=model.yInches-leader.yInches,length=Math.hypot(x,y);
        return {model,x,y,length,gap:length-(Number(leader.baseWidthInches)+Number(model.baseWidthInches))/2};
      }).sort((a,b)=>a.gap-b.gap);
      const nearest=distances[0];
      if(!nearest || nearest.length<=0)continue;
      // Only Rules decides legality. A round base already touching another round base cannot lead.
      if(leader.baseShape==='round' && distances.some(t=>t.model.baseShape==='round' && t.gap<=0.0005))continue;
      const budget=c.optionalCloseRanksDistanceMilliInches/1000;
      const advance=Math.min(budget,nearest.gap>0?nearest.gap:0.25);
      const followers=models.filter(m=>m!==leader).map(m=>({modelId:m.id,
        xMilliInches:Math.round(m.xInches*1000),yMilliInches:Math.round(m.yInches*1000)}));
      for(const fraction of [1,0.5]){
        const travel=advance*fraction;
        if(travel<0.001)continue;
        moves.push({closeRanksMode:'move',leadingModelId:leader.id,
          path:[{xMilliInches:Math.round((leader.xInches+travel*nearest.x/nearest.length)*1000),
            yMilliInches:Math.round((leader.yInches+travel*nearest.y/nearest.length)*1000)}],placements:followers});
      }
    }
  }
  const rate=c.declineCloseRanksEffectiveRateOfAttack;
  const possibleDice=[...new Set([c.declineCloseRanksAttackDice,...models.map((_,i)=>(models.length-i)*rate)])]
    .filter(d=>Number.isSafeInteger(d)&&d>0);
  if(moves.length && possibleDice.length){
    const first=allocations(moves[0],possibleDice[0]).next();if(!first.done)yield first.value;
  }
  if(schema.closeRanksMode.includes('decline'))yield*hold;
  let attempts=0;
  for(const dice of possibleDice)for(const [i,move] of moves.entries()){
    let first=true;
    for(const params of allocations(move,dice)){
      if(!(i===0 && dice===possibleDice[0] && first)){
        yield params;if(++attempts>=48)return;
      }
      first=false;
    }
  }
}

function *rangedTargets(domain) {
  const mode=domain.attackMode?{attackMode:domain.attackMode}:{};
  for(const targetUnitId of domain.parameterSchema.targetUnitId.enum)yield {targetUnitId,...mode};
  if(!domain.parameterSchema.attackerModelIds)return;
  for(const plan of domain.constraints.targetPlans) {
    const required=plan.requiredAttackerModelIds??[];
    const optional=plan.eligibleAttackerModelIds.filter(id=>!required.includes(id));
    for(const id of optional) {
      const attackerModelIds=[...required,id];
      if(attackerModelIds.length<plan.eligibleAttackerModelIds.length)
        yield {targetUnitId:plan.targetUnitId,...mode,attackerModelIds};
    }
  }
}

function *impactAllocations(domain) {
  const models=domain.parameterSchema.eligibleModels;
  const rows=(offset,split)=>models.flatMap((m,i)=>{
    const counts=new Map(),targets=m.eligibleTargetUnitIds;
    for(let die=0;die<m.impactDice;die++) {
      const id=targets[(offset+(split?i+die:0))%targets.length];
      counts.set(id,(counts.get(id)??0)+1);
    }
    return [...counts].map(([targetUnitId,dice])=>({modelId:m.modelId,targetUnitId,dice}));
  });
  yield {allocations:rows(0,false)};
  if(models.some(m=>m.eligibleTargetUnitIds.length>1)) {
    yield {allocations:rows(1,true)};
    yield {allocations:rows(1,false)};
  }
}

function *chargeOutcomes(domain,state,query) {
  if(domain.parameterSchema.outcome.includes('failure'))
    for(const kind of domain.constraints.acceptedFailureProofs)yield {outcome:'failure',failureProof:{kind}};
  if(!domain.parameterSchema.outcome.includes('success'))return;
  const result=searchStarcraftTmgLegalFormationOptionsV1({state,domain,instantiate:(_state,d,p)=>query(d,p),
    request:{maximumOptions:2,maximumCandidateAttempts:96}});
  for(const option of result.formationOptions)if(option.canonicalParameters.outcome==='success') {
    const {path,placements,elevationTransitions,gapMouths,coherencyGapMouths}=option.canonicalParameters;
    yield {outcome:'success',path,placements,...(elevationTransitions?.length?{elevationTransitions}:{}),
      ...(gapMouths?.length?{gapMouths}:{}),...(coherencyGapMouths?.length?{coherencyGapMouths}:{})};
  }
}

// Try the shortest straight entry for a single round base when ordinary
// formations found no option. Entry and landing share the same along-edge
// coordinate. The allowed centre interval excludes half a base at either end.
function *flushRoundBaseEntries(domain,state) {
  const {constraints} = domain;
  const [model] = constraints.modelProfiles;
  if (constraints.modelProfiles.length !== 1 || model.baseShape !== 'round'
      || model.baseWidthMilliInches !== model.baseDepthMilliInches) return;
  const radius = Math.ceil(model.baseWidthMilliInches / 2);
  if (radius * 2 > constraints.maxDistanceMilliInches) return;
  const edges = [];
  for (const edge of constraints.entrySegments) {
    if (edge.kind === 'unit_base_perimeter' || !['top','bottom','left','right'].includes(edge.side)) continue;
    const first = Math.round(edge.startInches * 1000) + radius;
    const last = Math.round(edge.endInches * 1000) - radius;
    if (first > last) continue;
    const along = new Set([first, last, Math.round((first + last) / 2)]);
    // Cover widely separated parts of the edge first, then fill the quarter-inch grid.
    let stride = 250;
    while (stride < last - first) stride *= 2;
    for (; stride >= 250; stride /= 2) {
      for (let value = first + stride; value < last; value += 2 * stride) along.add(value);
    }
    edges.push({edge, along:[...along]});
  }
  // Visit each allowed edge before consuming the next position on an edge.
  for (let i = 0; edges.some(row => i < row.along.length); i++) {
    for (const {edge, along} of edges) {
      if (i >= along.length) continue;
      const at = along[i];
      const x = edge.side === 'left' ? radius : edge.side === 'right' ? constraints.battlefieldWidthMilliInches - radius : at;
      const y = edge.side === 'bottom' ? radius : edge.side === 'top' ? constraints.battlefieldHeightMilliInches - radius : at;
      const parameters = {leadingModelId:model.modelId, entrySegmentId:edge.segmentId, entryAlongEdgeMilliInches:at,
        path:[{xMilliInches:x, yMilliInches:y, rotationDegrees:0, elevation:'ground', supportTerrainIds:[]}], placements:[]};
      if (domain.executorId === OFFICIAL_SELECTED_ROSTER_SPATIAL_ACTION_RUNTIME_ID) {
        try { checkOfficialSelectedRosterDeployLeaderPathV1(state,domain,parameters); }
        catch (error) { if (isOfficialSpatialRejectionCodeV1(error.reasonCode)) continue; }
      }
      yield parameters;
    }
  }
}

// Search an empty movement menu using only visible bases. Clearance orders proposals.
// The Rules query still checks terrain, actual footprints, paths, tokens and coherency.
function *openGroundFormations(domain, state) {
  const view = projectStarcraftTmgStateForViewerV3(state, domain.sideKey);
  const movingId = domain.constraints.movingChildPieceId ?? domain.pieceId;
  const unit = view.pieces.find(p => p.id === movingId && p.sideKey === domain.sideKey);
  if (!unit?.isOnField) return;
  const live = p => p.models.filter(m => m.isOnField !== false && !m.isDestroyed);
  const models = live(unit);
  if (!models.length || models.some(m => m.baseShape !== 'round' || !['ground', 'ground_level'].includes(m.elevation))) return;
  const relocation = domain.effectKind === 'direct_place';
  const maximum = domain.constraints.maxDistanceMilliInches;
  const range = domain.constraints.coherencyRangeMilliInches;
  if (!(maximum > 1 && range > 0)) return;
  const radius = m => 500 * Math.max(m.baseWidthInches, m.baseDepthInches);
  const point = (x, y) => ({xMilliInches: Math.round(x), yMilliInches: Math.round(y)});
  const center = m => point(1000 * m.xInches, 1000 * m.yInches);
  const gap = domain.constraints.minimumEnemyGapMilliInchesExclusive ?? 1000;
  const blockers = view.pieces.filter(p => p !== unit && p.isOnField && !p.isDestroyed)
    .flatMap(p => live(p).map(m => ({...center(m), radius: radius(m) + (p.sideKey === domain.sideKey ? 0 : gap)})));
  const width = view.board.widthInches * 1000, height = view.board.heightInches * 1000;
  function clearance(at, model, obstacles) {
    const {xMilliInches: x, yMilliInches: y} = at;
    let free = Math.min(x, y, width - x, height - y);
    for (const other of obstacles) {
      free = Math.min(free, Math.hypot(x - other.xMilliInches, y - other.yMilliInches) - other.radius);
    }
    return free - radius(model);
  }
  const spokes = Array.from({length: 16}, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);
  const offset = (at, [dx, dy], distance) => point(at.xMilliInches + dx * distance, at.yMilliInches + dy * distance);
  const pose = (model, at) => ({...at, rotationDegrees: model.baseRotationDegrees ?? 0,
    elevation: 'ground', supportTerrainIds: model.supportTerrainIds ?? []});
  const endpoints = models.map(leader => {
    const starts = [];
    for (const fraction of [1, 0.75, 0.5, 0.25]) for (const direction of spokes) {
      const at = offset(center(leader), direction, (maximum - 1) * fraction);
      starts.push({leader, at, free: clearance(at, leader, blockers)});
    }
    return starts.sort((a, b) => b.free - a.free);
  });
  // Give each eligible leader a turn before exploring a second endpoint for one model.
  for (let rank = 0, attempts = 0; rank < endpoints[0].length && attempts < 96; rank++) {
    for (const options of endpoints) {
      const {leader, at} = options[rank];
      const leading = pose(leader, at);
      const followers = models.filter(m => m !== leader);
      const dx = at.xMilliInches - center(leader).xMilliInches, dy = at.yMilliInches - center(leader).yMilliInches;
      const rigid = followers.map(m => ({modelId: m.id, ...pose(m, point(m.xInches * 1000 + dx, m.yInches * 1000 + dy))}));
      const packed = [];
      const occupied = [...blockers];
      for (const model of followers) {
        const nearest = radius(leader) + radius(model) + 75;
        const farthest = range + radius(leader) - radius(model) - 2;
        if (farthest < nearest) break;
        let best, bestGap = -Infinity;
        for (const distance of [nearest, (nearest + farthest) / 2, farthest]) for (const direction of spokes) {
          const next = offset(at, direction, distance);
          // The leader is already separated by construction. Rank open space around the landing.
          const free = clearance(next, model, occupied);
          if (free > bestGap) { best = next; bestGap = free; }
        }
        packed.push({modelId: model.id, ...pose(model, best)});
        occupied.push({...best, radius: radius(model)});
      }
      const formations = packed.length === followers.length && followers.length ? [packed, rigid] : [rigid];
      for (const placements of formations) {
        if (!relocation) {
          yield {leadingModelId: leader.id, path: [leading], placements};
          if (++attempts >= 96) return;
          continue;
        }
        for (const payment of domain.parameterSchema.paymentCardInstanceIds?.enum ?? [null]) {
          yield {leadingModelId: leader.id, placements: [{modelId: leader.id, ...leading}, ...placements],
            ...(payment ? {paymentCardInstanceIds: payment} : {})};
          if (++attempts >= 96) return;
        }
      }
    }
  }
}

// Native formation search can pack large reserve squads around their leader.
export function fallbackFormationParameters(domain,state,query,version) {
  const extended=version===MOVEMENT_CANDIDATES;
  if(extended && domain.actionType==='resolve_unit_lifecycle_ability' && domain.effectKind==='summon_unit'
      && domain.definitionId===OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID && domain.constraints.createdUnitRecordKey==='army_units:roachling') {
    const visible=projectStarcraftTmgStateForViewerV3(state,domain.sideKey);
    return generateStarcraftTmgRoachlingSummonParametersV1({...visible,
      officialModelBaseGeometryDataBundle:state.officialModelBaseGeometryDataBundle},domain);
  }
  if (extended && domain.actionType==='resolve_unit_lifecycle_ability' && domain.effectKind==='morph_model'
      && domain.definitionId==='card:cocoon/ravager-morph-any@1'
      && domain.constraints.createdUnitRecordKey==='army_units:ravager') return crowdedMorphPlacements(domain,state);
  if(extended && domain.parameterKind==='official_psionic_transfer_round_end_choice_v1'
      && domain.actionType==='choose_psionic_transfer_round_end')return tokenLeadingChoices(domain,state,true);
  if (extended && domain.parameterKind==='official_selected_roster_charge_resolution_v1' && domain.actionType==='resolve_charge')
    return roundSquadChargeContacts(domain,projectStarcraftTmgStateForViewerV3(state,domain.sideKey));
  if (extended && domain.actionType==='disengage') return openGroundFormations(domain,state);
  const deployment=extended && domain.actionType==='deploy';
  const relocation=domain.actionType==='resolve_relocation_ability'
    && (domain.effectKind==='direct_place' || (extended && domain.effectKind==='extra_move'));
  if(!deployment && !relocation && !['move','run'].includes(domain.actionType))return [];
  const submitted=new Map();
  const found=searchStarcraftTmgLegalFormationOptionsV1({state,domain,
    request:{maximumOptions:2,maximumCandidateAttempts:96},
    instantiate:(_state,_domain,raw)=>{
      const parameters={...raw};
      if(raw.path)parameters.path=raw.path.map(({modelId,...point})=>point);
      const value=query(parameters);
      submitted.set(hash(value.action),parameters);
      return value;
    }});
  if (deployment && !found.formationOptions.length) return flushRoundBaseEntries(domain,state);
  if (extended && domain.effectKind==='direct_place' && !found.formationOptions.length) return openGroundFormations(domain,state);
  return found.formationOptions.map(o=>{assert.ok(submitted.has(o.actionHash));return submitted.get(o.actionHash);});
}

// These are candidate proposals. The original rules port validates every row before it enters a menu.
export function spatialParameters(domain, state, query, version) {
  const inner = domain.constraints?.delegateDomain ?? domain;
  if(inner.parameterKind==='official_selected_roster_ranged_target_v1' && inner.actionType==='ranged_attack')
    return rangedTargets(inner);
  if(inner.parameterKind==='official_selected_roster_impact_allocation_v1' && inner.actionType==='resolve_impact')
    return impactAllocations(inner);
  if(inner.parameterKind==='official_psionic_transfer_round_end_choice_v1' && inner.actionType==='choose_psionic_transfer_round_end')
    return tokenLeadingChoices(inner,state);
  if(version===MOVEMENT_CANDIDATES && inner.parameterKind==='official_selected_roster_fight_v1' && inner.actionType==='fight')
    return fightChoices(inner,state);
  if(inner.parameterKind==='official_selected_roster_charge_declaration_v1' && inner.actionType==='charge')
    return chargeDeclarations(inner,state);
  if(inner.parameterKind==='official_selected_roster_charge_resolution_v1' && inner.actionType==='resolve_charge')
    return chargeOutcomes(inner,state,(_d,p)=>query(domain,p));
  if(version===MOVEMENT_CANDIDATES && inner.actionType==='resolve_unit_lifecycle_ability'
      && ((inner.effectKind==='summon_unit' && inner.definitionId===OFFICIAL_ROACHLING_INFESTATION_DEFINITION_ID
        && inner.constraints.createdUnitRecordKey==='army_units:roachling')
        || (inner.effectKind==='morph_model' && inner.definitionId==='card:cocoon/ravager-morph-any@1'
          && inner.constraints.createdUnitRecordKey==='army_units:ravager')))
    return lifecycleContactPlacements(inner,state);
  if(version===MOVEMENT_CANDIDATES && inner.actionType==='resolve_unit_lifecycle_ability'
      && inner.effectKind==='respawn_models' && inner.definitionId==='card:cocoon/spawn-larva-any@1'
      && inner.parameterSchema?.activeUnitId?.const===inner.pieceId && inner.parameterSchema.placementPlan?.properties)
    return spawnLarvaPlacements(inner,projectStarcraftTmgStateForViewerV3(state,inner.sideKey));
  if(inner.actionType==='resolve_unit_lifecycle_ability' && inner.effectKind==='phase_prism_swap'
      && inner.definitionId==='unit:artanis/phase-prism-movement-phase@1' && inner.parameterSchema?.targetContactModelId?.enum)
    return phasePrismPlacements(inner,state);
  const deepTunnel = version===MOVEMENT_CANDIDATES && inner.actionType==='set_deep_tunnel_burrow'
    && inner.definitionId==='unit:ravager/deep-tunnel-movement-phase@1'
    && inner.parameterKind==='official_psionic_transfer_token_placement_v1';
  if((inner.actionType==='set_psionic_transfer_shade' || deepTunnel)
      && inner.parameterSchema.coordinate?.coordinateUnit==='milli-inch'
      && inner.parameterSchema.required.length===2 && inner.parameterSchema.required.includes('coordinate')
      && inner.parameterSchema.required.includes('paymentCardInstanceIds'))
    return worldPointChoices(inner,state);
  if (['resolve_battlefield_asset_ability','resolve_unit_lifecycle_ability'].includes(inner.actionType)
      && inner.parameterSchema?.coordinate?.type==='world_point_milli_inches'
      && inner.parameterSchema.required.length===3
      && ['activeUnitId','coordinate','paymentCardInstanceIds'].every(k=>inner.parameterSchema.required.includes(k)))
    return worldPointChoices(inner,state);
  if(version===MOVEMENT_CANDIDATES && inner.definitionId===WRATH && inner.actionType==='resolve_relocation_ability'
      && inner.effectKind==='grant_run' && inner.parameterSchema.required.length===1
      && inner.parameterSchema.required[0]==='friendlyDamagePayment')
    return inner.parameterSchema.friendlyDamagePayment.enum.map(friendlyDamagePayment=>({friendlyDamagePayment}));
  if(inner.actionType==='resolve_relocation_ability' && ['direct_place','extra_move'].includes(inner.effectKind)
      && inner.parameterSchema?.required?.every(k=>['leadingModelId','placements','paymentCardInstanceIds'].includes(k)
        || k==='path' && inner.effectKind==='extra_move'))
    return relocationTranslations(inner,state);
  if (inner.actionType === 'deploy' || inner.effectKind === 'entry_edge_place') return edgePlacements(inner,state,version);
  if (['move','run','disengage'].includes(inner.actionType) && inner.constraints?.modelProfiles)
    return translations(inner,state);
  return null;
}

export function *singleFollowerAlternatives(p) {
  if(!p?.entrySegmentId || !Array.isArray(p.placements))return;
  for(const [i,model] of p.placements.entries()) {
    if(model.modelId===p.leadingModelId)continue;
    for(const [dx,dy] of [[150,0],[-150,0],[0,150],[0,-150]]) {
      const placements=p.placements.map((other,j)=>i!==j?other:{...model,
        xMilliInches:model.xMilliInches+dx,yMilliInches:model.yMilliInches+dy});
      yield {...p,placements};
    }
  }
}
