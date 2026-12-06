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
import {freezeActiveSandboxExperiencesV1,catalogueActiveSandboxExperiencesV1,readActiveSandboxExperienceV1} from '../packages/strategy-skills/active-sandbox-experience-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {renderActiveSandboxBoardFrameV1} from '../packages/strategy-skills/active-sandbox-board-frame-v1.mjs';
const [source,live,configFile,previous,out]=process.argv.slice(2),id='experience-handoff';
const sha=b=>createHash('sha256').update(b).digest('hex');
const loadState=(filename,id)=>{const db=new DatabaseSync(filename,{readOnly:true});try{return JSON.parse(db.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get(id).record_json);}finally{db.close();}};
let store,roomStore,browser,sandbox,driver,calls=0,crash=true,successorCaptured=false;
const report={status:'running',realModelCalls:0,originalRoomWrites:0,newNativeActions:0,checks:[]};
await fs.mkdir(out,{recursive:true});
const save=()=>fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
try{
 const originalBytes=sha(await fs.readFile(live+'/room.sqlite'));
 const priorBytes=sha(await fs.readFile(previous+'/exploration.sqlite'));
 const sourceState=loadState(previous+'/exploration.sqlite','sandbox-measured-study-pilot');
 const old=loadState(live+'/exploration.sqlite','sandbox-agent-pilot');
 const oldRequest=JSON.parse(await fs.readFile(previous+'/request-0.json','utf8'));
 assert(!JSON.parse(oldRequest.nodes.find(n=>n.nodeType==='user-message').content.text).experienceCatalogue);
 await fs.writeFile(out+'/red.json',JSON.stringify({issue:'SAVED_CANDIDATES_NOT_RETRIEVABLE_IN_NEXT_GENERATION',
   source:previous,candidates:sourceState.candidateMemories.player1.length+sourceState.candidateMemories.player2.length,
   originalDesignHadExperienceCatalogue:false},null,2));
 await fs.copyFile(live+'/room.sqlite',out+'/room.sqlite');
 const r=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});roomStore=r.roomStore;
 const port=createActiveSandboxRoomPortV1({roomRuntime:r.fixture.roomRuntime,rulesRuntime:r.fixture.rulesRuntime,bindings:r.bindings,sourceRoomIds:[r.owner.roomId]});
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1080,height:760}});
 const frames={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);const ref=o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png';await page.setContent('<body style="margin:0">'+svg+'</body>');await page.screenshot({path:out+'/'+ref});return {ref,mimeType:'image/png',seat:o.seat,stateHash:o.stateHash};},async read(f){return fs.readFile(out+'/'+f.ref);}};
 const sessions=async()=>({profile:{model:'injected-engineering'},compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:id,sessionBindingHash:'a'.repeat(64)}),async send(artifact){
   const p=JSON.parse(artifact.nodes.find(n=>n.nodeType==='user-message').content.text);
   const state=await sandbox.read(id),observation=await sandbox.modelObservation(id);
   await fs.writeFile(out+'/request-'+calls+'.json',JSON.stringify({...artifact,visualInputs:artifact.visualInputs.map(v=>({...v,data:'[PNG saved separately]'}))},null,2));
   if(observation.role==='action'){
     const received=artifact.nodes.find(n=>n.nodeType==='historical-conditional-experiences').content;
     assert.equal(received.length,2);assert.equal(received[0].result.status,'unvalidated_candidate');
     assert.equal(received[1].result.evidence.result.receipt.status,'unknown');
     assert(!artifact.nodes.find(n=>n.nodeType==='native-query-results')?.content.some(x=>x.result?.memoryId));
     successorCaptured=true;throw Error('INJECTED_ACTION_PROVIDER_BOUNDARY_CAPTURED');
   }
   assert.equal(observation.role,'design');
   assert.equal(p.experienceCatalogue.length,1);assert(p.experienceCatalogue.every(x=>x.memoryId.startsWith('player1-')));
   const memoryId=p.experienceCatalogue[0].memoryId;let body;
   if(calls===0)body={query:{kind:'read_experience',memoryId,part:'summary'}};
   else if(calls===1){
     const received=artifact.nodes.find(n=>n.nodeType==='historical-conditional-experiences').content;
     assert.equal(received.length,1);assert.equal(received[0].result.interpretation.lesson,sourceState.candidateMemories.player1[0].lesson);
     assert.equal(received[0].result.nativeObservationSummary.measurements[0].status,'unknown');
     body={query:{kind:'read_experience',memoryId,part:'evidence',path:'/study/measurements/0'}};
   }else{
     const received=artifact.nodes.find(n=>n.nodeType==='historical-conditional-experiences').content;assert.equal(received.length,2);
     assert.deepEqual(received[1].result.evidence,sourceState.candidateMemories.player1[0].experiment.measurements[0]);
     body={hypothesis:{goal:'工程注入：读取旧条件经验后形成当前可测假设',hypothesis:'旧unknown不作当前期望结论',expectedObservation:'当前实际选择与查询',disconfirmingObservation:'未测则保留未定',limits:'零真实模型，不宣称策略改善',experiment:{plannedChoices:[p.availableChoices[0].choice],observations:[{timing:'before',query:{kind:'read_unit',unitId:'player2-raptor'}}]}}};
   }
   calls++;return {ok:true,output:{sandbox:body}};
 }});
 function open(){store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort:frames});driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:sessions,onSavedReply:async()=>{if(crash){crash=false;throw Error('INJECTED_STOP_AFTER_QUERY_REPLY_SAVED');}}});}
 open();
 const bindings=await freezeActiveSandboxExperiencesV1({store,sourceState,sourceRef:previous+'/exploration.sqlite',generationId:id});
 assert.deepEqual(await freezeActiveSandboxExperiencesV1({store,sourceState,sourceRef:previous+'/exploration.sqlite',generationId:id}),bindings);
 const p2=await catalogueActiveSandboxExperiencesV1({store,binding:bindings.player2,seat:'player2'});assert.equal(p2.length,1);assert(p2[0].memoryId.startsWith('player2-'));
 await assert.rejects(()=>readActiveSandboxExperienceV1({store,binding:bindings.player1,seat:'player1',request:{kind:'read_experience',memoryId:p2[0].memoryId}}),/EXPERIENCE_NOT_IN_OWN_FROZEN_COLLECTION/);
 await assert.rejects(()=>catalogueActiveSandboxExperiencesV1({store,binding:bindings.player2,seat:'player1'}),/EXPERIENCE_OWNER_MISMATCH/);
 await sandbox.create({id,source:old.source,branches:old.branches,bundlesBySeat:old.bundlesBySeat,experienceCollectionsBySeat:bindings,maxActionsPerTrial:16,designTiming:'learner_decision_v1',experimentContract:'measured_sequence_v1',completionPolicy:{kind:'learner_action_resolved_v1',learnerActionTypes:['fight','select_casualties']}});
 await assert.rejects(()=>driver.step(id),/INJECTED_STOP_AFTER_QUERY_REPLY_SAVED/);assert.equal(calls,1);
 store.close();open();await driver.step(id);assert.equal(calls,1);assert.equal((await sandbox.read(id)).experienceReads.length,1);
 report.checks.push('Saved semantic query reply consumed after SQLite cold restart, no repeated model call; per-seat ownership rejects foreign collections and handles.');await save();
 await driver.step(id);await driver.step(id);
 await assert.rejects(()=>driver.step(id),/INJECTED_ACTION_PROVIDER_BOUNDARY_CAPTURED/);assert(successorCaptured);
 const state=await sandbox.read(id);assert.equal(state.events.length,0);assert.equal(state.experienceReads.length,2);
 store.close();open();assert.deepEqual(await sandbox.read(id),state);
 assert.equal(sha(await fs.readFile(live+'/room.sqlite')),originalBytes);assert.equal(sha(await fs.readFile(previous+'/exploration.sqlite')),priorBytes);
 report.status='passed';report.injectedReplies=calls;report.checks.push('Own prior summary and exact Native unknown evidence -> new hypothesis -> actual next Action Provider boundary; historical experience separate from current Native facts; cold read equal and source bytes unchanged.');
}catch(e){report.status='failed';report.error=e.stack;}
finally{await browser?.close();store?.close();roomStore?.close();await save();console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
