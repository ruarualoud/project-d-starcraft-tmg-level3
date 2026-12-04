import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {gunzipSync} from 'node:zlib';
import {inspectOpeningDeploymentComparisonV1,validateOpeningPassComparisonV1,projectStarcraftTmgSubmittedPlanningV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {prepareDualAuthoredMatch} from '../packages/product-composition/dual-authored-match-v1.mjs';

import {DEPLOYMENT_COMPARISON_VERSION,projectDeploymentSurveyForPlanning,measuredDeploymentDistanceConflict} from '../packages/online-agent-session/deployment-comparison-v1.mjs';
import {applyReserveFieldEdit, reserveWindowFacts, assessReserveComparison, reservePlanItem, uniqueReservePlans} from '../packages/online-agent-session/reserve-window-comparison-v1.mjs';
import {validateLifecycleAssessment} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createStarcraftTmgTurnPlanRuntimeV1} from '../packages/online-agent-session/turn-plan-runtime-v1.mjs';

const seatKey='player1', room={roomId:'room-a',stateRevision:2,stateHash:'s'}, legalSpace={legalSpaceHash:'l'};
const pass={action:{actionType:'pass'}}, deploy={domainId:'unit-a',actionType:'deploy',pieceId:'reserve-a'};
const finiteActions=[{candidateId:'pass',action:pass.action}];
const input={roomProjection:{room,viewer:{seatKey},state:{round:1,phase:'movement'}},
  legalSpace,spatialObservation:{units:[]},spatialActionSpace:{finiteActions,parameterDomains:[deploy]}};

const scopedRoom = { ...room, seatKey, ...legalSpace, matchBindingHash: 'match-a' };
const survey = { version: DEPLOYMENT_COMPARISON_VERSION, authority: scopedRoom, baseline: {objective:{gap:9000}}, rows:[
  {candidateId:deploy.domainId,evidenceRef:'upper',status:'exact',target:'objective',unitGap:6000,enemyPairsMeasured:1,weapons:{afterMoveBand:[['target',['weapon']]]}},
  {candidateId:deploy.domainId,evidenceRef:'right',status:'exact',target:'objective',unitGap:12000,enemyPairsMeasured:1,weapons:{}},
  {candidateId:deploy.domainId,evidenceRef:'unknown',status:'bounded_miss',target:'objective'},
]};
const scoped = {...input,roomProjection:{...input.roomProjection,matchBinding:{bindingHash:'match-a'}},deploymentComparison:survey};
const choose = (kind,ref,extra={})=>projectStarcraftTmgSubmittedPlanningV1({actionSelection:{kind,ref,...extra}},scoped);
const measured = choose('measured','upper');
assert.equal(measured.recommendedCandidateId,deploy.domainId);
assert.equal(measured.measuredDeploymentRef,'upper');
assert.equal(choose('finite','pass').recommendedCandidateId,'pass');
assert.equal(choose('domain',deploy.domainId).measuredDeploymentRef,undefined);
for (const raw of [{kind:'measured',ref:deploy.domainId},{kind:'measured',ref:'unknown'},{kind:'domain',ref:'upper'},{kind:'finite',ref:'pass',parameters:'text'}])
  assert.throws(()=>choose(raw.kind,raw.ref,raw),{code:'PLANNER_SELECTION_REFERENCE_INVALID'});
assert.throws(()=>projectStarcraftTmgSubmittedPlanningV1({actionSelection:{kind:'measured',ref:'upper'}},{...scoped,legalSpace:{legalSpaceHash:'new'}}),{code:'PLANNER_SELECTION_REFERENCE_INVALID'});
const old = {recommendedCandidateId:deploy.domainId,measuredDeploymentRef:'upper'};
assert.deepEqual(projectStarcraftTmgSubmittedPlanningV1(old,scoped,{terminal:true}),measured);
assert.throws(()=>projectStarcraftTmgSubmittedPlanningV1({...old,hostPlanningEnvelopeConflicts:['recommendedCandidateId']},scoped,{terminal:true}),{code:'PLANNER_ENVELOPE_VALUE_CONFLICT'});
assert.throws(()=>projectStarcraftTmgSubmittedPlanningV1({...old,actionSelection:{kind:'finite',ref:'pass'}},scoped),{code:'PLANNER_SELECTION_PROTOCOL_CONFLICT'});
const reserveInput = {...scoped,deploymentComparison:{...survey,rows:survey.rows.map(r=>({...r,unit:'reserve-a',actualEntry:'entry1'}))}};
const compare = [{candidateId:deploy.domainId,reserveEntryRefs:['upper']}];
const laterUse = {currentPlacementRef:'upper',windowRound:2,targetId:'objective',trigger:'If the enemy commits its screen to the objective',alreadyDeployedOutcome:'The unit already on the upper entry would take the screen volley before it could switch flanks.',onTriggerPreference:'held_reserve',advantage:'Use the uncovered entry without taking the screen volley.',fallback:'Take the covered entry if the screen holds.'};
const modelComparison = {nowRef:'upper',deployNow:'Advance now by 3 inches.',waitInstead:'Give up one approach and preserve the opportunity to avoid the screen.',choiceReason:'Protect this reserve from the screen.',immediatePassBenefit:null,laterUse};
const reserveCheck = (value,ctx=reserveInput,action=pass,extra={})=>assessReserveComparison(ctx,action,{reserveComparison:value,...extra},compare,(code,detail)=>Object.assign(new Error(detail),{code}));
// Replay the cross-room failure on a measured deployment with another legal unit at the same entry.
const openingBoard={...reserveInput,spatialObservation:{...reserveInput.spatialObservation,stateHash:room.stateHash,coverage:{visibleModelCount:0}},
  deploymentComparison:{...reserveInput.deploymentComparison,rows:[...reserveInput.deploymentComparison.rows,
    {...reserveInput.deploymentComparison.rows[0],candidateId:'unit-b',unit:'reserve-b',evidenceRef:'other-unit'}]}};
const chosenDeploy={id:deploy.domainId,action:{actionType:'deploy'}};
const reviewChoice=(reason,ctx=openingBoard)=>reserveCheck({...modelComparison,choiceReason:reason},ctx,chosenDeploy);
for (const reason of ['Only this Siege Tank placement is legal; none of the other reserve units can legally deploy from this entry.',
  'The referee confirmed that the enemy Raptor can already charge our Stalker after this deployment, while the alternative completely prevents that charge.'])
  assert.throws(()=>reviewChoice(reason),e=>e.reserveRepairField==='choiceReason');
for (const reason of ['I prefer this deployment. Another unit is also legal.',
  'This is not the only legal placement.', 'Only this unit can legally deploy at the proposed exact coordinates.',
  'If an opposing Raptor deploys later, it might charge a unit on this lane.',
  'The referee has not confirmed the enemy can charge our unit.'])
  reviewChoice(reason);
reviewChoice('This is the only legal deployment.',{...openingBoard,deploymentComparison:reserveInput.deploymentComparison});
assert.throws(()=>reserveCheck(modelComparison,openingBoard,chosenDeploy,{publicPlanSummary:{visibleFacts:['Only this Siege Tank placement is legal.']}}),{code:'PLANNER_DEPLOYMENT_PUBLIC_FACT_CONTRADICTED'});
reserveCheck(modelComparison,openingBoard,chosenDeploy,{publicPlanSummary:{visibleFacts:['More than one legal deployment is available.']}});
const crossRow={...modelComparison,otherPlacements:[{ref:'other-unit',evaluation:'The reserve is the only legal deployment.'}]};
assert.throws(()=>reserveCheck(crossRow,openingBoard,chosenDeploy),e=>e.reserveRepairField==='otherPlacements');
reviewChoice('The enemy can now charge our unit.',{...openingBoard,spatialObservation:{...openingBoard.spatialObservation,stateHash:'different-board'}});
reviewChoice('The enemy can now charge our unit.',{...openingBoard,spatialObservation:{...openingBoard.spatialObservation,units:[{unitId:'enemy',sideRelation:'opponent'}]}});
assert.equal(reserveWindowFacts(reserveInput).nextOrdinaryRound,2);
assert.equal(reservePlanItem(reserveCheck(modelComparison),'pass').intendedUnitId,'reserve-a');
for (const advantage of ['Deploying this unit in round 2 provides no benefit over deploying it now.','Waiting has no incremental advantage over the same deployment now.','等待反而更差。','留兵没有额外收益。']) {
  assert.throws(()=>reserveCheck({...modelComparison,laterUse:{...laterUse,advantage}}),e=>e.reserveRepairField==='passJustification');
}
for (const onTriggerPreference of ['equivalent','unknown','already_deployed'])
  assert.throws(()=>reserveCheck({...modelComparison,laterUse:{...laterUse,onTriggerPreference}}),e=>e.reserveRepairField==='passJustification');
assert.throws(()=>reserveCheck({...modelComparison,laterUse:{...laterUse,alreadyDeployedOutcome:laterUse.advantage}}));
reserveCheck({...modelComparison,choiceReason:'Pass because deploying at the upper entry has no advantage against the screen. The reserve can enter the other lane on the trigger.'});
reserveCheck({...modelComparison,waitInstead:'Waiting has no benefit this phase. If the screen commits, the held reserve can use the other flank.'});
reserveCheck({...modelComparison,laterUse:{...laterUse,advantage:'No immediate benefit. When their screen commits, enter outside its volley.'}});
assert.throws(()=>reserveCheck({...modelComparison,choiceReason:'Spending this activation on a reserve deployment would forfeit all remaining movement-phase actions on this side.'}),e=>e.reserveRepairField==='choiceReason');
reserveCheck({...modelComparison,choiceReason:'A reserve deployment would not forfeit all remaining movement-phase actions. Waiting here lets the reserve avoid the screen volley.'});
assert.throws(()=>reserveCheck({...modelComparison,choiceReason:'The current legal menu only exposes first-actor selection as the finite decision.'}),{code:'PLANNER_RESERVE_SELECTED_ACTION_MISMATCH'});
assert.throws(()=>reserveCheck({...modelComparison,waitInstead:'Passing forfeits current movement, which is strictly worse than taking any legal reserve entry now.'}),e=>e.reserveRepairField==='waitInstead');
reserveCheck({...modelComparison,waitInstead:'Passing loses immediate presence. If the enemy commits, the reserve can avoid the screen volley.'});
const sameLane={...laterUse,trigger:'If round 2 opens with the same lane pressure',advantage:'Holding preserves the option to react to the opponent’s first movement choices when the contest is clearer.'};
assert.throws(()=>reserveCheck({...modelComparison,laterUse:sameLane}),e=>e.reserveRepairField==='passJustification');
reserveCheck({...modelComparison,laterUse:{...sameLane,trigger:'The lane remains open when our transport arrives.',advantage:'Embark in the transport from the entry to reach the flank. A clearer route alone would not change this.'}});
const canonicalItem=reservePlanItem(reserveCheck(modelComparison),'pass');
const otherItem={...canonicalItem,planItemId:'a-different-target',targetOrRoute:'objective-10'};
const alias={...canonicalItem,planItemId:'my-deploy',enablingCandidateId:deploy.domainId,earliestTiming:'Round 2 movement phase if still legal',targetOrRoute:'objective toward the open flank'};
for (const status of ['committed','needs_information'])
  assert.deepEqual(uniqueReservePlans([{...alias,status},canonicalItem]),[canonicalItem]);
const distinctTarget=reservePlanItem({...reserveCheck(modelComparison),laterUse:{...laterUse,unitId:'reserve-a',targetId:'another-entry'}},'pass');
assert.notEqual(distinctTarget.planItemId,canonicalItem.planItemId);
const otherRound={...alias,earliestTiming:'Round 3 movement'};
const otherUnit={...alias,intendedUnitId:'another-unit'};
assert.deepEqual(uniqueReservePlans([alias,canonicalItem,otherItem,otherRound,otherUnit]),[canonicalItem,otherItem,otherRound,otherUnit]);
for (const later of [{...laterUse,windowRound:1},{...laterUse,currentPlacementRef:'other-seat-row'},{...laterUse,targetId:'unknown'},{...laterUse,trigger:''}])
  assert.throws(()=>reserveCheck({...modelComparison,laterUse:later}),{code:'PLANNER_RESERVE_WINDOW_COMPARISON_INVALID'});
assert.throws(()=>reserveCheck({...modelComparison,laterUse:null,immediatePassBenefit:{basis:'current_incoming_weapon_band',payoff:'Avoid fire'}}));
assert.throws(()=>reserveCheck({...modelComparison,nowRef:'stale'}));
assert.throws(()=>reserveCheck({...modelComparison,immediatePassBenefit:{basis:'last_ordinary_window',payoff:'not true in round one'}}));
const lastWindow={...reserveInput,roomProjection:{...reserveInput.roomProjection,state:{round:5,phase:'movement',officialMissionSupplyProfile:{gameLengthRounds:5}}}};
assert.equal(reserveWindowFacts(lastWindow).nextOrdinaryRound,null);
assert.throws(()=>reserveCheck(modelComparison,lastWindow));
reserveCheck({...modelComparison,laterUse:null,immediatePassBenefit:{basis:'last_ordinary_window',sourceId:'objective',deploymentRisk:'Putting this reserve near the objective opens an enemy exchange before the game ends.',payoff:'Keep the reserve out of the potential exchange at the unscored objective.'}},lastWindow);
reserveCheck({...modelComparison,laterUse:null},reserveInput,{action:deploy},{measuredDeploymentRef:'upper'});
assert.throws(()=>reserveCheck(modelComparison,reserveInput,{action:deploy},{measuredDeploymentRef:'right'}));
const firstWindow={...reserveInput,roomProjection:{...reserveInput.roomProjection,state:{...reserveInput.roomProjection.state,
  firstPlayerSideKey:'player1',firstPassSideByPhase:{},players:{player2:{passedPhases:{}}}}},
  spatialObservation:{units:[{unitId:'screen',sideRelation:'own'}]}};
const timingUse={actor:'screen',targetId:'objective',order:'own_side_first',nextAssaultAction:'Move the screen to block the approach before the opponent can occupy it.',condition:'The approach stays open until assault.'};
const immediate={basis:'current_first_pass_opportunity',payoff:'Keep the screen first in assault so it can block the route.',timingUse};
const immediateCheck=(benefit,ctx=firstWindow)=>reserveCheck({...modelComparison,laterUse:null,immediatePassBenefit:benefit},ctx);
immediateCheck(immediate);
const immediateOnly=reserveCheck({...modelComparison,laterUse:{...laterUse,onTriggerPreference:'equivalent'},immediatePassBenefit:immediate},firstWindow);
assert.equal(immediateOnly.laterUse,null);
immediateCheck({...immediate,payoff:'Deploying has no tactical benefit here. The screen acting first closes the route.'});
for(const payoff of ['Taking this first pass provides no tactical or timing benefit over deploying the Roach now.','现在先过没有任何战术收益。'])
  assert.throws(()=>immediateCheck({...immediate,payoff}),{code:'PLANNER_RESERVE_WINDOW_COMPARISON_INVALID'});
assert.throws(()=>immediateCheck({...immediate,timingUse:{...timingUse,nextAssaultAction:'Re-evaluate whether a reserve deployment or future movement should be used.'}}));
assert.throws(()=>immediateCheck({basis:immediate.basis,payoff:'Preserve tempo if that matters.'}));
assert.throws(()=>immediateCheck({...immediate,timingUse:{...timingUse,actor:'unused-reserve'}}));
assert.throws(()=>immediateCheck(immediate,{...firstWindow,roomProjection:{...firstWindow.roomProjection,state:{...firstWindow.roomProjection.state,firstPassSideByPhase:{movement:'player2'}}}}));
const incoming={...reserveInput,deploymentComparison:{...reserveInput.deploymentComparison,rows:reserveInput.deploymentComparison.rows.map((r,i)=>i===0?{...r,weapons:{exposedStationary:[['enemy',['gun']]]}}:r)}};
const shelter={basis:'current_incoming_weapon_band',sourceId:'enemy',deploymentRisk:'This entry lies in the stationary gun band.',payoff:'Deny the measured shot at the reserve.'};
immediateCheck(shelter,incoming);
assert.throws(()=>immediateCheck({...shelter,sourceId:'unmeasured'},incoming));
assert.throws(()=>reserveCheck({...modelComparison,choiceReason:'Passing preserves the entire movement-phase action set for potential later sequencing.'}));
reserveCheck({...modelComparison,choiceReason:'Passing does not preserve the movement-phase action set. Use the reserve at the next window on the stated trigger.'});
const markerRow={target:'mission-marker-4',unitGap:8082};
const markerSurvey={baseline:{'mission-marker-4':{gap:4651}}};
assert.match(measuredDeploymentDistanceConflict(markerSurvey,markerRow,'Deploy the Adept with an exact anchor at mission-marker-4.'),/8.082/);
assert.equal(measuredDeploymentDistanceConflict(markerSurvey,markerRow,'The Adept cannot reach mission-marker-4 and lands 8.082 inches away.'),null);
assert.equal(measuredDeploymentDistanceConflict(markerSurvey,markerRow,'There is already a friendly anchor at mission-marker-4.'),null);
assert.equal(measuredDeploymentDistanceConflict(markerSurvey,markerRow,'The anchor at mission-marker-3 is an alternative.'),null);
const emptyMarker={baseline:{'mission-marker-1':{empty:true}}}, roachRow={target:'mission-marker-1',unitGap:8313};
assert.match(measuredDeploymentDistanceConflict(emptyMarker,roachRow,'This improves the lane to mission-marker-1 by 8313 milli-inches.'),/no numeric baseline/);
assert.equal(measuredDeploymentDistanceConflict(emptyMarker,roachRow,'This establishes first presence, 8.313 inches away.'),null);
const retainedRaw={actionSelection:{kind:'domain',ref:'unit-a'},reserveComparison:modelComparison,plan:{currentGoal:'Screen this entry.'}};
const local={key:'receipt-a',raw:retainedRaw,field:'actionSelection',measuredRef:'upper'};
const edit={reserveEditKey:local.key,field:local.field,value:{kind:'measured',ref:'upper'},reason:'The reserve still screens this entry.'};
assert.deepEqual(applyReserveFieldEdit(edit,local),{...retainedRaw,actionSelection:edit.value});
assert.deepEqual(retainedRaw.actionSelection,{kind:'domain',ref:'unit-a'});
assert.throws(()=>applyReserveFieldEdit({...edit,value:{kind:'measured',ref:'right'}},local));
assert.throws(()=>applyReserveFieldEdit({...edit,reserveEditKey:'old'},local));
const combined={...local,field:'reserveFields',fields:['deployNow','otherPlacements']};
assert.throws(()=>applyReserveFieldEdit({...edit,field:'reserveFields',value:{deployNow:'Move closer',otherPlacements:[],choiceReason:'replace strategy'}},combined));
const lifecycle={currentPhase:'movement',acknowledgesForfeitedCurrentActions:true,forfeitedCurrentActionTypes:['deploy'],plannedFollowUpActions:[]};
validateLifecycleAssessment(lifecycle,reserveInput,'pass');
const missed={...lifecycle,forfeitedCurrentActionTypes:[]};
assert.throws(()=>validateLifecycleAssessment(missed,reserveInput,'pass'),e=>e.reserveRepairField==='forfeitedCurrentActionTypes');
const missingSource={key:'s',field:'forfeitedCurrentActionTypes',raw:{actionSelection:{kind:'finite',ref:'pass'},plan:{currentGoal:'Hold the entry'},reserveComparison:modelComparison,lifecycleAssessment:missed}};
const submitted={reserveEditKey:'s',field:missingSource.field,value:['deploy'],reason:'I give up deployment if I wait.'};
const corrected=applyReserveFieldEdit(submitted,missingSource);
assert.deepEqual(corrected,{...missingSource.raw,lifecycleAssessment:lifecycle});
assert.deepEqual(missingSource.raw.lifecycleAssessment,missed);
assert.throws(()=>validateLifecycleAssessment({...lifecycle,forfeitedCurrentActionTypes:['deploy','invented']},reserveInput,'pass'));
assert.throws(()=>applyReserveFieldEdit({...submitted,plan:{}},missingSource));
for(const actionType of ['pass','deploy']) assert.throws(()=>validateLifecycleAssessment({...lifecycle,plannedFollowUpActions:[{phase:'movement',actionType,evidence:'Later in this movement phase'}]},reserveInput,'pass'),{code:'DECISION_MOVEMENT_WINDOW_CLOSED'});
const afterFirstPass={...reserveInput,roomProjection:{...reserveInput.roomProjection,state:{round:1,phase:'movement',firstPassSideByPhase:{movement:'player2'}}}};
assert.throws(()=>reserveCheck({...modelComparison,choiceReason:'Pass is better because the correction specifically requires acknowledging forfeiture.'}));
assert.throws(()=>reserveCheck({...modelComparison,choiceReason:'The comparison is against a current first-pass opportunity, not an immediate payoff from a future deployment.'},afterFirstPass));
reserveCheck({...modelComparison,choiceReason:'We no longer have a current first-pass opportunity. Compare the reserve against the exposed lane.'},afterFirstPass);
reserveCheck({...modelComparison,choiceReason:'If we had a current first-pass opportunity, the tradeoff could differ.'},afterFirstPass);
const retained = [];
const planRuntime = createStarcraftTmgTurnPlanRuntimeV1({decisionContinuity:{record: async event => {
  retained.push(event); return {ok:true};
}}});
const turnInput={...reserveInput,scope:{gameId:'starcraft-tmg',roomId:room.roomId,seatKey,matchBindingHash:'match-a'},
  legalSpace:scopedRoom,spatialActionSpace:{...reserveInput.spatialActionSpace,authority:scopedRoom,actionSpaceHash:'actions',
    finiteActions:[{candidateId:'pass',action:{actionType:'pass',sideKey:seatKey,phase:'movement'}}]}};
const opened=await planRuntime.dispatch({...turnInput,command:'open_plan',plan:{objective:'Contest the centre'}});
const verified=reserveCheck(modelComparison);
const amendment={schemaVersion:'starcraft_tmg_bounded_future_action_plan_amendment_v1',candidateId:'pass',modelVerdict:'continue',
  basePlanHash:opened.plan.planHash,authority:scopedRoom,strategicPlanReplacementAllowed:false,reserveComparison:verified,
  futureActionPlans:[reservePlanItem(verified,'pass')]};
const reflection={...turnInput,command:'reflect_plan',assessment:{verdict:'continue',health:'sound',currentGoal:'Observe the screen',
  nextDecisionFocus:'Check the next deployment menu',continuitySummary:'The delayed flank still supports the objective'}};
await assert.rejects(planRuntime.dispatch({...reflection,futureActionPlanAmendment:{...amendment,authority:{...scopedRoom,stateRevision:1}}}));
const result=await planRuntime.dispatch({...reflection,futureActionPlanAmendment:amendment});
assert.deepEqual(result.plan.futureActionPlans,amendment.futureActionPlans);
assert.deepEqual(retained.at(-1).turnPlan.futureActionPlans,result.plan.futureActionPlans);
const coverage = projectDeploymentSurveyForPlanning(survey);
assert.deepEqual(coverage.rows.slice(0,2).map(r=>r.teamGapReduction),[3000,0]);
assert.deepEqual(coverage.sampledCoverage,{exactPlacements:2,placementsWithOpponentMeasurements:2,outgoingAfterMoveBandRefs:['upper'],scope:coverage.sampledCoverage.scope});
assert.equal(projectDeploymentSurveyForPlanning({...survey,baseline:{}}).rows[0].teamGapAfter,null);
assert.equal(projectDeploymentSurveyForPlanning({...survey,baseline:{objective:{empty:true}}}).rows[0].teamGapAfter,6000);
const emptyFirst=projectDeploymentSurveyForPlanning({...survey,baseline:{objective:{empty:true}},rows:[{...survey.rows[0],improvedArmyGaps:{objective:6000}}]}).rows[0];
assert.deepEqual([emptyFirst.teamGapBefore,emptyFirst.teamGapAfter,emptyFirst.teamGapReduction],[null,6000,null]);
assert.deepEqual(emptyFirst.nearestTeamGapAfterByObjective,{objective:6000});
assert.equal(Object.hasOwn(emptyFirst,'improvedArmyGaps'),false);
assert.equal(Object.hasOwn(survey.rows[0],'teamGapAfter'),false);

const witness={queryKind:'space.solve_formation',status:'exact',queryReceiptHash:'123456789abc'.repeat(5)+'0000',
  authority:{...room,...legalSpace,seatKey},result:{domainId:deploy.domainId,formationOptions:[{formationOptionId:'opt-a'}]}};
const check=(state,receipts,evaluation='')=>validateOpeningPassComparisonV1(state,pass,[{candidateId:deploy.domainId,evaluation}],receipts);
const missing={code:'PLANNER_OPENING_DEPLOYMENT_UNEXAMINED'};
assert.throws(()=>check(input,[]),missing);
const ref=inspectOpeningDeploymentComparisonV1(input,[witness]).evidence[0].evidenceRef;
assert.throws(()=>check(input,[witness],'Both considered'),{code:'PLANNER_OPENING_PASS_COMPARISON_UNBOUND'});
check(input,[witness],'Waiting conceals this flank but gives up the approach. '+ref);
for(const change of [{stateRevision:1},{stateHash:'stale'},{roomId:'b'},{seatKey:'player2'},{legalSpaceHash:'other'}])
  assert.throws(()=>check(input,[{...witness,authority:{...witness.authority,...change}}],ref),missing);
const miss={queryReceiptHash:witness.queryReceiptHash,candidateId:deploy.domainId,queryKind:witness.queryKind,
  reason:'RULES_QUERY_NO_LEGAL_FORMATION_OPTION',status:'unknown',solverVersion:'test',currentSolverVersion:'test'};
check({...input,hostPlacementSearchResults:[miss]},[],'The sampled pack failed; other positions remain unknown. '+ref);
assert.throws(()=>check({...input,hostPlacementSearchResults:[{...miss,reason:'TOOL_ERROR'}]},[],ref),missing);
for(const outside of [{spatialActionSpace:{finiteActions,parameterDomains:[]}},
  {roomProjection:{...input.roomProjection,state:{round:1,phase:'combat'}}}]) check({...input,...outside},[]);
const move={domainId:'unit-move',actionType:'move',pieceId:'own-unit'};
const later={...input,roomProjection:{...input.roomProjection,state:{round:3,phase:'movement'}},
  spatialActionSpace:{finiteActions,parameterDomains:[deploy,move]}};
assert.throws(()=>check(later,[]),{code:'PLANNER_MOVEMENT_PASS_OPTION_UNEXAMINED'});
assert.throws(()=>check(later,[{...witness,queryKind:'ability.timing'}]),{code:'PLANNER_MOVEMENT_PASS_OPTION_UNEXAMINED'});
check(later,[witness],'Give up this reserve entry to keep the opponent committed. '+ref);
const moveWitness={...witness,result:{...witness.result,domainId:move.domainId}};
validateOpeningPassComparisonV1(later,pass,[{candidateId:move.domainId,evaluation:'Waiting preserves cover at the cost of this approach. '+ref}],[moveWitness]);
assert.throws(()=>check(later,[moveWitness],'This refers to another candidate. '+ref),{code:'PLANNER_MOVEMENT_PASS_COMPARISON_UNBOUND'});
validateOpeningPassComparisonV1(later,{action:move},[],[]);
validateOpeningPassComparisonV1({...later,spatialActionSpace:{finiteActions,parameterDomains:[]}},pass,[],[]);
const alreadyFielded={...input,spatialObservation:{units:[{sideRelation:'own'}]}};
assert.throws(()=>check(alreadyFielded,[]),missing);
check(alreadyFielded,[witness],'Keep this reserve available for round two. '+ref);
validateOpeningPassComparisonV1(alreadyFielded,{action:{actionType:'pass_reaction_family_window'}},[],[]);
validateOpeningPassComparisonV1(input,{action:deploy},[],[]);

for(const [directory,decisions] of [
  [process.argv[2],[['player1',2],['player2',3]]],
  [process.argv[3],[['player1',15],['player2',18]]],
]){
  if(!directory) continue;
  for(const [seat,rev] of decisions){
    const folder=path.join(directory,seat);
    const db=new DatabaseSync(path.join(folder,'live-decisions.sqlite'),{readOnly:true});
    const saved=JSON.parse(db.prepare('SELECT record_json FROM sc_live_decision_records LIMIT 1').get().record_json);
    db.close();
    const record=saved.encoding==='gzip-base64'?JSON.parse(gunzipSync(Buffer.from(saved.payload,'base64'))):saved;
    const choice=Object.values(record.decisions).find(c=>c.authority.stateRevision===rev);
    const promptHash=choice.attempts[choice.plannerResultAttemptKey].promptArtifactHash;
    const prompt=JSON.parse(await readFile(path.join(folder,promptHash+'.prompt.json')));
    const node=id=>prompt.nodes.find(n=>n.nodeId===id).content;
    const data={roomProjection:node('player-room-projection'),spatialObservation:node('current-spatial-observation'),
      spatialActionSpace:{finiteActions:choice.actionIndex.filter(a=>a.kind==='finite').map(a=>({candidateId:a.id,action:a.action})),
        parameterDomains:choice.actionIndex.filter(a=>a.kind==='parameterized').map(a=>a.action)}};
    const selected=choice.actionIndex.find(a=>a.id===choice.plannerResult.recommendedCandidateId);
    assert.equal(selected.action.actionType,'pass');
    assert.throws(()=>validateOpeningPassComparisonV1(data,selected,choice.plannerResult.candidateComparisons,choice.queryReceipts),missing);
    console.log(seat+' r'+(rev+1)+' archived Pass now rejected');
  }
}

const mission={status:'frozen',mapTopologyHash:'t',missionRecordKey:'m',deploymentRecordKey:'d'};
const release={manifestHash:'release',datasetHash:'data',snapshotHash:'snapshot'};
const pair={journey:{async readAcceptedAuthoredSeat(id,{seatKey}){
  return {setup:{factionRecordKey:seatKey,opponentFactionRecordKey:seatKey==='player1'?'player2':'player1',
    engagementScale:'standard',mineralBudget:2000,missionBinding:mission},accepted:{workflowId:id,draftRevision:1,
    plan:{planHash:id,provenance:{normalizedDatasetHash:'data',sourceSnapshotHash:'snapshot',missionBinding:mission}},
    sessionReceipt:{workflowScope:{releaseManifest:'release'},candidateInputHash:id,receiptHash:id}}};
}},workflowIds:{player1:'w1',player2:'w2'},revisions:{player1:1,player2:1},release,mapConfiguration:{seedId:'map'}};
const original=await prepareDualAuthoredMatch(pair);
const rematch=await prepareDualAuthoredMatch({...pair,matchInstanceId:'retry-1'});
assert.equal(Object.hasOwn(original.identity,'matchInstanceId'),false);
assert.notEqual(original.launchKey,rematch.launchKey);
assert.equal(rematch.launchKey,(await prepareDualAuthoredMatch({...pair,matchInstanceId:'retry-1'})).launchKey);
assert.deepEqual(original.identity.seats,rematch.identity.seats);
await assert.rejects(prepareDualAuthoredMatch({...pair,matchInstanceId:'../bad'}),{code:'DUAL_AUTHORED_MATCH_INSTANCE_INVALID'});
console.log('opening comparison, bounded miss, legal Pass, authority binding and rematch identity passed');
