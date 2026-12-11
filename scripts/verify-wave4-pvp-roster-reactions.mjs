import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4V31FrozenReleaseV1} from './support/wave4-v31-frozen-release-v1.mjs';
import {createWave4PvpScopedTableV1,WAVE4_ALARAK_SCOPE} from './support/wave4-pvp-scoped-table-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialCharacteristicStatusComponentRuntimeV2} from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import {createOfficialEngineeringScopedRoundRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {projectOfficialLungeRangedTargetDesignationV1} from '../packages/product-composition/official-reaction-family-adapter-v1.mjs';

import {checkWave4ReactionHost} from './support/wave4-pvp-roster-reaction-controls.mjs';

const inputs=await loadWave4V31FrozenReleaseV1(fileURLToPath(new URL('../',import.meta.url)));
const squads=[
  ['khalai',['forge'],['artanis','immortal','zealot'],[
    [7,'artanis','hierarch-s-stand-assault-phase','zealot'],[60,'immortal','improved-barrier-any-phase']]],
  ['khalai',['forge'],[['immortal','Shield Overcharge']],[[62,'immortal','shield-overcharge-any-phase']]],
  ['stukov_s_forces',['healing_pathogen'],['hydralisk','roach'],[[53,'hydralisk','lunge-assault-phase','roach']]],
  ['raynor_s_raiders',[],['marauder','marine','medic'],[[91,'marauder','concussive-shells-assault-phase','marine'],[103,'medic','life-support-any-phase','marine']]],
  ['nova_covert_ops',['barracks'],['nova_stealth_mode'],[[116,'nova_stealth_mode','head-shot-assault-phase']]],
  ['zerg_swarm',['accelerating_creep','hydralisk_den'],['queen','hydralisk'],[[142,'queen','restoration-any-phase','hydralisk'],[145,'queen','transfusion-any-phase','hydralisk']]],
  ['templar_caste',[],['tassadar','high_templar',['sentry','Hallucination','Solid-Field Projectors'],'zealot'],[
    [187,'sentry','hallucination-assault-phase','zealot'],[188,'sentry','restoration-any-phase','zealot']]],
  ['nova_covert_ops',['armory'],['spec_ops_marauder__marauder_','marine'],[[199,'spec_ops_marauder__marauder_','suppression-shells-assault-phase','marine']]],
  ['templar_caste',['forge','templar_archives'],['tassadar','twilight_templar__high_templar_','zealot'],[[217,'twilight_templar__high_templar_','bound-by-the-khala-any-phase','zealot']]],
  ['zerg_swarm',['accelerating_creep'],[['vile__roach_','Burrow Ambush'],'roach'],[[222,'vile__roach_','debilitating-saliva-any-phase','roach']]],
  ['zagara_s_swarm',['reactive_creep'],['zagara','queen'],[[238,'zagara','transfusion-any-phase','queen']]],
  ['khalai',['robotics_facility'],[['zealot','Zealous Round']],[[243,'zealot','zealous-round-assault-phase']]],
  ['nerazim',[],['zeratul'],[[246,'zeratul','prophetic-vision-any-phase']]],
];
function recipe(side,faction,cards,units) {
  return {factionRecordKey:'tactical_cards:'+faction,tacticalCardRecordKeys:cards.map(c=>'tactical_cards:'+c),
    units:units.map(row=>{const [unit,...upgradeNames]=[row].flat();return {recordKey:'army_units:'+unit,unitInstanceId:side+'-'+unit,compositionKind:'small',upgradeNames};})};
}
function sceneFor(faction,cards,units,version=3,enemy=['terran_armed_forces',['armory'],['marine']]){
  const recipes={player1:recipe('player1',faction,cards,units),player2:recipe('player2',...enemy)};
  const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
    recipes,roomId:'reaction-unit',missionRecordKey:'faction_cards:mission_hold_position',deploymentRecordKey:'faction_cards:2NdngLtIeZAprsWr25hM',
    armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
  const candidates=Object.entries(recipes).map(([sideKey,r])=>({...r,sideKey,scaleId:'Standard',mineralBudget:2000,
    units:r.units.map(({upgradeNames,...u})=>({...u,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}));
  return createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE,playerRepairs:true,rosterImpactRoutes:true,rosterSourceVersion:version});
}
function deploy(state,piece,x,y){
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id,xInches:x,yInches:y,elevation:'ground_level',activatedPhases:{movement:false,assault:false,combat:false}});
  const slots=[[0,0],[-1,0],[-.5,.8661],[.5,.8661],[-.5,-.8661],[.5,-.8661],[1,0]];
  const step=Math.max(piece.models[0].baseWidthInches,piece.models[0].baseDepthInches)+.02;
  for(const [i,m] of piece.models.entries()){
    const [a,b]=slots[i];Object.assign(m,{xInches:x+a*step,yInches:y+b*step,isOnField:true,elevation:'ground_level'});
  }
  state.reserveManifestBySide[piece.sideKey].find(r=>r.pieceId===piece.id).deploymentStatus='deployed';
}
function choose(adapter,state,domain,parameters){
  return adapter.apply(state,{action:adapter.preview(state,{domain,parameters}).action});
}
function paramsFor(domain){
  const params={};
  for(const k of domain.parameterSchema.required){
    const field=domain.parameterSchema[k];
    params[k]=field?.const??field?.enum?.[0];
    assert.notEqual(params[k],undefined,k);
  }
  return params;
}
function checkWindow(initial,native,spec){
  const [ordinal,unit,ability,ally]=spec, id='unit:'+unit+'/'+ability+'@1',state=structuredClone(initial);
  const route=native.reactionBundle.routes.find(r=>r.definitionId===id);
  assert.ok(route,'source '+id);
  const actor=state.pieces.find(p=>p.id==='player1-'+unit),friend=ally&&state.pieces.find(p=>p.id==='player1-'+ally);
  const foe=state.pieces.find(p=>p.sideKey==='player2');
  const attacker=ordinal===116?actor:foe,target=route.sourceMustEqualTarget||!friend?actor:friend;
  const phase=route.phase==='any'?'assault':route.phase;
  Object.assign(state,{round:1,stage:'activation_phases',phase,activeSideKey:attacker.sideKey,firstPlayerSideKey:attacker.sideKey,
    phaseFirstActorByRound:{['1:'+phase]:{round:1,phase,chosenFirstActorSideKey:attacker.sideKey,markerHolderSideKey:attacker.sideKey}}});
  const {battlefieldMapManifest,competitiveMapRoomFreezeSummary,...board}=state.board;
  state.board={...board,mapSourceType:'engineering_fixture',terrain:[],tokens:[],accessPoints:[]};delete state.officialCompetitiveMapRoomFreeze;
  deploy(state,actor,18,16);if(friend){
    const gap=({142:1.046,145:1.138})[ordinal];
    deploy(state,friend,18,gap?16+gap+(actor.models[0].baseWidthInches+friend.models[0].baseWidthInches)/2:20);
  }
  deploy(state,foe,23,16);
  if(ordinal===116)deploy(state,state.pieces.find(p=>p.id==='player2-medic'),23,20);
  actor.statuses.push({statusName:'Stationary',statusKind:'status'});
  target.statuses.push({statusName:'Shielded',statusKind:'status'},{statusName:'Infestation',statusKind:'DEBUFF'});
  target.damageMarker=2;
  if(ordinal===217)state.cardResources.player1.find(c=>c.officialCardRecordKey==='tactical_cards:forge').readiness='exhausted';
  const context={attackerPieceId:attacker.id,targetPieceId:target.id,chargingPieceId:attacker.id,actorPieceId:attacker.id,
    enemyReactionAllowed:true,incomingDamage:3,evadeDiceCount:2,attackKind:'ranged',declaredTargetUnitIds:[target.id],validTargetUnitIds:[target.id,actor.id],
    eligibleSources:[{sourcePieceId:actor.id}],...(route.weaponName?{weaponProfileKey:route.recordKey+'::assault::'+route.weaponName}:{}),
    ...(route.persistentRangedHitDebuff?{rangedHitDebuffOwnerV1:true}:{})};
  if(ordinal===53)context.rangedTargetDesignation=projectOfficialLungeRangedTargetDesignationV1(state,{actionType:'ranged_attack',pieceId:attacker.id,sideKey:attacker.sideKey,targetId:target.id,rangedPlan:{attackPlanHash:hash({id,target:target.id})}});
  const adapter=native.reactionAdapter,sourceActionHash=hash({id,context}),resumeActionHash=hash({parent:id,ordinal});
  const packet={triggerKind:route.triggerKind,phase,activeSideKey:attacker.sideKey,activationId:'activation-1',sourceActionHash,resumeActionHash,context};
  function assertIneligible(changed,patch={}){
    const opened=adapter.openReactionWindow(changed,{...packet,context:{...context,...patch}});
    let next=opened.state;
    if(attacker.sideKey!=='player1'){
      const pass=adapter.legalSpace(next,{sideKey:attacker.sideKey}).parameterDomains.find(d=>d.actionType==='pass_reaction_family_window');
      next=choose(adapter,next,pass,{}).state;
    }
    assert.ok(!adapter.legalSpace(next,{sideKey:'player1'}).parameterDomains.some(d=>d.definitionId===id && d.sourceInstanceId===actor.id));
  }
  if([7,91,187,199].includes(ordinal)){
    const far=structuredClone(state);deploy(far,far.pieces.find(p=>p.id===actor.id),35,30);assertIneligible(far);
  }
  if(ordinal===7){assertIneligible(state,{validTargetUnitIds:[target.id]});assertIneligible(state,{targetPieceId:actor.id});}
  if(ordinal===60 || ordinal===62){
    const withoutShield=structuredClone(state);withoutShield.pieces.find(p=>p.id===actor.id).statuses=[];assertIneligible(withoutShield);
  }
  if(ordinal===187)assertIneligible(state,{attackKind:'melee'});
  if(ordinal===116)assertIneligible(state,{weaponProfileKey:'army_units:marine::assault::C-14 Gauss Rifle'});
  const opened=adapter.openReactionWindow(state,packet),triggerHash=opened.events[0].triggerHash;
  for(const accept of [false,true]){
    let s=opened.state;
    for(const sideKey of [attacker.sideKey,attacker.sideKey==='player1'?'player2':'player1']){
      const inactive=sideKey==='player1'?'player2':'player1';
      assert.equal(adapter.legalSpace(s,{sideKey:inactive}).parameterDomains.length,0);
      const menu=adapter.legalSpace(s,{sideKey}).parameterDomains;
      const domain=sideKey==='player1'&&accept?menu.find(d=>d.definitionId===id&&d.sourceInstanceId===actor.id):menu.find(d=>d.actionType==='pass_reaction_family_window');
      assert.ok(domain,'missing '+id+' for '+sideKey);
      const params=paramsFor(domain);
      if(params.paymentCardInstanceIds?.length)assert.throws(()=>adapter.preview(s,{domain,parameters:{...params,paymentCardInstanceIds:[]}}));
      s=choose(adapter,s,domain,params).state;
    }
    assert.ok(!s.pendingOfficialReactionWindow);
    const receipt=s.officialReactionResolutionHistory.find(r=>r.triggerHash===triggerHash);
    assert.equal(receipt.resumeActionHash,resumeActionHash);
    const consumed=adapter.consumeReactionWindow(s,{triggerHash});
    const effect=consumed.projection.effects.find(e=>e.definitionId===id);
    assert.equal(Boolean(effect),accept);
    if(effect){
      assert.equal(effect.effectKind,route.effectKind);
      const fields={
        7:{redirectTargetPieceId:actor.id},60:{maximumWeaponDamage:1},62:{tough:2},91:{speedModifier:-2},
        116:{weaponDamage:3,concentratedFire:1},142:{removedStatusCount:1},145:{damageReduction:2},
        187:{evadeEligible:true},188:{removedStatusCount:1},199:{speedModifier:-3},222:{hitModifier:-1},
        238:{damageReduction:2},243:{targetMarkedActivated:true,damageReduction:2},246:{evadeThreshold:4,evadeUnmodifiable:true},
      };
      for(const [key,value] of Object.entries(fields[ordinal]??{}))assert.equal(effect[key],value,key);
      if(ordinal===53)assert.deepEqual([effect.followup.actionType,effect.followup.actorPieceId,effect.followup.targetPieceId],['move',actor.id,foe.id]);
      if(ordinal===103)assert.equal(effect.damageReduction,actor.models.length);
      if(ordinal===217)assert.equal(s.cardResources.player1.find(c=>c.cardInstanceId===effect.refreshedCardInstanceId).readiness,'ready');
    }
    if(ordinal===142 || ordinal===188)assert.equal(s.pieces.find(p=>p.id===target.id).statuses.some(status=>status.statusKind==='DEBUFF'),!accept);
    if(ordinal===243)assert.equal(s.pieces.find(p=>p.id===target.id).activatedPhases[phase],accept);
    assert.throws(()=>adapter.consumeReactionWindow(consumed.state,{triggerHash}));
  }
  const host=checkWave4ReactionHost(native,state,{ordinal,route,actor,foe,target,paramsFor});
  return {ordinal,id,trigger:route.triggerKind,effect:route.effectKind,host};
}
function boundaryControls(){
  const free=sceneFor('khalai',['forge'],['immortal','zealot']);
  const paid=sceneFor('khalai',['forge'],[['immortal','Shield Overcharge'],['zealot','Zealous Round']]);
  const earlier=sceneFor('khalai',['forge'],[['immortal','Shield Overcharge'],['zealot','Zealous Round']],2);
  const ids=scene=>scene.state.officialReactionFamilySourceBundle.definitionIds;
  for(const id of ['unit:immortal/shield-overcharge-any-phase@1','unit:zealot/zealous-round-assault-phase@1']){
    assert.ok(!ids(free).includes(id));assert.ok(ids(paid).includes(id));assert.ok(!ids(earlier).includes(id));
  }
  assert.ok(ids(free).includes('unit:immortal/improved-barrier-any-phase@1'));
  assert.equal(earlier.state.officialPvpRosterReactionVersion,undefined);
  assert.equal(paid.state.officialPvpRosterReactionVersion,3);
  const pairs=[
    [['nova_covert_ops',['barracks'],['nova_stealth_mode']],['khalai',['forge'],['artanis','immortal','zealot']]],
    [['zagara_s_swarm',['reactive_creep'],['zagara','zergling']],['khalai',['forge'],['immortal']]],
    [['raynor_s_raiders',[],['marauder','medic']],['templar_caste',[],['tassadar','high_templar',['sentry','Hallucination','Solid-Field Projectors'],'zealot']]],
  ];
  for(const [first,second] of pairs){
    const scene=sceneFor(...first,3,second);
    const native=createOfficialCharacteristicStatusComponentRuntimeV2({context:inputs.context,spatialState:scene.state,
      definitionIds:scene.characteristicRuntimeDefinitionIds,sourceDefinitionIds:scene.sourceDefinitionIds,...scene.runtimeOptions});
    const round=createOfficialEngineeringScopedRoundRuntimeV1({context:inputs.context,state:scene.state,nativeActions:native,definitionIds:scene.roundDefinitionIds});
    assert.ok(native.targetReactions && round.descriptor.runtimeHash);
    if(first[0]==='nova_covert_ops')assert.ok(native.rangedDeclaration);
    if(first[0]==='raynor_s_raiders')assert.ok(native.chargeDeclaration);
  }
  console.log(JSON.stringify({control:'purchases_legacy_and_mixed_rosters',mixedRosters:pairs.length,ok:true}));
}
if(!process.argv[2] || process.argv[2]==='boundaries')boundaryControls();
const filter=process.argv[2]&&new Set(process.argv[2].split(',').map(Number));
for(const [faction,cards,units,specs] of squads){
  const selected=specs.filter(s=>!filter||filter.has(s[0]));if(!selected.length)continue;
  try{
    const enemy=specs.some(([ordinal])=>ordinal===60) ? ['nova_covert_ops',['barracks'],['nova_stealth_mode']]
      : specs.some(([ordinal])=>ordinal===116) ? ['raynor_s_raiders',[],['marine','medic']] : undefined;
    const scene=sceneFor(faction,cards,units,3,enemy),native=createOfficialCharacteristicStatusComponentRuntimeV2({context:inputs.context,spatialState:scene.state,
      definitionIds:scene.characteristicRuntimeDefinitionIds,sourceDefinitionIds:scene.sourceDefinitionIds,...scene.runtimeOptions});
    const round=createOfficialEngineeringScopedRoundRuntimeV1({context:inputs.context,state:scene.state,nativeActions:native,definitionIds:scene.roundDefinitionIds});
    for(const spec of selected){
      const result=checkWindow(scene.state,native,spec);
      console.log(JSON.stringify({...result,ok:true,runtimeHash:round.descriptor.runtimeHash}));
    }
  }catch(e){console.error(JSON.stringify({ordinals:selected.map(s=>s[0]),error:e.message,stack:e.stack.split('\n').slice(1,6)}));process.exitCode=1;}
}
