import assert from 'node:assert/strict';
import {checkLifecycleAction, checkNoTimedLife} from './support/wave4-pvp-lifecycle-unit-controls.mjs';
import {fileURLToPath} from 'node:url';
import {loadWave4V31FrozenReleaseV1} from './support/wave4-v31-frozen-release-v1.mjs';
import {createWave4PvpScopedTableV1, WAVE4_ALARAK_SCOPE} from './support/wave4-pvp-scoped-table-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1, OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {createOfficialCharacteristicStatusComponentRuntimeV2} from '../packages/product-composition/official-characteristic-status-component-runtime-v2.mjs';
import {createOfficialEngineeringScopedRoundRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {OFFICIAL_ROSTER_LIFECYCLE_PRODUCERS_V2} from '../packages/product-composition/official-unit-lifecycle-family-adapter-v1.mjs';

const inputs = await loadWave4V31FrozenReleaseV1(fileURLToPath(new URL('../',import.meta.url)));
const base=['terran_armed_forces','armory','marine'];
const raven=['terran_armed_forces','armory','raven'];
const nova=mode=>['nova_covert_ops','barracks','nova_'+mode+'_mode'];
const raider=['raynor_s_raiders',null,'marauder'];
const khalai=['khalai','robotics_facility','zealot'];
const queen=['zerg_swarm','accelerating_creep','queen'];
const swarm=['zerg_swarm','accelerating_creep','swarmling__zergling_'];
const vile=['zagara_s_swarm','accelerating_creep','vileling__zergling_'];
const reaver=['khalai','robotics_facility','reaver'];
const cases=[
  ['empty',base,base,[]],
  ['turret',raven,base,['deploy-auto-turret']],
  ['shrapnel',[...raven,['Explosive Shrapnel Shells']],base,['deploy-auto-turret']],
  ['incubation',['stukov_s_forces','healing_pathogen','infested_marine'],vile,['zergling-reconstitution']],
  ['scarab',reaver,base,['pylon-warp-in']],
  ['scarab-turret',reaver,raven,['pylon-warp-in','deploy-auto-turret']],
  ['stealth',nova('stealth'),base,['holo-decoy','griffin-support']],
  ['assault',nova('assault'),base,['holo-decoy','griffin-support']],
  ['queen-incubation',queen,['stukov_s_forces','healing_pathogen','infested_marine'],['spawn-creep-tumor']],
  ['two-novas',nova('assault'),nova('stealth'),['griffin-support','holo-decoy','holo-decoy']],
  ['ingress',raider,base,['rapid-ingress']],
  ['pylon',khalai,base,['pylon-warp-in']],
  ['creep',queen,base,['spawn-creep-tumor']],
  ['swarmling',swarm,base,['zergling-reconstitution']],
  ['vileling',vile,base,['zergling-reconstitution']],
  ['respawns',swarm,vile,['zergling-reconstitution','zergling-reconstitution']],
  ['mixed',nova('stealth'),raven,['holo-decoy','griffin-support','deploy-auto-turret']],
  ['reaver',reaver,nova('assault'),['pylon-warp-in','holo-decoy','griffin-support']],
  ['laser-turret',raider,raven,['rapid-ingress','deploy-auto-turret']],
  ['mixed-respawn',['zerg_swarm',['accelerating_creep','cocoon'],'swarmling__zergling_'],raven,['zergling-reconstitution','deploy-auto-turret']],
];
const filter=process.argv[2] ? new RegExp(process.argv[2]) : null;
for(const [name,one,two,expected] of cases){
  if(filter&&!filter.test(name))continue;
  try{
    const recipes={}, candidates=[one,two].map(([faction,card,unit,upgradeNames=[]],index)=>{
      const sideKey='player'+(index+1), member={unitInstanceId:sideKey+'-unit-1', recordKey:'army_units:'+unit,compositionKind:'small'};
      const factionData={factionRecordKey:'tactical_cards:'+faction,tacticalCardRecordKeys:[card].flat().filter(Boolean).map(key=>'tactical_cards:'+key)};
      recipes[sideKey]={...factionData,units:[{...member,upgradeNames}]};
      return {...factionData,sideKey,scaleId:'Standard',mineralBudget:2000,units:[{...member,upgrades:upgradeNames.map(upgradeName=>({upgradeName}))}]};
    });
    const opening=prepareOfficialStandardEngineeringOpeningV1({releaseContext:inputs.context,dataset:inputs.dataset,snapshot:inputs.snapshot,
      recipes,roomId:'lifecycle-unit-'+name,missionRecordKey:'faction_cards:mission_hold_position',
      deploymentRecordKey:'faction_cards:2NdngLtIeZAprsWr25hM',armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY});
    const args={inputs,opening,candidates,abilityScope:WAVE4_ALARAK_SCOPE,playerRepairs:true,rosterImpactRoutes:true};
    const scene=createWave4PvpScopedTableV1({...args,rosterSourceVersion:2}), state=scene.state;
    if(name==='turret'){
      const old=createWave4PvpScopedTableV1({...args,rosterSourceVersion:1});
      assert.equal(old.state.officialPvpRosterLifecycleVersion,undefined);
      assert.ok(!old.state.officialUnitLifecycleFamilySourceBundle.definitionIds.includes('unit:raven/deploy-auto-turret-movement-phase@1'));
      assert.deepEqual(createWave4PvpScopedTableV1({...args,rosterSourceVersion:2}).state,state);
    }
    const ids=state.officialUnitLifecycleFamilySourceBundle.definitionIds;
    const found=ids.filter(id=>OFFICIAL_ROSTER_LIFECYCLE_PRODUCERS_V2.includes(id));
    assert.deepEqual(found.map(id=>id.split('/')[1].replace(/-(movement|any)(-phase)?@1$/,'')).sort(),[...expected].sort());
    assert.ok(ids.includes('card:stukov_s_forces/hostile-incubation-any@1'));
    const native=createOfficialCharacteristicStatusComponentRuntimeV2({context:inputs.context,spatialState:state,
      definitionIds:scene.characteristicRuntimeDefinitionIds,sourceDefinitionIds:scene.sourceDefinitionIds,...scene.runtimeOptions});
    const round=createOfficialEngineeringScopedRoundRuntimeV1({context:inputs.context,state,nativeActions:native, definitionIds:scene.roundDefinitionIds});
    const controls={};
    if(name==='empty')checkNoTimedLife(state,round);
    const routes=state.officialUnitLifecycleFamilySourceBundle.routes;
    const controlIds=[...found];
    if(name==='incubation')controlIds.push('card:stukov_s_forces/hostile-incubation-any@1');
    if(name.startsWith('scarab'))controlIds.push('unit:reaver/scarab-movement-phase@1');
    let turretState;
    for(const id of controlIds){
      const route=routes.find(r=>r.definitionId===id);
      const owner=candidates.find(c=>c.factionRecordKey===route.recordKey||c.units.some(u=>u.recordKey===route.recordKey));
      const options={};
      if(name==='scarab-turret'&&route.createdUnitRecordKey==='army_units:auto_turret'){
        options.onGenerated=next=>{turretState=next;};options.skipRoundEnd=true;options.firstSide='player1';
      }
      if(name==='scarab-turret'&&route.createdUnitRecordKey==='army_units:scarab'){
        assert.ok(turretState);options.fromState=turretState;
      }
      controls[id]=checkLifecycleAction(state,native,round,route,owner.sideKey,options);
      if(options.fromState)assert.equal(controls[id].removed.length,2);
    }
    console.log(JSON.stringify({name,passed:true,found,controls,roundHash:round.descriptor.runtimeHash}));
  }catch(e){console.error(JSON.stringify({name,passed:false,error:e.message,frame:e.stack.split('\n').slice(1,4)}));process.exitCode=1;}
}
