import {createOfficialModelBaseFootprintV1,createOfficialPhysicalFootprintV1,evaluateOfficialPhysicalFootprintRelationV1} from '../../packages/rule-atoms/official-model-base-geometry-rules-kernel-v1.mjs';
export function classifyRecordedBattleDecisionV1(choice){
 if(!choice?.completedDecision)return {modelDecision:false,decisionSource:'hosted_action_without_model_completion',decisionSourceEvidence:[]};
 const trace=choice.completedDecision.providerTrace||{};
 const submissions=Object.values(choice.attempts||{}).filter(a=>a.status==='completed').flatMap(a=>{
  const output=a.safeOutput||{};
  const calls=output.providerTurn?.toolCalls||[];
  const names=calls.filter(c=>['submit_planning','submit_decision'].includes(c.name)).map(c=>c.name);
  if(output.planning?.recommendedCandidateId||output.recommendedCandidateId)names.push('recorded_planning_json');
  if(output.decision?.proposal||output.proposal)names.push('recorded_decision_json');
  return names.length?[{attemptKey:a.attemptKey,submissionKinds:names,outputHash:a.outputHash}]:[];
 });
 if(trace.deterministicHostStep===true)return {modelDecision:false,decisionSource:'rules_forced_singleton',decisionSourceEvidence:submissions};
 if(trace.paidProviderUsed===true&&submissions.length)return {modelDecision:true,decisionSource:'live_model',decisionSourceEvidence:submissions};
 throw Error('REPORT_COMPLETED_DECISION_AUTHORSHIP_UNPROVEN');
}
function unwrap(action){let current=action;while(current?.sourceAction)current=current.sourceAction;return current;}
export function auditOrdinaryDeploymentEnemyZonesV1(initialState,receipts){
 const binding=initialState.officialDeploymentGeometryBinding;
 if(!binding?.entryEdgesByPlayer)throw Error('REPORT_DEPLOYMENT_ZONE_BINDING_MISSING');
 const checks=[];let deploymentCount=0;
 for(const receipt of receipts){
  const action=unwrap(receipt.action);if(action?.actionType!=='deploy')continue;
  deploymentCount++;
  const piece=initialState.pieces.find(p=>p.id===action.pieceId);
  if(!piece)throw Error('REPORT_DEPLOYMENT_AUDIT_PIECE_GEOMETRY_MISSING:'+action.pieceId);
  const enemy=piece.sideKey==='player1'?'player2':'player1';
  const zones=binding.entryEdgesByPlayer[enemy].segments.map(edge=>{const r=edge.zoneRectangle;return {
   id:edge.segmentId,footprint:createOfficialPhysicalFootprintV1({objectId:edge.segmentId,kind:'terrain',shape:'rectangle',
    center:{xMilliInches:Math.round((r.xMin+r.xMax)*500),yMilliInches:Math.round((r.yMin+r.yMax)*500)},
    widthMilliInches:Math.round((r.xMax-r.xMin)*1000),depthMilliInches:Math.round((r.yMax-r.yMin)*1000),rotationDegrees:0})};});
  const positions=action.spatialPlan?.finalModelPositions;
  if(!positions?.length)throw Error('REPORT_DEPLOYMENT_POSITIONS_MISSING');
  for(const position of positions){
   const model=piece.models.find(m=>m.id===position.modelId);
   if(!model)throw Error('REPORT_DEPLOYMENT_AUDIT_MODEL_GEOMETRY_MISSING:'+position.modelId);
   const footprint=createOfficialModelBaseFootprintV1({piece,model,dataBundle:initialState.officialModelBaseGeometryDataBundle,
    position:{xMilliInches:position.xMilliInches,yMilliInches:position.yMilliInches,rotationDegrees:position.rotationDegrees??model.baseRotationDegrees??0}});
   const contacts=zones.map(zone=>({segmentId:zone.id,...evaluateOfficialPhysicalFootprintRelationV1({left:footprint,right:zone.footprint})})).filter(relation=>relation.overlappingInteriors||relation.minimumSeparationMilliInches<=0);
   checks.push({revision:receipt.postStateRevision,modelId:model.id,pieceId:piece.id,enemyZoneOverlaps:contacts.map(row=>row.segmentId),enemyZoneContactKinds:contacts.map(row=>({segmentId:row.segmentId,kind:row.overlappingInteriors?'interior_overlap':'boundary_contact_at_native_precision',minimumSeparationMilliInches:row.minimumSeparationMilliInches}))});
  }
 }
 const violations=checks.filter(c=>c.enemyZoneOverlaps.length);
 return {scope:'ordinary_reserve_deployments_with_initial_bound_model_profiles',deployments:deploymentCount,modelBases:checks.length,
  passed:violations.length===0,violations,earliestInvalidRevision:violations[0]?.revision??null,
  interpretation:'A focused official enemy-zone audit; absence of this violation is not a general competitive-eligibility claim.',providerCalls:0,roomMutationCalls:0,trainingTruth:false};
}
export function assertOrdinaryDeploymentReportEligibleV1(audit){
 if(audit?.passed!==true||audit.violations?.length)throw Error('REPORT_OFFICIAL_DEPLOYMENT_ZONE_VIOLATION');
}
