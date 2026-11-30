import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileWave4PvpDataCandidate,createWave4PvpRosterCandidates} from './compile-wave4-pvp-data-candidate.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {prepareOfficialStandardEngineeringOpeningV1,prepareOfficialStandardReleaseOpeningV2,OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}
  from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import {prepareOfficialSkirmish500EngineeringOpeningV1,prepareOfficialSkirmish500ReleaseOpeningV2}
  from '../packages/product-composition/official-skirmish-500-room-factory-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
import {createWave4PvpScopedTableV1,wave4PvpEntryWitness,WAVE4_VERIFIED_ABILITY_SCOPE,WAVE4_DIRECTED_ABILITY_SCOPE,WAVE4_REAVER_ABILITY_SCOPE,
  WAVE4_ROSTER_ABILITY_SCOPE,WAVE4_TACTICS_ABILITY_SCOPE,WAVE4_PVP_TAL_DARIM_DEFINITIONS,WAVE4_PVP_ADDED_TACTICS,readWave4PvpBoundTactics}
  from './support/wave4-pvp-scoped-table-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [inputs,setups]=await Promise.all([compileWave4PvpDataCandidate(root),loadWave3HumanMatchSetupsV1(root)]);
const {context,dataset,snapshot}=inputs;
const partition=context.resources.armyBuilder.catalogueSelection;
const results=[];
const signed=process.argv.includes('--signed');
const abilityScope=process.argv.includes('--tactics-abilities')?WAVE4_TACTICS_ABILITY_SCOPE
  :process.argv.includes('--roster-abilities')?WAVE4_ROSTER_ABILITY_SCOPE
  :process.argv.includes('--reaver-abilities')?WAVE4_REAVER_ABILITY_SCOPE
  :process.argv.includes('--directed-abilities')?WAVE4_DIRECTED_ABILITY_SCOPE
  :process.argv.includes('--verified-abilities')?WAVE4_VERIFIED_ABILITY_SCOPE:undefined;
const reaver=abilityScope===WAVE4_REAVER_ABILITY_SCOPE;
const rosterBound=abilityScope===WAVE4_ROSTER_ABILITY_SCOPE;
const tactics=abilityScope===WAVE4_TACTICS_ABILITY_SCOPE;
const candidates=createWave4PvpRosterCandidates(reaver||rosterBound||tactics
  ?{reaverDemo:reaver||tactics,firebatFlamerUpgrade:true,siegeTemplateDemo:true,stukovCombatDemo:true,fireWallDemo:true,
    talDarimStandard:rosterBound}:{});
if(reaver){
  const small=candidates.find(row=>row.scaleId==='Skirmish'&&row.sideKey==='player1');
  const standard=candidates.find(row=>row.scaleId==='Standard'&&row.sideKey==='player1');
  small.factionRecordKey=standard.factionRecordKey;
  small.tacticalCardRecordKeys=['tactical_cards:templar_archives'];
  small.units=[...standard.units.map(unit=>({...unit,upgrades:[]})),
    {unitInstanceId:'sentry',recordKey:'army_units:sentry',compositionKind:'small',upgrades:[]}];
}
assert.ok(!abilityScope||signed);
for(const scale of ['Skirmish','Standard']){
  const setup=setups.find(row=>row.scale===scale);
  const standard=scale==='Standard';
  const prepare=standard?prepareOfficialStandardEngineeringOpeningV1:prepareOfficialSkirmish500EngineeringOpeningV1;
  const formal=standard?prepareOfficialStandardReleaseOpeningV2:prepareOfficialSkirmish500ReleaseOpeningV2;
  const recipes=Object.fromEntries(candidates.filter(row=>row.scaleId===scale).map(candidate=>[candidate.sideKey,{
    factionRecordKey:candidate.factionRecordKey,tacticalCardRecordKeys:candidate.tacticalCardRecordKeys,
    units:candidate.units.map(({upgrades,...unit})=>({...unit,upgradeNames:upgrades.map(row=>row.upgradeName)})),
  }]));
  const input={releaseContext:context,dataset,snapshot,recipes,roomId:'wave4-engineering-'+scale.toLowerCase(),
    mapConfiguration:wave3HumanMapConfiguration(setup),deploymentRecordKey:setup.deploymentRecordKey,
    ...(standard?{armySpendPolicy:OFFICIAL_STANDARD_ROOM_UNSPENT_LOST_POLICY}:{})};
  assert.throws(()=>formal(input),/ROOM_ESTIMATED_GEOMETRY_FORBIDDEN/);
  assert.throws(()=>prepare({...input,releaseContext:{...context,allowEngineeringEstimatedGeometry:false}}),
    /ROOM_ENGINEERING_CANDIDATE_REQUIRED/);
  const state=prepare(input);
  assert.equal(state.engagementScale,scale);
  assert.equal(state.officialDeploymentGeometryBinding.deploymentRecordKey,input.deploymentRecordKey);
  const profile=state.armyBuildingEngagementScale.scale.battlefield;
  assert.deepEqual([state.board.widthInches,state.board.heightInches],[profile.lengthMilliInches/1000,profile.widthMilliInches/1000]);
  assert.equal(state.officialAttackProfileCatalogue.sourceBinding.releaseId,context.manifest.releaseId);
  assert.ok(state.officialAttackProfileCatalogue.unitRecordKeys.every(key=>partition.selectedRecordKeys.includes(key)));
  assert.ok(partition.excludedRecordKeys.every(key=>!state.officialAttackProfileCatalogue.unitRecordKeys.includes(key)));
  const sides=Object.fromEntries(Object.entries(state.armyCompositionUpgradeAuditsBySide).map(([side,audit])=>{
    const budget=audit.armyResourceBudgetResult;
    if(!standard)assert.equal(budget.mineralSpent,500);
    const pieces=state.pieces.filter(piece=>piece.sideKey===side);
    assert.deepEqual(pieces.map(piece=>piece.officialUnitRecordKey).sort(),recipes[side].units.map(unit=>unit.recordKey).sort());
    return [side,{mineralSpent:budget.mineralSpent,mineralUnspent:budget.mineralUnspent,unitRecordKeys:pieces.map(piece=>piece.officialUnitRecordKey)}];
  }));
  const signedRoom=signed?await verifySigned(scale,state,candidates.filter(row=>row.scaleId===scale)):null;
  results.push({scale,mineralBudget:setup.minerals,missionRecordKey:state.mission.recordKey,
    deploymentRecordKey:input.deploymentRecordKey,mapSeedId:setup.seedId,board:{widthInches:state.board.widthInches,heightInches:state.board.heightInches},
    phase:state.phase,sides,stateHash:hash(state),attackProfileUnitRecordCount:state.officialAttackProfileCatalogue.unitRecordKeys.length,
    exactFactoryOpeningVerified:true,formalFactoryRejectedEngineeringGeometry:true,...(signedRoom?{signedRoom}:{})});
  console.log(JSON.stringify(results.at(-1)));
}
const proofName=tactics?'pvp-added-tactics-native-openings':rosterBound?'pvp-engineering-tal-darim-openings':reaver?'pvp-engineering-reaver-openings':abilityScope===WAVE4_DIRECTED_ABILITY_SCOPE?'pvp-engineering-directed-openings'
  :abilityScope?'pvp-engineering-ability-openings':signed?'pvp-engineering-signed':'pvp-engineering-openings';
await atomicWrite(path.join(root,'docs/development/wave4/evidence/'+proofName+'.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_pvp_engineering_openings_v1',status:'passed_scoped_openings',
  manifestHash:context.manifest.manifestHash,releaseId:context.manifest.releaseId,sourceHeldDefinitions:39,
  selectedRecordCount:partition.selectedRecordKeys.length,results,signedRoomCreationVerified:signed,
  ...(abilityScope?{abilityScope}:{}),fullMatchAdmission:false,modelCalls:0,
},null,2)+'\n');

async function verifySigned(scale,opening,selected){
  const roomId='wave4-pvp-'+scale.toLowerCase();
  await fs.mkdir(path.join(root,inputs.directory),{recursive:true});
  const directory=await fs.mkdtemp(path.join(root,inputs.directory,scale.toLowerCase()+'-'));
  const scene=createWave4PvpScopedTableV1({inputs,opening,candidates:selected,abilityScope});
  if(rosterBound){
    const expected=Object.values(WAVE4_PVP_TAL_DARIM_DEFINITIONS).flat();
    assert.ok(expected.every(id=>scene.sourceDefinitionIds.includes(id)));
    assert.ok(scene.state.officialTalDarimThresholdPolicy&&scene.state.officialSlayerDirectedActionsPolicy);
    assert.ok(!scene.sourceDefinitionIds.some(id=>/^unit:(reaver|[a-z_]*scarab)\//u.test(id)));
    assert.equal(scene.sourceDefinitionIds.includes('card:warp_prism/phase-any@1'),scale==='Standard');
  }
  let addedTactics;
  if(tactics){
    const ids=Object.values(WAVE4_PVP_ADDED_TACTICS).flat();
    const keys=Object.values(scene.state.cardResources).flat().map(card=>card.officialCardRecordKey);
    const expected=ids.filter(id=>keys.includes('tactical_cards:'+id.slice('card:'.length,id.indexOf('/'))));
    addedTactics=ids.filter(id=>scene.sourceDefinitionIds.includes(id));
    assert.deepEqual(addedTactics,expected);
    assert.equal(addedTactics.length,scale==='Skirmish'?2:4);
    assert.deepEqual(readWave4PvpBoundTactics(scene.state),addedTactics);
    assert.equal(Boolean(scene.state.officialTerranChargeImpactPolicy),scale==='Skirmish');
    assert.equal(Boolean(scene.state.officialDetectionHiddenLossPolicy.includeBattlefieldDetectionIndicators),scale==='Standard');
  }
  const bound=await bindWave4TurretRoom({inputs,directory,...scene});
  const native=bound.open();
  const entries=scale==='Skirmish'?{player1:reaver?'reaver':'slayer',player2:'firebat'}
    :{player1:rosterBound?'slayer':'reaver',player2:'infested_marine'};
  let head;
  try{
    const seats=await native.create(roomId,bound.authority);
    for(let step=0;step<10;step++){
      head=await native.store.loadRoom(roomId);
      const world=head.envelope.state;
      if(Object.values(entries).every(id=>world.pieces.find(piece=>piece.id===id).isOnField))break;
      const menu=bound.runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
      const domain=menu.parameterDomains.find(row=>row.actionType==='deploy'&&row.pieceId===entries[world.activeSideKey]);
      if(domain){
        const {parameters}=wave4PvpEntryWitness(domain,(_,attempt)=>bound.runtime.instantiate(world,domain,attempt));
        await native.commit({roomId,credential:seats[domain.sideKey],operationKey:'entry-'+domain.pieceId,
          select:row=>row.domainId===domain.domainId,parameters:()=>parameters});
      }else{
        const finish=menu.parameterDomains.find(row=>row.actionType==='finish_activation');
        if(finish)await native.commit({roomId,credential:seats[finish.sideKey],operationKey:'finish-'+head.stateRevision,
          select:row=>row.domainId===finish.domainId,parameters:()=>({})});
        else{
          const action=menu.candidates.find(row=>row.actionType==='choose_first_actor'&&row.sourceAction.chosenFirstActorSideKey==='player1')
            ||menu.candidates[0];
          assert.ok(action,'WAVE4_SCOPED_OPENING_SUCCESSOR_REQUIRED:'+scale);
          await native.commit({roomId,credential:seats[action.sideKey||world.activeSideKey||world.firstPlayerSideKey],
            operationKey:'setup-'+head.stateRevision,kind:'finite',select:row=>row.action.actionType===action.actionType
              &&(action.actionType!=='choose_first_actor'||row.action.sourceAction.chosenFirstActorSideKey==='player1')});
        }
      }
    }
    assert.ok(Object.values(entries).every(id=>head.envelope.state.pieces.find(piece=>piece.id===id).isOnField));
  }finally{native.close();}
  const cold=bound.open({readOnly:true});
  try{
    await cold.restoreDependencies(roomId,bound.authority);
    const saved=await cold.store.loadReplayBundle(roomId);
    const journal=saved.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
    const replay=cold.engine.replay({initialEnvelope:saved.initialEnvelope,journal});
    assert.equal(replay.ok,true);
    assert.deepEqual(replay.envelope,head.envelope);
    return {roomId,directoryRef:path.relative(root,directory),signedActions:journal.length,readOnlyColdReplay:true,
      sourceDefinitionIds:scene.sourceDefinitionIds,deployedBySide:entries,stateHash:head.envelope.stateHash,...(addedTactics?{addedTactics}:{})};
  }finally{cold.close();}
}
