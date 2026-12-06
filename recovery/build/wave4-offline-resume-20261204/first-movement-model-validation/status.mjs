import fs from 'node:fs';import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';import {decodeStarcraftTmgLiveDecisionRecordV1 as decode} from '../code/packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
const root=process.argv[2]||'phase-a',dbPath=path.join(root,'room.sqlite');
if(fs.existsSync(dbPath)){
 const db=new DatabaseSync(dbPath,{readOnly:true});for(const {payload_json} of db.prepare("select payload_json from sc_public_journal where json_extract(payload_json,'$.type')='accepted_transition'").all()){
  const r=JSON.parse(payload_json).payload;console.log('signed',r.postStateRevision,r.action?.actionType,r.action?.pieceId,r.postStateHash.slice(0,12));}
 db.close();
}
for(const s of ['player1','player2']){
 const p=path.join(root,s,'live-decisions.sqlite');if(!fs.existsSync(p))continue;const db=new DatabaseSync(p,{readOnly:true});const row=db.prepare('select record_json from sc_live_decision_records').get();
 if(row)for(const c of Object.values(decode(row.record_json).decisions)){
 const last=c.attempts?.[c.attemptKeys.at(-1)], tool=last?.safeOutput?.providerTurn?.toolCalls?.[0];
 console.log(s,c.authority.stateRevision,c.status,'attempt count',c.attemptKeys.length,'corrections',c.semanticCorrectionFeedbackHistory?.map(h=>String(h.correction).slice(0,195)),'last',last?.status,tool?.name,c.completedDecision?.selectedReason?.slice(0,380),last?.failure?.code||last?.failure?.reason);
 if(c.status==='completed'){const reserve=c.plannerResult?.reserveComparison;console.log('plan',JSON.stringify(reserve||c.plannerResult?.publicPlanSummary||{}).slice(0,1200));}
 }db.close();
}
