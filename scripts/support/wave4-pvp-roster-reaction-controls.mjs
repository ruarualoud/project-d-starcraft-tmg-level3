import assert from 'node:assert/strict';
import {projectOfficialChargeSpeedDebuffV1} from '../../packages/rule-atoms/official-charge-speed-debuff-policy-v1.mjs';
import {initializeOfficialMatchRoundSupplyV1} from '../../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {declareWave3EngineeringCoherencyV1} from './wave3-room-boundary-fixture-v1.mjs';

import {projectOfficialAttackTargetWeaponDamageCapV1, projectOfficialAttackTargetEvadeEligibilityV1,
  projectOfficialAttackTargetFixedEvadeV1} from '../../packages/product-composition/official-attack-target-reaction-context-v1.mjs';

function targetReaction(native,state,{ordinal,route,actor,foe,target,paramsFor}) {
  if(ordinal===60){
    foe.statuses.push({statusName:'Stationary',statusKind:'status'});
    const declaration=native.rangedDeclaration;
    const menu=declaration.enumerate(state).parameterDomains.find(d=>d.pieceId===foe.id);
    const choice=menu.constraints.choices.find(c=>c.reactionAbilityName==='Head Shot');
    const parameters={reactionAbilityName:choice.reactionAbilityName,paymentCardInstanceIds:choice.paymentCardInstanceIds};
    state=declaration.apply(state,declaration.instantiate(state,menu,parameters).action).state;
  }
  const owner=native.targetReactions;
  const weapon=native.ranged.enumerate(state).parameterDomains.find(d=>d.pieceId===foe.id && d.parameterSchema.targetUnitId?.enum.includes(target.id));
  assert.ok(weapon,'attacker needs a legal weapon and target');
  const shot=native.ranged.instantiate(state,weapon,{targetUnitId:target.id}).action;
  const declaration=owner.intercept(state,shot);
  assert.ok(declaration,'attack must open a reaction');
  for(const accept of [false,true]){
    let next=owner.apply(state,declaration).state;
    let selected=false,redirected=false;
    for(let step=0;step<10 && owner.pending(next).stage!=='ready';step++){
      const menu=owner.enumerate(next).parameterDomains;
      const redirect=menu.find(d=>d.actionType==='select_redirected_attack_target');
      if(redirect){
        assert.ok(accept && ordinal===7 && selected);
        assert.deepEqual(redirect.parameterSchema.targetUnitId.enum,[actor.id]);
        assert.throws(()=>owner.instantiate(next,redirect,{targetUnitId:target.id}),/REDIRECT_TARGET_REQUIRED/);
        next=owner.apply(next,owner.instantiate(next,redirect,{targetUnitId:actor.id}).action).state;
        redirected=true;
      }else{
        const choice=accept && !selected && menu.find(d=>d.definitionId===route.definitionId && d.sourceInstanceId===actor.id);
        const domain=choice || menu.find(d=>d.actionType==='pass_reaction_family_window');
        assert.ok(domain,'priority seat needs a decision');
        if(choice)selected=true;
        next=owner.apply(next,owner.instantiate(next,domain,paramsFor(domain)).action).state;
      }
    }
    const ready=owner.readyAttack(next);
    assert.equal(selected,accept);
    assert.equal(redirected,accept && ordinal===7);
    assert.equal(ready.targetId,redirected ? actor.id : target.id);
    assert.equal(ready.pieceId,shot.pieceId);
    assert.equal(ready.weaponName,shot.weaponName);
    const effects=next.officialReactionResolutionHistory.flatMap(row=>row.effects).filter(e=>e.definitionId===route.definitionId);
    assert.equal(effects.length,Number(accept));
    const request={pieceId:ready.pieceId,targetId:ready.targetId,profileKey:ready.rangedPlan.profileKey,sourceProfileHash:ready.rangedPlan.sourceProfileHash};
    const [project,key,value]=ordinal===60 ? [projectOfficialAttackTargetWeaponDamageCapV1,'maximumWeaponDamage',1]
      : ordinal===246 ? [projectOfficialAttackTargetFixedEvadeV1,'evadeThreshold',4]
      : [projectOfficialAttackTargetEvadeEligibilityV1,'evadeEligible',true];
    assert.equal(project(next,request)?.[key],accept ? value : undefined);
    assert.equal(project(next,{...request,targetId:foe.id}),null);
    if(ordinal===60){
      const resolved=native.ranged.inspectContext(next,ready);
      assert.equal(resolved.mechanicalPlan.profile.damagePerDie,accept ? 1 : 3);
    }
  }
  return 'ranged_target_and_ready_attack';
}
function chargeReaction(native,state,{ordinal,route,actor,foe,target,paramsFor}){
  const owner=native.chargeDeclaration,adapter=native.reactionAdapter;
  const domain=native.melee.enumerate(state).parameterDomains.find(d=>d.actionType==='charge' && d.pieceId===foe.id);
  assert.ok(domain,'attacker needs a legal charge');
  const targets=[{unitId:target.id,modelId:target.models[0].id}];
  const params={leadingModelId:foe.models[0].id,targets};
  const declared=owner.instantiate(state,domain,params).action;
  for(const accept of [false,true]){
    const opened=owner.apply(state,declared);
    assert.equal(opened.state.activeSideKey,actor.sideKey);
    const menu=adapter.legalSpace(opened.state).parameterDomains;
    const choice=menu.find(d=>accept ? d.definitionId===route.definitionId : d.actionType==='pass_reaction_family_window');
    assert.ok(choice,'defender needs the charge reaction');
    const action=adapter.preview(opened.state,{domain:choice,parameters:paramsFor(choice)}).action;
    const next=owner.afterReaction(adapter.apply(opened.state,{action})).state;
    const penalty=accept ? (ordinal===91 ? 2 : 3) : 0;
    assert.equal(projectOfficialChargeSpeedDebuffV1(next,next.pieces.find(p=>p.id===foe.id))?.speedPenalty ?? 0,penalty);
    const ready=owner.enumerate(next).candidates.find(a=>a.actionType==='roll_declared_charge');
    assert.ok(ready);
    assert.deepEqual(owner.pending(next).canonicalParameters.targets,targets);
    const {isEnabled,...roll}=ready;
    const rolled=owner.apply(next,roll,{chanceReveals:Array(roll.chance.count).fill(4)}).state.pendingAction;
    assert.equal(rolled.stage,'resolve_charge_after_roll');
    assert.equal(rolled.maxDistanceMilliInches,(rolled.chargePlan.speedInches+rolled.chargeRoll)*1000);
    assert.equal(rolled.chargePlan.speedInches,4-penalty);
  }
  return 'charge_target_and_modified_distance';
}
function resolveMedicAfterHeadShot(native,declared,actor,target,paramsFor){
  let state=declared,usedMedic=false;
  const domain=native.enumerate(state).parameterDomains.find(d=>d.pieceId===actor.id && d.weaponName==='C-20A Canister Rifle');
  let action=native.instantiate(state,domain,{targetUnitId:target.id}).action;
  for(let step=0;step<24;step++){
    const dice=action.chance?.revealOrder?.flatMap(k=>Array(action.chance.layout[k]).fill(k==='hit'?6:1))
      ?? Array(action.chance?.count || 0).fill(1);
    const result=native.apply(state,action,{chanceReveals:dice});state=result.state;
    const shot=result.events.find(e=>e.type==='ranged_attack');
    if(shot){
      assert.ok(usedMedic,'defender must have used Life Support');
      assert.equal(shot.stages.damage.damagePerDie,3);
      assert.equal(shot.concentratedFire.maximumCasualties,1);
      assert.equal(shot.casualtyModelIds.length,1);
      const reduction=shot.stages.damage.reactionDamagePool;
      const medicEffect=state.officialReactionResolutionHistory.flatMap(r=>r.effects).find(e=>e.abilityName==='Life Support');
      assert.ok(medicEffect.damageReduction>0);
      assert.equal(reduction.requestedReduction,medicEffect.damageReduction);
      assert.equal(reduction.appliedReduction,medicEffect.damageReduction);
      assert.equal(native.rangedDeclaration.pending(state),null);
      return {damagePerDie:3,incomingDamage:reduction.incomingDamage,damageReduction:reduction.appliedReduction,
        casualties:shot.casualtyModelIds.length,attackCompleted:true};
    }
    const menu=native.enumerate(state);
    const medic=menu.parameterDomains.find(d=>d.abilityName==='Life Support');
    const choice=medic || menu.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window') || menu.parameterDomains[0];
    if(choice){
      const inner=choice.sourceDomain??choice;
      const params=inner.actionType==='resolve_reaction_family_ability' || inner.actionType==='pass_reaction_family_window'
        ? paramsFor(inner) : Object.fromEntries(inner.parameterSchema.required.map(k=>{
          const field=inner.parameterSchema[k]??inner.parameterSchema.properties?.[k];
          return [k,field.items?.enum?field.items.enum.slice(0,field.maxItems??field.minItems??0):field.const??field.enum?.[0]];
        }));
      action=native.instantiate(state,choice,params).action;
      if(medic)usedMedic=true;
    }else{
      assert.equal(menu.candidates.length,1,'single attack continuation');
      const {isEnabled,disabledReason,score,details,...finite}=menu.candidates[0];action=finite;
    }
  }
  assert.fail('Head Shot and Life Support did not resolve');
}
function headShot(native,state,{actor,foe,paramsFor}){
  const owner=native.rangedDeclaration;
  const find=s=>owner.enumerate(s).parameterDomains.find(d=>d.pieceId===actor.id);
  const domain=find(state);
  assert.ok(domain,'Nova needs a declaration');
  let damageResult;
  for(const name of ['pass','Head Shot']){
    const choice=domain.constraints.choices.find(c=>c.reactionAbilityName===name);
    assert.ok(choice,name);
    const params={reactionAbilityName:name,paymentCardInstanceIds:choice.paymentCardInstanceIds};
    const next=owner.apply(state,owner.instantiate(state,domain,params).action).state;
    const parent=owner.pending(next);
    assert.equal(parent.profileKey,'army_units:nova_stealth_mode::assault::C-20A Canister Rifle');
    assert.equal(parent.keywordEffects.length,Number(name==='Head Shot'));
    if(name==='Head Shot'){
      const [effect]=parent.keywordEffects;
      assert.equal(effect.weaponProfileKey,parent.profileKey);
      assert.equal(effect.weaponDamage,3);
      assert.equal(effect.concentratedFire,1);
      assert.ok(choice.paymentCardInstanceIds.length);
      damageResult=resolveMedicAfterHeadShot(native,next,actor,foe,paramsFor);
      assert.ok(choice.paymentCardInstanceIds.every(id=>next.cardResources.player1.find(c=>c.cardInstanceId===id).readiness==='exhausted'));
    }
  }
  for(const missing of ['Stationary','CP']){
    const next=structuredClone(state);
    if(missing==='Stationary')next.pieces.find(p=>p.id===actor.id).statuses=[];
    else next.cardResources.player1.forEach(c=>{c.readiness='exhausted';});
    assert.ok(!find(next)?.constraints.choices.some(c=>c.reactionAbilityName==='Head Shot'));
  }
  return {name:'head_shot_weapon_status_and_payment',...damageResult};
}
export function checkWave4ReactionHost(native,state,context){
  const {ordinal}=context;
  const run=[7,60,187,246].includes(ordinal) ? targetReaction : [91,199].includes(ordinal) ? chargeReaction : ordinal===116 ? headShot : null;
  if(!run)return null;
  declareWave3EngineeringCoherencyV1(state,{planIdPrefix:'roster-reaction-'});
  initializeOfficialMatchRoundSupplyV1(state,Boolean(state.officialMissionSupplyProfile));
  return run(native,state,context);
}
