import {firstActorPerspectiveRows, firstActorPerspectiveIssue, pendingChangedRangedPair} from '../packages/online-agent-session/changed-ranged-pair-query-v1.mjs';
import assert from 'node:assert/strict';
import {inspectStarcraftTmgSelectedActionIdentityClaimsV1 as inspect} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
const sides = ['player1','player2'];
const space = {finiteActions:sides.map((side,i)=>({candidateId:String(i),
  action:{actionType:'choose_first_actor',chosenFirstActorSideKey:side}})),parameterDomains:[]};
const run=(goal,stage,id='0')=>inspect({spatialActionSpace:space,candidateId:id,stage,
  value:stage==='planning'?{assessment:{currentGoal:goal}}:{selectedReason:goal}});
for(const stage of ['planning','action']){
  assert.equal(run('Choose player2 first actor: keep the current plan.',stage).status,'contradicted');
  assert.equal(run('Select player2 as the first actor in the assault phase.',stage).status,'contradicted');
  assert.equal(run('选择 P2 先动。',stage).status,'contradicted');
  assert.equal(run('Choose player2 to act first only if the situation changes.',stage).status,'consistent');
  assert.equal(run('Do not choose player2 to act first.',stage).status,'consistent');
  assert.equal(run('Choose player2 as the first actor.',stage,'1').status,'consistent');
}

for (const decidingSeat of sides) {
  const menu = {finiteActions:space.finiteActions.map(c=>({...c,action:{...c.action,sideKey:decidingSeat}}))};
  const rows = firstActorPerspectiveRows({scope:{seatKey:decidingSeat},spatialActionSpace:menu});
  assert.equal(rows.find(r=>r.firstActor===decidingSeat).opensFor,'self');
  assert.equal(rows.find(r=>r.firstActor!==decidingSeat).opensFor,'opponent');
  assert.equal(firstActorPerspectiveIssue(rows,rows),null);
  assert.ok(firstActorPerspectiveIssue(rows,rows.slice(1)));
  assert.ok(firstActorPerspectiveIssue(rows,rows.map(r=>({...r,opensFor:r.opensFor==='self'?'opponent':'self'}))));
}
assert.equal(firstActorPerspectiveRows({scope:{seatKey:'player1'},spatialActionSpace:{finiteActions:[]}}),null);

const units = [{unitId:'ally',sideKey:'player2',sideRelation:'own'},
  ...['earlier','latest'].map(unitId=>({unitId,sideKey:'player1',sideRelation:'opponent'}))];
const input = {scope:{seatKey:'player2'},spatialObservation:{units,stateHash:'board'},
  roomProjection:{state:{log:[{action:{actionType:'deploy',pieceId:'earlier'}},
    {action:{actionType:'run',pieceId:'latest'}},{action:{actionType:'pass'}}]}}};
const review = {facts:['earlier','latest'].map(subject=>({kind:'opponent_position_changed',material:true,
  subject,factId:subject,nearestOwnVisibleUnits:[{unitId:'ally'}]}))};
assert.equal(pendingChangedRangedPair(input,review).enemyUnitId,'latest');
assert.equal(pendingChangedRangedPair({...input,roomProjection:{state:{log:[]}}},review),null);

const phaseSpace = {finiteActions:space.finiteActions.map(c=>({...c,action:{...c.action,phase:'assault'}}))};
const inspectPhase = (goal, stage='planning') => inspect({spatialActionSpace:phaseSpace,candidateId:'0',stage,
  value:stage==='planning'?{plan:{currentGoal:goal}}:{selectedReason:goal}});
for (const stage of ['planning','action']) {
  const actualGoal = 'Choose the movement-phase first actor option that best preserves tempo and keeps the current plan sound.';
  const wrong = inspectPhase(actualGoal,stage);
  assert.equal(wrong.status,'contradicted');
  assert.equal(wrong.contradictions[0].expectedEffectKind,'first_actor_phase_assault');
  assert.equal(inspectPhase('选择移动阶段的先手。',stage).status,'contradicted');
  assert.equal(inspectPhase('Select P1 as the first actor in the movement phase.',stage).status,'contradicted');
  assert.equal(inspectPhase('Choose the assault-phase first actor after reviewing movement.',stage).status,'consistent');
  assert.equal(inspectPhase('Do not choose the movement-phase first actor.',stage).status,'consistent');
  assert.equal(inspectPhase('If we reach the movement phase, choose the first actor.',stage).status,'consistent');
  assert.equal(inspectPhase('选择突击阶段的先手，然后再评估后续移动。',stage).status,'consistent');
}

console.log('First-actor candidate, phase, intention, conditional and negative cases passed.');
