import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4V31FrozenReleaseV1} from './support/wave4-v31-frozen-release-v1.mjs';
import {createWave4PvpScopedTableV1,WAVE4_ALARAK_SCOPE} from './support/wave4-pvp-scoped-table-v1.mjs';
import {createOfficialCharacteristicStatusComponentRuntimeV2} from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import {createOfficialEngineeringScopedRoundRuntimeV1,initializeOfficialMatchRoundSupplyV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {matchesStarcraftTmgParameterizedPreviewActionV1 as matches} from '../packages/client-domain/staged-ranged-preview-v1.mjs';
const inputs=await loadWave4V31FrozenReleaseV1(fileURLToPath(new URL('../',import.meta.url)));
const recipe=(id,faction,card,upgradeNames=[])=>({factionRecordKey:'tactical_cards:'+faction,tacticalCardRecordKeys:['tactical_cards:'+card],
  units:[{recordKey:'army_units:'+id,unitInstanceId:id,compositionKind:'small',upgradeNames}]});
const recipes={player1:recipe('marine','terran_armed_forces','armory',['Rocket Launcher']),player2:recipe('zealot','khalai','forge')};
const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
  roomId:'hit-pool-ut',recipes,missionRecordKey:'faction_cards:mission_hold_position',deploymentRecordKey:'faction_cards:2NdngLtIeZAprsWr25hM',
  armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
const candidates=Object.entries(recipes).map(([sideKey,r])=>({...r,sideKey,scaleId:'Standard',mineralBudget:2000,
  units:r.units.map(({upgradeNames,...u})=>({...u,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}));
const scene=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE,rosterSourceVersion:4,playerRepairs:true,rosterImpactRoutes:true});
for(const explicitModels of [false,true]){
  const state=structuredClone(scene.state),phase='assault';
  if(explicitModels)state.officialCombatBatchPolicyVersion=1;
  Object.assign(state,{phase,stage:'activation_phases',round:1,activeSideKey:'player1',firstPlayerSideKey:'player1',
    phaseFirstActorByRound:{'1:assault':{round:1,phase,chosenFirstActorSideKey:'player1',markerHolderSideKey:'player1'}}});
  const {battlefieldMapManifest,competitiveMapRoomFreezeSummary,...board}=state.board;
  state.board={...board,mapSourceType:'engineering_fixture',terrain:[],tokens:[],accessPoints:[]};delete state.officialCompetitiveMapRoomFreeze;
  for(const p of state.pieces){
    const x=p.sideKey==='player1'?18 : explicitModels?33:24,y=18;
    Object.assign(p,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:p.models[0].id,xInches:x,yInches:y,elevation:'ground_level'});
    const spacing=p.models[0].baseWidthInches+.03;
    const slots=[[0,0],[-1,0],[1,0],[-.5,.867],[.5,.867],[.5,-.867]];
    p.models.forEach((m,i)=>Object.assign(m,{xInches:x+spacing*slots[i][0],yInches:y+spacing*slots[i][1],isOnField:true,elevation:'ground_level'}));
    state.reserveManifestBySide[p.sideKey].find(r=>r.pieceId===p.id).deploymentStatus='deployed';
  }
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'hit-pool-ut-'});
  initializeOfficialMatchRoundSupplyV1(state,Boolean(state.officialMissionSupplyProfile));
  const native=createOfficialCharacteristicStatusComponentRuntimeV2({context:inputs.context,spatialState:state,
    definitionIds:scene.characteristicRuntimeDefinitionIds,sourceDefinitionIds:scene.sourceDefinitionIds,...scene.runtimeOptions});
  const match=createOfficialEngineeringScopedRoundRuntimeV1({context:inputs.context,state,nativeActions:native,definitionIds:scene.roundDefinitionIds});
  const domain=match.enumerate(state).parameterDomains.find(d=>d.weaponName==='C-14 rifle' && d.pieceId==='marine');
  assert.ok(domain,'ordinary match needs the Marine rifle');
  const target=domain.constraints.targetPlans.find(r=>r.targetUnitId==='zealot');
  const parameters={targetUnitId:'zealot'};
  if(explicitModels){
    const fielded=state.pieces.find(p=>p.id==='marine').models;
    assert.ok(target.eligibleAttackerModelIds.length>0 && target.eligibleAttackerModelIds.length<fielded.length);
    parameters.attackerModelIds=[...target.eligibleAttackerModelIds].reverse();
  }
  const {action}=match.instantiate(state,domain,parameters);
  let stage=action;
  while(stage.sourceAction)stage=stage.sourceAction;
  assert.equal(stage.actionType,'roll_ranged_attack_hit_pool');
  assert.equal(stage.precisionValue,0);
  assert.ok(matches(action,domain,parameters),'genuine staged action, domain and proposed models');
  if(explicitModels)assert.equal(matches(action,domain,{targetUnitId:'zealot',attackerModelIds:parameters.attackerModelIds.slice(1)}),false);
  assert.equal(matches(action,domain,{...parameters,targetUnitId:'marine'}),false);
  const applied=match.apply(state,action,{chanceReveals:Array(action.chance.count).fill(4)});
  assert.ok(applied.events.length);
  console.log(JSON.stringify({ok:true,mode:explicitModels?'explicit_models':'ordinary_roster',precision:stage.precisionValue,
    eligibleModels:target.eligibleAttackerModelIds.length,events:applied.events.map(e=>e.type),planHash:stage.attackPlanHash}));
}
