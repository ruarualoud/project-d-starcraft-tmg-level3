// Actual design v3 says small Raptor while the immutable enemy is large.
// Its model preflight nevertheless says supported. Exercise the product gate.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const dir=root+'/build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7';
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=ref=>fs.readFile(dir+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const draft=await get(state.draftRef);
const out=await fs.mkdtemp(root+'/build/slice272-participant-preflight-c12-');
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const cycle=await assessRosterProductHypothesisCycleV1({state,draft,readArtifact:get});
  assert.equal(cycle.comparisonDesignRevision,3);
  assert.equal(cycle.comparisonPreflightAccepted,false,'model approval wrongly overrides the incompatible frozen enemy');
  assert.equal(cycle.comparisonParticipantCheck.status,'mismatch');
  const diagnostic=cycle.comparisonParticipantCheck;
  assert.equal(diagnostic.arms.length,2);
  assert.ok(diagnostic.arms.every(a=>a.error.detail.differences.some(d=>d.unitInstanceId==='player2-raptor'
    &&d.field==='compositionKind'&&d.expected==='small'&&d.actual==='large')));
  report.checks.push('actual approved preflight cannot release either mismatched enemy arm');
  const {assessRosterComparisonParticipantPreflightV1,blockedRosterComparisonWorkIdsV1}=await import('../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs');
  const purpose=state.work.find(w=>w.id===cycle.comparisonPurposeWorkId);
  const raw=await get(purpose.resultRef),edited=copy(raw);
  for(const arm of ['current','alternative'])edited.value.proposals[0].comparisonPurpose.participantConfigurationsByArm[arm]
    .find(u=>u.unitInstanceId==='player2-raptor').compositionKind='large';
  const readFixed=ref=>ref===purpose.resultRef?copy(edited):get(ref);
  const fixed=await assessRosterComparisonParticipantPreflightV1({state,work:purpose,readArtifact:readFixed});
  assert.equal(fixed.status,'matched');assert.equal(fixed.alternativeLegalityChecked,false);
  assert.equal(fixed.prosePremisesChecked,false); // fixing a selector does NOT verify old 12-model prose
  for(const mutate of [s=>s.scope.army='other',s=>s.evidence=s.evidence.filter(e=>e.id!==purpose.inputs.frozenParticipantSource.id)]){
    const changed=copy(state);mutate(changed);
    assert.notEqual((await assessRosterComparisonParticipantPreflightV1({state:changed,work:purpose,readArtifact:readFixed})).status,'matched');
  }
  report.checks.push('matching selectors allow a declared own counterfactual, not its legality/prose; missing or stale source cannot pass');
  const blocked=await blockedRosterComparisonWorkIdsV1({state,readArtifact:get});
  assert.ok(blocked.includes(cycle.comparisonExperimentId),'already queued study must not slip through advance');
  const queued=[];
  const next=await progressRosterProductComparisonV1({run:{readArtifact:get,requestStrategicComparisonDesign:async x=>queued.push(x)},state,draft,cycle,allowDecision:true});
  assert.deepEqual(next.scheduled,[cycle.id+':purpose:v4']);assert.equal(queued.length,1);
  assert.deepEqual(queued[0].participantDiagnostic,diagnostic);assert.equal(queued[0].previousPurposeWorkId,purpose.id);
  const modern=copy(state);modern.work.find(w=>w.id===purpose.id).participantContractVersion=1;
  const modernCycle=await assessRosterProductHypothesisCycleV1({state:modern,draft,readArtifact:get});
  const repeated=[];
  assert.deepEqual((await progressRosterProductComparisonV1({run:{readArtifact:get,requestStrategicComparisonDesign:async x=>repeated.push(x)},
    state:modern,draft,cycle:modernCycle,allowDecision:true})).scheduled,[]);
  assert.equal(repeated.length,0,'source-fix allowance must not renew under the repaired contract');
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('existing study held; old false approval gets one explicit design correction; current-contract failure cannot mint another recovery');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
