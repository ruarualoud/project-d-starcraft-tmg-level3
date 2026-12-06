import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {resumeSlice249FixtureV1} from './support/slice249-resume-fixture-v1.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createActiveSandboxAgentDriverV1} from '../packages/strategy-skills/active-sandbox-agent-driver-v1.mjs';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
const [source,live,configFile,previous,out]=process.argv.slice(2),id='design-facts-handoff';
const sha=b=>createHash('sha256').update(b).digest('hex');
const load=(filename,id)=>{const db=new DatabaseSync(filename,{readOnly:true});try{return JSON.parse(db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(id).record_json);}finally{db.close();}};
let store,roomStore,browser,sandbox,driver,calls=0,crash=true,captured=false;
const report={status:'running',realModelCalls:0,originalRoomWrites:0,newNativeActions:0,checks:[]};
await fs.mkdir(out,{recursive:true});
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 const originalBytes=sha(await fs.readFile(live+'/room.sqlite'));
 const cursor=load(previous+'/exploration.sqlite','sandbox-experience-generation-1:driver');
 const first=load(previous+'/exploration.sqlite',cursor.completed[0]);
 const contract=first.artifact.nodes.find(n=>n.nodeType==='sandbox-contract').content;
 assert.equal(contract.responseShapes.query.kind,'read_experience');
 await fs.writeFile(out+'/red.json',JSON.stringify({issue:'DESIGN_CANNOT_QUERY_CURRENT_FACTS_BEFORE_HYPOTHESIS',requestRef:first.reviewId,
   allowedQuery:contract.responseShapes.query,actualHypothesis:first.providerResult.output.sandbox.hypothesis},null,2));
 const old=load(live+'/exploration.sqlite','sandbox-agent-pilot');await fs.copyFile(live+'/room.sqlite',out+'/room.sqlite');
 const r=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});roomStore=r.roomStore;
 const port=createActiveSandboxRoomPortV1({roomRuntime:r.fixture.roomRuntime,rulesRuntime:r.fixture.rulesRuntime,bindings:r.bindings,sourceRoomIds:[r.owner.roomId]});
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1080,height:760}});
 const frames={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);const ref=o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png';await page.setContent('<body style="margin:0">'+svg+'</body>');await page.screenshot({path:out+'/'+ref});return {ref,mimeType:'image/png',seat:o.seat,stateHash:o.stateHash};},async read(f){return fs.readFile(out+'/'+f.ref);}};
 const sessions=async()=>({profile:{model:'injected-engineering'},compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:id,sessionBindingHash:'a'.repeat(64)}),async send(artifact){
   const state=await sandbox.read(id),o=await sandbox.modelObservation(id),p=JSON.parse(artifact.nodes.find(n=>n.nodeType==='user-message').content.text);
   await fs.writeFile(out+'/request-'+calls+'.json',JSON.stringify({...artifact,visualInputs:artifact.visualInputs.map(v=>({...v,data:'[PNG saved separately]'}))},null,2));
   const facts=artifact.nodes.find(n=>n.nodeType==='native-query-results')?.content;
   if(o.role==='action'){
     assert.deepEqual(facts[0].result,state.factReads[0].result);assert.equal(facts[0].result.source,'native_player_projection');
     assert.equal(facts[0].result.unit.id,'player2-raptor');captured=true;throw Error('INJECTED_DESIGN_FACT_ACTION_BOUNDARY');
   }
   assert.equal(o.role,'design');let body;
   if(calls===0){assert.match(artifact.nodes[0].content.responseShapes.query.kind,/read_unit/);body={query:{kind:'read_unit',unitId:'player2-raptor'}};}
   else{
     assert.deepEqual(facts[0].result,state.factReads[0].result);assert.equal(facts[0].result.unit.currentModels,14);
     assert.equal(state.factReads[0].sourceStateHash,state.pending.observation.stateHash);
     body={hypothesis:{goal:'工程注入：先查当前单位再设计',hypothesis:'依据已读当前14模型设计局部观察',expectedObservation:'仅接受实际Native变化',disconfirmingObservation:'没有变化则未支持',limits:'不是策略效果证明',experiment:{plannedChoices:[p.availableChoices[0].choice],observations:[{timing:'before',query:{kind:'read_unit',unitId:'player2-raptor'}}]}}};
   }
   calls++;return {ok:true,output:{sandbox:body}};
 }});
 function open(){store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort:frames});driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:sessions,onSavedReply:async()=>{if(crash){crash=false;throw Error('INJECTED_DESIGN_FACT_SAVED_REPLY');}}});}
 open();await sandbox.create({id,source:old.source,branches:old.branches,bundlesBySeat:old.bundlesBySeat,maxActionsPerTrial:16,designTiming:'learner_decision_v1',experimentContract:'measured_sequence_v1',completionPolicy:{kind:'learner_action_resolved_v1',learnerActionTypes:['fight','select_casualties']}});
 await assert.rejects(()=>driver.step(id),/INJECTED_DESIGN_FACT_SAVED_REPLY/);assert.equal(calls,1);
 store.close();open();await driver.step(id);assert.equal(calls,1);assert.equal((await sandbox.read(id)).factReads.length,1);
 report.checks.push('Actual design query reply -> saved reply cold recovery -> shared current-state Native unit reader, without a new model call.');await save();
 await driver.step(id);await assert.rejects(()=>driver.step(id),/INJECTED_DESIGN_FACT_ACTION_BOUNDARY/);assert(captured);
 const state=await sandbox.read(id);assert.equal(state.events.length,0);
 await assert.rejects(()=>sandbox.readFacts(id,id+':trial0:design',{kind:'read_unit',unitId:'player2-raptor'}),/SANDBOX_FACT_TURN_NOT_CURRENT/);
 store.close();open();assert.deepEqual(await sandbox.read(id),state);assert.equal(sha(await fs.readFile(live+'/room.sqlite')),originalBytes);
 report.status='passed';report.injectedReplies=calls;report.checks.push('Current Native facts -> next design -> hypothesis -> actual Action Provider boundary; exact result and state preserved, stale design turn rejected, source bytes unchanged.');
}catch(e){report.status='failed';report.error=e.stack;}
finally{await browser?.close();store?.close();roomStore?.close();await save();console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
