import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {createWave4TurretRoundScene} from './support/wave4-turret-round-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {commitWave3RangedBatchV1,declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {createOfficialReleaseRosterStateV2,refreshOfficialReleaseRosterDerivedStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {createOfficialSpecialUnitPieceV1} from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';
import {bindOfficialSpawnRoundAbilityLockV1,OFFICIAL_PROXY_PYLON_DEFINITION_ID} from '../packages/rule-atoms/official-spawn-round-ability-lock-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const inputs=await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:true});
const {state:base}=createWave4TurretRoundScene(inputs);
const directory=await fs.mkdtemp(path.join(root,'build/wave4-web/reaver/bloodshard-monument-'));
const definitionId='unit:tal_darim_pylon/bloodshard-monument-any-phase@1';
const structure='unit:tal_darim_pylon/structure-any-phase@1';
const proxy=OFFICIAL_PROXY_PYLON_DEFINITION_ID;
const pylonKey='army_units:tal_darim_pylon';
const side=(sideKey,faction,cards,unitInstanceId,unit,compositionKind)=>({sideKey,scaleId:'Standard',mineralBudget:2000,
  factionRecordKey:'tactical_cards:'+faction,tacticalCardRecordKeys:cards.map(key=>'tactical_cards:'+key),
  units:[{unitInstanceId,recordKey:'army_units:'+unit,compositionKind,upgrades:[]}]});
const results=[];
for(const spec of [{id:'enemy-in-range',y:23,refresh:true},{id:'friendly-in-range',y:23,refresh:true,friendly:true},
  {id:'out-of-range',y:32},{id:'spawn-locked',y:23,locked:true},{id:'no-supply-loss',y:23,noLoss:true}]){
  const attackerSideKey=spec.friendly?'player2':'player1';
  const attackerPieceId=spec.friendly?'goliath':'slayer',targetPieceId=spec.friendly?'slayer':'goliath';
  const weaponName=spec.friendly?'Autocannon':'Particle Disruptors';
  const weapon=spec.friendly?'unit:goliath/autocannon-assault-phase@1':'unit:slayer__stalker_/particle-disruptors-assault-phase@1';
  const ids=[definitionId,weapon,structure,proxy];
  const scope=createOfficialReleaseRosterStateV2({context:inputs.context,sourceDefinitionIds:ids,
    characteristicDefinitionIds:[definitionId],rangedWeaponDefinitionIds:[weapon],structureDefinitionIds:[structure],unitLifecycleDefinitionIds:[proxy],
    additionalGeneratedUnitRecordKeys:[pylonKey],includeAbilitySourcePhases:true,canonicalResourceTypes:true,
    candidatesBySide:{player1:side('player1','tal_darim',['forge','templar_archives'],'slayer','slayer__stalker_','small'),
      player2:side('player2','terran_armed_forces',['armory'],'goliath','goliath','small')},
  });
  let state={...scope.state,board:structuredClone(base.board),engagementScale:base.engagementScale,
    armyBuildingEngagementScale:base.armyBuildingEngagementScale,officialModelGapTransitPolicy:base.officialModelGapTransitPolicy,
    officialMissionRuntimeDescriptor:base.officialMissionRuntimeDescriptor,supplyLossLedger:base.supplyLossLedger,
    round:1,phase:'assault',stage:'activation_phases',activeSideKey:attackerSideKey,firstPlayerSideKey:attackerSideKey,
    phaseFirstActorByRound:{'1:assault':{round:1,phase:'assault',chosenFirstActorSideKey:attackerSideKey}},log:[]};
  const pylon=createOfficialSpecialUnitPieceV1(state,'player1',pylonKey,'pylon');
  state.pieces.push(pylon);
  const positions={slayer:[14,18],goliath:[20,18],pylon:[20,spec.y]};
  for(const piece of state.pieces){
    const [x,y]=positions[piece.id];
    Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
    for(const [i,model] of piece.models.entries())Object.assign(model,{isOnField:true,elevation:'ground_level',
      xInches:x,yInches:y+i*(model.baseWidthInches+0.05)});
  }
  if(spec.locked)bindOfficialSpawnRoundAbilityLockV1(pylon,
    state.officialUnitLifecycleFamilySourceBundle.routes.find(row=>row.definitionId===proxy).spawnRoundAbilityLockPolicy,1);
  const target=state.pieces.find(row=>row.id===targetPieceId);
  if(!spec.noLoss){
    target.damageMarker=spec.friendly?8:9;
    Object.assign(target.models[0],{damage:target.damageMarker,remainingWounds:1});
  }
  const cards=state.cardResources.player1;
  const forge=cards.find(row=>row.officialCardRecordKey==='tactical_cards:forge');
  const archives=cards.find(row=>row.officialCardRecordKey==='tactical_cards:templar_archives');
  forge.readiness='exhausted';archives.readiness='exhausted';
  state=refreshOfficialReleaseRosterDerivedStateV2({context:inputs.context,state});
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-bloodshard-monument-'+spec.id});
  const caseDirectory=path.join(directory,spec.id),roomId='wave4-bloodshard-monument-'+spec.id;
  const bound=await bindWave4TurretRoom({inputs,state,directory:caseDirectory,sourceDefinitionIds:ids,
    characteristicRuntimeDefinitionIds:[definitionId],runtimeOptions:{includeRanged:true,includeArmourChoices:true,
      includePrecisionChoices:true,weaponDefinitionIds:[weapon]},
    scenario:{kind:'wave4_bloodshard_monument_supply_loss',declaredInitialPositions:true,declaredInitialDamage:true,fullMatchAdmission:false}});
  const {runtime}=bound,native=bound.open();
  let final;
  try{
    const credentials=await native.create(roomId,bound.authority);
    const shot=await commitWave3RangedBatchV1({directory:caseDirectory,native,runtime,roomId,credentials,
      attackerSideKey,attackerPieceId,targetPieceId,weaponName,
      operationKey:'shot',selectPoolParameters:timingParameters});
    assert.equal(shot.event.currentSupplyAfter<shot.event.currentSupplyBefore,!spec.noLoss,'Actual Supply loss must match each case');
    const head=await native.store.loadRoom(roomId),world=head.envelope.state;
    const domains=runtime.enumerate(world,{matchBinding:head.envelope.matchBinding}).parameterDomains;
    const choice=domains.find(row=>row.actionType==='resolve_ranged_card_refresh');
    assert.equal(Boolean(choice),Boolean(spec.refresh));
    if(choice){
      const raw=choice.sourceDomain||choice;
      assert.deepEqual(raw.parameterSchema.cardInstanceId.enum,[forge.cardInstanceId]);
      assert.throws(()=>runtime.instantiate(world,choice,{cardInstanceId:null}),/REFRESH_CHOICE_STALE_OR_INVALID/);
      await native.commit({roomId,credential:credentials.player1,operationKey:'refresh',select:row=>row.domainId===choice.domainId,
        parameters:()=>({cardInstanceId:forge.cardInstanceId})});
    }
    final=await native.store.loadRoom(roomId);
    const refreshed=final.envelope.state.cardResources.player1.find(row=>row.cardInstanceId===forge.cardInstanceId);
    assert.equal(refreshed.readiness,spec.refresh?'ready':'exhausted');
    assert.equal(final.envelope.state.cardResources.player1.find(row=>row.cardInstanceId===archives.cardInstanceId).readiness,'exhausted');
    assert.equal(final.envelope.state.pendingOfficialRangedCardRefresh,undefined);
  }finally{native.close();}
  const cold=bound.open({readOnly:true});
  try{
    await cold.restoreDependencies(roomId,bound.authority);
    const saved=await cold.store.loadReplayBundle(roomId);
    const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
    assert.equal(replay.ok,true);
    assert.deepEqual(replay.envelope,final.envelope);
    results.push({id:spec.id,roomId,directoryRef:path.relative(root,caseDirectory),nativeSupplyLoss:!spec.noLoss,
      refreshed:spec.refresh===true,signedActions:journal.length,readOnlyColdReplay:true,stateHash:final.envelope.stateHash});
    console.log(JSON.stringify(results.at(-1)));
  }finally{cold.close();}
}
await atomicWrite(path.join(root,'docs/development/wave4/evidence/bloodshard-monument.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_bloodshard_monument_v1',status:'passed_scoped',definitionId,results,
  sourceHeldDefinitions:39,newCompleteAtoms:0,fullMatchAdmission:false,modelCalls:0,
},null,2)+'\n');
