// Concrete event2010 stop: the failed read was already returned to its owner,
// so pending-query and three-input-repair recovery cannot deliver a HOST fix.
// Uses actual saved work/evidence; no model, Native action or production writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as recovery from '../packages/roster-strategist/roster-read-only-query-recovery-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/decision-workflows/decision-7a110025-576b-4df8-985a-a34bf3b23226');
const bytes=await fs.readFile(path.join(dir,'workflow.json'),'utf8'),state=JSON.parse(bytes);
const readArtifact=ref=>fs.readFile(path.join(dir,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const out=await fs.mkdtemp(path.join(root,'build/slice272-completed-query-fix-return-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
try{
  assert.equal(typeof recovery.projectRosterReadOnlyToolFixV1,'function','the stopped actual owner needs a typed source-fix notification, not a pending-query replay');
  const fix=await recovery.projectRosterReadOnlyToolFixV1({state,readArtifact});
  assert.equal(fix?.sourceResultRef,'d7c0d4089cd7933959cf9d5c15edb9ae47039c8f35e464de4f884adf47255749');
  assert.equal(fix?.ownerResultRef,'48a8c6240f8400bdcf4a0d8458a6cedc16ff2bf72e39eb3e32398219cf90aaa7');
  assert.equal(fix.nativeReplay,false);assert.equal(fix.factAnswered,false);assert.equal(fix.historyReset,false);
  report.checks.push('exact completed failed tool and latest retain decision linked; engineering fix is not a fact/result');
  const once=structuredClone(state);once.work.push({id:fix.id,status:'ready',role:'roster_workflow_strategy_decision',bindings:once.scope});
  assert.equal(await recovery.projectRosterReadOnlyToolFixV1({state:once,readArtifact}),null,'no duplicate owner call after cold restart');
  const busy=structuredClone(state);busy.work.push({id:'injected-running',status:'running'});
  assert.equal(await recovery.projectRosterReadOnlyToolFixV1({state:busy,readArtifact}),null);
  const current=await recovery.projectRosterReadOnlyToolFixV1({state,readArtifact:async ref=>{
    const v=await readArtifact(ref);if(v.value?.receipt?.schema==='pregame_single_unit_temporal_receipt_v1')v.value.receipt.laboratoryVersion='1.4.14';return v;}});
  assert.equal(current,null,'current-implementation failure must not auto-repeat under the same repair');
  const stale=structuredClone(state);stale.scope.source='f'.repeat(64);
  assert.equal(await recovery.projectRosterReadOnlyToolFixV1({state:stale,readArtifact}),null);
  assert.equal(await fs.readFile(path.join(dir,'workflow.json'),'utf8'),bytes);
  report.checks.push('existing recovery, active call, current version and stale bindings do not reopen old work; original bytes unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,code:error.code};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
