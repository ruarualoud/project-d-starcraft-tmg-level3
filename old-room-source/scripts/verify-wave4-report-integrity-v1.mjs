import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';import {gunzipSync} from 'node:zlib';
import {createStarcraftTmgPrivatePayloadCodec} from '../packages/room-store/room-store-v1.mjs';
import {classifyRecordedBattleDecisionV1 as classify,auditOrdinaryDeploymentEnemyZonesV1 as audit,assertOrdinaryDeploymentReportEligibleV1 as eligible} from './support/battle-report-integrity-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),base=path.join(root,'build/wave4-hosted-agent/stukov-taldarim-dual-authored');
const roomId='authored-2e06ce5dea965b596e78ba81c980e78957d044ed',room=path.join(base,'rooms',roomId);
const rows=[];
for(const seat of ['player1','player2']){const d=new DatabaseSync(path.join(room,seat,'live-decisions.sqlite'),{readOnly:true});
 let r;try{r=JSON.parse(d.prepare('SELECT record_json FROM sc_live_decision_records LIMIT 1').get().record_json);}finally{d.close();}
 if(r.encoding==='gzip-base64')r=JSON.parse(gunzipSync(Buffer.from(r.payload,'base64')));
 for(const c of Object.values(r.decisions))if(c.completedDecision)rows.push({revision:c.authority.stateRevision+1,...classify(c)});
}
assert.equal(rows.length,20);assert.equal(rows.filter(r=>r.modelDecision).length,17);
assert.deepEqual(rows.filter(r=>r.decisionSource==='rules_forced_singleton').map(r=>r.revision).sort((a,b)=>a-b),[1,8,19]);
assert.throws(()=>classify({completedDecision:{providerTrace:{paidProviderUsed:true}},attempts:{}}),/AUTHORSHIP_UNPROVEN/);
const secret=JSON.parse(await fs.readFile(path.join(room,'host.private.json'),'utf8'));
const codec=createStarcraftTmgPrivatePayloadCodec({key:secret.storeKey,keyId:roomId+'-store'});
const db=new DatabaseSync(path.join(room,'room.sqlite'),{readOnly:true});let initial,receipts;
try{initial=codec.decode(db.prepare('SELECT initial_envelope_cipher FROM sc_rooms WHERE room_id=?').get(roomId).initial_envelope_cipher,'room:'+roomId+':initial-envelope');
 receipts=db.prepare('SELECT payload_json FROM sc_public_journal ORDER BY sequence').all().map(r=>JSON.parse(r.payload_json)).filter(r=>r.type==='accepted_transition').map(r=>r.payload);
}finally{db.close();}
const result=audit(initial.state,receipts);assert.equal(result.deployments,5);assert.equal(result.modelBases,41);
assert.equal(result.violations.length,3);assert.equal(result.earliestInvalidRevision,5);assert.throws(()=>eligible(result),/REPORT_OFFICIAL_DEPLOYMENT_ZONE_VIOLATION/);
const good=audit(initial.state,receipts.filter(r=>r.postStateRevision!==5));assert.equal(good.passed,true);eligible(good);
const output={passed:true,realRecordedActions:20,realModelDecisions:17,rulesForcedContinuations:[1,8,19],unprovenAuthorshipRejected:true,
 illegalOriginalDeploymentBlocksCompleteReport:true,originalIllegalModelBases:3,sourceRuleReference:'core:5.6',providerCalls:0,roomMutationCalls:0,trainingTruth:false};
await fs.writeFile(path.join(base,'watch/report-integrity-regression.public.json'),JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify(output));
