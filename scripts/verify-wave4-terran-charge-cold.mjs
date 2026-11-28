import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4AddedCardInputs} from './compile-wave4-added-cards.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),inputs=await loadWave4AddedCardInputs(root),
  read=async ref=>JSON.parse(await fs.readFile(path.join(root,ref),'utf8')),web=process.argv.includes('--web'),
  proof=await read('docs/development/wave4/evidence/terran-charge-'+(web?'web':'native')+'.public.json'),results=[],
  rows=web?proof.results.map(r=>({...r,id:r.kind,roomId:'product-wave4-web-'+r.kind,directoryRef:proof.runRef+'/rooms/'+r.kind,humanConfirmed:true})):proof.results;
assert.equal(proof.status,'passed_scoped');
for(const row of rows){const authority=await read(row.directoryRef+'/authority.json'),scope=await read(row.directoryRef+'/scope.json'),descriptor=await read(row.directoryRef+'/runtime.json'),
  bound=await bindWave4TurretRoom({inputs,state:authority.state,...scope,humanConfirmed:!!web,
    directory:path.join(root,'build/wave4-web/terran-charge/cold-bindings',web?'web':'native',row.id)});
  assert.deepEqual(bound.runtime.descriptor,descriptor);const native=bound.open({readOnly:true,directory:path.join(root,row.directoryRef)});
  try{await native.restoreDependencies(row.roomId,authority);const head=await native.store.loadRoom(row.roomId),b=await native.store.loadReplayBundle(row.roomId),
    journal=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt),replay=native.engine.replay({initialEnvelope:b.initialEnvelope,journal});
    assert.equal(replay.ok,true);assert.deepEqual(replay.envelope,head.envelope);assert.equal(head.stateRevision,row.signedActions);
    if(row.stateHash)assert.equal(head.envelope.stateHash,row.stateHash);
    if(!web){assert.equal(head.envelope.state.round,2);assert.equal(head.envelope.state.phase,'movement');}
    results.push({id:row.id,roomId:row.roomId,stateHash:head.envelope.stateHash,originalSignedActions:journal.length,newActions:0,
      descriptorUnchanged:true,coldReplay:true,sourceOpenedReadOnly:true,humanConfirmed:!!web});console.log(JSON.stringify({id:row.id,status:'passed_read_only'}));
  }finally{native.close();}
}
await atomicWrite(path.join(root,'docs/development/wave4/evidence/terran-charge-'+(web?'web':'native')+'-cold.public.json'),JSON.stringify({
  schema:'starcraft_tmg_wave4_terran_charge_cold_v1',status:'passed_read_only',results,newActions:0,sourceHeldDefinitions:39,
  newCompleteAtoms:0,implementedCumulativeAtoms:7,fullMatchAdmission:false,modelCalls:0,trainingTruth:false},null,2)+'\n');
