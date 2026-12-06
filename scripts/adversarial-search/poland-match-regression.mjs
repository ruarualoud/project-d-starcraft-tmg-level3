import assert from 'node:assert/strict';
import {reverseRoute} from './poland-reverse-route.mjs';
import {read,save} from './poland-runtime.mjs';

const match=read('match.public.json'), replay=read('replay.public.json');
assert.equal(match.finalHash,replay.finalHash);
assert.equal(match.steps,replay.verified);
const rows=Array.from({length:match.steps},(_,i)=>read('steps/'+(i+1)+'.json'));
const {windows,route}=reverseRoute(rows,match.initialHash,'realized-result-'+match.winner);
assert.equal(rows.at(-1).receipt.postStateHash,match.finalHash);
const initial=read('initial.json').state;
assert.equal(initial.mission.recordKey,'faction_cards:mission_hold_position');
const scoreIndex=rows.findIndex(r=>r.public.round===5&&r.public.events.some(e=>e.type==='mission_victory_points_scored'));
assert.ok(scoreIndex>0);
const scoring=rows[scoreIndex].public.events.find(e=>e.type==='mission_victory_points_scored');
const before=rows[scoreIndex-1].frame;
const affinities=initial.officialMissionRuntimeState.markerAffinityByNumber;
const markers=initial.board.missionMarkers.map(m=>({number:m.number,affinity:affinities[m.number],
  controller:before.markers.find(x=>x.id===m.id).side}));
assert.equal(markers.length,5);
const sides=['player1','player2'];
const base=Object.fromEntries(sides.map(s=>[s,before.scores[s]+scoring.breakdowns[s].destroyedEnemySupplyVp]));
function scores(controls){
  const vp={...base};
  controls.forEach((side,i)=>{if(side)vp[side]+=!markers[i].affinity||side===markers[i].affinity?1:2;});
  return vp;
}
const observed=markers.map(m=>m.controller);
assert.deepEqual(scores(observed),match.scores);
const goals=Object.fromEntries([...sides,'draw'].map(s=>[s,{minimumChanges:null,patterns:0,examples:[]}]));
let considered=0;
function candidates(controls){
  if(controls.length<markers.length){
    for(const side of [null,...sides])candidates([...controls,side]);
    return;
  }
  considered++;
  const projected=scores(controls),{player1,player2}=projected;
  const goal=goals[player1===player2?'draw':player1>player2?'player1':'player2'];
  const changes=controls.flatMap((s,i)=>s===observed[i]?[]:[{marker:markers[i].number,from:observed[i],to:s}]);
  if(goal.minimumChanges===null||changes.length<goal.minimumChanges){
    goal.minimumChanges=changes.length;goal.patterns=0;goal.examples=[];
  }
  if(changes.length===goal.minimumChanges){
    goal.patterns++;
    if(goal.examples.length<3)goal.examples.push({changes,scores:projected});
  }
}
candidates([]);
assert.equal(considered,3**markers.length);
const scoreRegression={round:5,scoringRevision:scoreIndex+1,before:before.scores,
  requiredRoundMargin:Object.fromEntries(sides.map((s,i)=>[s,before.scores[sides[1-i]]-before.scores[s]+1])),
  fixedSupplyVp:Object.fromEntries(sides.map(s=>[s,scoring.breakdowns[s].destroyedEnemySupplyVp])),
  markers,patterns:considered,goals,geometryVerified:false};
save('match-regression.public.json',{schema:'poland-match-regression/v1',goal:match.winner,
  root:match.initialHash,terminal:match.finalHash,verified:route.length,windows,scoreRegression,
  scope:'recorded native main line plus conditional score obligations',trainingTruth:false});
console.log('Full reverse witness',route.length,windows.length,'windows;',considered,'conditional marker assignments',goals.player1.minimumChanges);
