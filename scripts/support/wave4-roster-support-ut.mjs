import {fileURLToPath} from 'node:url';
import {loadWave4V31FrozenReleaseV1} from './wave4-v31-frozen-release-v1.mjs';
import {createWave4PvpScopedTableV1,WAVE4_ALARAK_SCOPE} from './wave4-pvp-scoped-table-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialCharacteristicStatusComponentRuntimeV2} from '../../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import {createOfficialEngineeringScopedRoundRuntimeV1,initializeOfficialMatchRoundSupplyV1} from '../../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './wave3-room-boundary-fixture-v1.mjs';

export const inputs=await loadWave4V31FrozenReleaseV1(fileURLToPath(new URL('../../',import.meta.url)));
export function army(faction,cards,units){
  return {factionRecordKey:'tactical_cards:'+faction,tacticalCardRecordKeys:cards.map(c=>'tactical_cards:'+c),
    units:units.map(([id,record,...upgradeNames])=>({unitInstanceId:id,recordKey:'army_units:'+record,compositionKind:'small',upgradeNames}))};
}
export const terrans=army('terran_armed_forces',['armory'],[['marine','marine'],['goliath','goliath']]);
export function table(player1,player2=terrans,version=6){
  const recipes={player1,player2};
  const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,recipes,
    roomId:'v31-roster-component-ut',armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY,missionRecordKey:'faction_cards:mission_hold_position',deploymentRecordKey:'faction_cards:2NdngLtIeZAprsWr25hM'});
  const candidates=Object.entries(recipes).map(([sideKey,r])=>({...r,sideKey,scaleId:'Standard',mineralBudget:2000,
    units:r.units.map(({upgradeNames,...unit})=>({...unit,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}))}));
  const scene=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE,playerRepairs:true,rosterImpactRoutes:true,rosterSourceVersion:version});
  const native=createOfficialCharacteristicStatusComponentRuntimeV2({context:inputs.context,spatialState:scene.state,
    definitionIds:scene.characteristicRuntimeDefinitionIds,sourceDefinitionIds:scene.sourceDefinitionIds,...scene.runtimeOptions});
  const match=createOfficialEngineeringScopedRoundRuntimeV1({context:inputs.context,state:scene.state,nativeActions:native,definitionIds:scene.roundDefinitionIds});
  const state=structuredClone(scene.state);
  const {battlefieldMapManifest,competitiveMapRoomFreezeSummary,...board}=state.board;
  state.board={...board,mapSourceType:'engineering_fixture',terrain:[],tokens:[],accessPoints:[]};
  delete state.officialCompetitiveMapRoomFreeze;
  phase(state);
  return {state,native,match,scene};
}
export function phase(s,phase='movement',side='player1',round=1){
  Object.assign(s,{round,stage:'activation_phases',phase,activeSideKey:side,firstPlayerSideKey:side,
    phaseFirstActorByRound:{[round+':'+phase]:{round,phase,markerHolderSideKey:side,chosenFirstActorSideKey:side}}});
}
export function put(s,id,x,y){
  const p=s.pieces.find(row=>row.id===id);
  const lead=p.models[0],slots=[[0,0],[1,0],[-1,0],[.5,.87],[-.5,.87],[.5,-.87],[-.5,-.87]];
  for(let ring=2;slots.length<p.models.length;ring++){
    for(let j=0;j<6*ring;j++){
      const angle=j*Math.PI/(3*ring);slots.push([ring*Math.cos(angle),ring*Math.sin(angle)]);
    }
  }
  const spacing=Math.max(lead.baseWidthInches,lead.baseDepthInches)+.08;
  Object.assign(p,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:lead.id,xInches:x,yInches:y,
    elevation:'ground_level',activatedPhases:{movement:false,assault:false,combat:false}});
  p.models.forEach((m,i)=>Object.assign(m,{xInches:x+slots[i][0]*spacing,yInches:y+slots[i][1]*spacing,isOnField:true,elevation:'ground_level'}));
  s.reserveManifestBySide[p.sideKey].find(r=>r.pieceId===id).deploymentStatus='deployed';
  return p;
}
export function ready(s){declareWave3EngineeringCoherencyV1(s,{planIdPrefix:'roster-ut-'});initializeOfficialMatchRoundSupplyV1(s,Boolean(s.officialMissionSupplyProfile));}
