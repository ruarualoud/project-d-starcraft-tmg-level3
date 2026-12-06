import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {inspectTerminalDecisionHistoryV1 as inspect} from '../packages/training-data/terminal-decision-history-v1.mjs';
const [dir,out,mode]=process.argv.slice(2);await fs.mkdir(out,{recursive:true});
const db=new DatabaseSync(dir+'/room.sqlite',{readOnly:true});
const room=db.prepare('SELECT room_id,state_revision FROM sc_rooms LIMIT 1').get();
const publicJournal=db.prepare('SELECT payload_json FROM sc_public_journal ORDER BY sequence').all().map(x=>JSON.parse(x.payload_json));db.close();
const traces=[];for(const seat of ['player1','player2']){const b=new DatabaseSync(dir+'/seats/'+seat+'/bot-seat.sqlite',{readOnly:true});for(const row of b.prepare('SELECT record_json FROM sc_hosted_bot_seat_records').all())traces.push(...JSON.parse(row.record_json).traces);b.close();}
traces.sort((a,b)=>a.stateRevision-b.stateRevision);
const input={roomId:room.room_id,stateRevision:room.state_revision,decisionBindings:traces,
 publicJournal,fork:JSON.parse(await fs.readFile(dir+'/fork-provenance.json','utf8'))};
const report={status:'running',mode,realModelCalls:0,roomWrites:0};
try{
 if(mode==='red'){
  assert.notEqual(traces.length,room.state_revision);
  assert.equal(traces.length,446);assert.equal(room.state_revision,448);
  assert.deepEqual(traces.map(x=>x.stateRevision),Array.from({length:446},(_,i)=>i+2));
  report.oldConditionRejected=true;
 }else{
  const result=inspect(input);assert.equal(result.complete,true);assert.equal(result.replayedPrefixCount,2);
  assert.equal(result.syntheticModelTraces,0);
  assert.equal(result.decisionOriginsByRevision[0].freshModelDecision,false);
  assert.equal(result.decisionOriginsByRevision[2].freshModelDecision,true);
  assert.throws(()=>inspect({...input,fork:null}),/outside the verified fork prefix/);
  assert.throws(()=>inspect({...input,decisionBindings:traces.slice(1)}),/outside the verified fork prefix/);
  const wrong=structuredClone(input);wrong.fork.replayedTransitions[0].branchJournalHash='wrong';
  assert.throws(()=>inspect(wrong),/differs from Rules history/);
  assert.throws(()=>inspect({...input,decisionBindings:[...traces,traces[0]]}),/duplicate bot trace/);
  await fs.writeFile(out+'/coverage.json',JSON.stringify(result,null,2));
  report.verified={nativeTransitions:room.state_revision,currentBotTraces:traces.length,
    receiptBoundPrefix:2,missingOrConflictingHistoryStillRejected:true};
 }
 report.status='passed';
}catch(e){report.status='failed';report.error=e.message;}
await fs.writeFile(out+'/'+mode+'-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;
