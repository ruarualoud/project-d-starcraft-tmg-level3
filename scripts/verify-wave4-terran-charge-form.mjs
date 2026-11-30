import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4AddedCardInputs} from './compile-wave4-added-cards.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {describeNativeActionFormV1,compileNativeActionFormValuesV1} from '../packages/client-domain/native-action-form-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),inputs=await loadWave4AddedCardInputs(root),
  read=async ref=>JSON.parse(await fs.readFile(path.join(root,ref),'utf8')),proof=await read('docs/development/wave4/evidence/terran-charge-native.public.json'),
  row=proof.results.find(r=>r.id==='use'),authority=await read(row.directoryRef+'/authority.json'),scope=await read(row.directoryRef+'/scope.json'),
  bound=await bindWave4TurretRoom({inputs,state:authority.state,...scope,directory:path.join(root,'build/wave4-web/terran-charge/form-binding')}),
  native=bound.open({readOnly:true,directory:path.join(root,row.directoryRef)}),checks=[];
try{await native.restoreDependencies(row.roomId,authority);const b=await native.store.loadReplayBundle(row.roomId),
  journal=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt),
  replay=native.engine.replay({initialEnvelope:b.initialEnvelope,journal:journal.slice(0,9)});assert.equal(replay.ok,true);
  const state=replay.envelope.state,domain=bound.runtime.enumerate(state,{matchBinding:replay.envelope.matchBinding}).parameterDomains.find(d=>d.actionType==='resolve_impact'),
    form=describeNativeActionFormV1(domain),fields=form.fields.allocations.items.properties,models=state.pendingAction.eligibleImpactModels;
  assert.equal(form.supported,true);assert.deepEqual(fields.modelId.enum,models.map(m=>m.modelId));
  assert.deepEqual(fields.targetUnitId.enum,state.pendingAction.targetUnitIds);checks.push('only Native-published model and target choices');
  const params={allocations:models.map(m=>({modelId:m.modelId,targetUnitId:m.eligibleTargetUnitIds[0],dice:m.impactDice}))},
    compiled=compileNativeActionFormValuesV1(form,params);assert.equal(compiled.complete,true);assert.deepEqual(compiled.parameters,params);
  const instantiated=bound.runtime.instantiate(state,domain,compiled.parameters);assert.deepEqual(instantiated.canonicalParameters,params);
  checks.push('form values preserve the Native canonical allocation contract');
  for(const key of ['modelId','targetUnitId']){const bad=structuredClone(params);bad.allocations[0][key]='invented';
    assert.equal(compileNativeActionFormValuesV1(form,bad).complete,false);checks.push('unknown '+key+' rejected by the public form');}
}finally{native.close();}
await atomicWrite(path.join(root,'docs/development/wave4/evidence/terran-charge-form.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_terran_charge_form_v1',status:'passed_component',checks,source:'signed Marine IMPACT prefix9',
  nativeAuthorityOrProposalBytesChanged:false,newCompleteAtoms:0,sourceHeldDefinitions:39,modelCalls:0,trainingTruth:false},null,2)+'\n');
console.log(JSON.stringify({status:'passed_component',checks:checks.length}));
