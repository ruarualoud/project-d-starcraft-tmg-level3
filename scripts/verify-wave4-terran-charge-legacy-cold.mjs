import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4AddedCardInputs} from './compile-wave4-added-cards.mjs';
import {loadWave4StukovUnitInputs} from './compile-wave4-stukov-units.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),read=async r=>JSON.parse(await fs.readFile(path.join(root,r),'utf8')),
  old=await read('docs/development/wave4/evidence/infantry-charge.public.json'),results=[],inputs=await loadWave4StukovUnitInputs(root);
let added;
const rows=[...old.results.map(r=>({...r,id:'legacy-'+r.unitKey})),
  {id:'old-missing-impact-catalogue-control',roomId:'wave4-terran-charge-use',signedActions:9,control:true,
    directoryRef:'build/wave4-web/terran-charge/native-xhEBCo/use'}];
for(const row of rows){const context=row.control?(added ||= await loadWave4AddedCardInputs(root)):inputs,
  authority=await read(row.directoryRef+'/authority.json'),scope=await read(row.directoryRef+'/scope.json'),descriptor=await read(row.directoryRef+'/runtime.json'),
  bound=await bindWave4TurretRoom({inputs:context,state:authority.state,...scope,directory:path.join(root,'build/wave4-web/terran-charge/legacy-cold-bindings',row.id)});
  assert.deepEqual(bound.runtime.descriptor,descriptor);
  const native=bound.open({readOnly:true,directory:path.join(root,row.directoryRef)});
  try{await native.restoreDependencies(row.roomId,authority);const head=await native.store.loadRoom(row.roomId),b=await native.store.loadReplayBundle(row.roomId),
    journal=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt),replay=native.engine.replay({initialEnvelope:b.initialEnvelope,journal});
    assert.equal(replay.ok,true);assert.deepEqual(replay.envelope,head.envelope);assert.equal(head.stateRevision,row.signedActions);
    if(row.stateHash)assert.equal(head.envelope.stateHash,row.stateHash);
    if(row.control){assert.equal(head.envelope.state.officialTerranChargeImpactPolicy,undefined);assert.equal(head.envelope.state.pendingAction.stage,'resolve_mandatory_impact');}
    results.push({id:row.id,originalSignedActions:journal.length,stateHash:head.envelope.stateHash,descriptorUnchanged:true,
      coldReplay:true,sourceOpenedReadOnly:true,newActions:0,oldPolicyControl:!!row.control});
    console.log(JSON.stringify({id:row.id,status:'passed_read_only'}));
  }finally{native.close();}
}
await atomicWrite(path.join(root,'docs/development/wave4/evidence/terran-charge-legacy-cold.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_terran_charge_legacy_cold_v1',status:'passed_read_only',results,newActions:0,
  sourceHeldDefinitions:39,newCompleteAtoms:0,implementedCumulativeAtoms:7,fullMatchAdmission:false,modelCalls:0,trainingTruth:false},null,2)+'\n');
