import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileWave4PvpDataCandidate,createWave4PvpRosterCandidates} from './compile-wave4-pvp-data-candidate.mjs';
import {WAVE4_TIMING_ABILITY_SCOPE,createWave4PvpScopedTableV1} from './support/wave4-pvp-scoped-table-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './support/wave3-room-boundary-fixture-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {loadWave3HumanMatchSetupsV1,wave3HumanMapConfiguration} from '../packages/product-composition/wave3-human-match-v1.mjs';
import {prepareOfficialSkirmish500EngineeringOpeningV1} from '../packages/product-composition/official-skirmish-500-room-factory-v1.mjs';
import {refreshOfficialReleaseRosterDerivedStateV2} from '../packages/product-composition/official-release-roster-state-v2.mjs';
import {createOfficialSpecialTerrainAgreementV1} from '../packages/rule-atoms/official-special-terrain-rules-kernel-v1.mjs';
import {createOfficialTerrainElevationAgreementV1} from '../packages/rule-atoms/official-elevation-effective-size-rules-kernel-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [inputs,setups]=await Promise.all([compileWave4PvpDataCandidate(root),loadWave3HumanMatchSetupsV1(root)]);
const {context,dataset,snapshot}=inputs;
const instantControl=process.argv.includes('--instant-control');
const weapon=instantControl?'Perdition Flamethrower':'Quad K12';
const setup=setups.find(row=>row.scale==='Skirmish');
const candidates=createWave4PvpRosterCandidates({firebatFlamerUpgrade:true,fireWallDemo:true}).filter(row=>row.scaleId==='Skirmish');
const recipes=Object.fromEntries(candidates.map(({sideKey,factionRecordKey,tacticalCardRecordKeys,units})=>[
  sideKey,{factionRecordKey,tacticalCardRecordKeys,
    units:units.map(({upgrades,...unit})=>({...unit,upgradeNames:upgrades.map(upgrade=>upgrade.upgradeName)}))},
]));
const opening=prepareOfficialSkirmish500EngineeringOpeningV1({releaseContext:context,dataset,snapshot,recipes,
  roomId:'wave4-v18-ground-armour',mapConfiguration:wave3HumanMapConfiguration(setup),deploymentRecordKey:setup.deploymentRecordKey});
const scope=createWave4PvpScopedTableV1({inputs,opening,candidates,abilityScope:WAVE4_TIMING_ABILITY_SCOPE});
const definitionId='card:forge/ground-armor-any@2';
const timingIds=inputs.inventory.timingReactionDefinitionIds;
assert.equal(timingIds.length,11);
assert.ok(timingIds.every(id=>scope.state.officialReactionFamilySourceBundle.definitionIds.includes(id)));
assert.ok(!scope.state.officialReactionFamilySourceBundle.definitionIds.includes(definitionId.replace('@2','@1')));

const declared=structuredClone(scope.state);
delete declared.officialCompetitiveMapRoomFreeze;
const [terrain]=declared.board.terrain;
declared.board.terrain=[terrain];
declared.board.specialTerrainAgreement=createOfficialSpecialTerrainAgreementV1({
  terrainEntries:declared.board.specialTerrainAgreement.terrainEntries.filter(entry=>entry.terrainId===terrain.id),
});
declared.board.terrainElevationAgreement=createOfficialTerrainElevationAgreementV1({supportRelations:[]});
const slayer=declared.pieces.find(piece=>piece.officialUnitRecordKey==='army_units:slayer__stalker_');
const attackerRecordKey=instantControl?'army_units:firebat':'army_units:marauder';
const attacker=declared.pieces.find(piece=>piece.officialUnitRecordKey===attackerRecordKey);
for(const [piece,x] of [[slayer,18],[attacker,12]]){
  Object.assign(piece,{isOnField:true,isInReserves:false,deploymentStatus:'deployed',leadingModelId:piece.models[0].id});
  for(const [index,model] of piece.models.entries()){
    const columns=piece===slayer?1:2;
    Object.assign(model,{isOnField:true,elevation:'ground_level',
      xInches:x+(index%columns)*(model.baseWidthInches+0.1),yInches:12+Math.floor(index/columns)*(model.baseDepthInches+0.1)});
  }
}
const state=refreshOfficialReleaseRosterDerivedStateV2({context,state:declared});
declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'wave4-v18-ground-armour',coherencyRangeForPiece:piece=>piece.id===slayer.id?4000:undefined});
for(const side of ['player1','player2'])assert.equal(state.armyCompositionUpgradeAuditsBySide[side].armyResourceBudgetResult.mineralSpent,500);
const forge=world=>world.cardResources.player1.find(card=>card.officialCardRecordKey==='tactical_cards:forge');
assert.equal(forge(state).readiness,'ready');

const parent=path.join(root,'build/wave4-web/timing-v18-native-');
const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice(9);
const directory=resume?path.resolve(root,resume):await fs.mkdtemp(parent);
assert.ok(directory.startsWith(parent));
console.log(JSON.stringify({directoryRef:path.relative(root,directory)}));
const bound=await bindWave4TurretRoom({inputs,...scope,state,directory,
  scenario:{...scope.scenario,kind:'wave4_scoped_ground_armour_in_normal_ranged_attack',declaredInitialPositions:true,declaredInitialTerrain:true}});
const {runtime}=bound;
const attack=world=>world.log.flatMap(row=>row.events||[]).find(event=>event.type==='ranged_attack'&&event.pieceId===attacker.id);
const sourceAction=action=>action.sourceAction?sourceAction(action.sourceAction):action;
let verified;
const native=bound.open();
try{
  for(let attempt=0;attempt<5&&!verified;attempt++){
    const roomId='wave4-v18-ground-armour-'+attempt;
    const seats=await native.create(roomId,bound.authority,{matchId:roomId+'-v1'});
    for(let step=0;step<24;step++){
      const head=await native.store.loadRoom(roomId),world=head.envelope.state;
      const resolved=attack(world);
      if(resolved){
        if(resolved.stages.armour.dice>0&&forge(world).readiness===(instantControl?'ready':'exhausted'))verified={roomId,head};
        break;
      }
      const menu=runtime.enumerate(world,{matchBinding:head.envelope.matchBinding});
      const side=world.activeSideKey;
      let domain=menu.parameterDomains.find(row=>row.definitionId===definitionId);
      let parameters;
      if(domain){
        assert.equal(side,'player1');
        assert.equal(world.pendingOfficialReactionWindow.triggerKind,'before_armour_roll');
      }else{
        domain=menu.parameterDomains.find(row=>row.actionType==='ranged_attack'&&row.pieceId===attacker.id&&row.weaponName===weapon);
        if(domain)parameters={targetUnitId:slayer.id};
        else domain=menu.parameterDomains.find(row=>row.parameterKind?.includes('pool_choice')||row.parameterKind?.includes('casualty')
          ||['choose_ranged_precision_hits','choose_ranged_tough_armour','pass_reaction_family_window'].includes(row.actionType));
      }
      const finite=domain?null:menu.candidates.find(row=>row.actionType==='choose_first_actor'
        &&sourceAction(row).chosenFirstActorSideKey==='player2')
        ||menu.candidates.find(row=>row.actionType==='pass')||menu.candidates[0];
      assert.ok(domain||finite,'WAVE4_TIMING_PVP_SUCCESSOR_REQUIRED:'+world.phase);
      await native.commit({roomId,credential:seats[(domain??finite).sideKey??side],operationKey:'timing-'+head.stateRevision,
        ...(domain?{select:row=>row.domainId===domain.domainId,parameters:()=>parameters??timingParameters(domain)}
          :{kind:'finite',select:row=>row.action.actionType===finite.actionType&&(finite.actionType!=='choose_first_actor'
            ||sourceAction(row.action).chosenFirstActorSideKey===sourceAction(finite).chosenFirstActorSideKey)})});
      console.log(JSON.stringify({attempt,revision:head.stateRevision+1,action:(domain??finite).actionType}));
    }
  }
  assert.ok(verified,'WAVE4_TIMING_PVP_ARMOUR_SETTLEMENT_REQUIRED');
}finally{native.close();}
const cold=bound.open({readOnly:true});
try{
  const {roomId,head}=verified;
  await cold.restoreDependencies(roomId,bound.authority);
  const bundle=await cold.store.loadReplayBundle(roomId);
  const journal=bundle.privateJournal.filter(row=>row.payload.type==='accepted_transition').map(row=>row.payload.payload.receipt);
  const replay=cold.engine.replay({initialEnvelope:bundle.initialEnvelope,journal});
  assert.equal(replay.ok,true);
  assert.deepEqual(replay.envelope,head.envelope);
  const reaction=journal.find(row=>row.events.some(event=>event.type==='reaction_ability_resolved'&&event.definitionId===definitionId));
  const damage=journal.find(row=>row.events.some(event=>event.type==='ranged_attack'&&event.pieceId===attacker.id));
  assert.ok(damage?.refereeSignature);
  if(instantControl)assert.equal(reaction,undefined);
  else assert.ok(reaction?.refereeSignature&&reaction.postStateRevision<damage.postStateRevision);
  const {stages,attackResolutionHash}=attack(replay.envelope.state);
  assert.ok(stages.armour.dice>0);
  if(!instantControl)assert.equal(stages.armour.toughValue,1);
  const proof={schema:'starcraft_tmg_wave4_pvp_timing_native_v1',status:'passed_scoped_native_ranged_settlement',
    directoryRef:path.relative(root,directory),roomId,abilityScope:WAVE4_TIMING_ABILITY_SCOPE,timingIds,
    declaredInitialPositions:true,declaredInitialTerrain:true,budgetBySide:{player1:500,player2:500},
    definitionId,...(reaction?{reactionRevision:reaction.postStateRevision,defenderSideKey:reaction.action.sideKey}:{}),
    attackRevision:damage.postStateRevision,instantControl,weapon,attackResolutionHash,armour:stages.armour,damage:stages.damage,
    exhaustedOwnForge:forge(replay.envelope.state).readiness==='exhausted',signedActions:journal.length,
    stateHash:head.envelope.stateHash,readOnlyColdReplay:true,
    sourceHeldDefinitions:39,newGameAtoms:0,fullMatchAdmission:false,trainingTruth:false,modelCalls:0};
  const evidence=instantControl?'pvp-timing-native-instant-control.public.json':'pvp-timing-native.public.json';
  await atomicWrite(path.join(root,'docs/development/wave4/evidence',evidence),JSON.stringify(proof,null,2)+'\n');
  console.log(JSON.stringify(proof));
}finally{cold.close();}
