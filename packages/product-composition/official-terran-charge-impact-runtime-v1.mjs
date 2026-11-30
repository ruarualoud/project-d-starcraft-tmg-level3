import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
import {resolveOfficialArmourRollActivationIdV1} from '../rule-atoms/official-armour-roll-ordinal-v1.mjs';
import {OFFICIAL_TERRAN_CHARGE_ID} from '../source-data/official-terran-charge-source-v1.mjs';
import {OFFICIAL_TERRAN_CHARGE_PARENT_KEY as key,inspectOfficialTerranChargeWitnessV1,
  readOfficialTerranChargeImpactGrantV1} from '../rule-atoms/official-terran-charge-impact-grant-v1.mjs';
import {openOfficialSelectedRosterReactionImpactV1} from './official-selected-roster-melee-action-runtime-v1.mjs';
import {finishOfficialSelectedRosterActivationV1} from './official-selected-roster-ability-runtime-v1.mjs';
import {createOfficialReactionWindowOpportunityBatchV1,consumeOfficialReactionFamilyResolutionV1} from './official-reaction-family-adapter-v1.mjs';
const clone=x=>structuredClone(x),body=p=>Object.fromEntries(Object.entries(p).filter(([k])=>k!=='parentHash')),
  seal=p=>({...p,parentHash:hash(p)});
export function createOfficialTerranChargeImpactRuntimeV1({reactionBundle,reactionAdapter,hasUnsettledAction}){
  const route=reactionBundle.routes.find(r=>r.definitionId===OFFICIAL_TERRAN_CHARGE_ID);
  if(!route?.nativeChargeImpactOwner||!reactionAdapter||typeof hasUnsettledAction!=='function')throw Error('TERRAN_CHARGE_CONSUMERS_REQUIRED');
  function pending(state){const p=state[key];if(!p)return null;
    if(p.parentHash!==hash(body(p))||p.sourceBundleHash!==reactionBundle.bundleHash||p.routeHash!==route.routeHash
      ||!['waiting','reaction','own_impact','impact'].includes(p.stage)||p.round!==Number(state.round)||p.phase!==state.phase)
      throw Error('TERRAN_CHARGE_PARENT_INVALID');
    inspectOfficialTerranChargeWitnessV1(state,p.witness);
    return p;
  }
  function restore(result,parent,outcome){const state=clone(result.state);
    state.activeSideKey=parent.resumeSideKey;
    if(parent.resumeActivationWindow)state.selectedRosterActivationWindow=clone(parent.resumeActivationWindow);
    else delete state.selectedRosterActivationWindow;
    const events=[...result.events],actor=state.pieces.find(p=>p.id===parent.witness.actorPieceId);
    if(parent.resumeActivationWindow?.pieceId===actor?.id&&(actor.isDestroyed||Number(actor.currentModels)===0)){
      const finished={...finishOfficialSelectedRosterActivationV1(state,actor,'assault'),reason:'terran_charge_source_destroyed'};
      events.push(finished);state.log.at(-1)?.events.push(finished);
    }
    delete state[key];const event={type:'terran_charge_completed',triggerHash:parent.triggerHash,outcome,
      chargeResolutionPlanHash:parent.witness.chargeResolutionPlanHash,trainingTruth:false};
    (state.officialTerranChargeHistory??=[]).push(event);state.log.at(-1)?.events.push(event);
    return{...result,state,events:[...events,event]};
  }
  function offer(result,parent){
    let state=result.state;
    if(hasUnsettledAction(state)){
      const own=state.pendingAction;
      if(own?.stage!=='resolve_mandatory_impact'||own.pieceId!==parent.witness.actorPieceId
        ||own.chargeResolutionPlanHash!==parent.witness.chargeResolutionPlanHash||state.pendingOfficialReactionWindow)return result;
      // Declare at the Charge trigger, before resolving the already-triggered
      // mandatory passive. Its original sealed pending action is not rerolled.
      state=clone(state);delete state.pendingAction;
      parent=seal({...body(parent),suspendedOwnImpact:clone(own)});
      state[key]=parent;result={...result,state};
    }
    const actor=state.pieces.find(p=>p.id===parent.witness.actorPieceId);
    const input={triggerKind:'after_successful_charge',activeSideKey:parent.witness.sideKey,phase:state.phase,
      activationId:resolveOfficialArmourRollActivationIdV1(state,actor.id),sourceActionHash:parent.witness.chargeResolutionPlanHash,
      context:{chargingPieceId:actor.id,targetPieceId:actor.id,terranChargeWitness:parent.witness}};
    const menus=createOfficialReactionWindowOpportunityBatchV1({state,bundle:reactionBundle}).projectWindow(input);
    if(![menus.activeLegal,menus.defenderLegal].some(m=>m.parameterDomains.some(d=>d.definitionId===route.definitionId))){
      const next=clone(state);if(parent.suspendedOwnImpact)next.pendingAction=clone(parent.suspendedOwnImpact);
      delete next[key];return{...result,state:next};
    }
    const opened=reactionAdapter.openReactionWindow(state,input),next=clone(opened.state);
    next[key]=seal({...body(parent),stage:'reaction',triggerHash:next.pendingOfficialReactionWindow.triggerHash,
      resumeSideKey:state.activeSideKey,resumeActivationWindow:clone(state.selectedRosterActivationWindow||null)});
    next.activeSideKey=next.pendingOfficialReactionWindow.prioritySideKeys[0];
    return{...result,state:next,events:[...result.events,...opened.events]};
  }
  function afterTransition(before,result,action){
    let parent=pending(result.state);
    if(parent?.stage==='own_impact'){
      if((result.state.impactActionHistory?.length||0)<=parent.ownImpactHistoryLength||hasUnsettledAction(result.state))return result;
      const state=clone(result.state),nextParent={...body(parent),stage:'impact',impactHistoryLength:state.impactActionHistory.length,
        resumeSideKey:state.activeSideKey,resumeActivationWindow:clone(state.selectedRosterActivationWindow||null)};
      delete nextParent.suspendedOwnImpact;delete nextParent.ownImpactHistoryLength;
      state[key]=seal(nextParent);
      const opened=openOfficialSelectedRosterReactionImpactV1(state),transition={...result,state:opened.state,events:[...result.events,...opened.events]};
      return opened.state.pendingAction?transition:restore(transition,state[key],'no_eligible_impact_models');
    }
    if(parent?.stage==='impact'){
      if((result.state.impactActionHistory?.length||0)>parent.impactHistoryLength&&!hasUnsettledAction(result.state))
        return restore(result,parent,'impact_completed');
      return result;
    }
    if(parent?.stage==='reaction')return result;
    if(!parent){const event=result.events.find(e=>e.type==='charge_succeeded');if(!event)return result;
      if(result.events.some(e=>e.type==='fire_wall_charge_impact_suppressed'
        &&e.chargeResolutionPlanHash===event.chargeResolutionPlanHash))return result;
      let native=action;while(native.sourceAction)native=native.sourceAction;
      const chargePlan=before.pendingAction?.chargePlan;
      if(!chargePlan||native.chargeResolutionPlan?.chargeResolutionPlanHash!==event.chargeResolutionPlanHash)
        throw Error('TERRAN_CHARGE_COMMITTED_CHARGE_REQUIRED');
      const witnessBody={round:Number(result.state.round),phase:result.state.phase,sideKey:event.sideKey,actorPieceId:event.pieceId,
        chargeResolutionPlanHash:event.chargeResolutionPlanHash,declaredTargetUnitIds:[...event.declaredTargetUnitIds],
        impactHitModifier:Number(chargePlan.impactHitModifier||0),trainingTruth:false},
        witness={...witnessBody,witnessHash:hash(witnessBody)},state=clone(result.state);
      parent=seal({round:Number(state.round),phase:state.phase,stage:'waiting',sourceBundleHash:reactionBundle.bundleHash,
        routeHash:route.routeHash,witness,trainingTruth:false});state[key]=parent;result={...result,state};
    }
    return offer(result,parent);
  }
  function completeReaction(result){const parent=pending(result.state);if(parent?.stage!=='reaction')throw Error('TERRAN_CHARGE_REACTION_PARENT_REQUIRED');
    if(result.state.pendingOfficialReactionWindow){const state=clone(result.state);
      state.activeSideKey=state.pendingOfficialReactionWindow.prioritySideKeys[state.pendingOfficialReactionWindow.priorityIndex];return{...result,state};}
    const consumed=consumeOfficialReactionFamilyResolutionV1(result.state,parent.triggerHash),state=clone(consumed.state),
      resolution=state.officialReactionResolutionHistory.find(r=>r.triggerHash===parent.triggerHash),
      effect=resolution.effects.find(e=>e.definitionId===route.definitionId);
    if(!effect){if(parent.suspendedOwnImpact)state.pendingAction=clone(parent.suspendedOwnImpact);
      return restore({...result,state},parent,'declined');}
    if(parent.suspendedOwnImpact){
      state.pendingAction=clone(parent.suspendedOwnImpact);state.activeSideKey=parent.witness.sideKey;
      state[key]=seal({...body(parent),stage:'own_impact',resolutionHash:resolution.resolutionHash,
        ownImpactHistoryLength:state.impactActionHistory?.length||0});
      return{...result,state};
    }
    state[key]=seal({...body(parent),stage:'impact',resolutionHash:resolution.resolutionHash,impactHistoryLength:state.impactActionHistory?.length||0});
    readOfficialTerranChargeImpactGrantV1(state);
    const opened=openOfficialSelectedRosterReactionImpactV1(state),transition={...result,state:opened.state,events:[...result.events,...opened.events]};
    return opened.state.pendingAction?transition:restore(transition,state[key],'no_eligible_impact_models');
  }
  return{pending,afterTransition,completeReaction,ownsReaction:state=>pending(state)?.stage==='reaction',
    descriptor:{runtimeId:'official-terran-charge-impact-runtime-v1',runtimeVersion:'1.0.0',sourceBundleHash:reactionBundle.bundleHash,
      sourceDefinitionId:route.definitionId,sharedImpactConsumer:true,preservesOwnMandatoryChargeEffects:true,newGameAtoms:0,trainingTruth:false}};
}
