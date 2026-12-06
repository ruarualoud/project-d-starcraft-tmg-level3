import { timingParameters } from './wave4-timing-room-v1.mjs';
import { wave4SourceDomain as raw } from './wave4-pvp-ability-witness-v1.mjs';
import { inspectOfficialMultiModelCasualtySelectionV1 } from '../../packages/rule-atoms/official-multi-model-casualty-resolution-kernel-v1.mjs';

const live = p => p.isOnField && !p.isDestroyed;
const models = p => p.models.filter(m => m.isOnField !== false && !m.isDestroyed);
function moveToward(state, domain, actor, enemy, validate) {
  const cap = raw(domain).constraints.maxDistanceMilliInches;
  if (!cap || !actor || !enemy || !models(enemy).length) return null;
  for (const leader of models(actor)) {
    const target = models(enemy)[0];
    const angle = Math.atan2(target.yInches-leader.yInches,target.xInches-leader.xInches);
    for (const offset of [0,-0.2,0.2,-0.5,0.5,-0.85,0.85]) {
      for (const fraction of [1,0.75,0.5,0.25,0.1]) {
        const dx = Math.round(Math.cos(angle+offset)*cap*fraction);
        const dy = Math.round(Math.sin(angle+offset)*cap*fraction);
        const point = m => ({xMilliInches:Math.round(m.xInches*1000)+dx,
          yMilliInches:Math.round(m.yInches*1000)+dy,elevation:'ground',supportTerrainIds:[]});
        const parameters = {leadingModelId:leader.id,path:[point(leader)],
          placements:models(actor).filter(m => m.id !== leader.id).map(m =>
            ({modelId:m.id,...point(m),rotationDegrees:m.baseRotationDegrees||0}))};
        if (validate(domain.domainId,parameters).ok) return parameters;
      }
    }
  }
  return null;
}
function parametersFor(domain) {
  const source = raw(domain), contract = source.constraints?.selectionContract;
  if (contract && source.parameterSchema.required?.includes('casualtyModelIds')) {
    const casualtyModelIds = [];
    while (casualtyModelIds.length < contract.casualtyCount) {
      const g = inspectOfficialMultiModelCasualtySelectionV1({targetPieceId:source.constraints.targetPieceId,
        selectionContract:contract,casualtyModelIds,complete:false});
      if (!g.valid || !g.legalNextModelIds.length) throw Error('WAVE4_OFFLINE_CASUALTY_UNAVAILABLE');
      casualtyModelIds.push(g.legalNextModelIds[0]);
    }
    return {casualtyModelIds};
  }
  return timingParameters(source);
}
// Deterministic development policy; no Provider or future randomness.
export function createWave4OfflineDecisionPortV1() {
  return {async decide({observation,legalSpace},queries) {
    const state=observation.state, side=observation.viewer.seatKey;
    const domains=legalSpace.parameterDomains, finite=legalSpace.finiteActions;
    const own=state.pieces.filter(p=>p.sideKey===side&&live(p));
    const enemies=state.pieces.filter(p=>p.sideKey!==side&&live(p));
    const alternatives=finite.map(r=>r.action.actionType).concat(domains.map(r=>r.actionType));
    let domain, parameters, action, reason;
    domain=domains.find(r=>/pool_choice|casualty/.test(r.parameterKind));
    if(domain)reason='Complete the pending authoritative dice or casualty window.';
    if(!domain){
      domain=domains.find(r=>r.definitionId==='unit:alarak/destruction-wave-assault-phase@1');
      if(domain)reason='Use admitted Destruction Wave against a visible enemy, paying the recorded friendly damage.';
    }
    if(!domain){
      domain=domains.find(r=>r.actionType==='ranged_attack'&&raw(r).parameterSchema.targetUnitId?.enum?.length);
      if(domain){parameters={targetUnitId:raw(domain).parameterSchema.targetUnitId.enum[0]};
        reason='Attack the first target admitted by the authoritative ranged menu.';}
    }
    if(!domain){
      domain=domains.find(r=>r.actionType==='fight');
      if(domain){
        const source=raw(domain),target=source.constraints.targetUnitIds[0];
        const choose=k=>{const ids=source.parameterSchema.properties[k].enum;return ids.includes(target)?target:ids[0];};
        parameters={closeRanksMode:'decline',allocations:[{targetUnitId:target,dice:source.constraints.declineCloseRanksAttackDice}],
          surgeTargetUnitId:choose('surgeTargetUnitId'),criticalTargetUnitId:choose('criticalTargetUnitId')};
        reason='Resolve an admitted melee attack against the visible engaged enemy.';
      }
    }
    if(!domain){
      for(const move of domains.filter(r=>r.actionType===(state.phase==='movement'?'move':'run'))){
        const actor=own.find(p=>p.id===move.pieceId);
        for(const enemy of enemies){
          const intent=moveToward(state,move,actor,enemy,queries.validateSpatial);
          if(intent){domain=move;parameters=intent;reason='Approach a visible enemy along a Rules-validated path to enable attacks.';break;}
        }
        if(domain)break;
      }
    }
    if(!domain){
      for(const type of ['finish_activation','pass_reaction_family_window']){
        domain=domains.find(r=>r.actionType===type);
        if(domain){reason='Close the activation or optional reaction window.';break;}
      }
    }
    if(!domain){
      const rank=['finish_ranged_attack_sequence','roll_ranged_attack_hit_pool','roll_melee_attack_hit_pool',
        'roll_automatic_hits_armour_pool','resolve_automatic_hits_evade_pool','pass_reaction_family_window','choose_first_actor','pass'];
      action=rank.map(type=>finite.find(r=>r.action.actionType===type)).find(Boolean)||(finite.length===1?finite[0]:null);
      if(action)reason=action.action.actionType==='pass'
        ?'No supported useful attack or legal approach remains in this policy; pass with the full menu recorded.'
        :'Advance the Rules-owned successor without inspecting future dice.';
    }
    if(!domain&&!action&&domains.length===1){domain=domains[0];reason='Complete the only admitted parameterized successor.';}
    if(!domain&&!action)throw Error('WAVE4_OFFLINE_POLICY_UNSUPPORTED_MENU:'+JSON.stringify(alternatives));
    const proposal=domain?{kind:'parameterized',domainId:domain.domainId,parameters:parameters??parametersFor(domain)}
      :{kind:'finite',actionKey:action.actionKey};
    return {proposal,selectedReason:reason,
      risk:'First-target policy; mission control, friendly payment, casualty order and expected dice value are not optimized.',
      offeredActionTypes:alternatives,rejectedAlternatives:[],canAffectRules:false,trainingTruth:false};
  }};
}
