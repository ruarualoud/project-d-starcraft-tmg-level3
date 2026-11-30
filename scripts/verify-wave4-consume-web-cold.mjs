import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4StukovUnitInputsV3} from './compile-wave4-stukov-units-v3.mjs';
import {loadWave4StukovUnitInputsV2} from './compile-wave4-stukov-units-v2.mjs';
import {loadWave4StukovUnitInputs} from './compile-wave4-stukov-units.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const scopedChecks={
  '--disengage-last':{proof:'detonation-disengage-last-web'},
  '--trooper-target':{proof:'detonation-target-trooper-web',loadInputs:loadWave4StukovUnitInputsV2},
  '--trooper-declaration':{proof:'detonation-declaration-trooper-web',loadInputs:loadWave4StukovUnitInputs},
  '--trooper-storm':{proof:'detonation-storm-trooper-web'},
  '--trooper-bile':{proof:'detonation-bile-trooper-web',loadInputs:loadWave4StukovUnitInputsV2},
  '--trooper-consume':{proof:'consume-trooper-web',runtimeVersion:'1.1.0'},
  '--trooper-seeker':{proof:'detonation-seeker-trooper-web',loadInputs:loadWave4StukovUnitInputs},
  '--trooper-bio-kill-switch':{proof:'detonation-bio-kill-switch-trooper-web',loadInputs:loadWave4StukovUnitInputs,
    checkStukovDestroyed:true},
  '--marine-drone':{proof:'detonation-drone-marine-web'},
  '--marine-photon':{proof:'detonation-photon-marine-web'},
};
const selectedFlags=Object.keys(scopedChecks).filter(flag=>process.argv.includes(flag));
assert.ok(selectedFlags.length<=1);
const selectedCheck=scopedChecks[selectedFlags[0]],scopedProof=selectedCheck?.proof;
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),
  inputs=await (selectedCheck?.loadInputs??loadWave4StukovUnitInputsV3)(root),
  read=async ref=>JSON.parse(await fs.readFile(path.join(root,ref),'utf8')),
  directory=await fs.mkdtemp(path.join(root,'build/wave4-web/stukov-units/consume-web-cold-')),results=[];
for(const name of scopedProof?[scopedProof]:['consume-web','detonation-disengage-web']){
  const proof=await read('docs/development/wave4/evidence/'+name+'.public.json');assert.equal(proof.status,'passed_scoped');
  for(const row of proof.results){
    const ref=proof.runRef+'/rooms/'+row.kind,authority=await read(ref+'/authority.json'),scope=await read(ref+'/scope.json'),
      descriptor=await read(ref+'/runtime.json'),bound=await bindWave4TurretRoom({inputs,state:authority.state,...scope,humanConfirmed:true,
        directory:path.join(directory,name+'-'+row.kind)});
    assert.deepEqual(bound.runtime.descriptor,descriptor);
    assert.equal(descriptor.runtimeVersion,selectedCheck?.runtimeVersion??(name==='consume-web'?'1.1.0':'1.0.0'));
    const roomId='product-wave4-web-'+row.kind,native=bound.open({directory:path.join(root,ref),readOnly:true});
    try{
      await native.restoreDependencies(roomId,authority);const head=await native.store.loadRoom(roomId),b=await native.store.loadReplayBundle(roomId),
        journal=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt),
        replay=native.engine.replay({initialEnvelope:b.initialEnvelope,journal});
      assert.equal(replay.ok,true);assert.deepEqual(replay.envelope,head.envelope);assert.equal(head.stateRevision,row.signedActions);
      if(scopedProof)assert.equal(head.envelope.stateHash,row.trace.at(-1).stateHash);
      if(selectedCheck?.checkStukovDestroyed){
        const state=head.envelope.state;
        assert.equal(state.pieces.find(piece=>piece.id==='stukov').isDestroyed,true);
        assert.equal(state.officialInfestationDamageCleanupHistory.length,1);
      }
      results.push({id:name+'-'+row.kind,roomId,inputRef:ref,sourceOpenedReadOnly:true,humanWrapperVersion:descriptor.runtimeVersion,
        ...(selectedCheck?.checkStukovDestroyed?{originalCasterDestroyed:true,originalDamageCleanupVerified:true}:{}),
        descriptorUnchanged:true,coldReplay:true,originalSignedActions:journal.length,newActions:0,stateHash:head.envelope.stateHash});
      console.log(JSON.stringify(results.at(-1)));
    }finally{native.close();}
  }
}
const report=(scopedProof??'consume-web')+'-cold.public.json';
await atomicWrite(path.join(root,'docs/development/wave4/evidence',report),JSON.stringify({schema:'starcraft_tmg_wave4_consume_web_cold_v1',
  status:'passed_read_only',results,modelCalls:0,trainingTruth:false},null,2));
