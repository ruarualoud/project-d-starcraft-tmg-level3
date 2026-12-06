import assert from 'node:assert/strict';
import {sampleOrdinaryMovement} from './support/starcraft-ppo-movement-candidates-v6.mjs';
import {createMovementRelationProjector,movementOptionsForReplay} from '../packages/ppo/movement-relations-v1.mjs';

const point=(x,y)=>({xMilliInches:x*1000,yMilliInches:y*1000});
function positionCase({mirror=false,hiddenInReserves=17,markerDiameter=1}={}) {
  const pose=(x,y)=>point(mirror?16-x:x,y);
  const model=(x,y)=>({isOnField:true,baseShape:'round',baseWidthInches:1,baseDepthInches:1,
    baseRotationDegrees:0,elevation:'ground',position:pose(x,y)});
  const self={isOnField:true,controller:'self',models:[model(2,2),model(2,4)]};
  const enemy={isOnField:true,controller:'opponent',models:[model(11,4)]};
  const knowledge={refs:new Map([['unit','self/unit/0'],['a','self/unit/0/model/0'],['b','self/unit/0/model/1']]),
    observation:{round:1,phase:'movement',sides:{self:{units:[self]},opponent:{units:[enemy,
      {isOnField:false,models:[model(hiddenInReserves,7)]}]}},
      board:{markers:[{number:1,diameterInches:markerDiameter,position:pose(6,2)}]}}};
  const projector=createMovementRelationProjector(knowledge);
  const placements=y=>({path:[pose(3,2)],placements:[{modelId:'b',...pose(2,y)}]});
  const cases=[placements(4),placements(3.5)];
  const expected=cases.map(parameters=>projector.candidate('unit',{leadingModelId:'a',...parameters},4000));
  const candidates=cases.map((parameters,index)=>({key:'option-'+index,
    proposal:{domainId:'charge',parameters:{outcome:'success',...parameters}}}));
  const domain={parameterKind:'official_selected_roster_charge_resolution_v1',pieceId:'unit',sideKey:'player1',
    constraints:{leadingModelId:'a',maxDistanceMilliInches:4000}};
  const step={toPlay:'player1',semantic:{actionType:'resolve_charge',pieceId:'unit'},actionIndex:1,
    proposal:candidates[1].proposal,probabilities:[0.4,0.6]};
  const input={knowledge,candidates,step,legalSpace:{parameterDomains:[{domainId:'charge',constraints:{delegateDomain:domain}}]},recordedOptions:[]};
  const result=movementOptionsForReplay(input);
  assert.equal(result.inputUse,'retrospective_reconstruction');
  assert.deepEqual(result.options.map(option=>option.relationships),expected);
  assert.deepEqual(result.options.map(({index,key,probability})=>[index,key,probability]),[[0,'option-0',0.4],[1,'option-1',0.6]]);
  assert.equal(movementOptionsForReplay({...input,step:{...step,proposal:{parameters:{outcome:'failure'}}}}),null);
  assert.equal(movementOptionsForReplay({...input,step:{...step,semantic:{actionType:'pass'}}}),null);
  assert.throws(()=>movementOptionsForReplay({...input,step:{...step,toPlay:'player2'}}));
  const recorded=movementOptionsForReplay({...input,recordedOptions:result.options});
  assert.equal(recorded.options,result.options);
  assert.equal(recorded.inputUse,'recorded_policy_input');
  return {held:expected[0],shifted:expected[1]};
}
const {held,shifted}=positionCase();
const objective=r=>r.distances.find(d=>d.kind==='mission_marker');
const follower=r=>r.models.find(m=>m.ref==='self/unit/0/model/1').objectives[0];
assert.equal(held.travelledMilliInches,1000);
assert.equal(objective(held).gapMilliInches,3000);
assert.equal(objective(held).projectedGapMilliInches,2000);
assert.deepEqual(objective(held),objective(shifted));
assert.equal(follower(held).deltaMilliInches,0);
assert.ok(follower(shifted).deltaMilliInches<0);
assert.deepEqual(positionCase({hiddenInReserves:900}),{held,shifted});
const mirrored=positionCase({mirror:true});
for(const [original,reflection] of [[held,mirrored.held],[shifted,mirrored.shifted]]) {
  assert.deepEqual(original.distances,reflection.distances);
  assert.deepEqual(original.models.map(m=>m.objectives),reflection.models.map(m=>m.objectives));
  assert.equal(original.spreadAfterMilliInches,reflection.spreadAfterMilliInches);
}
const unknown=positionCase({markerDiameter:null}).shifted;
assert.equal(objective(unknown).projectedGapMilliInches,null);
assert.equal(follower(unknown).deltaMilliInches,null);
// Exercise the proposal generator independently of the geometry oracle used above.
const profiles=['first','second'].map((id,i)=>({modelId:id,startPoint:point(2+i,2),startElevation:'ground',baseShape:'round'}));
const domain={pieceId:'unit',sideKey:'player1',constraints:{modelProfiles:profiles,maxDistanceMilliInches:4000}};
const actor={id:'unit',sideKey:'player1',leadingModelId:'first',models:profiles.map(p=>({id:p.modelId}))};
const families=sampleOrdinaryMovement(domain,{pieces:[actor]},p=>p.leadingModelId==='second',()=>null);
assert.deepEqual(families,['alternate_leader']);
console.log(JSON.stringify({alternateLeaderWithoutFirstLeaderSample:true,unitGapMilliInches:objective(held).projectedGapMilliInches,
  followerGapHeld:follower(held).projectedGapMilliInches,followerGapShifted:follower(shifted).projectedGapMilliInches,
  mirroredGeometry:true,reservesExcluded:true,unknownPreserved:true,geometryOnly:true}));
