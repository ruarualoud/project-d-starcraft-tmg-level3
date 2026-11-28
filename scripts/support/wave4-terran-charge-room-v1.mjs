import {createWave4AddedCardScene} from './wave4-added-card-room-v1.mjs';
import {OFFICIAL_TERRAN_CHARGE_ID} from '../../packages/source-data/official-terran-charge-source-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './wave3-room-boundary-fixture-v1.mjs';
export function createWave4TerranChargeScene(inputs,{unitKey='marine',armourReaction=false}={}){
  const armourId='card:engineering_bay/infantry-armor-any@2',
    scene=createWave4AddedCardScene(inputs,{kind:'reactor',hiddenConsumers:true,includeImpactAllocation:true,enemyUnit:'marine',enemyComposition:'large',
      sceneSpec:{definitionId:OFFICIAL_TERRAN_CHARGE_ID,card:'barracks__reactor_',faction:unitKey==='nova_assault_mode'?'nova_covert_ops':'terran_armed_forces',unit:unitKey,family:'reaction'},
      ...(unitKey==='nova_assault_mode'?{extraMeleeModifierIds:['unit:nova_assault_mode/devastating-charge-assault-phase@1']}:{}),
      extraReactionIds:armourReaction?[armourId]:[],
      ...(armourReaction?{enemyTacticalCards:['tactical_cards:engineering_bay']}:{}),
      ...(unitKey==='goliath'?{extraTacticalCards:['tactical_cards:armory']}:{}),
    });
  const actor=scene.state.pieces.find(p=>p.id==='actor');
  actor.models.forEach((m,i)=>Object.assign(m,{xInches:17-(i%3)*(m.baseWidthInches+0.05),yInches:12+Math.floor(i/3)*(m.baseDepthInches+0.05)}));
  declareWave3EngineeringCoherencyV1(scene.state,{planIdPrefix:'wave4-terran-charge'});
  return{...scene,kind:'terran-charge-'+unitKey,scenario:{...scene.scenario,kind:'wave4_terran_charge',declaredEngineeringPositions:true},
    runtimeOptions:{...scene.runtimeOptions,includeArmourReactions:armourReaction},definitionId:OFFICIAL_TERRAN_CHARGE_ID};
}
