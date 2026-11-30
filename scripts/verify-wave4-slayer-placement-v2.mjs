import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWave4ReaverInputs } from './compile-wave4-reaver.mjs';
import { compileWave4PvpDataCandidate } from './compile-wave4-pvp-data-candidate.mjs';
import { createWave4TurretRoundScene } from './support/wave4-turret-round-v1.mjs';
import { bindWave4TurretRoom } from './support/wave4-turret-room-v1.mjs';
import { declareWave3EngineeringCoherencyV1 } from './support/wave3-room-boundary-fixture-v1.mjs';
import { createOfficialReleaseRosterStateV2 } from '../packages/product-composition/official-release-roster-state-v2.mjs';
import { OFFICIAL_BLOODSHARD_BLINK_ID, OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY, OFFICIAL_SLAYER_CERTIFIED_DIRECTIONS_POLICY,
  OFFICIAL_SLAYER_TERRAIN_DIRECTIONS_POLICY, OFFICIAL_SLAYER_FORMATION_TERRAIN_POLICY,
  OFFICIAL_SLAYER_COMPOUND_TERRAIN_POLICY, OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY, OFFICIAL_SLAYER_MEASURED_DIRECTIONS_POLICY,
  officialSlayerFormationTerrainV1, projectOfficialBloodshardBlinkRateV1 }
  from '../packages/product-composition/official-slayer-bloodshard-v1.mjs';
import { createOfficialModelBaseFootprintV1, evaluateOfficialPhysicalFootprintRelationV1 }
  from '../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
import { measureOfficialRoundFormationBoundV1 } from '../packages/rule-atoms/official-round-formation-bound-v1.mjs';
import { createOfficialTerrainPieceV1 } from '../packages/rule-atoms/official-terrain-los-rules-kernel-v1.mjs';
import { atomicWrite } from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const measuredTarget=process.argv.includes('--measured-target');
const rectangularBlockers=measuredTarget||process.argv.includes('--rectangular-blockers');
const rectangularTarget=measuredTarget||process.argv.includes('--rectangular-target');
const mixedBlockers=process.argv.includes('--mixed-blockers');
const diagonalBlockers=mixedBlockers||process.argv.includes('--diagonal-blockers');
assert.ok(!diagonalBlockers||rectangularBlockers);
assert.ok(!rectangularTarget||(rectangularBlockers&&!diagonalBlockers));
function rotateFixturePoint(xInches,yInches){
  const x=xInches-11,y=yInches-12,scale=Math.SQRT1_2;
  return {xInches:11+(x-y)*scale,yInches:12+(x+y)*scale};
}
const inputs=rectangularBlockers
  ?await compileWave4PvpDataCandidate(root,{includeBattlefieldAssets:true})
  :await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const {state:base}=createWave4TurretRoundScene(inputs);
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/reaver/slayer-placement-'));
const blink='unit:slayer__stalker_/blink-movement-phase@1';
const phase='card:warp_prism/phase-any@1';
const squadron='unit:slayer__stalker_/squadron-any-phase@1';
const characteristicDefinitionIds=[OFFICIAL_BLOODSHARD_BLINK_ID,squadron];
const ids=[...characteristicDefinitionIds,blink,phase];
const side=(sideKey,faction,cards,id,key,compositionKind)=>({sideKey,scaleId:'Standard',mineralBudget:2000,
  factionRecordKey:'tactical_cards:'+faction,tacticalCardRecordKeys:cards.map(card=>'tactical_cards:'+card),
  units:[{unitInstanceId:id,recordKey:'army_units:'+key,compositionKind,upgrades:[]}]});
const rows=[];
const compoundTerrain=measuredTarget||process.argv.includes('--compound-terrain');
const elevated=process.argv.includes('--elevated');
if(elevated)assert.equal(compoundTerrain,true);
if(rectangularBlockers)assert.ok(compoundTerrain&&!elevated);
const formationTerrain=compoundTerrain||process.argv.includes('--formation-terrain');
const terrainDirections=formationTerrain||process.argv.includes('--terrain-directions');
const certified=terrainDirections||process.argv.includes('--certified-directions');
const policy=measuredTarget?OFFICIAL_SLAYER_MEASURED_DIRECTIONS_POLICY:rectangularBlockers?OFFICIAL_SLAYER_ELEVATED_DIRECTIONS_POLICY:compoundTerrain?OFFICIAL_SLAYER_COMPOUND_TERRAIN_POLICY
  :formationTerrain?OFFICIAL_SLAYER_FORMATION_TERRAIN_POLICY
  :terrainDirections?OFFICIAL_SLAYER_TERRAIN_DIRECTIONS_POLICY
  :certified?OFFICIAL_SLAYER_CERTIFIED_DIRECTIONS_POLICY:OFFICIAL_SLAYER_DIRECTED_ACTIONS_POLICY;
const blockerCaseName=measuredTarget?'measured-target':rectangularTarget?'rectangular-target'
  :mixedBlockers?'mixed-blockers':diagonalBlockers?'diagonal-blockers':'rectangular-blockers';
const cases=rectangularBlockers ? [{definitionId:phase,caseName:'warp-prism-'+blockerCaseName}] : elevated
  ?[{definitionId:blink,caseName:'blink-elevated'}]
  :[{definitionId:blink,caseName:'blink'},{definitionId:phase,caseName:'warp-prism'}];
if(mixedBlockers||rectangularTarget)cases.push({definitionId:blink,caseName:'blink-'+blockerCaseName});
if(certified&&!elevated&&!rectangularBlockers)cases.push({definitionId:blink,caseName:'blink-constrained',constrained:true});
if(formationTerrain&&!elevated&&!rectangularBlockers)cases.push({definitionId:phase,caseName:'warp-prism-terrain-formation',terrainFormation:true});
const only=process.argv.find(arg=>arg.startsWith('--case='))?.slice(7);
const selected=cases.filter(row=>!only||row.caseName===only);
assert.ok(selected.length);
for(const {definitionId,caseName,constrained,terrainFormation} of selected){
  const roomId='wave4-slayer-multi-'+caseName;
  const dir=path.join(directory,caseName);
  const friendly=side('player1','tal_darim',constrained?['forge','forge','forge','warp_prism']:['forge','warp_prism'],
    'slayer','slayer__stalker_','large');
  if(constrained)for(const unitInstanceId of ['north','south']){
    friendly.units.push({unitInstanceId,recordKey:'army_units:slayer__stalker_',compositionKind:'small',upgrades:[]});
  }
  const enemy=measuredTarget?side('player2','terran_armed_forces',['armory'],'target','goliath','small'):rectangularBlockers?side('player2','zerg_swarm',['accelerating_creep','hatchery','hive'],'target','ravager','small')
    :side('player2','terran_armed_forces',['armory'],'target','goliath','small');
  if(rectangularBlockers)enemy.units.push({unitInstanceId:'blocker',recordKey:measuredTarget?'army_units:raven':'army_units:hydralisk',compositionKind:'small',upgrades:[]});
  const {state:roster}=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:ids,
    characteristicDefinitionIds,relocationDefinitionIds:[blink,phase],
    includeAbilitySourcePhases:true,includeMelee:true,includeCharacteristicConsumers:true,canonicalResourceTypes:true,
    candidatesBySide:{player1:friendly,player2:enemy}});
  const state={...roster,board:structuredClone(base.board),engagementScale:base.engagementScale,
    armyBuildingEngagementScale:base.armyBuildingEngagementScale,officialModelGapTransitPolicy:base.officialModelGapTransitPolicy,
    officialMissionRuntimeDescriptor:base.officialMissionRuntimeDescriptor,supplyLossLedger:base.supplyLossLedger,
    officialSlayerDirectedActionsPolicy:policy,
    round:1,phase:'movement',stage:'activation_phases',activeSideKey:'player1',firstPlayerSideKey:'player1',
    phaseFirstActorByRound:{'1:movement':{round:1,phase:'movement',chosenFirstActorSideKey:'player1'}},log:[]};
  for(const piece of state.pieces){
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
    for(const [index,model] of piece.models.entries())Object.assign(model,{isOnField:true,elevation:'ground_level',
      xInches:piece.id==='slayer'?(elevated?8:11):piece.id==='target'?(rectangularBlockers?20:16.7):piece.id==='blocker'?16.4:14.2,
      yInches:piece.id==='north'?15.5:piece.id==='south'?8.5:piece.id==='blocker'?10.9+index*2.2:12+index*3.27,
      ...(piece.id==='blocker'?{baseRotationDegrees:90}:{})});
    if(diagonalBlockers)for(const model of piece.models){
      Object.assign(model,rotateFixturePoint(model.xInches,model.yInches));
      if(piece.id==='blocker')model.baseRotationDegrees=135;
    }
    if(mixedBlockers&&piece.id==='blocker'){
      Object.assign(piece.models[1],{xInches:13.4,yInches:16.8,baseRotationDegrees:130});
    }
    if(rectangularTarget&&piece.id==='blocker')for(const [index,model] of piece.models.entries()){
      Object.assign(model,{xInches:20,yInches:12+index*2.2});
    }
    if(rectangularTarget&&piece.id==='target')Object.assign(piece.models[0],{xInches:28,yInches:20});
  }
  const startingTerrain=mixedBlockers||rectangularTarget?officialSlayerFormationTerrainV1(state,'place'):[];
  if(terrainFormation||mixedBlockers||rectangularTarget){
    const wall=createOfficialTerrainPieceV1({id:'formation-wall',terrainKind:'impassable',size:4,
      footprint:{shape:'axis_aligned_rectangle',...(mixedBlockers
        ?{minXMilliInches:13882,maxXMilliInches:14082,minYMilliInches:8825,maxYMilliInches:9825}
        :{minXMilliInches:14000,maxXMilliInches:14100,minYMilliInches:8000,maxYMilliInches:20000})}});
    state.board.terrain.push({...wall,elevationSurface:wall.standableHorizontalSurface});
  }
  if(elevated){
    const platform=createOfficialTerrainPieceV1({id:'formation-platform',terrainKind:'ordinary',size:3,
      standableHorizontalSurface:true,footprint:{shape:'axis_aligned_rectangle',
        minXMilliInches:10000,maxXMilliInches:15100,minYMilliInches:8000,maxYMilliInches:20000}});
    state.board.terrain.push({...platform,elevationSurface:true});
  }
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:roomId,coherencyRangeForPiece:piece=>piece.id==='slayer'?4000:3000});
  const bound=await bindWave4TurretRoom({inputs,state,directory:dir,sourceDefinitionIds:ids,
    characteristicRuntimeDefinitionIds:characteristicDefinitionIds,humanConfirmed:true,
    runtimeOptions:{includeRanged:true,includeMelee:true,includeArmourChoices:true,includePrecisionChoices:true},
    scenario:{kind:'wave4_slayer_direct_place_multimodel',declaredInitialPositions:true,fullMatchAdmission:false}});
  const {runtime}=bound,native=bound.open();
  let final;
  let formationLowerBoundMilliInches;
  let mixedBlockerBounds;
  let unobstructedLowerBoundMilliInches;
  let placedFollowerTargetGapMilliInches;
  const markedTargetId=rectangularTarget?'blocker':'target';
  try{
    const seats=await native.create(roomId,bound.authority);
    const head=await native.store.loadRoom(roomId);
    const menu=runtime.enumerate(head.envelope.state,{matchBinding:head.envelope.matchBinding});
    const domain=menu.parameterDomains.find(row=>row.definitionId===definitionId&&row.pieceId==='slayer');
    assert.ok(domain,'SLAYER_PLACE_DOMAIN_REQUIRED:'+caseName);
    let raw=domain;
    while(raw.sourceDomain)raw=raw.sourceDomain;
    assert.deepEqual(raw.parameterSchema.bloodshardTargetUnitId.enum,rectangularBlockers?['blocker','target']:['target']);
    const slayer=state.pieces.find(row=>row.id==='slayer'),[leader,follower]=slayer.models;
    const targetPiece=state.pieces.find(row=>row.id===markedTargetId),[target]=targetPiece.models;
    assert.ok(targetPiece.models.every(model=>model.baseShape===(measuredTarget?'measured_contour':rectangularTarget?'rectangle':'round')));
    const radius=(follower.baseWidthInches+target.baseWidthInches)*500+1002;
    const point=(modelId,xMilliInches,yMilliInches)=>({modelId,xMilliInches,yMilliInches,rotationDegrees:0,
      ...(elevated?{elevation:'high',supportTerrainIds:['formation-platform']}:{})});
    const fixed={leadingModelId:leader.id,bloodshardTargetUnitId:markedTargetId,
      ...(raw.parameterSchema.paymentCardInstanceIds?{paymentCardInstanceIds:raw.parameterSchema.paymentCardInstanceIds.enum[0]}:{})};
    const diagonalLead=rotateFixturePoint(11.714,12);
    const leadPoint=diagonalBlockers
      ?point(leader.id,Math.round(diagonalLead.xInches*1000),Math.round(diagonalLead.yInches*1000))
      :point(leader.id,elevated||rectangularBlockers?11700:12200,12000);
    const accepts=(parameters)=>runtime.instantiate(head.envelope.state,domain,parameters);
    const candidates=[];
    let roundOnlyLowerBound, distanceToTarget;
    for(let degrees=135;degrees<=165&&!constrained&&!terrainFormation&&!rectangularBlockers;degrees+=0.2){
      const angle=degrees*Math.PI/180;
      candidates.push(point(follower.id,Math.round(16700+radius*Math.cos(angle)),Math.round(12000+radius*Math.sin(angle))));
    }
    if(constrained||terrainFormation||rectangularBlockers){
      const footprint=(piece,model,position)=>createOfficialModelBaseFootprintV1({
        piece,model,position,dataBundle:state.officialModelBaseGeometryDataBundle,
      });
      const targets=targetPiece.models.map(model=>footprint(targetPiece,model));
      const targetGap=left=>Math.min(...targets.map(right=>evaluateOfficialPhysicalFootprintRelationV1({left,right})
        .minimumSeparationMilliInches));
      const geometry={leader:footprint(slayer,leader,leadPoint),
        follower:footprint(slayer,follower),targets,coherencyRangeMilliInches:raw.constraints.coherencyRangeMilliInches,
        blockers:state.pieces.filter(row=>row.id!=='slayer').flatMap(piece=>piece.models.map(model=>({
          footprint:footprint(piece,model),minimumGapMilliInches:piece.sideKey!==slayer.sideKey?1002:0,
        })))};
      if(rectangularBlockers&&!measuredTarget)assert.equal(geometry.blockers.filter(row=>row.footprint.shape==='rectangle').length,2);
      const terrainRectangles=officialSlayerFormationTerrainV1(state,'place');
      const boundInput={...geometry,terrainRectangles,includeRectangularBases:rectangularBlockers,includeMeasuredBases:measuredTarget};
      const certificate=measureOfficialRoundFormationBoundV1(boundInput);
      assert.ok(certificate?.lowerBoundMilliInches>1003);
      if(mixedBlockers){
        assert.equal(terrainRectangles.length,startingTerrain.length+1);
        const withoutRotation=rotation=>measureOfficialRoundFormationBoundV1({...boundInput,
          blockers:geometry.blockers.filter(row=>row.footprint.shape!=='rectangle'||row.footprint.rotationDegrees!==rotation),
        }).lowerBoundMilliInches;
        mixedBlockerBounds={
          withoutWall:measureOfficialRoundFormationBoundV1({...boundInput,terrainRectangles:startingTerrain}).lowerBoundMilliInches,
          withoutBaseAt130Degrees:withoutRotation(130),
          withoutBaseAt135Degrees:withoutRotation(135),
        };
        assert.ok(Object.values(mixedBlockerBounds).every(lower=>lower+100<certificate.lowerBoundMilliInches));
      }
      if(rectangularTarget){
        assert.equal(terrainRectangles.length,startingTerrain.length+1);
        unobstructedLowerBoundMilliInches=measureOfficialRoundFormationBoundV1({...boundInput,
          terrainRectangles:startingTerrain}).lowerBoundMilliInches;
        assert.ok(certificate.lowerBoundMilliInches>unobstructedLowerBoundMilliInches+100);
        roundOnlyLowerBound=Math.max(1002,targetGap(geometry.leader)-geometry.coherencyRangeMilliInches);
      }else if(terrainFormation||rectangularBlockers){
        roundOnlyLowerBound=measureOfficialRoundFormationBoundV1(geometry).lowerBoundMilliInches;
        assert.ok(certificate.lowerBoundMilliInches>roundOnlyLowerBound+100);
      }
      if(rectangularBlockers)distanceToTarget=placement=>targetGap(footprint(slayer,follower,placement));
      formationLowerBoundMilliInches=certificate.lowerBoundMilliInches;
      candidates.push(point(follower.id,11098,14950));
      const offsets=diagonalBlockers?[-3,-2,-1,0,1,2,3]:rectangularBlockers?[-2,-1,0,1,2]:[-1,0,1];
      for(const candidate of certificate.closestPoints){
        for(const dx of offsets)for(const dy of offsets){
          candidates.push(point(follower.id,candidate.xMilliInches+dx,candidate.yMilliInches+dy));
        }
      }
    }
    let witness,lastRejected;
    for(const trailing of candidates){
      const parameters={...fixed,placements:[leadPoint,trailing]};
      try{accepts(parameters);witness=parameters;break;}
      catch(error){
        if(elevated&&/^RELOCATION_TERRAIN_(SUPPORT_MISMATCH|ENDPOINT_UNSUPPORTED)/u.test(error.message))continue;
        if(!/COHERENCY|GEOMETRY|BLOODSHARD|RELOCATION_ENEMY_GAP_REQUIRED/u.test(error.message))throw error;
        lastRejected=error.message;
      }
    }
    assert.ok(witness,'SLAYER_PLACE_FORMATION_WITNESS_REQUIRED:'+caseName+':'+lastRejected);
    if(rectangularBlockers){
      placedFollowerTargetGapMilliInches=distanceToTarget(witness.placements[1]);
      assert.ok(placedFollowerTargetGapMilliInches>Math.max(roundOnlyLowerBound,...Object.values(mixedBlockerBounds||{}))+1);
    }
    assert.throws(()=>accepts({...witness,placements:[{...leadPoint,yMilliInches:leadPoint.yMilliInches+300},witness.placements[1]]}),/DIRECTLY_TOWARDS_REQUIRED/u);
    if(!elevated)assert.throws(()=>accepts({...witness,placements:[leadPoint,{...witness.placements[1],xMilliInches:witness.placements[1].xMilliInches-250}]}),
      /CLOSEST_FORMATION_REQUIRED/u);
    if(elevated)assert.throws(()=>accepts({...witness,placements:[{...leadPoint,elevation:'ground'},witness.placements[1]]}),
      /RELOCATION_TERRAIN_ELEVATION_MISMATCH/u);
    await native.commit({roomId,credential:seats.player1,operationKey:caseName,
      select:row=>row.domainId===domain.domainId,parameters:()=>witness});
    final=await native.store.loadRoom(roomId);
    const settled=final.envelope.state, actor=settled.pieces.find(row=>row.id==='slayer');
    assert.equal(projectOfficialBloodshardBlinkRateV1(settled,actor,markedTargetId),1);
    if(rectangularTarget)assert.equal(projectOfficialBloodshardBlinkRateV1(settled,actor,'target'),0);
    for(const model of actor.models){
      const placed=witness.placements.find(row=>row.modelId===model.id);
      assert.equal(Math.round(model.xInches*1000),placed.xMilliInches);
      assert.equal(Math.round(model.yInches*1000),placed.yMilliInches);
      if(elevated){
        assert.equal(model.elevation,'high');
        assert.deepEqual(model.supportTerrainIds,['formation-platform']);
      }
    }
  }finally{native.close();}
  const cold=bound.open({readOnly:true});
  try{
    await cold.restoreDependencies(roomId,bound.authority);
    const saved=await cold.store.loadReplayBundle(roomId);
    const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
    assert.equal(replay.ok,true);
    assert.deepEqual(replay.envelope,final.envelope);
    assert.ok(journal[0].events.some(row=>row.type==='bloodshard_blink_target_marked'));
    if(rectangularTarget)assert.ok(journal[0].events.some(row=>row.type==='bloodshard_blink_target_marked'
      &&row.targetPieceId===markedTargetId));
    rows.push({definitionId,roomId,modelsPlaced:2,signedActions:journal.length,stateHash:final.envelope.stateHash,
      directoryRef:path.relative(root,dir),readOnlyColdReplay:true,
      ...(elevated?{elevationTransition:['ground','high'],supportTerrainIds:['formation-platform']}:{}),
      ...(constrained||terrainFormation||rectangularBlockers?{formationLowerBoundMilliInches}:{}),
      ...(rectangularTarget?{targetRecordKey:measuredTarget?'army_units:raven':'army_units:hydralisk',targetModels:state.pieces.find(piece=>piece.id===markedTargetId).models.length,targetBaseRotationDegrees:90,
        impassableTerrainId:'formation-wall',unobstructedLowerBoundMilliInches,placedFollowerTargetGapMilliInches}:{}),
      ...(rectangularBlockers&&!rectangularTarget?{rectangularBlockerRecordKey:'army_units:hydralisk',rectangularBlockerModels:2,
        ...(mixedBlockers?{rectangularBlockerRotationsDegrees:[130,135],impassableTerrainId:'formation-wall',mixedBlockerBounds}
          :diagonalBlockers?{rectangularBlockerRotationDegrees:135}:{})}:{})});
    console.log(JSON.stringify(rows.at(-1)));
  }finally{cold.close();}
}
const version=measuredTarget?'v8':rectangularBlockers?'v7':compoundTerrain?'v6':formationTerrain?'v5':terrainDirections?'v4':certified?'v3':'v2';
await atomicWrite(only?path.join(directory,'result.public.json')
  :path.join(root,'docs/development/wave4/evidence/slayer-placement-'+(rectangularBlockers?blockerCaseName:elevated?'elevated':version)+'.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_slayer_placement_'+version,status:'passed_scoped',results:rows,fullMatchAdmission:false,modelCalls:0,
},null,2)+'\n');
