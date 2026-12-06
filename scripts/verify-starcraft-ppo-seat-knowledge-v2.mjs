import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {ppoSourceTrajectoryPath,readPpoTrajectory} from './lib/ppo-trajectory-file.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {projectStarcraftTmgStateForViewerV3} from '../packages/room-runtime/in-memory-room-v1.mjs';
import {resolveOfficialRosterVisibilityV1} from '../packages/rule-atoms/official-roster-disclosure-rules-kernel-v1.mjs';
import {buildPlayerKnowledge,PLAYER_ENCODER} from '../packages/ppo/player-knowledge-v2.mjs';
import {encodeKnowledgeDecision} from '../packages/ppo/knowledge-features-v2.mjs';
import {createPolicy,evaluate} from '../packages/ppo/actor-critic-v1.mjs';
import {assessFullMatchTraining, requireFullMatchTraining} from '../packages/ppo/full-match-training-v2.mjs';
import {createOfficialBattlefieldTokenV1} from '../packages/rule-atoms/official-battlefield-token-marker-rules-kernel-v1.mjs';
import {renewOfficialPhaseActivationIdentityV1} from '../packages/rule-atoms/official-repeated-activation-identity-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=async p=>JSON.parse(await fs.readFile(path.join(root,p),'utf8'));
const dataset=await read('content/source-releases/wave4-20261127/dataset.json');
const original=(await read('build/ppo-v31/train-01/scenario-source.public.json')).state;
const collection=await read('build/ppo-v31/collection-07/collection.public.json');
const rollout=JSON.parse(await fs.readFile(path.join(collection.results[0].directory,'rollout.json'),'utf8'));
const example=rollout.steps.find(s=>s.semantic.actionType==='choose_automatic_hits_tough_armour');
const candidates=example.candidateProposals.map((proposal,i)=>({key:example.candidateOrder[i],proposal,semantic:example.semantic}));
const freeze={datasetHash:dataset.datasetHash};
function inspect(state, seat) {
  const viewerState=projectStarcraftTmgStateForViewerV3(state,seat);
  return buildPlayerKnowledge({state,viewerState,seat,dataset});
}
function encode(k,seat,menu=[{key:'pass',proposal:{kind:'finite'},semantic:{actionType:'pass'}}], parameterDomains=[]) {
  return encodeKnowledgeDecision({freeze,candidates:menu,roomProjection:{viewer:{seatKey:seat},room:{stateRevision:0,stateHash:'probe'}},
    legalSpace:{sideKey:seat,revision:0,stateHash:'probe',parameterDomains},knowledge:{...k,seat,revision:0,stateHash:'probe',datasetHash:dataset.datasetHash}});
}
function closedState() {
  const state=structuredClone(original);
  const visibility=resolveOfficialRosterVisibilityV1({procedureKind:'roster_visibility_resolution',rosterDisclosureDataBundle:state.officialRosterDisclosureDataBundle,
    rosterRegistryResult:state.officialRosterRegistryResult,rulesOwnedVisibilityRequested:true,playerAgreementSetComplete:true,
    playerClosedListAgreements:['player1','player2'].map(playerId=>({playerId,closedListsAgreed:true}))});
  state.rosterVisibilityResolution=visibility; state.publicRosterDisclosureBySide=visibility.publicDisclosureBySide;
  for(const piece of state.pieces) {piece.isOnField=false;piece.isInReserves=true;for(const model of piece.models)model.isOnField=false;}
  return state;
}
const reports=[];
for(const [seat,other] of [['player1','player2'],['player2','player1']]) {
  const open=inspect(original,seat);
  assert.equal(open.observation.sides.opponent.roster.length,2);
  assert.equal(open.observation.sides.opponent.cards.length,4);
  assert.equal(open.observation.sides.opponent.ownResourceRows,null);
  assert.equal(open.observation.sides.self.units[0].effectiveSupply.mission_marker_control,2);
  assert.equal(open.observation.sides.self.units[0].effectiveSupply.supply_pool_calculation,1);
  const baseline=encode(open,seat);
  for(const change of [
    s=>{s.cardResources[other][1].readiness='exhausted';},
    s=>{s.scores[other]=3;}, s=>{delete s.scores[other];},
    s=>{s.board.missionMarkers[0].controlSideKey=other;},
    s=>{s.board.terrain[0].footprint.minXMilliInches+=500;},
    s=>{s.pieces.find(p=>p.sideKey===other).statuses.push('HIDDEN');},
    s=>{s.pieces.find(p=>p.sideKey===seat).damageMarker=1;},
    s=>{s.officialMissionRuntimeState.roundProgressByRound[s.round]={startRoundApplied:true,scoringApplied:false,endGameChecked:false};}
  ]) {const changed=structuredClone(original);change(changed);assert.notDeepEqual(encode(inspect(changed,seat),seat).global,baseline.global);}
  const marked=structuredClone(original),unit=marked.pieces.find(p=>p.sideKey===other);
  unit.statuses.push({name:'burrowed'},{name:'infestation'});
  renewOfficialPhaseActivationIdentityV1(marked,unit,'a'.repeat(64));
  const token=createOfficialBattlefieldTokenV1({registry:marked.officialBattlefieldTokenMarkerRegistry,
    tokenId:'creep-public-probe',tokenKind:'creep_tumor',coordinate:{x:10,y:12},baseDiameterMm:25,
    stayInPlay:true,createdByPieceId:unit.id,createdRound:marked.round});
  marked.board.tokens=[...marked.board.tokens,token];
  const table=inspect(marked,seat);
  const affected=table.observation.sides.opponent.units.find(u=>u.type===unit.officialUnitRecordKey);
  assert.ok(affected.statuses.some(s=>s.name==='burrowed'));
  assert.ok(affected.statuses.some(s=>s.name==='infestation'));
  assert.equal(affected.renewedThisActivation,true);
  assert.equal(affected.formationStatus,unit.coherencyStatus.status);
  const tumour=table.observation.board.tokens.find(t=>t.tokenKind==='creep_tumor');
  assert.ok(tumour.creator.startsWith('opponent/'));
  assert.deepEqual([tumour.position.x,tumour.position.y,tumour.stayInPlay,tumour.createdRound],[10,12,true,marked.round]);
  assert.notDeepEqual(encode(table,seat).global,baseline.global);
  const paid=structuredClone(original);paid.cardResources[other][1].readiness='exhausted';
  const card=inspect(paid,seat).observation.sides.opponent.cards[1];
  assert.equal(card.payable,0); assert.equal(card.printedResource,1);
  const closed=closedState(),before=inspect(closed,seat);
  assert.equal(before.observation.sides.opponent.roster.length,0);
  assert.equal(before.observation.sides.opponent.units.length,0);
  assert.equal(before.observation.sides.self.units.length,2);
  assert.equal(before.observation.sides.opponent.cards.length,4);
  const hidden=structuredClone(closed),reserve=hidden.pieces.find(p=>p.sideKey===other);
  reserve.officialUnitRecordKey='army_units:reaver';reserve.unitName='Reaver';reserve.selectedUpgrades=['hidden upgrade'];
  hidden.armyBuildingConfigurationBySide[other]={secret:'other plan'};
  hidden.cardResources[other][0].activeEffects=['private record'];
  hidden.cardResources[other][0].resource=73;hidden.futureOutcome={winner:other};
  assert.deepEqual(inspect(hidden,seat),before);
  assert.deepEqual(encode(inspect(hidden,seat),seat),encode(before,seat));
  const differentCount=structuredClone(closed);
  differentCount.pieces=differentCount.pieces.filter(p=>p.id!==reserve.id);
  assert.deepEqual(encode(inspect(differentCount,seat),seat),encode(before,seat));
  const remembered=structuredClone(closed);
  const priorDisclosure=original.publicRosterDisclosureBySide[other].units.find(u=>u.unitInstanceId===reserve.id);
  remembered.publicRosterDisclosureBySide[other].units=[structuredClone(priorDisclosure)];
  const memory=inspect(remembered,seat).observation.sides.opponent;
  assert.equal(memory.roster[0].type,priorDisclosure.recordKey);
  assert.equal(memory.units.length,0);
  const deployed=closed.pieces.find(p=>p.sideKey===other);deployed.isOnField=true;deployed.isInReserves=false;
  for(const model of deployed.models) model.isOnField=true;
  const after=inspect(closed,seat).observation.sides.opponent;
  assert.equal(after.units.length,1);
  assert.ok(after.units[0].fieldedDisclosure.printed.stats.hp);
  assert.deepEqual(after.units[0].fieldedDisclosure.upgrades,[]);
  const changedPool=structuredClone(closed);
  changedPool.officialRoundSupplyState={supplyPoolBySide:{[other]:73},availableSupplyBySide:{[other]:42}};
  assert.deepEqual(inspect(changedPool,seat).observation,inspect(closed,seat).observation);
  changedPool.officialRoundSupplyState.supplyPoolBySide[seat]=6;
  assert.equal(inspect(changedPool,seat).observation.sides.opponent.poolCapacity,6);
  reports.push({seat,other,publicRosters:true,closedReserveCounterfactual:true,publicCardExhaustion:true,
    hiddenPaymentIgnored:true,hiddenReserveCountIgnored:true,priorDisclosedRosterRetained:true,currentScoreDistinguishesMissing:true,visibleChanges:8,closedFieldedUnitVisible:true,burrowedAndInfestationLabels:true,publicCreepToken:true,renewedActivation:true,contextualSupply:[1,2]});
}
const rawSource=await readPpoTrajectory(ppoSourceTrajectoryPath(collection.results[0]));
const domains=rawSource.steps[example.stateRevision].actorInput.legalSpace.parameterDomains;
const armour=domains[0].constraints.armourFacts;
assert.deepEqual(armour.armourRolls,[3,3,4,4]);
const observing=inspect(original,example.toPlay);
const observation=encode(observing,example.toPlay,candidates,domains);
const changedRoll=structuredClone(domains);changedRoll[0].constraints.armourFacts.armourRolls[0]=2;
assert.notDeepEqual(encode(observing,example.toPlay,candidates,changedRoll).global,observation.global);
const futureRoll=structuredClone(domains);futureRoll[0].constraints.futureEvadeRolls=[6];
assert.deepEqual(encode(observing,example.toPlay,candidates,futureRoll),observation);
const alternatives=new Set(observation.candidates.map(r=>JSON.stringify(r.features)));
assert.equal(alternatives.size,candidates.length);
const policy=createPolicy({globalSize:observation.global.length,candidateSize:observation.candidates[0].features.length,encoderVersion:PLAYER_ENCODER,freeze});
const out=evaluate(policy,observation);assert.equal(new Set(out.logProbabilities).size,candidates.length);
const held=assessFullMatchTraining({initialEnvelope:{state:original,stateRevision:0,stateHash:rollout.steps[0].stateHash},finalState:original,rollout,policy,scenario:{fullMatchAdmission:false}});
assert.throws(()=>requireFullMatchTraining(held,rollout),/PPO_FULL_MATCH_TRAINING_REQUIRED/);
// Synthetic positive control for the gate predicate only. No game or optimizer is run here.
const budget={armyResourceBudgetResult:{mineralSpent:2000,mineralBudget:2000,mineralUnspent:0}};
const complete={policy,scenario:{fullMatchAdmission:true},initialEnvelope:{stateHash:'start',stateRevision:0,
  state:{round:1,engagementScale:'Standard',armyCompositionUpgradeAuditsBySide:{player1:budget,player2:budget},
    pieces:['player1','player2'].map(sideKey=>({sideKey,isInReserves:true,isOnField:false}))}},finalState:{terminal:true,terminalReason:'mission_ended'},
  rollout:{rolloutHash:'sample',terminated:true,truncated:false,terminal:{reason:'mission_ended'},
    steps:[{stateRevision:0,stateHash:'start',postStateHash:'one'},{stateRevision:1,stateHash:'one',postStateHash:'end'}]}};
requireFullMatchTraining(assessFullMatchTraining(complete),complete.rollout);
for(const mutate of [
  input=>{input.initialEnvelope.state.armyCompositionUpgradeAuditsBySide.player2={armyResourceBudgetResult:{mineralSpent:1999,mineralBudget:2000,mineralUnspent:1}};},
  input=>{input.rollout.steps[1].stateHash='skipped';},input=>{input.rollout.truncated=true;},
  input=>{input.finalState.terminal=false;},input=>{input.scenario.continuousMovementExcluded=true;},
  input=>{input.initialEnvelope.state.round=5;}
]) {
  const probe=structuredClone(complete);mutate(probe);
  assert.throws(()=>requireFullMatchTraining(assessFullMatchTraining(probe),probe.rollout),/PPO_FULL_MATCH_TRAINING_REQUIRED/);
}
const result={gatePredicateControls:{positive:1,negative:6},encoderVersion:PLAYER_ENCODER, evidenceKind:'saved room + paired counterfactual projection probes',seats:reports,
  actionType:example.semantic.actionType,observedRevision:example.stateRevision,visibleArmourRolls:armour.armourRolls,futureEvadeRollIgnored:true,oldDistinct:1,newDistinct:alternatives.size,
  dimensions:{global:observation.global.length,candidate:observation.candidates[0].features.length},optimizerUpdates:0,
  legacyFixtureRejected:held.reasons,trainingTruth:false};
await atomicWrite(path.join(root,'docs/development/ppo/evidence/player-visibility-v2.public.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
