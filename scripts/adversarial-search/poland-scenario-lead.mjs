import assert from 'node:assert/strict';
import fs from 'node:fs';
import {hashStarcraftTmgContract as hash} from '../../packages/authoritative-engine/referee-crypto-v1.mjs';
import {directory} from './poland-budget-root.mjs';

const sides=['player1','player2'];
const other=s=>s==='player1'?'player2':'player1';
let loaded;
export function holdPositionRules(state){
  const runtime=state.officialMissionRuntimeState;
  const mission=state.officialMissionEffectCatalogue.missions.find(m=>m.missionEffectIrHash===runtime.missionEffectIrHash);
  assert.equal(mission?.missionRef.family,'hold_position');
  assert.equal(mission.actionDefinitions.length,0);
  assert.equal(mission.scoring.commonRules.length,1);
  const [supply]=mission.scoring.commonRules;
  assert.equal(supply.kind,'destroyed_enemy_supply_vp');assert.equal(supply.vpPerDestroyedEnemySupply,1);
  const rules=mission.scoring.objectiveRules;
  assert(rules.length&&rules.every(r=>r.kind==='marker_affinity_control_vp'&&r.timing==='end_of_round_scoring'&&r.startsRound===rules[0].startsRound));
  const markers=state.officialMissionMarkerPlacement.missionMarkers;
  assert.deepEqual(Object.keys(runtime.markerAffinityByNumber).sort(),markers.map(m=>String(m.number)).sort());
  const points=Object.fromEntries(sides.map(side=>[side,markers.map(marker=>{
    const owner=runtime.markerAffinityByNumber[marker.number];
    assert.equal(marker.affinityPlayerId,owner);assert(owner===null||sides.includes(owner));
    const affinity=owner===null?'neutral':owner===side?'own':'opponent';
    const match=rules.filter(r=>r.affinityRelativeToActor.includes(affinity));assert.equal(match.length,1);
    const vp=match[0].vpPerControlledMarker;assert(Number.isSafeInteger(vp)&&vp>=0);
    return {number:marker.number,vp};
  })]));
  return {mission:mission.missionEffectIrHash,terminal:mission.terminal,startsRound:rules[0].startsRound,points};
}
export function fixedScenarioRules(binding){
  if(!loaded){
    const initial=JSON.parse(fs.readFileSync(new URL('equipped-match/initial.json',directory)));
    assert.equal(hash(initial.state),initial.stateHash);
    loaded={binding:initial.matchBindingHash,rules:holdPositionRules(initial.state)};
  }
  assert.equal(loaded.binding,binding);return loaded.rules;
}
// Ceiling for mission-marker VP only. The scoreable supply difference may grow in either direction.
export function leadRequirement(rules,goal,scores,scoredThrough,credited={player1:0,player2:0}){
  if(goal.reason!=='mission_hold_position_special_lead_10_plus')return null;
  const side=goal.outcome,opp=other(side),limit=rules.terminal.scheduledRoundLimit;
  assert(sides.includes(side)&&['scheduled','before_limit'].includes(goal.when));
  assert(Number.isSafeInteger(scoredThrough)&&scoredThrough>=0&&scoredThrough<=limit);
  for(const seat of sides)assert(Number.isSafeInteger(scores[seat])&&Number.isSafeInteger(credited[seat]));
  const lastRound=goal.when==='before_limit'?limit-1:limit;
  if(scoredThrough>=lastRound)return null;
  const scoringRounds=Math.max(0,lastRound-Math.max(scoredThrough,rules.startsRound-1));
  const markerVpPerRound=rules.points[side].reduce((n,m)=>n+m.vp,0);
  const markerCeiling=scoringRounds*markerVpPerRound,scoreLead=scores[side]-scores[opp];
  const creditedNet=credited[side]-credited[opp],threshold=rules.terminal.immediateLeadThresholdVp;
  const minimumNetSupplyVp=threshold-scoreLead-markerCeiling;
  return {scoredThrough,lastRound,scoreLead,threshold,scoringRounds,markerVpPerRound,markerCeiling,
    minimumNetSupplyVp,creditedNet,additionalNetSupplyVp:minimumNetSupplyVp-creditedNet};
}
export function liveLeadRequirement(req,state){
  if(!req||req.goal.reason!=='mission_hold_position_special_lead_10_plus')return null;
  const rules=fixedScenarioRules(req.binding),runtime=state.officialMissionRuntimeState;
  assert.equal(runtime.missionEffectIrHash,rules.mission);
  const last=runtime.scoringHistory.at(-1)?.round??0;
  const ledger=state.supplyLossLedger;
  const credit=state.round>last&&ledger.round===state.round?ledger.scoreableLossCreditedToSide:undefined;
  return leadRequirement(rules,req.goal,state.scores,last,credit);
}
