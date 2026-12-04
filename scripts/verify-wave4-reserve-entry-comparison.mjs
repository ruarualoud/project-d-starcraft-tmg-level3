import assert from 'node:assert/strict';
import {sharedReserveEvaluations,collectDeploymentSurvey,deploymentPassEvidence,deploymentSurveyPlan,
  deploymentPurposeReview,boundDeploymentSurvey,measuredDeploymentSelection} from '../packages/online-agent-session/deployment-comparison-v1.mjs';
import {projectDecisionGoalsForPromptV1,validateOpeningPassComparisonV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';

const authority={roomId:'test',stateRevision:17,stateHash:'frozen',seatKey:'player1',matchBindingHash:'binding',legalSpaceHash:'menu'};
const markers=[['top',10000,18000],['right',19000,5000]].map(([objectId,xMilliInches,yMilliInches])=>
  ({objectId,kind:'mission_marker',footprint:{center:{xMilliInches,yMilliInches}}}));
const entries=[
  {segmentId:'top-edge',side:'top',startCoordinate:{x:0,y:20},endCoordinate:{x:20,y:20}},
  {segmentId:'right-edge',side:'right',startCoordinate:{x:20,y:0},endCoordinate:{x:20,y:20}},
];
const domain=(id,cost)=>({domainId:id,pieceId:id,actionType:'deploy',constraints:{
  maxDistanceMilliInches:4000,entrySegments:entries,supply:{available:2,requestedSupply:cost,poolRequirementSatisfied:cost<=2}}});
const pass={action:{actionType:'pass'}};
const input={roomProjection:{room:authority,viewer:{seatKey:'player1'},matchBinding:{bindingHash:'binding'},state:{round:1,phase:'movement'}},
  legalSpace:{legalSpaceHash:'menu'},spatialObservation:{markers,units:[{sideRelation:'own',unitId:'existing'}],
    models:[{unitId:'existing',position:{xMilliInches:1000,yMilliInches:1000}}]},
  spatialActionSpace:{finiteActions:[pass],parameterDomains:[domain('cheap',1),domain('heavy',2),domain('unaffordable',3)]}};
const seen=[];
async function query(request){
  seen.push(request);
  if(request.queryKind==='space.inspect_relationships') return {authority,result:{relationships:[
    {toObjectiveId:'top',fromUnitId:'existing',minimumBaseEdgeDistanceMilliInches:10000}]}};
  const {domainId,preferredAnchor}=request.arguments;
  const target=request.arguments.formationObjectives[0].targetIds[0], entry=target+'-edge';
  const actionHash=domainId+'-'+entry;
  return {authority,status:'exact',rulesAuthority:true,queryReceiptHash:actionHash.padEnd(64,'a'),result:{domainId,rulesAuthority:true,
    formationOptions:[{actionHash,domainId,rulesAuthority:true,completeFormationPlacementChecked:true,
      canonicalParameters:{entrySegmentId:entry},anchor:preferredAnchor,slots:[{position:preferredAnchor}],
      relationshipComparison:{relationships:[{targetId:target,edgeKind:'objective_relationship',
        markerQualification:{eligibleToContest:false},minimumBaseEdgeDistanceMilliInches:8000}]}}]}};
}
const survey=await collectDeploymentSurvey(input,authority,query);
assert.equal(seen.length,5);
assert.deepEqual(survey.units.map(u=>u.unit),['cheap','heavy']);
assert.deepEqual(survey.rows.map(r=>[r.unit,r.actualEntry]),[['cheap','top-edge'],['heavy','top-edge'],['cheap','right-edge'],['heavy','right-edge']]);
assert.deepEqual(survey.rows[0].improvedArmyGaps,{top:8000});
assert.equal(survey.baseline.right,null);
assert.deepEqual(survey.rows[2].improvedArmyGaps,{});
assert.equal(survey.rows[0].nearestFriendlyCenters.unit,'existing');
const cite=r=>({candidateId:r.candidateId,evaluation:r.evidenceRef});
const cited=[cite(survey.rows[0]),cite(survey.rows[3])];
assert.equal(deploymentPassEvidence(survey,[cited[0]]),false);
assert.equal(deploymentPassEvidence(survey,[cited[0],cite(survey.rows[1])]),false);
assert.equal(deploymentPassEvidence(survey,cited),true);
const active={...input,deploymentComparison:survey};
validateOpeningPassComparisonV1(active,pass,cited,[]);
const structured=[survey.rows[0],survey.rows[3]].map(r=>({candidateId:r.candidateId,evaluation:'Compare the position and reserve timing.',reserveEntryRefs:[r.evidenceRef]}));
validateOpeningPassComparisonV1(active,pass,structured,[]);
assert.throws(()=>validateOpeningPassComparisonV1(active,pass,structured.map(r=>({...r,candidateId:'cheap'})),[]));
// Choosing Pass or the deployment must not change what counts as comparing the alternatives.
const focal=survey.rows[0], alternate=survey.rows[3];
const shared={nowRef:focal.evidenceRef,deployNow:'Establish an upper screen.',waitInstead:'Wait for the opposing screen.',
  otherPlacements:[{ref:focal.evidenceRef,evaluation:'The same upper screen.'},{ref:alternate.evidenceRef,evaluation:'Compare the heavier right approach.'}]};
for (const selected of [pass,{action:{actionType:'deploy',pieceId:focal.unit}}]) {
  const joined=sharedReserveEvaluations(survey,'pass',shared,[]);
  validateOpeningPassComparisonV1(active,selected,joined,[]);
  assert.deepEqual(joined.find(row=>row.candidateId===focal.candidateId).reserveEntryRefs,[focal.evidenceRef]);
  const incomplete=sharedReserveEvaluations(survey,'pass',{...shared,otherPlacements:[shared.otherPlacements[0]]},[]);
  assert.throws(()=>validateOpeningPassComparisonV1(active,selected,incomplete,[]),{code:'PLANNER_RESERVE_COST_AND_ENTRY_COMPARISON_UNBOUND'});
}
assert.throws(()=>sharedReserveEvaluations(survey,'pass',{...shared,otherPlacements:[{ref:'stale',evaluation:'Wrong board.'}]},[]),
  {code:'PLANNER_RESERVE_COMPARISON_ROW_INVALID'});
const sampled=measuredDeploymentSelection(active,'cheap',survey.rows[0].evidenceRef,'screen a second lane');
assert.equal(sampled.actionHash,survey.rows[0].actionHash);
assert.equal(sampled.search.tacticalPurpose,'screen a second lane');
assert.equal(sampled.search.maximumCandidateAttempts,16);
assert.equal(measuredDeploymentSelection(active,'heavy',survey.rows[0].evidenceRef,'screen'),null);
assert.throws(()=>validateOpeningPassComparisonV1(active,pass,[cited[0]],[]));
assert.equal(boundDeploymentSurvey({...active,legalSpace:{legalSpaceHash:'other'}}),null);
assert.equal(deploymentSurveyPlan({...input,spatialActionSpace:{...input.spatialActionSpace,parameterDomains:[]}}),null);
const opt=await query(seen[1]);
const planner={recommendedCandidateId:'cheap',formationSearchRequest:{tacticalPurpose:'screen a second lane',formationObjectives:[{kind:'screen'}]}};
assert.equal(deploymentPurposeReview(survey,planner,opt).declaredPurpose,'screen a second lane');
const capped={...input,spatialActionSpace:{...input.spatialActionSpace,parameterDomains:Array.from({length:14},(_,i)=>domain(String(i),1))}};
let count=0;
const unknown=await collectDeploymentSurvey(capped,authority,async()=>{count++;return null});
assert.equal(count,25);
assert.equal(unknown.rows.filter(r=>r.status==='not_sampled').length,4);
assert.equal(unknown.rows.filter(r=>r.status==='unknown').length,24);
const historical={kind:'turn_plan',authority:{stateRevision:14,stateHash:'earlier'},payload:{objective:'pressure two lanes',currentGoal:'finish the old activation'}};
const fresh={kind:'action_intent',authority:{stateRevision:17,stateHash:'frozen'},payload:{currentGoal:'deploy on the top edge'}};
const sealed={workingMemory:{overallPlan:historical,commitments:[historical,fresh]}};
const projected=projectDecisionGoalsForPromptV1({matchMemory:sealed,roomProjection:input.roomProjection}).matchMemory.workingMemory;
assert.equal(projected.overallPlan.goalSourceRevision,14);
assert.equal(projected.commitments[0].payload.previousDecisionGoal,historical.payload.currentGoal);
assert.equal(projected.overallPlan.payload.currentGoal,undefined);
assert.equal(projected.overallPlan.payload.objective,historical.payload.objective);
assert.deepEqual(projected.commitments[1],fresh);
assert.equal(sealed.workingMemory.overallPlan.payload.currentGoal,'finish the old activation');

const oldFocus={...historical,payload:{...historical.payload,nextDecisionFocus:'after finishing the previous unit, reassess'}};
const nowFocus={...fresh,payload:{...fresh.payload,nextDecisionFocus:'follow the current verified path'}};
const historySource={workingMemory:{nextDecisionFocus:oldFocus.payload.nextDecisionFocus,
  planAssessment:oldFocus,commitments:[oldFocus,nowFocus]}};
const reviewPlan={plan:{currentGoal:'old'},lastAssessment:{authority:oldFocus.authority,nextDecisionFocus:oldFocus.payload.nextDecisionFocus}};
const scopedFocus=projectDecisionGoalsForPromptV1({matchMemory:historySource,planState:reviewPlan,roomProjection:input.roomProjection});
assert.equal(scopedFocus.planState.lastAssessment.nextDecisionFocus,undefined);
assert.equal(scopedFocus.planState.lastAssessment.priorSuggestedFocus.sourceRevision,14);
assert.equal(scopedFocus.matchMemory.workingMemory.nextDecisionFocus,undefined);
assert.equal(scopedFocus.matchMemory.workingMemory.priorSuggestedFocus.text,historySource.workingMemory.nextDecisionFocus);
assert.equal(scopedFocus.matchMemory.workingMemory.planAssessment.payload.priorSuggestedFocus.sourceRevision,14);
assert.equal(scopedFocus.matchMemory.workingMemory.commitments[0].payload.nextDecisionFocus,undefined);
assert.deepEqual(scopedFocus.matchMemory.workingMemory.commitments[1],nowFocus);
const currentFocus=projectDecisionGoalsForPromptV1({roomProjection:input.roomProjection,
  matchMemory:{workingMemory:{nextDecisionFocus:nowFocus.payload.nextDecisionFocus,commitments:[nowFocus]}}});
assert.equal(currentFocus.matchMemory.workingMemory.nextDecisionFocus,nowFocus.payload.nextDecisionFocus);
assert.equal(reviewPlan.lastAssessment.nextDecisionFocus,oldFocus.payload.nextDecisionFocus);

console.log('Reserve entry survey, authority, coverage cap, costs, sectors, purpose review and Pass checks passed.');
