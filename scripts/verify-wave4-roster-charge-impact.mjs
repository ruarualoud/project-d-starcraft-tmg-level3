import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4V31FrozenReleaseV1} from './support/wave4-v31-frozen-release-v1.mjs';
import {createWave4PvpScopedTableV1,WAVE4_ALARAK_SCOPE} from './support/wave4-pvp-scoped-table-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialCharacteristicStatusComponentRuntimeV2} from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {initializeOfficialMatchRoundSupplyV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';

const inputs=await loadWave4V31FrozenReleaseV1(fileURLToPath(new URL('../',import.meta.url)));
const seeds=JSON.parse(await fs.readFile(path.join(process.argv[2],'legal-roster-seeds.json')));
const cases=[
  [6,'artanis',6,4],[22,'corpser__roach_',3,4],[31,'defiler',4,4],[37,'goliath',4,3],
  [57,'immortal',4,3],[109,'nova_assault_mode',4,4],[128,'praetor_guard__zealot_',3,4],[139,'queen',4,3],
  [149,'raptor__zergling_',1,5],[156,'ravager',2,4],[175,'roach',2,4],[190,'siege_tank',4,3],
  [207,'swarmling__zergling_',1,5],[223,'vile__roach_',1,4],[229,'vileling__zergling_',1,5],
  [235,'zagara',6,3],[240,'zealot',3,4],[241,'zealot',4,4],[244,'zeratul',4,4],[253,'zergling',1,5],[8,'artanis',6,4],
];
const only=process.argv[3] && new Set(process.argv[3].split(',').map(Number));
function recipeFor(unitId,ordinal){
  const key='army_units:'+unitId;
  const available=seeds.map(s=>s.recipe).filter(r=>r.units.some(u=>u.recordKey===key));
  const recipe=structuredClone(available.sort((a,b)=>a.units.length-b.units.length)[0]??{
    factionRecordKey:'tactical_cards:nova_covert_ops',tacticalCardRecordKeys:['tactical_cards:barracks'],
    units:[{recordKey:key,compositionKind:'small',upgradeNames:[]}]});
  recipe.units.forEach((u,i)=>{
    u.unitInstanceId='attacker-'+i;
    if(u.recordKey===key && unitId==='zealot')u.upgradeNames=ordinal===241?['My Life for Aiur']:[];
  });
  return recipe;
}
function makeScene(recipe,version=4,defendingMarauder=false){
  const defenders={factionRecordKey:'tactical_cards:terran_armed_forces',tacticalCardRecordKeys:['tactical_cards:armory'],
    units:['first','second'].map(unitInstanceId=>({recordKey:'army_units:marine',unitInstanceId,compositionKind:'small',upgradeNames:[]}))};
  if(defendingMarauder)defenders.units.push({recordKey:'army_units:marauder',unitInstanceId:'defending-marauder',compositionKind:'small',upgradeNames:[]});
  const recipes={player1:recipe,player2:defenders};
  const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
    roomId:'roster-impact-unit',recipes,missionRecordKey:'faction_cards:mission_hold_position',deploymentRecordKey:'faction_cards:2NdngLtIeZAprsWr25hM',
    armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
  const candidates=Object.entries(recipes).map(([sideKey,r])=>({...r,sideKey,scaleId:'Standard',mineralBudget:2000,
    units:r.units.map(({upgradeNames,...u})=>({...u,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}));
  return createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE,playerRepairs:true,rosterImpactRoutes:true,rosterSourceVersion:version});
}
function deploySurvivor(state,piece,x,y){
  const [model,...fallen]=piece.models;
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:model.id,currentModels:1,
    destroyedModelIds:fallen.map(m=>m.id).sort(),xInches:x,yInches:y,elevation:'ground_level',activatedPhases:{movement:false,assault:false,combat:false}});
  Object.assign(model,{xInches:x,yInches:y,elevation:'ground_level',isOnField:true});
  fallen.forEach(m=>Object.assign(m,{isDestroyed:true,isOnField:false}));
  state.reserveManifestBySide[piece.sideKey].find(r=>r.pieceId===piece.id).deploymentStatus='deployed';
}
function fixture(scene,key){
  const state=structuredClone(scene.state);
  Object.assign(state,{phase:'assault',stage:'activation_phases',round:1,activeSideKey:'player1',firstPlayerSideKey:'player1',
    phaseFirstActorByRound:{'1:assault':{round:1,phase:'assault',chosenFirstActorSideKey:'player1',markerHolderSideKey:'player1'}}});
  const {battlefieldMapManifest,competitiveMapRoomFreezeSummary,...board}=state.board;
  state.board={...board,mapSourceType:'engineering_fixture',terrain:[],tokens:[],accessPoints:[]};delete state.officialCompetitiveMapRoomFreeze;
  const actor=state.pieces.find(p=>p.sideKey==='player1' && p.officialUnitRecordKey===key);
  const [first,second]=['first','second'].map(id=>state.pieces.find(p=>p.id===id));
  deploySurvivor(state,actor,key==='army_units:siege_tank'?13:15,13);deploySurvivor(state,first,19,13);deploySurvivor(state,second,key==='army_units:artanis'?17:29,17);
  const marauder=state.pieces.find(p=>p.id==='defending-marauder');
  if(marauder)deploySurvivor(state,marauder,22,18);
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'impact-'});
  initializeOfficialMatchRoundSupplyV1(state,Boolean(state.officialMissionSupplyProfile));
  return {state,actor,first,second};
}
function apply(runtime,state,domain,parameters,die){
  assert.ok(domain,'expected parameter domain');
  const {action}=runtime.instantiate(state,domain,parameters);
  return runtime.apply(state,action,{chanceReveals:Array(action.chance?.count??0).fill(die)});
}
function chargeParams(actor,target){return {leadingModelId:actor.models[0].id,targets:[{unitId:target.id,modelId:target.models[0].id}]};}
function contact(actor,target,axis){
  const step=Math.round(actor.models[0].baseWidthInches*500)+Math.round(target.models[0].baseWidthInches*500);
  return {outcome:'success',path:[{xMilliInches:Math.round(target.xInches*1000)-(axis==='x'?step:0),
    yMilliInches:Math.round(target.yInches*1000)-(axis==='y'?step:0),elevation:'ground',supportTerrainIds:[]}],placements:[]};
}
function checkImpact(scene,native,[ordinal,unit,dice,threshold]){
  const {state,actor,first}=fixture(scene,'army_units:'+unit);
  const rt=native.melee, menu=(s,type)=>rt.enumerate(s).parameterDomains.find(d=>d.actionType===type && d.pieceId===actor.id);
  const declaration=menu(state,'charge');
  assert.ok(declaration,JSON.stringify(rt.enumerate(state,{includeDisabled:true}).candidates.filter(a=>a.pieceId===actor.id).map(a=>a.disabledReason)));
  const roll=apply(rt,state,declaration,chargeParams(actor,first),6).state;
  const resolve=menu(roll,'resolve_charge');
  const charged=apply(rt,roll,resolve,contact(actor,first,'x')).state;
  assert.equal(charged.pendingAction.stage,'resolve_mandatory_impact');
  assert.equal(charged.pendingAction.impactDice,dice);
  assert.equal(charged.pendingAction.baseHitThreshold,threshold);
  const domain=menu(charged,'resolve_impact'),allocate=n=>({allocations:[{modelId:actor.models[0].id,targetUnitId:first.id,dice:n}]});
  assert.equal(domain.parameterSchema.exactTotal,dice);
  assert.throws(()=>rt.instantiate(charged,domain,allocate(dice+1)));
  const settled=apply(rt,charged,domain,allocate(dice),1);
  assert.ok(settled.events.some(e=>e.type==='impact_damage' && e.targetId===first.id && e.pieceId===actor.id));
  return {ordinal,unit,dice,threshold,source:charged.pendingAction.sourceFeatureHash,events:settled.events.map(e=>e.type)};
}
function twoModelImpact(scene,native,perModel){
  const {state,actor,first}=fixture(scene,'army_units:zealot');
  const [lead,wing]=actor.models;
  const spacing=Math.round(lead.baseWidthInches*1000);
  Object.assign(wing,{isDestroyed:false,isOnField:true,elevation:lead.elevation,xInches:lead.xInches-spacing/1000,yInches:lead.yInches});
  actor.currentModels=2;actor.destroyedModelIds=actor.destroyedModelIds.filter(id=>id!==wing.id);
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'two-zealots-'});
  const runtime=native.melee;
  const menu=(s,type)=>runtime.enumerate(s).parameterDomains.find(d=>d.actionType===type&&d.pieceId===actor.id);
  const roll=apply(runtime,state,menu(state,'charge'),chargeParams(actor,first),6).state;
  const resolve=menu(roll,'resolve_charge'),counts=[];
  for(const gap of [0,400]){
    const move=contact(actor,first,'x'),end=move.path[0];
    move.placements=[{...end,modelId:wing.id,xMilliInches:end.xMilliInches-spacing-gap,rotationDegrees:0}];
    const charged=apply(runtime,roll,resolve,move).state;
    const contributors=charged.pendingAction.eligibleImpactModels;
    assert.equal(charged.pendingAction.impactDice,(gap?1:2)*perModel);
    assert.equal(contributors.find(m=>m.modelId===lead.id).rank,'fighting');
    assert.equal(contributors.find(m=>m.modelId===wing.id)?.rank,gap?undefined:'supporting');
    const offer=menu(charged,'resolve_impact');
    const allocations=contributors.map(row=>({modelId:row.modelId,targetUnitId:first.id,dice:perModel}));
    assert.ok(apply(runtime,charged,offer,{allocations},1).events.some(e=>e.type==='impact_damage'));
    counts.push(charged.pendingAction.impactDice);
  }
  return counts;
}
function rollDashCharge(native,state,domain,parameters,respond){
  let next=apply(native,state,domain,parameters,6).state;
  if(!next.pendingOfficialChargeDeclaration)return next;
  const shells='unit:marauder/concussive-shells-assault-phase@1';
  const options=native.enumerate(next).parameterDomains;
  const reaction=options.find(d=>d.definitionId===shells);
  assert.ok(reaction,'every declared charge in this roster must allow Concussive Shells');
  const selected=respond ? reaction : options.find(d=>d.actionType==='pass_reaction_family_window');
  next=apply(native,next,selected,respond ? {paymentCardInstanceIds:reaction.parameterSchema.paymentCardInstanceIds.const} : {},1).state;
  const finite=native.enumerate(next).candidates.find(a=>a.actionType==='roll_declared_charge');
  assert.ok(finite,'reaction must return to the same charge');
  const {isEnabled,disabledReason,score,details,...roll}=finite;
  next=native.apply(next,roll,{chanceReveals:Array(roll.chance.count).fill(6)}).state;
  assert.deepEqual(next.pendingAction.chargePlan.canonicalParameters?.targets??next.pendingAction.chargePlan.targets,parameters.targets);
  assert.equal((next.officialReactionHistory??[]).filter(r=>r.definitionId===shells).length,Number(respond));
  return next;
}
function checkDash(scene,native){
  const {state,actor,first,second}=fixture(scene,'army_units:artanis');
  const dash='unit:artanis/lightning-dash-assault-phase@1';
  const menu=(s,type)=>native.enumerate(s).parameterDomains.find(d=>d.actionType===type && d.pieceId===actor.id);
  const firstRoll=rollDashCharge(native,state,menu(state,'charge'),chargeParams(actor,first),false);
  const firstCharge=apply(native,firstRoll,menu(firstRoll,'resolve_charge'),contact(actor,first,'x')).state;
  let opened=firstCharge;
  const visited=[];
  for(let step=0;step<12 && opened.officialLightningDashContinuation?.stage!=='reaction';step++){
    const space=native.enumerate(opened);
    const impact=space.parameterDomains.find(d=>d.actionType==='resolve_impact');
    if(impact){
      opened=apply(native,opened,impact,{allocations:[{modelId:actor.models[0].id,targetUnitId:first.id,dice:6}]},1).state;
    }else if(space.candidates.length===1){
      const {isEnabled,disabledReason,score,details,...action}=space.candidates[0];
      opened=native.apply(opened,action,{chanceReveals:Array(action.chance?.count??0).fill(1)}).state;
    }else{
      const choice=space.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window');
      assert.ok(choice,'unexpected impact successor '+JSON.stringify(space.parameterDomains.map(d=>d.actionType)));
      opened=apply(native,opened,choice,{},1).state;
    }
    visited.push(opened.pendingAction?.stage??opened.pendingOfficialReactionWindow?.triggerKind);
  }
  assert.equal(opened.officialLightningDashContinuation?.stage,'reaction',JSON.stringify(visited));
  const opts=native.enumerate(opened).parameterDomains;
  const offer=opts.find(d=>d.definitionId===dash);
  assert.ok(offer,'missing Lightning Dash');
  const fields=offer.parameterSchema;
  assert.ok(fields.followupTargetUnitId.enum.includes(second.id));
  assert.ok(!fields.followupTargetUnitId.enum.includes(first.id));
  const pay={paymentCardInstanceIds:fields.paymentCardInstanceIds.const,followupTargetUnitId:second.id};
  assert.equal(pay.paymentCardInstanceIds.length,1);
  assert.throws(()=>native.instantiate(opened,offer,{...pay,paymentCardInstanceIds:[]}));
  assert.throws(()=>native.instantiate(opened,offer,{...pay,followupTargetUnitId:first.id}));
  for(const use of [false,true]){
    let next=apply(native,opened,use ? offer : opts.find(d=>d.actionType==='pass_reaction_family_window'),use ? pay : {},1).state;
    while(next.pendingOfficialReactionWindow){
      const pass=native.enumerate(next).parameterDomains.find(d=>d.actionType==='pass_reaction_family_window');
      next=apply(native,next,pass,{},1).state;
    }
    assert.equal((next.officialReactionHistory??[]).filter(r=>r.definitionId===dash).length,Number(use));
    const again=menu(next,'charge');
    if(!use){assert.ok(!again);continue;}
    assert.deepEqual(Object.keys(again.constraints.eligibleTargetModelIdsByUnitId),[second.id]);
    const rolling=rollDashCharge(native,next,again,chargeParams(actor,second),true);
    const done=apply(native,rolling,menu(rolling,'resolve_charge'),contact(actor,second,'y'),1).state;
    assert.ok(!done.officialLightningDashContinuation);
    assert.ok(!menu(done,'charge'));
    const events=done.log.flatMap(l=>l.events??[]);
    assert.equal(events.filter(e=>e.type==='impact_triggered_after_successful_charge' && e.pieceId===actor.id).length,1);
    assert.equal(events.filter(e=>e.type==='charge_succeeded' && e.pieceId===actor.id).length,2);
  }
  return {ordinal:8,firstImpacts:1,acceptedCharges:2,passedCharges:1,thirdCharge:false};
}
for(const spec of cases.filter(s=>!only || only.has(s[0]))){
  const [ordinal,unit]=spec;
  try{
    const recipe=recipeFor(unit,ordinal),scene=makeScene(recipe);
    const bind=scene=>createOfficialCharacteristicStatusComponentRuntimeV2({context:inputs.context,spatialState:scene.state,
      definitionIds:scene.characteristicRuntimeDefinitionIds,sourceDefinitionIds:scene.sourceDefinitionIds,...scene.runtimeOptions});
    const native=bind(scene);
    assert.ok(scene.state.officialMeleeFamilySourceBundle.definitionIds.includes('unit:'+unit+'/devastating-charge-assault-phase@1'));
    if(unit==='zealot')assert.equal(scene.state.officialMeleeFamilySourceBundle.definitionIds.includes('unit:zealot/my-life-for-aiur-any-phase@1'),ordinal===241);
    const result=ordinal===8 ? checkDash(scene,native) : checkImpact(scene,native,spec);
    if(ordinal===8){
      const mixed=makeScene(recipe,4,true);
      result.withDefendingMarauder=checkDash(mixed,bind(mixed));
      assert.equal(makeScene(recipe,3).state.officialArtanisDashEnabled,undefined);
    }
    if(unit==='zealot')result.totalWithSupportAndWithout=twoModelImpact(scene,native,spec[2]);
    if(ordinal===240){
      const prior=makeScene(recipe,3);
      assert.ok(prior.state.officialMeleeFamilySourceBundle.definitionIds.includes('unit:zealot/my-life-for-aiur-any-phase@1'));
    }
    console.log(JSON.stringify({...result,ok:true}));
  }catch(error){console.error(JSON.stringify({ordinal,unit,error:error.message,location:error.stack.split('\n').slice(1,3)}));process.exitCode=1;}
}
