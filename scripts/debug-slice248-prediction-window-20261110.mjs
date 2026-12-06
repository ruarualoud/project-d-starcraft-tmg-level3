import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';
import { createStarcraftTmgTurnPlanRuntimeV1 } from '../packages/online-agent-session/turn-plan-runtime-v1.mjs';
import { createStarcraftTmgMatchDecisionContinuityV1 } from '../packages/online-agent-session/match-decision-continuity-v1.mjs';
import { createSqliteStarcraftTmgMatchDecisionJournalV1 } from '../packages/online-agent-session/sqlite-match-decision-journal-v1.mjs';
import { hashStarcraftTmgContract as hash } from '../packages/authoritative-engine/transition-v1.mjs';
import {evaluateOpponentPredictionWindowV1} from '../packages/online-agent-session/opponent-prediction-window-v1.mjs';

const out = path.resolve(process.argv[2]); fs.mkdirSync(out, {recursive:true});
const source = 'build/ticket-23-slice-248-standard-2000-aa-live-v1/repair-20261109-r1-known-enemy-a1';
const db = new DatabaseSync(source+'/seats/player1/match-memory.sqlite',{readOnly:true});
const records=db.prepare('select record_json from sc_match_decision_journal order by sequence').all().map(r=>JSON.parse(r.record_json));db.close();
const original=records.find(r=>r.kind==='action_intent'&&r.payload.authority?.stateRevision===284);
assert(original,'saved r284 intent');
const plan=records.filter(r=>['turn_plan','plan_revision'].includes(r.kind)&&r.sequence<original.sequence).at(-1);
assert(plan,'saved plan before intent');
const scope={gameId:'starcraft-tmg',roomId:original.payload.authority.roomId,
  matchBindingHash:original.payload.authority.matchBindingHash,seatKey:original.payload.authority.seatKey};
const report={source,checks:[],modelCalls:0,originalRoomWrites:0};
const save=()=>fs.writeFileSync(out+'/result.json',JSON.stringify(report,null,2));
function inputs(rev){const step=JSON.parse(zlib.gunzipSync(fs.readFileSync(`${source}/training/steps/${String(rev).padStart(6,'0')}.json.gz`)));const a=step.actorInput;assert.equal(a.stateRevision,rev);return {scope,roomProjection:{room:{roomId:a.roomId,stateRevision:rev,stateHash:a.stateHash},matchBinding:{bindingHash:a.matchBindingHash},state:a.viewerState},legalSpace:a.legalSpace,spatialActionSpace:{authority:{stateRevision:rev,stateHash:a.stateHash,legalSpaceHash:a.legalSpaceHash},actionSpaceHash:hash({rev,source}),finiteActions:[],parameterDomains:[]}};}
let journal,continuity,runtime;
function open(){journal=createSqliteStarcraftTmgMatchDecisionJournalV1({filename:out+'/memory.sqlite'});continuity=createStarcraftTmgMatchDecisionContinuityV1({journal});runtime=createStarcraftTmgTurnPlanRuntimeV1({decisionContinuity:continuity});}
try{
  open();
  await continuity.record({...inputs(284),turnPlan:plan.payload,event:{kind:'action_intent',payload:original.payload}});
  if(process.argv.includes('--legacy-miss')){
    const old=records.find(r=>r.kind==='prediction_calibration'&&r.payload.intentId===original.payload.intentId&&r.payload.prediction.likelyActorUnitId==='player2-hydralisk');assert(old);
    await continuity.record({...inputs(287),event:{kind:'prediction_calibration',payload:old.payload}});
    journal.close();open();
    const hit=await runtime.dispatch({...inputs(309),command:'observe_state'});
    const corrected=hit.result.predictionCalibrations.find(x=>x.responseId===old.payload.responseId);
    assert.equal(corrected.classification,'hit');assert(corrected.supersedesCalibrationHashes.includes(old.payload.calibrationHash));
    const memory=await continuity.observe({...inputs(309)});
    assert(!memory.matchMemory.workingMemory.opponentModel.predictionCalibrations.some(x=>x.payload.calibrationHash===old.payload.calibrationHash));
    report.checks.push('historical_miss_preserved_superseded_and_excluded_from_current_memory');
    const intent={authority:{round:1,phase:'movement',publicLogCursor:0}};
    const action=(type,phase='movement',sideKey='player2')=>({round:1,phase,action:{actionType:type,sideKey}});
    const evaluate=(prediction,publicLog,authority)=>evaluateOpponentPredictionWindowV1({prediction,intent,publicLog,authority,seatKey:'player1'});
    assert.equal(evaluate({actionClass:'ranged_attack',horizon:{kind:'current_phase'}},[action('move'),action('ranged_attack','assault')],{round:1,phase:'assault'}).classification,'miss');
    assert.equal(evaluate({actionClass:'ranged_attack',horizon:{kind:'bounded_public_transitions',count:1}},[action('finish_activation','movement','player1'),action('ranged_attack')],{round:1,phase:'movement'}).classification,'expired');
    assert.equal(evaluate({actionClass:'ranged_attack',horizon:{kind:'next_opponent_action'}},[action('move')],{round:1,phase:'movement'}).classification,'miss');
    report.checks.push('phase_expiry_excludes_later_phase_hit','bounded_window_excludes_later_actions','wildcard_actor_is_not_partial_evidence');report.status='passed';journal.close();save();console.log(JSON.stringify(report));process.exit(0);
  }
  const first=await runtime.dispatch({...inputs(287),command:'observe_state'});
  report.first=first.result.predictionCalibrations;save();
  assert.equal(first.result.predictionCalibrations.length,0,'current-round prediction must stay pending after opponent Movement');report.checks.push('pending_after_movement');
  journal.close();open();
  const hit=await runtime.dispatch({...inputs(309),command:'observe_state'});
  const hydra=hit.result.predictionCalibrations.find(x=>x.prediction.likelyActorUnitId==='player2-hydralisk');
  assert.equal(hydra?.classification,'hit','actual Hydralisk attack must fulfill the earlier same-round forecast');report.hit=hydra;report.checks.push('cold_pending_to_actual_hit');
  journal.close();open();
  const repeat=await runtime.dispatch({...inputs(309),command:'observe_state'});
  assert.equal(repeat.result.predictionCalibrations.length,0,'cold replay must not append duplicate calibration');report.checks.push('cold_idempotence');
  const memory=await continuity.observe({...inputs(309)});
  assert(memory.matchMemory.workingMemory.opponentModel.predictionCalibrations.some(x=>x.payload.classification==='hit'&&x.payload.prediction.likelyActorUnitId==='player2-hydralisk'));
  report.checks.push('planner_working_memory_contains_actual_hit');report.status='passed';
}catch(e){report.status='failed';report.error=e.message;process.exitCode=1;}finally{journal?.close();save();console.log(JSON.stringify(report));}
