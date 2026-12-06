import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const local=name=>import(pathToFileURL(path.join(process.cwd(),name)));
const {inspectStarcraftTmgSelectedActionIdentityClaimsV1:inspect}=await local('packages/online-agent-session/live-flash-decision-port-v1.mjs');
const {decodeStarcraftTmgLiveDecisionRecordV1:decode}=await local('packages/online-agent-session/sqlite-live-decision-store-v1.mjs');
const dir=import.meta.dirname;
const input=JSON.parse(gunzipSync(await fs.readFile(path.join(dir,'C.input.private.gz'))));
const results=[];
for(const arm of ['control','targeted','guided']){
 const db=new DatabaseSync(path.join(dir,arm,'live-decisions.sqlite'),{readOnly:true});
 const record=decode(db.prepare('SELECT record_json FROM sc_live_decision_records').get().record_json);db.close();
 const choice=Object.values(record.decisions).find(c=>c.authority.stateRevision===29);
 for(const attempt of Object.values(choice.attempts)){
   for(const call of attempt.safeOutput?.providerTurn?.toolCalls||[]){
     if(!['submit_planning','submit_decision'].includes(call.name))continue;
     const candidateId=choice.plannerResult.recommendedCandidateId;
     const checked=inspect({candidateId,spatialActionSpace:input.spatialActionSpace,stage:attempt.stage,value:call.arguments});
     results.push({arm,stage:attempt.stage,firstActor:checked.selectedIdentity.chosenFirstActorSideKey,
       status:checked.status,fields:checked.contradictions.map(x=>x.field)});
     assert.equal(checked.status,arm==='control'?'contradicted':'consistent');
   }
 }
}
assert.equal(results.length,6);
await fs.writeFile(path.join(dir,'intent-recheck.public.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results));
