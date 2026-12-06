// Compile learner-owned semantic research choices. Native remains the source of
// measurements; completion is coverage, never a verdict on strategic superiority.
import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
const copy=v=>structuredClone(v);
const need=(v,code)=>{if(!v)throw Error(code);};
export const ACTIVE_SANDBOX_STUDY_CONTRACT_V1='measured_sequence_v1';
export function compileActiveSandboxStudyV1(experiment,observation){
  need(experiment&&Object.keys(experiment).every(k=>['plannedChoices','observations'].includes(k))
    &&Array.isArray(experiment.plannedChoices)&&experiment.plannedChoices.length>0
    &&new Set(experiment.plannedChoices).size===experiment.plannedChoices.length
    &&Array.isArray(experiment.observations)&&experiment.observations.length>0,'SEMANTIC_STUDY_REQUIRED');
  const steps=experiment.plannedChoices.map(choice=>{
    const selected=observation.choices.find(c=>c.choice===choice);
    need(selected,'STUDY_CHOICE_NOT_IN_CURRENT_MENU');
    return {choiceAtDesign:choice,action:copy(selected.action),actionIdentity:hash(selected.action)};
  });
  const observations=experiment.observations.map((row,index)=>{
    need(row&&Object.keys(row).every(k=>['timing','query'].includes(k))
      &&['before','after','both'].includes(row.timing)&&row.query
      &&['read_unit','spatial','attack_probability'].includes(row.query.kind),'STUDY_MEASUREMENT_INVALID');
    // An attack domain is a current-state opportunity, not an executable promise
    // after damage or activation changes. The shared tool compiles its parameters.
    if(row.query.kind==='attack_probability'){
      need(row.timing==='before','ATTACK_PROBABILITY_REQUIRES_DESIGN_STATE');
      need(observation.choices.some(c=>c.choice===row.query.choice&&c.parameterContract),
        'STUDY_PROBABILITY_CHOICE_NOT_CURRENT');
    }
    return {measurementId:`measurement-${index+1}`,timing:row.timing,query:copy(row.query)};
  });
  return {version:ACTIVE_SANDBOX_STUDY_CONTRACT_V1,seat:observation.seat,
    sourceRevision:observation.stateRevision,sourceStateHash:observation.stateHash,
    steps,observations,comparisonArmsExecuted:false,strategySuperiorityProven:false};
}
export function inspectActiveSandboxStudyProgressV1(state,trialIndex){
  const study=state.studies?.[trialIndex];
  if(!study)return null;
  const events=state.events.filter(e=>e.trialIndex===trialIndex);
  let index=0;const observed=[],otherLearnerActions=[];
  for(const event of events){
    if(event.seat!==study.seat)continue;
    if(index<study.steps.length&&event.choiceAction&&hash(event.choiceAction)===study.steps[index].actionIdentity){
      observed.push({step:index+1,turnId:event.turnId,afterRevision:event.result.stateRevision});index++;
    }else otherLearnerActions.push({turnId:event.turnId,action:copy(event.choiceAction)});
  }
  return {plannedSteps:study.steps.length,observedSteps:index,observed,
    remainingSteps:copy(study.steps.slice(index)),allPlannedActionsObserved:index===study.steps.length,
    otherLearnerActions,doesNotProveHypothesis:true};
}
export function projectActiveSandboxStudyV1(state,trialIndex,viewerSeat){
  const study=state.studies?.[trialIndex];
  if(!study||study.seat!==viewerSeat)return null;
  return {contract:copy(study),progress:inspectActiveSandboxStudyProgressV1(state,trialIndex),
    measurements:(state.studyMeasurements||[]).filter(r=>r.trialIndex===trialIndex).map(copy),
    interpretationPolicy:'Native measurements retain their precision. One realized random outcome does not prove an expectation or comparative advantage. Missing coverage remains untested.'};
}
