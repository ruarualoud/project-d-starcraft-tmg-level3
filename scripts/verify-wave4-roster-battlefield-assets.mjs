import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4V31FrozenReleaseV1} from './support/wave4-v31-frozen-release-v1.mjs';
import {createWave4PvpScopedTableV1, WAVE4_ALARAK_SCOPE} from './support/wave4-pvp-scoped-table-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialCharacteristicStatusComponentRuntimeV2} from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import {createOfficialEngineeringScopedRoundRuntimeV1, initializeOfficialMatchRoundSupplyV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {projectOfficialBattlefieldAssetFamilyModifiersV1} from '../packages/product-composition/official-battlefield-asset-family-adapter-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';

const inputs = await loadWave4V31FrozenReleaseV1(fileURLToPath(new URL('../',import.meta.url)));
const cases = [
  [3,'adept','Psionic Presence','psionic-presence-any-phase',false],
  [18,'bile_launcher','Source of Creep','source-of-creep-any-phase',false],
  [23,'corpser__roach_','Glial Reconstitution','glial-reconstitution-movement-phase',true],
  [54,'hydralisk','Lurking','lurking-any-phase',true],
  [82,'jim_raynor','Orders','orders-movement-phase',false],
  [95,'marauder','Veteran of Tarsonis','veteran-of-tarsonis-any-phase',true],
  [138,'queen','Creep Speed','creep-speed-any-phase',true],
  [176,'roach','Glial Reconstitution','glial-reconstitution-movement-phase',true],
  [185,'sentry','Force Field','force-field-movement-phase',false],
  [189,'sentry','Solid-Field Projectors','solid-field-projectors-movement-phase',true],
  [224,'vile__roach_','Glial Reconstitution','glial-reconstitution-movement-phase',true],
];
const recipe = (faction, cards, units) => ({factionRecordKey:'tactical_cards:'+faction,
  tacticalCardRecordKeys:cards.map(name=>'tactical_cards:'+name), units:units.map(([unitInstanceId,unit,...upgradeNames])=>
    ({unitInstanceId,recordKey:'army_units:'+unit,compositionKind:'small',upgradeNames}))});
function armies(unit,upgrade){
  const caster=['actor',unit,...upgrade], mirror=['unequipped',unit];
  const terrans=recipe('terran_armed_forces',['armory'],[['marine','marine'],['goliath','goliath']]);
  const zerg=recipe('zerg_swarm',['accelerating_creep'],[['bile','bile_launcher'],['roach','roach']]);
  if(unit==='adept')return [recipe('nerazim',['gateway'],[caster,['ally','nerazim_watchers__adept_']]),terrans];
  if(unit==='sentry')return [recipe('templar_caste',[],[['tassadar','tassadar'],['templar','high_templar'],caster]),terrans];
  if(unit==='jim_raynor')return [recipe('raynor_s_raiders',['engineering_bay'],[caster,['ally','raynor_s_raider__marine_']]),terrans];
  if(unit==='marauder')return [recipe('raynor_s_raiders',[],[caster,mirror]),terrans];
  if(unit==='hydralisk')return [recipe('stukov_s_forces',['healing_pathogen'],[caster]),zerg];
  if(unit==='bile_launcher')return [recipe('zerg_swarm',['accelerating_creep'],[caster,['ally','roach']]),zerg];
  return [recipe('zerg_swarm',['accelerating_creep'],unit==='queen'?[caster]:[caster,mirror]),zerg];
}
function sceneFor(recipes,version){
  const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
    recipes,roomId:'battlefield-assets-ut',armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY,
    missionRecordKey:'faction_cards:mission_hold_position',deploymentRecordKey:'faction_cards:2NdngLtIeZAprsWr25hM'});
  const candidates=Object.entries(recipes).map(([sideKey,r])=>({...r,sideKey,scaleId:'Standard',mineralBudget:2000,
    units:r.units.map(({upgradeNames,...unit})=>({...unit,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}));
  return createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE,playerRepairs:true,rosterImpactRoutes:true,rosterSourceVersion:version});
}
function put(state,id,x,y){
  const piece=state.pieces.find(p=>p.id===id);
  const [lead,...lost]=piece.models;
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:lead.id,currentModels:1,
    destroyedModelIds:lost.map(m=>m.id).sort(),xInches:x,yInches:y,elevation:'ground_level',activatedPhases:{movement:false,assault:false,combat:false}});
  Object.assign(lead,{xInches:x,yInches:y,isOnField:true,elevation:'ground_level'});
  lost.forEach(m=>Object.assign(m,{isDestroyed:true,isOnField:false}));
  state.reserveManifestBySide[piece.sideKey].find(r=>r.pieceId===id).deploymentStatus='deployed';
  return piece;
}
function phase(state,side,phase='movement'){
  Object.assign(state,{stage:'activation_phases',round:1,phase,activeSideKey:side,firstPlayerSideKey:side,
    phaseFirstActorByRound:{['1:'+phase]:{round:1,phase,chosenFirstActorSideKey:side,markerHolderSideKey:side}}});
}
function ready(state){
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'asset-ut-'});
  initializeOfficialMatchRoundSupplyV1(state,Boolean(state.officialMissionSupplyProfile));
}
function modifiers(state,id,context={}){
  return projectOfficialBattlefieldAssetFamilyModifiersV1(state.officialBattlefieldAssetFamilySourceBundle,state,{pieceId:id,context});
}
function domain(rt,state,id,pieceId='actor'){
  return rt.enumerate(state).parameterDomains.find(d=>d.definitionId===id && d.pieceId===pieceId);
}
function paid(rt,state,d,extra={},cost=1){
  assert.ok(d,'expected player action');
  const payments=d.parameterSchema.paymentCardInstanceIdsByChoice[extra.choice??'default'];
  const payment=payments.find(group=>group.length>0);
  assert.ok(payment,'expected legal card payment for '+d.abilityName);
  const parameters={activeUnitId:d.pieceId,paymentCardInstanceIds:payment,...extra};
  assert.throws(()=>rt.instantiate(state,d,{...parameters,paymentCardInstanceIds:[]}),/PAYMENT/);
  const {action}=rt.instantiate(state,d,parameters);
  const after=rt.apply(state,action);
  assert.ok(after.events.some(event=>event.type==='ability_resource_paid' && event.resourceCost===cost));
  for(const id of payment)assert.equal(after.state.cardResources[d.sideKey].find(c=>c.cardInstanceId===id).readiness,'exhausted');
  return after.state;
}
const point=(x,y)=>({xMilliInches:Math.round(x*1000),yMilliInches:Math.round(y*1000)});
function crossing(rt,cast,id,size,blocked,tokenId){
  const state=structuredClone(cast);
  delete state.selectedRosterActivationWindow;
  phase(state,'player2');
  const piece=put(state,id,15,8.5);
  ready(state);
  assert.equal(piece.sizeCharacteristic,size);
  const move=rt.enumerate(state).parameterDomains.find(d=>d.actionType==='move' && d.pieceId===id);
  assert.ok(move,'crossing needs move domain for '+id+' '+JSON.stringify(rt.enumerate(state).parameterDomains.filter(d=>d.pieceId===id).map(d=>d.actionType)));
  const parameters={leadingModelId:piece.leadingModelId,path:[{...point(15,blocked?12:15.4),elevation:'ground',supportTerrainIds:[]}],placements:[]};
  if(blocked){
    assert.throws(()=>rt.instantiate(state,move,parameters),/FORCE_FIELD_BLOCKS_SIZE_TWO_OR_LOWER/);
    assert.ok(state.board.tokens.some(t=>t.tokenId===tokenId&&!t.isRemoved));
  }else{
    const {action}=rt.instantiate(state,move,parameters);
    const after=rt.apply(state,action).state;
    assert.ok(!after.board.tokens.some(t=>t.tokenId===tokenId&&!t.isRemoved));
    assert.equal(after.pieces.find(p=>p.id===id).models[0].yInches,15.4);
  }
}
function shot(ranged,state,shooter,target){
  const menu=ranged.enumerate(state);
  const attack=menu.parameterDomains.find(d=>d.pieceId===shooter && d.constraints.targetPlans?.some(t=>t.targetUnitId===target));
  assert.ok(attack,'expected ranged attack by '+shooter+' against '+target);
  return ranged.instantiate(state,attack,{targetUnitId:target}).action.rangedPlan;
}
function moveAllowance(rt,state){
  const move=rt.enumerate(state).parameterDomains.find(d=>d.actionType==='move' && d.pieceId==='actor');
  assert.ok(move,'expected actor movement domain, available: '+rt.enumerate(state).parameterDomains.filter(d=>d.pieceId==='actor').map(d=>d.actionType));
  return move.constraints.speedAllowanceInches;
}
function exercise(row,id,state,rt,native){
  const [n]=row;
  const actor=put(state,'actor',10,12);
  if(state.pieces.some(p=>p.id==='unequipped'))put(state,'unequipped',10,18);
  ready(state);
  if([185,189].includes(n)){
    const d=domain(rt,state,id);
    assert.ok(d && d.parameterSchema.coordinate);
    assert.equal(d.pieceId,'actor');
    const payment=d.parameterSchema.paymentCardInstanceIdsByChoice.default[0];
    for(const [coord,error] of [[point(10,12),/OCCUPIED/],[point(25,12),/RANGE/]]){
      assert.throws(()=>rt.instantiate(state,d,{activeUnitId:'actor',paymentCardInstanceIds:payment,coordinate:coord}),error);
    }
    const after=paid(rt,state,d,{coordinate:point(15,12)});
    const token=after.board.tokens.find(t=>t.tokenKind==='force_field');
    assert.ok(token);assert.equal(token.baseDiameterMm,80);assert.deepEqual(token.coordinate,{x:15,y:12});
    crossing(rt,after,'marine',2,true,token.tokenId);crossing(rt,after,'goliath',3,false,token.tokenId);
    return 'paid 1 PE, rejected occupied and distant points, created 80mm field, Size 2 blocked, Size 3 crossed and removed field';
  }
  if(n===82){
    put(state,'ally',15,12);put(state,'marine',15,16);ready(state);
    const d=domain(rt,state,id);assert.deepEqual(d.parameterSchema.targetUnitId.enum,['ally']);
    for(const [choice,cost] of [['critical_hit_2',1],['ignore_disengage_penalty',1],['remove_activation_marker',2]]){
      state.pieces.find(p=>p.id==='ally').activatedPhases.movement=true;
      const after=paid(rt,state,domain(rt,state,id),{targetUnitId:'ally',choice},cost);
      const effect=modifiers(after,'ally',{weaponName:'C-14 rifle'});
      if(choice==='critical_hit_2')assert.equal(effect.criticalHit,2);
      if(choice==='ignore_disengage_penalty')assert.equal(effect.ignoreDisengagePenalty,true);
      if(cost===2)assert.equal(after.pieces.find(p=>p.id==='ally').activatedPhases.movement,false);
    }
    put(state,'ally',28,12);assert.equal(domain(rt,state,id),undefined);
    return 'friendly biological target, enemy and range exclusions, three printed orders and 1/1/2 CP payments';
  }
  if(n===95){
    const marker=state.board.missionMarkers[0];
    state.board.missionMarkers=[marker];
    const boundary=marker.diameterMillimeters/25.4/2+actor.models[0].baseWidthInches/2+3;
    put(state,'actor',marker.xInches+boundary-0.02,marker.yInches);put(state,'unequipped',marker.xInches-2,marker.yInches);
    assert.equal(modifiers(state,'actor').armourModifier,1);assert.equal(modifiers(state,'unequipped').armourModifier,0);
    put(state,'actor',marker.xInches+boundary+0.02,marker.yInches);assert.equal(modifiers(state,'actor').armourModifier,0);
    return 'mission marker grants +1 armour only within range to the equipped unit';
  }
  if(n===3){
    put(state,'ally',7,16);put(state,'marine',18,12);ready(state);
    const transfer=domain(rt,state,'unit:adept/psionic-transfer-movement-phase@1');
    assert.ok(transfer,'expected Adept shade placement');
    const payment=transfer.parameterSchema.paymentCardInstanceIds.choices[0];
    const {action}=rt.instantiate(state,transfer,{coordinate:point(15,12),paymentCardInstanceIds:payment});
    const after=structuredClone(rt.apply(state,action).state);
    assert.ok(after.board.tokens.some(t=>t.tokenKind==='shade' && t.createdByPieceId==='actor'));
    phase(after,'player1','assault');delete after.selectedRosterActivationWindow;
    put(after,'ally',11,16);ready(after);
    assert.equal(shot(native.ranged,after,'ally','marine').activePrecisionValue,1);
    put(after,'marine',24,12);
    assert.equal(modifiers(after,'ally',{targetPieceId:'marine'}).precision,0);
    put(after,'marine',18,12);after.pendingPsionicTransferEffects[0].sourcePieceId='ally';
    assert.equal(shot(native.ranged,after,'ally','marine').activePrecisionValue,0);
    return 'actual Adept shade grants friendly shot PRECISION (1); distant target and other creator give zero';
  }
  if(n===18){
    const target=state.pieces.find(p=>p.id==='ally');
    const boundary=(actor.models[0].baseWidthInches+target.models[0].baseWidthInches)/2+6;
    put(state,'ally',10+boundary-0.02,12);put(state,'roach',10-boundary+0.02,12);ready(state);
    assert.equal(modifiers(state,'ally').onCreep,true);assert.equal(modifiers(state,'roach').onCreep,true);
    put(state,'ally',10+boundary+0.02,12);put(state,'roach',10-boundary-0.02,12);
    assert.equal(modifiers(state,'ally').onCreep,false);assert.equal(modifiers(state,'roach').onCreep,false);
    put(state,'ally',14,12);put(state,'roach',10,16);put(state,'actor',26,12);
    assert.equal(modifiers(state,'ally').onCreep,false);assert.equal(modifiers(state,'roach').onCreep,false);
    return 'friendly and enemy Ground Zerg within 6 inches count as on creep, both lose it outside';
  }
  for(const near of [false,true]){
    put(state,'bile',near?16:28,12);ready(state);
    assert.equal(modifiers(state,'actor').onCreep,near);
    if(n===138){
      assert.equal(modifiers(state,'actor').speedCharacteristicIncrease,near?2:0);
      assert.equal(moveAllowance(rt,state),near?7:4);
      assert.equal(modifiers(state,'roach').speedCharacteristicIncrease,0);
    }else if(n===54){
      put(state,'roach',10,17);phase(state,'player2','assault');ready(state);
      for(const stationary of [false,true]){
        actor.statuses=stationary?['Stationary']:[];
        for(const ordinal of [1,2]){
          const m=modifiers(state,'actor',{rangedAttackOrdinalAgainstTargetInRound:ordinal});
          assert.equal(m.eligibleEvadeAgainstRanged,stationary && ordinal===1);
          assert.equal(m.evadeModifier,near && stationary && ordinal===1?1:0);
          state.rangedActionHistory=ordinal===2?[{round:1,targetId:'actor'}]:[];
          const plan=shot(native.ranged,state,'roach','actor');
          assert.equal(plan.evadeEligible,m.eligibleEvadeAgainstRanged);
          assert.equal(plan.abilityEvadeModifier,m.evadeModifier);
        }
      }
    }else{
      assert.equal(domain(rt,state,id,'unequipped'),undefined);
      const before=moveAllowance(rt,state);
      const after=paid(rt,state,domain(rt,state,id));
      assert.equal(moveAllowance(rt,after)-before,near?2:1);
      assert.equal(modifiers(after,'actor').speedBuff,near?2:1);assert.equal(modifiers(after,'unequipped').speedBuff,0);
    }
  }
  if(n===54)return 'stationary first ranged attack only, +1 evade on creep; crossed two positions, two ordinals and two status states';
  if(n===138)return 'Queen with Accelerating Creep: off creep 4 with or without upgrade, on creep 5 without upgrade and 7 with it';
  return 'purchased actor pays 1 BM for +1 speed off creep or +2 on creep, unequipped actor has no domain';
}

function playerRuntime(scene){
  const native=createOfficialCharacteristicStatusComponentRuntimeV2({context:inputs.context,spatialState:scene.state,
    definitionIds:scene.characteristicRuntimeDefinitionIds,sourceDefinitionIds:scene.sourceDefinitionIds,...scene.runtimeOptions});
  const rt=createOfficialEngineeringScopedRoundRuntimeV1({context:inputs.context,state:scene.state,nativeActions:native,definitionIds:scene.roundDefinitionIds});
  return {rt,native};
}
function fixtureState(scene){
  const state=structuredClone(scene.state);
  const {battlefieldMapManifest,competitiveMapRoomFreezeSummary,...board}=state.board;
  state.board={...board,mapSourceType:'engineering_fixture',terrain:[],tokens:[],accessPoints:[]};delete state.officialCompetitiveMapRoomFreeze;
  phase(state,'player1');
  return state;
}

const only=process.argv[2] && new Set(process.argv[2].split(',').map(Number));
for(const row of cases.filter(([n])=>!only || only.has(n))){
  const [ordinal,unit,name,slug,purchased]=row, id='unit:'+unit+'/'+slug+'@1';
  const [player1,player2]=armies(unit,purchased?[name]:[]), recipes={player1,player2};
  const legacy=sceneFor(recipes,4);
  assert.ok(!legacy.state.officialBattlefieldAssetFamilySourceBundle.definitionIds.includes(id));
  const scene=sceneFor(recipes,5);
  assert.ok(scene.state.officialBattlefieldAssetFamilySourceBundle.definitionIds.includes(id));
  if(purchased){
    const unpaid=structuredClone(recipes);unpaid.player1.units.find(u=>u.unitInstanceId==='actor').upgradeNames=[];
    const baseline=sceneFor(unpaid,5);
    assert.ok(!baseline.state.officialBattlefieldAssetFamilySourceBundle.definitionIds.includes(id));
    if(ordinal===138){
      const state=fixtureState(baseline), {rt}=playerRuntime(baseline);
      put(state,'actor',10,12);
      for(const near of [false,true]){
        put(state,'bile',near?16:28,12);ready(state);
        assert.equal(moveAllowance(rt,state),near?5:4);
      }
    }
  }
  const {rt,native}=playerRuntime(scene);
  const state=fixtureState(scene);
  const checks=exercise(row,id,state,rt,native);
  console.log(JSON.stringify({ordinal,definitionId:id,ok:true,sourceHash:native.battlefieldModifierBundle.routes.find(r=>r.definitionId===id).sourceFeatureHash,checks}));
}
