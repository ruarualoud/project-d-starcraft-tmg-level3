// Concrete C12 bug: the saved Kinetic Foam arm selected +1 HP but Native used 5.
// Read-only production inputs; fixed dice are test stimuli, not game history.
import fs from 'node:fs/promises';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {createPregameSceneLaboratoryV1} from '../packages/roster-strategist/pregame-scene-laboratory-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV1} from '../packages/product-composition/official-current-product-match-runtime-v1.mjs';
import {createOfficialCurrentProductMatchRuntimeV6} from '../packages/product-composition/official-current-product-match-runtime-v6.mjs';
import {createOfficialUnitCompositionUpgradeDataBundleV1} from '../packages/source-data/official-unit-composition-upgrade-data-bundle-v1.mjs';
import {createOfficialArmyBuilderQueryPortV1} from '../packages/roster-strategist/army-builder-query-port-v1.mjs';
import {loadOfficialDevelopmentTrancheSourceLockFixtureV1} from './support/official-development-tranche-source-lock-fixture-v1.mjs';
import {enumerateOfficialSelectedRosterMeleeActionsV1,createOfficialSelectedRosterMeleeChanceResolverV1,
  applyOfficialSelectedRosterMeleeActionV1} from '../packages/product-composition/official-selected-roster-melee-action-runtime-v1.mjs';
import {projectOfficialCharacteristicStatusFamilyModifiersV1,createOfficialCharacteristicStatusFamilyAdapterV1,
  resolveOfficialEffectiveCombatProfileV1} from '../packages/product-composition/official-characteristic-status-family-adapter-v1.mjs';
import * as ranged from '../packages/product-composition/official-selected-roster-ranged-action-runtime-v1.mjs';
import {composeOfficialCurrentProductActionRuntimeV1} from '../packages/product-composition/official-current-product-action-runtime-composition-v1.mjs';
import {auditOfficialCurrentProductDataWiringV1} from '../packages/product-composition/official-current-product-data-wiring-audit-v1.mjs';

const root=process.cwd(),run=path.join(root,'build/slice272-product-generation-v645-UqljZ4');
const dir=path.join(run,'workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const bytes=await fs.readFile(dir+'/workflow.json','utf8'),workflow=JSON.parse(bytes);
const get=async ref=>JSON.parse(await fs.readFile(dir+'/artifacts/'+ref+'.json','utf8'));
const remainingOnly=process.argv.includes('--remaining-consumers-only');
const report={status:'running',providerCalls:0,productionWrites:0,trainingTruth:false,
  source:'Actual B baseline 3bece944 / Kinetic Foam candidate fcfdc9a4',remainingOnly,observations:[]};
try {
  const baseline=(await get('3bece9446b6baf3adb7f8a23373a5f06d0ebd44cab80fa2607b03d41fb7547e5')).value;
  const candidate=await get('fcfdc9a466c4931041a5c04c879c5863d2f776f118497d360d50591d320752af');
  const paired=(await get('76eca150cf714c73f62efc91e79b0ee41c2a2411c7abc36b7e61abac0c36556e')).value;
  const sources=new Map();
  for(const file of await fs.readdir(run+'/workspace/laboratory-sources'))if(file.endsWith('.json.gz')) {
    const source=JSON.parse(gunzipSync(await fs.readFile(run+'/workspace/laboratory-sources/'+file)));
    sources.set(hash(source.authority.state),source.authority);
  }
  const {fixtureRoot}=JSON.parse(await fs.readFile(root+'/build/ticket-23-three-arm-performance-baseline-20261010-v1/common-v79-plan-recovery-config.private.json','utf8'));
  const fixture=await loadOfficialDevelopmentTrancheSourceLockFixtureV1({root:fixtureRoot});
  const builder=createOfficialArmyBuilderQueryPortV1({unitCompositionUpgradeDataBundle:createOfficialUnitCompositionUpgradeDataBundleV1({dataset:fixture.dataset})});
  const makeLab=d=>{const authority=sources.get(d.sourceStateHash);assert(authority,'Saved source required');
    return createPregameSceneLaboratoryV1({laboratoryId:d.laboratoryId,sourceRoomRef:d.sourceRoomRef,
      sourceState:authority.state,matchBinding:authority.matchBinding,armyBuilderPort:builder,
      rulesRuntime:createOfficialCurrentProductMatchRuntimeV6({legacyRuntime:createOfficialCurrentProductMatchRuntimeV1({dataset:fixture.dataset,state:structuredClone(authority.state)})})});};
  if(remainingOnly) {
    // Newly affected consumers only. Do not rerun the already-passed melee gate.
    for(const [index,descriptor] of [baseline.receipt,paired.receipt].entries()) {
      const authority=sources.get(descriptor.sourceStateHash),sourceHash=hash(authority.state),hp=5+index;
      const setup=composeOfficialCurrentProductActionRuntimeV1({dataset:fixture.dataset,state:structuredClone(authority.state)}).state;
      const reserve=setup.pieces.find(p=>p.id==='marauder-1');
      assert.equal(reserve.isInReserves,true);assert(reserve.models.every(m=>m.remainingWounds===hp));
      const audit=auditOfficialCurrentProductDataWiringV1(setup);
      assert(!JSON.stringify(audit).includes('remainingWounds'), 'No wound mismatch in actual setup audit');
      const lab=makeLab(descriptor);
      const branch=lab.runScenarioBranch({branchId:'effective-hp-ranged-'+index,spec:{kind:'hypothetical_geometry',
        phase:'assault',activeSideKey:'player2',clearTerrain:true,isolateToPlacedPieces:true,
        placements:[{pieceId:'marauder-1',modelPositions:[
          {modelId:'marauder-1-model-1',xInches:12,yInches:10},
          {modelId:'marauder-1-model-2',xInches:12,yInches:14.5}]},
          {pieceId:'player2-hydralisk',modelPositions:[
            {modelId:'player2-hydralisk-model-1',xInches:5,yInches:10},
            {modelId:'player2-hydralisk-model-2',xInches:5,yInches:14.5}]}]}});
      assert(branch.hypotheticalPlacementAssessment.units.every(u=>u.resultStatus==='ok'),
        JSON.stringify(branch.hypotheticalPlacementAssessment));
      const state=lab.captureComparisonSnapshot({base:{kind:'branch',branchStateHash:branch.branchStateHash}}).state;
      const domain=ranged.enumerateOfficialSelectedRosterRangedActionsV1(state,{sideKey:'player2',includeDisabled:true})
        .parameterDomains.find(d=>d.pieceId==='player2-hydralisk'&&d.parameterSchema.targetUnitId.enum.includes('marauder-1'));
      assert(domain,'Frozen Hydralisk must have a real ranged domain against Marauder');
      const preview=ranged.previewOfficialSelectedRosterRangedActionV1(state,domain,{targetUnitId:'marauder-1'});
      const resolver=ranged.createOfficialSelectedRosterRangedChanceResolverV1(state,preview.action);
      // All ones is a legal deterministic no-hit observation, not a chosen game outcome.
      const dice=Array(preview.chance.count).fill(1),chance=resolver({chanceReveals:dice});
      assert.equal(chance.context.targetProfile.hitPoints,hp);
      const selection=chance.casualtyDomain.legalSelections[0];assert(selection);
      const applied=ranged.applyOfficialSelectedRosterRangedActionV1(state,preview.action,
        {chanceReveals:dice,casualtySelectionHash:selection.selectionHash});
      const target=applied.state.pieces.find(p=>p.id==='marauder-1');
      assert.equal(target.currentModels,2);assert.equal(target.damageMarker,0);
      assert(target.models.every(m=>m.remainingWounds===hp));

      // Same real cards and payment menu; only phase and prior damage are explicit
      // test assumptions. Test the cap, not a fabricated resource/ability receipt.
      const stim=structuredClone(state);stim.phase='movement';stim.activeSideKey='player1';
      const actor=stim.pieces.find(p=>p.id==='marauder-1');actor.damageMarker=hp-2;
      const adapter=createOfficialCharacteristicStatusFamilyAdapterV1(stim.officialCharacteristicStatusFamilySourceBundle);
      const options=adapter.legalSpace(stim,{sideKey:'player1',includeDisabled:true});
      const sd=options.parameterDomains.find(d=>d.pieceId===actor.id&&d.abilityName==='Stimpack');
      assert(sd,JSON.stringify({missing:'Marauder Stimpack',disabled:options.candidates.filter(d=>d.pieceId===actor.id)}));
      const sp=adapter.preview(stim,{domain:sd,parameters:{activeUnitId:actor.id,
        paymentCardInstanceIds:sd.parameterSchema.paymentCardInstanceIds.enum[0]}});
      const sa=adapter.apply(stim,{action:sp.action}),after=sa.state.pieces.find(p=>p.id===actor.id);
      assert.equal(after.damageMarker,hp-1);assert.equal(after.currentModels,2);
      if(index)assert.equal(after.models[0].remainingWounds,1);
      assert.equal(resolveOfficialEffectiveCombatProfileV1(sa.state,after).hitPoints,hp);
      report.observations.push({arm:index?'Kinetic Foam':'Laser Targeting Systems',setupHP:reserve.models.map(m=>m.remainingWounds),
        rangedQueryHP:chance.context.targetProfile.hitPoints,rangedApplyHP:target.models.map(m=>m.remainingWounds),
        stimpackPriorDamage:hp-2,stimpackPostDamage:after.damageMarker,sourceUnchanged:hash(authority.state)===sourceHash});
      assert.equal(hash(authority.state),sourceHash);
    }
  } else {
  const reference=makeLab(baseline.receipt),alternative=makeLab(paired.receipt),saved=new Map();
  const toolWorkIds=new Set(workflow.work.filter(w=>w.role==='roster_workflow_tool').map(w=>w.id));
  for(const event of workflow.events.filter(e=>e.type==='result_saved'&&toolWorkIds.has(e.workId))) {
    const v=(await get(event.resultRef)).value;
    if(v?.contextRef==null&&v.receipt?.branchStateHash&&v.receipt.sourceStateHash===baseline.receipt.sourceStateHash)
      saved.set(v.receipt.branchStateHash,v);
  }
  const restored=new Set();
  async function restore(h) {if(restored.has(h))return;const v=saved.get(h);assert(v,'Missing saved branch '+h);
    if(v.request.base?.kind==='branch')await restore(v.request.base.branchStateHash);
    if(v.operation==='formation_scene')reference.restoreFormationSelectionBranch({receipt:v.receipt,base:v.request.base});
    else if(v.operation==='native_action')reference.restoreNativeActionBranch({receipt:v.receipt,base:v.request.base});
    else if(v.operation==='project_scene')reference.restoreProjectedScenarioBranch({receipt:v.receipt,base:v.request.base});
    else reference.restoreHypotheticalBranch({receipt:v.receipt,spec:v.request.spec,base:v.request.base});
    restored.add(h);
  }
  await restore(baseline.request.base.branchStateHash);
  alternative.restoreProjectedScenarioBranch({receipt:candidate.receipt.sceneProjectionReceipt,base:{kind:'source'}});
  const states=[reference.captureComparisonSnapshot({base:baseline.request.base}).state,
    alternative.captureComparisonSnapshot({base:{kind:'branch',branchStateHash:candidate.stateRef.stateHash}}).state];
  assert.deepEqual(states[0].board,states[1].board);
  for(const [index,state] of states.entries()) {
    const inputHash=hash(state),target=state.pieces.find(p=>p.id==='marauder-1');
    const modifiers=projectOfficialCharacteristicStatusFamilyModifiersV1(state.officialCharacteristicStatusFamilySourceBundle,state,{pieceId:target.id});
    assert.equal(modifiers.hitPointsModifier,index,'Selected real upgrade must be bound before reproduction');
    const domain=enumerateOfficialSelectedRosterMeleeActionsV1(state,{sideKey:'player2',includeDisabled:true}).parameterDomains
      .find(d=>d.actionType==='fight'&&d.pieceId==='player2-raptor'&&d.weaponName==='Claws');
    assert(domain,'Real Raptor fight domain required');
    const resolver=createOfficialSelectedRosterMeleeChanceResolverV1(state,domain,baseline.request.parameters);
    const chance=resolver.preview.action.meleePlan.fightChancePlan.chance;
    assert.deepEqual(chance.layout,{hit:8,surge:1,armour:8,evade:0});
    for(const damage of [5,6]) {
      const dice=[...Array(damage).fill(6),...Array(8-damage).fill(1),1,...Array(8).fill(1)];
      const row=resolver.resolve({chanceReveals:dice}).rows.find(r=>r.targetUnitId===target.id);
      const selection=row.casualtyDomain.legalSelections[0];assert(selection,'Native casualty selection required');
      const applied=applyOfficialSelectedRosterMeleeActionV1(state,resolver.preview.action,{chanceReveals:dice,
        casualtySelectionHashesByTarget:{[target.id]:selection.selectionHash}});
      const after=applied.state.pieces.find(p=>p.id===target.id);
      const observed={arm:index?'Kinetic Foam':'Laser Targeting Systems',modifier:modifiers.hitPointsModifier,
        fixedDamage:damage,effectiveHitPoints:row.targetProfile.hitPoints,
        casualtyCount:selection.casualtyModelIds.length,currentModels:after.currentModels,
        currentSupply:after.currentSupply,postDamageMarker:after.damageMarker,
        models:after.models.map(m=>({id:m.id,destroyed:m.isDestroyed,damage:m.damage,remainingWounds:m.remainingWounds}))};
      report.observations.push(observed);
      assert.equal(after.currentModels,2-selection.casualtyModelIds.length,'Query/Apply casualty agreement');
    }
    assert.equal(hash(state),inputHash,'No mutation of saved scene');
  }
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes,'Production workflow unchanged');
  assert.equal(report.observations.find(r=>r.arm==='Kinetic Foam').effectiveHitPoints,6,
    'Real selected Kinetic Foam +1 HP must reach Native probability AND Apply');
  for(const row of report.observations) {
    const hp=row.arm==='Kinetic Foam'?6:5,dead=Math.floor(row.fixedDamage/hp),remainder=row.fixedDamage%hp;
    assert.equal(row.casualtyCount,dead);assert.equal(row.postDamageMarker,remainder);
    const alive=row.models.filter(m=>!m.destroyed);assert.equal(alive[0].remainingWounds,hp-remainder);
  }
  }
  assert.equal(await fs.readFile(dir+'/workflow.json','utf8'),bytes,'Production workflow unchanged');
  report.status='passed';
} catch(error) {report.status='failed';report.error=error.stack;process.exitCode=1;}
const out=await fs.mkdtemp(root+'/build/slice272-effective-hp-c12-');
await fs.writeFile(out+'/result.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({out,...report}));
