import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadWave4AddedCardInputs} from './compile-wave4-added-cards.mjs';
import {createWave4TerranChargeScene} from './support/wave4-terran-charge-room-v1.mjs';
import {bindWave4TurretRoom} from './support/wave4-turret-room-v1.mjs';
import {timingParameters} from './support/wave4-timing-room-v1.mjs';
import {OFFICIAL_TERRAN_CHARGE_ID} from '../packages/source-data/official-terran-charge-source-v1.mjs';
import {hashStarcraftTmgContract as hash} from '../packages/authoritative-engine/referee-crypto-v1.mjs';
import {atomicWrite} from './lib/development-context.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),inputs=await loadWave4AddedCardInputs(root),
  resume=process.argv.find(a=>a.startsWith('--resume='))?.slice(9),only=process.argv.find(a=>a.startsWith('--kind='))?.slice(7),
  directory=resume?path.resolve(root,resume):await fs.mkdtemp(path.join(root,'build/wave4-web/terran-charge/native-')),
  cases=['use','decline','armour','nova'],results=[],raw=d=>{while(d.sourceDomain)d=d.sourceDomain;return d;},
  inner=a=>{while(a.sourceAction||a.attackAction)a=a.sourceAction||a.attackAction;return a;};
assert.ok(directory.startsWith(path.join(root,'build/wave4-web/terran-charge/native-')));assert.ok(!only||cases.includes(only));
console.log(JSON.stringify({directoryRef:path.relative(root,directory)}));
function parameters(d,state){const r=raw(d);
  if(r.parameterKind?.includes('casualty'))return timingParameters(r);
  const actor=state.pieces.find(p=>p.id==='actor'),target=state.pieces.find(p=>p.id==='enemy').models.find(m=>m.id==='enemy-model-2');
  if(r.actionType==='fight'&&Number.isSafeInteger(r.constraints?.declineCloseRanksAttackDice)){
    const targetId=r.constraints.targetUnitIds[0],props=r.parameterSchema.properties,choice=k=>props[k].enum.includes(targetId)?targetId:props[k].enum[0];
    return{closeRanksMode:'decline',allocations:[{targetUnitId:targetId,dice:r.constraints.declineCloseRanksAttackDice}],
      surgeTargetUnitId:choice('surgeTargetUnitId'),criticalTargetUnitId:choice('criticalTargetUnitId')};
  }
  if(r.actionType==='charge')return{leadingModelId:actor.models[0].id,targets:[{unitId:'enemy',modelId:target.id}]};
  if(r.actionType==='resolve_charge'){
    const contactX=Math.round(target.xInches*1000)-Math.round((target.baseWidthInches+actor.models[0].baseWidthInches)*500),
      placements=actor.models.map((m,i)=>({modelId:m.id,xMilliInches:contactX-(i>=3?Math.round(m.baseWidthInches*1000):0),
        yMilliInches:12000+(i%3)*Math.round(m.baseDepthInches*1000),elevation:'ground',supportTerrainIds:[]}));
    return{outcome:'success',path:[{xMilliInches:contactX,yMilliInches:12000,elevation:'ground',supportTerrainIds:[]}],placements:placements.slice(1)};
  }
  if(r.actionType==='resolve_impact')return{allocations:r.parameterSchema.eligibleModels.map(m=>({modelId:m.modelId,targetUnitId:'enemy',dice:m.impactDice}))};
  return timingParameters(r);
}
for(const kind of cases.filter(k=>!only||k===only)){
  const scene=createWave4TerranChargeScene(inputs,{armourReaction:kind==='armour',unitKey:kind==='nova'?'nova_assault_mode':'marine'}),caseDirectory=path.join(directory,kind),roomId='wave4-terran-charge-'+kind,
    saved=await fs.readFile(path.join(caseDirectory,'result.public.json'),'utf8').then(JSON.parse).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
  if(saved){results.push(saved);continue;}
  const bound=await bindWave4TurretRoom({inputs,...scene,directory:caseDirectory});let native=bound.open(),expected;
  const trace=[];let charged=false,used=false,armourUsed=false,impactProof=null,ownImpactProof=null;
  function observe(before,after,a,events){
    if(a.actionType==='charge')charged=true;
    if(a.definitionId===OFFICIAL_TERRAN_CHARGE_ID){used=true;
      assert.equal(after.cardResources.player1.find(c=>c.officialCardRecordKey==='tactical_cards:barracks__reactor_').readiness,'exhausted');}
    if(a.definitionId==='card:engineering_bay/infantry-armor-any@2')armourUsed=true;
    const opened=events.find(e=>e.type==='impact_triggered_after_successful_charge');
    if(opened&&after.pendingAction?.sourceDefinitionId===OFFICIAL_TERRAN_CHARGE_ID){
      impactProof={dice:opened.impactDice,eligibleModels:opened.eligibleImpactModels.length,hitThreshold:opened.hitThreshold,
        sourceDefinitionId:after.pendingAction.sourceDefinitionId,chargeResolutionPlanHash:after.pendingAction.chargeResolutionPlanHash};
      assert.equal(impactProof.dice,kind==='nova'?1:6);assert.equal(impactProof.eligibleModels,kind==='nova'?1:6);assert.equal(impactProof.hitThreshold,4);
    }
    const ownPending=after.pendingAction||after.pendingOfficialTerranChargeImpact?.suspendedOwnImpact;
    if(opened&&ownPending?.sourceDefinitionId==='unit:nova_assault_mode/devastating-charge-assault-phase@1'){
      ownImpactProof={dice:opened.impactDice,eligibleModels:opened.eligibleImpactModels.length,hitThreshold:opened.hitThreshold};
      assert.equal(ownImpactProof.dice,4);assert.equal(ownImpactProof.eligibleModels,1);assert.equal(ownImpactProof.hitThreshold,4);
    }
  }
  try{const credentials=await native.create(roomId,bound.authority);
    if(resume){const b=await native.store.loadReplayBundle(roomId),journal=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt);
      for(const [i,r]of journal.entries()){
        const before=native.engine.replay({initialEnvelope:b.initialEnvelope,journal:journal.slice(0,i)}),after=native.engine.replay({initialEnvelope:b.initialEnvelope,journal:journal.slice(0,i+1)});
        assert.equal(before.ok,true);assert.equal(after.ok,true);observe(before.envelope.state,after.envelope.state,inner(r.action),r.events);
        trace.push({revision:r.postStateRevision,actionType:r.action.actionType,restoredFromSignedJournal:true});
      }
    }
    for(let step=0;step<100;step++){
      const head=await native.store.loadRoom(roomId),s=head.envelope.state;if(s.round===2&&s.phase==='movement')break;
      const menu=bound.runtime.enumerate(s,{matchBinding:head.envelope.matchBinding});let d,c;
      if(!charged&&s.phase==='assault')d=menu.parameterDomains.find(d=>d.actionType==='charge'&&d.pieceId==='actor');
      if(!d&&kind!=='decline'&&!used)d=menu.parameterDomains.find(d=>d.definitionId===OFFICIAL_TERRAN_CHARGE_ID);
      if(!d&&kind==='armour'&&!armourUsed)d=menu.parameterDomains.find(d=>d.definitionId==='card:engineering_bay/infantry-armor-any@2');
      if(!d)c=menu.candidates.find(c=>c.actionType==='choose_first_actor'&&c.sourceAction.chosenFirstActorSideKey==='player1');
      if(!d&&!c)d=menu.parameterDomains.find(d=>d.parameterKind?.includes('casualty'));
      if(!d&&!c)d=menu.parameterDomains.find(d=>d.actionType==='pass_reaction_family_window');
      if(!d&&!c)d=menu.parameterDomains.find(d=>d.actionType==='finish_activation');
      if(!d&&!c)c=menu.candidates.find(c=>/pass/.test(c.actionType))||menu.candidates[0];
      if(!d&&!c)d=menu.parameterDomains[0];assert.ok(d||c,'TERRAN_CHARGE_NATIVE_SUCCESSOR_REQUIRED');
      const beforeHash=hash(s),result=await native.commit({roomId,credential:credentials[(d||c).sideKey||s.activeSideKey||s.firstPlayerSideKey],
        operationKey:'step-'+head.stateRevision,...(d?{select:r=>r.domainId===d.domainId,parameters:()=>parameters(d,s)}
          :{kind:'finite',select:r=>r.action.actionType===c.actionType&&(c.actionType!=='choose_first_actor'||r.action.sourceAction.chosenFirstActorSideKey==='player1')})});
      assert.equal(result.idempotentReplayVerified,true);assert.equal(hash(s),beforeHash);
      const after=(await native.store.loadRoom(roomId)).envelope.state,b=await native.store.loadReplayBundle(roomId),
        receipt=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').at(-1).payload.payload.receipt;
      observe(s,after,inner(receipt.action),receipt.events);
      const item={revision:head.stateRevision+1,round:s.round,phase:s.phase,actionType:(d||c).actionType,definitionId:(d||c).definitionId||null};
      trace.push(item);console.log(JSON.stringify({kind,...item}));
    }
    expected=await native.store.loadRoom(roomId);const s=expected.envelope.state;assert.ok(charged);assert.equal(s.round,2);assert.equal(s.phase,'movement');
    assert.equal(s.officialMissionRuntimeState.scoringHistory.length,1);assert.ok(!s.pendingAction&&!s.pendingOfficialTerranChargeImpact&&!s.pendingOfficialReactionWindow&&!s.selectedRosterActivationWindow);
    assert.equal(used,kind!=='decline');assert.equal((s.impactActionHistory||[]).length,kind==='decline'?0:kind==='nova'?2:1);
    if(kind!=='decline')assert.ok(impactProof);if(kind==='armour')assert.ok(armourUsed);if(kind==='nova')assert.ok(ownImpactProof);
  }finally{native.close();}
  native=bound.open({readOnly:true});try{await native.restoreDependencies(roomId,bound.authority);const b=await native.store.loadReplayBundle(roomId),
    journal=b.privateJournal.filter(r=>r.payload.type==='accepted_transition').map(r=>r.payload.payload.receipt),replay=native.engine.replay({initialEnvelope:b.initialEnvelope,journal});
    assert.equal(replay.ok,true);assert.deepEqual(replay.envelope,expected.envelope);
  }finally{native.close();}
  const result={id:kind,kind,roomId,directoryRef:path.relative(root,caseDirectory),definitionId:OFFICIAL_TERRAN_CHARGE_ID,signedActions:expected.stateRevision,
    stateHash:expected.envelope.stateHash,trace,impactProof,ownImpactProof,used,armourUsed,fullNativeRound:true,coldReplay:true,idempotencyVerified:true,fullMatchAdmission:false};
  await atomicWrite(path.join(caseDirectory,'result.public.json'),JSON.stringify(result,null,2)+'\n');results.push(result);
}
await atomicWrite(only?path.join(directory,'partial-'+only+'.public.json'):path.join(root,'docs/development/wave4/evidence/terran-charge-native.public.json'),
  JSON.stringify({schema:'starcraft_tmg_wave4_terran_charge_v1',status:'passed_scoped',results,newCompleteAtoms:0,implementedCumulativeAtoms:7,
    sourceHeldDefinitions:39,fullMatchAdmission:false,modelCalls:0,trainingTruth:false},null,2)+'\n');
