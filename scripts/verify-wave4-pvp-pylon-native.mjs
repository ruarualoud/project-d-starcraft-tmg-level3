import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileWave4PvpDataCandidate} from './compile-wave4-pvp-data-candidate.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {declareWave3EngineeringCoherencyV1,openWave3EngineeringStoreV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {WAVE4_PVP_PYLON_DEFINITIONS,WAVE4_PVP_TURRET_DEFINITIONS,WAVE4_RESERVE_AURA_ABILITY_SCOPE,
  createWave4PvpScopedTableV1,wave4PvpPylonEntryWitness}
  from './support/wave4-pvp-scoped-table-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {refreshOfficialReleaseRosterDerivedStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {inspectOfficialAutoTurretOverwatchShotV1} from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import {enumerateOfficialSelectedRosterSpatialActionsV1,instantiateOfficialSelectedRosterSpatialActionV1} from '../packages/product-composition/official-selected-roster-spatial-action-runtime-v1.mjs';
import {OFFICIAL_PROXY_PYLON_DEFINITION_ID}
  from '../packages/rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=async file=>JSON.parse(await fs.readFile(path.join(root,file),'utf8'));
const webRef='docs/development/wave4/evidence/pvp-tal-darim-pylon-release-selection-web.public.json';
const [web,terrainCase,inputs,setups]=await Promise.all([read(webRef),read('docs/development/wave4/evidence/tal-darim-variants.public.json'),
  compileWave4PvpDataCandidate(root),loadWave3HumanMatchSetupsV1(root)]);
const originalDir=path.join(web.directoryRef,'rooms',web.roomId);
const [{recipes},{state:terrainSource}]=await Promise.all([
  read(originalDir+'/lineup-source.json'),read(terrainCase.directoryRef+'/authority.json'),
]);
const setup=setups.find(row=>row.scale==='Standard');
const roomId='wave4-pvp-pylon-native-v17';
const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
  roomId,recipes,mapConfiguration:wave3HumanMapConfiguration(setup),missionRecordKey:web.mapBinding.missionRecordKey,
  deploymentRecordKey:web.mapBinding.deploymentRecordKey,armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
const candidates=Object.entries(recipes).map(([sideKey,recipe])=>({...recipe,sideKey,scaleId:'Standard',mineralBudget:2000,
  units:recipe.units.map(({upgradeNames,...unit})=>({...unit,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}));
const scope=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_RESERVE_AURA_ABILITY_SCOPE});
const policy=scope.state.officialSpatialAuraScope;
assert.equal(policy,'battlefield_only_v1');
const {conduit,overwatch}=WAVE4_PVP_PYLON_DEFINITIONS;
const incident={roomId:'wave4-pvp-pylon-native-v16',directoryRef:'build/wave4-web/tal-darim-variants/pylon-pvp-v16-dcjjVw'};
const legacyStore=openWave3EngineeringStoreV1({directory:path.join(root,incident.directoryRef),filename:'room.sqlite',readOnly:true});
try{
  const {stateRevision,envelope}=await legacyStore.loadRoom(incident.roomId);
  assert.equal(stateRevision,26);
  assert.equal(envelope.state.officialSpatialAuraScope,undefined);
  const target=envelope.state.pieces.find(row=>row.unitId==='zealot');
  const legacy=enumerateOfficialSelectedRosterSpatialActionsV1(envelope.state,{sideKey:target.sideKey,includeDisabled:true});
  const oldDeploy=legacy.candidates.find(row=>row.pieceId===target.id&&row.actionType==='deploy');
  assert.equal(oldDeploy?.disabledReason,'MODEL_BASE_GEOMETRY_TARGET_UNIT_INVALID');
  const repaired=enumerateOfficialSelectedRosterSpatialActionsV1({...envelope.state,officialSpatialAuraScope:policy},{sideKey:target.sideKey});
  const deploy=repaired.parameterDomains.find(row=>row.pieceId===target.id&&row.actionType==='deploy');
  assert.ok(deploy?.constraints.entrySegments.some(row=>row.definitionId===conduit));
  assert.equal((await legacyStore.loadRoom(incident.roomId)).envelope.stateHash,envelope.stateHash);
  Object.assign(incident,{revision:stateRevision,stateHash:envelope.stateHash,legacyRuleCode:oldDeploy.disabledReason,
    pylonDeploymentRestored:true});
}finally{legacyStore.close();}
await atomicWrite(path.join(root,'docs/development/wave4/evidence/pvp-reserve-aura-regression.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_pvp_reserve_aura_regression_v1',status:'verified_against_signed_v16_checkpoint',
  abilityScope:WAVE4_RESERVE_AURA_ABILITY_SCOPE,spatialAuraScope:policy,incident,sourceHeldDefinitions:39,fullMatchAdmission:false,modelCalls:0,
},null,2)+'\n');
let state={...scope.state,board:structuredClone(terrainSource.board)};
delete state.officialCompetitiveMapRoomFreeze;
const piece=(key)=>state.pieces.find(row=>row.officialUnitRecordKey==='army_units:'+key);
const slayer=piece('slayer__stalker_'),zealot=piece('zealot'),enemy=piece('goliath');
const setOnField=(unit,x,y)=> {
  Object.assign(unit,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:unit.models[0].id});
  unit.models.forEach((model,index)=>Object.assign(model,{isOnField:true,xInches:x,yInches:y+index*3.25,elevation:'ground_level'}));
};
setOnField(slayer,10,26);
setOnField(enemy,35,21);
state=refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state});
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-pvp-pylon-native-v17',
  coherencyRangeForPiece:unit=>unit.id===slayer.id?4000:undefined});

const prefix=path.join(root,'build/wave4-web/tal-darim-variants/pylon-pvp-v17-');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(prefix);
assert.ok(directory.startsWith(prefix));
console.log(JSON.stringify({directoryRef:path.relative(root,directory)}));
const bound=await bindWave4TurretRoom({inputs,...scope,state,directory,humanConfirmed:false,humanParameterConstraints:false,
  scenario:{...scope.scenario,kind:'wave4_pvp_pylon_conduit_and_overwatch',declaredInitialPositions:true,
    declaredInitialTerrain:true}});
const {runtime}=bound;
let final;
const native=bound.open();
try{
  const seats=await native.create(roomId,bound.authority);
  for(let step=0;step<50;step++){
    const head=await native.store.loadRoom(roomId),world=head.envelope.state;
    const side=world.activeSideKey;
    const generated=key=>world.pieces.find(row=>row.officialUnitRecordKey==='army_units:'+key);
    const pylon=generated('tal_darim_pylon'),turret=generated('infested_missile_turret');
    const firstActor=world.phase==='assault'?'player2':'player1';
    if(world.officialTalDarimPylonOverwatchHistory?.some(row=>row.outcome==='ranged_attack_completed')){
      assert.equal(world.pendingOfficialAutoTurretOverwatch,undefined);
      final=head;
      break;
    }
    const menu=runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
    const parent=world.pendingOfficialAutoTurretOverwatch;
    let domain,finite,parameters;
    if(world.phase==='movement'&&world.round===1){
      const definitionId=side==='player1'&&!pylon?OFFICIAL_PROXY_PYLON_DEFINITION_ID
        :side==='player2'&&!turret?WAVE4_PVP_TURRET_DEFINITIONS.set:null;
      domain=definitionId&&menu.parameterDomains.find(row=>row.definitionId===definitionId);
      if(domain){
        const position=side==='player1'?[18000,14000]:[27000,31000];
        const raw=domain.sourceDomain??domain;
        parameters={...timingParameters({parameterSchema:{...raw.parameterSchema,
          required:raw.parameterSchema.required.filter(name=>name!=='coordinate')}}),
          coordinate:{xMilliInches:position[0],yMilliInches:position[1]}};
      }else if(side==='player2'){
        domain=menu.parameterDomains.find(row=>row.actionType==='move'&&row.pieceId===enemy.id);
        if(domain)parameters={leadingModelId:enemy.leadingModelId,path:[{xMilliInches:30000,yMilliInches:21000,
          elevation:'ground',supportTerrainIds:[]}],placements:[]};
      }
    }else if(world.phase==='movement'&&side==='player1'&&world.pieces.find(row=>row.id===zealot.id).isInReserves){
      domain=menu.parameterDomains.find(row=>row.actionType==='deploy'&&row.pieceId===zealot.id);
      assert.ok(domain,'WARP_CONDUIT_DEPLOY_DOMAIN_REQUIRED');
      const witness=wave4PvpPylonEntryWitness(domain,(raw,parameters)=>
        instantiateOfficialSelectedRosterSpatialActionV1(world,raw,parameters));
      assert.equal(witness?.edge.sourcePieceId,pylon.id);
      parameters=witness.parameters;
    }else if(parent?.stage==='reaction'){
      domain=menu.parameterDomains.find(row=>row.definitionId===overwatch)
        ||menu.parameterDomains.find(row=>row.actionType==='pass_reaction_family_window');
    }else if(parent?.stage==='attack'){
      domain=menu.parameterDomains.find(row=>row.actionType==='ranged_attack'&&row.pieceId===pylon.id);
      if(domain)parameters={targetUnitId:enemy.id};
    }else if(world.phase==='assault'&&side==='player2'){
      domain=menu.parameterDomains.find(row=>row.actionType==='run'&&row.pieceId===enemy.id);
      if(domain){
        const probe=inspectOfficialAutoTurretOverwatchShotV1(world,{sourcePieceId:turret.id,targetPieceId:slayer.id});
        assert.equal(probe.ruleCode,world.round===1?'SPAWN_ROUND_ABILITY_LOCKED':'SELECTED_RANGED_TARGET_TAG_PROHIBITED');
        parameters={leadingModelId:enemy.leadingModelId,path:[{
          xMilliInches:world.round===1?28000:25500,yMilliInches:21000,elevation:'ground',supportTerrainIds:[]}],placements:[]};
      }
    }
    domain??=menu.parameterDomains.find(row=>row.parameterKind?.includes('pool_choice')||row.parameterKind?.includes('casualty')
      ||row.actionType==='finish_activation');
    if(!domain)finite=menu.candidates.find(row=>row.actionType==='choose_first_actor'
      &&row.sourceAction.chosenFirstActorSideKey===firstActor)
      ||menu.candidates.find(row=>row.actionType==='finish_ranged_attack_sequence')
      ||menu.candidates.find(row=>row.actionType==='pass')||menu.candidates[0];
    assert.ok(domain||finite,'PYLON_COMBINED_SUCCESSOR_REQUIRED:'+world.phase);
    await native.commit({roomId,credential:seats[(domain??finite).sideKey??side],operationKey:'step-'+head.stateRevision,
      ...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters??timingParameters(domain)}
        :{kind:'finite',select:row=>row.action.actionType===finite.actionType
          &&(finite.actionType!=='choose_first_actor'||row.action.sourceAction.chosenFirstActorSideKey===finite.sourceAction.chosenFirstActorSideKey)})});
    console.log(JSON.stringify({revision:head.stateRevision+1,phase:world.phase,side,type:(domain??finite).actionType}));
  }
  assert.ok(final);
}finally{native.close();}
const cold=bound.open({readOnly:true});
try{
  await cold.restoreDependencies(roomId,bound.authority);
  const bundle=await cold.store.loadReplayBundle(roomId);
  const journal=bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  const replay=cold.engine.replay({initialEnvelope:bundle.initialEnvelope,journal});
  assert.equal(replay.ok,true);
  assert.deepEqual(replay.envelope,final.envelope);
  const find=(match)=>journal.flatMap(receipt=>receipt.events.filter(match).map(event=>({revision:receipt.postStateRevision,event})));
  const structures=find(event=>event.type==='spawn_round_ability_lock_bound');
  assert.deepEqual(structures.map(row=>row.event.sourceDefinitionId).sort(),
    [OFFICIAL_PROXY_PYLON_DEFINITION_ID,WAVE4_PVP_TURRET_DEFINITIONS.set].sort());
  const [entry]=find(event=>event.entrySource?.definitionId===conduit);
  assert.equal(entry.event.pieceId,zealot.id);
  assert.equal(entry.event.entrySource.endsActivation,true);
  const [ended]=find(event=>event.reason==='pylon_warp_conduit'&&event.pieceId===zealot.id);
  assert.equal(ended.revision,entry.revision);
  const [shot]=find(event=>event.type==='ranged_attack'&&event.weaponName==='Overcharged Pylon');
  assert.equal(shot.event.targetId,enemy.id);
  const completion=find(event=>event.type==='tal_darim_pylon_overwatch_completed');
  assert.equal(completion.length,1);
  assert.ok(completion[0].revision>=shot.revision);
  const groundRejection=inspectOfficialAutoTurretOverwatchShotV1(replay.envelope.state,{
    sourcePieceId:structures.find(row=>row.event.sourceDefinitionId===WAVE4_PVP_TURRET_DEFINITIONS.set).event.pieceId,
    targetPieceId:slayer.id,
  });
  assert.equal(groundRejection.ruleCode,'SELECTED_RANGED_TARGET_TAG_PROHIBITED');
  const proof={schema:'starcraft_tmg_wave4_pvp_pylon_combo_native_v1',status:'passed_native_declared_positions',
    directoryRef:path.relative(root,directory),roomId,webRef,abilityScope:WAVE4_RESERVE_AURA_ABILITY_SCOPE,incident,
    round:final.envelope.state.round,signedActions:journal.length,stateHash:final.envelope.stateHash,structures,entry,
    shot:{revision:shot.revision,targetId:shot.event.targetId,weaponName:shot.event.weaponName,
      attackDice:shot.event.stages.hit.dice,totalDamage:shot.event.stages.damage.totalDamage},
    completedRevision:completion[0].revision,fireflyGroundRejection:groundRejection,
    readOnlyColdReplay:true,fullMatchAdmission:false,sourceHeldDefinitions:39,modelCalls:0,trainingTruth:false};
  await atomicWrite(path.join(root,'docs/development/wave4/evidence/pvp-pylon-native-v17.public.json'),JSON.stringify(proof,null,2)+'\n');
}finally{cold.close();}
