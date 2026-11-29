import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4ReaverInputs } from './compile-wave4-reaver.mjs';
import { compileWave4PvpDataCandidate, createWave4PvpFullBudgetStandardRosters } from './compile-wave4-pvp-data-candidate.mjs';
import { createWave4TurretRoundScene } from './support/wave4-turret-round-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { commitWave3RangedBatchV1, declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { timingParameters } from './support/wave4-timing-room-v1.mjs';
import { createWave4PvpScopedTableV1, wave4SlayerElevatedTerrainPolicy, WAVE4_SLAYER_ELEVATED_ABILITY_SCOPE }
  from './support/wave4-pvp-scoped-table-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { projectOfficialHorizontalCoherencyV1 } from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import { OFFICIAL_SEEK_BLOODSHED_ID as definitionId, OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY,
  OFFICIAL_SLAYER_CERTIFIED_DIRECTIONS_POLICY, OFFICIAL_SLAYER_TERRAIN_DIRECTIONS_POLICY,
  OFFICIAL_SLAYER_FORMATION_TERRAIN_POLICY, OFFICIAL_SLAYER_COMPOUND_TERRAIN_POLICY, OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY }
  from '../packages/product-composition/official-slayer-bloodshard-v1.mjs';
import { enumerateOfficialSeekBloodshedMovesV2 } from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import { loadWave3HumanMatchSetupsV1, wave3HumanMapConfiguration } from '../packages/product-composition/wave3-human-match-v1.mjs';
import { prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY }
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import { deriveOfficialModelSurfacePlacementV2 } from '../packages/rule-atoms/official-engagement-graph-v2.mjs';
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { createOfficialSpecialTerrainAgreementV1 } from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import { OFFICIAL_HIGH_GROUND_FINAL_PLACEMENT_POLICY_V13 } from '../packages/rule-atoms/official-high-ground-final-placement-policy-v13.mjs';
import { atomicWrite } from './lib/development-context.mjs';
import { compileNativeActionFormValuesV1, describeNativeActionFormV1 } from '../packages/client-domain/native-action-form-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const premade=process.argv.includes('--premade-ramp');
const inputs=premade?await compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true})
  :await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const {state:base}=createWave4TurretRoundScene(inputs);
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/reaver/slayer-seek-'));
const weapon='unit:goliath/autocannon-assault-phase@1',squadron='unit:slayer__stalker_/squadron-any-phase@1';
const ids=[definitionId,weapon,squadron];
const unit=(unitInstanceId,key,compositionKind='small')=>({unitInstanceId,recordKey:'army_units:'+key,compositionKind,upgrades:[]});
const side=(sideKey,faction,cards,units)=>({sideKey,scaleId:'Standard',mineralBudget:2000,factionRecordKey:'tactical_cards:'+faction,
  tacticalCardRecordKeys:cards.map(card=>'tactical_cards:'+card),units});
const results=[];
const noLossRooms=[];
const elevated=premade||process.argv.includes('--elevated-directions');
const compoundTerrain=elevated||process.argv.includes('--compound-terrain');
const formationTerrain=compoundTerrain||process.argv.includes('--formation-terrain');
const terrainDirections=formationTerrain||process.argv.includes('--terrain-directions');
const certified=terrainDirections||process.argv.includes('--certified-directions');
const directed=certified||process.argv.includes('--directed-actions');
const policy=elevated?OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY
  :compoundTerrain?OFFICIAL_SLAYER_COMPOUND_TERRAIN_POLICY:formationTerrain?OFFICIAL_SLAYER_FORMATION_TERRAIN_POLICY
  :terrainDirections?OFFICIAL_SLAYER_TERRAIN_DIRECTIONS_POLICY
  :certified?OFFICIAL_SLAYER_CERTIFIED_DIRECTIONS_POLICY:OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY;
const only=process.argv.find(arg=>arg.startsWith('--case='))?.slice(7);
const unwrap=domain=>{
  while(domain.sourceDomain)domain=domain.sourceDomain;
  return domain;
};
const scenarios=premade?[{id:'standard6-east-top',use:true,surface:'premade'}]:elevated?[
  {id:'ascending',use:true,surface:'ascending'},
  {id:'descending',use:true,surface:'descending'},
  {id:'ascending-two-ports',use:true,surface:'ascending',mid:true},
  {id:'ascending-two-models',use:true,surface:'ascending',multiple:true},
  {id:'ground-through-high',use:true,surface:'through'},
]:terrainDirections?[{id:'terrain-detour',use:true,detour:true,terrain:true},
  {id:'multi-terrain-detour',use:true,multiple:true,detour:true,terrain:true}]:certified?[{id:'multi-contact',use:true,multiple:true},{id:'detour',use:true,detour:true},
  {id:'multi-detour',use:true,multiple:true,detour:true},{id:'last-model',use:true,lastModel:true}]
  :directed?[{id:'multi-contact',use:true,multiple:true},{id:'detour',use:true,detour:true}]
  :[{id:'use',use:true},{id:'decline',use:false}];
if(compoundTerrain&&!elevated)scenarios.push({id:'compound-terrain-detour',use:true,detour:true,terrain:true,compound:true});
const selectedScenarios=scenarios.filter(row=>!only||row.id===only);
assert.ok(selectedScenarios.length);
let frozenMap;
if(premade){
  const {context,dataset,snapshot}=inputs;
  const setup=(await loadWave3HumanMatchSetupsV1(root)).find(row=>row.scale==='Standard');
  const seedId='standard-d6-6';
  const candidates=createWave4PvpFullBudgetStandardRosters();
  const recipes=Object.fromEntries(candidates.map(({sideKey,factionRecordKey,tacticalCardRecordKeys,units})=>[
    sideKey,{factionRecordKey,tacticalCardRecordKeys,
      units:units.map(({upgrades,...unit})=>({...unit,upgradeNames:upgrades.map(row=>row.upgradeName)}))},
  ]));
  const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:context,dataset,snapshot,recipes,
    roomId:'wave4-seek-standard6-board',mapConfiguration:wave3HumanMapConfiguration({seedId}),
    missionRecordKey:'faction_cards:mission_hold_position',deploymentRecordKey:setup.deploymentRecordKey,
    armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
  assert.equal(opening.officialCompetitiveMapRoomFreeze.seedId,seedId);
  assert.equal(opening.board.accessPoints.length,4);
  const scoped=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_SLAYER_ELEVATED_ABILITY_SCOPE});
  assert.equal(scoped.state.officialReleaseRangedSightProjection,'signed_compound_ramp_v1');
  assert.equal(scoped.state.officialSlayerDirectedActionsPolicy,policy);
  assert.ok(scoped.sourceDefinitionIds.includes(definitionId));
  frozenMap=Object.fromEntries(['board','officialCompetitiveMapRoomFreeze','officialDeploymentGeometryBinding',
    'officialTerrainHeightTierLedger'].filter(key=>opening[key]!==undefined).map(key=>[key,opening[key]]));
}
for(const [{id,use,multiple,detour,lastModel,terrain,compound,surface,mid},attempt] of selectedScenarios.flatMap(spec=>[1,2,3,4].map(attempt=>[spec,attempt]))){
  if(results.some(row=>row.id===id))continue;
  const {state:roster}=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:ids,
    reactionDefinitionIds:[definitionId],rangedWeaponDefinitionIds:[weapon],characteristicDefinitionIds:[squadron],
    includeAbilitySourcePhases:true,canonicalResourceTypes:true,
    candidatesBySide:{player1:side('player1','tal_darim',multiple?['forge','forge','forge']:['forge','forge'],
      [unit('slayer','slayer__stalker_',multiple?'large':'small'),
      unit('friendly','slayer__stalker_',lastModel?'small':'large'),...(detour&&!terrain?[unit('blocker','zealot')]:[])]),
      player2:side('player2','terran_armed_forces',['armory'],[unit('attacker','goliath')])}});
  const state={...roster,board:structuredClone(base.board),engagementScale:base.engagementScale,
    armyBuildingEngagementScale:base.armyBuildingEngagementScale,officialModelGapTransitPolicy:base.officialModelGapTransitPolicy,
    officialMissionRuntimeDescriptor:base.officialMissionRuntimeDescriptor,supplyLossLedger:base.supplyLossLedger,
    ...(directed?{officialSlayerDirectedActionsPolicy:policy}:{}),
    round:1,phase:'assault',stage:'activation_phases',activeSideKey:'player2',firstPlayerSideKey:'player2',
    phaseFirstActorByRound:{'1:assault':{round:1,phase:'assault',chosenFirstActorSideKey:'player2'}},log:[]};
  const xs={slayer:10,friendly:multiple&&!detour?13.5:19,attacker:27,blocker:multiple?13:14};
  for(const piece of state.pieces){
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
    for(const [index,model] of piece.models.entries()){
      const across=piece.id==='slayer'||piece.id==='blocker';
      const inline=multiple&&detour&&piece.id==='slayer';
      Object.assign(model,{isOnField:true,elevation:'ground_level',
        xInches:xs[piece.id]+(inline?-index*(model.baseWidthInches+0.12):across?0:index*(model.baseWidthInches+0.12)),
        yInches:12+(multiple&&detour&&piece.id==='blocker'?1.4:0)
          +(across&&!inline?index*(model.baseWidthInches+0.12):0)});
      if(piece.id==='blocker'&&index){
        Object.assign(model,{isOnField:false,isDestroyed:true,remainingWounds:0});
        piece.currentModels=1;
      }
    }
  }
  if(terrain){
    const cells=multiple?[[12100,12220,10700,11000]]:[[13500,14300,11600,12400]];
    if(compound)cells.push([15500,15800,11600,12400]);
    for(const [index,[minXMilliInches,maxXMilliInches,minYMilliInches,maxYMilliInches]] of cells.entries()){
      const wall=createOfficialTerrainPieceV1({id:index?'seek-wall-secondary':'seek-wall',terrainKind:'impassable',size:4,
        footprint:{shape:'axis_aligned_rectangle',minXMilliInches,maxXMilliInches,minYMilliInches,maxYMilliInches}});
      state.board.terrain.push({...wall,elevationSurface:wall.standableHorizontalSurface});
    }
  }
  const ports=[];
  if(premade){
    Object.assign(state,structuredClone(frozenMap),wave4SlayerElevatedTerrainPolicy(frozenMap.board));
    assert.equal(state.officialReleaseRangedSightProjection,'signed_compound_ramp_v1');
    ports.push('ramp-east:incline:top');
    const locations={slayer:[45.3],friendly:[40.77,37.5],attacker:[50.3]};
    for(const piece of state.pieces)for(const [index,model] of piece.models.entries()){
      Object.assign(model,{xInches:locations[piece.id][index],yInches:19.967});
      const {elevation,supportTerrainIds,adjacentAccessPointIds}=deriveOfficialModelSurfacePlacementV2(state,
        {pieceId:piece.id,modelId:model.id});
      assert.equal(elevation,piece.id==='friendly'?'high':'mid');
      Object.assign(model,{elevation,supportTerrainIds,adjacentAccessPointIds});
    }
  }else if(surface){
    const down=surface==='descending';
    const through=surface==='through';
    const rect=(minXMilliInches,maxXMilliInches,minYMilliInches,maxYMilliInches)=>({
      shape:'axis_aligned_rectangle',minXMilliInches,maxXMilliInches,minYMilliInches,maxYMilliInches,
    });
    const tier=(id,size,footprint)=>({...createOfficialTerrainPieceV1({
      id,size,footprint,terrainKind:'ordinary',standableHorizontalSurface:true,
    }),elevationSurface:true});
    const platform=tier('seek-high',3,through?rect(11750,16250,8000,25000):rect(mid?16000:13000,33500,8000,25000));
    state.board.terrain=[platform];
    const port=(accessPointId,footprint,connects)=>({accessPointId,footprint,connects});
    const top=port('seek-high-port',through?rect(11750,12500,11000,13000)
      :mid?rect(15800,16200,11000,13000):rect(13000,14000,11000,13000),
      [mid?'mid':'ground','high']);
    const entry=(terrain,access)=>({terrainId:terrain.id,terrainKind:terrain.terrainKind,
      adjacentElevationPairs:[access.connects],accessPoints:[access]});
    const entries=[entry(platform,top)];
    if(mid){
      const middle=tier('seek-mid',1,rect(13000,15999,8000,25000));
      const bottom=port('seek-mid-port',rect(13000,14000,11000,13000),['ground','mid']);
      state.board.terrain.unshift(middle);
      entries.unshift(entry(middle,bottom));
      ports.push(bottom.accessPointId);
    }
    ports.push(top.accessPointId);
    if(through){
      const exit=port('seek-high-exit',rect(15600,16250,11000,13000),['ground','high']);
      entries[0].accessPoints.push(exit);
      ports.push(exit.accessPointId);
    }
    state.board.specialTerrainAgreement=createOfficialSpecialTerrainAgreementV1({terrainEntries:entries});
    // Follow the room factory's shared gate projection for Move and engagement.
    state.board.accessPoints=state.board.specialTerrainAgreement.terrainEntries.flatMap(row=>
      row.accessPoints.map(access=>({...access,id:access.accessPointId,terrainId:row.terrainId,
        connectsElevations:access.connects,trainingTruth:false})));
    state.officialHighGroundFinalPlacementPolicy=OFFICIAL_HIGH_GROUND_FINAL_PLACEMENT_POLICY_V13;
    for(const piece of state.pieces){
      const actor=piece.id==='slayer';
      const onHigh=!through&&actor===down;
      const x=actor?(down?18:10):(down?6.5:21);
      for(const [index,model] of piece.models.entries())Object.assign(model,{
        xInches:x+(actor||down?-1:1)*index*(model.baseWidthInches+0.12),
        yInches:piece.id==='attacker'?20:12,
        elevation:onHigh?'high':'ground',supportTerrainIds:onHigh?[platform.id]:[],
      });
    }
  }
  const friendly=state.pieces.find(row=>row.id==='friendly');
  friendly.damageMarker=8;Object.assign(friendly.models[0],{damage:8,remainingWounds:1});
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-seek-'+id,coherencyRangeForPiece:piece=>
    projectOfficialHorizontalCoherencyV1(state.officialCharacteristicStatusFamilySourceBundle,state,
      {pieceId:piece.id}).horizontalCoherencyMilliInches});
  const caseDirectory=path.join(directory,id+(attempt>1?'-'+attempt:'')),roomId='wave4-slayer-seek-'+path.basename(caseDirectory);
  const bound=await bindWave4TurretRoom({inputs,state,directory:caseDirectory,sourceDefinitionIds:ids,
    characteristicRuntimeDefinitionIds:[squadron],runtimeOptions:{includeRanged:true,includeArmourChoices:true,
      includePrecisionChoices:true,weaponDefinitionIds:[weapon]},
    scenario:{kind:'wave4_seek_bloodshed_after_supply_loss',declaredInitialPositions:true,declaredInitialDamage:true,fullMatchAdmission:false}});
  const {runtime}=bound,native=bound.open();
  let final;
  let chosenMove;
  try{
    const credentials=await native.create(roomId,bound.authority);
    const shot=await commitWave3RangedBatchV1({directory:caseDirectory,native,runtime,roomId,credentials,
      attackerSideKey:'player2',attackerPieceId:'attacker',targetPieceId:'friendly',weaponName:'Autocannon',
      operationKey:'shot',selectPoolParameters:timingParameters});
    if(shot.event.currentSupplyBefore===shot.event.currentSupplyAfter){
      assert.equal(shot.after.envelope.state.pendingOfficialReactionWindow,undefined);
      noLossRooms.push(roomId);
      continue;
    }
    assert.deepEqual([shot.event.currentSupplyBefore,shot.event.currentSupplyAfter],lastModel?[1,0]:[2,1]);
    if(lastModel)assert.equal(shot.after.envelope.state.pieces.find(row=>row.id==='friendly').isDestroyed,true);
    let offered=false;
    for(let step=0;step<4;step++){
      const head=await native.store.loadRoom(roomId),world=head.envelope.state;
      if(!world.pendingOfficialReactionWindow)break;
      const menu=runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
      const seek=menu.parameterDomains.find(row=>row.definitionId===definitionId
        &&unwrap(row).parameterSchema.paymentCardInstanceIds.const.length===1);
      if(seek)offered=true;
      const selected=use&&seek||menu.parameterDomains.find(row=>row.actionType==='pass_reaction_family_window');
      assert.ok(selected);
      const raw=unwrap(selected);
      let parameters={};
      if(selected===seek){
        const form=describeNativeActionFormV1(selected);
        assert.equal(form.supported,true);
        assert.deepEqual(form.fields.targetUnitId.enum,['friendly']);
        const loss=raw.constraints.friendlySupplyLosses.find(row=>row.unitId==='friendly');
        chosenMove=directed?loss.seekMoves.find(move=>move.detour===Boolean(detour)):loss.seekMove;
        assert.ok(chosenMove,'SEEK_SELECTED_GEOMETRY_REQUIRED:'+id);
        if(multiple&&detour){
          const leaderId=state.pieces.find(row=>row.id==='slayer').models[0].id;
          assert.ok(loss.seekMoves.every(move=>move.canonicalParameters.leadingModelId===leaderId));
        }
        if(terrain){
          const routes=loss.seekMoves;
          const ends=routes.map(move=>move.canonicalParameters.path.at(-1));
          assert.ok(routes.every(move=>move.detour));
          assert.equal(new Set(ends.map(point=>point.xMilliInches)).size,1);
          assert.equal(new Set(ends.map(point=>Math.sign(point.yMilliInches-12000))).size,multiple?1:2);
        }
        if(surface){
          assert.deepEqual(chosenMove.canonicalParameters.elevationTransitions.map(row=>row.accessPointId),ports);
          if(premade)assert.equal(world.pieces.find(row=>row.id==='friendly').models[1].isOnField,true);
          const actor=world.pieces.find(row=>row.id==='slayer');
          const reference=world.pieces.find(row=>row.id==='friendly');
          const noAccess={...world,pieces:world.pieces.map(piece=>({...piece,
            models:piece.models.map(model=>({...model,adjacentAccessPointIds:[]}))})),board:{...world.board,
            accessPoints:[],
            specialTerrainAgreement:createOfficialSpecialTerrainAgreementV1({terrainEntries:
              world.board.specialTerrainAgreement.terrainEntries.map(row=>({...row,accessPoints:[]}))})}};
          assert.deepEqual(enumerateOfficialSeekBloodshedMovesV2(noAccess,actor,reference),[]);
          assert.deepEqual(enumerateOfficialSeekBloodshedMovesV2({...world,
            officialSlayerDirectedActionsPolicy:OFFICIAL_SLAYER_COMPOUND_TERRAIN_POLICY},actor,reference),[]);
        }
        if(lastModel)assert.deepEqual(chosenMove.lastOnFieldModels.map(({xInches,yInches})=>({xInches,yInches})),[{xInches:19,yInches:12}]);
        const compiled=compileNativeActionFormValuesV1(form,{targetUnitId:'friendly',
          ...(directed?{seekBloodshedMoveHash:chosenMove.spatialPlanHash}:{})});
        assert.equal(compiled.complete,true);
        assert.deepEqual(compiled.parameters.paymentCardInstanceIds,raw.parameterSchema.paymentCardInstanceIds.const);
        parameters=compiled.parameters;
      }
      await native.commit({roomId,credential:credentials[selected.sideKey],operationKey:'reaction-'+step,
        select:row=>row.domainId===selected.domainId,parameters:()=>parameters});
    }
    assert.equal(offered,true);
    final=await native.store.loadRoom(roomId);
    const settled=final.envelope.state,slayer=settled.pieces.find(row=>row.id==='slayer');
    if(!directed)assert.equal(slayer.models[0].xInches,use?18:10);
    else{
      const leader=slayer.models.find(row=>row.id===chosenMove.canonicalParameters.leadingModelId);
      const last=chosenMove.canonicalParameters.path.at(-1);
      assert.equal(Math.round(leader.xInches*1000),last.xMilliInches);
      assert.equal(Math.round(leader.yInches*1000),last.yMilliInches);
      assert.equal(chosenMove.detour,Boolean(detour));
      assert.equal(chosenMove.canonicalParameters.placements.length,multiple?1:0);
      if(premade){
        assert.equal(chosenMove.distanceMilliInches,4651);
        assert.equal(leader.elevation,'high');
        assert.ok(leader.supportTerrainIds.length&&leader.supportTerrainIds.every(id=>id.startsWith('ramp-east::platform:')));
        assert.deepEqual(settled.officialCompetitiveMapRoomFreeze,
          JSON.parse(JSON.stringify(state.officialCompetitiveMapRoomFreeze)));
      }else if(surface){
        assert.equal(chosenMove.distanceMilliInches,surface==='descending'?8000:multiple?4000:8000);
        assert.equal(leader.elevation,surface==='ascending'?'high':'ground');
        assert.deepEqual(leader.supportTerrainIds,surface==='ascending'?['seek-high']:[]);
        if(multiple)assert.ok(slayer.models.every(row=>row.elevation==='high'&&row.supportTerrainIds.includes('seek-high')));
      }else assert.ok(detour?chosenMove.canonicalParameters.path.length>2:lastModel||leader.xInches<14);
      if(terrain)assert.ok(chosenMove.canonicalParameters.path.some(point=>Math.abs(point.yMilliInches-12000)>400));
      if(multiple&&detour)assert.ok(Math.abs(chosenMove.distanceMilliInches-4000)<=1);
      else if(lastModel)assert.ok(leader.xInches>15&&leader.xInches<19);
      else if(!surface)assert.ok(detour?Math.abs(chosenMove.distanceMilliInches-8000)<=1:chosenMove.distanceMilliInches<4000);
    }
    assert.equal(slayer.activatedPhases.movement,false);
    assert.equal(slayer.activatedPhases.assault,false);
    assert.equal(settled.activeSideKey,'player2');
    assert.equal(settled.pendingOfficialReactionWindow,undefined);
    assert.equal(settled.officialFriendlySupplyLossReactions,undefined);
    if(surface)assert.doesNotThrow(()=>runtime.enumerate(settled,{matchBinding:final.envelope.matchBinding}));
  }finally{native.close();}
  const cold=bound.open({readOnly:true});
  try{
    await cold.restoreDependencies(roomId,bound.authority);
    const saved=await cold.store.loadReplayBundle(roomId);
    const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
    assert.equal(replay.ok,true);
    assert.deepEqual(replay.envelope,final.envelope);
    const events=journal.flatMap(row=>row.events);
    const movements=events.filter(row=>row.seekBloodshedAuthorization);
    const payments=events.filter(row=>row.type==='reaction_resource_paid');
    assert.equal(movements.length,use?1:0);
    assert.equal(payments.length,use?1:0);
    if(use){
      assert.equal(payments[0].resourceType,'PE');
      assert.equal(payments[0].resourceCost,1);
      assert.equal(payments[0].exhaustedCardInstanceIds.length,1);
      assert.equal(movements[0].seekBloodshedAuthorization.targetPieceId,'friendly');
    }
    results.push({id,roomId,directoryRef:path.relative(root,caseDirectory),signedActions:journal.length,
      nativeSupplyLoss:true,...(terrain?{terrainId:'seek-wall',terrainFootprint:state.board.terrain.find(row=>row.id==='seek-wall').footprint}:{}),
      ...(compound?{secondaryTerrainFootprint:state.board.terrain.at(-1).footprint}:{}),
      ...(surface?{position:chosenMove.canonicalParameters.path.at(-1),accessPointIds:ports,
        placements:chosenMove.canonicalParameters.placements,noAccessRejected:true,previousPolicyPreserved:true,
        nextLegalSpaceVerified:true}:{}),
      ...(premade?{premadeSeedId:frozenMap.officialCompetitiveMapRoomFreeze.seedId,
        roomFreezeHash:frozenMap.officialCompetitiveMapRoomFreeze.roomFreezeHash,
        rangedSightProjection:state.officialReleaseRangedSightProjection,fullRosterScopeBound:true}:{}),
      ...(directed?{detour:Boolean(detour),modelsMoved:multiple?2:1,waypoints:chosenMove.canonicalParameters.path.length,
        distanceMilliInches:chosenMove.distanceMilliInches,
        ...(lastModel?{destroyedFriendlyReference:{xInches:19,yInches:12}}:{})}
        :{movedInches:use?8:0}),
      psionicEnergyPaid:use?1:0,readOnlyColdReplay:true,stateHash:final.envelope.stateHash});
    console.log(JSON.stringify(results.at(-1)));
  }finally{cold.close();}
}
assert.deepEqual(results.map(row=>row.id),selectedScenarios.map(row=>row.id),'Actual supply loss fixtures must settle');
const version=elevated?'v7':compoundTerrain?'v6':formationTerrain?'v5':terrainDirections?'v4':certified?'v3':directed?'v2':'v1';
await atomicWrite(only?path.join(directory,'result.public.json')
  :path.join(root,'docs/development/wave4/evidence/slayer-seek'+(premade?'-standard6':directed?'-'+version:'')+'.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_slayer_seek_'+version,
  status:'passed_scoped',definitionId,results,noLossRooms,...(premade?{premadeRamp:true}:{}),
  ...(directed?{}:{singleModelStraightFullSpeedOnly:true}),
  clientFormChoiceVerified:true,fullMatchAdmission:false,modelCalls:0,trainingTruth:false,
},null,2)+'\n');
