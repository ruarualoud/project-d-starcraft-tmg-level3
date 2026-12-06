import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {createMemento2NativeExecutionSourcePortV1} from '../packages/strategy-skills/memento2-native-source-port-v1.mjs';
const [source,out]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
const db=new DatabaseSync(source,{readOnly:true});const records=db.prepare("select record_json from sc_postgame_review_v2 where review_id like 'vista-development:%'").all().map(r=>JSON.parse(r.record_json));db.close();
const report={status:'running',realModelCalls:0,nativeActions:0,checks:[]};
try {
 const store={load:async id=>records.find(r=>r.reviewId===id)};
 const port=createMemento2NativeExecutionSourcePortV1({executionStore:store,mapTaskIdentity:'native-evidence-compatibility'});
 for(const r of records){const actual=await port.readOutcome(r.reviewId);assert.equal(actual.publicActions.length,r.observedActions.length);
 for(let i=0;i<r.observedActions.length;i++){assert.equal(actual.publicActions[i].traceId,r.observedActions[i].traceId);assert.equal(actual.publicActions[i].applyReceiptHash,r.observedActions[i].applyReceiptHash)}
 if(r.nativeTransitions?.length){assert(actual.publicActions.some(t=>t.observedFacts));report.checks.push('new Native facts plus stable receipt identities');}
 else {assert.equal(actual.observationStatus,'native_events_not_saved_in_this_record');report.checks.push('old saved receipts retained without inventing missing events');}}
 report.status='passed';
}catch(e){report.status='failed';report.error=e.message;process.exitCode=1}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
