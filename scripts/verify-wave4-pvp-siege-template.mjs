import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileWave4PvpDataCandidate,createWave4PvpRosterCandidates} from './compile-wave4-pvp-data-candidate.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createWave4PvpScopedTableV1,WAVE4_FIREBAT_ABILITY_SCOPE,WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE,
  WAVE4_SIEGE_DETONATION_ABILITY_SCOPE}
  from './support/wave4-pvp-scoped-table-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {verifyWave4SiegeSettlements} from './support/wave4-siege-settlement-witness-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {createOfficialSpecialTerrainAgreementV1} from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [inputs,setups]=await Promise.all([compileWave4PvpDataCandidate(root),loadWave3HumanMatchSetupsV1(root)]);
const setup=setups.find(row=>row.scale==='Standard');
const candidates=createWave4PvpRosterCandidates({siegeTemplateDemo:true}).filter(row=>row.scaleId==='Standard');
const printedWeaponOnly=process.argv.includes('--printed-weapon');
const detonation=process.argv.includes('--detonation');
const aftershockSizes=process.argv.includes('--aftershock-sizes');
const friendlySplash=process.argv.includes('--friendly-splash');
assert.ok(!(aftershockSizes||friendlySplash)||printedWeaponOnly&&!detonation);
assert.ok(!aftershockSizes||!friendlySplash);
const abilityScope=detonation?WAVE4_SIEGE_DETONATION_ABILITY_SCOPE:WAVE4_SIEGE_TEMPLATE_ABILITY_SCOPE;
if(printedWeaponOnly){
  const tank=candidates[0].units.find(row=>row.recordKey==='army_units:siege_tank');
  tank.upgrades=tank.upgrades.filter(row=>row.upgradeName==='Mode Transformation');
}
const recipes=Object.fromEntries(candidates.map(row=>[row.sideKey,{
  factionRecordKey:row.factionRecordKey,tacticalCardRecordKeys:row.tacticalCardRecordKeys,
  units:row.units.map(({upgrades,...unit})=>({...unit,upgradeNames:upgrades.map(item=>item.upgradeName)})),
}]));
const directoryPrefix=path.join(root,'build/wave4-web/siege-template-');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const competitiveMap=process.argv.includes('--competitive-map');
assert.ok(!(aftershockSizes||friendlySplash)||!competitiveMap);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(directoryPrefix);
assert.ok(directory.startsWith(directoryPrefix)&&/^siege-template-[a-z0-9]{6}$/iu.test(path.basename(directory)));
const roomId='wave4-pvp-'+path.basename(directory);
const opening=prepareOfficialStandardEngineeringOpeningV1({
  releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,roomId,recipes,
  mapConfiguration:wave3HumanMapConfiguration(setup),missionRecordKey:'faction_cards:mission_hold_position',
  deploymentRecordKey:setup.deploymentRecordKey,armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY,
});
const common={inputs,opening,candidates};
const legacy=createWave4PvpScopedTableV1({...common,abilityScope:WAVE4_FIREBAT_ABILITY_SCOPE});
assert.equal(legacy.state.officialBlastTemplateGeometryAsset,undefined);
assert.equal(legacy.runtimeOptions.includeTemplateAttacks,undefined);
const scene=createWave4PvpScopedTableV1({...common,abilityScope});
scene.scenario={...scene.scenario,kind:'wave4_pvp_siege_template_conditional_positions',competitiveMap,printedWeaponOnly};
if(detonation)scene.scenario.conditionalWoundedSiegeTank=true;
if(aftershockSizes)scene.scenario.aftershockDifferentTargetSizes=true;
if(friendlySplash)scene.scenario.friendlyTemplateSpillover=true;
const {state}=scene;
if(!competitiveMap){
  // This scoped room isolates template settlement with an open board.
  const {battlefieldMapManifest,competitiveMapRoomFreezeSummary,...board}=state.board;
  const terrain=board.terrain.slice(0,1);
  state.board={...board,mapSourceType:'engineering_fixture',terrain,accessPoints:[],
    specialTerrainAgreement:createOfficialSpecialTerrainAgreementV1({terrainEntries:
      board.specialTerrainAgreement.terrainEntries.filter(row=>row.terrainId===terrain[0].id)})};
  delete state.officialCompetitiveMapRoomFreeze;
}
const positions={siege:[17.8,31.9],firebat:[4,13],infested_marine:[23,31.5],infested_trooper:[23,34.4],goliath:[29,23]};
if(friendlySplash)positions.firebat=[23,28.9];
else if(aftershockSizes)positions.goliath=[23,28.3];
for(const piece of state.pieces){
  const [x,y]=positions[piece.id];
  const columns=piece.models.length===3||piece.models.length>4?3:2;
  const rowDirection=friendlySplash&&piece.id==='firebat'?-1:1;
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  for(const [index,model] of piece.models.entries()){
    const slot=columns===3?[1,0,2,3,4,5][index]:index;
    Object.assign(model,{isOnField:true,elevation:'ground_level',
      xInches:x+slot%columns*(model.baseWidthInches+0.05),yInches:y+rowDirection*Math.floor(slot/columns)*(model.baseDepthInches+0.05)});
  }
  if(detonation&&piece.id==='siege'){
    const profile=state.officialCombatProfileBundle.profiles.find(row=>row.recordKey===piece.officialUnitRecordKey);
    piece.damageMarker=profile.hitPoints-1;
    Object.assign(piece.models[0],{damage:piece.damageMarker,remainingWounds:1});
  }
}
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-pvp-siege-template'});
const bound=await bindWave4TurretRoom({...scene,inputs,directory});
const native=bound.open();
const unwrap=(entry,key)=>{while(entry?.[key])entry=entry[key];return entry;};
const modeId='unit:siege_tank/mode-transformation-movement-phase@1';
const firstSplashId=friendlySplash?'firebat':'infested_trooper';
let head,journal;
try{
  const seats=await native.create(roomId,bound.authority);
  for(let step=0;step<45;step++){
    head=await native.store.loadRoom(roomId);
    const world=head.envelope.state;
    if(world.log.some(row=>row.events?.some(event=>event.type==='ranged_weapon_completed'&&event.pieceId==='siege')))break;
    const menu=bound.runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
    let domain=menu.parameterDomains.find(row=>row.definitionId===modeId),candidate,parameters;
    const declaration=menu.parameterDomains.find(row=>row.actionType==='declare_ranged_attack'&&row.pieceId==='siege');
    const blast=menu.parameterDomains.find(row=>row.actionType==='blast_template_attack'&&row.pieceId==='siege');
    if(declaration){
      const {choices}=unwrap(declaration,'sourceDomain').constraints;
      assert.deepEqual(choices.map(row=>row.reactionAbilityName).sort(),['Shaped Blast','Smart Shells','pass']);
      domain=declaration;
      parameters={reactionAbilityName:detonation?'Shaped Blast':'pass'};
    }else if(blast){
      const {targets}=unwrap(blast,'sourceDomain').constraints;
      const target=targets.find(row=>row.unitId==='infested_marine'
        &&row.affectedBatches?.some(batch=>batch.unitId===firstSplashId)
        &&(!aftershockSizes||row.affectedBatches?.some(batch=>batch.unitId==='goliath')));
      assert.ok(target,'SIEGE_MAIN_AND_SPILLOVER_REQUIRED');
      domain=blast;
      parameters={primaryTargetUnitId:target.unitId,primaryTargetModelId:target.modelId,
        batchOrderUnitIds:detonation?target.defaultBatchOrderUnitIds
          :[firstSplashId,...target.defaultBatchOrderUnitIds.filter(id=>id!==firstSplashId)]};
    }
    if(!domain&&detonation&&world.officialBeforeCasualtyContinuations?.at(-1)?.stage==='reaction'){
      domain=menu.parameterDomains.find(row=>row.effectKind==='before_casualty_detonation')
        ||menu.parameterDomains.find(row=>row.actionType==='pass_reaction_family_window');
    }
    if(!domain&&!candidate&&detonation&&world.pendingOfficialAutomaticHits){
      domain=menu.parameterDomains[0];
      candidate=menu.candidates[0];
    }
    if(!domain&&world.pendingOfficialBlastTemplateAttack){
      domain=menu.parameterDomains[0];
      candidate=menu.candidates.find(row=>unwrap(row,'sourceAction').selectedBatchUnitId==='infested_marine')
        ||menu.candidates[0];
    }
    if(!domain&&!candidate)candidate=menu.candidates.find(row=>row.actionType==='choose_first_actor'
      &&row.sourceAction.chosenFirstActorSideKey==='player1');
    if(!domain&&!candidate)domain=menu.parameterDomains.find(row=>row.actionType==='finish_activation');
    if(!domain&&!candidate)candidate=menu.candidates.find(row=>row.actionType==='pass')||menu.candidates[0];
    if(!domain&&!candidate)domain=menu.parameterDomains[0];
    const choice=domain||candidate;
    assert.ok(choice,'SIEGE_SUCCESSOR_REQUIRED');
    const result=await native.commit({roomId,credential:seats[choice.sideKey||world.activeSideKey],operationKey:'step-'+head.stateRevision,
      ...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters||timingParameters(unwrap(domain,'sourceDomain'))}
        :{kind:'finite',select:row=>row.action.actionType===candidate.actionType
          &&row.action.targetId===candidate.targetId
          &&(candidate.actionType!=='choose_first_actor'||row.action.sourceAction.chosenFirstActorSideKey==='player1')})});
    assert.equal(result.idempotentReplayVerified,true);
    console.log(JSON.stringify({revision:head.stateRevision+1,actionType:choice.actionType,sideKey:choice.sideKey}));
  }
  head=await native.store.loadRoom(roomId);
  const saved=await native.store.loadReplayBundle(roomId);
  journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
}finally{native.close();}
const events=journal.flatMap(row=>row.events);
const {completed:settlements}=verifyWave4SiegeSettlements(journal,{adaptiveBatchOrder:true});
assert.equal(settlements.length,1);
assert.ok(journal.some(row=>unwrap(row.action,'sourceAction').definitionId===modeId));
const tank=head.envelope.state.pieces.find(piece=>piece.id==='siege');
const declarationAbility=events.find(row=>row.type==='ranged_attack_declared'&&row.pieceId==='siege')?.reactionAbilityName;
if(detonation){
  assert.equal(declarationAbility,'Shaped Blast');
  assert.ok(events.some(row=>row.type==='reaction_ability_resolved'&&row.definitionId==='unit:infested_marine/detonation-any-phase@1'));
  assert.ok(tank.isDestroyed);
  assert.ok(!head.envelope.state.officialBeforeCasualtyContinuations?.length&&!head.envelope.state.pendingOfficialAutomaticHits);
}else assert.ok(tank.statuses.some(row=>row.statusName==='siege_mode'));
assert.equal(events.filter(row=>row.type==='ranged_weapon_completed'&&row.pieceId==='siege').length,1);
assert.equal(events.filter(row=>row.type==='ranged_declaration_completed'&&row.pieceId==='siege').length,printedWeaponOnly?0:1);
assert.ok(!head.envelope.state.pendingOfficialBlastTemplateAttack&&!head.envelope.state.pendingOfficialRangedAttackDeclaration);
const attacks=events.filter(row=>row.type==='ranged_attack'&&row.weaponName==='Shock Cannon');
assert.equal(attacks[0]?.targetId,detonation?'infested_marine':firstSplashId);
assert.ok(attacks.some(row=>row.targetId==='infested_marine'&&row.templateBatch.mainTarget));
if(friendlySplash){
  assert.equal(attacks[0].templateBatch.sideKey,tank.sideKey);
  assert.equal(attacks[0].templateBatch.mainTarget,false);
  assert.ok(attacks.some(row=>row.templateBatch.mainTarget&&row.templateBatch.sideKey!==tank.sideKey));
}else if(aftershockSizes){
  assert.equal(state.pieces.find(piece=>piece.id==='infested_marine').sizeCharacteristic,2);
  assert.equal(state.pieces.find(piece=>piece.id==='goliath').sizeCharacteristic,3);
  assert.ok(attacks.some(row=>row.targetId==='goliath'&&!row.templateBatch.mainTarget));
}
const batches=attacks.map(({targetId,templateBatch,stages,casualtyModelIds,attackResolutionHash})=>{
  const covered=templateBatch.affectedModelIds.length;
  if(!detonation)assert.equal(stages.hit.dice,covered+(templateBatch.mainTarget?4:0));
  assert.deepEqual(stages.effects.surgeRolls,[]);
  assert.deepEqual(stages.effects.surgeResults,templateBatch.mainTarget?[covered]:[]);
  assert.ok(stages.armour&&stages.damage);
  assert.ok(casualtyModelIds.every(id=>templateBatch.affectedModelIds.includes(id)));
  const batch={targetId,mainTarget:templateBatch.mainTarget,coveredModels:covered,attackDice:stages.hit.dice,
    surgeResults:stages.effects.surgeResults,armourDice:stages.armour.dice,casualtyModelIds,attackResolutionHash};
  if(friendlySplash){
    const target=state.pieces.find(piece=>piece.id===targetId);
    const targetProfile=state.officialCombatProfileBundle.profiles.find(row=>row.recordKey===target.officialUnitRecordKey);
    assert.equal(stages.armour.threshold,targetProfile.armourThreshold);
    assert.equal(stages.damage.damagePerDie,Math.max(1,target.sizeCharacteristic));
    return {...batch,ownerSideKey:target.sideKey,targetSize:target.sizeCharacteristic,
      armourThreshold:stages.armour.threshold,damage:stages.damage};
  }
  if(!aftershockSizes)return batch;
  const targetSize=state.pieces.find(piece=>piece.id===targetId).sizeCharacteristic;
  assert.equal(stages.damage.damagePerDie,Math.max(1,targetSize));
  return {...batch,targetSize,damage:stages.damage};
});
const cold=bound.open({readOnly:true});
try{
  await cold.restoreDependencies(roomId,bound.authority);
  const saved=await cold.store.loadReplayBundle(roomId);
  const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
  assert.ok(replay.ok);
  assert.deepEqual(replay.envelope,head.envelope);
}finally{cold.close();}
const proof={schema:'starcraft_tmg_wave4_pvp_siege_template_v1',status:'passed_scoped_native_composition',
  directoryRef:path.relative(root,directory),roomId,abilityScope,
  releaseId:inputs.context.manifest.releaseId,geometryDiameterMillimetres:127,conditionalInitialPositions:true,
  competitiveMap,printedWeaponOnly,...(detonation?{declarationAbility,detonationResolved:true,conditionalWoundedSiegeTank:true,tankDestroyed:true}:{}),
  ...(aftershockSizes?{aftershockDifferentTargetSizes:true}:{}),
  ...(friendlySplash?{friendlyTemplateSpillover:true}:{}),
  modeDefinitionId:modeId,firebatExecutorsBound:bound.runtime.descriptor.executorManifest.some(row=>
    row.actionTypes.includes('firebat_flamer_attack')),signedActions:head.stateRevision,stateHash:head.envelope.stateHash,
  batches,settlement:settlements[0],trace:journal.map(row=>({revision:row.postStateRevision,actionType:row.action.actionType,sideKey:row.action.sideKey})),
  coldReplay:true,newGameAtoms:0,sourceHeldDefinitions:39,fullMatchAdmission:false,trainingTruth:false};
assert.ok(proof.firebatExecutorsBound);
const reportName='pvp-siege-template-'+(competitiveMap?'competitive-':'')+(detonation?'detonation-':'')
  +(friendlySplash?'friendly-splash-':aftershockSizes?'aftershock-sizes-':printedWeaponOnly?'printed-':'')+'native.public.json';
await atomicWrite(path.join(root,'docs/development/wave4/evidence',reportName),JSON.stringify(proof,null,2)+'\n');
console.log(JSON.stringify(proof));
