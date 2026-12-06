import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {evaluateOpponentPredictionWindowV1,isCurrentOpponentPredictionCalibrationV1} from '../packages/online-agent-session/opponent-prediction-window-v1.mjs';
const out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const base='build/ticket-23-slice-248-standard-2000-aa-live-v1';
const report={readOnly:true,modelCalls:0,rooms:[],scope:'Saved Native logs, action summaries, decision memory; no counterfactual strategy score or claim of exhaustive Rules coverage'};
for(const name of ['repair-20261109-r1-daelaam','repair-20261109-r1-known-enemy-a1','repair-20261109-r1-ds','repair-20261109-r1-daybreak-a1']){
  const dir=base+'/'+name, priv=JSON.parse(fs.readFileSync(dir+'/runner-private.json','utf8'));
  const db=new DatabaseSync(dir+'/room.sqlite',{readOnly:true});const row=db.prepare('select * from sc_rooms').get();db.close();
  const codec=createStarcraftTmgPrivatePayloadCodec({key:priv.storeEncryptionKeyBase64,keyId:JSON.parse(row.aggregate_cipher).keyId,cacheAggregatePayloads:false});
  const aggregate=codec.decode(row.aggregate_cipher,`room:${row.room_id}:aggregate`),state=aggregate.envelope.state;
  const actions=fs.readFileSync(dir+'/actions.ndjson','utf8').trim().split('\n').map(JSON.parse);
  const logs=state.log||[], events=logs.flatMap(l=>(l.events||[]).map(e=>({round:l.round,phase:l.phase,logId:l.id,...e})));
  const entry={name,revision:row.state_revision,round:state.round,phase:state.phase,terminal:!!(state.gameOver||state.terminal),scores:state.scores,
    actionCount:actions.length,calibration:{legacyBroadWindow:0,changedResults:[]},roundEnd:[],formationGoalReviews:[],integrity:[],eventCounts:{}};
  for(const event of events)entry.eventCounts[event.type]=(entry.eventCounts[event.type]||0)+1;
  for(const opened of events.filter(e=>e.type==='battlefield_asset_round_end_opportunities_opened'&&e.opportunityIds.length)){
    const resolved=events.filter(e=>e.round===opened.round&&['shade_round_end_place_resolved','reserve_deployed_via_special_entry','battlefield_asset_round_end_opportunity_declined'].includes(e.type));
    const cleanup=events.find(e=>e.round===opened.round&&e.type==='battlefield_asset_cleanup');
    if(cleanup&&resolved.length<opened.opportunityIds.length)entry.roundEnd.push({round:opened.round,opened:opened.opportunityIds.length,resolved:resolved.length,opportunityIds:opened.opportunityIds,removedTokenIds:cleanup.removedTokenIds});
  }
  for(const sideKey of ['player1','player2']){
    const journal=new DatabaseSync(dir+'/seats/'+sideKey+'/match-memory.sqlite',{readOnly:true});
    const records=journal.prepare('select record_json from sc_match_decision_journal order by sequence').all().map(r=>JSON.parse(r.record_json));journal.close();
    const intents=records.filter(r=>r.kind==='action_intent');
    for(const record of records.filter(r=>r.kind==='prediction_calibration'&&!isCurrentOpponentPredictionCalibrationV1(r.payload))){
      const old=record.payload;entry.calibration.legacyBroadWindow++;
      const intent=intents.find(r=>r.payload.intentId===old.intentId)?.payload;
      if(!intent){entry.integrity.push({code:'AUDIT_INTENT_NOT_FOUND',recordId:record.recordId});continue;}
      const revised=evaluateOpponentPredictionWindowV1({prediction:old.prediction,intent,authority:{round:state.round+(state.gameOver||state.terminal?1:0),phase:state.phase},publicLog:logs,seatKey:sideKey});
      if(revised&&revised.classification!==old.classification)entry.calibration.changedResults.push({sideKey,fromRevision:intent.authority.stateRevision,prediction:old.prediction,old:old.classification,revised:revised.classification,actual:revised.actual});
    }
  }
  for(const a of actions){
    const selection=a.formationSelection;if(!selection)continue;
    const ids=[...new Set((selection.formationObjectives||[]).filter(x=>x.kind==='control_objective').flatMap(x=>x.targetIds||[]))];
    if(!ids.length)continue;
    const facts=ids.map(id=>(selection.relationshipComparison?.relationships||[]).find(r=>r.targetId===id&&r.edgeKind==='objective_relationship')).filter(Boolean);
    if(facts.length&&facts.every(r=>r.markerQualification?.status==='exact'&&r.markerQualification.eligibleToContest===false))entry.formationGoalReviews.push({revision:a.postStateRevision,round:a.round,sideKey:a.sideKey,pieceId:a.pieceId,action:a.actionType,targets:facts.map(r=>({id:r.targetId,distance:r.minimumBaseEdgeDistanceMilliInches,eligible:r.markerQualification.eligibleToContest,reason:r.markerQualification.exclusionReason})),notProofOfBadStrategy:true});
    if(a.replayMatchesCurrent===false)entry.integrity.push({code:'REPLAY_MISMATCH',revision:a.postStateRevision});
  }
  report.rooms.push(entry);fs.writeFileSync(out+'/audit.json',JSON.stringify(report,null,2));
  console.log(JSON.stringify({name,revision:entry.revision,terminal:entry.terminal,calibrationLegacy:entry.calibration.legacyBroadWindow,changed:entry.calibration.changedResults.length,missedWindows:entry.roundEnd.length,goalReviews:entry.formationGoalReviews.length,integrity:entry.integrity.length}));
}
