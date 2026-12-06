import assert from 'node:assert/strict';
import {resolveOfficialArmourChoiceV1} from '../../packages/rule-atoms/official-armour-choice-kernel-v1.mjs';
import {createNativeContext,read,write} from './native-context.mjs';
// Independent small-domain oracle: original Armour kernel + frozen Native demand/profile,
// with raw face enumeration. It does not call the Host menu/chance/apply or the search evaluator.
const c=createNativeContext(),opening=read('opening.json'),s=opening.state,p=s.pendingOfficialRangedPrecisionChoice;
assert.equal(p.armourDemand.armourDice,1);assert.equal(p.armourDemand.hits,1);assert.equal(p.armourDemand.bypassedArmourHits,0);
assert.deepEqual(p.prefixRolls,[3,1]);assert.equal(p.armourDemand.defenceDiceRolled,false);
const target=s.pieces.find(p=>p.id==='defender');assert.ok(target.statuses.some(v=>v.toLowerCase()==='shielded'));
const shield=s.officialReactionFamilySourceBundle.routes.find(r=>r.definitionId==='unit:immortal/shield-overcharge-any-phase@1');
assert.equal(shield.tough,2);
const rows=[];let pass=0,strong=0;
for(let armour=1;armour<=6;armour++)for(let unused=1;unused<=6;unused++){
  const normal=resolveOfficialArmourChoiceV1({rolls:[armour],threshold:4,tough:0,convertedFailedDieIndices:[]});
  const converted=armour<4?[0]:[];
  const tough=resolveOfficialArmourChoiceV1({rolls:[armour],threshold:4,tough:2,convertedFailedDieIndices:converted});
  const noReactionValue=(1-normal.saves)*2>=2?1:0,optimalReactionValue=(1-tough.saves)*2>=2?1:0;
  rows.push({rawDefenceRolls:[armour,unused],weight:1,noReactionValue,optimalReactionValue,converted});
  pass+=noReactionValue;strong+=optimalReactionValue;
}
assert.equal(pass,18);assert.equal(strong,0);
write('native-oracle.public.json',{status:'passed',method:'original Armour choice kernel; independent enumeration of 36 raw d6 pairs',
  input:{knownHitRolls:p.prefixRolls,demand:p.armourDemand,armourThreshold:4,damagePerFailedDie:2,tough:shield.tough},
  denominator:36,noReactionWins:pass,optimalReactionWins:strong,noReactionValue:'1/2',strongestResponseValue:'0/1',
  rows,source:'packages/rule-atoms/official-armour-choice-kernel-v1.mjs',modelCalls:0});
console.log('Native kernel oracle: pass 18/36; Shield Overcharge + convert failed die 0/36.');
