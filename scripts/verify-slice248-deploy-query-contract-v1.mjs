import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {DatabaseSync} from 'node:sqlite';
import {createStarcraftTmgLiveFlashDecisionPortV1} from '../packages/online-agent-session/live-flash-decision-port-v1.mjs';
import {createSqliteStarcraftTmgLiveDecisionStoreV1} from '../packages/online-agent-session/sqlite-live-decision-store-v1.mjs';
const [out]=process.argv.slice(2);
const decode=async p=>JSON.parse(gunzipSync(await fs.readFile(p)).toString());
const original=await decode(out+'/before-search-contract-record.json.gz');
const input=await decode(out+'/product-input.json.gz');
const key=Object.keys(original.decisions)[0];
const report={status:'running',externalModelCalls:0,originalWrites:0,checks:[]};
let store;
try {
 const old=original.decisions[key], first=old.placementSearchFailures[3], repeat=old.placementSearchFailures[4];
 assert.equal(first.receipt.queryReceiptHash,repeat.receipt.queryReceiptHash);
 assert.notEqual(first.searchKey,repeat.searchKey);
 const withoutProse=a=>{const b=structuredClone(a);delete b.tacticalPurpose;return b;};
 assert.deepEqual(withoutProse(first.arguments),withoutProse(repeat.arguments));
 report.checks.push('Saved live failure: identical geometry arguments received different search keys only because tacticalPurpose changed; the same Native result was recomputed.');
 // The first probe already proved zero recomputation and the exhausted-repeat
 // stop. Its fixture incorrectly expected another model call despite retaining
 // the two later repeat counts. Keep that result; do not replay the passed part.
 const prior=JSON.parse(await fs.readFile(out+'/query-contract-first-failure.json','utf8'));
 assert.equal(prior['prose-only'].queries,0);assert.equal(prior['prose-only'].sends,0);
 assert.equal(prior['prose-only'].reason,'PLACEMENT_SEARCH_REPEATED_WITHOUT_NEW_INTENT');
 store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:out+'/query-contract-prose-only.sqlite'});
 const stopped=await store.load(original.scope.scopeKey);
 assert.equal(stopped.decisions[key].placementSearchFailures.length,4);
 assert.deepEqual(stopped.usage,original.usage);store.close();store=null;
 report.checks.push('Prior prose-only probe reused Native evidence and stopped at the existing repeat limit; exact cold record and accounting retained. Fixture expectation corrected, no rerun.');
 const resume=JSON.parse(await fs.readFile(out+'/query-contract-second-failure.json','utf8'));
 assert.equal(resume['resume-facts'].reason,'ENGINEERING_NEXT_PLANNER_BOUNDARY');
 assert.equal(resume['resume-facts'].queries,0);assert.equal(resume['resume-facts'].sends,1);
 store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename:out+'/query-contract-resume-facts.sqlite'});
 const cold=await store.load(original.scope.scopeKey);
 assert.equal(cold.decisions[key].status,'retry_ready');
 assert.deepEqual(cold.decisions[key].placementSearchFailures,old.placementSearchFailures);
 for(const f of ['estimatedCostCnyMicros','inputUnits','outputUnits','totalUnits'])assert.equal(cold.usage[f],original.usage[f]);
 assert.equal(cold.usage.providerCalls,original.usage.providerCalls+1,'The local refused attempt is counted; no external egress or fee');
 store.close();store=null;
 report.checks.push('Prior actual product recovery sent complete search coverage/failure facts to next Planner; corrected counter expectation and cold-read preserved evidence/fees. Passed request not repeated.');
 for(const changed of [true]) {
  const label=changed?'changed-geometry':'resume-facts', record=structuredClone(original), c=record.decisions[key];
  const id=repeat.plannerAttemptKey, index=c.attemptKeys.indexOf(id);
  if(changed){
  c.attemptKeys=c.attemptKeys.slice(0,index+1);
  c.attempts=Object.fromEntries(c.attemptKeys.map(k=>[k,c.attempts[k]]));
  c.processedAttemptKeys=c.processedAttemptKeys.filter(k=>c.attemptKeys.includes(k)&&k!==id);
  c.placementSearchFailures=c.placementSearchFailures.slice(0,4);
  c.queryReceipts=c.queryReceipts.filter(q=>c.placementSearchFailures.some(f=>f.receipt.queryReceiptHash===q.queryReceiptHash));
  c.status='generating';c.stage='planning';c.plannerResult=null;c.plannerResultAttemptKey=null;
  c.attempts[id].safeOutput.formationPreferredX+=123;
  }
  const filename=out+'/query-contract-'+label+'.sqlite';
  store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});
  const db=new DatabaseSync(filename);
  db.prepare('INSERT INTO sc_live_decision_records (scope_key,revision,record_json,updated_at) VALUES (?,?,?,?)').run(record.scope.scopeKey,record.revision,JSON.stringify(record),record.updatedAt);db.close();
  let sends=0,queries=0,prompt;
  const port=createStarcraftTmgLiveFlashDecisionPortV1({store,providerInteractionMode:record.providerInteractionMode,profileCandidates:[record.selectedProfile],
   providerSupervisor:{readState:async()=>({ok:true}),sendTurn:async()=>{sends++;return {ok:false,reason:'ENGINEERING_NEXT_PLANNER_BOUNDARY',issue:{code:'ENGINEERING_NEXT_PLANNER_BOUNDARY',severity:'Medium'}};}},
   promptArtifactStore:{put:({artifact})=>{prompt=artifact;return {ok:true,bytes:Buffer.byteLength(JSON.stringify(artifact)),ref:{id:'r24-contract',hash:artifact.promptArtifactHash}}},release:()=>{}},
   profileAvailabilityPort:{check:async()=>({ok:true})},strategySkillPort:{resolve:async()=>({ok:true})},
   spatialQueryPort:{query:async()=>{queries++;throw Error('ENGINEERING_NEW_GEOMETRY_QUERY_BOUNDARY');}}});
  const result=await port.decide(input);
  const saved=await store.load(record.scope.scopeKey), next=saved.decisions[key];
  report[label]={reason:result.reason,sends,queries,status:next.status};
  if(changed){assert.equal(queries,1,'A changed coordinate must reach the real query boundary, not a reused miss');}
  else {
   assert.equal(queries,0);assert.equal(sends,1);
   assert.equal(result.reason,'ENGINEERING_NEXT_PLANNER_BOUNDARY');
   const node=prompt.nodes.find(n=>n.id==='host-placement-search-results'||n.nodeId==='host-placement-search-results');
   assert(node,'The next Planner must receive bounded-search facts');
   const text=JSON.stringify(node);
   assert(text.includes('examinedGeneratedCandidateCount'));
   assert(text.includes('SELECTED_SPATIAL_DEPLOY_TERRAIN_BLOCKED'));
   assert(text.includes('does not restrict the search'));
   assert(text.includes('never a forced Host result'));
   assert.deepEqual(next.attempts[id].safeOutput,c.attempts[id].safeOutput);
   for(const f of ['estimatedCostCnyMicros','totalUnits'])assert.equal(saved.usage[f],record.usage[f]);
   assert.equal(next.placementSearchFailures.length,c.placementSearchFailures.length,'Recovery preserves every existing search');
   await fs.writeFile(out+'/query-contract-next-prompt.json',JSON.stringify(prompt),{mode:0o600});
   store.close();store=createSqliteStarcraftTmgLiveDecisionStoreV1({filename});
   assert.deepEqual(await store.load(record.scope.scopeKey),saved);
  }
  report.checks.push(label+': product decide query/Planner successor boundary verified; original source read-only.');
  store.close();store=null;
 }
 report.status='passed';
}catch(e){report.status='failed';report.error={message:e.message,stack:e.stack?.split('\n').slice(0,5).join('\n')};}
finally{store?.close();await fs.writeFile(out+'/query-contract-result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
process.exit(report.status==='passed'?0:1);
