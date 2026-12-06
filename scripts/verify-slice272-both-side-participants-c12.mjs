// Actual C12 B compared a 12-model ordinary Zergling premise against the frozen
// 18-model large Raptor. Reproduce the own-only configuration guard, then inject
// explicit right/wrong enemy selections. No game/model execution or source edit.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {OFFICIAL_STANDARD_2000_ROOM_RECIPES_V1 as recipes} from '../packages/product-composition/official-standard-room-factory-v1.mjs';
import * as participants from '../packages/roster-strategist/roster-participant-configuration-v1.mjs';
const root=path.resolve(import.meta.dirname,'..');
const run=path.join(root,'build/slice272-product-generation-v645-UqljZ4/workspace/decision-workflows/decision-a171b8e1-b2f6-480d-a74b-20cd9ea86ef7');
const original=await fs.readFile(path.join(run,'workflow.json'),'utf8'),state=JSON.parse(original);
const read=ref=>fs.readFile(path.join(run,'artifacts',ref+'.json'),'utf8').then(JSON.parse);
const draft=await read(state.draftRef);
const impact=(await read('a1c1dd2842e953514772c4827342533e1a8c8bb7ce666d4edadd8d55e3c81b98')).value;
const inspect=(await read('c71776035acaf247f2e83224671ef05187737ac5601f0ea89347153a77904985')).value;
const raptorRecipe=recipes.player2.units.find(unit=>unit.unitInstanceId==='player2-raptor');
const raptor={unitInstanceId:raptorRecipe.unitInstanceId,recordKey:raptorRecipe.recordKey,
  compositionKind:raptorRecipe.compositionKind,upgrades:raptorRecipe.upgradeNames.map(upgradeName=>({upgradeName}))};
const scope=structuredClone(impact.experimentOrigin),binding=structuredClone(scope.comparisonBinding);
// Explicit test assembly from current draft + unchanged frozen recipe and actual
// saved menu counts. This is a source-adapter fixture, NOT a new Native receipt.
const participantSource={schema:'roster_participant_source_v2',sourceStateHash:inspect.stateRef.sourceStateHash,
  baseStateHash:inspect.stateRef.stateHash,units:[...draft.candidateInput.units.map(selection=>({sideKey:'player1',selection})),
    {sideKey:'player2',selection:raptor}],sceneUnits:inspect.receipt.availableUnits.map(unit=>({unitId:unit.unitId,
      sideKey:unit.sideKey,onTable:unit.onTable,livingModelCount:unit.models.length,currentSupply:unit.currentSupply}))};
const out=await fs.mkdtemp(path.join(root,'build/slice272-both-side-participants-c12-'));
const report={status:'running',checks:[],providerCalls:0,nativeCalls:0,productionWrites:0};
const check=(s=scope,b=binding,source=participantSource)=>participants.checkRosterParticipantConfigurationV1({
  scope:s,binding:b,operation:'native_action',candidateInput:draft.candidateInput,participantSource:source});
try{
  assert.equal(inspect.receipt.availableUnits.find(unit=>unit.unitId===raptor.unitInstanceId).models.length,18);
  assert.throws(()=>check(),error=>error.code==='ROSTER_EXPERIMENT_PARTICIPANT_CONFIGURATION_REQUIRED'
    &&error.detail.requiredUnitIds.includes('player2-raptor'),
    'actual own-only declarations must not pass when the comparison also names an enemy');
  const declared=[...scope.participantConfigurations,raptor];
  const fullScope={...scope,participantConfigurations:declared},fullBinding={...binding,participantConfigurations:declared};
  const accepted=check(fullScope,fullBinding);
  assert.equal(accepted.status,'matched');assert.equal(accepted.configurationScope,'both_selected_armies');
  assert.equal(accepted.sceneParticipants.find(unit=>unit.unitId==='player2-raptor').livingModelCount,18);
  assert.equal(accepted.sceneAssumptionsChecked,false,'selected configuration is not proof of all prose premises');
  for(const patch of [{compositionKind:'small'},{recordKey:'army_units:zergling'}]){
    const wrong=declared.map(unit=>unit.unitInstanceId===raptor.unitInstanceId?{...unit,...patch}:unit);
    assert.throws(()=>check({...scope,participantConfigurations:wrong},{...binding,participantConfigurations:wrong}),
      error=>error.code==='ROSTER_EXPERIMENT_PARTICIPANT_CONFIGURATION_MISMATCH');
  }
  assert.throws(()=>check({...fullScope,participantUnitIds:[...fullScope.participantUnitIds,'not-a-unit']},fullBinding),
    error=>error.code==='ROSTER_EXPERIMENT_PARTICIPANT_UNKNOWN');
  assert.throws(()=>check(fullScope,fullBinding,null),error=>error.code==='ROSTER_EXPERIMENT_PARTICIPANT_SOURCE_REQUIRED');
  report.checks.push('actual omitted enemy rejected; explicit correct selection accepted; wrong kind/type/unknown ID/missing source rejected; actual count remains separate');
  const snapshot={sourceStateHash:participantSource.sourceStateHash,baseStateHash:participantSource.baseStateHash,
    state:{pieces:inspect.receipt.availableUnits.map(unit=>({id:unit.unitId,sideKey:unit.sideKey,
      isOnField:unit.onTable,currentSupply:unit.currentSupply,models:structuredClone(unit.models)}))}};
  const projected=participants.projectRosterParticipantSourceV2({candidateInput:draft.candidateInput,referenceArmyRecipes:recipes,
    ownSide:'player1',snapshot});
  assert.deepEqual(projected.units.find(unit=>unit.selection.unitInstanceId===raptor.unitInstanceId).selection,raptor);
  assert.deepEqual(projected.units.find(unit=>unit.selection.unitInstanceId==='marine-1').selection,
    draft.candidateInput.units.find(unit=>unit.unitInstanceId==='marine-1'));
  assert.equal(projected.sceneUnits.find(unit=>unit.unitId===raptor.unitInstanceId).livingModelCount,18);
  const damaged=structuredClone(snapshot);damaged.state.pieces.find(unit=>unit.id===raptor.unitInstanceId).models[0].isDestroyed=true;
  const afterLoss=participants.projectRosterParticipantSourceV2({candidateInput:draft.candidateInput,referenceArmyRecipes:recipes,
    ownSide:'player1',snapshot:damaged});
  assert.equal(afterLoss.sceneUnits.find(unit=>unit.unitId===raptor.unitInstanceId).livingModelCount,17);
  assert.equal(afterLoss.units.find(unit=>unit.selection.unitInstanceId===raptor.unitInstanceId).selection.compositionKind,'large');
  const rich=structuredClone(recipes);rich.player2={...rich.player2,nativeCandidateInput:{units:[{...raptor,
    compositionProfileId:'explicit-test-profile',startingModelIds:['explicit-model'],
    upgrades:[{purchasableUpgradeProfileId:'explicit-upgrade',nominatedModelId:'explicit-model'}]}]}};
  assert.deepEqual(participants.projectRosterParticipantSourceV2({candidateInput:draft.candidateInput,referenceArmyRecipes:rich,
    ownSide:'player1',snapshot}).units.find(unit=>unit.sideKey==='player2').selection,rich.player2.nativeCandidateInput.units[0]);
  assert.equal(await fs.readFile(path.join(run,'workflow.json'),'utf8'),original);
  report.checks.push('same source adapter preserves both recipes and rich Native IDs; model loss changes scene count, not selected composition; original checkpoint unchanged');
  report.status='passed';
}catch(error){report.status='failed';report.error={code:error.code,message:error.message};process.exitCode=1;}
await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({out,...report}));
