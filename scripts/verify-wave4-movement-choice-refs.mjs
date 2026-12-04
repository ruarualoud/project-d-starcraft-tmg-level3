import assert from "node:assert/strict";
import {assessReserveComparison} from "../packages/online-agent-session/reserve-window-comparison-v1.mjs";
import {
  createPlanningSelectionIndex, currentMovementChoices, planningSelectionSchema, resolvePlanningSelection,
} from "../packages/online-agent-session/planning-action-selection-v1.mjs";
import {DEPLOYMENT_COMPARISON_VERSION, comparedPlacementFacts, projectDeploymentSurveyForPlanning, measuredDeploymentFactConflict, sharedReserveEvaluations} from "../packages/online-agent-session/deployment-comparison-v1.mjs";

const actions = [
  {id:"pass-id",kind:"finite",action:{actionType:"pass"}},
  {id:"roach-domain",kind:"parameterized",action:{actionType:"deploy",pieceId:"roach"}},
];
const rows = ["north","east"].map(entry=>({
  status:"exact",evidenceRef:"roach-"+entry,candidateId:"roach-domain",unit:"roach",actualEntry:entry,cost:1,
}));
const index = createPlanningSelectionIndex(actions,rows);
const menu = currentMovementChoices(actions,rows).choices;
assert.deepEqual(new Set(menu.map(option=>option.ref)),new Set(planningSelectionSchema(index).properties.ref.enum));
for (const row of rows) {
  const current = resolvePlanningSelection({ref:row.evidenceRef},index);
  assert.equal(current.measuredDeploymentRef,row.evidenceRef);
  assert.equal(current.candidateId,row.candidateId);
  assert.deepEqual(current,resolvePlanningSelection({kind:"measured",ref:row.evidenceRef},index));
}
assert.equal(resolvePlanningSelection({ref:"pass-id"},index).kind,"finite");
assert.throws(()=>resolvePlanningSelection({kind:"finite",ref:"roach-north"},index));
assert.throws(()=>resolvePlanningSelection({ref:"stale"},index));
const evaluations = rows.map(row=>({candidateId:row.evidenceRef,evaluation:"Approach from "+row.actualEntry}));
const [compared] = sharedReserveEvaluations({rows},"pass-id",null,evaluations);
assert.deepEqual(compared.reserveEntryRefs,rows.map(row=>row.evidenceRef));
assert.deepEqual(compared.placementEvaluations,evaluations.map(({candidateId,evaluation})=>({ref:candidateId,evaluation})));
console.log("Movement choices and per-placement comparisons share the same references.");

const focal = {status:"exact",evidenceRef:"focal",unit:"stukov",cost:1,actualEntry:"red-entry-1"};
const roach = {status:"exact",evidenceRef:"roach-2",unit:"roach",cost:1,actualEntry:"red-entry-2"};
const tank = {status:"exact",evidenceRef:"tank-2",unit:"siege_tank",cost:2,actualEntry:"red-entry-2"};
const survey = {rows:[focal,roach,tank],authority:{stateHash:"frozen"}};
const compare = text => measuredDeploymentFactConflict({},survey,roach,text,focal);
assert.equal(comparedPlacementFacts(roach,focal).supplyDeltaFromNow,0);
assert.match(compare("It gives up some pressure while spending less supply."), /1 and 1/);
assert.match(compare("It is farther than the focal red-entry-2 Stukov deployment."), /actual focal entry/);
assert.match(compare("Roach has the same supply cost as Siege Tank."), /1 and 2/);
assert.equal(compare("Roach spends the same supply as Stukov."), null);
assert.equal(compare("Roach spends less supply than Siege Tank."), null);
assert.equal(compare("Siege Tank spends more supply than this Roach."), null);
assert.equal(compare("Roach is not cheaper than the focal deployment."), null);
console.log("Measured costs and focal entries are checked against their own placements.");

const marker3 = "mission-marker-3";
const fast = {...focal,unit:"raptor",target:marker3,unitGap:3692};
const heavy = {...tank,target:marker3,unitGap:4370};
const equal = {...roach,target:marker3,unitGap:3692};
const elsewhere = {...roach,target:"mission-marker-1",unitGap:4000};
const board = {...survey,rows:[heavy,fast,equal,elsewhere]};
const ranked = projectDeploymentSurveyForPlanning(board).gapsByMarker;
assert.deepEqual(ranked[marker3].map(x=>x.fartherThanNearestMilliInches),[0,0,678]);
assert.equal(comparedPlacementFacts(elsewhere,fast).gapDeltaFromNowMilliInches,null);
const describeGap = (row,text) => measuredDeploymentFactConflict({},board,row,text,fast);
assert.match(describeGap(heavy,"This tank reaches marker 3 slightly closer at 4370."),/678 milli-inches farther/);
assert.equal(describeGap(heavy,"This deployment is farther from marker 3 but provides fire support."),null);
assert.equal(describeGap(equal,"This row has the same distance to marker 3."),null);
assert.match(describeGap(equal,"This row is closer to marker 3."),/equally distant/);
assert.equal(describeGap(elsewhere,"This row is closer to marker 1."),null);
assert.equal(describeGap(heavy,"If the enemy moves closer to marker 3 it could come into range."),null);
console.log("Same-marker gap order, ties and cross-marker scope verified.");

const authority = {roomId:"room",stateRevision:2,stateHash:"state",seatKey:"player1",matchBindingHash:"match",legalSpaceHash:"legal"};
const input = {roomProjection:{room:authority,viewer:{seatKey:"player1"},matchBinding:{bindingHash:"match"},state:{phase:"movement",round:1}},
  legalSpace:{legalSpaceHash:"legal"},deploymentComparison:{...board,version:DEPLOYMENT_COMPARISON_VERSION,authority}};
const choice = {id:fast.candidateId,action:{actionType:"deploy"}};
const proposal = {nowRef:fast.evidenceRef,deployNow:"First presence, outside contest.",choiceReason:"Take the flank.",otherPlacements:[]};
const submitWaiting = (waitInstead,otherPlacements=[]) => assessReserveComparison(input,choice,{reserveComparison:{...proposal,waitInstead,otherPlacements}},[],
  (code,msg)=>Object.assign(new Error(msg),{code}));
assert.throws(()=>submitWaiting("Wait for a later round-1 or round-2 entry.",
  [{ref:heavy.evidenceRef,evaluation:"The tank reaches marker 3 closer at 4370."}]),err=>
    err.reserveRepairFields.includes("waitInstead") && err.reserveRepairFields.includes("otherPlacements"));
assert.equal(submitWaiting("If we deploy now instead, another reserve can enter later this round. Pass gives up that window.").nowRef,fast.evidenceRef);
assert.equal(submitWaiting("Pass forfeits ordinary deployments this round. We can try in round 2.").nowRef,fast.evidenceRef);
console.log("Both correction fields are returned together when the chosen action deploys.");
