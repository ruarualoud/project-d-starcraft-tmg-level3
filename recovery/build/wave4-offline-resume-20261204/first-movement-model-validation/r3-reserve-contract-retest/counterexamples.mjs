import assert from 'node:assert/strict';import fs from 'node:fs';
const evidence=process.argv[2]||'.';fs.mkdirSync(evidence,{recursive:true});
import {read,write,m,c,base,pause,dbFor,last,loadFrame} from './fixture.mjs';
import {projectStarcraftTmgSubmittedPlanningV1 as project,labNormalize,labInput,reserveFieldRepairSource as sourceFor} from '../../code/packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {applyReserveFieldEdit,uniqueReservePlans} from '../../code/packages/online-agent-session/reserve-window-comparison-v1.mjs';
import {createStarcraftTmgTurnPlanRuntimeV1 as runtime} from '../../code/packages/online-agent-session/turn-plan-runtime-v1.mjs';
import {projectStarcraftTmgTurnPlanReflectionInputV1 as reflect} from '../../code/packages/online-agent-session/hosted-bot-seat-runtime-v1.mjs';
import {createSqliteStarcraftTmgMatchDecisionJournalV1 as journal} from '../../code/packages/online-agent-session/sqlite-match-decision-journal-v1.mjs';
import {createStarcraftTmgMatchDecisionContinuityV1 as continuity} from '../../code/packages/online-agent-session/match-decision-continuity-v1.mjs';
const {input,qr}=loadFrame(last), archived=last.safeOutput.providerTurn.toolCalls[0].arguments;
const clone=structuredClone;
const check=(raw,inp=input)=>labNormalize(project(raw,inp,{terminal:true}),inp,qr);
const good=clone(archived);Object.assign(good.reserveComparison.laterUse,{
 trigger:'An opposing unit commits at marker 1, closing the upper route while the other reserve entry can still reach its exposed flank.',
 alreadyDeployedOutcome:'From its measured red-entry-1 position the Roach would already be committed to that lane and could not switch reserve entries on that trigger.',
 advantage:'The held Roach can choose the opposite legal entry behind the committed unit to threaten its exposed flank on the next own movement.',
 onTriggerPreference:'held_reserve'});
const results={};
for(const [key,change] of Object.entries({historic:raw=>{},explicitNoGain:raw=>{raw.reserveComparison.laterUse.advantage='Deploying this Roach in round 2 provides no benefit over deploying it now. Waiting is strictly worse because it forfeits current board presence.';},equivalent:raw=>{raw.reserveComparison.laterUse.onTriggerPreference='equivalent'},sameBoth:raw=>{raw.reserveComparison.laterUse.alreadyDeployedOutcome=raw.reserveComparison.laterUse.advantage;},noPlan:raw=>{raw.reserveComparison.laterUse=null}})){
 const raw=clone(key==='historic'?archived:good);change(raw);assert.throws(()=>check(raw),e=>{results[key]=e.code;return e.reserveRepairField==='passJustification'});
}
if (fs.existsSync('turn-3.response.json')) {
 const tool=i=>read('turn-'+i+'.response.json').output.providerTurn.toolCalls[0];
 const attempted=clone(tool(1).arguments);
 const later=tool(2).arguments.value.laterUse;
 Object.assign(attempted.reserveComparison,tool(2).arguments.value);
 attempted.lifecycleAssessment.forfeitedCurrentActionTypes=tool(3).arguments.value;
 attempted.lifecycleAssessment.acknowledgesForfeitedCurrentActions=true;
 assert.throws(()=>check(attempted),e=>{results.actualAfterLocalEdit=e.code;return e.reserveRepairField==='passJustification';});
 attempted.reserveComparison.laterUse=good.reserveComparison.laterUse;
 assert.throws(()=>check(attempted),e=>{results.actualReversedReason=e.code;return e.reserveRepairField==='choiceReason';});
 assert.ok(later.trigger);
}
if(fs.existsSync('validation-final/turn-1.response.json')){
 const second=clone(read('validation-final/turn-1.response.json').output.providerTurn.toolCalls[0].arguments);
 assert.throws(()=>check(second),e=>{results.wrongCurrentAction=e.code;return e.code==='PLANNER_RESERVE_SELECTED_ACTION_MISMATCH';});
 second.reserveComparison.choiceReason=good.reserveComparison.choiceReason;second.reserveComparison.laterUse=good.reserveComparison.laterUse;
 assert.throws(()=>check(second),e=>{results.selectedAgainstOwnComparison=e.code;return e.reserveRepairField==='waitInstead';});
}
const positive=check(good);assert.equal(positive.recommendedCandidateId,archived.actionSelection.ref);
const choice={...c,attempts:{},attemptKeys:[],reserveFieldRepair:null,queryReceipts:qr};
for(const flag of [true,false]){
 const raw=clone(good);raw.lifecycleAssessment.forfeitedCurrentActionTypes=['deploy'];raw.lifecycleAssessment.acknowledgesForfeitedCurrentActions=flag;
 let error;try{check(raw)}catch(e){error=e};assert.equal(error?.reserveRepairField,'forfeitedCurrentActionTypes');
 const attempt={...last,safeOutput:clone(last.safeOutput)};attempt.safeOutput.providerTurn.toolCalls[0].arguments=raw;
 choice.attempts[attempt.attemptKey]=attempt;choice.reserveFieldRepair=sourceFor(input,choice,attempt,error);assert.ok(choice.reserveFieldRepair);
 const edit={reserveEditKey:choice.reserveFieldRepair.key,field:'forfeitedCurrentActionTypes',value:['deploy','resolve_relocation_ability'],reason:'I accept forfeiting both current actions in return for this conditional reserve.'};
 const active=labInput(input,choice),materialized=applyReserveFieldEdit(edit,choice.reserveFieldRepair);assert.deepEqual(materialized,good);
 const corrected=check(edit,active);assert.equal(corrected.plannerGoalContract.reserveRepair.mode,'keep');assert.equal(corrected.recommendedCandidateId,positive.recommendedCandidateId);
 assert.throws(()=>check({...edit,value:['deploy']},active));assert.throws(()=>check({...edit,plan:{}},active));assert.throws(()=>check({...edit,reserveEditKey:'stale'},active));
}
const j=journal({filename:evidence+'/positive-journal.sqlite'}),cont=continuity({journal:j}),rt=runtime({decisionContinuity:cont});
await cont.record({...input,turnPlan:c.currentPlan});await rt.hydrate({scope:m.scope});
const liveInput={...input,planState:rt.read({scope:m.scope})};const decision=check(good,liveInput);
const rev=await rt.dispatch({...liveInput,command:'reflect_plan',...reflect({assessment:decision.assessment,plan:decision.plan,planRevision:decision.planRevision,plannerResult:decision})});
const matches=x=>x.futureActionPlans.filter(i=>i.intendedUnitId==='roach'&&i.actionType==='deploy');
assert.equal(matches(rev.plan).length,1);assert.equal(matches(rev.plan)[0].enablingCandidateId,decision.recommendedCandidateId);j.close();
const oldDb=dbFor('','hosted-decisions.sqlite'),oldPlan=JSON.parse(oldDb.prepare("select record_json from sc_match_decision_journal where json_extract(record_json,'$.kind')='plan_revision' and json_extract(record_json,'$.authority.stateRevision')=2 order by sequence desc limit 1").get().record_json);oldDb.close();assert.equal(matches(oldPlan.payload).length,2);
const older=runtime({decisionContinuity:{record:async()=>{throw Error('archive write')},query:async()=>({records:[oldPlan]})}});const historical=await older.hydrate({scope:m.scope});assert.equal(matches(historical.plan).length,1);
const j2=journal({filename:evidence+'/positive-journal.sqlite'}),restart=runtime({decisionContinuity:continuity({journal:j2})}),cold=await restart.hydrate({scope:m.scope});assert.deepEqual(matches(cold.plan),matches(rev.plan));j2.close();
const db=dbFor('','room.sqlite');assert.equal(db.prepare('select state_revision from sc_rooms').get().state_revision,3);db.close();
const report={stateHash:c.authority.stateHash,original:read(base+'/watch/r3-pass-verification.public.json').counterexamples.noAdvantage.accepted,now:results,concretePass:true,forfeitureListOnly:true,originalLiveLedgerItems:2,projectedLegacyItems:1,correctedLedgerItems:matches(rev.plan).length,reopenedLedgerItems:matches(cold.plan).length};
write(evidence+'/offline.public.json',report); console.log(report);
