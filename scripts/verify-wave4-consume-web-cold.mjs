import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4StukovUnitInputsV3} from './compile-wave4-stukov-units-v3.mjs';
import {loadWave4StukovUnitInputsV2} from './compile-wave4-stukov-units-v2.mjs';
import {loadWave4StukovUnitInputs} from './compile-wave4-stukov-units.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const lastDisengage=process.argv.includes('--disengage-last');
const trooperTarget=process.argv.includes('--trooper-target');
const trooperDeclaration=process.argv.includes('--trooper-declaration');
const trooperStorm=process.argv.includes('--trooper-storm');
const trooperBile=process.argv.includes('--trooper-bile');
const trooperConsume=process.argv.includes('--trooper-consume');
const trooperSeeker=process.argv.includes('--trooper-seeker');
const trooperBioKillSwitch=process.argv.includes('--trooper-bio-kill-switch');
assert.ok([lastDisengage,trooperTarget,trooperDeclaration,trooperStorm,trooperBile,trooperConsume,trooperSeeker,trooperBioKillSwitch].filter(Boolean).length<=1);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),
  inputs=await (trooperDeclaration||trooperSeeker||trooperBioKillSwitch?loadWave4StukovUnitInputs:trooperTarget||trooperBile?loadWave4StukovUnitInputsV2:loadWave4StukovUnitInputsV3)(root),
  read=async ref=>JSON.parse(await fs.readFile(path.join(root,ref),'utf8')),
  directory=await fs.mkdtemp(path.join(root,'build/wave4-web/stukov-units/consume-web-cold-')),results=[];
const scopedProof=lastDisengage?'detonation-disengage-last-web':trooperTarget?'detonation-target-trooper-web'
  :trooperDeclaration?'detonation-declaration-trooper-web':trooperStorm?'detonation-storm-trooper-web'
  :trooperBile?'detonation-bile-trooper-web':trooperConsume?'consume-trooper-web'
  :trooperSeeker?'detonation-seeker-trooper-web':trooperBioKillSwitch?'detonation-bio-kill-switch-trooper-web':null;
for(const name of scopedProof?[scopedProof]:['consume-web','detonation-disengage-web']){
  const proof=await read('docs/development/wave4/evidence/'+name+'.public.json');assert.equal(proof.status,'passed_scoped');
  for(const row of proof.results){
    const ref=proof.runRef+'/rooms/'+row.kind,authority=await read(ref+'/authority.json'),scope=await read(ref+'/scope.json'),
      descriptor=await read(ref+'/runtime.json'),bound=await bindWave4TurretRoom({inputs,state:authority.state,...scope,humanConfirmed:true,
        directory:path.join(directory,name+'-'+row.kind)});
    assert.deepEqual(bound.runtime.descriptor,descriptor);
    assert.equal(descriptor.runtimeVersion,name==='consume-web'||trooperConsume?'1.1.0':'1.0.0');
    const roomId='product-wave4-web-'+row.kind,native=bound.open({directory:path.join(root,ref),readOnly:true});
    try{
      await native.restoreDependencies(roomId,authority);const head=await native.store.loadRoom(roomId),b=await native.store.loadReplayBundle(roomId),
        journal=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt),
        replay=native.engine.replay({initialEnvelope:b.initialEnvelope,journal});
      assert.equal(replay.ok,true);assert.deepEqual(replay.envelope,head.envelope);assert.equal(head.stateRevision,row.signedActions);
      if(scopedProof)assert.equal(head.envelope.stateHash,row.trace.at(-1).stateHash);
      if(trooperBioKillSwitch){
        const state=head.envelope.state;
        assert.equal(state.pieces.find(piece=>piece.id==='stukov').isDestroyed,true);
        assert.equal(state.officialInfestationDamageCleanupHistory.length,1);
      }
      results.push({id:name+'-'+row.kind,roomId,inputRef:ref,sourceOpenedReadOnly:true,humanWrapperVersion:descriptor.runtimeVersion,
        ...(trooperBioKillSwitch?{originalCasterDestroyed:true,originalDamageCleanupVerified:true}:{}),
        descriptorUnchanged:true,coldReplay:true,originalSignedActions:journal.length,newActions:0,stateHash:head.envelope.stateHash});
      console.log(JSON.stringify(results.at(-1)));
    }finally{native.close();}
  }
}
const report=(scopedProof??'consume-web')+'-cold.public.json';
await atomicWrite(path.join(root,'docs/development/wave4/evidence',report),JSON.stringify({schema:'starcraft_tmg_wave4_consume_web_cold_v1',
  status:'passed_read_only',results,modelCalls:0,trainingTruth:false},null,2));
