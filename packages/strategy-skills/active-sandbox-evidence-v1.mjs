// Host observations and model beliefs are different data channels. This module
// projects saved Native results; it does not grade a natural-language strategy.
import {inspectActiveSandboxStudyProgressV1,projectActiveSandboxStudyV1} from './active-sandbox-study-v1.mjs';
const copy=value=>structuredClone(value);
const unitFields=['currentModels','currentSupply','damageMarker','isOnField','isInReserves','isDestroyed'];
const modelFields=['isOnField','isDestroyed','damage','remainingWounds','xInches','yInches','elevation'];
const pick=(row,fields)=>Object.fromEntries(fields.filter(k=>Object.hasOwn(row,k)).map(k=>[k,copy(row[k])]));

// Only visible Native state is compared. Missing objects/fields do not imply death.
export function projectActiveSandboxStateFactsV1(facts){
  return {round:facts.round,phase:facts.phase,activeSideKey:facts.activeSideKey,
    actionWindow:copy(facts.actionWindow),pieces:(facts.pieces||[]).map(p=>({
      id:p.id,sideKey:p.sideKey,...pick(p,unitFields),
      models:(p.models||[]).map(m=>({id:m.id,...pick(m,modelFields)}))}))};
}
export function buildActiveSandboxTransitionEvidenceV1(before,after){
  if(!before||!after)return {status:'not_recorded',realizedChanges:null,
    missingMeaning:'No matched before/after snapshot; do not infer zero change.'};
  const realizedChanges=[],visibilityChanges=[],uncomparableFields=[];
  const compare=(a,b,fields,identity)=>{
    for(const field of fields){
      if(!Object.hasOwn(a,field)||!Object.hasOwn(b,field)){
        if(Object.hasOwn(a,field)||Object.hasOwn(b,field))uncomparableFields.push({...identity,field});
      }else if(JSON.stringify(a[field])!==JSON.stringify(b[field])){
        realizedChanges.push({...identity,field,before:copy(a[field]),after:copy(b[field])});
      }
    }
  };
  for(const a of before.pieces){
    const b=after.pieces.find(p=>p.id===a.id);
    if(!b){visibilityChanges.push({unitId:a.id,status:'not_in_after_projection'});continue;}
    compare(a,b,unitFields,{unitId:a.id});
    for(const m of a.models){
      const n=b.models.find(x=>x.id===m.id);
      if(!n){visibilityChanges.push({unitId:a.id,modelId:m.id,status:'not_in_after_projection'});continue;}
      compare(m,n,modelFields,{unitId:a.id,modelId:m.id});
    }
    for(const n of b.models)if(!a.models.some(m=>m.id===n.id))visibilityChanges.push({unitId:a.id,modelId:n.id,status:'newly_observed'});
  }
  for(const b of after.pieces)if(!before.pieces.some(p=>p.id===b.id))visibilityChanges.push({unitId:b.id,status:'newly_observed'});
  return {status:'observed_state_delta',realizedChanges,visibilityChanges,uncomparableFields,
    pendingAfter:copy(after.actionWindow?.pending??null),
    pendingEffectIsRealized:false,
    meaning:'Changes are Native before/after values. Pending damage/casualty events are not model removal; visibility changes are not casualties.'};
}

export function evaluateActiveSandboxTrialBoundaryV1(state,trialIndex){
  const events=state.events.filter(e=>e.trialIndex===trialIndex);
  const study=inspectActiveSandboxStudyProgressV1(state,trialIndex);
  if(study){
    const window=events.at(-1)?.afterStateFacts?.actionWindow;
    const resolutionComplete=window?window.pending===null:null;
    const complete=study.allPlannedActionsObserved&&resolutionComplete===true;
    const exhausted=events.length>=state.maxActionsPerTrial;
    const noPlayerWindow=window?.actorSeat===null&&resolutionComplete===true;
    return {policy:'measured_sequence_v1',shouldReflect:complete||exhausted||noPlayerWindow,
      reason:complete?'planned_actions_resolved':exhausted?'action_budget_exhausted':noPlayerWindow?'no_player_action_window':'exploring',
      actionsObserved:events.length,resolutionComplete,studyProgress:study,hypothesisProven:false};
  }
  const policy=state.completionPolicy||{kind:'fixed_action_budget_v1'};
  if(policy.kind==='fixed_action_budget_v1')return {policy:policy.kind,
    shouldReflect:events.length>=state.maxActionsPerTrial,reason:events.length>=state.maxActionsPerTrial?'action_budget_exhausted':'exploring',
    actionsObserved:events.length,learnerActionObserved:null,resolutionComplete:null};
  const learner=state.branches[trialIndex].learnerSeat;
  // A casualty selection is also compiled to the Native `fight` executor. The
  // player-visible menu choice, not the executor name, identifies the decision.
  const learnerActionObserved=events.some(e=>e.seat===learner&&policy.learnerActionTypes.includes(e.choiceAction?.actionType));
  const last=events.at(-1);
  const observedWindow=last?.afterStateFacts?.actionWindow;
  const resolutionComplete=observedWindow?observedWindow.pending===null:null;
  const completed=learnerActionObserved&&resolutionComplete===true;
  const exhausted=events.length>=state.maxActionsPerTrial;
  // A bounded player-action experiment must not invent a player at cleanup,
  // advance the full match to obtain a desired result, or call the model again.
  const noPlayerWindow=observedWindow?.actorSeat===null&&resolutionComplete===true;
  return {policy:policy.kind,shouldReflect:completed||exhausted||noPlayerWindow,
    reason:completed?'learner_action_resolved':exhausted?'action_budget_exhausted':noPlayerWindow?'no_player_action_window':'exploring',
    actionsObserved:events.length,learnerActionObserved,resolutionComplete,
    hypothesisProven:false,scope:'A resolved learner action is an observation, not proof of comparative strategy advantage.'};
}
export function buildActiveSandboxObservationLedgerV1(state,trialIndex,viewerSeat){
  const events=state.events.filter(e=>e.trialIndex===trialIndex);
  const counts=new Map();
  const actions=events.map(e=>{
    const nativeEvents=e.result.receipt.events;
    for(const item of nativeEvents)counts.set(item.type,(counts.get(item.type)||0)+1);
    return {turnId:e.turnId,seat:e.seat,beforeRevision:e.sourceRevision,
      afterRevision:e.result.stateRevision,
      action:e.choiceAction?copy(e.choiceAction):null,
      actionSemanticsAvailable:Boolean(e.choiceAction),
      nativeExecution:e.executedAction?copy(e.executedAction):null,
      nativeExecutorIsPlayerChoice:false,
      beforeActionWindow:e.beforeActionWindow?copy(e.beforeActionWindow):null,
      realizedStateChange:e.realizedStateChange?copy(e.realizedStateChange):{status:'not_recorded',realizedChanges:null},
      nativeEvents:copy(nativeEvents),receipt:copy(e.result.receipt)};
  });
  return {schemaVersion:'active_sandbox_observation_ledger_v1',
    source:copy(state.source),trialIndex,actions,
    toolResults:(state.factReads||[]).filter(r=>r.result.seat===viewerSeat
      &&events.some(e=>e.turnId===r.turnId)).map(r=>copy(r)),
    ...(state.studies?.[trialIndex]?.seat===viewerSeat
      ?{experiment:projectActiveSandboxStudyV1(state,trialIndex,viewerSeat)}:{}),
    eventCounts:[...counts].map(([eventType,count])=>({eventType,count})),
    trialBoundary:evaluateActiveSandboxTrialBoundaryV1(state,trialIndex),
    coverage:{scope:'only the saved transitions in this trial',
      missingEventMeaning:'not observed in this trial; not proof of illegality or impossibility',
      modelPurposesAreObservations:false,exhaustiveRuleTest:false,
      strategyComparisonCompleted:false},
    provenStrategyClaims:[],trainingTruth:false};
}
export function buildActiveSandboxPriorBeliefsV1(state,trialIndex,seat){
  const study=projectActiveSandboxStudyV1(state,trialIndex,seat);
  return {status:'unverified_model_belief',
    hypothesis:state.branches[trialIndex].learnerSeat===seat
      ?copy(state.hypotheses?.[trialIndex]||null):null,
    experimentDesignContext:state.branches[trialIndex].learnerSeat===seat
      ?copy(state.hypothesisContexts?.[trialIndex]||null):null,
    ...(study?{experiment:{contract:study.contract,progress:study.progress}}:{}),
    predictions:state.events.filter(e=>e.trialIndex===trialIndex&&e.seat===seat).map(e=>({
      beforeRevision:e.sourceRevision,decision:copy(e.decision)}))};
}
export function projectActiveSandboxAssetManifestV1(bundle){
  return Object.fromEntries(['version','schemaVersion','gameId','ownFaction','opponentFaction',
    'skillRefs','frozenForMatch','skillsMayOverrideRules','trainingTruth','skillSetHash']
    .filter(k=>Object.hasOwn(bundle,k)).map(k=>[k,copy(bundle[k])]));
}
