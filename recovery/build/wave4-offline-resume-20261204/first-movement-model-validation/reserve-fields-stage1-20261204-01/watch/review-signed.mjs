import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import path from 'node:path';
import {decodeStarcraftTmgLiveDecisionRecordV1} from '../../../code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
import {createStarcraftTmgPrivatePayloadCodec} from '../../../code/packages/room-store/room-store-v1.mjs';
const base=path.resolve(import.meta.dirname,'..');
const start=JSON.parse(readFileSync(path.join(base,'opening-r0.public.json')));
const dir=path.join(base,'rooms',start.roomId);
const db=new DatabaseSync(path.join(dir,'room.sqlite'),{readOnly:true});
const rec=JSON.parse(readFileSync(path.join(dir,'host.private.json')));
const codec=createStarcraftTmgPrivatePayloadCodec({key:rec.storeKey,keyId:rec.roomId+'-store'});
const seats={};for(const s of ['player1','player2']){
  const file=path.join(dir,s,'live-decisions.sqlite');if(!existsSync(file))continue;
  const sql=new DatabaseSync(file,{readOnly:true});
  const row=sql.prepare('select record_json from sc_live_decision_records').get();
  if(row)seats[s]=decodeStarcraftTmgLiveDecisionRecordV1(row.record_json);sql.close();
}
const actions=[];let prev=start.stateHash;
for(const {payload_json} of db.prepare("SELECT payload_json FROM sc_public_journal WHERE room_id=? AND json_extract(payload_json,'$.type')='accepted_transition' ORDER BY sequence").all(start.roomId)){
  const t=JSON.parse(payload_json).payload,a=t.action,s=a.sideKey;
  assert.equal(t.preStateHash,prev);prev=t.postStateHash;
  const c=Object.values(seats[s]?.decisions||{}).find(c=>c.authority.stateHash===t.preStateHash);
  const plan=c?.plannerResult,comp=plan?.reserveComparison;
  const row=c?.deploymentComparison?.rows.find(r=>r.evidenceRef===comp?.nowRef);
  actions.push({revision:t.postStateRevision,seat:s,action:a.actionType,unit:a.pieceId||null,
    evaluatedDeployment:row?{unit:row.unit,entry:row.actualEntry,cost:row.cost,target:row.target,gap:row.unitGap}:null,
    purpose:comp?.choiceReason||plan?.publicPlanSummary||null,passValue:a.actionType==='pass'?{immediate:comp?.immediatePassBenefit||null,later:comp?.laterUse||null}:null,
    correctionCount:c?.semanticCorrectionRounds,repair:plan?.plannerGoalContract?.reserveRepair?.mode||null});
}
const cur=db.prepare('select room_revision,aggregate_cipher from sc_rooms where room_id=?').get(start.roomId);
const agg=codec.decode(cur.aggregate_cipher,'room:'+start.roomId+':aggregate');
assert.equal(prev,agg.envelope.stateHash);
const state=agg.envelope.state;
console.log(JSON.stringify({roomId:start.roomId,revision:agg.stateRevision,stateHash:prev,round:state.round,phase:state.phase,scores:state.scores,supply:state.officialRoundSupplyState?.availableSupplyBySide,actions},null,2));db.close();
