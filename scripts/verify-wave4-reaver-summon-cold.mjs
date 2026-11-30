import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadWave4ReaverInputs} from './compile-wave4-reaver.mjs';
import {loadWave4AddedCardInputs} from './compile-wave4-added-cards.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {assertOfficialParentScopedSummonCapacityV1} from '../packages/rule-atoms/official-summon-rules-kernel-v1.mjs';
import {OFFICIAL_SCARAB_RECORD_KEYS} from '../packages/source-data/official-scarab-engineering-source-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidence = 'docs/development/wave4/evidence/';
const read = async ref => JSON.parse(await fs.readFile(path.join(root,ref),'utf8'));
const talDarimVariants = process.argv.includes('--tal-darim-variants');
const mode = talDarimVariants ? 'tal-darim-variants' : process.argv.includes('--microfactory') ? 'reaver-microfactory'
  : process.argv.includes('--siege-triangulation') ? 'reaver-siege-triangulation'
    : process.argv.includes('--timed-life') ? 'scarab-timed-life' : 'reaver-summon';
const [nativeProof, webProof, foundation, terran] = await Promise.all([
  read(evidence + mode + '.public.json'),
  mode === 'reaver-microfactory' ? {status:'passed_scoped',results:[]} : read(evidence + mode + '-web.public.json'),
  read(evidence + 'reaver-foundation.public.json'),
  read(evidence + 'terran-charge-native.public.json'),
]);
for (const proof of [nativeProof,webProof,foundation,terran]) assert.equal(proof.status,'passed_scoped');
const inputs = await loadWave4ReaverInputs(root,{includeScarabGeometry:true,includeTalDarimVariantGeometry:talDarimVariants});
const foundationInputs = await loadWave4ReaverInputs(root);
const terranInputs = await loadWave4AddedCardInputs(root);
const rows = [
  ...(talDarimVariants ? [{...nativeProof,id:mode,inputs}]
    : nativeProof.results.map(row => ({...row,id:row.variant,inputs}))),
  ...webProof.results.map(row => ({...row,id:row.kind,inputs,humanConfirmed:true,
    roomId:'product-wave4-web-'+row.kind,stateHash:row.trace.at(-1).stateHash,
    directoryRef:webProof.runRef+'/rooms/'+row.kind})),
  {...foundation,id:'legacy-reaver-large',inputs:foundationInputs},
  {...terran.results[0],id:'legacy-terran-impact',inputs:terranInputs},
];
const builder = inputs.artifacts.armyBuilder;
const eligibility = builder.armyResourceBudgetDataBundle.factionArmyEligibilityDataBundle;
for (const key of OFFICIAL_SCARAB_RECORD_KEYS) {
  assert.ok(builder.catalogueSelection.selectedRecordKeys.includes(key));
  assert.ok(eligibility.nonArmyBuildingUnitProfiles.some(profile => profile.recordKey === key));
  assert.ok(!eligibility.armyCandidateProfiles.some(profile => profile.recordKey === key));
}
const results = [], capacityBoundaries = [];
for (const row of rows) {
  const [authority, scope, descriptor] = await Promise.all(['authority','scope','runtime']
    .map(name => read(row.directoryRef+'/'+name+'.json')));
  const bound = await bindWave4TurretRoom({inputs:row.inputs,state:authority.state,...scope,
    directory:path.join(root,'build/wave4-web/reaver/summon-cold-bindings',row.id)});
  assert.deepEqual(bound.runtime.descriptor,descriptor);
  const native = bound.open({readOnly:true,directory:path.join(root,row.directoryRef)});
  try {
    await native.restoreDependencies(row.roomId,authority);
    const head = await native.store.loadRoom(row.roomId);
    const replayBundle = await native.store.loadReplayBundle(row.roomId);
    const journal = replayBundle.privateJournal.filter(entry => entry.payload.type === 'accepted_transition')
      .map(entry => entry.payload.payload.receipt);
    const replay = native.engine.replay({initialEnvelope:replayBundle.initialEnvelope,journal});
    assert.equal(replay.ok,true);
    assert.deepEqual(replay.envelope,head.envelope);
    assert.equal(head.envelope.stateHash,row.stateHash);
    assert.equal(journal.length,row.signedActions);
    if(talDarimVariants&&row.id===mode){
      const payment=journal.flatMap(receipt=>receipt.events).find(event=>event.type==='relocation_resource_paid');
      assert.equal(payment.resourceType,'PE');
      assert.equal(payment.resourceCost,1);
    }
    if (row.variant && mode === 'reaver-summon') {
      const state = head.envelope.state;
      const parent = state.pieces.find(piece => piece.id === 'parent');
      const child = state.pieces.find(piece => piece.id === row.childId);
      const definition = state.officialSummonDataBundle.currentDeploymentDefinitions
        .find(item => item.sourceDefinitionId !== row.definitionId);
      assert.throws(() => assertOfficialParentScopedSummonCapacityV1(state,parent,definition),/SUMMON_PARENT_CAPACITY_EXHAUSTED/);
      assert.doesNotThrow(() => assertOfficialParentScopedSummonCapacityV1(state,{...parent,id:'other-reaver'},definition));
      for (const flags of [{isDestroyed:true},{currentModels:0},{isSummoned:false}]) {
        const control = {...state,pieces:state.pieces.map(piece => piece.id === child.id ? {...piece,...flags} : piece)};
        assert.doesNotThrow(() => assertOfficialParentScopedSummonCapacityV1(control,parent,definition));
      }
      assert.throws(() => assertOfficialParentScopedSummonCapacityV1(state,{...parent,sourceRecordHash:'invalid'},definition),
        /SUMMON_PARENT_CAPACITY_SOURCE_MISMATCH/);
      capacityBoundaries.push({variant:row.variant,otherParentIndependent:true,removedChildReleasesCapacity:true,
        nonSummonedChildDoesNotConsumeCapacity:true,invalidParentSourceRejected:true});
    } else if (row.roundEnd || row.timedLifeAndNextRoundVerified) {
      assert.equal(head.envelope.state.round,2);
      assert.equal(head.envelope.state.phase,'movement');
      assert.equal(head.envelope.state.officialUnitRoundEndHistory.filter(event=>event.outcome==='timed_life_removed').length,1);
    }
    const result = {id:row.id,roomId:row.roomId,originalSignedActions:journal.length,stateHash:head.envelope.stateHash,
      descriptorUnchanged:true,coldReplay:true,sourceOpenedReadOnly:true,humanConfirmed:!!row.humanConfirmed,newActions:0};
    results.push(result);
    console.log(JSON.stringify(result));
  } finally { native.close(); }
}
await atomicWrite(path.join(root,evidence,mode+'-cold.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_'+mode.replaceAll('-','_')+'_cold_v1',status:'passed_read_only',results,capacityBoundaries,
  generatedOnlyScarabProfiles:OFFICIAL_SCARAB_RECORD_KEYS,sourceHeldDefinitions:39,fullMatchAdmission:false,
  newActions:0,modelCalls:0,trainingTruth:false,
},null,2)+'\n');
