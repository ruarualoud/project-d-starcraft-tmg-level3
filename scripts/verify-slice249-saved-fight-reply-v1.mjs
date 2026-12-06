import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {resumeSlice249FixtureV1} from './support/slice249-resume-fixture-v1.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1,normalizeActiveSandboxReplyV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
const [source,credentials,live,configFile,out]=process.argv.slice(2),id='sandbox-fight-pilot';
await fs.mkdir(out,{recursive:true});let roomStore,store,browser;
const report={status:'running',checks:[],realModelCalls:0,originalRoomWrites:0};
try{
 const original=JSON.parse(await fs.readFile(live+'/reply-1.json','utf8')).output;
 const reply=normalizeActiveSandboxReplyV1(original);assert.deepEqual(reply.decision,original.sandbox);
 assert.throws(()=>normalizeActiveSandboxReplyV1({sandbox:{...original.sandbox,query:{kind:'read_unit'}}}),/ONE_SEMANTIC_OPERATION/);
 for(const name of ['room.sqlite','exploration.sqlite'])await fs.copyFile(live+'/'+name,out+'/'+name);
 const r=await resumeSlice249FixtureV1({source,live:credentials,configFile,roomFile:out+'/room.sqlite'});roomStore=r.roomStore;
 const port=createActiveSandboxRoomPortV1({roomRuntime:r.fixture.roomRuntime,rulesRuntime:r.fixture.rulesRuntime,bindings:r.bindings,sourceRoomIds:[r.owner.roomId]});
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1080,height:760}});
 const framePort={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);const ref=o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png';await page.setContent('<body style="margin:0">'+svg+'</body>');await page.screenshot({path:out+'/'+ref});return {ref,mimeType:'image/png',seat:o.seat,stateHash:o.stateHash};},async read(f){return fs.readFile(out+'/'+f.ref);}};
 store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});
 const sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});
 const cursor=await store.load(id+':driver'),op=await store.load(cursor.pending);assert.equal(op.status,'replied');assert.deepEqual(op.providerResult.output,original);
 const driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:async()=>{throw Error('MUST_NOT_BUY_SAVED_REPLY_AGAIN');}});
 const result=await driver.step(id);assert.equal(result.status,'awaiting_reflection');assert.equal(result.result.event.result.stateRevision,3);assert(result.result.event.result.replayMatchesCurrent);
 assert.deepEqual(result.result.event.decision,original.sandbox);
 await fs.writeFile(out+'/applied.json',JSON.stringify(result,null,2));
 report.checks.push('Actual paid bare decision normalized without semantic change; mixed operations rejected; original driver consumes saved reply with zero Provider calls, Native r3 and Replay match.');
 const next=await sandbox.modelObservation(id);assert.equal(next.role,'reflection');const payload=JSON.parse(next.content[0].text);assert.equal(payload.observationLedger.actions[0].action.actionType,'fight');
 assert.equal(payload.priorBeliefs.predictions[0].decision.choice,original.sandbox.choice);
 const saved=await sandbox.read(id),consumed=await store.load(op.reviewId);assert.equal(consumed.status,'consumed');assert.deepEqual(consumed.providerResult,op.providerResult);
 store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});assert.deepEqual(await store.load(id),saved);assert.deepEqual((await store.load(op.reviewId)).providerResult,op.providerResult);
 report.checks.push('Next reflection receives exact executed action and original prediction separately; original paid response and usage preserved after cold read.');report.status='passed';
}catch(e){report.status='failed';report.error=e.stack;}
finally{await browser?.close();store?.close();roomStore?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
