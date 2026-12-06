// Reproduce real reply132: ID+name and name-only address the SAME frozen upgrade.
// Exercise the design admission and the shared execution selection checker.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {assessRosterComparisonDesignSubmissionV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import {checkRosterParticipantConfigurationV1,projectRosterParticipantSourceV2} from '../packages/roster-strategist/roster-participant-configuration-v1.mjs';
const root=new URL('../',import.meta.url).pathname;
const dir=root+'build/slice272-native-design-owner-c12-FgFdWQ';
const file=dir+'/workspace/decision-workflows/native-design-owner-c12/workflow.json';
const bytes=await fs.readFile(file,'utf8'),state=JSON.parse(bytes),copy=structuredClone;
const get=ref=>fs.readFile(dir+'/workspace/decision-workflows/native-design-owner-c12/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const work=state.work.find(w=>w.id.endsWith(':purpose:v18'));
const reply=JSON.parse(await fs.readFile(dir+'/reply-132.json','utf8'));
const purpose=reply.output.proposals[0].comparisonPurpose;
const original=JSON.stringify({purpose,state});
const source=await get(state.evidence.find(e=>e.id===work.inputs.frozenParticipantSource.id).artifactRef);
const menu=await get(state.evidence.find(e=>e.id==='product:builder-menu').artifactRef);
const profiles=menu.unitCandidates.flatMap(u=>u.purchasableUpgrades.map(p=>({...p,recordKey:u.recordKey})));
const out=await fs.mkdtemp(root+'build/slice272-selection-identity-c12-');
const report={providerCalls:0,nativeActions:0,productionWrites:0,checks:[]};
try{
  const admission=await assessRosterComparisonDesignSubmissionV1({state,work,purpose,readArtifact:get});
  assert.equal(admission.status,'matched','real132 equivalent selected upgrades wrongly sent to author correction');
  assert.equal(admission.planApproved,false);
  report.checks.push('actual132 both arms address the frozen selections; not a strategy/legality approval');
  const candidateInput={units:source.units.filter(u=>u.sourceKind==='selected_draft').map(u=>u.selection)};
  const projected=projectRosterParticipantSourceV2({candidateInput,ownSide:'player1',
    referenceArmyRecipes:{player2:{nativeCandidateInput:{units:source.units.filter(u=>u.sideKey==='player2').map(u=>u.selection)}}},
    upgradeProfiles:profiles,snapshot:{sourceStateHash:source.sourceStateHash,baseStateHash:source.baseStateHash,state:{pieces:[]}}});
  assert.ok(projected.upgradeIdentitySource?.profiles?.length,'actual laboratory projection must carry frozen alias authority');
  const check=units=>checkRosterParticipantConfigurationV1({operation:'scenario',candidateInput,participantSource:projected,
    scope:{participantUnitIds:units.map(u=>u.unitInstanceId),participantConfigurations:units}});
  const declared=purpose.participantConfigurationsByArm.current;
  assert.equal(check(declared).status,'matched');
  const idsOnly=copy(declared);for(const u of idsOnly)for(const x of u.upgrades)delete x.upgradeName;
  assert.equal(check(idsOnly).status,'matched');
  report.checks.push('execution checker resolves ID/name aliases from same frozen source; raw selections retained');
  for(const [label,mutate] of [
    ['wrong upgrade',u=>u[0].upgrades=[{upgradeName:'Grenades - Frag'}]],
    ['contradictory ID/name',u=>u[0].upgrades[0].upgradeName='Grenades - Frag'],
    ['unknown ID',u=>u[0].upgrades[0].purchasableUpgradeProfileId='not-a-profile'],
    ['changed nominated model',u=>u[0].upgrades[0].modelId='different-model'],
    ['changed enemy composition',u=>u.find(x=>x.unitInstanceId==='player2-raptor').compositionKind='small'],
  ]){const changed=copy(declared);mutate(changed);assert.throws(()=>check(changed),undefined,label);report.checks.push(label+' rejected');}
  const ambiguous=copy(projected);ambiguous.upgradeIdentitySource.profiles.push({...profiles.find(p=>p.upgradeName==='Combat Shield'),purchasableUpgradeProfileId:'duplicate-shield'});
  assert.throws(()=>checkRosterParticipantConfigurationV1({operation:'scenario',candidateInput,participantSource:ambiguous,
    scope:{participantUnitIds:declared.map(u=>u.unitInstanceId),participantConfigurations:declared}}));
  const noSource=copy(projected);delete noSource.upgradeIdentitySource;
  assert.throws(()=>checkRosterParticipantConfigurationV1({operation:'scenario',candidateInput,participantSource:noSource,
    scope:{participantUnitIds:declared.map(u=>u.unitInstanceId),participantConfigurations:declared}}));
  report.checks.push('ambiguous/missing alias authority is not guessed');
  assert.equal(JSON.stringify({purpose,state}),original);assert.equal(await fs.readFile(file,'utf8'),bytes);
  report.status='passed';
}catch(error){report.status='failed';report.error={message:error.message,stack:error.stack};process.exitCode=1;}
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
