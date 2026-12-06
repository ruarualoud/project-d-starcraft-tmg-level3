// Actual B design compares a Goliath with a Marine, one attacker per arm.
// The participant gate incorrectly required the union of changed actors in
// BOTH arms. Replay only that deterministic gate; never run a Native/model call.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'build/slice272-product-generation-v645-KWiKq4/workspace/decision-workflows/decision-ad60ef09-317a-43fa-9b1d-5606f02dd44f');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),state=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const work=state.work.find(w=>w.id==='product:strategy-hypothesis:v1:0b18afbeb1afdbfcc493:purpose:v1');
const reply=await get('341fd09d12b0cb136b85f903aedf05cff7b222cd4e62c32abb2be281e5384aa3');
const purpose=reply.output.proposals[0].comparisonPurpose;
const original=JSON.stringify(purpose);
// The caller already checks the design/owner policy. This seam deliberately
// tests participant identity, not the response's unresolved same-request refs.
const check=async(p=purpose,s=state)=>assessRosterComparisonDesignSubmissionV1({state:s,work,purpose:p,readArtifact:get,requireDecisionTest:false});
const out=await fs.mkdtemp(path.join(root,'build/slice272-arm-participants-c12-'));
const report={providerCalls:0,nativeCalls:0,productionWrites:0,checks:[]};
try{
  const actual=await check();
  assert.equal(actual.status,'matched','actual one-attacker-per-arm design was falsely rejected: '+JSON.stringify(actual.arms));
  assert.equal(actual.alternativeLegalityChecked,false);
  assert.equal(actual.prosePremisesChecked,false);
  assert.equal(actual.planApproved,false);
  report.checks.push('actual immutable B selectors pass, without approving Native legality or strategy');
  const cases=[
    ['v6 absent measured target',p=>p.participantConfigurationsByArm.alternative.pop(),'ROSTER_COMPARISON_MEASUREMENT_PARTICIPANT_MISSING'],
    ['declared actor absent from both arms',p=>p.decisionTest.executionQuestion.intervention.actorUnitIds.push('not-in-either-arm'),'ROSTER_COMPARISON_INTERVENTION_PARTICIPANT_MISSING'],
    ['no changed actor in one arm',p=>p.participantConfigurationsByArm.current.shift(),'ROSTER_COMPARISON_INTERVENTION_PARTICIPANT_MISSING'],
    ['placement still requires its actors in each arm',p=>p.decisionTest.executionQuestion.intervention.kind='placement_or_action','ROSTER_COMPARISON_INTERVENTION_PARTICIPANT_MISSING'],
    ['ability actor required in both arms',p=>p.decisionTest.executionQuestion.intervention={kind:'native_ability_use',actorUnitId:'player1-branch-a778b39cffc2',definitionId:'unused-in-this-gate',current:'use',alternative:'omit'},'ROSTER_COMPARISON_INTERVENTION_PARTICIPANT_MISSING'],
    ['current selection cannot resize itself',p=>p.participantConfigurationsByArm.current[0].compositionKind='large',null],
    ['opponent remains frozen',p=>p.participantConfigurationsByArm.alternative[1].compositionKind='large',null],
    ['invented opponent upgrade address rejected',p=>p.participantConfigurationsByArm.alternative[1].upgrades[0].purchasableUpgradeProfileId='not-a-real-upgrade',null],
  ];
  for(const [name,mutate,code]of cases){const p=structuredClone(purpose);mutate(p);const result=await check(p);
    assert.equal(result.status,'mismatch',name);if(code)assert.ok(result.arms.some(a=>a.error?.code===code),name+': '+JSON.stringify(result.arms));report.checks.push(name);}
  const together=structuredClone(purpose);
  together.participantConfigurationsByArm.current.splice(1,0,structuredClone(purpose.participantConfigurationsByArm.alternative[0]));
  together.participantConfigurationsByArm.alternative.splice(1,0,structuredClone(purpose.participantConfigurationsByArm.current[0]));
  assert.equal((await check(together)).status,'matched');
  report.checks.push('shared-actor same-scene comparisons remain valid');
  const stale=structuredClone(state);stale.scope.army='different';
  assert.notEqual((await check(purpose,stale)).status,'matched');
  const sourceRef=state.evidence.find(e=>e.id===work.inputs.frozenParticipantSource.id).artifactRef;
  const conflicting=await get(sourceRef);
  conflicting.upgradeIdentitySource.profiles.find(p=>p.recordKey==='army_units:marine').upgradeName='conflicting name';
  const conflict=await assessRosterComparisonDesignSubmissionV1({state,work,purpose,requireDecisionTest:false,
    readArtifact:ref=>ref===sourceRef?structuredClone(conflicting):get(ref)});
  assert.equal(conflict.reason,'comparison_upgrade_identity_source_conflict');
  assert.equal(JSON.stringify(purpose),original);
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes);
  report.checks.push('stale source rejected; original reply and production checkpoint unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
