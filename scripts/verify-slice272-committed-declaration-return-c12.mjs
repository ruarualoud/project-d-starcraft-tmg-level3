// The existing r4 was committed before delta validation existed. Reconcile
// that saved claim via the normal strategic owner, never rewrite the receipt.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=process.cwd(),dir=root+'/build/slice272-native-design-owner-c12-FgFdWQ/workspace/decision-workflows/native-design-owner-c12';
const raw=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(raw);
const get=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const draft=await get(state.draftRef),calls=[];
const run={readArtifact:get,requestDecision:async a=>calls.push({kind:'decision',a}),
  requestStrategicComparisonDesignReview:async a=>calls.push({kind:'review',a})};
const out=await fs.mkdtemp(root+'/build/slice272-committed-declaration-return-c12-');
const report={sourceRevision:4,providerCalls:0,nativeActions:0,originalWrites:0,checks:[]};
try{
  assert.equal(draft.revision,4);
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
  const next=await progressRosterProductComparisonV1({run,state,draft,cycle,allowDecision:true});
  assert.equal(calls[0]?.kind,'decision','the unchanged claimed repair must return to its author before buying another identical review');
  assert.equal(calls.length,1);assert.deepEqual(next.scheduled,[calls[0].a.id]);
  const repair=calls[0].a.inputs.actualPlanChangeRepair.value;
  assert.equal(repair.unchangedClaims[0].intentPath,'/counterResponses/2');
  assert.equal(repair.historyReset,false);assert.equal(repair.reapplyMutation,false);
  assert.equal(calls[0].a.inputs.previousAuthorDecision.id,'role:'+repair.sourceWorkId);
  const pending=structuredClone(state);pending.work.push({id:calls[0].a.id,role:'roster_workflow_strategy_decision',
    status:'ready',bindings:state.scope,inputs:calls[0].a.inputs});
  const again=await progressRosterProductComparisonV1({run,state:pending,draft,cycle,allowDecision:true});
  assert.deepEqual(again.scheduled,[]);assert.equal(calls.length,1);
  report.checks.push('actual r4 false repair returns once with exact current values and original decision; no replay/review loop');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),raw);report.status='passed';
}catch(error){report.status='failed';report.error=error.message;process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
