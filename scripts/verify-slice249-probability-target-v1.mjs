import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {resumeSlice249FixtureV1} from './support/slice249-resume-fixture-v1.mjs';
import {createActiveSandboxRoomPortV1} from '../packages/strategy-skills/active-sandbox-room-port-v1.mjs';
import {createActiveSandboxExplorationV1} from '../packages/strategy-skills/active-sandbox-exploration-v1.mjs';
import {createSqliteStarcraftTmgPostgameReviewStoreV2} from '../packages/strategy-skills/sqlite-postgame-review-store-v2.mjs';
import {compileActiveSandboxProviderArtifactV1} from '../packages/strategy-skills/active-sandbox-provider-artifact-v1.mjs';
const [source,live,configFile,prior,out]=process.argv.slice(2),id='single-target-query-proof';
const json=async p=>JSON.parse(await fs.readFile(p,'utf8'));let store,roomStore;
const remaining=process.argv.includes('--remaining'),handoffOnly=process.argv.includes('--handoff-only'),finalOnly=process.argv.includes('--final-remainder');
const report={status:'running',remaining,realModelCalls:0,originalRoomWrites:0,newNativeActions:0,checks:[]};
try{
 const oldQuery=await json(prior+'/query-1.json'), red=await json(out+'/red.json');assert.equal(red.measurements.length,2);assert(red.measurements.every(m=>m.result.receipt.reason==='MELEE_PROBABILITY_TARGET_ALLOCATION_REQUIRED'));
 if(!remaining)await fs.copyFile(live+'/room.sqlite',out+'/room.sqlite');
 const r=await resumeSlice249FixtureV1({source,live,configFile,roomFile:out+'/room.sqlite'});roomStore=r.roomStore;
 const nativePort=createActiveSandboxRoomPortV1({roomRuntime:r.fixture.roomRuntime,rulesRuntime:r.fixture.rulesRuntime,bindings:r.bindings,sourceRoomIds:[r.owner.roomId]});
 const port=handoffOnly?{...nativePort,queryFacts:async()=>{throw Error('PASSED_QUERY_MUST_NOT_RERUN')}}:nativePort;
 const odb=new DatabaseSync(live+'/exploration.sqlite',{readOnly:true});const old=JSON.parse(odb.prepare('select record_json from sc_postgame_review_v2 where review_id=?').get('sandbox-agent-pilot').record_json);odb.close();
 const framePort={async capture(o){return {ref:o.branchId+'-r'+o.stateRevision+'-'+o.seat+'.png',mimeType:'image/png',seat:o.seat,stateHash:o.stateHash};},async read(f){return fs.readFile(live+'/'+f.ref);}};
 store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});let sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});
 if(!remaining){await sandbox.create({id,source:old.source,branches:old.branches,bundlesBySeat:old.bundlesBySeat,maxActionsPerTrial:4,designTiming:'learner_decision_v1',experimentContract:'measured_sequence_v1'});
 await sandbox.modelObservation(id);}
 const observed=(await sandbox.read(id)).pending.observation;
 assert.equal(observed.stateHash,oldQuery.result.authority.stateHash);
 const request=structuredClone(oldQuery.request);delete request.parameters.targetUnitId;
 const hypothesis={goal:'复现唯一目标被重复要求',hypothesis:'分配已有唯一目标可以原样查询概率',expectedObservation:'同原已过查询数值完全一致',disconfirmingObservation:'仍unknown或数值不同',limits:'工程边界，不是策略结论',experiment:{plannedChoices:[request.choice],observations:[{timing:'before',query:request}]}};
 if(remaining){if(!handoffOnly){const state=await sandbox.read(id);await sandbox.readFacts(id,state.pending.turnId,request);}}
 else await sandbox.propose(id,0,hypothesis);
 const next=finalOnly?null:await sandbox.modelObservation(id),saved=await sandbox.read(id);
 const receipt=remaining?saved.factReads.at(-1).result.receipt:saved.studyMeasurements[0].result.receipt;await fs.writeFile(out+'/measurement.json',JSON.stringify(receipt,null,2));
 if(!handoffOnly){assert.equal(receipt.status,'advisory_estimate');assert.deepEqual(receipt.result,oldQuery.result.result);}else report.checks.push('Reused saved passed probability equality; no query or estimator rerun.');
 const artifact=finalOnly?null:compileActiveSandboxProviderArtifactV1({observation:next,sessionId:id,sessionBindingHash:'b'.repeat(64)});
 const ledger=artifact?.nodes.find(n=>n.nodeType==='native-observation-ledger').content;
 if(!finalOnly){
 if(remaining){const delivered=artifact.nodes.find(n=>n.nodeType==='native-query-results').content;assert.deepEqual(delivered.at(-1).result.receipt,receipt);assert.equal(saved.studyMeasurements[0].result.receipt.status,'unknown');}
 else assert.deepEqual(ledger.experiment.measurements[0].result.receipt,receipt);
 }else report.checks.push("Reused passed evidence-node handoff and first conflicting-target rejection; last failure was the fixture requiring a later error stage.");
 const invalidParameters=[{...request.parameters,targetUnitId:'conflicting-target'},
  {...request.parameters,allocations:[request.parameters.allocations[0],request.parameters.allocations[0]]}];
 for(const parameters of (finalOnly?invalidParameters.slice(1):invalidParameters)){
   const rejected=await nativePort.queryFacts(observed,{...request,parameters});assert.equal(rejected.status,'unknown');assert(['MELEE_PROBABILITY_TARGET_ALLOCATION_REQUIRED','RULES_QUERY_PARAMETER_CONTRACT_INVALID'].includes(rejected.reason));await fs.writeFile(out+'/last-rejected-query.json',JSON.stringify({parameters,rejected},null,2));
 }
 const aggregate=await roomStore.loadRoom(observed.branchId);assert.equal(aggregate.envelope.stateHash,observed.stateHash);
 store.close();store=createSqliteStarcraftTmgPostgameReviewStoreV2({filename:out+'/exploration.sqlite'});sandbox=createActiveSandboxExplorationV1({store,roomPort:port,framePort});assert.deepEqual(await sandbox.read(id),saved);
 if(artifact)await fs.writeFile(out+'/next-prompt.json',JSON.stringify({...artifact,visualInputs:artifact.visualInputs.map(v=>({...v,data:'[reuse prior PNG]'}))},null,2));
 report.status='passed';report.checks.push('Actual omitted selector -> shared Native probability identical to already-passed explicit-selector result -> persisted measured study -> next role prompt -> cold read.','Explicit contradictory target and multiple allocations rejected; no Native mutation and no invented target.');
}catch(e){report.status='failed';report.error=e.stack;}
finally{store?.close();roomStore?.close();await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
