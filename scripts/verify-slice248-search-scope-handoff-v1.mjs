import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
const [out,mode='green']=process.argv.slice(2);
const decode=async p=>JSON.parse(gunzipSync(await fs.readFile(p)));
const original=await decode(out+'/original-record.json.gz');
const input=await decode(out+'/product-input.json.gz');
const key=Object.keys(original.decisions).find(k=>original.decisions[k].authority.stateRevision===input.roomProjection.room.stateRevision), old=original.decisions[key];
assert.equal(old.authority.stateRevision,24);
const report={mode,status:'running',externalModelCalls:0,originalWrites:0,checks:[]};
let store;
async function probe(label,reply){
 const filename=out+'/'+mode+'-source-'+label+'.sqlite';
 store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});
 const db=new DatabaseSync(filename);db.prepare('INSERT INTO sc_live_decision_records(scope_key,revision,record_json,updated_at) VALUES(?,?,?,?)').run(original.scope.scopeKey,original.revision,JSON.stringify(original),original.updatedAt);db.close();
 let calls=0,queries=0;const prompts=[];
 const port=createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:original.providerInteractionMode,profileCandidates:[original.selectedProfile],
 providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{calls++;if(calls===1&&reply)return {ok:true,output:reply,usageReceipt:{inputUnits:0,outputUnits:0,totalUnits:0}};return {ok:false,reason:'ENGINEERING_SUCCESSOR_BOUNDARY',issue:{code:'ENGINEERING_SUCCESSOR_BOUNDARY',severity:'Medium'}};}},
 promptArtifactStore:{put:({artifact})=>{prompts.push(artifact);return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'placement-handoff-proof',hash:artifact.promptArtifactHash}};},release:()=>{}},
 profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},
 spatialQueryPort:{query:async()=>{queries++;throw Error('UNEXPECTED_QUERY_RECOMPUTATION');}}});
 const result=await port.decide(input),saved=await store.load(original.scope.scopeKey);
 store.close();store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});assert.deepEqual(await store.load(original.scope.scopeKey),saved);store.close();store=null;
 const next=saved.decisions[key];
 for(const k of old.attemptKeys)assert.deepEqual(next.attempts[k].safeOutput,old.attempts[k].safeOutput);
 assert.deepEqual(next.placementSearchFailures,old.placementSearchFailures);
 for(const k of ['estimatedCostCnyMicros','inputUnits','outputUnits','totalUnits'])assert.equal(saved.usage[k],original.usage[k]);
 report[label]={reason:result.reason,calls,queries,stage:next.stage,status:next.status,semantic:next.semanticCorrectionRounds};
 await fs.writeFile(out+'/'+mode+'-'+label+'-prompts.json',JSON.stringify(prompts),{mode:0o600});
 return {result,next,prompts,calls,queries};
}
try{
 const p=await probe('scope');assert.equal(p.calls,1);assert.equal(p.queries,0);const node=p.prompts[0].nodes.find(n=>n.nodeId==='latest-placement-search-handoff'||n.id==='latest-placement-search-handoff');const text=JSON.stringify(node);
 if(mode==='red')assert(!text.includes('samples across every listed entry segment'));
 else{assert(text.includes('samples across every listed entry segment'));assert(text.includes('does not restrict the search to the prose region'));assert(text.includes('provesNoLegalAction'));assert(text.includes('placement_search_ledger_v1'));}
 report.status='passed';report.checks.push('Actual next Planner handoff '+mode+'; saved query/counters/cost and cold read preserved.');
}catch(e){report.status='failed';report.error=e.message;}finally{store?.close();await fs.writeFile(out+'/'+mode+'-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));process.exitCode=report.status==='passed'?0:1;}
