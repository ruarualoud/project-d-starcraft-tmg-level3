import assert from 'node:assert/strict';
import {changedAssaultMatchupsV1, readAssaultPriorityEvidenceV1 as read} from '../packages/online-agent-session/assault-priority-evidence-v1.mjs';

const sides = ['player1', 'player2'];
const authority = {gameId:'sc', roomId:'room', matchBindingHash:'match', seatKey:'player2',
  stateRevision:29, stateHash:'state', spatialObservationHash:'view', legalSpaceHash:'menu',
  releaseBinding:{runtimeHash:'rules', manifestHash:'release'}, sceneScope:{kind:'live_room'}};
const finiteActions = sides.map(side => ({candidateId:side, action:{actionType:'choose_first_actor',
  phase:'assault', sideKey:'player2', chosenFirstActorSideKey:side}}));
const units = sides.map(side => ({unitId:side, unitName:side, sideKey:side}));
const input = {spatialActionSpace:{authority, finiteActions, parameterDomains:[]},
  spatialObservation:{units, viewer:{seatKey:'player2', visibilityScope:'seat',sourceWasExactViewerShape:true},
    stateHash:'state', observationHash:'view'}};
const evidence = {status:'known', scope:'immediate_visible_parameterized_ranged_attacks',
  branches:sides.map((side, i) => ({candidateId:side, firstActor:side, phase:'assault', markerHolder:'player2',
    shots:[{shooter:side, weapon:'Test', targets:[{unitId:sides[1-i], hitDice:2}]}]}))};
const record = {authority, candidateIds:sides, evidence};
function get(i = input, r = record) {
  return read(i, new Map([['state', r]]));
}
assert.equal(read(input), null);
assert.equal(read(input, new Map()).reason, 'no_prepared_evidence');
assert.deepEqual(get().branches, evidence.branches);
for (const key of ['stateRevision','stateHash','seatKey','roomId','matchBindingHash','spatialObservationHash','legalSpaceHash']) {
  const altered = structuredClone(record);
  altered.authority[key] = 'stale';
  assert.equal(get(input, altered).status, 'unknown');
}
for (const key of ['runtimeHash','manifestHash']) {
  const stale = structuredClone(record);
  stale.authority.releaseBinding[key] = 'stale';
  assert.equal(get(input, stale).status, 'unknown');
}
const alternate = structuredClone(input);
alternate.spatialActionSpace.authority.sceneScope.kind = 'hypothetical';
assert.equal(get(alternate), null);
const singleton = structuredClone(input);
singleton.spatialActionSpace.finiteActions.pop();
assert.equal(get(singleton), null);
const otherPhase = structuredClone(input);
otherPhase.spatialActionSpace.finiteActions[0].action.phase = 'movement';
assert.equal(get(otherPhase), null);
const staleMenu = structuredClone(record);
staleMenu.candidateIds[1] = 'stale';
assert.equal(get(input, staleMenu).status, 'unknown');
const injected = structuredClone(record);
injected.evidence.branches[0].shots[0].targets[0].unitId = 'private';
assert.equal(get(input, injected).status, 'unknown');
const oversized = structuredClone(record);
oversized.evidence.branches[0].shots = Array(33).fill(evidence.branches[0].shots[0]);
assert.equal(get(input, oversized).status, 'unknown');
const unrelated = structuredClone(record);
unrelated.evidence.branches[0].hiddenHostField = 'test';
assert.deepEqual(get(input, unrelated), get());
const appeared = {material:true, kind:'opponent_unit_appeared', subject:'player1', factId:'fact',
  nearestOwnVisibleUnits:[{unitId:'player2', straightRoundBaseGapMilliInches:2900}]};
const focus = changedAssaultMatchupsV1(get(), {facts:[appeared]});
assert.equal(focus.length, 1);
assert.equal(changedAssaultMatchupsV1(get(), {facts:[{...appeared, kind:'opponent_position_changed'}]}).length, 1);
assert.deepEqual(focus[0].firstActorOptions.map(o => [o.shooter, o.target, o.immediateRangedOption]),
  [['player1','player2',true],['player2','player1',true]]);
const distant = structuredClone(record);
distant.evidence.branches[0].shots = [];
distant.evidence.branches[1].shots = [];
assert.deepEqual(changedAssaultMatchupsV1(get(input, distant), {facts:[appeared]})[0]
  .firstActorOptions.map(o => o.immediateRangedOption), [false,false]);
assert.deepEqual(changedAssaultMatchupsV1({status:'unknown'}, {facts:[appeared]}), []);
assert.deepEqual(changedAssaultMatchupsV1(get(), {facts:[{...appeared, subject:'off-table'}]}), []);
assert.deepEqual(changedAssaultMatchupsV1(get(), {facts:[{...appeared, material:false}]}), []);
assert.deepEqual(changedAssaultMatchupsV1(get(), {facts:[{...appeared, kind:'own_unit_appeared'}]}), []);
assert.equal(changedAssaultMatchupsV1(get(), {facts:Array(10).fill(appeared)}).length, 4);
console.log('Assault priority cache scope, visibility, size and miss checks passed.');
