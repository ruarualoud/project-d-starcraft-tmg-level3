// Focused component fixtures start in movement with a legal pair of deployed formations.
import assert from 'node:assert/strict';
import {projectOfficialCharacteristicStatusFamilyModifiersV1} from '../../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import {resolveOfficialCurrentPylonEntrySourcesV1} from '../../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './wave3-room-boundary-fixture-v1.mjs';
import {initializeOfficialMatchRoundSupplyV1} from '../../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {getOfficialBattlefieldAssetComponentFootprintV1} from '../../packages/source-data/official-battlefield-asset-component-profile-v1.mjs';

function movingState(initial, sideKey) {
  const s=structuredClone(initial);
  Object.assign(s,{round:1,stage:'activation_phases',phase:'movement',activeSideKey:sideKey,firstPlayerSideKey:sideKey,
    phaseFirstActorByRound:{'1:movement':{round:1,phase:'movement',markerHolderSideKey:sideKey,chosenFirstActorSideKey:sideKey}}});
  const {battlefieldMapManifest,competitiveMapRoomFreezeSummary,...board}=s.board;
  s.board={...board,mapSourceType:'engineering_fixture',terrain:[],tokens:[],accessPoints:[]};
  delete s.officialCompetitiveMapRoomFreeze;
  for(const piece of s.pieces){
    const x=piece.sideKey===sideKey?16:39, y=12;
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id,
      xInches:x,yInches:y,elevation:'ground_level',activatedPhases:{movement:false,assault:false,combat:false}});
    const slots=[[0,0],[-1,0],[-.5,.8661],[.5,.8661],[-.5,-.8661],[.5,-.8661],[1,0]];
    const largeFormation=piece.models.length>7;
    const grid=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1],
      [-2,-1],[-2,1],[2,-1],[2,1],[-1,2],[1,2],[0,-2],[-2,0],[2,0]];
    const diameter=Math.max(piece.models[0].baseDepthInches,piece.models[0].baseWidthInches);
    const pitch=largeFormation?Math.round(diameter*1000)/1000:diameter+.02;
    for(const [i,m] of piece.models.entries()){
      const slot=(largeFormation?grid:slots)[i];
      assert.ok(slot,'fixture lacks deployment slot for '+piece.officialUnitRecordKey);
      const [dx,dy]=slot;
      Object.assign(m,{xInches:x+dx*pitch,yInches:y+dy*pitch,isOnField:true,elevation:'ground_level'});
    }
    const row=s.reserveManifestBySide?.[piece.sideKey]?.find(r=>r.pieceId===piece.id);
    if(row)row.deploymentStatus='deployed';
  }
  declareWave3EngineeringCoherencyV1(s,{planIdPrefix:'ut-lifecycle'});
  initializeOfficialMatchRoundSupplyV1(s,Boolean(s.officialMissionSupplyProfile));
  return s;
}

function casualties(piece, count) {
  const lost = piece.models.slice(-count);
  for (const model of lost) Object.assign(model, {isDestroyed:true, isOnField:false, remainingWounds:0});
  piece.destroyedModelIds = lost.map(model=>model.id);
  piece.currentModels = piece.models.length - count;
  const diameter = Math.round(piece.models[0].baseWidthInches * 1000);
  return {leadingModelId:lost[0].id, placements:lost.map(model=>{
    const anchor = piece.models.find(a=>!a.isDestroyed && Math.round(1000 * Math.hypot(a.xInches-model.xInches, a.yInches-model.yInches)) === diameter);
    assert.ok(anchor, 'returned model must contact a surviving model');
    return {modelId:model.id, contactModelId:anchor.id, xMilliInches:Math.round(model.xInches*1000), yMilliInches:Math.round(model.yInches*1000), rotationDegrees:0};
  })};
}

// Enter through the match's end-of-round action, after mission scoring.
function startRoundEnd(round, next) {
  let end=structuredClone(next);
  const sideKey=end.firstPlayerSideKey, matchBinding={rulesRuntimeBinding:{runtimeHash:round.descriptor.runtimeHash}};
  delete end.selectedRosterActivationWindow;
  end.phase='start_of_round';end.activeSideKey=sideKey;
  const start=round.enumerate(end,{sideKey,matchBinding}).candidates.find(c=>c.actionType==='resolve_mission_start_of_round');
  assert.ok(start,'fixture mission must start at round one');
  end=structuredClone(round.apply(end,start,{chanceReveals:[],matchBinding}).state);
  end.phase='cleanup';end.stage='round_end';end.activeSideKey=sideKey;
  for(let i=0;i<4;i++){
    const action=round.enumerate(end,{sideKey,matchBinding}).candidates.find(c=>c.isEnabled);
    assert.ok(action,'mission control and scoring must progress');
    end=round.apply(end,action,{chanceReveals:[],matchBinding}).state;
    if(action.actionType==='resolve_current_product_end_of_round_effects')return end;
  }
  assert.fail('mission scoring did not advance to round end');
}

export function checkNoTimedLife(initial,round) {
  const end=startRoundEnd(round,movingState(initial,'player1'));
  assert.equal(end.currentProductMatchLifecycle.step,'cleanup_and_refresh');
  assert.ok(!round.enumerate(end,{sideKey:'player1'}).candidates.some(c=>c.actionType==='resolve_unit_timed_life'));
}

export function checkLifecycleAction(initial,native,round,route,sideKey,options={}) {
  const state=options.fromState?structuredClone(options.fromState):movingState(initial,options.firstSide??sideKey);
  state.activeSideKey=sideKey;
  if(options.fromState)delete state.selectedRosterActivationWindow;
  const adapter=native.unitLifecycleAdapter;
  const actor=state.pieces.find(p=>p.sideKey===sideKey);
  const find=s=>adapter.legalSpace(s,{sideKey}).parameterDomains.find(d=>d.definitionId===route.definitionId&&d.pieceId===actor.id);
  const other=sideKey==='player1'?'player2':'player1';
  const params={activeUnitId:actor.id};
  if(route.effectKind==='respawn_models'){
    assert.equal(find(state),undefined);
    params.placementPlan=casualties(actor,2);
  }
  const domain=find(state);
  if(!domain){
    const blocked=adapter.legalSpace(state,{sideKey,includeDisabled:true}).candidates.find(c=>c.definitionId===route.definitionId);
    assert.fail(route.definitionId+' unavailable to '+sideKey+': '+blocked?.disabledReason);
  }
  params.paymentCardInstanceIds=domain.parameterSchema.paymentCardInstanceIds.enum[0];
  const m=actor.models[0];
  if(route.effectKind!=='respawn_models'){
    let dx=['army_units:pylon','army_units:infested_missile_turret'].includes(route.createdUnitRecordKey)?8:4;
    if(route.effectKind==='spawn_creep_tumor'){
      const footprint=getOfficialBattlefieldAssetComponentFootprintV1(state.officialBattlefieldAssetComponentProfile,'creep_tumor');
      dx=(Math.max(m.baseWidthInches,m.baseDepthInches)+footprint.baseDiameterMm/25.4)/2;
    }
    if(route.effectKind==='summon_unit'){
      const child=state.officialModelBaseGeometryDataBundle.profiles.find(r=>r.recordKey===route.createdUnitRecordKey);
      dx=(m.baseWidthInches+child.baseWidthMilliInches/1000)/2;
    }
    const coordinate={xMilliInches:Math.round((m.xInches+dx)*1000),yMilliInches:Math.round(m.yInches*1000)};
    const invalid={xMilliInches:-9000,yMilliInches:-9000};
    if(route.completeSummonPlacement){
      const {modelIds,parentContactModelIds}=domain.constraints.summonPlacement;
      const plan=point=>({leadingModelId:modelIds[0],placements:[{modelId:modelIds[0],...point,rotationDegrees:0}]});
      params.parentContactModelId=parentContactModelIds[0];params.placementPlan=plan(coordinate);
      assert.throws(()=>adapter.preview(state,{domain,parameters:{...params,placementPlan:plan(invalid)}}));
    } else {
      params.coordinate=coordinate;
      assert.throws(()=>adapter.preview(state,{domain,parameters:{...params,coordinate:invalid}}));
    }
  }
  if(params.paymentCardInstanceIds.length)assert.throws(()=>adapter.preview(state,{domain,parameters:{...params,paymentCardInstanceIds:[]}}));
  const entry=round.enumerate(state,{sideKey}).parameterDomains.find(d=>d.definitionId===route.definitionId&&d.pieceId===actor.id);
  assert.ok(entry,'missing player action for '+route.definitionId);
  const preview=round.instantiate(state,entry,params);
  const result=round.apply(state,preview.action,{chanceReveals:[]}),next=result.state;
  const controls={sideKey,events:result.events.map(e=>e.type)};
  if(route.effectKind==='respawn_models'){
    assert.equal(next.pieces.find(p=>p.id===actor.id).currentModels,actor.currentModels+2);
    const e=result.events.find(e=>e.type==='models_respawned');
    assert.deepEqual([...e.returnedModelIds].sort(),[...actor.destroyedModelIds].sort());
    assert.equal(e.onCreep,false);
    assert.equal(find(next),undefined);
    const three=casualties(actor,3);
    const useThree=s=>adapter.preview(s,{domain:find(s),parameters:{...params,placementPlan:three}});
    assert.throws(()=>useThree(state),/RESPAWN_PLACEMENT_PLAN_INVALID/);
    const tokenId='nearby-tumor';
    state.board.tokens.push({id:tokenId,tokenId,tokenKind:'creep_tumor',coordinate:{x:16,y:17},baseDiameterInches:1,isRemoved:false});
    state.officialBattlefieldAssetBindings=[...(state.officialBattlefieldAssetBindings||[]),{assetId:tokenId,assetKind:'creep_tumor',sideKey,consumed:false}];
    const onCreep=adapter.apply(state,{action:useThree(state).action});
    const restored=onCreep.events.find(entry=>entry.type==='models_respawned');
    assert.equal(restored.onCreep,true);assert.equal(restored.returnedModelIds.length,3);
    controls.offCreepCount=e.returnedModelIds.length;controls.onCreepCount=restored.returnedModelIds.length;
  }else if(route.effectKind==='spawn_creep_tumor'){
    assert.equal(next.board.tokens.length,state.board.tokens.length+1);
  }else{
    const born=next.pieces.find(p=>p.officialUnitRecordKey===route.createdUnitRecordKey&&p.sideKey===sideKey&&!state.pieces.some(q=>q.id===p.id));
    assert.ok(born?.isOnField);controls.created=born.officialUnitRecordKey;
    if(born.officialUnitRecordKey==='army_units:auto_turret'){
      const equipped=actor.selectedUpgradeNames.includes('Explosive Shrapnel Shells');
      const surge=projectOfficialCharacteristicStatusFamilyModifiersV1(next.officialCharacteristicStatusFamilySourceBundle,{...next,phase:'assault'},
        {pieceId:born.id,context:{weaponName:'Gauss Cannon',attackKind:'ranged',targetPieceId:state.pieces.find(p=>p.sideKey===other).id}}).surgeDice;
      assert.equal(surge==='D3+1',equipped);
      controls.shrapnel=equipped;
    }
    if(route.effectKind==='set_special_unit'){
      assert.ok(next.officialStructureSourceBundle.definitionIds.includes('unit:'+born.officialUnitRecordKey.slice(11)+'/structure-any-phase@1'));
      assert.equal(born.isStructure,true);
    }
    if(born.officialUnitRecordKey==='army_units:point_defense_drone'){
      const tags=born.combatTags.map(tag=>tag.toLowerCase());
      assert.ok(tags.includes('armoured')&&tags.includes('flying'),JSON.stringify(tags));
      assert.ok(next.officialRelocationFamilySourceBundle.definitionIds.includes('unit:point_defense_drone/gliding-any-phase@1'));
      assert.ok(next.officialRangedFamilySourceBundle.definitionIds.includes('unit:point_defense_drone/point-defense-laser-any-phase@1'));
      controls.defenderTags=tags;
    }
    if(route.removeAtRoundEnd){
      const end=startRoundEnd(round,next),removed=end.pieces.find(p=>p.id===born.id);
      assert.ok(removed.isDestroyed&&!removed.isOnField);
      assert.equal(removed.currentModels,0);controls.roundEndRemoved=true;
    }
    if(born.officialUnitRecordKey==='army_units:pylon'){
      assert.equal(resolveOfficialCurrentPylonEntrySourcesV1(next,sideKey).length,0);
      const end=startRoundEnd(round,next),following={...end,round:end.round+1,phase:'movement',activeSideKey:sideKey};
      assert.ok(resolveOfficialCurrentPylonEntrySourcesV1(following,sideKey).some(entry=>entry.piece.id===born.id));
      controls.nextRoundConduit=true;
    }
    if(options.onGenerated)options.onGenerated(next,born);
    if(['army_units:scarab','army_units:auto_turret','army_units:holo_decoy'].includes(born.officialUnitRecordKey)&&!options.skipRoundEnd){
      let end=startRoundEnd(round,next);
      const pendingIds=new Set(end.pieces.filter(p=>p.isOnField&&!p.isDestroyed&&['army_units:scarab','army_units:auto_turret','army_units:holo_decoy'].includes(p.officialUnitRecordKey)).map(p=>p.id));
      assert.ok(pendingIds.has(born.id),'timed unit must remain until its owner resolves the effect');
      controls.removed=[];
      while(pendingIds.size){
        const active=end.activeSideKey,menu=round.enumerate(end,{sideKey:active});
        const action=menu.candidates.find(c=>c.actionType==='resolve_unit_timed_life'&&pendingIds.has(c.pieceId));
        assert.ok(action,'match must offer timed life to '+active);
        const piece=end.pieces.find(p=>p.id===action.pieceId);
        assert.equal(piece.sideKey,active);
        if(piece.officialUnitRecordKey==='army_units:holo_decoy')assert.ok(menu.parameterDomains.some(d=>d.sourceRuntimeKind==='holo_round_end'));
        const inactive=active==='player1'?'player2':'player1';
        assert.ok(!round.enumerate(end,{sideKey:inactive}).candidates.some(c=>c.actionType==='resolve_unit_timed_life'));
        const removed=round.apply(end,action,{chanceReveals:[]});
        assert.equal(removed.state.pieces.find(p=>p.id===piece.id).isDestroyed,true);
        assert.ok(removed.events.some(e=>e.cause==='timed_life'&&e.opponentKillAttribution===false));
        controls.removed.push({recordKey:piece.officialUnitRecordKey,sideKey:active});pendingIds.delete(piece.id);
        end=removed.state;
      }
      assert.equal(end.currentProductMatchLifecycle.step,'cleanup_and_refresh');
    }
  }
  return controls;
}
