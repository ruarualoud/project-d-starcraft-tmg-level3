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
const [source,live,configFile,out]=process.argv.slice(2),id='measured-study';
const json=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
let store,roomStore,browser,sandbox,driver,queries=0,calls=0,crash=true;
const report={status:'running',realModelCalls:0,originalRoomWrites:0,steps:[],checks:[]};
try{
 await fs.mkdir(out,{recursive:true});assert.equal((await json(out+'/red.json')).issue,'HYPOTHESIS_ACTION_AND_MEASUREMENT_NOT_BOUND');
 const sourceHash=sha(await fs.readFile(live+'/room.sqlite'));
 await fs.copyFile(live+'/room.sqlite',out+'/room.sqlite');
 const oldDb=new DatabaseSync(live+'/exploration.sqlite',{readOnly:true});
 const old=JSON.parse(oldDb.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('sandbox-agent-pilot').record_json);oldDb.close();
 const fixture=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});roomStore=fixture.roomStore;
 const nativePort=createActiveSandboxRoomPortV1({roomRuntime:fixture.fixture.roomRuntime,rulesRuntime:fixture.fixture.rulesRuntime,bindings:fixture.bindings,sourceRoomIds:[fixture.owner.roomId]});
 const port={...nativePort,async queryFacts(...args){queries++;const result=await nativePort.queryFacts(...args);await fs.writeFile(out+'/query-'+queries+'.json',JSON.stringify({request:args[1],result},null,2));return result;}};
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1080,height:760}});
 const frames={async capture(o){const {svg}=renderActiveSandboxBoardFrameV1(o);const ref=o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png';await page.setContent('<body style="margin:0">'+svg+'</body>');await page.screenshot({path:out+'/'+ref});return {ref,mimeType:'image/png',seat:o.seat,stateHash:o.stateHash};},async read(f){return fs.readFile(out+'/'+f.ref);}};
 const relationship=()=>({kind:'spatial',queryKind:'space.inspect_relationships',arguments:{subjectUnitIds:['player2-raptor'],targetIds:['player1-branch-9a9a5c9c2009','player1-branch-9a9a5c9c2009-2'],intent:'overview'}});
 const params=c=>({closeRanksMode:'decline',allocations:[{targetUnitId:c.nativeConstraints.targetUnitIds[0],dice:c.nativeConstraints.declineCloseRanksAttackDice}]});
 const sessions=async()=>({profile:{model:'injected-engineering'},compile:o=>compileActiveSandboxProviderArtifactV1({observation:o,sessionId:id,sessionBindingHash:'a'.repeat(64)}),async send(artifact){
   const state=await sandbox.read(id),observation=await sandbox.modelObservation(id),p=JSON.parse(observation.content[0].text);
   await fs.writeFile(out+'/request-'+calls+'.json',JSON.stringify({...artifact,visualInputs:artifact.visualInputs.map(x=>({...x,data:'[PNG saved separately]'}))},null,2));calls++;
   let body;
   if(observation.role==='design'){
     const choices=p.availableChoices;
     const planned=observation.trialIndex===0?[...choices].reverse().map(c=>c.choice):[choices[0].choice];
     const measurements=observation.trialIndex===0?choices.map(c=>({timing:'before',query:{kind:'attack_probability',choice:c.choice,parameters:{...params(c),targetUnitId:c.nativeConstraints.targetUnitIds[0]},sampleBudget:32}})):[{timing:'both',query:relationship()}];
     measurements.push({timing:'both',query:{kind:'read_unit',unitId:'player2-raptor'}});
     body={hypothesis:{goal:'工程注入：完成声明的动作和测量',hypothesis:'仅观察本席声明序列，不预设优越',expectedObservation:'实际概率、模型数和几何查询原件',disconfirmingObservation:'未执行或未取得测量则未测试',limits:'不把单路径当替代比较',experiment:{plannedChoices:planned,observations:measurements}}};
   }else if(observation.role==='reflection'){
     const evidence=artifact.nodes.find(n=>n.nodeType==='native-observation-ledger').content;
     assert(evidence.experiment.measurements.some(m=>m.timing==='after'));
     if(observation.trialIndex===1){const rows=evidence.experiment.measurements.filter(m=>m.query.kind==='spatial');assert.equal(rows.length,2);assert(rows.every(m=>m.result.receipt.status==='advisory_estimate'));}
     body={reflection:{condition:'工程实际序列及声明测量',lesson:'原生观察已保存；不声称比较或战略提升',limitations:'只有声明范围，零真实模型'}};
   }else{
     const study=state.studies?.[state.trialIndex],progress=p.priorBeliefs?.experiment?.progress;
     let chosen;
     if(study?.seat===observation.seat){
       const wanted=progress.remainingSteps[0]?.action;
       chosen=p.choices.find(c=>JSON.stringify(c.action)===JSON.stringify(wanted));
       if(!chosen)chosen=p.choices.find(c=>c.action.actionType==='finish_activation');
     }else chosen=p.choices.find(c=>c.action.actionType==='fight'&&c.nativeConstraints.declineCloseRanksAttackDice===3)||p.choices[0];
     assert(chosen,'fixture requires an actual current choice');
     body={decision:{choice:chosen.choice,...(chosen.parameterContract?{parameters:params(chosen)}:{}),purpose:'工程注入选择当前语义项',expectedConsequence:'只接受Native后继'}};
   }
   return {ok:true,output:{sandbox:body}};
 }});
 function open(){store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort:frames});driver=createActiveSandboxAgentDriverV1({store,sandbox,sessionForSeat:sessions,onSavedReply:async op=>{if(crash&&op.role==='action'&&op.trialIndex===0){crash=false;throw Error('INJECTED_STOP_WITH_MEASUREMENTS_AND_REPLY_SAVED');}}});}
 open();await sandbox.create({id,source:old.source,branches:old.branches,bundlesBySeat:old.bundlesBySeat,maxActionsPerTrial:16,designTiming:'learner_decision_v1',experimentContract:'measured_sequence_v1',completionPolicy:{kind:'learner_action_resolved_v1',learnerActionTypes:['fight','select_casualties']}});
 while((await sandbox.read(id)).status!=='complete'){
   let step;
   try{step=await driver.step(id);}catch(e){
     if(e.message!=='INJECTED_STOP_WITH_MEASUREMENTS_AND_REPLY_SAVED')throw e;
     const before=await sandbox.read(id),oldCalls=calls,oldQueries=queries;assert.equal(before.studyMeasurements.length,3);
     store.close();open();step=await driver.step(id);assert.equal(calls,oldCalls);assert.equal(queries,oldQueries);
     report.checks.push('Saved reply and 3 before measurements consumed after cold restart without repeated model/read calls.');
   }
   const state=await sandbox.read(id);report.steps.push({role:step.role,seat:step.seat,trial:step.trialIndex,status:step.status,events:state.events.length});
   if(state.trialIndex===0&&state.events.filter(e=>e.seat==='player1'&&e.choiceAction.actionType==='fight').length===1&&state.events.at(-1).afterStateFacts.actionWindow.pending===null){assert.notEqual(state.status,'awaiting_reflection');report.checks.push('First fully resolved attack does not close the declared two-attack study.');}
   await fs.writeFile(out+'/progress.json',JSON.stringify(report,null,2));
 }
 const state=await sandbox.read(id),p1=state.candidateMemories.player1[0],p2=state.candidateMemories.player2[0];
 assert.equal(p1.experiment.progress.observedSteps,2);assert.equal(p1.trialBoundary.reason,'planned_actions_resolved');
 assert(p1.experiment.measurements.filter(m=>m.query.kind==='attack_probability').every(m=>m.result.receipt.status==='advisory_estimate'));
 assert.equal(p2.experiment.progress.observedSteps,1);
 const after=p2.experiment.measurements.find(m=>m.timing==='after'&&m.query.kind==='spatial');assert(after);assert.equal(after.result.seat,'player2');
 assert.equal(p2.canAffectLiveStrategy,false);assert.equal(sha(await fs.readFile(live+'/room.sqlite')),sourceHash);
 store.close();open();assert.deepEqual(await sandbox.read(id),state);
 await fs.writeFile(out+'/state-result.json',JSON.stringify({candidateMemories:state.candidateMemories,events:state.events},null,2));
 report.status='passed';report.injectedReplies=calls;report.measurementQueries=queries;report.nativeActions=state.events.length;report.checks.push('Both planned fights, two Native probability estimates, casualty relationship before/after, candidate and cold read reached through the outer driver.');
}catch(e){report.status='failed';report.error=e.stack;}
finally{await browser?.close();store?.close();roomStore?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
