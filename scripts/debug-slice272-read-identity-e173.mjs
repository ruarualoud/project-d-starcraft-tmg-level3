import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {projectRosterWorkflowReadContextV1} from '../packages/roster-strategist/roster-workflow-read-context-v1.mjs';
import {rosterExactReadRowsV1} from '../packages/roster-strategist/roster-comparison-control-command-v1.mjs';
const root=new URL('../',import.meta.url).pathname,base=root+'build/slice272-provider-convergence-e158-zB9Dje/deepseek';
const dir=base+'/workspace/decision-workflows/decision-92f6d019-8033-4b31-8d80-25900e9892f3',read=p=>fs.readFile(p,'utf8').then(JSON.parse);
const out=await fs.mkdtemp(root+'build/slice272-read-identity-e173-'),report={out,checks:[],providerCalls:0,nativeQueries:0};
try{
 const run=await read(base+'/report.json'),call=run.turns.find(t=>t.index===47).after.lastCall;
 const request=await read(dir+'/artifacts/'+call.requestRef+'.json');
 const rows=request.promptNodes.filter(n=>n.kind==='exact_read_results').flatMap(rosterExactReadRowsV1).filter(r=>r.evidenceNumber===2792);
 const state=await read(dir+'/workflow.json'),ids=new Set(rows.flatMap(r=>[r.evidenceId,r.resolvedEvidenceId]));
 const directory=state.evidence.flatMap((e,i)=>ids.has(e.id)?[{...e,number:i+1,validity:'current'}]:[]);
 const get=ref=>read(dir+'/artifacts/'+ref+'.json');
 const result=await projectRosterWorkflowReadContextV1({collected:rows,operation:{calls:[]},directory,store:{get}});
 const phase=result.deliveredReads.find(r=>r.pointer==='/receipt/phase');
 assert.equal(phase.value,'setup');assert.equal(phase.sourceStateIdentity?.stateRef.stateHash,'09cd8aa512d50efcc3c78701f05c4e9020f297dcacf00987a59cbf40dc13bb44','Partial setup field must carry its real root identity, never inherit f733 from task prose');
 assert(result.exactReads.filter(r=>r.status==='read').every(r=>r.sourceStateIdentity?.stateRef.stateHash===phase.sourceStateIdentity.stateRef.stateHash));
 report.checks.push('partial-fields-carry-exact-scene-not-task-scene');
 const oldRequest={promptNodes:[{kind:'exact_read_results',results:rows}]};
 const old=await projectRosterWorkflowReadContextV1({collected:[],operation:{calls:[{requestRef:'OFFLINE_OLD_REQUEST'}]},directory,store:{get:ref=>ref==='OFFLINE_OLD_REQUEST'?oldRequest:get(ref)}});
 assert.equal(old.deliveredReads.find(r=>r.pointer==='/receipt/phase').sourceStateIdentity.stateRef.stateHash,phase.sourceStateIdentity.stateRef.stateHash);
 assert(rows.every(r=>!r.sourceStateIdentity));report.checks.push('old-paid-read-enriched-without-changing-raw-record');report.status='passed';
}catch(e){report.status='failed';report.failure={message:e.message,stack:e.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
