// TG07 concrete gap: one weapon probability cannot represent a chosen complete
// ranged activation. Restore the already verified common scene; no Provider,
// room service, old workflow mutation or new hypothetical placement selection.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {Session} from 'node:inspector';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import * as native from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=path.join(root,'build/slice272-comparison-product-step-c12-TuWd9D');
const out=await fs.mkdtemp(path.join(root,'build/slice272-ranged-activation-c12-'));
const report={status:'started',providerCalls:0,productionWrites:0,trainingTruth:false,checks:[]};
console.log(JSON.stringify({out,status:'started'}));
try {
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:path.resolve(root,'../..')});
  const bundle=createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset});
  const pinned=JSON.parse(gunzipSync(await fs.readFile(path.join(root,'build/slice272-product-generation-v645-E7Jbhw/workspace/laboratory-sources/af0b117b8c2659d9a2113971e7d98fd39a7d1c1f4f7ba67a911c67c4e2bbba72.json.gz'))));
  const authority=pinned.authority;
  const rulesRuntime=createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(authority.state)})});
  const lab=createPregameSceneLaboratoryV1({laboratoryId:'ticket27-s271-roster-workspace-lab',sourceState:authority.state,
    sourceRoomRef:{roomId:pinned.scope.construction.roomId,stateRevision:0},rulesRuntime,
    armyBuilderPort:createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:bundle}),matchBinding:authority.matchBinding});
  let memory=new Map(JSON.parse(gunzipSync(await fs.readFile(path.join(source,'new-artifacts.json.gz')))));
  const formation=memory.get('eed7c7cea81e1b2c44ef420040f2a286b8bb5e08027c8e68c03e063fe4bf67ac');
  const window=memory.get('8b299f05c71885085e8415624d609ecf42a82f346180540e7f01de0b7ff33384');
  memory=null;
  lab.restoreFormationSelectionBranch({receipt:formation.receipt,base:formation.request.base});
  lab.restoreHypotheticalBranch({receipt:window.receipt,spec:window.request.spec,base:window.request.base});
  const state=lab.captureComparisonSnapshot({base:{kind:'branch',branchStateHash:window.receipt.branchStateHash}}).state;
  const before=hash(state);
  assert.equal(before,'45b57c7956bed8feed2621b4da43ba1cf238bc580ca3bdd989f77bc7a32dc4ed');
  report.sourceStateHash=before;report.terrainRows=state.board.terrain.length;
  const batch=native.createOfficialSelectedRosterRangedQueryBatchV1(state,{sideKey:'player1'});
  const domains=batch.enumeration.parameterDomains;
  const rifle=domains.find(d=>d.pieceId==='marine-1'&&d.weaponName==='C-14 rifle');
  const agg=domains.find(d=>d.pieceId==='marine-1'&&d.weaponName==='AGG-12');
  const rocket=domains.find(d=>d.pieceId==='marine-1'&&d.weaponName==='Rocket Launcher');
  assert(rifle&&agg&&rocket,'Use actual saved-scene weapon domains, not invented profiles');
  const parameters={targetUnitId:'player2-corpser'};
  if(process.argv[3]==='--performance') {
    const {estimateStarcraftTmgRangedActivationV1:estimate}=await import('../packages/online-agent-session/ranged-activation-probability-runtime-v1.mjs');
    const session=new Session();session.connect();
    const post=(method,params={})=>new Promise((resolve,reject)=>session.post(method,params,(error,value)=>error?reject(error):resolve(value)));
    let coverage;
    try {
      await post('Profiler.enable');await post('Profiler.startPreciseCoverage',{callCount:true,detailed:true});
      report.timings=[];
      for(const pieceId of ['marine-1','goliath-1']) {
        const selected=pieceId==='marine-1'?[rifle,agg,rocket]:domains.filter(d=>d.pieceId===pieceId&&d.profileKey)
          .sort((a,b)=>(a.weaponName==='Autocannon'?-1:b.weaponName==='Autocannon'?1:a.profileKey.localeCompare(b.profileKey)));
        const expectedName=pieceId==='marine-1'?'marine-full-sequence':'goliath-full-sequence';
        const expected=JSON.parse(await fs.readFile(path.join(path.dirname(path.resolve(process.argv[2])),expectedName+'.json'),'utf8'));
        const started=performance.now();
        const result=await estimate({state,sideKey:'player1',pieceId,sampleCount:1,seed:'tg07-contract-proof',
          precisionPolicy:'maximize_hits',reactionPolicy:'pass_all_optional',finishPolicy:'finish_after_list',
          casualtyPolicy:{kind:'ordered_model_ids',byTarget:{'player2-corpser':state.pieces.find(p=>p.id==='player2-corpser').models.map(m=>m.id)}},
          steps:selected.map(d=>({profileKey:d.profileKey,parameters}))});
        report.timings.push({pieceId,elapsedMs:performance.now()-started});
        assert.deepEqual(result,expected,'Every sample, state hash, native outcome and policy unchanged');
        report.checks.push(pieceId+' complete result equals saved baseline');
      }
      coverage=await post('Profiler.takePreciseCoverage');
    } finally {await post('Profiler.stopPreciseCoverage');session.disconnect();}
    const entry=coverage.result.find(x=>x.url.endsWith('/official-selected-roster-ranged-action-runtime-v1.mjs'));
    report.casualtyMenuBuilds=entry.functions.find(f=>f.functionName==='casualtyChoiceDomain')?.ranges[0]?.count??0;
    assert.equal(report.casualtyMenuBuilds,0,'QUERY_REBUILDS_UNUSED_CASUALTY_STRATEGY_MENU');
    report.checks.push('no unused casualty UI strategy menus; original source unchanged');
    assert.equal(hash(state),before);report.status='passed';
    report.boundary='Exact saved query output equality; no strategic claim, profiling timings include coverage overhead';
  } else if(process.argv[3]==='--product') {
    // Separate gate for the newly exposed shared query path. Do not replay the
    // already passed native/sequence tests when checking this integration seam.
    const args={pieceId:'marine-1',sampleCount:1,seed:'tg07-contract-proof',
      precisionPolicy:'maximize_hits',reactionPolicy:'pass_all_optional',finishPolicy:'finish_after_list',
      casualtyPolicy:{kind:'ordered_model_ids',byTarget:{'player2-corpser':state.pieces.find(p=>p.id==='player2-corpser').models.map(m=>m.id)}},
      steps:[rifle,agg,rocket].map(d=>({profileKey:d.profileKey,parameters}))};
    const query={queryId:'tg07-shared-product-entry',seatKey:'player1',
      base:{kind:'branch',branchStateHash:before},queryKind:'ranged_activation_probability',arguments:args};
    const receipt=await lab.querySpatial(query);
    await fs.writeFile(path.join(out,'product-query.json'),JSON.stringify(receipt,null,2));
    assert.equal(receipt.resultStatus,'ok',receipt.unknownReason);
    assert.equal(receipt.queryReceipt.result.status,'complete');
    assert.equal(receipt.queryReceipt.result.sourceStateHash,before);
    const previous=JSON.parse(await fs.readFile(path.join(path.dirname(path.resolve(process.argv[2])),'marine-full-sequence.json'),'utf8'));
    assert.deepEqual(receipt.queryReceipt.result,previous,'Product route preserves all original native samples and meaning');
    const rejected=await lab.querySpatial({...query,queryId:'tg07-reject-caller-state',arguments:{...args,state:{pieces:[]}}});
    assert.equal(rejected.resultStatus,'unknown');
    assert.equal(rejected.unknownReason,'RANGED_ACTIVATION_QUERY_ARGUMENTS_INVALID');
    await fs.writeFile(path.join(out,'product-invalid-query.json'),JSON.stringify(rejected,null,2));
    report.checks.push('shared scene/Lab product query equals actual native result', 'caller state injection rejected');
    report.status='passed';report.boundary='Product query only; owner consumption, higher-precision comparison and performance remain pending';
  } else {
  const work=batch.previewWork(rifle,parameters);
  assert.equal(typeof work.applyChance,'function','TG07_MISSING_NATIVE_PREPARED_TRANSITION_FOR_SEQUENTIAL_PROBABILITY');
  let prior=null;
  if(process.argv[2]) {
    prior=JSON.parse(await fs.readFile(path.resolve(process.argv[2]),'utf8'));
    assert.equal(prior.sourceStateHash,before);
    assert(prior.checks.includes('prepared transition equals public Native Apply: miss and hit, full states/events'));
    report.reusedPassedPrefix=path.relative(root,path.resolve(process.argv[2]));
  } else {
    for(const face of [1,6]) {
      const options={chanceReveals:Array(work.preview.chance.count).fill(face)};
      assert.deepEqual(work.applyChance(options),native.applyOfficialSelectedRosterRangedActionV1(state,work.preview.action,options));
    }
  }
  report.checks.push('prepared transition equals public Native Apply: miss and hit, full states/events');
  const {estimateStarcraftTmgRangedActivationV1:estimate}=await import('../packages/online-agent-session/ranged-activation-probability-runtime-v1.mjs');
  const target=state.pieces.find(p=>p.id==='player2-corpser');
  const input={state,sideKey:'player1',pieceId:'marine-1',sampleCount:12,seed:'tg07-contract-proof',
    precisionPolicy:'maximize_hits',reactionPolicy:'pass_all_optional',finishPolicy:'finish_after_list',
    casualtyPolicy:{kind:'ordered_model_ids',byTarget:{[target.id]:target.models.map(m=>m.id)}},
    steps:[rifle,agg].map(d=>({profileKey:d.profileKey,parameters}))};
  const started=Date.now();
  const observeProgress=event=>console.log(JSON.stringify(event));
  const priorSequence=prior?.checks.includes('actual C14 then AGG uses surviving state, five rifle models plus specialist, not independent sums');
  const result=priorSequence
    ?JSON.parse(await fs.readFile(path.join(path.dirname(path.resolve(process.argv[2])),'marine-sequence.json'),'utf8'))
    :await estimate(input,{observeProgress});
  if(priorSequence)report.reusedPassedSequence=path.relative(root,path.dirname(path.resolve(process.argv[2])));
  else await fs.writeFile(path.join(out,'marine-sequence.json'),JSON.stringify(result,null,2));
  assert.equal(result.status,'complete');
  assert.equal(result.distribution.exact,false);
  assert.equal(result.samples.length,12);
  assert(result.samples.every(s=>s.steps[0].eligibleAttackerModelIds.length===5));
  assert(result.samples.every(s=>s.steps[1].status==='target_destroyed'||s.steps[1].eligibleAttackerModelIds.length===1));
  report.checks.push('actual C14 then AGG uses surviving state, five rifle models plus specialist, not independent sums');
  // Frozen data declares Rocket Launcher Sidearm. The previous fixture wrongly
  // expected it to be forbidden after C14. Preserve that failed assertion; do
  // not change Native rules to match the fixture. Verify the actual full trio.
  const fullMarine=await estimate({...input,sampleCount:1,steps:[rifle,agg,rocket].map(d=>({profileKey:d.profileKey,parameters}))},{observeProgress});
  await fs.writeFile(path.join(out,'marine-full-sequence.json'),JSON.stringify(fullMarine,null,2));
  assert.equal(fullMarine.status,'complete');
  assert.equal(fullMarine.samples[0].steps[2].status,'resolved');
  report.checks.push('Rocket Sidearm remains available after ordinary/specialist batches');
  await assert.rejects(()=>estimate({...input,steps:[rifle,rifle].map(d=>({profileKey:d.profileKey,parameters}))}),/EXPLICIT_UNIQUE_PROFILE_SEQUENCE_REQUIRED/);
  const autocannon=domains.find(d=>d.pieceId==='goliath-1'&&d.weaponName==='Autocannon');
  assert(autocannon);
  // An observed domain from another unit cannot be substituted into this unit.
  const invalid=await estimate({...input,sampleCount:1,steps:[rifle,autocannon].map(d=>({profileKey:d.profileKey,parameters}))},{observeProgress});
  await fs.writeFile(path.join(out,'invalid-sequence.json'),JSON.stringify(invalid,null,2));
  assert.equal(invalid.status,'incomplete');
  assert.equal(invalid.estimates,null);
  assert.equal(invalid.failures[0].code,'RANGED_ACTIVATION_PROFILE_UNAVAILABLE');
  report.checks.push('repeated profile rejected; other-unit weapon is incomplete, never zero or a mean');
  const goliath=domains.filter(d=>d.pieceId==='goliath-1'&&d.profileKey)
    .sort((a,b)=>(a.weaponName==='Autocannon'?-1:b.weaponName==='Autocannon'?1:a.profileKey.localeCompare(b.profileKey)));
  assert.equal(goliath.length,4);
  const fullGoliath=await estimate({...input,pieceId:'goliath-1',sampleCount:1,steps:goliath.map(d=>({profileKey:d.profileKey,parameters}))},{observeProgress});
  await fs.writeFile(path.join(out,'goliath-full-sequence.json'),JSON.stringify(fullGoliath,null,2));
  assert.equal(fullGoliath.status,'complete');
  report.checks.push('Goliath actual ordinary plus three Sidearm profiles evaluated in one activation');
  assert.equal(hash(state),before);
  report.checks.push('original scene unchanged');
  report.status='passed';report.elapsedMs=Date.now()-started;report.estimates=result.estimates;
  report.boundary='12 deterministic samples prove engineering only, not strategic superiority or threshold confidence; not wired into owner yet';
  }
} catch(error) {report.status='failed';report.error={code:error.code??null,message:error.message,stack:error.stack?.split('\n').slice(0,7)};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
