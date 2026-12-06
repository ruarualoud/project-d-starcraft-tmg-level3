// Two captured C12 failures: impossible upgrade admitted by design preflight,
// and a truthful blocked return stuck citing failure diagnostics as measurements.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {assessRosterProductHypothesisCycleV1,progressRosterProductComparisonV1} from '../packages/roster-planning-workspace/roster-hypothesis-cycle-v1.mjs';
import {assessRosterComparisonParticipantPreflightV1} from '../packages/roster-strategist/roster-comparison-participant-preflight-v1.mjs';
import * as claims from '../packages/roster-strategist/roster-native-fact-claims-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
const root=path.resolve(import.meta.dirname,'..'),copy=structuredClone;
const bases={A:root+'/build/slice272-product-generation-v645-t3ajbN/workspace/decision-workflows/decision-462f5bda-8a48-4637-b720-e106a6d4edc0',
  B:root+'/build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7'};
const bytes=Object.fromEntries(await Promise.all(Object.entries(bases).map(async([k,v])=>[k,await fs.readFile(v+'/workflow.json','utf8')])));
const state=Object.fromEntries(Object.entries(bytes).map(([k,v])=>[k,JSON.parse(v)]));
const get=(key,ref)=>fs.readFile(bases[key]+'/artifacts/'+ref+'.json','utf8').then(JSON.parse);
const out=await fs.mkdtemp(root+'/build/slice272-design-diagnostics-c12-');
const report={providerCalls:0,nativeGameCalls:0,productionWrites:0,checks:[],failures:[]};
async function check(name,fn){try{await fn();report.checks.push(name);}catch(e){report.failures.push({name,message:e.message,stack:e.stack});}}
await check('B actual v4 cannot buy an innate ability; same Native selector rejects it before study',async()=>{
  const s=state.B,draft=await get('B',s.draftRef),readArtifact=ref=>get('B',ref);
  const purpose=s.work.find(w=>w.id==='product:strategy-hypothesis:v1:a8d913e6ec452ca2d6d6:purpose:v4');
  const result=await assessRosterComparisonParticipantPreflightV1({state:s,work:purpose,readArtifact});
  assert.equal(result.status,'mismatch','actual model-approved innate-as-upgrade design still passes');
  const arm=result.arms.find(a=>a.arm==='alternative');
  assert.equal(arm.error.code,'ARMY_BUILDER_CANDIDATE_UPGRADE_UNKNOWN');
  assert.equal(arm.error.detail,'army_units:marauder:Concussive Shells');
  assert.equal(result.alternativeLegalityChecked,false);
  const config=JSON.parse(await fs.readFile(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json','utf8'));
  const source=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:config.fixtureRoot});
  const port=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:source.dataset})});
  const candidate=copy(draft.candidateInput);
  candidate.units.find(u=>u.unitInstanceId==='marauder-1').upgrades=[{upgradeName:'Concussive Shells'}];
  const native=port.evaluateRosterCandidate(candidate);
  assert.equal(native.portErrorCode,arm.error.code);assert.equal(native.portErrorDetail,arm.error.detail);
  const original=await readArtifact(purpose.resultRef),changed=copy(original);
  changed.value.proposals[0].comparisonPurpose.participantConfigurationsByArm.alternative
    .find(u=>u.unitInstanceId==='marauder-1').upgrades=[{upgradeName:'Kinetic Foam'}];
  const legalRead=ref=>ref===purpose.resultRef?copy(changed):readArtifact(ref);
  assert.equal((await assessRosterComparisonParticipantPreflightV1({state:s,work:purpose,readArtifact:legalRead})).status,'matched');
  const cycle=await assessRosterProductHypothesisCycleV1({state:s,draft,readArtifact}),queued=[];
  assert.equal(cycle.comparisonPreflightAccepted,false);
  assert.equal(cycle.comparisonParticipantContractRepair,true);
  await progressRosterProductComparisonV1({run:{readArtifact,requestStrategicComparisonDesign:async x=>queued.push(x)},state:s,draft,cycle});
  assert.equal(queued.length,1);assert.equal(queued[0].designRevision,5);
  const modern=copy(s);modern.work.find(w=>w.id===purpose.id).participantContractVersion=2;
  const next=await assessRosterProductHypothesisCycleV1({state:modern,draft,readArtifact});
  assert.equal(next.comparisonParticipantContractRepair,false,'new contract cannot renew the source-fix grant');
});
await check('A failed queries get explicit diagnostic-only feedback, never Native facts or silent pointer repair',async()=>{
  const s=state.A,work=s.work.find(w=>w.id.endsWith('method:c44635edd3b4ec25'));
  const call=work.operationState.calls.at(-1),reply=await get('A',call.replyRef),request=await get('A',call.requestRef);
  const directory=s.evidence.map((e,i)=>({...e,number:i+1,validity:Object.entries(e.bindings??{}).every(([k,v])=>s.scope[k]===v)?'current':'stale'}));
  const args={lookup:n=>directory[n-1],lookupById:id=>directory.find(e=>e.id===id),readArtifact:ref=>get('A',ref),isRead:()=>true,currentScope:s.scope};
  const checked=await claims.verifyRosterNativeFactsV1({...args,conclusion:reply.output.conclusion});
  assert.equal(checked.errors.length,3);
  for(const error of checked.errors){
    const refreshed=await claims.refreshRosterNativeFactNavigationV1({error,directory,readArtifact:args.readArtifact,currentScope:s.scope});
    assert.equal(refreshed.sourceNavigation?.kind,'tool_outcome_diagnostic');
    assert.equal(refreshed.sourceNavigation.nativeFactEligible,false);
    assert.equal(refreshed.sourceNavigation.questionAnswered,false);
    assert.equal(refreshed.sourceNavigation.citeAs,'conclusion.evidenceNumbers_and_conditions');
    assert.ok(refreshed.sourceNavigation.diagnosticFields.length);
  }
  assert.equal(checked.facts.length,5); // four bounded-solver observations and the receipt identity remain exact.
  const corrected=copy(reply.output.conclusion);
  corrected.nativeFacts=corrected.nativeFacts.filter(f=>!checked.errors.some(e=>e.number===f.evidenceNumber&&e.pointer===f.pointer));
  assert.equal((await claims.verifyRosterNativeFactsV1({...args,conclusion:corrected})).errors.length,0);
  assert.deepEqual(corrected.evidenceNumbers,reply.output.conclusion.evidenceNumbers);
  assert.equal(corrected.status,'blocked'); // injected author response only; never written into the real Run.
  const recovery=await claims.projectRosterDiagnosticFeedbackRecoveryV1({state:s,work,reply,request,readArtifact:args.readArtifact});
  assert.equal(recovery?.repairKind,'tool_outcome_diagnostic_feedback');
  const newRequest=copy(request);
  newRequest.promptNodes.push({kind:'local_contract_feedback',errors:checked.errors.map(e=>({...e,sourceNavigation:{kind:'tool_outcome_diagnostic'}}))});
  assert.equal(await claims.projectRosterDiagnosticFeedbackRecoveryV1({state:s,work,reply,request:newRequest,readArtifact:args.readArtifact}),null);
  const invented=copy(corrected);invented.nativeFacts.push({evidenceNumber:339,pointer:'/receipt/queryReceipt/result/count',expectedValueJson:'0',purpose:'invented zero exposure'});
  assert.ok((await claims.verifyRosterNativeFactsV1({...args,conclusion:invented})).errors.length);
});
for(const [key,base]of Object.entries(bases))assert.equal(await fs.readFile(base+'/workflow.json','utf8'),bytes[key]);
report.status=report.failures.length?'failed':'passed';
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));if(report.failures.length)process.exitCode=1;
