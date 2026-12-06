import {hashStarcraftTmgContract as hash} from '../authoritative-engine/referee-crypto-v1.mjs';
export const DECISION_CHANGE_REVIEW_V1='decision_change_review_v1';
const clone=value=>structuredClone(value);
const need=(ok,code,detail='')=>{if(!ok)throw Object.assign(new Error(code+(detail?':'+detail:'')),{code,severity:'Medium'});};
const sorted=rows=>rows.slice().sort((a,b)=>String(a.unitId).localeCompare(String(b.unitId)));
const authority=input=>({roomId:input.scope?.roomId,seatKey:input.scope?.seatKey,matchBindingHash:input.scope?.matchBindingHash,stateRevision:input.roomProjection?.room?.stateRevision,stateHash:input.roomProjection?.room?.stateHash});
// The only data source is the acting player's already privacy-filtered view.
// No full aggregate, opponent private roster, cached Rules verdict or strategy is read.
export function projectDecisionReviewSnapshotV1(input){
 const a=authority(input),state=input.roomProjection?.state||{},obs=input.spatialObservation||{};
 need(a.roomId&&a.seatKey&&a.matchBindingHash&&Number.isSafeInteger(a.stateRevision)&&a.stateHash,'DECISION_REVIEW_AUTHORITY_REQUIRED');
 const units=sorted((obs.units||[]).map(u=>{const models=(obs.models||[]).filter(m=>m.unitId===u.unitId).map(m=>({id:m.modelId,position:m.position,elevation:m.elevation,footprint:{shape:m.footprint?.shape,width:m.footprint?.widthMilliInches,depth:m.footprint?.depthMilliInches,rotation:m.footprint?.rotationDegrees},condition:m.condition})).sort((a,b)=>a.id.localeCompare(b.id));
  return{unitId:u.unitId,name:u.unitName||u.unitId,sideKey:u.sideKey,relation:u.sideRelation|| (u.sideKey===a.seatKey?'own':'opponent'),models:u.currentModels??null,supply:u.currentSupply??null,geometryHash:hash(models.map(m=>({id:m.id,position:m.position,elevation:m.elevation,footprint:m.footprint}))),conditionHash:hash(models.map(m=>({id:m.id,condition:m.condition}))),positions:models.map(m=>({id:m.id,position:m.position,shape:m.footprint.shape,width:m.footprint.width,depth:m.footprint.depth}))};}));
 const body={schemaVersion:'starcraft_tmg_decision_review_snapshot_v1',authority:a,round:state.round,phase:state.phase,firstPlayerSideKey:state.firstPlayerSideKey,scores:clone(state.scores||{}),availableSupply:clone(state.officialRoundSupplyState?.availableSupplyBySide||{}),units};
 return {...body,snapshotHash:hash(body)};
}
export function decisionReviewSnapshotFromRetainedPromptV1(artifact,scope,expectedAuthority){
 const {promptArtifactHash,...unsigned}=artifact||{};need(promptArtifactHash&&hash(unsigned)===promptArtifactHash,'DECISION_REVIEW_HISTORY_INTEGRITY_INVALID');
 const get=id=>artifact.nodes?.find(n=>n.nodeId===id)?.content,projection=get('player-room-projection'),obs=get('current-spatial-observation');
 need(projection?.viewer?.seatKey===scope.seatKey&&projection?.room?.roomId===scope.roomId&&projection?.matchBinding?.bindingHash===scope.matchBindingHash,'DECISION_REVIEW_HISTORY_SCOPE_MISMATCH');
 need(projection.room.stateRevision===expectedAuthority.stateRevision&&projection.room.stateHash===expectedAuthority.stateHash,'DECISION_REVIEW_HISTORY_AUTHORITY_MISMATCH');
 return projectDecisionReviewSnapshotV1({scope,roomProjection:projection,spatialObservation:obs});
}
export function selectLastStrategicReviewChoiceV1(decisions,currentRevision,currentChoiceKey=null){return Object.values(decisions).filter(c=>c.choiceKey!==currentChoiceKey&&c.status==='completed'&&c.plannerResult&&c.attemptKeys?.length&&c.authority.stateRevision<currentRevision).sort((a,b)=>b.authority.stateRevision-a.authority.stateRevision)[0]||null;}
const compactUnit=u=>u?{unitId:u.unitId,name:u.name,sideKey:u.sideKey,models:u.models,supply:u.supply,geometryHash:u.geometryHash,conditionHash:u.conditionHash}:null;
function nearestOwnUnits(unit,snapshot){
 const rows=snapshot.units.filter(u=>u.relation==='own').map(own=>{let gap=Infinity;for(const a of unit.positions||[])for(const b of own.positions||[]){if(a.shape!=='round'||b.shape!=='round'||!a.position||!b.position)continue;gap=Math.min(gap,Math.hypot(a.position.xMilliInches-b.position.xMilliInches,a.position.yMilliInches-b.position.yMilliInches)-(a.width+b.width)/2);}
  return Number.isFinite(gap)?{unitId:own.unitId,straightRoundBaseGapMilliInches:Math.round(gap),provesLineOfSight:false,provesLegalChargeOrAttack:false}:null;}).filter(Boolean).sort((a,b)=>a.straightRoundBaseGapMilliInches-b.straightRoundBaseGapMilliInches);
 return rows.slice(0,2);
}
export function projectDecisionChangeReviewV1({input,baseline=null,actions,reactionHitRoll=null}){
 const current=projectDecisionReviewSnapshotV1(input),a=current.authority;
 if(baseline){const {snapshotHash,...body}=baseline;need(hash(body)===snapshotHash,'DECISION_REVIEW_BASELINE_INTEGRITY_INVALID');need(['roomId','seatKey','matchBindingHash'].every(k=>baseline.authority[k]===a[k])&&baseline.authority.stateRevision<=a.stateRevision,'DECISION_REVIEW_BASELINE_SCOPE_MISMATCH');}
 const facts=[];const add=(kind,subject,before,after,material=true,extra={})=>{const body={kind,subject,before,after,material,...extra};facts.push({...body,factId:'review-fact-'+hash(body).slice(0,20)});};
 if(!baseline)add('baseline_unavailable','review_history',null,'Re-evaluate the current visible board; no historical change is inferred.',true);
 if(baseline){
  if(baseline.round!==current.round||baseline.phase!==current.phase)add('phase_changed','game_clock',{round:baseline.round,phase:baseline.phase},{round:current.round,phase:current.phase});
  if(baseline.firstPlayerSideKey!==current.firstPlayerSideKey)add('initiative_changed','first_player',baseline.firstPlayerSideKey,current.firstPlayerSideKey);
  if(hash(baseline.scores)!==hash(current.scores))add('score_changed','scores',baseline.scores,current.scores);
  if(hash(baseline.availableSupply)!==hash(current.availableSupply))add('available_supply_changed','supply',baseline.availableSupply,current.availableSupply);
  const before=new Map(baseline.units.map(u=>[u.unitId,u]));for(const u of current.units){const prior=before.get(u.unitId);before.delete(u.unitId);
   if(!prior)add(u.relation==='opponent'?'opponent_unit_appeared':'own_unit_appeared',u.unitId,null,compactUnit(u),u.relation==='opponent',u.relation==='opponent'?{nearestOwnVisibleUnits:nearestOwnUnits(u,current)}:{});
   else if(prior.geometryHash!==u.geometryHash)add(u.relation==='opponent'?'opponent_position_changed':'own_position_changed',u.unitId,compactUnit(prior),compactUnit(u),u.relation==='opponent',u.relation==='opponent'?{nearestOwnVisibleUnits:nearestOwnUnits(u,current)}:{});
   if(prior&&(prior.models!==u.models||prior.supply!==u.supply||prior.conditionHash!==u.conditionHash))add('visible_condition_changed',u.unitId,compactUnit(prior),compactUnit(u));
  }
  for(const u of before.values())add('unit_left_visible_view',u.unitId,compactUnit(u),null,true,{destructionNotInferredFromAbsence:true});
 }
 // On first installation expose the existing opposing formations without
 // claiming they just deployed. Later forced continuations do not advance baseline.
 if(!baseline)for(const u of current.units.filter(u=>u.relation==='opponent'))add('current_visible_opponent',u.unitId,null,compactUnit(u),false,{nearestOwnVisibleUnits:nearestOwnUnits(u,current)});
 // This is an observed roll in the acting seat's public log. Conversion,
 // prevention, damage and the value of spending a reaction remain open.
 if (reactionHitRoll) {
   add('observed_opponent_hit_roll', reactionHitRoll.logId, null, reactionHitRoll);
 }
 need(facts.length<=128,'DECISION_REVIEW_FACT_CAPACITY_EXCEEDED');
 const plan=input.planState?.plan||null,assumptions=(plan?.assumptions||[]).map((text,i)=>({assumptionRef:'plan-assumption-'+i,text}));if(!assumptions.length)assumptions.push({assumptionRef:'plan-objective',text:plan?.objective||'Establish a current plan using visible evidence.'});
 const candidates=actions.map(x=>({candidateId:x.id,actionType:x.action?.actionType,pieceId:x.action?.pieceId??null}));
 const nonPassCandidates=candidates.filter(x=>x.actionType!=='pass' && x.actionType!=='pass_reaction_family_window');
 const menu={candidateCount:candidates.length,nonPassCandidateCount:nonPassCandidates.length,deployUnitCount:new Set(candidates.filter(x=>x.actionType==='deploy').map(x=>x.pieceId)).size};
 const body={schemaVersion:DECISION_CHANGE_REVIEW_V1,authority:a,planHash:plan?.planHash??null,baselineAuthority:baseline?.authority??null,baselineSnapshotHash:baseline?.snapshotHash??null,currentSnapshotHash:current.snapshotHash,mode:facts.some(f=>f.material)?'full':'light',facts,assumptions,menu,candidates,visibleOwnUnitIds:current.units.filter(u=>u.relation==='own').map(u=>u.unitId),summaryOnly:true,rulesAuthority:false,mutationAuthority:false,trainingTruth:false};
 return{context:{...body,contextHash:hash(body)},snapshot:current};
}
const str={type:'string',minLength:1,maxLength:1400};
const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
export function decisionChangeReviewSubmissionSchemaV1(context){
 const ids=context.facts.map(f=>f.factId),assumptions=context.assumptions.map(a=>a.assumptionRef);
 return obj({contextHash:{type:'string',enum:[context.contextHash]},menu:obj({candidateCount:{type:'integer'},nonPassCandidateCount:{type:'integer'},deployUnitCount:{type:'integer'}}),impacts:{type:'array',minItems:1,maxItems:24,items:obj({factIds:{type:'array',items:{type:'string',enum:ids},minItems:1,maxItems:128},assumptionRef:{type:'string',enum:assumptions},impact:{type:'string',enum:['supports','weakens','invalidates','no_material_effect']},reason:str})},decisionEffect:{type:'string',enum:['retain_plan','tactical_adjustment','revise_plan','complete','abandon']},reason:str,nextCheck:str});
}
export const DECISION_CHANGE_REVIEW_INSTRUCTION_V1='Review the supplied visible changes before final planning. Link each material fact to an existing plan assumption (or objective), explain its effect, compare the selected candidate with at least one current alternative when alternatives exist, and decide retain, tactical adjustment or strategic revision. Continuing is allowed with a concrete reason. Keep currentGoal committed to the selected candidate and its exact acting piece, not another candidate; a different unit’s Rules receipt is not evidence for the selected unit. Missing threat evidence is uncertainty, not positive support for safety or an opponent-response prediction. Do not infer legal attacks or safety from geometric gaps; request Rules evidence only when it can change this decision. The menu counts are exact current facts, not a tactical ranking. Reuse valid same-authority receipts. Do not run a second reviewer or automatically search every formation.';
export function validateDecisionChangeReviewV1(raw,context,selectedDeploymentRow){
 if(!context)return null;
 const fields=[['assessment.evidenceFor',(raw.assessment?.evidenceFor||[]).join(' ')],['candidateComparisons', (raw.candidateComparisons||[]).map(x=>x.evaluation||x.reason||'').join(' ')],['publicPlanSummary.visibleFacts',typeof raw.publicPlanSummary==='object'?(raw.publicPlanSummary?.visibleFacts||[]).join(' '):'']];
 if(context.menu.nonPassCandidateCount>1)for(const [field,value]of fields){
  // Narrow affirmative patterns for a reproduced factual contradiction; never
  // match "only exact option", uncertainty, quoted history or a negated claim.
  const positive=value.split(/[.!?。；;\n]/).some(clause=>{const match=/(?:uses?|is|forfeits?|has)\s+(?:the\s+)?only\s+(?:current\s+)?non[- ]pass\s+action\b/i.exec(clause);return match&&!/\b(?:not|never|cannot|if|unless)\b|不是|并非/i.test(clause.slice(0,match.index))||/只有(?:这|一)(?:个|项)[^。；]{0,12}非\s*pass\s*(?:动作|选项)/i.test(clause)&&!/不是|并非/.test(clause);});
  need(!positive,'PLANNER_MENU_EXCLUSIVITY_CONTRADICTED',field+':'+context.menu.nonPassCandidateCount+' current non-pass candidates');
 }
 // Check only an explicit first deployment commitment. Generic goals,
 // beneficiaries, negations and conditional options are not actor declarations.
 // The structured action identity remains canonical.
 const selected=context.candidates.find(c=>c.candidateId===raw.recommendedCandidateId);
 const goal=String(raw.plan?.currentGoal??raw.assessment?.currentGoal??'');
 if(selected?.actionType==='deploy'&&selected.pieceId){
  const commitments=[];
  const selectedName = selectedDeploymentRow?.candidateId === selected.candidateId
    && selectedDeploymentRow.unitId === selected.pieceId ? selectedDeploymentRow.unitName : null;
  for(const pieceId of new Set([...context.candidates.map(c=>c.pieceId),...(context.visibleOwnUnitIds||[])].filter(Boolean))){
   const escaped=Array.from(pieceId).map(c=>'\\^$.*+?()[]{}|'.includes(c)?'\\'+c:c).join('');
   const pattern=new RegExp('\\bdeploy(?:ment)?(?:\\s+(?:the|reserve|candidate|unit|for|of|now)){0,7}\\s+'+escaped+'(?=$|[\\s,.;:])|部署(?:预备队|预备|候选|单位|选项|编号|的|为|\\s){0,10}'+escaped+'(?=$|[\\s,.;:，。；])','ig');
   // A display name may also be a sibling squad's instance ID. An explicitly
   // marked ID still identifies that exact squad regardless of its display name.
   const idPrefix = '(?:\\bdeploy(?:ment)?(?:\\s+(?:the|reserve|candidate|unit|for|of|now)){0,7}\\s+|部署(?:预备队|预备|候选|单位|的|为|\\s){0,10})';
   const idMarker = '(?:(?:instance(?:\\s+id)?|piece\\s*id|unit\\s*id|id|实例编号|编号)\\s*[:=：]?\\s*`?|`)';
   const explicitPattern = new RegExp(idPrefix + idMarker + escaped + '(?:`|(?=$|[\\s,.;:，。；]))', 'ig');
   const expressions = selectedName ? [[explicitPattern, true], [pattern, false]] : [[pattern, false]];
   for (const [expression, explicit] of expressions) {
    for (const match of goal.matchAll(expression)) {
     const prefix = goal.slice(0,match.index).split(/[.!?。；;\n]/).at(-1);
     if (/\b(?:not|never|cannot|if|unless)\b|不是|并非|不要|如果|若/i.test(prefix)) continue;
     const namedSelectedUnit = !explicit && selectedName?.toLowerCase() === pieceId.toLowerCase();
     commitments.push({pieceId:namedSelectedUnit ? selected.pieceId : pieceId,index:match.index,explicit});
    }
   }
  }
  commitments.sort((a,b)=>a.index-b.index || Number(b.explicit)-Number(a.explicit));
  need(!commitments.length||commitments[0].pieceId===selected.pieceId,'PLANNER_CURRENT_GOAL_ACTOR_MISMATCH',selected.pieceId);
 }
 if(context.mode==='light')return{schemaVersion:DECISION_CHANGE_REVIEW_V1,contextHash:context.contextHash,mode:'light',factsChecked:true,modelReviewRequired:false,trainingTruth:false};
 const r=raw.decisionChangeReview;need(r&&r.contextHash===context.contextHash,'PLANNER_CHANGE_REVIEW_CURRENT_CONTEXT_REQUIRED');need(hash(r.menu)===hash(context.menu),'PLANNER_CHANGE_REVIEW_MENU_COUNTS_CONTRADICTED');
 const effects={continue:['retain_plan','tactical_adjustment'],revise:['revise_plan'],complete:['complete'],abandon:['abandon']};need(effects[raw.assessment?.verdict]?.includes(r.decisionEffect),'PLANNER_CHANGE_REVIEW_VERDICT_MISMATCH');
 need(Array.isArray(r.impacts)&&r.impacts.length>0&&r.impacts.length<=24&&String(r.reason||'').trim()&&String(r.nextCheck||'').trim(),'PLANNER_CHANGE_REVIEW_EXPLANATION_REQUIRED');
 const factIds=new Set(context.facts.map(f=>f.factId)),covered=new Set(),assumptions=new Set(context.assumptions.map(a=>a.assumptionRef));
 for(const impact of r.impacts){need(assumptions.has(impact.assumptionRef)&&['supports','weakens','invalidates','no_material_effect'].includes(impact.impact)&&String(impact.reason||'').trim()&&Array.isArray(impact.factIds)&&impact.factIds.length>0,'PLANNER_CHANGE_REVIEW_IMPACT_INVALID');for(const id of impact.factIds){need(factIds.has(id),'PLANNER_CHANGE_REVIEW_FACT_NOT_CURRENT');covered.add(id);}}
 need(context.facts.filter(f=>f.material).every(f=>covered.has(f.factId)),'PLANNER_CHANGE_REVIEW_MATERIAL_FACT_UNADDRESSED');
 const compared=new Set((raw.candidateComparisons||[]).map(c=>c.candidateId).filter(id=>context.candidates.some(c=>c.candidateId===id)));
 need(compared.has(raw.recommendedCandidateId)&&(context.candidates.length<2||compared.size>=2),'PLANNER_CHANGE_REVIEW_CURRENT_ALTERNATIVE_REQUIRED');
 return{schemaVersion:DECISION_CHANGE_REVIEW_V1,contextHash:context.contextHash,mode:'full',factsChecked:true,modelReviewRequired:true,review:clone(r),strategyQualityProven:false,trainingTruth:false};
}
