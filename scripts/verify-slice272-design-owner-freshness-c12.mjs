// Actual145: the earlier139 owner request is consumed before the new rejected
// preflight can return to its owner. Reproduce public scheduling, not a prompt.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolveRosterComparisonDesignRequestV1} from '../packages/roster-strategist/roster-comparison-redesign-v1.mjs';
import {createRosterDecisionWorkflowV1} from '../packages/roster-strategist/roster-decision-workflow-v1.mjs';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=process.cwd(),base=root+'/build/slice272-native-design-owner-c12-FgFdWQ';
const directory=base+'/workspace/decision-workflows/native-design-owner-c12';
const raw=await fs.readFile(directory+'/workflow.json','utf8'),actual=JSON.parse(raw);
const final=JSON.parse(await fs.readFile(base+'/result-145.json','utf8'));
const prior=JSON.parse(await fs.readFile(base+'/result-135.json','utf8'));
const newId=final.cycle.id+':purpose:v19';
const out=await fs.mkdtemp(root+'/build/slice272-design-owner-freshness-c12-');
const report={providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
const get=ref=>fs.readFile(directory+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
try{
  const queued=actual.work.find(w=>w.id===newId);
  assert.equal(queued.status,'ready');assert.equal(queued.resultRef,null);
  assert.ok(!queued.operationState?.calls?.length&&!queued.operationState?.pending);
  const before=structuredClone(actual);before.work=before.work.filter(w=>w.id!==newId);
  before.events=before.events.filter(e=>!e.workIds?.includes(newId));
  const stale=await resolveRosterComparisonDesignRequestV1({state:before,cycle:final.cycle,readArtifact:get});
  assert.equal(stale,null,'a decision that only received135 cannot bypass the later145 rejection');
  report.checks.push('actual139 authorization cannot bypass actual145 owner findings');
  const onlyPrior=structuredClone(before);
  onlyPrior.work=onlyPrior.work.filter(w=>!w.id.includes(':decision-value-v'));
  const original=await resolveRosterComparisonDesignRequestV1({state:onlyPrior,cycle:prior.cycle,readArtifact:get});
  assert.equal(original?.authorWorkId,queued.comparisonRedesignOf,'unchanged135 authorization remains usable');
  report.checks.push('same-source valid authorization is not globally invalidated');
  // Verify the public state-machine recovery on the actual mistakenly queued
  // work. The storage clone is in memory; all real files remain immutable.
  let memory=structuredClone(actual);const payloads=new Map();
  const store={load:async()=>structuredClone(memory),save:async state=>{memory=structuredClone(state);},
    get:async ref=>payloads.has(ref)?structuredClone(payloads.get(ref)):get(ref),
    put:async value=>{const ref=createHash('sha256').update(JSON.stringify(value)).digest('hex');payloads.set(ref,structuredClone(value));return ref;}};
  const core=await createRosterDecisionWorkflowV1({store,execute:()=>{throw Error('NO_EXECUTION_ALLOWED');}});
  const recovered=await core.dispatch({type:'reconcile_comparison_authorizations'});
  assert.deepEqual(recovered.retired,[newId]);
  const after=await core.inspect();
  assert.equal(after.work.find(w=>w.id===newId).status,'superseded');
  assert.equal(after.work.find(w=>w.id===newId).comparisonAuthorizationSuperseded.reviewResultRef,final.reviewResultRef);
  assert.equal(after.draftRef,actual.draftRef);
  assert.equal(after.draftRevision,actual.draftRevision);
  const draft=await get(after.draftRef);
  const cycle=await assessRosterProductHypothesisCycleV1({state:after,draft,readArtifact:store.get});
  assert.equal(cycle.comparisonPurposeWorkId,final.cycle.comparisonPurposeWorkId,'retired unissued design cannot hide current rejected purpose');
  const scheduled=[];
  const run={readArtifact:store.get,requestDecision:async input=>scheduled.push(input)};
  const next=await progressRosterProductComparisonV1({run,state:after,draft,cycle,allowDecision:true});
  assert.deepEqual(next.scheduled,[final.cycle.comparisonPreflightWorkId+':strategic-scope:decision']);
  assert.equal(scheduled[0].inputs.comparisonOwnerReturn.value.reviewResultRef,final.reviewResultRef);
  assert.ok(scheduled[0].inputs.comparisonOwnerReturn.value.findings.some(c=>c.checkId==='decision_opportunity_cost'));
  const again=await core.dispatch({type:'reconcile_comparison_authorizations'});
  assert.deepEqual(again.retired,[],'cold reconciliation does not reset or repeat work');
  report.checks.push('actual unissued19 retired with provenance;145 goes to strategic owner, not design',
    'draft/old calls retained; repeated reconciliation is idempotent');
  assert.equal(await fs.readFile(directory+'/workflow.json','utf8'),raw);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
