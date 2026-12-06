// Actual A59977 never reached the eligible delivery repair: nextStage returned
// on the OLD blocker first. Exercise that product scheduling boundary only.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
import {reconcileRosterProductOwnerBoundaryV1} from '../packages/roster-planning-workspace/roster-decision-product-journey-v1.mjs';
const checks=[];let called=0;
try{
  assert.equal(await reconcileRosterProductOwnerBoundaryV1({run:{reconsiderParticipantConfiguration:async()=>{called++;return {scheduled:['qualified-repair']};}},readiness:{workflowBlockers:[{kind:'declared_workflow_blocker'}]}}),true);
  assert.equal(called,1,'Source-qualified repair must be considered BEFORE returning the old blocker');
  assert.equal(await reconcileRosterProductOwnerBoundaryV1({run:{reconsiderParticipantConfiguration:async()=>({scheduled:[]})},readiness:{workflowBlockers:[{kind:'unrepaired'}]}}),true);
  assert.equal(await reconcileRosterProductOwnerBoundaryV1({run:{reconsiderParticipantConfiguration:async()=>({scheduled:[]})},readiness:{workflowBlockers:[]}}),false);
  checks.push({name:'qualified_owner_repair_before_old_blocker_without_unqualified_blocker_bypass',pass:true});
}catch(e){checks.push({name:'qualified_owner_repair_before_old_blocker_without_unqualified_blocker_bypass',pass:false,message:e.message});}
const out=await fs.mkdtemp(path.resolve('build/slice272-blocked-owner-routing-c12-'));
const report={status:checks.every(c=>c.pass)?'passed':'failed',checks,providerCalls:0,nativeCalls:0,productionWrites:0};
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,...report}));process.exitCode=report.status==='passed'?0:1;
